import { and, asc, avg, count, desc, eq, gte, inArray, lte, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import {
  InsertUser,
  idiomas,
  integracionPendienteCrm,
  perfilOfertaIdioma,
  perfilOfertaSkill,
  perfilesOferta,
  skills,
  solicitudItems,
  solicitudes,
  users,
} from "../drizzle/schema";
import { ENV } from "./_core/env";

let _db: ReturnType<typeof drizzle> | null = null;

export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

// ─────────────────────────────────────────────
// USER HELPERS
// ─────────────────────────────────────────────
export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) throw new Error("User openId is required for upsert");
  const db = await getDb();
  if (!db) return;

  const values: InsertUser = { openId: user.openId };
  const updateSet: Record<string, unknown> = {};

  const textFields = ["name", "email", "loginMethod"] as const;
  type TextField = (typeof textFields)[number];
  const assignNullable = (field: TextField) => {
    const value = user[field];
    if (value === undefined) return;
    const normalized = value ?? null;
    values[field] = normalized;
    updateSet[field] = normalized;
  };
  textFields.forEach(assignNullable);

  if (user.lastSignedIn !== undefined) {
    values.lastSignedIn = user.lastSignedIn;
    updateSet.lastSignedIn = user.lastSignedIn;
  }
  if (user.role !== undefined) {
    values.role = user.role;
    updateSet.role = user.role;
  } else if (user.openId === ENV.ownerOpenId) {
    values.role = "admin";
    updateSet.role = "admin";
  }

  if (!values.lastSignedIn) values.lastSignedIn = new Date();
  if (Object.keys(updateSet).length === 0) updateSet.lastSignedIn = new Date();

  await db.insert(users).values(values).onDuplicateKeyUpdate({ set: updateSet });
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

// ─────────────────────────────────────────────
// SKILLS HELPERS
// ─────────────────────────────────────────────
export async function getAllSkills() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(skills).where(eq(skills.activo, true));
}

/**
 * Autocomplete: busca skills cuyo nombre contenga `query` (case-insensitive).
 * Devuelve máximo `limit` resultados. Usado por el endpoint de autocomplete.
 */
export async function searchSkillsByQuery(query: string, limit = 10) {
  const db = await getDb();
  if (!db) return [];
  const allSkills = await db.select().from(skills).where(eq(skills.activo, true));
  const q = query.trim().toLowerCase();
  if (!q) return allSkills.slice(0, limit);
  return allSkills
    .filter((s) => s.nombreSkill.toLowerCase().includes(q))
    .slice(0, limit);
}

/**
 * Mapa de adyacencia de seniority para búsqueda relajada.
 * Sr ↔ Semi Sr ↔ Jr, Lead ↔ Sr
 */
const SENIORITY_ADJACENT: Record<string, string[]> = {
  Jr: ['Semi Sr'],
  'Semi Sr': ['Jr', 'Sr'],
  Sr: ['Semi Sr', 'Lead'],
  Lead: ['Sr'],
};

/**
 * Búsqueda de perfiles con lógica de relajación:
 * 1. Búsqueda exacta con todos los filtros.
 * 2. Si count = 0, relajar seniority ±1 nivel.
 * 3. Si sigue en 0, relajar también modalidad.
 * Devuelve { results, total, similarResults }.
 */
export async function getPerfilesConSimilares(filters: {
  tipoRol?: string;
  seniority?: string;
  modalidad?: string;
  skillIds?: number[];
  tarifaMin?: number;
  tarifaMax?: number;
  sortBy?: 'tarifaAsc' | 'tarifaDesc' | 'onboardingAsc' | 'reciente';
  page?: number;
  pageSize?: number;
}) {
  // Helper para enriquecer perfiles con skills e idiomas
  async function enrichPerfiles(perfilesBase: any[]) {
    const db = await getDb();
    if (!db) return [];
    return Promise.all(perfilesBase.map(async (p) => {
      const perfilSkills = await db
        .select({ skill: skills, nivel: perfilOfertaSkill.nivelRequerido })
        .from(perfilOfertaSkill)
        .innerJoin(skills, eq(perfilOfertaSkill.idSkill, skills.id))
        .where(eq(perfilOfertaSkill.idPerfilOferta, p.id));
      const perfilIdiomas = await db
        .select({ idioma: idiomas, nivel: perfilOfertaIdioma.nivelRequerido })
        .from(perfilOfertaIdioma)
        .innerJoin(idiomas, eq(perfilOfertaIdioma.idIdioma, idiomas.id))
        .where(eq(perfilOfertaIdioma.idPerfilOferta, p.id));
      return { ...p, skills: perfilSkills, idiomas: perfilIdiomas };
    }));
  }

  // Helper para filtrar perfiles que tienen todos los skillIds requeridos
  function filterBySkills(perfilesEnriquecidos: any[], skillIds?: number[]) {
    if (!skillIds || skillIds.length === 0) return perfilesEnriquecidos;
    return perfilesEnriquecidos.filter((p) =>
      skillIds.every((sid) => p.skills.some((s: any) => s.skill.id === sid))
    );
  }

  const db = await getDb();
  if (!db) return { results: [], total: 0, similarResults: false };

  // ── Paso 1: Búsqueda exacta ──
  const exactConditions: any[] = [eq(perfilesOferta.estadoPublicacion, 'activo')];
  if (filters.tipoRol) exactConditions.push(eq(perfilesOferta.tipoRol, filters.tipoRol as any));
  if (filters.seniority) exactConditions.push(eq(perfilesOferta.seniority, filters.seniority as any));
  if (filters.modalidad) exactConditions.push(eq(perfilesOferta.modalidad, filters.modalidad as any));
  if (filters.tarifaMin) exactConditions.push(gte(perfilesOferta.tarifaUfMin, String(filters.tarifaMin)));
  if (filters.tarifaMax) exactConditions.push(lte(perfilesOferta.tarifaUfMax, String(filters.tarifaMax)));

  const exactBase = await db.select().from(perfilesOferta).where(and(...exactConditions));
  const exactEnriched = await enrichPerfiles(exactBase);
  const exactFiltered = filterBySkills(exactEnriched, filters.skillIds);

  if (exactFiltered.length > 0) {
    return applyPaginationAndSort(exactFiltered, filters.sortBy, filters.page, filters.pageSize, false);
  }

  // ── Paso 2: Relajar seniority ±1 ──
  const adjacentSeniorities = filters.seniority ? SENIORITY_ADJACENT[filters.seniority] ?? [] : [];
  if (adjacentSeniorities.length > 0) {
    const relaxedConditions: any[] = [eq(perfilesOferta.estadoPublicacion, 'activo')];
    if (filters.tipoRol) relaxedConditions.push(eq(perfilesOferta.tipoRol, filters.tipoRol as any));
    if (filters.modalidad) relaxedConditions.push(eq(perfilesOferta.modalidad, filters.modalidad as any));
    relaxedConditions.push(inArray(perfilesOferta.seniority, adjacentSeniorities as any[]));

    const relaxedBase = await db.select().from(perfilesOferta).where(and(...relaxedConditions));
    const relaxedEnriched = await enrichPerfiles(relaxedBase);
    const relaxedFiltered = filterBySkills(relaxedEnriched, filters.skillIds);

    if (relaxedFiltered.length > 0) {
      return applyPaginationAndSort(relaxedFiltered, filters.sortBy, filters.page, filters.pageSize, true);
    }
  }

  // ── Paso 3: Relajar también modalidad (cualquier modo) ──
  const openConditions: any[] = [eq(perfilesOferta.estadoPublicacion, 'activo')];
  if (filters.tipoRol) openConditions.push(eq(perfilesOferta.tipoRol, filters.tipoRol as any));
  if (filters.seniority) {
    const allSeniorities = [filters.seniority, ...(SENIORITY_ADJACENT[filters.seniority] ?? [])];
    openConditions.push(inArray(perfilesOferta.seniority, allSeniorities as any[]));
  }

  const openBase = await db.select().from(perfilesOferta).where(and(...openConditions));
  const openEnriched = await enrichPerfiles(openBase);
  const openFiltered = filterBySkills(openEnriched, filters.skillIds);

  return applyPaginationAndSort(openFiltered, filters.sortBy, filters.page, filters.pageSize, openFiltered.length > 0);
}

/**
 * Aplica ordenamiento y paginación en memoria sobre un array de perfiles enriquecidos.
 */
function applyPaginationAndSort(
  perfiles: any[],
  sortBy?: string,
  page = 1,
  pageSize = 12,
  similarResults = false
) {
  // Ordenamiento
  const sorted = [...perfiles].sort((a, b) => {
    switch (sortBy) {
      case 'tarifaAsc':
        return Number(a.tarifaUfMin) - Number(b.tarifaUfMin);
      case 'tarifaDesc':
        return Number(b.tarifaUfMax) - Number(a.tarifaUfMax);
      case 'onboardingAsc':
        return (a.tiempoOnboardingDias ?? 99) - (b.tiempoOnboardingDias ?? 99);
      case 'reciente':
        return new Date(b.updatedAt ?? 0).getTime() - new Date(a.updatedAt ?? 0).getTime();
      default:
        return 0;
    }
  });

  const total = sorted.length;
  const safePage = Math.max(1, page);
  const safePageSize = Math.min(Math.max(1, pageSize), 50);
  const totalPages = Math.ceil(total / safePageSize);
  const offset = (safePage - 1) * safePageSize;
  const results = sorted.slice(offset, offset + safePageSize);

  return { results, total, totalPages, page: safePage, pageSize: safePageSize, similarResults };
}

/**
 * Indicadores en tiempo real para el landing page.
 * Devuelve: total de perfiles activos, onboarding promedio en días, y timestamp de última actualización.
 */
export async function getEstadisticas() {
  const db = await getDb();
  if (!db) {
    return { totalActivos: 94, onboardingPromedioDias: 2, ultimaActualizacion: new Date().toISOString() };
  }
  const [totalRow] = await db
    .select({ total: count() })
    .from(perfilesOferta)
    .where(eq(perfilesOferta.estadoPublicacion, 'activo'));

  const [avgRow] = await db
    .select({ promedio: avg(perfilesOferta.tiempoOnboardingDias) })
    .from(perfilesOferta)
    .where(eq(perfilesOferta.estadoPublicacion, 'activo'));

  const [lastRow] = await db
    .select({ updatedAt: perfilesOferta.updatedAt })
    .from(perfilesOferta)
    .where(eq(perfilesOferta.estadoPublicacion, 'activo'))
    .orderBy(desc(perfilesOferta.updatedAt))
    .limit(1);

  return {
    totalActivos: totalRow?.total ?? 0,
    onboardingPromedioDias: Math.round(Number(avgRow?.promedio ?? 2)),
    ultimaActualizacion: lastRow?.updatedAt?.toISOString() ?? new Date().toISOString(),
  };
}

export async function upsertSkillBatch(
  items: Array<{ nombreSkill: string; categoria: string }>
) {
  const db = await getDb();
  if (!db) return [];
  const results = [];
  for (const item of items) {
    const existing = await db
      .select()
      .from(skills)
      .where(eq(skills.nombreSkill, item.nombreSkill))
      .limit(1);
    if (existing.length > 0) {
      await db
        .update(skills)
        .set({ categoria: item.categoria as any })
        .where(eq(skills.id, existing[0].id));
      results.push({ ...existing[0], action: "updated" });
    } else {
      const inserted = await db
        .insert(skills)
        .values({ nombreSkill: item.nombreSkill, categoria: item.categoria as any });
      const skillId = Number(Array.isArray(inserted) ? (inserted[0] as any).insertId : (inserted as any).insertId);
      results.push({ id: skillId, ...item, action: "created" });
    }
  }
  return results;
}

// ─────────────────────────────────────────────
// IDIOMAS HELPERS
// ─────────────────────────────────────────────
export async function getAllIdiomas() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(idiomas).where(eq(idiomas.activo, true));
}

export async function upsertIdiomaBatch(
  items: Array<{ nombreIdioma: string; codigoIso?: string }>
) {
  const db = await getDb();
  if (!db) return [];
  const results = [];
  for (const item of items) {
    const existing = await db
      .select()
      .from(idiomas)
      .where(eq(idiomas.nombreIdioma, item.nombreIdioma))
      .limit(1);
    if (existing.length > 0) {
      results.push({ ...existing[0], action: "existing" });
    } else {
      const inserted = await db.insert(idiomas).values({
        nombreIdioma: item.nombreIdioma,
        codigoIso: item.codigoIso ?? null,
      });
      const idiomaId = Number(Array.isArray(inserted) ? (inserted[0] as any).insertId : (inserted as any).insertId);
      results.push({ id: idiomaId, ...item, action: "created" });
    }
  }
  return results;
}

// ─────────────────────────────────────────────
// PERFILES OFERTA HELPERS
// ─────────────────────────────────────────────
export async function getPerfilesPublicos(filters: {
  tipoRol?: string;
  seniority?: string;
  modalidad?: string;
  tarifaMin?: number;
  tarifaMax?: number;
}) {
  const db = await getDb();
  if (!db) return [];

  const conditions: any[] = [eq(perfilesOferta.estadoPublicacion, "activo")];
  if (filters.tipoRol) conditions.push(eq(perfilesOferta.tipoRol, filters.tipoRol as any));
  if (filters.seniority) conditions.push(eq(perfilesOferta.seniority, filters.seniority as any));
  if (filters.modalidad) conditions.push(eq(perfilesOferta.modalidad, filters.modalidad as any));
  if (filters.tarifaMin) conditions.push(gte(perfilesOferta.tarifaUfMin, String(filters.tarifaMin)));
  if (filters.tarifaMax) conditions.push(lte(perfilesOferta.tarifaUfMax, String(filters.tarifaMax)));

  const perfiles = await db.select().from(perfilesOferta).where(and(...conditions));

  return Promise.all(perfiles.map(async (p) => {
    const perfilSkills = await db
      .select({ skill: skills, nivel: perfilOfertaSkill.nivelRequerido })
      .from(perfilOfertaSkill)
      .innerJoin(skills, eq(perfilOfertaSkill.idSkill, skills.id))
      .where(eq(perfilOfertaSkill.idPerfilOferta, p.id));

    const perfilIdiomas = await db
      .select({ idioma: idiomas, nivel: perfilOfertaIdioma.nivelRequerido })
      .from(perfilOfertaIdioma)
      .innerJoin(idiomas, eq(perfilOfertaIdioma.idIdioma, idiomas.id))
      .where(eq(perfilOfertaIdioma.idPerfilOferta, p.id));

    return { ...p, skills: perfilSkills, idiomas: perfilIdiomas };
  }));
}

export async function getPerfilPublicoById(id: number) {
  const db = await getDb();
  if (!db) return null;

  const perfilArr = await db
    .select()
    .from(perfilesOferta)
    .where(and(eq(perfilesOferta.id, id), eq(perfilesOferta.estadoPublicacion, "activo")))
    .limit(1);

  if (!perfilArr.length) return null;
  const p = perfilArr[0];

  const perfilSkills = await db
    .select({ skill: skills, nivel: perfilOfertaSkill.nivelRequerido })
    .from(perfilOfertaSkill)
    .innerJoin(skills, eq(perfilOfertaSkill.idSkill, skills.id))
    .where(eq(perfilOfertaSkill.idPerfilOferta, p.id));

  const perfilIdiomas = await db
    .select({ idioma: idiomas, nivel: perfilOfertaIdioma.nivelRequerido })
    .from(perfilOfertaIdioma)
    .innerJoin(idiomas, eq(perfilOfertaIdioma.idIdioma, idiomas.id))
    .where(eq(perfilOfertaIdioma.idPerfilOferta, p.id));

  return { ...p, skills: perfilSkills, idiomas: perfilIdiomas };
}

export async function getAllPerfilesAdmin() {
  const db = await getDb();
  if (!db) return [];
  const perfiles = await db.select().from(perfilesOferta);
  return Promise.all(perfiles.map(async (p) => {
    const perfilSkills = await db
      .select({ skill: skills, nivel: perfilOfertaSkill.nivelRequerido })
      .from(perfilOfertaSkill)
      .innerJoin(skills, eq(perfilOfertaSkill.idSkill, skills.id))
      .where(eq(perfilOfertaSkill.idPerfilOferta, p.id));
    const perfilIdiomas = await db
      .select({ idioma: idiomas, nivel: perfilOfertaIdioma.nivelRequerido })
      .from(perfilOfertaIdioma)
      .innerJoin(idiomas, eq(perfilOfertaIdioma.idIdioma, idiomas.id))
      .where(eq(perfilOfertaIdioma.idPerfilOferta, p.id));
    return { ...p, skills: perfilSkills, idiomas: perfilIdiomas };
  }));
}

export async function createPerfilOferta(data: {
  nombrePerfil: string;
  tipoRol: string;
  seniority: string;
  descripcionComercial?: string;
  modalidad: string;
  tipoContrato?: string;
  tarifaUfMin: number;
  tarifaUfMax: number;
  tiempoOnboardingDias?: number;
  industriasObjetivo?: string;
  estadoPublicacion?: string;
  externalId?: string;
  origenIngesta?: string;
  usuarioModificacion?: string;
  skills?: Array<{ idSkill: number; nivelRequerido?: string }>;
  idiomas?: Array<{ idIdioma: number; nivelRequerido?: string }>;
}) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const inserted = await db.insert(perfilesOferta).values({
    nombrePerfil: data.nombrePerfil,
    tipoRol: data.tipoRol as any,
    seniority: data.seniority as any,
    descripcionComercial: data.descripcionComercial ?? null,
    modalidad: data.modalidad as any,
    tipoContrato: (data.tipoContrato as any) ?? "staffing_dedicado",
    tarifaUfMin: String(data.tarifaUfMin),
    tarifaUfMax: String(data.tarifaUfMax),
    tiempoOnboardingDias: data.tiempoOnboardingDias ?? 2,
    industriasObjetivo: data.industriasObjetivo ?? null,
    estadoPublicacion: (data.estadoPublicacion as any) ?? "borrador",
    externalId: data.externalId ?? null,
    origenIngesta: data.origenIngesta ?? "admin_ui",
    usuarioModificacion: data.usuarioModificacion ?? null,
  });

  // Drizzle con MySQL2 devuelve un array [ResultSetHeader, null]; el insertId está en el índice 0
  const rawInsertId = Array.isArray(inserted) ? (inserted[0] as any).insertId : (inserted as any).insertId;
  const newId = Number(rawInsertId);
  if (!newId || isNaN(newId)) {
    throw new Error(`[createPerfilOferta] insertId inválido: ${rawInsertId}`);
  }

  if (data.skills?.length) {
    for (const s of data.skills) {
      await db.insert(perfilOfertaSkill).values({
        idPerfilOferta: newId,
        idSkill: s.idSkill,
        nivelRequerido: (s.nivelRequerido as any) ?? "medio",
      });
    }
  }

  if (data.idiomas?.length) {
    for (const i of data.idiomas) {
      await db.insert(perfilOfertaIdioma).values({
        idPerfilOferta: newId,
        idIdioma: i.idIdioma,
        nivelRequerido: (i.nivelRequerido as any) ?? "intermedio",
      });
    }
  }

  return newId;
}

export async function updatePerfilOferta(
  id: number,
  data: Partial<{
    nombrePerfil: string;
    tipoRol: string;
    seniority: string;
    descripcionComercial: string;
    modalidad: string;
    tipoContrato: string;
    tarifaUfMin: number;
    tarifaUfMax: number;
    tiempoOnboardingDias: number;
    industriasObjetivo: string;
    estadoPublicacion: string;
    externalId: string;
    origenIngesta: string;
    usuarioModificacion: string;
    skills: Array<{ idSkill: number; nivelRequerido?: string }>;
    idiomas: Array<{ idIdioma: number; nivelRequerido?: string }>;
  }>
) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const updateData: Record<string, unknown> = {};
  if (data.nombrePerfil !== undefined) updateData.nombrePerfil = data.nombrePerfil;
  if (data.tipoRol !== undefined) updateData.tipoRol = data.tipoRol;
  if (data.seniority !== undefined) updateData.seniority = data.seniority;
  if (data.descripcionComercial !== undefined) updateData.descripcionComercial = data.descripcionComercial;
  if (data.modalidad !== undefined) updateData.modalidad = data.modalidad;
  if (data.tipoContrato !== undefined) updateData.tipoContrato = data.tipoContrato;
  if (data.tarifaUfMin !== undefined) updateData.tarifaUfMin = String(data.tarifaUfMin);
  if (data.tarifaUfMax !== undefined) updateData.tarifaUfMax = String(data.tarifaUfMax);
  if (data.tiempoOnboardingDias !== undefined) updateData.tiempoOnboardingDias = data.tiempoOnboardingDias;
  if (data.industriasObjetivo !== undefined) updateData.industriasObjetivo = data.industriasObjetivo;
  if (data.estadoPublicacion !== undefined) updateData.estadoPublicacion = data.estadoPublicacion;
  if (data.externalId !== undefined) updateData.externalId = data.externalId;
  if (data.origenIngesta !== undefined) updateData.origenIngesta = data.origenIngesta;
  if (data.usuarioModificacion !== undefined) updateData.usuarioModificacion = data.usuarioModificacion;

  if (Object.keys(updateData).length > 0) {
    await db.update(perfilesOferta).set(updateData as any).where(eq(perfilesOferta.id, id));
  }

  if (data.skills !== undefined) {
    await db.delete(perfilOfertaSkill).where(eq(perfilOfertaSkill.idPerfilOferta, id));
    for (const s of data.skills) {
      await db.insert(perfilOfertaSkill).values({
        idPerfilOferta: id,
        idSkill: s.idSkill,
        nivelRequerido: (s.nivelRequerido as any) ?? "medio",
      });
    }
  }

  if (data.idiomas !== undefined) {
    await db.delete(perfilOfertaIdioma).where(eq(perfilOfertaIdioma.idPerfilOferta, id));
    for (const i of data.idiomas) {
      await db.insert(perfilOfertaIdioma).values({
        idPerfilOferta: id,
        idIdioma: i.idIdioma,
        nivelRequerido: (i.nivelRequerido as any) ?? "intermedio",
      });
    }
  }

  return id;
}

export async function upsertPerfilBatch(
  items: Array<{
    externalId: string;
    nombrePerfil: string;
    tipoRol: string;
    seniority: string;
    descripcionComercial?: string;
    modalidad: string;
    tipoContrato?: string;
    tarifaUfMin: number;
    tarifaUfMax: number;
    tiempoOnboardingDias?: number;
    industriasObjetivo?: string;
    estadoPublicacion?: string;
    origenIngesta?: string;
    usuarioModificacion?: string;
    skills?: Array<{ idSkill: number; nivelRequerido?: string }>;
    idiomas?: Array<{ idIdioma: number; nivelRequerido?: string }>;
  }>
) {
  const results = [];
  for (const item of items) {
    const db = await getDb();
    if (!db) continue;

    const existing = await db
      .select()
      .from(perfilesOferta)
      .where(eq(perfilesOferta.externalId, item.externalId))
      .limit(1);

    if (existing.length > 0) {
      await updatePerfilOferta(existing[0].id, { ...item, origenIngesta: item.origenIngesta ?? "batch" });
      results.push({ id: existing[0].id, externalId: item.externalId, action: "updated" });
    } else {
      const newId = await createPerfilOferta({ ...item, origenIngesta: item.origenIngesta ?? "batch" });
      results.push({ id: newId, externalId: item.externalId, action: "created" });
    }
  }
  return results;
}

// ─────────────────────────────────────────────
// SOLICITUDES HELPERS
// ─────────────────────────────────────────────
export async function createSolicitud(data: {
  descripcionProyecto?: string;
  emailContacto?: string;
  nombreContacto?: string;
  empresa?: string;
  telefono?: string;
  items: Array<{
    idPerfilOferta: number;
    duracionMeses: number;
    tarifaUfAplicada?: number;
    descuentoPct?: number;
  }>;
}) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const inserted = await db.insert(solicitudes).values({
    descripcionProyecto: data.descripcionProyecto ?? null,
    emailContacto: data.emailContacto ?? null,
    nombreContacto: data.nombreContacto ?? null,
    empresa: data.empresa ?? null,
    telefono: data.telefono ?? null,
    estado: "pendiente",
  });

  // Drizzle con MySQL2 devuelve un array [ResultSetHeader, null]; el insertId está en el índice 0
  const rawSolicitudInsertId = Array.isArray(inserted) ? (inserted[0] as any).insertId : (inserted as any).insertId;
  const solicitudId = Number(rawSolicitudInsertId);

  // Validación crítica: si solicitudId es NaN o 0, no intentar insertar items
  if (!solicitudId || isNaN(solicitudId)) {
    console.error(`[createSolicitud] insertId inválido: ${rawSolicitudInsertId}. Resultado del insert:`, JSON.stringify(inserted));
    throw new Error("id_solicitud inválido, no se pudo crear la solicitud. Intenta nuevamente.");
  }

  for (const item of data.items) {
    // Validar parámetros numéricos antes de insertar
    const idPerfilOferta = Number(item.idPerfilOferta);
    const duracionMeses = Number(item.duracionMeses);
    const tarifaUfAplicada = item.tarifaUfAplicada != null ? Number(item.tarifaUfAplicada) : null;
    const descuentoPct = item.descuentoPct != null ? Number(item.descuentoPct) : 0;

    if (isNaN(idPerfilOferta) || idPerfilOferta <= 0) {
      throw new Error(`Revisa duración, tarifa o descuento; hay un valor inválido (idPerfilOferta: ${item.idPerfilOferta}).`);
    }
    if (isNaN(duracionMeses) || duracionMeses < 1) {
      throw new Error(`Revisa duración, tarifa o descuento; hay un valor inválido (duracionMeses: ${item.duracionMeses}).`);
    }
    if (tarifaUfAplicada !== null && isNaN(tarifaUfAplicada)) {
      throw new Error(`Revisa duración, tarifa o descuento; hay un valor inválido (tarifaUfAplicada: ${item.tarifaUfAplicada}).`);
    }
    if (isNaN(descuentoPct)) {
      throw new Error(`Revisa duración, tarifa o descuento; hay un valor inválido (descuentoPct: ${item.descuentoPct}).`);
    }

    await db.insert(solicitudItems).values({
      idSolicitud: solicitudId,
      idPerfilOferta: idPerfilOferta,
      duracionMeses: duracionMeses,
      tarifaUfAplicada: tarifaUfAplicada !== null ? String(tarifaUfAplicada) : null,
      descuentoPct: String(descuentoPct),
    });
  }

  return solicitudId;
}

export async function getAllSolicitudes() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(solicitudes).orderBy(solicitudes.createdAt);
}

// ─────────────────────────────────────────────
// INTEGRACION CRM HELPERS
// ─────────────────────────────────────────────

/**
 * Obtiene la solicitud completa con sus items y datos de perfiles,
 * lista para construir el payload de notificación y CRM.
 */
export async function getSolicitudCompleta(solicitudId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const [solicitud] = await db
    .select()
    .from(solicitudes)
    .where(eq(solicitudes.id, solicitudId))
    .limit(1);

  if (!solicitud) return null;

  const items = await db
    .select({
      id: solicitudItems.id,
      idPerfilOferta: solicitudItems.idPerfilOferta,
      duracionMeses: solicitudItems.duracionMeses,
      tarifaUfAplicada: solicitudItems.tarifaUfAplicada,
      descuentoPct: solicitudItems.descuentoPct,
      nombrePerfil: perfilesOferta.nombrePerfil,
      tipoRol: perfilesOferta.tipoRol,
      seniority: perfilesOferta.seniority,
      modalidad: perfilesOferta.modalidad,
    })
    .from(solicitudItems)
    .leftJoin(perfilesOferta, eq(solicitudItems.idPerfilOferta, perfilesOferta.id))
    .where(eq(solicitudItems.idSolicitud, solicitudId));

  return { solicitud, items };
}

/**
 * Crea un registro en integracion_pendiente_crm con payload_json estándar tipo lead.
 * No llama a ninguna API externa; solo deja el registro listo para un proceso futuro.
 */
export async function crearRegistroCrm(data: {
  solicitudId: number;
  nombreContacto: string | null;
  emailContacto: string | null;
  empresa: string | null;
  telefono?: string | null;
  descripcionProyecto: string | null;
  fechaCreacion: Date;
  montoEstimadoUf: number;
  items: Array<{
    nombrePerfil: string;
    rol: string;
    seniority: string;
    modalidad: string;
    duracionMeses: number;
    tarifaUf: number | null;
    descuentoPct: number | null;
  }>;
}): Promise<number> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const payloadJson = JSON.stringify({
    tipo_registro: "lead",
    origen: "Portal Autoservicio ST",
    solicitud_id: String(data.solicitudId),
    cliente: {
      nombre: data.nombreContacto ?? null,
      email: data.emailContacto ?? null,
      empresa: data.empresa ?? null,
      telefono: data.telefono ?? null,
    },
    detalle_solicitud: {
      fecha: data.fechaCreacion.toISOString(),
      monto_estimado_uf: data.montoEstimadoUf.toFixed(2),
      perfiles: data.items.map((item) => ({
        nombre_perfil: item.nombrePerfil,
        rol: item.rol,
        seniority: item.seniority,
        modalidad: item.modalidad,
        duracion_meses: String(item.duracionMeses),
        tarifa_uf: item.tarifaUf ? item.tarifaUf.toFixed(2) : null,
        descuento_pct: item.descuentoPct ? String(item.descuentoPct) : "0",
      })),
      comentarios: data.descripcionProyecto ?? null,
    },
  });

  const inserted = await db.insert(integracionPendienteCrm).values({
    idSolicitud: data.solicitudId,
    sistemaDestino: "CRM_PRINCIPAL",
    payloadJson,
    estado: "pendiente",
  });

  const rawId = Array.isArray(inserted)
    ? (inserted[0] as any).insertId
    : (inserted as any).insertId;
  const newId = Number(rawId);

  console.log(
    `[CRM] Registro pendiente creado: id=${newId}, solicitud=#${data.solicitudId}, sistema=CRM_PRINCIPAL`
  );
  return newId;
}

/**
 * Actualiza el flag email_notificacion_enviado en la tabla solicitudes.
 */
export async function actualizarFlagEmailSolicitud(
  solicitudId: number,
  enviado: boolean
): Promise<void> {
  const db = await getDb();
  if (!db) return;
  await db
    .update(solicitudes)
    .set({ emailNotificacionEnviado: enviado })
    .where(eq(solicitudes.id, solicitudId));
}

/**
 * Obtiene todas las solicitudes con sus items, estado de email y estado CRM,
 * para el panel administrativo.
 */
export async function getAllSolicitudesConDetalle() {
  const db = await getDb();
  if (!db) return [];

  // 1. Obtener todas las solicitudes
  const todasSolicitudes = await db
    .select()
    .from(solicitudes)
    .orderBy(solicitudes.createdAt);

  if (todasSolicitudes.length === 0) return [];

  // 2. Para cada solicitud, obtener sus items con nombre de perfil
  const solicitudIds = todasSolicitudes.map((s) => s.id);

  const todosItems = await db
    .select({
      idSolicitud: solicitudItems.idSolicitud,
      idPerfilOferta: solicitudItems.idPerfilOferta,
      duracionMeses: solicitudItems.duracionMeses,
      tarifaUfAplicada: solicitudItems.tarifaUfAplicada,
      descuentoPct: solicitudItems.descuentoPct,
      nombrePerfil: perfilesOferta.nombrePerfil,
      tipoRol: perfilesOferta.tipoRol,
      seniority: perfilesOferta.seniority,
    })
    .from(solicitudItems)
    .leftJoin(perfilesOferta, eq(solicitudItems.idPerfilOferta, perfilesOferta.id))
    .where(
      solicitudIds.length === 1
        ? eq(solicitudItems.idSolicitud, solicitudIds[0])
        : inArray(solicitudItems.idSolicitud, solicitudIds)
    );

  // 3. Obtener registros CRM para estas solicitudes
  const todosCrm = await db
    .select({
      idSolicitud: integracionPendienteCrm.idSolicitud,
      id: integracionPendienteCrm.id,
      estado: integracionPendienteCrm.estado,
      sistemaDestino: integracionPendienteCrm.sistemaDestino,
      fechaCreacion: integracionPendienteCrm.fechaCreacion,
    })
    .from(integracionPendienteCrm)
    .where(
      solicitudIds.length === 1
        ? eq(integracionPendienteCrm.idSolicitud, solicitudIds[0])
        : inArray(integracionPendienteCrm.idSolicitud, solicitudIds)
    );

  // 4. Combinar datos
  return todasSolicitudes.map((sol) => ({
    ...sol,
    items: todosItems.filter((item) => item.idSolicitud === sol.id),
    crmRegistros: todosCrm.filter((crm) => crm.idSolicitud === sol.id),
  }));
}

// ─────────────────────────────────────────────
// RETRY EMAIL HELPERS
// ─────────────────────────────────────────────

/**
 * Obtiene solicitudes cuyo email de notificación aún no fue enviado.
 * Usado por el job de retry para reintentar envíos fallidos.
 */
export async function getSolicitudesSinEmail(): Promise<Array<{
  id: number;
  nombreContacto: string | null;
  emailContacto: string | null;
  empresa: string | null;
  telefono: string | null;
  descripcionProyecto: string | null;
  createdAt: Date;
}>> {
  const db = await getDb();
  if (!db) return [];

  return await db
    .select({
      id: solicitudes.id,
      nombreContacto: solicitudes.nombreContacto,
      emailContacto: solicitudes.emailContacto,
      empresa: solicitudes.empresa,
      telefono: solicitudes.telefono,
      descripcionProyecto: solicitudes.descripcionProyecto,
      createdAt: solicitudes.createdAt,
    })
    .from(solicitudes)
    .where(eq(solicitudes.emailNotificacionEnviado, false))
    .limit(20); // procesar máximo 20 por ciclo
}

/**
 * Marca una solicitud como notificada por email.
 */
export async function marcarEmailEnviado(solicitudId: number): Promise<void> {
  const db = await getDb();
  if (!db) return;

  await db
    .update(solicitudes)
    .set({ emailNotificacionEnviado: true, updatedAt: new Date() })
    .where(eq(solicitudes.id, solicitudId));
}

/**
 * Obtiene los items de una solicitud para el email de retry.
 */
export async function getItemsSolicitud(solicitudId: number): Promise<Array<{
  idPerfilOferta: number;
  duracionMeses: number;
  tarifaUfAplicada: string | null;
  descuentoPct: string | null;
}>> {
  const db = await getDb();
  if (!db) return [];

  return await db
    .select({
      idPerfilOferta: solicitudItems.idPerfilOferta,
      duracionMeses: solicitudItems.duracionMeses,
      tarifaUfAplicada: solicitudItems.tarifaUfAplicada,
      descuentoPct: solicitudItems.descuentoPct,
    })
    .from(solicitudItems)
    .where(eq(solicitudItems.idSolicitud, solicitudId));
}
