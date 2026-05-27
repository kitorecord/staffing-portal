/**
 * FilterChipsBar - Barra de chips de filtros activos.
 *
 * Muestra los filtros aplicados como chips con botón [x] individual
 * y un enlace "Limpiar filtros" al final.
 */

import { X } from 'lucide-react';

type Chip = {
  key: string;
  label: string;
  onRemove: () => void;
};

type FilterChipsBarProps = {
  chips: Chip[];
  onClearAll: () => void;
};

export function FilterChip({ label, onRemove }: { label: string; onRemove: () => void }) {
  return (
    <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-orange-100 text-orange-800 text-xs font-semibold rounded-full border border-orange-200 select-none">
      {label}
      <button
        onClick={onRemove}
        className="hover:text-orange-600 transition-colors ml-0.5 flex-shrink-0"
        aria-label={`Quitar filtro ${label}`}
      >
        <X className="w-3 h-3" />
      </button>
    </span>
  );
}

export function FilterChipsBar({ chips, onClearAll }: FilterChipsBarProps) {
  if (chips.length === 0) return null;

  return (
    <div className="flex flex-wrap gap-2 items-center py-2">
      <span className="text-xs text-gray-500 font-medium shrink-0">Filtros activos:</span>
      {chips.map((chip) => (
        <FilterChip key={chip.key} label={chip.label} onRemove={chip.onRemove} />
      ))}
      <button
        onClick={onClearAll}
        className="text-xs text-gray-400 hover:text-red-500 transition-colors ml-1 underline underline-offset-2"
      >
        Limpiar filtros
      </button>
    </div>
  );
}
