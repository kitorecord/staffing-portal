/**
 * Confirmation Page - Confirmación de solicitud enviada
 * Diseño: Minimalismo Corporativo Moderno
 * Paleta: Naranjo #FF8C00, Blanco #FFFFFF, Gris #2D3748
 */

import { useLocation } from 'wouter';
import { Button } from '@/components/ui/button';
import { CheckCircle, ArrowRight } from 'lucide-react';

export default function Confirmation() {
  const [, setLocation] = useLocation();

  return (
    <div className="min-h-screen bg-white flex flex-col">
      {/* Header */}
      <header className="border-b border-gray-100">
        <div className="container py-4 flex items-center">
          <img src="/logo-st.png" alt="ST Logo" className="h-12 w-auto" />
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 container py-24 flex items-center justify-center">
        <div className="max-w-2xl w-full space-y-8 text-center">
          {/* Success Icon */}
          <div className="flex justify-center">
            <div className="relative">
              <div className="absolute inset-0 bg-orange-100 rounded-full blur-2xl opacity-50"></div>
              <CheckCircle className="w-24 h-24 text-orange-600 relative" />
            </div>
          </div>

          {/* Mensaje Principal */}
          <div className="space-y-4">
            <h1 className="text-5xl font-bold text-gray-900">
              ¡Solicitud Enviada!
            </h1>
            <p className="text-xl text-gray-600 leading-relaxed">
              Tu solicitud de perfiles IT ha sido recibida correctamente.
            </p>
          </div>

          {/* Información */}
          <div className="bg-gray-50 rounded-xl p-8 border border-gray-200 space-y-4">
            <div className="space-y-2">
              <p className="text-sm font-semibold text-gray-500 uppercase">Próximos Pasos</p>
              <p className="text-gray-700 text-lg">
                Te contactaremos en <strong>menos de 24 horas</strong> para confirmar el onboarding de los perfiles seleccionados.
              </p>
            </div>

            <div className="h-px bg-gray-300"></div>

            <div className="space-y-2">
              <p className="text-sm font-semibold text-gray-500 uppercase">Tiempo de Onboarding</p>
              <p className="text-gray-700 text-lg">
                <strong>48 horas</strong> estándar sujeto a disponibilidad de los perfiles.
              </p>
            </div>
          </div>

          {/* Detalles */}
          <div className="space-y-4 pt-4">
            <h2 className="text-lg font-bold text-gray-900">¿Qué sucede ahora?</h2>
            <div className="space-y-3 text-left">
              <div className="flex gap-4 items-start">
                <div className="w-8 h-8 bg-orange-600 text-white rounded-full flex items-center justify-center font-bold flex-shrink-0">
                  1
                </div>
                <div>
                  <p className="font-semibold text-gray-900">Revisión de tu solicitud</p>
                  <p className="text-sm text-gray-600">Nuestro equipo revisará tus requerimientos en las próximas horas.</p>
                </div>
              </div>

              <div className="flex gap-4 items-start">
                <div className="w-8 h-8 bg-orange-600 text-white rounded-full flex items-center justify-center font-bold flex-shrink-0">
                  2
                </div>
                <div>
                  <p className="font-semibold text-gray-900">Confirmación de disponibilidad</p>
                  <p className="text-sm text-gray-600">Verificaremos la disponibilidad de los perfiles y te confirmaremos.</p>
                </div>
              </div>

              <div className="flex gap-4 items-start">
                <div className="w-8 h-8 bg-orange-600 text-white rounded-full flex items-center justify-center font-bold flex-shrink-0">
                  3
                </div>
                <div>
                  <p className="font-semibold text-gray-900">Onboarding</p>
                  <p className="text-sm text-gray-600">Iniciamos el proceso de integración en máximo 48 horas.</p>
                </div>
              </div>
            </div>
          </div>

          {/* CTA Buttons */}
          <div className="flex flex-col sm:flex-row gap-4 justify-center pt-8">
            <Button
              onClick={() => setLocation('/')}
              className="bg-gray-200 hover:bg-gray-300 text-gray-900 px-8 py-3 rounded-lg font-semibold transition-all"
            >
              Volver al Inicio
            </Button>
            <Button
              onClick={() => setLocation('/perfiles')}
              className="bg-orange-600 hover:bg-orange-700 text-white px-8 py-3 rounded-lg font-semibold transition-all flex items-center justify-center gap-2"
            >
              Buscar Más Perfiles
              <ArrowRight className="w-5 h-5" />
            </Button>
          </div>

          {/* Footer Info */}
          <div className="pt-8 border-t border-gray-200 space-y-2">
            <p className="text-sm text-gray-600">
              ¿Preguntas? Contáctanos a <strong>contacto.outsourcing@st-computacion.com</strong>
            </p>
            <p className="text-xs text-gray-500">
              © 2026 ST - Personas, Procesos, Tecnología.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
