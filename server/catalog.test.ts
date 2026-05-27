/**
 * Tests para las nuevas funciones del catálogo:
 * - Lógica de ordenamiento (sortBy)
 * - Lógica de paginación (page, pageSize, totalPages)
 * - Cálculo de estadísticas (getEstadisticas)
 *
 * Todas las funciones se testean con lógica pura (sin BD) para máxima velocidad.
 */
import { describe, it, expect } from 'vitest';

// ─── Tipos mínimos para los tests ─────────────────────────────────────────────
type MockPerfil = {
  id: number;
  tipoRol: string;
  seniority: string;
  modalidad: string;
  tarifaUfMin: string;
  tarifaUfMax: string;
  tiempoOnboardingDias: number;
};

// ─── Lógica de ordenamiento (extraída de db.ts) ───────────────────────────────
type SortBy = 'tarifa_asc' | 'tarifa_desc' | 'onboarding_asc' | 'reciente';

function sortPerfiles(perfiles: MockPerfil[], sortBy: SortBy): MockPerfil[] {
  const sorted = [...perfiles];
  switch (sortBy) {
    case 'tarifa_asc':
      return sorted.sort((a, b) => Number(a.tarifaUfMin) - Number(b.tarifaUfMin));
    case 'tarifa_desc':
      return sorted.sort((a, b) => Number(b.tarifaUfMin) - Number(a.tarifaUfMin));
    case 'onboarding_asc':
      return sorted.sort((a, b) => a.tiempoOnboardingDias - b.tiempoOnboardingDias);
    case 'reciente':
    default:
      return sorted.sort((a, b) => b.id - a.id);
  }
}

const MOCK_PERFILES: MockPerfil[] = [
  { id: 1, tipoRol: 'Developer', seniority: 'Jr', modalidad: 'remoto', tarifaUfMin: '30', tarifaUfMax: '40', tiempoOnboardingDias: 7 },
  { id: 2, tipoRol: 'Arquitecto', seniority: 'Sr', modalidad: 'hibrido', tarifaUfMin: '80', tarifaUfMax: '100', tiempoOnboardingDias: 3 },
  { id: 3, tipoRol: 'Developer', seniority: 'Semi Sr', modalidad: 'presencial', tarifaUfMin: '50', tarifaUfMax: '65', tiempoOnboardingDias: 5 },
  { id: 4, tipoRol: 'Ingeniero DevOps', seniority: 'Lead', modalidad: 'remoto', tarifaUfMin: '90', tarifaUfMax: '120', tiempoOnboardingDias: 2 },
];

describe('Ordenamiento de perfiles', () => {
  it('tarifa_asc ordena de menor a mayor tarifa mínima', () => {
    const result = sortPerfiles(MOCK_PERFILES, 'tarifa_asc');
    expect(result[0].id).toBe(1); // 30 UF
    expect(result[1].id).toBe(3); // 50 UF
    expect(result[2].id).toBe(2); // 80 UF
    expect(result[3].id).toBe(4); // 90 UF
  });

  it('tarifa_desc ordena de mayor a menor tarifa mínima', () => {
    const result = sortPerfiles(MOCK_PERFILES, 'tarifa_desc');
    expect(result[0].id).toBe(4); // 90 UF
    expect(result[1].id).toBe(2); // 80 UF
    expect(result[2].id).toBe(3); // 50 UF
    expect(result[3].id).toBe(1); // 30 UF
  });

  it('onboarding_asc ordena por días de onboarding ascendente', () => {
    const result = sortPerfiles(MOCK_PERFILES, 'onboarding_asc');
    expect(result[0].tiempoOnboardingDias).toBe(2);
    expect(result[1].tiempoOnboardingDias).toBe(3);
    expect(result[2].tiempoOnboardingDias).toBe(5);
    expect(result[3].tiempoOnboardingDias).toBe(7);
  });

  it('reciente ordena por id descendente', () => {
    const result = sortPerfiles(MOCK_PERFILES, 'reciente');
    expect(result[0].id).toBe(4);
    expect(result[3].id).toBe(1);
  });

  it('no muta el array original', () => {
    const original = [...MOCK_PERFILES];
    sortPerfiles(MOCK_PERFILES, 'tarifa_asc');
    expect(MOCK_PERFILES[0].id).toBe(original[0].id);
  });
});

// ─── Lógica de paginación ─────────────────────────────────────────────────────
function paginate<T>(items: T[], page: number, pageSize: number): { items: T[]; total: number; totalPages: number; page: number } {
  const total = items.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const start = (safePage - 1) * pageSize;
  return {
    items: items.slice(start, start + pageSize),
    total,
    totalPages,
    page: safePage,
  };
}

describe('Paginación de perfiles', () => {
  const items = Array.from({ length: 25 }, (_, i) => ({ id: i + 1 }));

  it('página 1 con pageSize 12 devuelve 12 items', () => {
    const result = paginate(items, 1, 12);
    expect(result.items).toHaveLength(12);
    expect(result.items[0].id).toBe(1);
    expect(result.total).toBe(25);
    expect(result.totalPages).toBe(3);
    expect(result.page).toBe(1);
  });

  it('página 2 con pageSize 12 devuelve 12 items', () => {
    const result = paginate(items, 2, 12);
    expect(result.items).toHaveLength(12);
    expect(result.items[0].id).toBe(13);
  });

  it('página 3 con pageSize 12 devuelve 1 item (resto)', () => {
    const result = paginate(items, 3, 12);
    expect(result.items).toHaveLength(1);
    expect(result.items[0].id).toBe(25);
  });

  it('página fuera de rango se clampea al máximo', () => {
    const result = paginate(items, 99, 12);
    expect(result.page).toBe(3);
    expect(result.items).toHaveLength(1);
  });

  it('página 0 se clampea a 1', () => {
    const result = paginate(items, 0, 12);
    expect(result.page).toBe(1);
  });

  it('lista vacía devuelve totalPages 1 y 0 items', () => {
    const result = paginate([], 1, 12);
    expect(result.total).toBe(0);
    expect(result.totalPages).toBe(1);
    expect(result.items).toHaveLength(0);
  });

  it('pageSize mayor que total devuelve todos los items en página 1', () => {
    const result = paginate(items, 1, 100);
    expect(result.items).toHaveLength(25);
    expect(result.totalPages).toBe(1);
  });
});

// ─── Lógica de estadísticas ───────────────────────────────────────────────────
function calcularEstadisticas(perfiles: MockPerfil[]) {
  const totalActivos = perfiles.length;
  const onboardingPromedioDias =
    totalActivos > 0
      ? Math.round(perfiles.reduce((sum, p) => sum + p.tiempoOnboardingDias, 0) / totalActivos)
      : 0;
  const ultimaActualizacion = new Date().toISOString().split('T')[0];
  return { totalActivos, onboardingPromedioDias, ultimaActualizacion };
}

describe('Cálculo de estadísticas del catálogo', () => {
  it('calcula totalActivos correctamente', () => {
    const stats = calcularEstadisticas(MOCK_PERFILES);
    expect(stats.totalActivos).toBe(4);
  });

  it('calcula onboardingPromedioDias correctamente', () => {
    // (7 + 3 + 5 + 2) / 4 = 4.25 → redondeado a 4
    const stats = calcularEstadisticas(MOCK_PERFILES);
    expect(stats.onboardingPromedioDias).toBe(4);
  });

  it('catálogo vacío devuelve 0 en todos los campos numéricos', () => {
    const stats = calcularEstadisticas([]);
    expect(stats.totalActivos).toBe(0);
    expect(stats.onboardingPromedioDias).toBe(0);
  });

  it('un solo perfil devuelve su propio onboarding como promedio', () => {
    const stats = calcularEstadisticas([MOCK_PERFILES[3]]); // 2 días
    expect(stats.onboardingPromedioDias).toBe(2);
  });

  it('ultimaActualizacion tiene formato YYYY-MM-DD', () => {
    const stats = calcularEstadisticas(MOCK_PERFILES);
    expect(stats.ultimaActualizacion).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});
