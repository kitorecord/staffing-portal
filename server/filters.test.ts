/**
 * Tests para las funciones de búsqueda con lógica de relajación y autocomplete.
 *
 * Estas funciones operan sobre la BD; aquí testeamos la lógica de relajación
 * de seniority (SENIORITY_ADJACENT) y el filtrado de skills usando mocks.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';

// ─── Tests de lógica de relajación de seniority ──────────────────────────────
// Extraemos la lógica pura para testearla sin BD

const SENIORITY_ADJACENT: Record<string, string[]> = {
  Jr: ['Semi Sr'],
  'Semi Sr': ['Jr', 'Sr'],
  Sr: ['Semi Sr', 'Lead'],
  Lead: ['Sr'],
};

function getAdjacentSeniorities(seniority: string): string[] {
  return SENIORITY_ADJACENT[seniority] ?? [];
}

function getAllSenioritiesForSearch(seniority: string): string[] {
  return [seniority, ...getAdjacentSeniorities(seniority)];
}

describe('Lógica de relajación de seniority', () => {
  it('Jr tiene adyacente Semi Sr', () => {
    expect(getAdjacentSeniorities('Jr')).toEqual(['Semi Sr']);
  });

  it('Semi Sr tiene adyacentes Jr y Sr', () => {
    expect(getAdjacentSeniorities('Semi Sr')).toEqual(['Jr', 'Sr']);
  });

  it('Sr tiene adyacentes Semi Sr y Lead', () => {
    expect(getAdjacentSeniorities('Sr')).toEqual(['Semi Sr', 'Lead']);
  });

  it('Lead tiene adyacente Sr', () => {
    expect(getAdjacentSeniorities('Lead')).toEqual(['Sr']);
  });

  it('Seniority desconocido devuelve array vacío', () => {
    expect(getAdjacentSeniorities('Principal')).toEqual([]);
  });

  it('getAllSenioritiesForSearch incluye el seniority base y sus adyacentes', () => {
    const result = getAllSenioritiesForSearch('Sr');
    expect(result).toContain('Sr');
    expect(result).toContain('Semi Sr');
    expect(result).toContain('Lead');
    expect(result).toHaveLength(3);
  });
});

// ─── Tests de filtrado de skills ─────────────────────────────────────────────

type MockPerfil = {
  id: number;
  tipoRol: string;
  seniority: string;
  skills: Array<{ skill: { id: number; nombreSkill: string } }>;
};

function filterBySkills(perfiles: MockPerfil[], skillIds?: number[]): MockPerfil[] {
  if (!skillIds || skillIds.length === 0) return perfiles;
  return perfiles.filter((p) =>
    skillIds.every((sid) => p.skills.some((s) => s.skill.id === sid))
  );
}

const mockPerfiles: MockPerfil[] = [
  {
    id: 1,
    tipoRol: 'Developer',
    seniority: 'Sr',
    skills: [
      { skill: { id: 1, nombreSkill: 'React' } },
      { skill: { id: 2, nombreSkill: 'Node.js' } },
    ],
  },
  {
    id: 2,
    tipoRol: 'Developer',
    seniority: 'Semi Sr',
    skills: [
      { skill: { id: 1, nombreSkill: 'React' } },
      { skill: { id: 3, nombreSkill: 'Vue.js' } },
    ],
  },
  {
    id: 3,
    tipoRol: 'Arquitecto',
    seniority: 'Lead',
    skills: [
      { skill: { id: 4, nombreSkill: 'AWS' } },
      { skill: { id: 5, nombreSkill: 'Kubernetes' } },
    ],
  },
];

describe('Filtrado por skillIds', () => {
  it('Sin skillIds devuelve todos los perfiles', () => {
    expect(filterBySkills(mockPerfiles, undefined)).toHaveLength(3);
    expect(filterBySkills(mockPerfiles, [])).toHaveLength(3);
  });

  it('Filtra perfiles que tienen React (id=1)', () => {
    const result = filterBySkills(mockPerfiles, [1]);
    expect(result).toHaveLength(2);
    expect(result.map((p) => p.id)).toEqual([1, 2]);
  });

  it('Filtra perfiles que tienen React Y Node.js (ids 1 y 2)', () => {
    const result = filterBySkills(mockPerfiles, [1, 2]);
    expect(result).toHaveLength(1);
    expect(result[0].id).toBe(1);
  });

  it('Devuelve vacío si ningún perfil tiene todos los skills requeridos', () => {
    const result = filterBySkills(mockPerfiles, [1, 4]); // React + AWS - ninguno tiene ambos
    expect(result).toHaveLength(0);
  });

  it('Filtra correctamente con un skill que solo tiene un perfil', () => {
    const result = filterBySkills(mockPerfiles, [5]); // Kubernetes
    expect(result).toHaveLength(1);
    expect(result[0].id).toBe(3);
  });
});

// ─── Tests de autocomplete de skills (lógica de filtrado) ────────────────────

type MockSkill = { id: number; nombreSkill: string; categoria: string; activo: boolean };

function filterSkillsByQuery(allSkills: MockSkill[], query: string, limit = 10): MockSkill[] {
  const q = query.trim().toLowerCase();
  if (!q) return allSkills.slice(0, limit);
  return allSkills
    .filter((s) => s.nombreSkill.toLowerCase().includes(q))
    .slice(0, limit);
}

const mockSkills: MockSkill[] = [
  { id: 1, nombreSkill: 'React', categoria: 'frontend', activo: true },
  { id: 2, nombreSkill: 'React Native', categoria: 'mobile', activo: true },
  { id: 3, nombreSkill: 'Node.js', categoria: 'backend', activo: true },
  { id: 4, nombreSkill: 'Redux', categoria: 'frontend', activo: true },
  { id: 5, nombreSkill: 'Azure', categoria: 'cloud', activo: true },
  { id: 6, nombreSkill: 'AWS', categoria: 'cloud', activo: true },
];

describe('Autocomplete de skills', () => {
  it('Query vacío devuelve todos los skills hasta el límite', () => {
    expect(filterSkillsByQuery(mockSkills, '', 10)).toHaveLength(6);
    expect(filterSkillsByQuery(mockSkills, '', 3)).toHaveLength(3);
  });

  it('Busca "react" (case-insensitive) y devuelve React y React Native', () => {
    const result = filterSkillsByQuery(mockSkills, 'react');
    expect(result).toHaveLength(2);
    expect(result.map((s) => s.nombreSkill)).toContain('React');
    expect(result.map((s) => s.nombreSkill)).toContain('React Native');
  });

  it('Busca "AZURE" (mayúsculas) y encuentra Azure', () => {
    const result = filterSkillsByQuery(mockSkills, 'AZURE');
    expect(result).toHaveLength(1);
    expect(result[0].nombreSkill).toBe('Azure');
  });

  it('Respeta el límite de resultados', () => {
    const result = filterSkillsByQuery(mockSkills, 're', 1);
    expect(result).toHaveLength(1);
  });

  it('Query sin coincidencias devuelve array vacío', () => {
    const result = filterSkillsByQuery(mockSkills, 'python');
    expect(result).toHaveLength(0);
  });
});
