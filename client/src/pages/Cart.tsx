/**
 * Cart Page - Carrito de solicitud
 * Diseño: Minimalismo Corporativo Moderno
 * Paleta: Naranjo #FF8C00, Blanco #FFFFFF, Gris #2D3748
 */

import { useState } from 'react';
import { useLocation } from 'wouter';
import { Button } from '@/components/ui/button';
import { useCart } from '@/contexts/CartContext';
import { calculatePricing } from '@/lib/pricing';
import { ArrowLeft, Trash2, ShoppingCart, TrendingDown, Loader2, User, Building2, Phone, Mail } from 'lucide-react';
import { trpc } from '@/lib/trpc';
import { toast } from 'sonner';

export default function Cart() {
  const [, setLocation] = useLocation();
  const { items, removeItem, updateDuration, getTotalEstimate, clearCart } = useCart();
  const [projectDescription, setProjectDescription] = useState('');
  const [nombreContacto, setNombreContacto] = useState('');
  const [empresa, setEmpresa] = useState('');
  const [telefono, setTelefono] = useState('');
  const [emailContacto, setEmailContacto] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const totalEstimate = getTotalEstimate();

  const enviarSolicitud = trpc.public.enviarSolicitud.useMutation({
    onSuccess: () => {
      setSubmitted(true);
      clearCart();
      setTimeout(() => setLocation('/confirmacion'), 500);
    },
    onError: (err) => {
      // Mostrar mensaje amigable; el detalle técnico queda en el log del servidor
      const isUserFriendly = err.message && !err.message.toLowerCase().includes('failed query') && !err.message.toLowerCase().includes('insert into');
      const displayMsg = isUserFriendly
        ? err.message
        : 'No se pudo agregar el perfil a la solicitud. Intenta nuevamente. Si el problema persiste, contacta soporte.';
      toast.error(displayMsg, { duration: 6000 });
    },
  });

  const handleSubmit = () => {
    if (items.length === 0) {
      toast.error('Por favor, agrega al menos un perfil al carrito');
      return;
    }
    const cartItems = items.map((item) => {
      const pricing = calculatePricing(item.profile.tariffMin, item.profile.tariffMax, item.durationMonths);
      return {
        idPerfilOferta: Number(item.profile.id),
        duracionMeses: item.durationMonths,
        tarifaUfAplicada: pricing.discountedTariff,
        descuentoPct: pricing.discountPercentage,
      };
    });
    // Validar email si se ingresó
    if (emailContacto && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailContacto)) {
      toast.error('Por favor ingresa un email válido');
      return;
    }
    enviarSolicitud.mutate({
      descripcionProyecto: projectDescription || undefined,
      nombreContacto: nombreContacto || undefined,
      empresa: empresa || undefined,
      telefono: telefono || undefined,
      emailContacto: emailContacto || undefined,
      items: cartItems,
    });
  };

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
          <div className="flex items-center gap-2 text-orange-600 font-semibold">
            <ShoppingCart className="w-5 h-5" />
            <span>Carrito ({items.length})</span>
          </div>
        </div>
      </header>

      <main className="flex-1 container py-12">
        {items.length === 0 && !submitted ? (
          <div className="text-center py-16">
            <ShoppingCart className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <h2 className="text-2xl font-bold text-gray-900 mb-2">Carrito vacío</h2>
            <p className="text-gray-600 mb-8">Agrega perfiles para comenzar tu solicitud</p>
            <Button
              onClick={() => setLocation('/perfiles')}
              className="bg-orange-600 hover:bg-orange-700 text-white px-8 py-3 rounded-lg font-semibold transition-all"
            >
              Buscar Perfiles
            </Button>
          </div>
        ) : (
          <div className="grid md:grid-cols-3 gap-12">
            {/* Left: Items */}
            <div className="md:col-span-2 space-y-6">
              <h2 className="text-2xl font-bold text-gray-900">Resumen de Solicitud</h2>

              {/* Items List */}
              <div className="space-y-4">
                {items.map((item) => (
                  <CartItemCard
                    key={item.profileId}
                    item={item}
                    onRemove={() => removeItem(item.profileId)}
                    onUpdateDuration={(months) => updateDuration(item.profileId, months)}
                  />
                ))}
              </div>

              {/* Línea divisoria */}
              <div className="h-px bg-gray-200"></div>

              {/* Datos de Contacto */}
              <div className="space-y-4">
                <div>
                  <h3 className="text-lg font-bold text-gray-900">Datos de Contacto</h3>
                  <p className="text-sm text-gray-500 mt-1">Opcional. Nos ayuda a responder más rápido y personalizar la propuesta.</p>
                </div>
                <div className="grid md:grid-cols-2 gap-4">
                  {/* Nombre */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-gray-600 uppercase flex items-center gap-1">
                      <User className="w-3 h-3" /> Nombre
                    </label>
                    <input
                      type="text"
                      value={nombreContacto}
                      onChange={(e) => setNombreContacto(e.target.value)}
                      placeholder="Tu nombre"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-orange-600 focus:border-transparent"
                    />
                  </div>
                  {/* Empresa */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-gray-600 uppercase flex items-center gap-1">
                      <Building2 className="w-3 h-3" /> Empresa
                    </label>
                    <input
                      type="text"
                      value={empresa}
                      onChange={(e) => setEmpresa(e.target.value)}
                      placeholder="Nombre de tu empresa"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-orange-600 focus:border-transparent"
                    />
                  </div>
                  {/* Teléfono */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-gray-600 uppercase flex items-center gap-1">
                      <Phone className="w-3 h-3" /> Teléfono
                    </label>
                    <input
                      type="tel"
                      value={telefono}
                      onChange={(e) => setTelefono(e.target.value)}
                      placeholder="+56 9 XXXX XXXX"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-orange-600 focus:border-transparent"
                    />
                  </div>
                  {/* Email */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-gray-600 uppercase flex items-center gap-1">
                      <Mail className="w-3 h-3" /> Email
                    </label>
                    <input
                      type="email"
                      value={emailContacto}
                      onChange={(e) => setEmailContacto(e.target.value)}
                      placeholder="tu@empresa.com"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-orange-600 focus:border-transparent"
                    />
                  </div>
                </div>
              </div>

              {/* Descripción del Proyecto */}
              <div className="space-y-4">
                <h3 className="text-lg font-bold text-gray-900">Describe tu Proyecto</h3>
                <textarea
                  value={projectDescription}
                  onChange={(e) => setProjectDescription(e.target.value)}
                  placeholder="Cuéntanos sobre tu proyecto, objetivos, tecnologías y cualquier detalle importante..."
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-600 focus:border-transparent resize-none"
                  rows={5}
                />
                <p className="text-xs text-gray-600">Máximo 500 caracteres</p>
              </div>
            </div>

            {/* Right: Summary */}
            <div className="md:col-span-1">
              <div className="sticky top-24 space-y-6 bg-gray-50 rounded-xl p-8 border border-gray-200">
                {/* Resumen */}
                <div className="space-y-4">
                  <h3 className="text-lg font-bold text-gray-900">Resumen</h3>

                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600">Perfiles seleccionados:</span>
                      <span className="font-semibold text-gray-900">{items.length}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600">Duración promedio:</span>
                      <span className="font-semibold text-gray-900">
                        {Math.round(
                          items.reduce((sum, item) => sum + item.durationMonths, 0) / items.length
                        )}{' '}
                        meses
                      </span>
                    </div>
                  </div>
                </div>

                {/* Línea divisoria */}
                <div className="h-px bg-gray-300"></div>

                {/* Total */}
                <div className="space-y-2 bg-white rounded-lg p-4 border border-gray-200">
                  <p className="text-xs font-semibold text-gray-500 uppercase">Costo Total Estimado</p>
                  <p className="text-3xl font-bold text-orange-600">{Math.round(totalEstimate)} UF</p>
                  <p className="text-xs text-gray-600">Presupuesto aproximado</p>
                </div>

                {/* Línea divisoria */}
                <div className="h-px bg-gray-300"></div>

                {/* CTA Button */}
                <Button
                  onClick={handleSubmit}
                  disabled={items.length === 0 || enviarSolicitud.isPending}
                  className="w-full py-6 text-lg font-semibold rounded-lg bg-orange-600 hover:bg-orange-700 text-white transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  {enviarSolicitud.isPending ? (
                    <><Loader2 className="w-5 h-5 animate-spin" /> Enviando...</>
                  ) : 'Enviar Solicitud'}
                </Button>

                {/* Info adicional */}
                <p className="text-xs text-gray-600 text-center">
                  Te contactaremos en menos de 24 horas para confirmar el onboarding
                </p>
              </div>
            </div>
          </div>
        )}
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

function CartItemCard({
  item,
  onRemove,
  onUpdateDuration,
}: {
  item: any;
  onRemove: () => void;
  onUpdateDuration: (months: number) => void;
}) {
  const pricing = calculatePricing(item.profile.tariffMin, item.profile.tariffMax, item.durationMonths);
  const itemCost = pricing.discountedTariff * item.durationMonths;

  return (
    <div className="bg-white border border-gray-200 rounded-lg p-6 hover:shadow-md transition-all duration-300">
      <div className="grid md:grid-cols-4 gap-6 items-start">
        {/* Info */}
        <div className="space-y-2">
          <h4 className="font-bold text-gray-900">{item.profile.role}</h4>
          <p className="text-sm text-gray-600">Especialista {item.profile.seniority}</p>
          <div className="flex gap-2 pt-2">
            <span className="inline-block px-2 py-1 bg-orange-100 text-orange-700 text-xs font-semibold rounded">
              {item.profile.mode}
            </span>
          </div>
        </div>

        {/* Duración */}
        <div className="space-y-2">
          <label className="text-xs font-semibold text-gray-600 uppercase">Duración</label>
          <select
            value={item.durationMonths}
            onChange={(e) => onUpdateDuration(Number(e.target.value))}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-orange-600 focus:border-transparent"
          >
            {[1, 2, 3, 4, 6, 12].map((months) => (
              <option key={months} value={months}>
                {months}m
              </option>
            ))}
          </select>
        </div>

        {/* Tarifa */}
        <div className="space-y-2">
          <p className="text-xs font-semibold text-gray-600 uppercase">Costo</p>
          <div className="space-y-1">
            <p className="text-lg font-bold text-orange-600">{Math.round(itemCost)} UF</p>
            <div className="flex items-center gap-1">
              <p className="text-xs text-gray-600">{pricing.discountedTariff.toFixed(0)} UF/mes</p>
              {pricing.discountPercentage > 0 && (
                <div className="flex items-center gap-1 text-green-600 text-xs font-semibold">
                  <TrendingDown className="w-3 h-3" />
                  {pricing.discountPercentage}%
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Eliminar */}
        <div className="flex justify-end">
          <button
            onClick={onRemove}
            className="text-red-500 hover:text-red-700 hover:bg-red-50 p-2 rounded-lg transition-all"
          >
            <Trash2 className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  );
}
