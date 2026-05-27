/**
 * Home Page - ST Bodyshopping Portal
 * Diseño: Minimalismo Corporativo Moderno
 * Paleta: Naranjo #FF8C00, Blanco #FFFFFF, Gris #2D3748
 *
 * Hero v4 - Mejoras completas:
 * - Hero 100vh sin scroll, logo ST protegido
 * - Formulario de contacto modal (reemplaza mailto)
 * - Sección "Cómo funciona" (3 pasos)
 * - Testimonios / casos de uso
 * - Indicadores dinámicos (estadísticas del catálogo)
 */

import { useState } from 'react';
import { useLocation } from 'wouter';
import {
  ArrowRight,
  CheckCircle2,
  MessageCircle,
  Search,
  FileCheck,
  Rocket,
  X,
  Loader2,
  Star,
  TrendingUp,
  Clock,
  Users,
} from 'lucide-react';
import { MobileNav } from '@/components/MobileNav';
import { trpc } from '@/lib/trpc';
import { toast } from 'sonner';

// ─── Modal de Contacto ────────────────────────────────────────────────────────
function ContactModal({ onClose }: { onClose: () => void }) {
  const [form, setForm] = useState({ nombre: '', empresa: '', cargo: '', mensaje: '' });
  const [submitted, setSubmitted] = useState(false);

  const notify = trpc.system.notifyOwner.useMutation({
    onSuccess: () => {
      setSubmitted(true);
    },
    onError: () => {
      toast.error('Error al enviar el mensaje. Intenta nuevamente o escríbenos a contacto.outsourcing@st-computacion.com');
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.nombre.trim() || !form.empresa.trim() || !form.mensaje.trim()) {
      toast.error('Por favor completa los campos obligatorios.');
      return;
    }
    notify.mutate({
      title: `Nuevo contacto desde el portal: ${form.nombre} (${form.empresa})`,
      content: `**Nombre:** ${form.nombre}\n**Empresa:** ${form.empresa}\n**Cargo:** ${form.cargo || 'No especificado'}\n\n**Mensaje:**\n${form.mensaje}`,
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-gray-100">
          <div>
            <h2 className="text-xl font-bold text-gray-900">Hablar con un experto</h2>
            <p className="text-sm text-gray-500 pt-0.5">Respuesta en menos de 24 horas</p>
          </div>
          <button onClick={onClose} className="p-2 rounded-lg hover:bg-gray-100 text-gray-500 transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        {submitted ? (
          <div className="px-6 py-12 text-center space-y-4">
            <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-8 h-8 text-green-600" />
            </div>
            <h3 className="text-xl font-bold text-gray-900">¡Mensaje enviado!</h3>
            <p className="text-gray-600">
              Nuestro equipo te contactará en menos de 24 horas hábiles.
            </p>
            <button
              onClick={onClose}
              className="mt-4 px-6 py-2.5 bg-orange-600 hover:bg-orange-700 text-white font-semibold rounded-full transition-all duration-200"
            >
              Cerrar
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="px-6 py-5 space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-gray-600 uppercase tracking-wide">
                  Nombre <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={form.nombre}
                  onChange={(e) => setForm((f) => ({ ...f, nombre: e.target.value }))}
                  placeholder="Juan Pérez"
                  className="w-full px-3 py-2.5 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-400 focus:border-transparent"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-gray-600 uppercase tracking-wide">
                  Empresa <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={form.empresa}
                  onChange={(e) => setForm((f) => ({ ...f, empresa: e.target.value }))}
                  placeholder="Acme Corp"
                  className="w-full px-3 py-2.5 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-400 focus:border-transparent"
                  required
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-gray-600 uppercase tracking-wide">
                Cargo
              </label>
              <input
                type="text"
                value={form.cargo}
                onChange={(e) => setForm((f) => ({ ...f, cargo: e.target.value }))}
                placeholder="CTO, Gerente TI, etc."
                className="w-full px-3 py-2.5 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-400 focus:border-transparent"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-gray-600 uppercase tracking-wide">
                Mensaje <span className="text-red-500">*</span>
              </label>
              <textarea
                value={form.mensaje}
                onChange={(e) => setForm((f) => ({ ...f, mensaje: e.target.value }))}
                placeholder="Cuéntanos qué perfil necesitas, para cuándo y cualquier detalle relevante..."
                rows={4}
                className="w-full px-3 py-2.5 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-400 focus:border-transparent resize-none"
                required
              />
            </div>
            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 px-4 py-2.5 text-sm text-gray-600 border border-gray-200 rounded-full hover:border-gray-300 transition-all duration-200"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={notify.isPending}
                className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-orange-600 hover:bg-orange-700 rounded-full transition-all duration-200 disabled:opacity-60"
              >
                {notify.isPending ? (
                  <><Loader2 className="w-4 h-4 animate-spin" /> Enviando...</>
                ) : (
                  <>Enviar mensaje <ArrowRight className="w-4 h-4" /></>
                )}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

// ─── Página principal ─────────────────────────────────────────────────────────
export default function Home() {
  const [, setLocation] = useLocation();
  const [showContact, setShowContact] = useState(false);

  // Estadísticas dinámicas del catálogo
  const { data: stats } = trpc.public.getEstadisticas.useQuery(undefined, {
    staleTime: 60_000,
  });

  const totalPerfiles = stats?.totalActivos ?? 94;
  const totalRoles = 7;
  const avgOnboarding = Math.round(stats?.onboardingPromedioDias ?? 5);

  return (
    <div className="min-h-screen flex flex-col bg-white">

      {/* ── Header ── altura fija 64px */}
      <header className="h-16 flex-shrink-0 border-b border-gray-100 bg-white z-50 sticky top-0">
        <div className="h-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between">
          <div className="flex-shrink-0">
            <img
              src="/logo-st.png"
              alt="ST - Personas, Procesos, Tecnología"
              className="h-10 w-auto"
              style={{ imageRendering: 'auto' }}
            />
          </div>
          <nav className="hidden md:flex items-center gap-8 text-sm text-gray-600">
            <a href="#" className="hover:text-orange-600 transition-colors font-medium">Inicio</a>
            <a
              href="#"
              onClick={(e) => { e.preventDefault(); setLocation('/perfiles'); }}
              className="hover:text-orange-600 transition-colors font-medium"
            >
              Perfiles
            </a>
            <button
              onClick={() => setShowContact(true)}
              className="hover:text-orange-600 transition-colors font-medium"
            >
              Contacto
            </button>
          </nav>
          <MobileNav currentPath="/" />
        </div>
      </header>

      {/* ── Hero ── 100vh - 64px header */}
      <section className="flex-shrink-0" style={{ height: 'calc(100vh - 64px)' }}>
        <div className="h-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center overflow-hidden">
          <div className="w-full grid grid-cols-1 md:grid-cols-2 gap-8 lg:gap-16 items-center">

            {/* Columna izquierda */}
            <div className="flex flex-col gap-4 md:gap-5">
              {/* Badge */}
              <div className="inline-flex items-center gap-2 self-start px-3 py-1 bg-orange-50 border border-orange-200 rounded-full">
                <span className="w-2 h-2 bg-orange-500 rounded-full animate-pulse"></span>
                <span className="text-xs font-semibold text-orange-700 uppercase tracking-wide">Staffing TI Verificado</span>
              </div>

              {/* Título */}
              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-gray-900 leading-tight">
                Portal Staffing IT<br className="hidden sm:block" />
                <span className="text-orange-600"> Autoservicio</span>
              </h1>

              {/* Subtítulo */}
              <p className="text-base sm:text-lg text-gray-700 font-medium leading-relaxed max-w-lg">
                Solicita perfiles TI verificados en <span className="text-orange-600 font-semibold">48 horas</span>, con condiciones claras y sin fricción en la contratación.
              </p>

              {/* Value props */}
              <div className="flex flex-col gap-2.5">
                {[
                  "Búsqueda por rol, seniority y tecnología en segundos",
                  "Tarifas en UF con descuentos por volumen y duración",
                  "Onboarding confirmado en menos de 24 horas",
                ].map((text, i) => (
                  <div key={i} className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-orange-500 mt-0.5 flex-shrink-0" />
                    <p className="text-sm text-gray-600">{text}</p>
                  </div>
                ))}
              </div>

              {/* CTAs */}
              <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 pt-3">
                <button
                  onClick={() => setLocation('/perfiles')}
                  className="inline-flex items-center justify-center gap-2 bg-orange-600 hover:bg-orange-700 text-white font-semibold text-sm px-6 py-2.5 rounded-full shadow-sm hover:shadow-md transition-all duration-200 group w-full sm:w-auto"
                >
                  Buscar Perfiles
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform duration-200" />
                </button>
                <button
                  onClick={() => setShowContact(true)}
                  className="inline-flex flex-col items-center justify-center bg-white hover:bg-orange-50 text-orange-600 font-semibold text-sm border border-orange-400 hover:border-orange-500 px-6 py-2.5 rounded-full transition-all duration-200 w-full sm:w-auto group"
                >
                  <span className="inline-flex items-center gap-1.5">
                    <MessageCircle className="w-4 h-4" />
                    Hablar con un experto
                  </span>
                  <span className="text-xs text-gray-400 font-normal mt-0.5 leading-none">
                    Respuesta en menos de 24 horas
                  </span>
                </button>
              </div>

              {/* Indicadores dinámicos */}
              <div className="flex items-center gap-4 pt-1">
                <div className="flex items-center gap-1.5 text-xs text-gray-500">
                  <Users className="w-3.5 h-3.5 text-orange-400" />
                  <span><strong className="text-gray-700">{totalPerfiles}</strong> especialistas</span>
                </div>
                <span className="text-gray-200">·</span>
                <div className="flex items-center gap-1.5 text-xs text-gray-500">
                  <TrendingUp className="w-3.5 h-3.5 text-orange-400" />
                  <span><strong className="text-gray-700">{totalRoles}</strong> roles disponibles</span>
                </div>
                <span className="text-gray-200">·</span>
                <div className="flex items-center gap-1.5 text-xs text-gray-500">
                  <Clock className="w-3.5 h-3.5 text-orange-400" />
                  <span>Onboarding en <strong className="text-gray-700">{avgOnboarding} días</strong></span>
                </div>
              </div>
            </div>

            {/* Columna derecha: imagen */}
            <div className="hidden md:flex items-center justify-center h-full">
              <img
                src="https://private-us-east-1.manuscdn.com/sessionFile/WrwqIckT73fymhidqpTgdr/sandbox/vwJwgmau9mt2iW3PuH2Mep-img-1_1771935037000_na1fn_aGVyby1kYXNoYm9hcmQtc3Q.png?x-oss-process=image/resize,w_1920,h_1920/format,webp/quality,q_80&Expires=1798761600&Policy=eyJTdGF0ZW1lbnQiOlt7IlJlc291cmNlIjoiaHR0cHM6Ly9wcml2YXRlLXVzLWVhc3QtMS5tYW51c2Nkbi5jb20vc2Vzc2lvbkZpbGUvV3J3cUlja1Q3M2Z5bWhpZHFwVGdkci9zYW5kYm94L3Z3SndnbWF1OW10MmlXM1B1SDJNZXAtaW1nLTFfMTc3MTkzNTAzNzAwMF9uYTFmbl9hR1Z5Ynkxa1lYTm9ZbTloY21RdGMzUS5wbmc~eC1vc3MtcHJvY2Vzcz1pbWFnZS9yZXNpemUsd18xOTIwLGhfMTkyMC9mb3JtYXQsd2VicC9xdWFsaXR5LHFfODAiLCJDb25kaXRpb24iOnsiRGF0ZUxlc3NUaGFuIjp7IkFXUzpFcG9jaFRpbWUiOjE3OTg3NjE2MDB9fX1dfQ__&Key-Pair-Id=K2HSFNDJXOU9YS&Signature=Ppdb1Jh4~nPcEia4aIFFQRWkqEVaMp1TomPLKJ~c37h9lERBDQhAq8B9Tjq6CXAO57XEhxaDiX1lLMzooPRWLh2RsOs8P1nVx9GLcVVZAUtfpkfW6Fg7JIeSMAWLz-mZDPW5LD67g8qAbHP6r-wOS47t0VJcqwN-M1B86b3m~-AHB9mUOz6~uPfNlPFpnoNiw6Rd4QhZRUN4O5ZoL3awCXhzXAkG-sJjsAaRd66SeHgNWgcc86fNGyDuvBZez4D3RbtlcjhLlj5koug6Ri-70H3SkgWKoHdOZCxFKnq6o~D-ITf~WXn59BpTUHfMkHJvZng90FCQA8vu770lK942Cw__"
                alt="Dashboard de selección de perfiles TI"
                className="w-full max-h-[calc(100vh-140px)] object-contain rounded-xl shadow-xl"
              />
            </div>
          </div>
        </div>
      </section>

      {/* ── Sección "Cómo funciona" ── */}
      <section className="bg-gray-50 py-20 border-t border-gray-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <span className="inline-block px-3 py-1 bg-orange-100 text-orange-700 text-xs font-semibold rounded-full uppercase tracking-wide mb-3">
              Proceso simple
            </span>
            <h2 className="text-3xl font-bold text-gray-900">¿Cómo funciona?</h2>
            <p className="text-gray-500 mt-3 max-w-xl mx-auto">
              Desde que identificas la necesidad hasta que el especialista está trabajando contigo, en tres pasos.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 relative">
            {/* Línea conectora (solo desktop) */}
            <div className="hidden md:block absolute top-10 left-1/3 right-1/3 h-0.5 bg-orange-200 z-0" />

            {[
              {
                step: '01',
                icon: Search,
                title: 'Busca y filtra',
                desc: 'Explora el catálogo de especialistas TI verificados. Filtra por rol, seniority, modalidad y tecnología. Resultados en tiempo real.',
                color: 'bg-orange-100 text-orange-600',
              },
              {
                step: '02',
                icon: FileCheck,
                title: 'Solicita el perfil',
                desc: 'Agrega el perfil a tu carrito y envía la solicitud con los detalles del proyecto. Recibirás confirmación en menos de 24 horas.',
                color: 'bg-orange-100 text-orange-600',
              },
              {
                step: '03',
                icon: Rocket,
                title: 'Onboarding express',
                desc: 'El especialista se integra a tu equipo en el plazo acordado. Condiciones claras, sin sorpresas y con soporte continuo de ST.',
                color: 'bg-orange-100 text-orange-600',
              },
            ].map((item, idx) => (
              <div key={idx} className="relative z-10 flex flex-col items-center text-center bg-white rounded-2xl p-8 shadow-sm border border-gray-100 hover:shadow-md transition-all duration-300">
                <div className="w-16 h-16 rounded-2xl flex items-center justify-center mb-5 bg-orange-100">
                  <item.icon className="w-7 h-7 text-orange-600" />
                </div>
                <span className="text-xs font-bold text-orange-400 uppercase tracking-widest mb-2">Paso {item.step}</span>
                <h3 className="text-lg font-bold text-gray-900 mb-3">{item.title}</h3>
                <p className="text-sm text-gray-500 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>

          <div className="text-center mt-10">
            <button
              onClick={() => setLocation('/perfiles')}
              className="inline-flex items-center gap-2 bg-orange-600 hover:bg-orange-700 text-white font-semibold text-sm px-8 py-3 rounded-full shadow-sm hover:shadow-md transition-all duration-200 group"
            >
              Explorar catálogo de perfiles
              <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform duration-200" />
            </button>
          </div>
        </div>
      </section>

      {/* ── Testimonios / Casos de uso ── */}
      <section className="py-20 bg-white border-t border-gray-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <span className="inline-block px-3 py-1 bg-orange-100 text-orange-700 text-xs font-semibold rounded-full uppercase tracking-wide mb-3">
              Casos de éxito
            </span>
            <h2 className="text-3xl font-bold text-gray-900">Lo que dicen nuestros clientes</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {
                quote: "Encontramos un Arquitecto Cloud Sr. en 48 horas. El proceso fue completamente transparente y el especialista se integró al equipo en 3 días.",
                author: "Gerente de TI",
                company: "Empresa de servicios financieros",
                stars: 5,
              },
              {
                quote: "Necesitábamos armar un equipo de 4 Developers en tiempo récord para un proyecto de transformación digital. ST lo hizo posible.",
                author: "CTO",
                company: "Retail nacional",
                stars: 5,
              },
              {
                quote: "La plataforma de autoservicio nos ahorra horas de coordinación. Filtramos, solicitamos y confirmamos sin necesidad de reuniones previas.",
                author: "Jefe de Proyectos TI",
                company: "Empresa de telecomunicaciones",
                stars: 5,
              },
            ].map((t, idx) => (
              <div key={idx} className="bg-gray-50 rounded-2xl p-6 border border-gray-100 hover:shadow-md transition-all duration-300 flex flex-col gap-4">
                <div className="flex gap-0.5">
                  {Array.from({ length: t.stars }).map((_, i) => (
                    <Star key={i} className="w-4 h-4 fill-orange-400 text-orange-400" />
                  ))}
                </div>
                <p className="text-sm text-gray-700 leading-relaxed flex-1">"{t.quote}"</p>
                <div className="border-t border-gray-200 pt-4">
                  <p className="text-sm font-semibold text-gray-900">{t.author}</p>
                  <p className="text-xs text-gray-500">{t.company}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Footer ── */}
      <footer className="border-t border-gray-100 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-gray-500">
          <img src="/logo-st.png" alt="ST Logo" className="h-8 w-auto opacity-70" />
          <p>© 2026 ST - Personas, Procesos, Tecnología</p>
          <a
            href="mailto:contacto.outsourcing@st-computacion.com"
            className="text-orange-600 hover:underline"
          >
            contacto.outsourcing@st-computacion.com
          </a>
        </div>
      </footer>

      {/* Modal de contacto */}
      {showContact && <ContactModal onClose={() => setShowContact(false)} />}
    </div>
  );
}
