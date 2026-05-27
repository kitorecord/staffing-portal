/**
 * ProfileDetail Page - Ficha detallada de perfil (datos reales desde API)
 * Diseño: Minimalismo Corporativo Moderno
 * Paleta: Naranjo #FF8C00, Blanco #FFFFFF, Gris #2D3748
 */

import { useState } from 'react';
import { useLocation, useRoute } from 'wouter';
import { Button } from '@/components/ui/button';
import { useCart } from '@/contexts/CartContext';
import { calculatePricing, getDiscountLabel } from '@/lib/pricing';
import { ArrowLeft, Check, ShoppingCart, TrendingDown, Loader2 } from 'lucide-react';
import { trpc } from '@/lib/trpc';

export default function ProfileDetail() {
  const [match, params] = useRoute('/perfil/:id');
  const [, setLocation] = useLocation();
  const { addItem, getItemCount } = useCart();
  const [durationMonths, setDurationMonths] = useState(3);
  const [added, setAdded] = useState(false);

  const profileId = params?.id ? parseInt(params.id, 10) : null;

  const { data: perfil, isLoading, error } = trpc.public.getPerfilById.useQuery(
    { id: profileId! },
    { enabled: !!profileId && !isNaN(profileId) }
  );

  if (!match) return null;

  if (isLoading) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-orange-600" />
      </div>
    );
  }

  if (error || !perfil) {
    return (
      <div className="min-h-screen bg-white flex flex-col items-center justify-center">
        <p className="text-gray-600 text-lg">Perfil no encontrado</p>
        <Button onClick={() => setLocation('/perfiles')} className="mt-4 bg-orange-600 hover:bg-orange-700">
          Volver al listado
        </Button>
      </div>
    );
  }

  const handleAddToCart = () => {
    addItem({
      id: perfil.id,
      role: perfil.tipoRol,
      seniority: perfil.seniority,
      mode: perfil.modalidad,
      skills: perfil.skills.map((s: { skill: { nombreSkill: string } }) => s.skill.nombreSkill),
      availability: `${perfil.tiempoOnboardingDias} días`,
      tariffMin: Number(perfil.tarifaUfMin),
      tariffMax: Number(perfil.tarifaUfMax),
      description: perfil.descripcionComercial ?? undefined,
    }, durationMonths);
    setAdded(true);
    setTimeout(() => setAdded(false), 2000);
  };

  const pricing = calculatePricing(Number(perfil.tarifaUfMin), Number(perfil.tarifaUfMax), durationMonths);
  const estimatedCost = pricing.discountedTariff * durationMonths;
  const cartCount = getItemCount();

  const onboardingText = `Onboarding estándar en ${perfil.tiempoOnboardingDias} día${perfil.tiempoOnboardingDias !== 1 ? 's' : ''} hábiles`;

  return (
    <div className="min-h-screen bg-white flex flex-col">
      {/* Header */}
      <header className="border-b border-gray-100 sticky top-0 bg-white z-50">
        <div className="container py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button
              onClick={() => setLocation('/perfiles')}
              className="text-gray-600 hover:text-orange-600 transition-colors"
            >
              <ArrowLeft className="w-6 h-6" />
            </button>
            <img src="/logo-st.png" alt="ST Logo" className="h-12 w-auto" />
          </div>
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
      </header>

      <main className="flex-1 container py-12">
        <div className="grid md:grid-cols-3 gap-12">
          {/* Left: Profile Info */}
          <div className="md:col-span-2 space-y-8">
            {/* Header Info */}
            <div className="space-y-4">
              <div className="space-y-2">
                <h1 className="text-4xl font-bold text-gray-900">{perfil.tipoRol}</h1>
                <div className="flex items-center gap-2">
                  <Check className="w-5 h-5 text-green-600" />
                  <p className="text-xl text-gray-600">Especialista verificado</p>
                </div>
              </div>

              <div className="flex gap-3 pt-4">
                <span className="inline-block px-4 py-2 bg-orange-100 text-orange-700 font-semibold rounded-lg">
                  {perfil.seniority}
                </span>
                <span className="inline-block px-4 py-2 bg-gray-100 text-gray-700 font-semibold rounded-lg">
                  {perfil.modalidad.charAt(0).toUpperCase() + perfil.modalidad.slice(1)}
                </span>
              </div>
            </div>

            {/* Descripción */}
            {perfil.descripcionComercial && (
              <div className="space-y-3 pt-4 border-t border-gray-200">
                <h2 className="text-lg font-bold text-gray-900">Sobre este perfil</h2>
                <p className="text-gray-700 leading-relaxed text-base">
                  {perfil.descripcionComercial}
                </p>
              </div>
            )}

            {/* Skills */}
            {perfil.skills.length > 0 && (
              <div className="space-y-4">
                <h2 className="text-lg font-bold text-gray-900">Competencias Clave</h2>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                  {perfil.skills.map((s: { skill: { id: number; nombreSkill: string; categoria: string }; nivel: string }) => (
                    <div
                      key={s.skill.id}
                      className="px-4 py-3 bg-gradient-to-br from-orange-50 to-white border border-orange-200 rounded-lg text-center"
                    >
                      <p className="text-sm font-semibold text-orange-700">{s.skill.nombreSkill}</p>
                      <p className="text-xs text-gray-500 mt-1">{s.nivel}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Idiomas */}
            {perfil.idiomas.length > 0 && (
              <div className="space-y-3 pt-4 border-t border-gray-200">
                <h2 className="text-lg font-bold text-gray-900">Idiomas</h2>
                <div className="flex gap-3 flex-wrap">
                  {perfil.idiomas.map((i: { idioma: { id: number; nombreIdioma: string }; nivel: string }) => (
                    <span key={i.idioma.id} className="inline-block px-4 py-2 bg-blue-50 text-blue-700 font-medium rounded-lg border border-blue-200">
                      {i.idioma.nombreIdioma} — {i.nivel}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Disponibilidad */}
            <div className="space-y-3 pt-4 border-t border-gray-200">
              <h2 className="text-lg font-bold text-gray-900">Disponibilidad</h2>
              <p className="text-gray-700 text-base">{onboardingText}</p>
              {perfil.industriasObjetivo && (
                <p className="text-sm text-gray-600">
                  <strong>Industrias:</strong> {perfil.industriasObjetivo}
                </p>
              )}
            </div>
          </div>

          {/* Right: Sidebar - Tarifa y CTA */}
          <div className="md:col-span-1">
            <div className="sticky top-24 space-y-6 bg-gray-50 rounded-xl p-8 border border-gray-200">
              {/* Tarifa */}
              <div className="space-y-3">
                <p className="text-sm font-semibold text-gray-500 uppercase">Tarifa Mensual</p>
                <div className="space-y-1">
                  <div className="flex items-baseline gap-2">
                    <p className="text-4xl font-bold text-orange-600">
                      {pricing.discountedTariff.toFixed(0)}
                    </p>
                    {pricing.discountPercentage > 0 && (
                      <p className="text-sm text-gray-500 line-through">
                        {pricing.baseTariff.toFixed(0)}
                      </p>
                    )}
                  </div>
                  <p className="text-sm text-gray-600">UF por mes</p>
                  {pricing.discountPercentage > 0 && (
                    <div className="flex items-center gap-1 text-green-600 text-xs font-semibold pt-2">
                      <TrendingDown className="w-4 h-4" />
                      {pricing.discountPercentage}% descuento
                    </div>
                  )}
                </div>
              </div>

              {/* Línea divisoria */}
              <div className="h-px bg-gray-300"></div>

              {/* Duración */}
              <div className="space-y-3">
                <label className="text-sm font-semibold text-gray-700">Duración del Proyecto</label>
                <select
                  value={durationMonths}
                  onChange={(e) => setDurationMonths(Number(e.target.value))}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-600 focus:border-transparent"
                >
                  {[1, 2, 3, 4, 6, 12].map((months) => (
                    <option key={months} value={months}>
                      {months} mes{months > 1 ? 'es' : ''}
                    </option>
                  ))}
                </select>
              </div>

              {/* Estimado */}
              <div className="space-y-2 bg-white rounded-lg p-4 border border-gray-200">
                <p className="text-xs font-semibold text-gray-500 uppercase">Costo Estimado</p>
                <p className="text-2xl font-bold text-gray-900">
                  {Math.round(estimatedCost)} UF
                </p>
                <p className="text-xs text-gray-600">
                  Por {durationMonths} mes{durationMonths > 1 ? 'es' : ''}
                </p>
                {pricing.discountPercentage > 0 && (
                  <div className="pt-3 border-t border-gray-200 space-y-1">
                    <p className="text-xs text-gray-600">Ahorras:</p>
                    <p className="text-lg font-bold text-green-600">
                      {Math.round(pricing.savings * durationMonths)} UF
                    </p>
                  </div>
                )}
              </div>

              {/* Línea divisoria */}
              <div className="h-px bg-gray-300"></div>

              {/* CTA Button */}
              <Button
                onClick={handleAddToCart}
                className={`w-full py-6 text-lg font-semibold rounded-lg transition-all duration-300 flex items-center justify-center gap-2 ${
                  added
                    ? 'bg-green-600 hover:bg-green-700 text-white'
                    : 'bg-orange-600 hover:bg-orange-700 text-white'
                }`}
              >
                {added ? (
                  <>
                    <Check className="w-5 h-5" />
                    Agregado al carrito
                  </>
                ) : (
                  <>
                    <ShoppingCart className="w-5 h-5" />
                    Agregar al Carrito
                  </>
                )}
              </Button>

              {/* Info adicional */}
              <p className="text-xs text-gray-600 text-center">
                Onboarding estándar en 48 horas sujeto a disponibilidad
              </p>
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-gray-100 bg-gray-50">
        <div className="container py-8 text-center text-sm text-gray-600">
          <p>© 2026 ST - Personas, Procesos, Tecnología.</p>
        </div>
      </footer>
    </div>
  );
}
