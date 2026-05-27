import {
  int,
  mysqlEnum,
  mysqlTable,
  text,
  timestamp,
  varchar,
  decimal,
  boolean,
  index,
  uniqueIndex,
} from "drizzle-orm/mysql-core";

// ─────────────────────────────────────────────
// TABLA: users (autenticación y roles)
// ─────────────────────────────────────────────
export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

// ─────────────────────────────────────────────
// TABLA: skills (catálogo base de habilidades)
// ─────────────────────────────────────────────
export const skills = mysqlTable(
  "skills",
  {
    id: int("id").autoincrement().primaryKey(),
    nombreSkill: varchar("nombre_skill", { length: 150 }).notNull(),
    categoria: mysqlEnum("categoria", [
      "backend",
      "frontend",
      "data",
      "cloud",
      "devops",
      "qa",
      "gestion",
      "ia",
      "mobile",
      "seguridad",
      "otro",
    ])
      .default("otro")
      .notNull(),
    activo: boolean("activo").default(true).notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
  },
  (t) => [
    uniqueIndex("idx_skill_nombre").on(t.nombreSkill),
    index("idx_skill_categoria").on(t.categoria),
  ]
);

export type Skill = typeof skills.$inferSelect;
export type InsertSkill = typeof skills.$inferInsert;

// ─────────────────────────────────────────────
// TABLA: idiomas (catálogo base de idiomas)
// ─────────────────────────────────────────────
export const idiomas = mysqlTable(
  "idiomas",
  {
    id: int("id").autoincrement().primaryKey(),
    nombreIdioma: varchar("nombre_idioma", { length: 100 }).notNull(),
    codigoIso: varchar("codigo_iso", { length: 10 }),
    activo: boolean("activo").default(true).notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => [uniqueIndex("idx_idioma_nombre").on(t.nombreIdioma)]
);

export type Idioma = typeof idiomas.$inferSelect;
export type InsertIdioma = typeof idiomas.$inferInsert;

// ─────────────────────────────────────────────
// TABLA: perfiles_oferta (catálogo comercial)
// ─────────────────────────────────────────────
export const perfilesOferta = mysqlTable(
  "perfiles_oferta",
  {
    id: int("id").autoincrement().primaryKey(),
    nombrePerfil: varchar("nombre_perfil", { length: 200 }).notNull(),
    tipoRol: mysqlEnum("tipo_rol", [
      "Developer",
      "Arquitecto",
      "Ingeniero de Software",
      "Ingeniero DevOps",
      "AI Developer",
      "Data Scientist",
      "Analista",
    ]).notNull(),
    seniority: mysqlEnum("seniority", ["Jr", "Semi Sr", "Sr", "Lead"]).notNull(),
    descripcionComercial: text("descripcion_comercial"),
    modalidad: mysqlEnum("modalidad", ["remoto", "hibrido", "presencial"]).notNull(),
    tipoContrato: mysqlEnum("tipo_contrato", [
      "staffing_dedicado",
      "proyecto",
      "outsourcing",
    ])
      .default("staffing_dedicado")
      .notNull(),
    tarifaUfMin: decimal("tarifa_uf_min", { precision: 8, scale: 2 }).notNull(),
    tarifaUfMax: decimal("tarifa_uf_max", { precision: 8, scale: 2 }).notNull(),
    tiempoOnboardingDias: int("tiempo_onboarding_dias").default(2).notNull(),
    industriasObjetivo: text("industrias_objetivo"),
    estadoPublicacion: mysqlEnum("estado_publicacion", [
      "activo",
      "oculto",
      "borrador",
    ])
      .default("borrador")
      .notNull(),
    externalId: varchar("external_id", { length: 100 }),
    origenIngesta: varchar("origen_ingesta", { length: 100 }).default("admin_ui"),
    usuarioModificacion: varchar("usuario_modificacion", { length: 200 }),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
  },
  (t) => [
    index("idx_perfil_tipo_rol").on(t.tipoRol),
    index("idx_perfil_seniority").on(t.seniority),
    index("idx_perfil_modalidad").on(t.modalidad),
    index("idx_perfil_estado").on(t.estadoPublicacion),
    index("idx_perfil_tarifa_min").on(t.tarifaUfMin),
    index("idx_perfil_tarifa_max").on(t.tarifaUfMax),
    uniqueIndex("idx_perfil_external_id").on(t.externalId),
  ]
);

export type PerfilOferta = typeof perfilesOferta.$inferSelect;
export type InsertPerfilOferta = typeof perfilesOferta.$inferInsert;

// ─────────────────────────────────────────────
// TABLA: perfil_oferta_skill (relación M:N)
// ─────────────────────────────────────────────
export const perfilOfertaSkill = mysqlTable(
  "perfil_oferta_skill",
  {
    id: int("id").autoincrement().primaryKey(),
    idPerfilOferta: int("id_perfil_oferta")
      .notNull()
      .references(() => perfilesOferta.id, { onDelete: "cascade" }),
    idSkill: int("id_skill")
      .notNull()
      .references(() => skills.id, { onDelete: "cascade" }),
    nivelRequerido: mysqlEnum("nivel_requerido", [
      "basico",
      "medio",
      "avanzado",
      "experto",
    ])
      .default("medio")
      .notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => [
    uniqueIndex("idx_perfil_skill_unique").on(t.idPerfilOferta, t.idSkill),
    index("idx_perfil_skill_perfil").on(t.idPerfilOferta),
    index("idx_perfil_skill_skill").on(t.idSkill),
  ]
);

export type PerfilOfertaSkill = typeof perfilOfertaSkill.$inferSelect;
export type InsertPerfilOfertaSkill = typeof perfilOfertaSkill.$inferInsert;

// ─────────────────────────────────────────────
// TABLA: perfil_oferta_idioma (relación M:N)
// ─────────────────────────────────────────────
export const perfilOfertaIdioma = mysqlTable(
  "perfil_oferta_idioma",
  {
    id: int("id").autoincrement().primaryKey(),
    idPerfilOferta: int("id_perfil_oferta")
      .notNull()
      .references(() => perfilesOferta.id, { onDelete: "cascade" }),
    idIdioma: int("id_idioma")
      .notNull()
      .references(() => idiomas.id, { onDelete: "cascade" }),
    nivelRequerido: mysqlEnum("nivel_requerido_idioma", [
      "basico",
      "intermedio",
      "avanzado",
      "nativo",
    ])
      .default("intermedio")
      .notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => [
    uniqueIndex("idx_perfil_idioma_unique").on(t.idPerfilOferta, t.idIdioma),
    index("idx_perfil_idioma_perfil").on(t.idPerfilOferta),
  ]
);

export type PerfilOfertaIdioma = typeof perfilOfertaIdioma.$inferSelect;
export type InsertPerfilOfertaIdioma = typeof perfilOfertaIdioma.$inferInsert;

// ─────────────────────────────────────────────
// TABLA: solicitudes (carrito → solicitudes enviadas)
// ─────────────────────────────────────────────
export const solicitudes = mysqlTable(
  "solicitudes",
  {
    id: int("id").autoincrement().primaryKey(),
    descripcionProyecto: text("descripcion_proyecto"),
    emailContacto: varchar("email_contacto", { length: 320 }),
    nombreContacto: varchar("nombre_contacto", { length: 200 }),
    empresa: varchar("empresa", { length: 200 }),
    telefono: varchar("telefono", { length: 50 }),
    estado: mysqlEnum("estado", [
      "pendiente",
      "en_proceso",
      "confirmada",
      "cancelada",
    ])
      .default("pendiente")
      .notNull(),
    // Flag para saber si la notificación por email fue enviada exitosamente
    emailNotificacionEnviado: boolean("email_notificacion_enviado").default(false).notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
  },
  (t) => [index("idx_solicitud_estado").on(t.estado)]
);

export type Solicitud = typeof solicitudes.$inferSelect;
export type InsertSolicitud = typeof solicitudes.$inferInsert;

// ─────────────────────────────────────────────
// TABLA: solicitud_items (perfiles solicitados)
// ─────────────────────────────────────────────
export const solicitudItems = mysqlTable(
  "solicitud_items",
  {
    id: int("id").autoincrement().primaryKey(),
    idSolicitud: int("id_solicitud")
      .notNull()
      .references(() => solicitudes.id, { onDelete: "cascade" }),
    idPerfilOferta: int("id_perfil_oferta")
      .notNull()
      .references(() => perfilesOferta.id),
    duracionMeses: int("duracion_meses").default(1).notNull(),
    tarifaUfAplicada: decimal("tarifa_uf_aplicada", { precision: 8, scale: 2 }),
    descuentoPct: decimal("descuento_pct", { precision: 5, scale: 2 }).default("0"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => [
    index("idx_solicitud_item_solicitud").on(t.idSolicitud),
    index("idx_solicitud_item_perfil").on(t.idPerfilOferta),
  ]
);

export type SolicitudItem = typeof solicitudItems.$inferSelect;
export type InsertSolicitudItem = typeof solicitudItems.$inferInsert;

// ─────────────────────────────────────────────
// TABLA: integracion_pendiente_crm
// Registros listos para ser consumidos por un proceso de integración CRM futuro
// ─────────────────────────────────────────────
export const integracionPendienteCrm = mysqlTable(
  "integracion_pendiente_crm",
  {
    id: int("id").autoincrement().primaryKey(),
    idSolicitud: int("id_solicitud")
      .notNull()
      .references(() => solicitudes.id, { onDelete: "cascade" }),
    sistemaDestino: varchar("sistema_destino", { length: 100 })
      .default("CRM_PRINCIPAL")
      .notNull(),
    payloadJson: text("payload_json").notNull(),
    estado: mysqlEnum("estado", ["pendiente", "procesado", "error"])
      .default("pendiente")
      .notNull(),
    ultimoError: text("ultimo_error"),
    fechaCreacion: timestamp("fecha_creacion").defaultNow().notNull(),
    fechaActualizacion: timestamp("fecha_actualizacion").defaultNow().onUpdateNow().notNull(),
  },
  (t) => [
    index("idx_crm_solicitud").on(t.idSolicitud),
    index("idx_crm_estado").on(t.estado),
  ]
);

export type IntegracionPendienteCrm = typeof integracionPendienteCrm.$inferSelect;
export type InsertIntegracionPendienteCrm = typeof integracionPendienteCrm.$inferInsert;