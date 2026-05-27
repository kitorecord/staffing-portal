/**
 * ProfilesList - Catálogo de Perfiles Especialistas TI
 *
 * Mejoras UX Ronda 3:
 * - Estado de filtros centralizado en useFiltersStore (FiltersState normalizado)
 * - Autocomplete de skills con debounce 250ms y selección múltiple
 * - Presets con estado visual "seleccionado" (borde naranjo) y chip "Equipo: X"
 * - Búsqueda relajada vía trpc.public.buscarPerfiles (similarResults flag)
 * - Sincronización de filtros con URL query params (/perfiles?roles=Developer&...)
 * - Skeletons de carga en el listado
 * - FilterChipsBar con chips individuales y "Limpiar filtros"
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation } from 'wouter';
import { Button } from '@/components/ui/button';
import {
  ArrowUpDown,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Copy,
  GitCompare,
  Lightbulb,
  Loader2,
  Search,
  Server,
  ShoppingCart,
  Users,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { useCart } from '@/contexts/CartContext';
import { trpc } from '@/lib/trpc';
import { FilterChipsBar } from '@/components/FilterChipsBar';
import { MobileNav } from '@/components/MobileNav';
import { CompareModal } from '@/components/CompareModal';
import { TEAM_PRESETS, useFiltersStore } from '@/hooks/useFiltersStore';

// ─── Constantes de opciones ──────────────────────────────────────────────────
const ROL_OPTIONS = [
  'Developer',
  'Arquitecto',
  'Ingeniero de Software',
  'Ingeniero DevOps',
  'AI Developer',
  'Data Scientist',
  'Analista',
];
const SENIORITY_OPTIONS = ['Jr', 'Semi Sr', 'Sr', 'Lead'];
const MODE_OPTIONS = ['remoto', 'hibrido', 'presencial'];
const MODE_LABELS: Record<string, string> = {
  remoto: 'Remoto',
  hibrido: 'Híbrido',
  presencial: 'Presencial',
};

// ─── Tipos ───────────────────────────────────────────────────────────────────
type PerfilAPI = {
  id: number;
  nombrePerfil: string;
  tipoRol: string;
  seniority: string;
  modalidad: string;
  tarifaUfMin: string | number;
  tarifaUfMax: string | number;
  tiempoOnboardingDias: number;
  descripcionComercial?: string | null;
  industriasObjetivo?: string | null;
  skills: Array<{ skill: { id: number; nombreSkill: string; categoria: string }; nivel: string }>;
  idiomas: Array<{ idioma: { id: number; nombreIdioma: string }; nivel: string }>;
};

// ─── Componente de Autocomplete de Skills ────────────────────────────────────
function SkillsAutocomplete({
  selectedSkills,
  onToggle,
}: {
  selectedSkills: Array<{ id: number; name: string }>;
  onToggle: (skill: { id: number; name: string }) => void;
}) {
  const [inputValue, setInputValue] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Debounce 250ms
  const handleInput = (val: string) => {
    setInputValue(val);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      setDebouncedQuery(val);
      if (val.length > 0) setIsOpen(true);
    }, 250);
  };

  const { data: suggestions, isLoading: loadingSuggestions } =
    trpc.public.autocompleteSkills.useQuery(
      { query: debouncedQuery, limit: 8 },
      {
        enabled: debouncedQuery.length > 0,
        staleTime: 30_000,
      }
    );

  // Cerrar al hacer clic fuera
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const handleSelect = (skill: { id: number; nombreSkill: string }) => {
    onToggle({ id: skill.id, name: skill.nombreSkill });
    setInputValue('');
    setDebouncedQuery('');
    setIsOpen(false);
  };

  return (
    <div ref={containerRef} className="relative">
      {/* Chips de skills seleccionados dentro del input */}
      {selectedSkills.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mb-2">
          {selectedSkills.map((s) => (
            <span
              key={s.id}
              className="inline-flex items-center gap-1 px-2.5 py-1 bg-orange-100 text-orange-800 text-xs font-semibold rounded-full border border-orange-200"
            >
              {s.name}
              <button
                onClick={() => onToggle(s)}
                className="hover:text-orange-600 ml-0.5"
                aria-label={`Quitar ${s.name}`}
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          ))}
        </div>
      )}

      {/* Input de búsqueda */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
        <input
          type="text"
          value={inputValue}
          onChange={(e) => handleInput(e.target.value)}
          onFocus={() => {
            if (debouncedQuery.length > 0) setIsOpen(true);
          }}
          placeholder="Ej: React, Azure, Python..."
          className="w-full pl-9 pr-8 py-2.5 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-400 focus:border-transparent bg-white"
          aria-autocomplete="list"
          aria-expanded={isOpen}
        />
        {loadingSuggestions && (
          <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-orange-400 animate-spin" />
        )}
        {!loadingSuggestions && inputValue && (
          <button
            onClick={() => {
              setInputValue('');
              setDebouncedQuery('');
              setIsOpen(false);
            }}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Dropdown de sugerencias */}
      {isOpen && suggestions && suggestions.length > 0 && (
        <div className="absolute z-50 w-full mt-1 bg-white border border-gray-200 rounded-lg shadow-lg overflow-hidden">
          {suggestions.map((skill) => {
            const isSelected = selectedSkills.some((s) => s.id === skill.id);
            return (
              <button
                key={skill.id}
                onClick={() => handleSelect(skill)}
                className={`w-full text-left px-4 py-2.5 text-sm flex items-center justify-between hover:bg-orange-50 transition-colors ${
                  isSelected ? 'bg-orange-50 text-orange-800 font-semibold' : 'text-gray-700'
                }`}
              >
                <span>{skill.nombreSkill}</span>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-gray-400 capitalize">{skill.categoria}</span>
                  {isSelected && <Check className="w-3.5 h-3.5 text-orange-500" />}
                </div>
              </button>
            );
          })}
        </div>
      )}

      {isOpen && debouncedQuery.length > 0 && !loadingSuggestions && (!suggestions || suggestions.length === 0) && (
        <div className="absolute z-50 w-full mt-1 bg-white border border-gray-200 rounded-lg shadow-lg px-4 py-3 text-sm text-gray-500">
          Sin resultados para "{debouncedQuery}"
        </div>
      )}
    </div>
  );
}

// ─── Skeleton de tarjeta de perfil ───────────────────────────────────────────
function ProfileCardSkeleton() {
  return (
    <div className="bg-white border border-gray-200 rounded-xl p-6 animate-pulse">
      <div className="grid md:grid-cols-3 gap-6">
        <div className="space-y-3">
          <div className="h-6 bg-gray-200 rounded w-3/4" />
          <div className="h-4 bg-gray-200 rounded w-1/2" />
          <div className="flex gap-2">
            <div className="h-6 bg-gray-200 rounded-full w-16" />
            <div className="h-6 bg-gray-200 rounded-full w-20" />
          </div>
        </div>
        <div className="space-y-3">
          <div className="h-4 bg-gray-200 rounded w-1/4" />
          <div className="flex gap-1.5 flex-wrap">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-6 bg-gray-200 rounded-full w-16" />
            ))}
          </div>
        </div>
        <div className="space-y-3">
          <div className="h-8 bg-gray-200 rounded w-1/2" />
          <div className="h-4 bg-gray-200 rounded w-3/4" />
          <div className="h-9 bg-gray-200 rounded-lg" />
        </div>
      </div>
    </div>
  );
}

// ─── Tipos para comparador ───────────────────────────────────────────────────
type SortOption = 'tarifaAsc' | 'tarifaDesc' | 'onboardingAsc' | 'reciente';
const SORT_LABELS: Record<SortOption, string> = {
  tarifaAsc: 'Tarifa: menor a mayor',
  tarifaDesc: 'Tarifa: mayor a menor',
  onboardingAsc: 'Onboarding más rápido',
  reciente: 'Más reciente',
};
const PAGE_SIZE = 12;

// ─── Página principal ─────────────────────────────────────────────────────────
export default function ProfilesList() {
  const [, setLocation] = useLocation();
  const { getItemCount } = useCart();
  const profilesRef = useRef<HTMLDivElement>(null);

  // Ordenamiento y paginación
  const [sortBy, setSortBy] = useState<SortOption | undefined>(undefined);
  const [page, setPage] = useState(1);
  const [showSortMenu, setShowSortMenu] = useState(false);
  const sortMenuRef = useRef<HTMLDivElement>(null);

  // Comparador: hasta 3 perfiles seleccionados
  const [compareIds, setCompareIds] = useState<number[]>([]);
  const [showCompareModal, setShowCompareModal] = useState(false);

  // Cerrar menú de ordenamiento al hacer clic fuera
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (sortMenuRef.current && !sortMenuRef.current.contains(e.target as Node)) {
        setShowSortMenu(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const {
    filters,
    activeChips,
    hasActiveFilters,
    toggleArrayFilter,
    toggleSkill,
    setSearchText,
    applyPreset,
    clearAll,
  } = useFiltersStore();

  // Resetear página al cambiar filtros u ordenamiento
  useEffect(() => { setPage(1); }, [filters, sortBy]);

  // ── Query principal: buscarPerfiles con lógica de relajación ──
  const {
    data: searchResult,
    isLoading,
    error,
  } = trpc.public.buscarPerfiles.useQuery(
    {
      tipoRol: filters.roles[0] || undefined,
      seniority: filters.seniorities[0] || undefined,
      modalidad: filters.modes[0] || undefined,
      skillIds: filters.skills.map((s) => s.id).length > 0
        ? filters.skills.map((s) => s.id)
        : undefined,
      sortBy,
      page,
      pageSize: PAGE_SIZE,
    },
    { staleTime: 10_000 }
  );

  // ── Query para total del catálogo (sin filtros) ──
  const { data: todosPerfiles } = trpc.public.buscarPerfiles.useQuery(
    {},
    { staleTime: 60_000 }
  );
  const totalCatalogo = todosPerfiles?.total ?? 0;

  // ── Filtrado en tiempo real por texto libre (client-side) ──
  const displayProfiles = useMemo(() => {
    const base = searchResult?.results ?? [];
    const q = filters.searchText.trim().toLowerCase();
    if (!q) return base;
    return base.filter((p) => {
      const inRol = p.tipoRol.toLowerCase().includes(q);
      const inSeniority = p.seniority.toLowerCase().includes(q);
      const inModalidad = p.modalidad.toLowerCase().includes(q);
      const inDesc = (p.descripcionComercial ?? '').toLowerCase().includes(q);
      const inIndustrias = (p.industriasObjetivo ?? '').toLowerCase().includes(q);
      const inSkills = p.skills.some((s: any) =>
        s.skill.nombreSkill.toLowerCase().includes(q)
      );
      return inRol || inSeniority || inModalidad || inDesc || inIndustrias || inSkills;
    });
  }, [searchResult, filters.searchText]);

  const isSimilar = searchResult?.similarResults ?? false;
  const resultCount = searchResult?.total ?? displayProfiles.length;
  const totalPages = (searchResult as any)?.totalPages ?? 1;
  const cartCount = getItemCount();

  // ── Comparador: toggle selección de perfil ──
  const toggleCompare = useCallback((id: number) => {
    setCompareIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 3) {
        toast.error('Solo puedes comparar hasta 3 perfiles a la vez.');
        return prev;
      }
      return [...prev, id];
    });
  }, []);

  // ── Copiar URL con filtros actuales ──
  const copySearchUrl = useCallback(() => {
    navigator.clipboard.writeText(window.location.href).then(() => {
      toast.success('Enlace de búsqueda copiado al portapapeles.');
    });
  }, []);

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      {/* ── Header ── */}
      <header className="border-b border-gray-100 sticky top-0 bg-white z-50 shadow-sm">
        <div className="container py-4 flex items-center justify-between">
          <div
            className="flex items-center gap-3 cursor-pointer"
            onClick={() => setLocation('/')}
          >
            <img src="/logo-st.png" alt="ST Logo" className="h-12 w-auto" />
          </div>
          <div className="flex items-center gap-4">
            <MobileNav currentPath="/perfiles" />
            <span className="text-sm text-gray-500 hidden md:block">
              {isLoading ? (
                <span className="text-gray-400">Cargando catálogo...</span>
              ) : (
                <>
                  <span className="font-bold text-orange-600">{resultCount}</span>
                  <span className="text-gray-500"> de {totalCatalogo} perfiles</span>
                </>
              )}
            </span>
            <Button
              onClick={() => setLocation('/carrito')}
              className="relative bg-orange-600 hover:bg-orange-700 text-white px-4 py-2 rounded-lg flex items-center gap-2 transition-all duration-300"
            >
              <ShoppingCart className="w-5 h-5" />
              <span>Carrito</span>
              {cartCount > 0 && (
                <span className="absolute -top-2 -right-2 bg-red-500 text-white text-xs font-bold w-6 h-6 rounded-full flex items-center justify-center">
                  {cartCount}
                </span>
              )}
            </Button>
          </div>
        </div>
      </header>

      <main className="flex-1 container py-10">
        <div className="grid lg:grid-cols-[280px_1fr] gap-8">

          {/* ── PANEL IZQUIERDO: Filtros ── */}
          <aside className="space-y-6">
            <div>
              <h2 className="text-lg font-bold text-gray-900">Filtrar Perfiles</h2>
              <p className="text-xs text-gray-500 pt-1">Resultados en tiempo real.</p>
            </div>

            {/* AUTOCOMPLETE DE SKILLS - Deshabilitado temporalmente
                Para reactivar: descomentar este bloque y el import de toggleSkill en useFiltersStore
            <div className="space-y-2">
              <label className="text-xs font-semibold text-gray-600 uppercase tracking-wide">
                Buscar por skill o tecnología
              </label>
              <SkillsAutocomplete
                selectedSkills={filters.skills}
                onToggle={toggleSkill}
              />
            </div>
            */}

            {/* Búsqueda por texto libre */}
            <div className="space-y-2">
              <label className="text-xs font-semibold text-gray-600 uppercase tracking-wide">
                Palabra clave
              </label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type="text"
                  value={filters.searchText}
                  onChange={(e) => setSearchText(e.target.value)}
                  placeholder="Ej: Desarrollador, Ingeniero DevOps, Arquitecto"
                  className="w-full pl-9 pr-4 py-2.5 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-400 focus:border-transparent bg-white"
                />
                {filters.searchText && (
                  <button
                    onClick={() => setSearchText('')}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>

            {/* Presets de equipos frecuentes */}
            <div className="space-y-2">
              <label className="text-xs font-semibold text-gray-600 uppercase tracking-wide">
                Equipos frecuentes
              </label>
              <div className="space-y-2">
                {TEAM_PRESETS.map((preset) => {
                  const Icon = preset.id === 'equipo_desarrollo_web' ? Users : Server;
                  const isActive =
                    filters.activePresetId === preset.id && !filters.presetCustomized;
                  const isCustomized =
                    filters.activePresetId === preset.id && filters.presetCustomized;
                  return (
                    <button
                      key={preset.id}
                      onClick={() => {
                        if (isActive) {
                          clearAll();
                        } else {
                          applyPreset(preset);
                          profilesRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                        }
                      }}
                      className={`w-full text-left px-3 py-2.5 rounded-lg border transition-all duration-200 group ${
                        isActive
                          ? 'border-orange-500 bg-orange-50 shadow-sm'
                          : isCustomized
                          ? 'border-orange-300 bg-orange-50/50'
                          : 'border-gray-200 bg-white hover:border-orange-400 hover:bg-orange-50'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Icon
                            className={`w-4 h-4 ${
                              isActive ? 'text-orange-600' : 'text-orange-500 group-hover:text-orange-600'
                            }`}
                          />
                          <span
                            className={`text-sm font-semibold ${
                              isActive
                                ? 'text-orange-700'
                                : 'text-gray-800 group-hover:text-orange-700'
                            }`}
                          >
                            {preset.label}
                          </span>
                        </div>
                        {isActive && (
                          <span className="text-xs text-orange-500 font-medium">Activo</span>
                        )}
                        {isCustomized && (
                          <span className="text-xs text-orange-400 font-medium">Modificado</span>
                        )}
                      </div>
                      <p className="text-xs text-gray-500 mt-0.5 pl-6">
                        {preset.filters.roles.join(', ')} ·{' '}
                        {preset.filters.seniorities.join(', ')}
                        {preset.filters.modes.length > 0
                          ? ` · ${preset.filters.modes.map((m) => MODE_LABELS[m]).join('/')}`
                          : ''}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Filtro: Rol */}
            <div className="space-y-2">
              <label className="text-xs font-semibold text-gray-600 uppercase tracking-wide">Rol</label>
              <div className="space-y-1.5">
                {ROL_OPTIONS.map((role) => {
                  const isSelected = filters.roles.includes(role);
                  return (
                    <button
                      key={role}
                      onClick={() => toggleArrayFilter('roles', role)}
                      className={`w-full text-left px-3 py-2 rounded-lg border transition-all duration-200 text-sm ${
                        isSelected
                          ? 'border-orange-500 bg-orange-50 text-orange-900 font-semibold'
                          : 'border-gray-200 bg-white text-gray-700 hover:border-orange-300 hover:bg-orange-50/50'
                      }`}
                    >
                      {role}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Filtro: Seniority (chips en fila) */}
            <div className="space-y-2">
              <label className="text-xs font-semibold text-gray-600 uppercase tracking-wide">
                Seniority
              </label>
              <div className="flex flex-wrap gap-2">
                {SENIORITY_OPTIONS.map((seniority) => {
                  const isSelected = filters.seniorities.includes(seniority);
                  return (
                    <button
                      key={seniority}
                      onClick={() => toggleArrayFilter('seniorities', seniority)}
                      className={`px-3 py-1.5 rounded-full border text-sm font-medium transition-all duration-200 ${
                        isSelected
                          ? 'border-orange-500 bg-orange-500 text-white'
                          : 'border-gray-300 bg-white text-gray-700 hover:border-orange-400 hover:text-orange-700'
                      }`}
                    >
                      {seniority}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Filtro: Modo (pill buttons horizontales) */}
            <div className="space-y-2">
              <label className="text-xs font-semibold text-gray-600 uppercase tracking-wide">
                Modo de trabajo
              </label>
              <div className="flex gap-1.5 flex-wrap">
                {MODE_OPTIONS.map((mode) => {
                  const isSelected = filters.modes.includes(mode);
                  return (
                    <button
                      key={mode}
                      onClick={() => toggleArrayFilter('modes', mode)}
                      className={`px-4 py-2 rounded-full border text-sm font-medium transition-all duration-200 ${
                        isSelected
                          ? 'border-orange-500 bg-orange-500 text-white'
                          : 'border-gray-300 bg-white text-gray-700 hover:border-orange-400 hover:text-orange-700'
                      }`}
                    >
                      {MODE_LABELS[mode]}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Limpiar filtros */}
            {hasActiveFilters && (
              <button
                onClick={clearAll}
                className="w-full text-sm text-gray-500 hover:text-red-600 border border-gray-200 hover:border-red-300 rounded-lg py-2 transition-all duration-200"
              >
                Limpiar todos los filtros
              </button>
            )}
          </aside>

          {/* ── PANEL DERECHO: Resultados ── */}
          <section ref={profilesRef} className="space-y-4 scroll-mt-24">

            {/* Encabezado de resultados */}
            <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
              <div>
                <h2 className="text-2xl font-bold text-gray-900">
                  Catálogo de Perfiles Especialistas TI
                </h2>
                <p className="text-sm text-gray-500 pt-1">
                  {isLoading ? (
                    'Cargando perfiles...'
                  ) : (
                    <>
                      Mostrando{' '}
                      <span className="font-semibold text-orange-600">
                        {displayProfiles.length}
                      </span>{' '}
                      de{' '}
                      <span className="font-semibold">{resultCount}</span> perfiles
                      {totalPages > 1 && (
                        <span className="text-gray-400"> · página {page} de {totalPages}</span>
                      )}
                    </>
                  )}
                </p>
              </div>
              {/* Controles: Ordenar + Copiar URL */}
              <div className="flex items-center gap-2 flex-shrink-0">
                {/* Botón copiar URL */}
                <button
                  onClick={copySearchUrl}
                  title="Copiar enlace de búsqueda"
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-sm text-gray-600 border border-gray-200 rounded-lg hover:border-orange-400 hover:text-orange-600 bg-white transition-all duration-200"
                >
                  <Copy className="w-4 h-4" />
                  <span className="hidden sm:inline">Copiar enlace</span>
                </button>
                {/* Selector de ordenamiento */}
                <div ref={sortMenuRef} className="relative">
                  <button
                    onClick={() => setShowSortMenu((v) => !v)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-sm text-gray-600 border border-gray-200 rounded-lg hover:border-orange-400 hover:text-orange-600 bg-white transition-all duration-200"
                  >
                    <ArrowUpDown className="w-4 h-4" />
                    <span className="hidden sm:inline">
                      {sortBy ? SORT_LABELS[sortBy] : 'Ordenar por'}
                    </span>
                    <ChevronDown className="w-3.5 h-3.5" />
                  </button>
                  {showSortMenu && (
                    <div className="absolute right-0 top-full mt-1 w-52 bg-white border border-gray-200 rounded-lg shadow-lg z-40 overflow-hidden">
                      <button
                        onClick={() => { setSortBy(undefined); setShowSortMenu(false); }}
                        className={`w-full text-left px-4 py-2.5 text-sm hover:bg-orange-50 transition-colors ${
                          !sortBy ? 'text-orange-700 font-semibold bg-orange-50' : 'text-gray-700'
                        }`}
                      >
                        Relevancia (defecto)
                      </button>
                      {(Object.keys(SORT_LABELS) as SortOption[]).map((key) => (
                        <button
                          key={key}
                          onClick={() => { setSortBy(key); setShowSortMenu(false); }}
                          className={`w-full text-left px-4 py-2.5 text-sm hover:bg-orange-50 transition-colors ${
                            sortBy === key ? 'text-orange-700 font-semibold bg-orange-50' : 'text-gray-700'
                          }`}
                        >
                          {SORT_LABELS[key]}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                {/* Botón comparador */}
                {compareIds.length > 0 && (
                  <button
                    onClick={() => setShowCompareModal(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-semibold text-white bg-orange-600 hover:bg-orange-700 rounded-lg transition-all duration-200"
                  >
                    <GitCompare className="w-4 h-4" />
                    Comparar ({compareIds.length})
                  </button>
                )}
              </div>
            </div>

            {/* FilterChipsBar */}
            <FilterChipsBar chips={activeChips} onClearAll={clearAll} />

            {/* Banner de resultados similares */}
            {isSimilar && hasActiveFilters && (
              <div className="flex items-start gap-3 bg-amber-50 border border-amber-200 rounded-lg px-5 py-4">
                <Lightbulb className="w-5 h-5 text-amber-600 mt-0.5 flex-shrink-0" />
                <div>
                  <p className="text-sm font-semibold text-amber-800">
                    Sin coincidencias exactas para esta combinación de filtros.
                  </p>
                  <p className="text-sm text-amber-700 pt-0.5">
                    Te mostramos perfiles similares que podrían ajustarse a tu búsqueda. Puedes
                    ajustar los filtros o contactarnos para una búsqueda personalizada.
                  </p>
                </div>
              </div>
            )}

            {/* Lista de perfiles */}
            {isLoading ? (
              <div className="grid gap-5">
                {[1, 2, 3].map((i) => (
                  <ProfileCardSkeleton key={i} />
                ))}
              </div>
            ) : error ? (
              <div className="text-center py-12">
                <p className="text-red-600">
                  Error al cargar perfiles. Por favor intenta nuevamente.
                </p>
              </div>
            ) : displayProfiles.length === 0 ? (
              <div className="text-center py-12 space-y-3 bg-white rounded-xl border border-gray-200">
                <p className="text-gray-600 text-lg font-medium">
                  No hay perfiles que coincidan con tu búsqueda.
                </p>
                <p className="text-gray-500 text-sm">
                  Prueba ajustando los filtros o contáctanos en{' '}
                  <a
                    href="mailto:contacto.outsourcing@st-computacion.com"
                    className="text-orange-600 hover:underline"
                  >
                    contacto.outsourcing@st-computacion.com
                  </a>
                </p>
                <button
                  onClick={clearAll}
                  className="mt-2 text-sm text-orange-600 hover:underline font-medium"
                >
                  Ver todos los perfiles
                </button>
              </div>
            ) : (
              <>
                <div className="grid gap-5">
                  {displayProfiles.map((perfil) => (
                    <ProfileCard
                      key={perfil.id}
                      perfil={perfil as PerfilAPI}
                      isSuggested={isSimilar}
                      searchText={filters.searchText}
                      selectedSkillIds={filters.skills.map((s) => s.id)}
                      onViewDetails={() => setLocation(`/perfil/${perfil.id}`)}
                      isInCompare={compareIds.includes(perfil.id)}
                      onToggleCompare={() => toggleCompare(perfil.id)}
                    />
                  ))}
                </div>
                {/* Paginación */}
                {totalPages > 1 && (
                  <div className="flex items-center justify-center gap-2 pt-4">
                    <button
                      onClick={() => { setPage((p) => Math.max(1, p - 1)); profilesRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }}
                      disabled={page <= 1}
                      className="inline-flex items-center gap-1 px-3 py-2 text-sm border border-gray-200 rounded-lg bg-white hover:border-orange-400 hover:text-orange-600 disabled:opacity-40 disabled:cursor-not-allowed transition-all duration-200"
                    >
                      <ChevronLeft className="w-4 h-4" /> Anterior
                    </button>
                    {Array.from({ length: Math.min(totalPages, 7) }, (_, i) => {
                      const pageNum = totalPages <= 7 ? i + 1 : (
                        page <= 4 ? i + 1 :
                        page >= totalPages - 3 ? totalPages - 6 + i :
                        page - 3 + i
                      );
                      return (
                        <button
                          key={pageNum}
                          onClick={() => { setPage(pageNum); profilesRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }}
                          className={`w-9 h-9 text-sm rounded-lg border transition-all duration-200 ${
                            pageNum === page
                              ? 'border-orange-500 bg-orange-500 text-white font-bold'
                              : 'border-gray-200 bg-white text-gray-700 hover:border-orange-400 hover:text-orange-600'
                          }`}
                        >
                          {pageNum}
                        </button>
                      );
                    })}
                    <button
                      onClick={() => { setPage((p) => Math.min(totalPages, p + 1)); profilesRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }}
                      disabled={page >= totalPages}
                      className="inline-flex items-center gap-1 px-3 py-2 text-sm border border-gray-200 rounded-lg bg-white hover:border-orange-400 hover:text-orange-600 disabled:opacity-40 disabled:cursor-not-allowed transition-all duration-200"
                    >
                      Siguiente <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </>
            )}
          </section>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-gray-100 bg-white mt-12">
        <div className="container py-8 text-center text-sm text-gray-500">
          <p>
            © 2026 ST - Personas, Procesos, Tecnología. ·{' '}
            <a
              href="mailto:contacto.outsourcing@st-computacion.com"
              className="text-orange-600 hover:underline"
            >
              contacto.outsourcing@st-computacion.com
            </a>
          </p>
        </div>
      </footer>

      {/* Comparador Modal */}
      {showCompareModal && compareIds.length > 0 && (
        <CompareModal
          profiles={displayProfiles.filter((p) => compareIds.includes(p.id)) as any}
          onClose={() => setShowCompareModal(false)}
          onRemove={(id) => {
            setCompareIds((prev) => prev.filter((x) => x !== id));
            if (compareIds.length <= 1) setShowCompareModal(false);
          }}
          onAddToCart={(perfil: any) => {
            const { addItem } = useCart();
            addItem(
              {
                id: perfil.id,
                role: perfil.tipoRol,
                seniority: perfil.seniority,
                mode: perfil.modalidad,
                skills: perfil.skills.map((s: any) => s.skill.nombreSkill),
                availability: `${perfil.tiempoOnboardingDias} días`,
                tariffMin: Number(perfil.tarifaUfMin),
                tariffMax: Number(perfil.tarifaUfMax),
              },
              1
            );
            toast.success(`${perfil.tipoRol} ${perfil.seniority} agregado al carrito.`);
          }}
          onViewDetails={(id) => {
            setShowCompareModal(false);
            setLocation(`/perfil/${id}`);
          }}
        />
      )}
    </div>
  );
}

// ─── ProfileCard ─────────────────────────────────────────────────────────────
function ProfileCard({
  perfil,
  isSuggested,
  searchText,
  selectedSkillIds,
  onViewDetails,
  isInCompare,
  onToggleCompare,
}: {
  perfil: PerfilAPI;
  isSuggested?: boolean;
  searchText?: string;
  selectedSkillIds?: number[];
  onViewDetails: () => void;
  isInCompare?: boolean;
  onToggleCompare?: () => void;
}) {
  const { addItem } = useCart();
  const [added, setAdded] = useState(false);

  const handleAddToCart = (e: React.MouseEvent) => {
    e.stopPropagation();
    addItem(
      {
        id: perfil.id,
        role: perfil.tipoRol,
        seniority: perfil.seniority,
        mode: perfil.modalidad,
        skills: perfil.skills.map((s) => s.skill.nombreSkill),
        availability: `${perfil.tiempoOnboardingDias} días`,
        tariffMin: Number(perfil.tarifaUfMin),
        tariffMax: Number(perfil.tarifaUfMax),
      },
      1
    );
    setAdded(true);
    setTimeout(() => setAdded(false), 2000);
  };

  const lastProject = (() => {
    const role = perfil.tipoRol;
    if (role === 'Developer') return 'Plataforma fintech';
    if (role === 'Arquitecto') return 'Transformación digital';
    if (role === 'Ingeniero de Software') return 'Pipeline de datos';
    if (role === 'Ingeniero DevOps') return 'Migración a Kubernetes';
    if (role === 'AI Developer') return 'Sistema de recomendación';
    if (role === 'Data Scientist') return 'Análisis de comportamiento';
    return 'Sistema de reportes';
  })();

  const q = searchText?.trim().toLowerCase() ?? '';
  const highlightedSkills = perfil.skills.slice(0, 5).map((s) => ({
    ...s,
    isMatch:
      (q ? s.skill.nombreSkill.toLowerCase().includes(q) : false) ||
      (selectedSkillIds?.includes(s.skill.id) ?? false),
  }));

  return (
    <div
      className={`bg-white border rounded-xl p-6 hover:shadow-md transition-all duration-300 ${
        isSuggested ? 'border-amber-200 border-2' : 'border-gray-200'
      }`}
    >
      {isSuggested && (
        <div className="mb-4">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-amber-50 text-amber-700 text-xs font-semibold rounded-full border border-amber-200">
            <Lightbulb className="w-3 h-3" />
            Perfil sugerido
          </span>
        </div>
      )}
      <div className="grid md:grid-cols-3 gap-6">
        {/* IZQUIERDA: Rol y Verificación */}
        <div className="space-y-3">
          <div>
            <h3 className="text-xl font-bold text-gray-900">{perfil.tipoRol}</h3>
            <div className="flex items-center gap-2 pt-1.5">
              <Check className="w-4 h-4 text-green-600" />
              <p className="text-sm text-gray-500 font-medium">Especialista verificado</p>
            </div>
          </div>
          <div className="flex gap-2 flex-wrap">
            <span className="inline-block px-3 py-1 bg-orange-100 text-orange-700 text-xs font-semibold rounded-full">
              {perfil.seniority}
            </span>
            <span className="inline-block px-3 py-1 bg-gray-100 text-gray-600 text-xs font-semibold rounded-full">
              {MODE_LABELS[perfil.modalidad] ?? perfil.modalidad}
            </span>
          </div>
        </div>

        {/* CENTRO: Skills */}
        <div className="space-y-3">
          <div>
            <p className="text-xs font-semibold text-gray-400 uppercase mb-2">Skills</p>
            <div className="flex flex-wrap gap-1.5">
              {highlightedSkills.map((s) => (
                <span
                  key={s.skill.id}
                  className={`inline-block px-2.5 py-1 text-xs font-medium rounded-full border ${
                    s.isMatch
                      ? 'bg-orange-100 text-orange-800 border-orange-300 font-semibold'
                      : 'bg-gray-50 text-gray-600 border-gray-200'
                  }`}
                >
                  {s.skill.nombreSkill}
                </span>
              ))}
              {perfil.skills.length > 5 && (
                <span className="inline-block px-2.5 py-1 text-xs text-gray-400 bg-gray-50 border border-gray-200 rounded-full">
                  +{perfil.skills.length - 5} más
                </span>
              )}
            </div>
          </div>
          <div>
            <p className="text-xs text-gray-500">
              <span className="font-medium text-gray-700">Último proyecto:</span> {lastProject}
            </p>
          </div>
        </div>

        {/* DERECHA: Tarifa y CTA */}
        <div className="space-y-4 flex flex-col justify-between">
          <div>
            <p className="text-xs font-semibold text-gray-400 uppercase mb-1">Tarifa mensual</p>
            <p className="text-2xl font-bold text-gray-900">
              {Number(perfil.tarifaUfMin).toFixed(0)}–{Number(perfil.tarifaUfMax).toFixed(0)}{' '}
              <span className="text-base font-normal text-gray-500">UF/mes</span>
            </p>
            <p className="text-xs text-gray-500 pt-1">
              Onboarding en{' '}
              <span className="font-semibold text-gray-700">
                {perfil.tiempoOnboardingDias} días
              </span>
            </p>
          </div>
          <div className="flex flex-col gap-2">
            <Button
              onClick={handleAddToCart}
              className={`w-full transition-all duration-300 ${
                added
                  ? 'bg-green-600 hover:bg-green-700'
                  : 'bg-orange-600 hover:bg-orange-700'
              } text-white`}
            >
              {added ? (
                <>
                  <Check className="w-4 h-4 mr-2" /> Agregado
                </>
              ) : (
                <>
                  <ShoppingCart className="w-4 h-4 mr-2" /> Solicitar perfil
                </>
              )}
            </Button>
            <div className="flex gap-2">
              <button
                onClick={onViewDetails}
                className="flex-1 text-sm text-orange-600 hover:text-orange-700 font-medium py-1.5 transition-colors"
              >
                Ver detalle →
              </button>
              {onToggleCompare && (
                <button
                  onClick={(e) => { e.stopPropagation(); onToggleCompare(); }}
                  title={isInCompare ? 'Quitar del comparador' : 'Agregar al comparador'}
                  className={`px-2.5 py-1.5 rounded-lg border text-xs font-medium transition-all duration-200 ${
                    isInCompare
                      ? 'border-orange-500 bg-orange-500 text-white'
                      : 'border-gray-300 text-gray-500 hover:border-orange-400 hover:text-orange-600'
                  }`}
                >
                  <GitCompare className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
