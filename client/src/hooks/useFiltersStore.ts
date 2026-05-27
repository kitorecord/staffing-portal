/**
 * useFiltersStore - Hook centralizado para el estado de filtros del catálogo.
 *
 * Responsabilidades:
 * - Mantener FiltersState como fuente única de verdad.
 * - Sincronizar con URL query params para búsquedas compartibles.
 * - Exponer helpers para aplicar/limpiar filtros y presets.
 * - Detectar si un preset está activo o fue "customizado" por el usuario.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation } from 'wouter';

export type FiltersState = {
  roles: string[];
  seniorities: string[];
  modes: string[];
  /** Skills seleccionados como objetos { id, name } */
  skills: Array<{ id: number; name: string }>;
  /** ID del preset activo, null si no hay preset o fue customizado */
  activePresetId: string | null;
  /** true si el preset fue modificado manualmente después de aplicarse */
  presetCustomized: boolean;
  searchText: string;
};

export type PresetConfig = {
  id: string;
  label: string;
  filters: Pick<FiltersState, 'roles' | 'seniorities' | 'modes'>;
};

// ─── Presets centralizados ──────────────────────────────────────────────────
export const TEAM_PRESETS: PresetConfig[] = [
  {
    id: 'equipo_desarrollo_web',
    label: 'Equipo Desarrollo Web',
    filters: {
      roles: ['Developer'],
      seniorities: ['Sr', 'Semi Sr'],
      modes: ['remoto', 'hibrido'],
    },
  },
  {
    id: 'arquitectura_devops',
    label: 'Arquitectura & DevOps',
    filters: {
      roles: ['Arquitecto', 'Ingeniero DevOps'],
      seniorities: ['Sr', 'Lead'],
      modes: [],
    },
  },
];

// ─── Estado inicial ──────────────────────────────────────────────────────────
const DEFAULT_FILTERS: FiltersState = {
  roles: [],
  seniorities: [],
  modes: [],
  skills: [],
  activePresetId: null,
  presetCustomized: false,
  searchText: '',
};

// ─── Helpers de serialización URL ───────────────────────────────────────────
function filtersToParams(f: FiltersState): URLSearchParams {
  const p = new URLSearchParams();
  if (f.roles.length) p.set('roles', f.roles.join(','));
  if (f.seniorities.length) p.set('seniorities', f.seniorities.join(','));
  if (f.modes.length) p.set('modes', f.modes.join(','));
  if (f.skills.length) {
    p.set('skillIds', f.skills.map((s) => s.id).join(','));
    p.set('skillNames', f.skills.map((s) => encodeURIComponent(s.name)).join(','));
  }
  if (f.searchText) p.set('q', f.searchText);
  if (f.activePresetId) p.set('preset', f.activePresetId);
  return p;
}

function paramsToFilters(search: string): FiltersState {
  const p = new URLSearchParams(search);
  const skillIds = p.get('skillIds')?.split(',').map(Number).filter(Boolean) ?? [];
  const skillNames = p.get('skillNames')?.split(',').map(decodeURIComponent) ?? [];
  const skills = skillIds.map((id, i) => ({ id, name: skillNames[i] ?? String(id) }));
  return {
    roles: p.get('roles') ? p.get('roles')!.split(',') : [],
    seniorities: p.get('seniorities') ? p.get('seniorities')!.split(',') : [],
    modes: p.get('modes') ? p.get('modes')!.split(',') : [],
    skills,
    activePresetId: p.get('preset') ?? null,
    presetCustomized: false,
    searchText: p.get('q') ?? '',
  };
}

// ─── Hook principal ──────────────────────────────────────────────────────────
export function useFiltersStore() {
  const [, setLocation] = useLocation();

  // Inicializar desde URL si hay params
  const [filters, setFilters] = useState<FiltersState>(() => {
    if (typeof window !== 'undefined' && window.location.search) {
      return paramsToFilters(window.location.search);
    }
    return DEFAULT_FILTERS;
  });

  // Ref para evitar loop de sincronización URL → estado → URL
  const isSyncingFromUrl = useRef(false);

  // Sincronizar URL cuando cambian los filtros
  useEffect(() => {
    if (isSyncingFromUrl.current) return;
    const params = filtersToParams(filters);
    const newSearch = params.toString();
    const currentSearch = window.location.search.replace(/^\?/, '');
    if (newSearch !== currentSearch) {
      const newUrl = newSearch ? `/perfiles?${newSearch}` : '/perfiles';
      // Usar history.replaceState para no agregar entradas al historial en cada keystroke
      window.history.replaceState(null, '', newUrl);
    }
  }, [filters]);

  // ── Toggle de un valor en un array de filtros ──
  const toggleArrayFilter = useCallback(
    (key: 'roles' | 'seniorities' | 'modes', value: string) => {
      setFilters((prev) => {
        const arr = prev[key];
        const next = arr.includes(value) ? arr.filter((v) => v !== value) : [...arr, value];
        // Si hay un preset activo y el usuario cambia filtros manualmente → marcar como customizado
        const presetCustomized = prev.activePresetId !== null;
        return { ...prev, [key]: next, presetCustomized };
      });
    },
    []
  );

  // ── Agregar/quitar skill seleccionado ──
  const toggleSkill = useCallback((skill: { id: number; name: string }) => {
    setFilters((prev) => {
      const exists = prev.skills.some((s) => s.id === skill.id);
      const next = exists
        ? prev.skills.filter((s) => s.id !== skill.id)
        : [...prev.skills, skill];
      const presetCustomized = prev.activePresetId !== null;
      return { ...prev, skills: next, presetCustomized };
    });
  }, []);

  // ── Quitar un skill por ID ──
  const removeSkill = useCallback((skillId: number) => {
    setFilters((prev) => ({
      ...prev,
      skills: prev.skills.filter((s) => s.id !== skillId),
      presetCustomized: prev.activePresetId !== null,
    }));
  }, []);

  // ── Actualizar texto de búsqueda ──
  const setSearchText = useCallback((text: string) => {
    setFilters((prev) => ({ ...prev, searchText: text }));
  }, []);

  // ── Aplicar preset ──
  const applyPreset = useCallback((preset: PresetConfig) => {
    setFilters({
      ...DEFAULT_FILTERS,
      roles: [...preset.filters.roles],
      seniorities: [...preset.filters.seniorities],
      modes: [...preset.filters.modes],
      activePresetId: preset.id,
      presetCustomized: false,
    });
  }, []);

  // ── Limpiar todos los filtros ──
  const clearAll = useCallback(() => {
    setFilters(DEFAULT_FILTERS);
  }, []);

  // ── Quitar un filtro específico por key+value ──
  const removeFilter = useCallback(
    (key: 'roles' | 'seniorities' | 'modes', value: string) => {
      setFilters((prev) => ({
        ...prev,
        [key]: (prev[key] as string[]).filter((v) => v !== value),
        presetCustomized: prev.activePresetId !== null,
      }));
    },
    []
  );

  // ── Chips de filtros activos para FilterChipsBar ──
  const activeChips = useMemo(() => {
    const chips: Array<{ key: string; label: string; onRemove: () => void }> = [];

    if (filters.activePresetId && !filters.presetCustomized) {
      const preset = TEAM_PRESETS.find((p) => p.id === filters.activePresetId);
      if (preset) {
        chips.push({
          key: `preset:${filters.activePresetId}`,
          label: `Equipo: ${preset.label}`,
          onRemove: clearAll,
        });
        return chips; // cuando el preset está limpio, mostrar solo el chip de preset
      }
    }

    filters.roles.forEach((r) =>
      chips.push({ key: `role:${r}`, label: r, onRemove: () => removeFilter('roles', r) })
    );
    filters.seniorities.forEach((s) =>
      chips.push({ key: `seniority:${s}`, label: s, onRemove: () => removeFilter('seniorities', s) })
    );
    filters.modes.forEach((m) => {
      const label = m === 'remoto' ? 'Remoto' : m === 'hibrido' ? 'Híbrido' : 'Presencial';
      chips.push({ key: `mode:${m}`, label, onRemove: () => removeFilter('modes', m) });
    });
    filters.skills.forEach((s) =>
      chips.push({ key: `skill:${s.id}`, label: s.name, onRemove: () => removeSkill(s.id) })
    );
    if (filters.searchText) {
      chips.push({
        key: 'search',
        label: `"${filters.searchText}"`,
        onRemove: () => setSearchText(''),
      });
    }

    return chips;
  }, [filters, clearAll, removeFilter, removeSkill, setSearchText]);

  const hasActiveFilters = useMemo(
    () =>
      filters.roles.length > 0 ||
      filters.seniorities.length > 0 ||
      filters.modes.length > 0 ||
      filters.skills.length > 0 ||
      filters.searchText.length > 0,
    [filters]
  );

  return {
    filters,
    activeChips,
    hasActiveFilters,
    toggleArrayFilter,
    toggleSkill,
    removeSkill,
    setSearchText,
    applyPreset,
    clearAll,
    removeFilter,
  };
}
