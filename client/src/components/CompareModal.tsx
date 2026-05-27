/**
 * CompareModal - Comparador de perfiles lado a lado
 * Muestra hasta 3 perfiles en una tabla comparativa con filas por atributo.
 */

import { X, Check, ShoppingCart } from 'lucide-react';
import { Button } from '@/components/ui/button';

type PerfilCompare = {
  id: number;
  tipoRol: string;
  seniority: string;
  modalidad: string;
  tarifaUfMin: string | number;
  tarifaUfMax: string | number;
  tiempoOnboardingDias: number;
  skills: Array<{ skill: { id: number; nombreSkill: string; categoria: string }; nivel: string }>;
  idiomas: Array<{ idioma: { id: number; nombreIdioma: string }; nivel: string }>;
  descripcionComercial?: string | null;
  industriasObjetivo?: string | null;
};

const MODE_LABELS: Record<string, string> = {
  remoto: 'Remoto',
  hibrido: 'Híbrido',
  presencial: 'Presencial',
};

interface CompareModalProps {
  profiles: PerfilCompare[];
  onClose: () => void;
  onRemove: (id: number) => void;
  onAddToCart: (perfil: PerfilCompare) => void;
  onViewDetails: (id: number) => void;
}

export function CompareModal({
  profiles,
  onClose,
  onRemove,
  onAddToCart,
  onViewDetails,
}: CompareModalProps) {
  if (profiles.length === 0) return null;

  const rows: Array<{ label: string; render: (p: PerfilCompare) => React.ReactNode }> = [
    {
      label: 'Rol',
      render: (p) => <span className="font-semibold text-gray-900">{p.tipoRol}</span>,
    },
    {
      label: 'Seniority',
      render: (p) => (
        <span className="inline-block px-3 py-1 bg-orange-100 text-orange-700 text-xs font-semibold rounded-full">
          {p.seniority}
        </span>
      ),
    },
    {
      label: 'Modalidad',
      render: (p) => (
        <span className="inline-block px-3 py-1 bg-gray-100 text-gray-700 text-xs font-semibold rounded-full">
          {MODE_LABELS[p.modalidad] ?? p.modalidad}
        </span>
      ),
    },
    {
      label: 'Tarifa mensual',
      render: (p) => (
        <span className="text-lg font-bold text-gray-900">
          {Number(p.tarifaUfMin).toFixed(0)}–{Number(p.tarifaUfMax).toFixed(0)}{' '}
          <span className="text-sm font-normal text-gray-500">UF/mes</span>
        </span>
      ),
    },
    {
      label: 'Onboarding',
      render: (p) => (
        <span className={`font-semibold ${p.tiempoOnboardingDias <= 3 ? 'text-green-600' : p.tiempoOnboardingDias <= 7 ? 'text-orange-600' : 'text-gray-700'}`}>
          {p.tiempoOnboardingDias} días
        </span>
      ),
    },
    {
      label: 'Skills principales',
      render: (p) => (
        <div className="flex flex-wrap gap-1.5">
          {p.skills.slice(0, 6).map((s) => (
            <span
              key={s.skill.id}
              className="inline-block px-2 py-0.5 text-xs bg-gray-50 text-gray-600 border border-gray-200 rounded-full"
            >
              {s.skill.nombreSkill}
            </span>
          ))}
          {p.skills.length > 6 && (
            <span className="text-xs text-gray-400">+{p.skills.length - 6} más</span>
          )}
        </div>
      ),
    },
    {
      label: 'Idiomas',
      render: (p) =>
        p.idiomas.length > 0 ? (
          <div className="flex flex-wrap gap-1.5">
            {p.idiomas.map((i) => (
              <span
                key={i.idioma.id}
                className="inline-block px-2 py-0.5 text-xs bg-blue-50 text-blue-700 border border-blue-200 rounded-full"
              >
                {i.idioma.nombreIdioma} · {i.nivel}
              </span>
            ))}
          </div>
        ) : (
          <span className="text-xs text-gray-400">No especificado</span>
        ),
    },
    {
      label: 'Industrias',
      render: (p) =>
        p.industriasObjetivo ? (
          <span className="text-sm text-gray-600">{p.industriasObjetivo}</span>
        ) : (
          <span className="text-xs text-gray-400">No especificado</span>
        ),
    },
  ];

  // Highlight: tarifa más baja y onboarding más rápido
  const minTarifa = Math.min(...profiles.map((p) => Number(p.tarifaUfMin)));
  const minOnboarding = Math.min(...profiles.map((p) => p.tiempoOnboardingDias));

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Comparador de perfiles"
    >
      {/* Overlay */}
      <div
        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Modal */}
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-5xl max-h-[90vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <div>
            <h2 className="text-xl font-bold text-gray-900">Comparador de Perfiles</h2>
            <p className="text-sm text-gray-500 pt-0.5">
              Comparando {profiles.length} perfil{profiles.length > 1 ? 'es' : ''} seleccionado{profiles.length > 1 ? 's' : ''}
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg hover:bg-gray-100 text-gray-500 hover:text-gray-700 transition-colors"
            aria-label="Cerrar comparador"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tabla comparativa */}
        <div className="overflow-auto flex-1">
          <table className="w-full border-collapse">
            <thead>
              <tr className="border-b border-gray-100">
                <th className="text-left px-6 py-4 text-xs font-semibold text-gray-400 uppercase tracking-wide w-36 bg-gray-50 sticky left-0">
                  Atributo
                </th>
                {profiles.map((p) => (
                  <th key={p.id} className="px-6 py-4 text-center min-w-[200px]">
                    <div className="flex flex-col items-center gap-2">
                      <div className="flex items-center gap-2">
                        <Check className="w-4 h-4 text-green-500" />
                        <span className="text-sm font-semibold text-gray-700">Verificado</span>
                      </div>
                      <button
                        onClick={() => onRemove(p.id)}
                        className="text-xs text-gray-400 hover:text-red-500 transition-colors flex items-center gap-1"
                      >
                        <X className="w-3 h-3" /> Quitar
                      </button>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, idx) => (
                <tr
                  key={row.label}
                  className={idx % 2 === 0 ? 'bg-white' : 'bg-gray-50/50'}
                >
                  <td className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wide sticky left-0 bg-inherit border-r border-gray-100">
                    {row.label}
                  </td>
                  {profiles.map((p) => {
                    // Highlight tarifa más baja
                    const isBestTarifa =
                      row.label === 'Tarifa mensual' && Number(p.tarifaUfMin) === minTarifa;
                    // Highlight onboarding más rápido
                    const isBestOnboarding =
                      row.label === 'Onboarding' && p.tiempoOnboardingDias === minOnboarding;
                    return (
                      <td
                        key={p.id}
                        className={`px-6 py-4 text-center align-top ${
                          isBestTarifa || isBestOnboarding
                            ? 'bg-green-50 border-l border-r border-green-100'
                            : ''
                        }`}
                      >
                        {isBestTarifa && (
                          <div className="text-xs text-green-600 font-semibold mb-1">
                            ✓ Más económico
                          </div>
                        )}
                        {isBestOnboarding && (
                          <div className="text-xs text-green-600 font-semibold mb-1">
                            ✓ Más rápido
                          </div>
                        )}
                        {row.render(p)}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Footer con CTAs */}
        <div className="border-t border-gray-100 px-6 py-4 bg-gray-50">
          <div className={`grid gap-4 ${profiles.length === 1 ? 'grid-cols-1' : profiles.length === 2 ? 'grid-cols-2' : 'grid-cols-3'}`}>
            {profiles.map((p) => (
              <div key={p.id} className="flex flex-col gap-2">
                <p className="text-xs font-semibold text-gray-500 text-center truncate">
                  {p.tipoRol} · {p.seniority}
                </p>
                <Button
                  onClick={() => onAddToCart(p)}
                  className="w-full bg-orange-600 hover:bg-orange-700 text-white text-sm rounded-full"
                >
                  <ShoppingCart className="w-4 h-4 mr-1.5" /> Solicitar
                </Button>
                <button
                  onClick={() => onViewDetails(p.id)}
                  className="w-full text-xs text-orange-600 hover:text-orange-700 font-medium py-1 transition-colors"
                >
                  Ver detalle completo →
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
