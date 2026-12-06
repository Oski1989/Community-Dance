'use client';

import React, { useState } from 'react';

interface NavbarProps {
  isLoggedIn?: boolean;
  currentRole?: string;
  orgName?: string;
  userName?: string;
  userEmail?: string;
  userAvatar?: string;
  unreadCount?: number;
  activeTab?: string;
  isCloudConnected?: boolean;
  onCloudHelpClick?: () => void;
  onTabChange?: (tab: string) => void;
  onNotificationsClick?: () => void;
  onLoginClick?: () => void;
  onLogoutClick?: () => void;
  onMobileMenuToggle?: () => void;
  onBackupDownload?: () => void;
  siteName?: string;
  logoUrl?: string;
  theme?: 'dark' | 'light';
  onToggleTheme?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  isLoggedIn = false,
  currentRole = 'student',
  orgName = 'Comuny Dance',
  userName = 'Invitado',
  userEmail = 'sin-sesion@comunydance.com',
  userAvatar = '',
  unreadCount = 0,
  activeTab = 'about',
  isCloudConnected = false,
  onCloudHelpClick,
  onTabChange,
  onNotificationsClick,
  onLoginClick,
  onLogoutClick,
  onMobileMenuToggle,
  onBackupDownload,
  siteName = 'COMUNY DANCE',
  logoUrl = '',
  theme = 'dark',
  onToggleTheme,
}) => {
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);

  const publicNavItems = [
    { id: 'about', label: 'De Qué Va', icon: 'ℹ️' },
    { id: 'programs', label: 'Cursos & Temarios', icon: '📚' },
    { id: 'reservations', label: 'Clases & Horarios', icon: '📅' },
    { id: 'community', label: 'Muro Social', icon: '💬' },
    { id: 'members_public', label: 'Integrantes', icon: '👥' },
    { id: 'socials', label: 'Eventos Sociales', icon: '🎉' },
    ...(isLoggedIn
      ? [
          { id: 'rankings', label: 'Rankings', icon: '🏅' },
          { id: 'calendar', label: 'Calendario', icon: '🎂' },
        ]
      : []),
  ];

  const getRoleLabel = (role: string) => {
    switch (role) {
      case 'superadmin':
        return { label: '👑 SuperAdmin Global', color: 'bg-rose-500/20 text-rose-300 border-rose-500/30' };
      case 'owner':
      case 'admin':
        return { label: '🏛️ Director / Admin', color: 'bg-purple-500/20 text-purple-300 border-purple-500/30' };
      case 'teacher':
        return { label: '🕺 Profesor', color: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/30' };
      case 'reception':
        return { label: '📋 Recepción', color: 'bg-amber-500/20 text-amber-300 border-amber-500/30' };
      case 'student':
        return { label: '💃 Alumno', color: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30' };
      default:
        return { label: '🌐 Visitante', color: 'bg-gray-500/20 text-gray-300 border-gray-500/30' };
    }
  };

  const roleInfo = getRoleLabel(currentRole);

  return (
    <header className="w-full border-b border-[var(--border-subtle)] bg-slate-950/90 backdrop-blur-md sticky top-0 z-40">
      {/* Main Top Header Bar */}
      <div className="h-16 px-4 md:px-6 flex items-center justify-between gap-4">
        {/* Brand & Organization */}
        <div className="flex items-center gap-3">
          {/* Mobile Hamburger Button */}
          {onMobileMenuToggle && (
            <button
              onClick={onMobileMenuToggle}
              className="md:hidden p-2 rounded-lg bg-gray-900 border border-gray-800 text-gray-300 hover:text-white"
              aria-label="Abrir menú de gestión"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>
          )}

          <div
            onClick={() => onTabChange && onTabChange('about')}
            className="flex items-center gap-2 cursor-pointer group"
          >
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-purple-600 to-pink-500 flex items-center justify-center font-black text-white text-sm shadow-lg shadow-purple-500/30 group-hover:scale-105 transition transform overflow-hidden">
              {logoUrl ? (
                <img src={logoUrl} alt={siteName} className="w-full h-full object-cover" />
              ) : (
                siteName.slice(0, 2).toUpperCase()
              )}
            </div>
            <span className="font-heading font-extrabold text-xl tracking-tight text-white">
              {siteName}
            </span>
          </div>

          {/* Discreto indicador de estado: solo un punto circular verde o ámbar sin textos visibles */}
          <button
            type="button"
            onClick={onCloudHelpClick}
            className="w-3.5 h-3.5 flex items-center justify-center rounded-full hover:scale-125 transition-transform"
            title={isCloudConnected ? 'Servidor conectado' : 'Modo local'}
            aria-label="Estado de conexión"
          >
            <span className={`w-2.5 h-2.5 rounded-full ${isCloudConnected ? 'bg-emerald-400' : 'bg-amber-400'}`}></span>
          </button>
        </div>

        {/* Horizontal Nav Links (Desktop & Tablet) */}
        <nav className="hidden md:flex items-center gap-1 overflow-x-auto no-scrollbar max-w-2xl lg:max-w-none">
          {publicNavItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onTabChange && onTabChange(item.id)}
                className={`px-3 py-1.5 rounded-xl font-medium text-xs transition flex items-center gap-1.5 shrink-0 ${
                  isActive
                    ? 'bg-purple-600 text-white font-semibold shadow-md shadow-purple-600/30 border border-purple-400/40'
                    : 'text-gray-300 hover:text-white hover:bg-white/10'
                }`}
              >
                <span>{item.icon}</span>
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Backup button – only visible for superadmin */}
        {currentRole === 'superadmin' && (
          <button
            onClick={onBackupDownload}
            className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[11px] font-medium transition cursor-pointer bg-indigo-500/10 border-indigo-500/30 text-indigo-300 hover:bg-indigo-500/20 ml-1"
            title="Descargar copia de seguridad de todos los datos"
          >
            📥 <span>Backup</span>
          </button>
        )}
        <div className="flex items-center gap-2">
          {/* Dark / Light Mode Toggle */}
          {onToggleTheme && (
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={theme === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
              title={theme === 'dark' ? 'Cambiar a Modo Claro ☀️' : 'Cambiar a Modo Oscuro 🌙'}
              className="p-2 rounded-xl bg-gray-900 border border-gray-800 text-sm hover:border-purple-500/40 transition"
            >
              {theme === 'dark' ? '☀️' : '🌙'}
            </button>
          )}
          {isLoggedIn ? (
            <>
              <span className={`hidden xs:inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold border ${roleInfo.color}`}>
                {roleInfo.label}
              </span>

              {/* Notifications Button */}
              <button
                id="btn-notifications"
                onClick={onNotificationsClick}
                aria-label="Notificaciones"
                className="relative p-2.5 rounded-xl bg-gray-900 border border-gray-800 text-gray-300 hover:text-white transition hover:border-purple-500/40"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
                </svg>
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-gradient-to-r from-pink-500 to-rose-500 text-white font-bold text-[10px] flex items-center justify-center border-2 border-slate-950">
                    {unreadCount}
                  </span>
                )}
              </button>

              {/* User Dropdown */}
              <div className="relative">
                <button
                  onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
                  className="flex items-center gap-2 pl-2 border-l border-gray-800 text-left focus:outline-none"
                >
                  <div className="w-8 h-8 rounded-full bg-gradient-to-r from-purple-500 to-indigo-600 flex items-center justify-center font-bold text-white text-xs shadow-md overflow-hidden shrink-0">
                    {userAvatar && (userAvatar.startsWith('http') || userAvatar.startsWith('data:')) ? (
                      <img src={userAvatar} alt={userName} className="w-full h-full object-cover" />
                    ) : userAvatar ? (
                      <span className="text-sm">{userAvatar}</span>
                    ) : (
                      userName.charAt(0)
                    )}
                  </div>
                  <div className="hidden xl:block">
                    <p className="font-semibold text-white text-xs leading-none">{userName}</p>
                    <p className="text-[10px] text-gray-400 truncate max-w-[100px] mt-0.5">{userEmail}</p>
                  </div>
                  <svg className="w-4 h-4 text-gray-400 hidden xl:block" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
                  </svg>
                </button>

                {isUserMenuOpen && (
                  <div className="absolute right-0 mt-2 w-52 rounded-2xl bg-slate-950 border border-purple-500/30 p-2 shadow-2xl z-50 animate-fade-in text-xs space-y-1">
                    <div className="p-2 border-b border-gray-800">
                      <p className="font-bold text-white">{userName}</p>
                      <p className="text-gray-400 text-[11px] truncate">{userEmail}</p>
                      <span className={`inline-block mt-1.5 px-2 py-0.5 rounded-full text-[10px] font-semibold border ${roleInfo.color}`}>
                        {roleInfo.label}
                      </span>
                    </div>

                    <button
                      onClick={() => { setIsUserMenuOpen(false); if (onLogoutClick) onLogoutClick(); }}
                      className="w-full text-left px-3 py-2 rounded-xl text-rose-400 hover:bg-rose-500/15 transition flex items-center gap-2 font-semibold"
                    >
                      🚪 Cerrar Sesión
                    </button>
                  </div>
                )}
              </div>
            </>
          ) : (
            <button
              onClick={onLoginClick}
              className="btn-primary text-xs py-2 px-3.5 flex items-center gap-1.5"
            >
              <span>🔑</span> Iniciar Sesión
            </button>
          )}
        </div>
      </div>

      {/* Horizontal Nav Links for Mobile Screens */}
      <div className="md:hidden border-t border-gray-800/60 px-3 py-2 bg-slate-950/95 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
        {publicNavItems.map((item) => {
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onTabChange && onTabChange(item.id)}
              className={`px-3 py-1.5 rounded-xl font-medium text-xs transition flex items-center gap-1.5 shrink-0 ${
                isActive
                  ? 'bg-purple-600 text-white font-semibold shadow border border-purple-400/40'
                  : 'text-gray-300 hover:text-white bg-white/5'
              }`}
            >
              <span>{item.icon}</span>
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>
    </header>
  );
};
