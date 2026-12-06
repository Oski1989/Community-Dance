'use client';

import React from 'react';

interface SidebarProps {
  currentRole: string;
  activeTab: string;
  onTabChange: (tab: string) => void;
  isMobileOpen?: boolean;
  onMobileClose?: () => void;
  onLoginClick?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  currentRole,
  activeTab,
  onTabChange,
  isMobileOpen = false,
  onMobileClose,
  onLoginClick,
}) => {
  const getNavItems = () => {
    switch (currentRole) {
      case 'superadmin':
        return [
          { id: 'student_profile', label: 'Mi Perfil & Ficha', icon: '👤' },
          { id: 'saas_management', label: 'Panel SaaS, Web & Escuelas', icon: '👑' },
          { id: 'invitations', label: 'Usuarios & Roles (Global)', icon: '⚙️' },
          { id: 'dashboard', label: 'Resumen KPI & Dirección', icon: '📊' },
          { id: 'quests', label: 'Retos & Canjes', icon: '🏆' },
          { id: 'rankings', label: 'Rankings Comunidad', icon: '🏅' },
          { id: 'calendar', label: 'Calendario & Cumples', icon: '🎂' },
        ];
      case 'owner':
        return [
          { id: 'student_profile', label: 'Mi Perfil & Ficha', icon: '👤' },
          { id: 'school_management', label: 'Mi Escuela & Profesores', icon: '🏛️' },
          { id: 'dashboard', label: 'Resumen KPI Escuela', icon: '📊' },
          { id: 'reservations', label: 'Mis Clases & Listas', icon: '📅' },
          { id: 'quests', label: 'Retos & Canjes', icon: '🏆' },
          { id: 'rankings', label: 'Rankings Comunidad', icon: '🏅' },
          { id: 'calendar', label: 'Calendario & Cumples', icon: '🎂' },
        ];
      case 'admin':
        return [
          { id: 'student_profile', label: 'Mi Perfil & Ficha', icon: '👤' },
          { id: 'dashboard', label: 'Resumen KPI & Dirección', icon: '📊' },
          { id: 'reservations', label: 'Clases & Control Aforos', icon: '📅' },
          { id: 'attendance', label: 'Asistencia & Check-In', icon: '📋' },
          { id: 'quests', label: 'Retos & Canjes', icon: '🏆' },
          { id: 'rankings', label: 'Rankings Comunidad', icon: '🏅' },
          { id: 'calendar', label: 'Calendario & Cumples', icon: '🎂' },
        ];
      case 'teacher':
        return [
          { id: 'student_profile', label: 'Mi Perfil & Ficha', icon: '👤' },
          { id: 'school_management', label: 'Escuelas & Vinculaciones', icon: '🏛️' },
          { id: 'programs', label: 'Mis Temarios & Cursos', icon: '📚' },
          { id: 'reservations', label: 'Mis Clases & Listas', icon: '📅' },
          { id: 'quests', label: 'Retos & Puntos', icon: '🏆' },
          { id: 'rankings', label: 'Rankings Comunidad', icon: '🏅' },
          { id: 'calendar', label: 'Calendario & Cumples', icon: '🎂' },
        ];
      case 'reception':
        return [
          { id: 'student_profile', label: 'Mi Perfil & Ficha', icon: '👤' },
          { id: 'attendance', label: 'Check-In QR', icon: '📋' },
          { id: 'reservations', label: 'Gestión de Aforos', icon: '📅' },
          { id: 'rankings', label: 'Rankings Comunidad', icon: '🏅' },
          { id: 'calendar', label: 'Calendario & Cumples', icon: '🎂' },
        ];
      case 'student':
        return [
          { id: 'student_profile', label: 'Mi Perfil & Privacidad', icon: '👤' },
          { id: 'reservations', label: 'Mis Clases & Reservas', icon: '📅' },
          { id: 'quests', label: 'Retos & Canjear Puntos', icon: '🏆' },
          { id: 'rankings', label: 'Rankings Comunidad', icon: '🏅' },
          { id: 'calendar', label: 'Calendario & Cumples', icon: '🎂' },
        ];
      case 'guest':
      default:
        return [];
    }
  };

  const navItems = getNavItems();

  if (currentRole === 'guest') return null;

  const handleSelectTab = (id: string) => {
    onTabChange(id);
    if (onMobileClose) onMobileClose();
  };

  const renderNavContent = () => (
    <div className="flex flex-col justify-between h-full p-4">
      <div className="space-y-4">
        <div>
          <p className="px-3 text-xs font-semibold text-purple-400 uppercase tracking-wider mb-3">
            ⚡ Panel de Gestión ({currentRole.toUpperCase()})
          </p>
          <nav className="space-y-1.5">
            {navItems.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  id={`sidebar-link-${item.id}`}
                  onClick={() => handleSelectTab(item.id)}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl font-medium text-xs transition ${
                    isActive
                      ? 'bg-purple-600/30 text-purple-200 border border-purple-500/40 shadow-inner font-semibold'
                      : 'text-gray-400 hover:text-white hover:bg-white/5'
                  }`}
                >
                  <span className="text-base">{item.icon}</span>
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>
      </div>

      <div className="p-3 rounded-2xl bg-gradient-to-br from-slate-900 to-purple-950/40 border border-purple-500/20 text-xs space-y-1">
        <p className="font-semibold text-purple-300">📱 Comuny Dance WebApp</p>
        <p className="text-gray-400 text-[11px]">Accede directo desde tu móvil instalando la app.</p>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar (Only rendered if items exist or in guest mode) */}
      <aside className="w-64 border-r border-[var(--border-subtle)] bg-slate-950/60 hidden md:flex flex-col min-h-[calc(100vh-4rem)]">
        {renderNavContent()}
      </aside>

      {/* Mobile Drawer */}
      {isMobileOpen && (
        <div
          onClick={onMobileClose}
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm md:hidden"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-72 h-full bg-slate-950 border-r border-purple-500/20 shadow-2xl flex flex-col justify-between"
          >
            <div className="p-4 border-b border-gray-800 flex items-center justify-between">
              <span className="font-heading font-bold text-white text-base">Panel de Gestión</span>
              <button
                onClick={onMobileClose}
                className="text-gray-400 hover:text-white text-lg font-bold p-1"
              >
                ✕
              </button>
            </div>
            <div className="flex-1 overflow-y-auto">
              {renderNavContent()}
            </div>
          </div>
        </div>
      )}
    </>
  );
};
