/**
 * MobileNav - Menú hamburguesa para móvil con drawer lateral.
 *
 * Uso:
 *   <MobileNav currentPath="/perfiles" />
 *
 * El drawer se abre desde la derecha con animación slide-in.
 * Cierra al hacer clic en un link, en el overlay o en la X.
 * Se oculta automáticamente en md+ (solo visible en móvil).
 */

import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'wouter';
import { Home, Users, Mail } from 'lucide-react';

type NavLink = {
  label: string;
  href: string;
  icon: React.ReactNode;
};

const NAV_LINKS: NavLink[] = [
  { label: 'Home', href: '/', icon: <Home className="w-5 h-5" /> },
  { label: 'Profiles', href: '/perfiles', icon: <Users className="w-5 h-5" /> },
  { label: 'Contact', href: 'mailto:contacto.outsourcing@st-computacion.com', icon: <Mail className="w-5 h-5" /> },
];

type MobileNavProps = {
  /** Ruta actual para resaltar el link activo */
  currentPath?: string;
};

export function MobileNav({ currentPath }: MobileNavProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [, setLocation] = useLocation();
  const drawerRef = useRef<HTMLDivElement>(null);

  // Cerrar con tecla Escape
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };
    if (isOpen) {
      document.addEventListener('keydown', handleKey);
      // Bloquear scroll del body cuando el drawer está abierto
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.removeEventListener('keydown', handleKey);
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  const handleLinkClick = (href: string) => {
    setIsOpen(false);
    if (href.startsWith('mailto:')) {
      window.location.href = href;
    } else {
      setLocation(href);
    }
  };

  return (
    <>
      {/* Botón hamburguesa — solo visible en móvil (md:hidden) */}
      <button
        onClick={() => setIsOpen((prev) => !prev)}
        className="md:hidden flex items-center justify-center w-10 h-10 rounded-lg text-gray-700 hover:bg-gray-100 transition-colors"
        aria-label={isOpen ? 'Cerrar menú de navegación' : 'Abrir menú de navegación'}
        aria-expanded={isOpen}
      >
        {/* SVG animado: 3 líneas → X */}
        <svg
          width="24"
          height="24"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          className="overflow-visible"
        >
          {/* Línea superior: baja al centro y rota +45° */}
          <line
            x1="3" y1="6" x2="21" y2="6"
            className="transition-all duration-300 ease-in-out origin-center"
            style={{
              transform: isOpen
                ? 'translateY(6px) rotate(45deg)'
                : 'translateY(0) rotate(0deg)',
            }}
          />
          {/* Línea central: se desvanece */}
          <line
            x1="3" y1="12" x2="21" y2="12"
            className="transition-all duration-300 ease-in-out"
            style={{
              opacity: isOpen ? 0 : 1,
              transform: isOpen ? 'scaleX(0)' : 'scaleX(1)',
              transformOrigin: 'center',
            }}
          />
          {/* Línea inferior: sube al centro y rota -45° */}
          <line
            x1="3" y1="18" x2="21" y2="18"
            className="transition-all duration-300 ease-in-out origin-center"
            style={{
              transform: isOpen
                ? 'translateY(-6px) rotate(-45deg)'
                : 'translateY(0) rotate(0deg)',
            }}
          />
        </svg>
      </button>

      {/* Overlay oscuro */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm md:hidden"
          onClick={() => setIsOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Drawer lateral (slide desde la derecha) */}
      <div
        ref={drawerRef}
        role="dialog"
        aria-modal="true"
        aria-label="Menú de navegación"
        className={`fixed top-0 right-0 z-50 h-full w-72 bg-white shadow-2xl flex flex-col md:hidden
          transform transition-transform duration-300 ease-in-out
          ${isOpen ? 'translate-x-0' : 'translate-x-full'}`}
      >
        {/* Header del drawer */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
          <img src="/logo-st.png" alt="ST Logo" className="h-10 w-auto" />
          <button
            onClick={() => setIsOpen(false)}
            className="flex items-center justify-center w-9 h-9 rounded-lg text-gray-500 hover:bg-gray-100 transition-colors"
            aria-label="Cerrar menú"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        {/* Links de navegación */}
        <nav className="flex-1 px-4 py-6 space-y-1">
          {NAV_LINKS.map((link) => {
            const isActive =
              link.href !== 'mailto:contacto.outsourcing@st-computacion.com' &&
              currentPath === link.href;
            return (
              <button
                key={link.href}
                onClick={() => handleLinkClick(link.href)}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-left text-sm font-medium transition-all duration-200
                  ${
                    isActive
                      ? 'bg-orange-50 text-orange-700 border border-orange-200'
                      : 'text-gray-700 hover:bg-gray-50 hover:text-orange-600'
                  }`}
              >
                <span className={isActive ? 'text-orange-600' : 'text-gray-400'}>
                  {link.icon}
                </span>
                {link.label}
                {isActive && (
                  <span className="ml-auto w-1.5 h-1.5 rounded-full bg-orange-500" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Footer del drawer */}
        <div className="px-5 py-4 border-t border-gray-100">
          <p className="text-xs text-gray-400 text-center">
            © 2026 ST — Personas, Procesos, Tecnología
          </p>
        </div>
      </div>
    </>
  );
}
