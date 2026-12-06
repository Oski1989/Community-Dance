'use client';

import React, { useEffect, useState } from 'react';

export const PwaInstallBanner: React.FC<{ siteName?: string }> = ({ siteName = 'Conexión Dance' }) => {
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [isInstallable, setIsInstallable] = useState(false);
  const [isIos, setIsIos] = useState(false);
  const [isStandalone, setIsStandalone] = useState(false);
  const [showBanner, setShowBanner] = useState(true);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => {});
    }

    const standalone = window.matchMedia('(display-mode: standalone)').matches || (window.navigator as any).standalone === true;
    setIsStandalone(standalone);

    const ua = window.navigator.userAgent;
    const iosDevice = /iPad|iPhone|iPod/.test(ua) && !(window as any).MSStream;
    setIsIos(iosDevice);

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e);
      setIsInstallable(true);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    };
  }, []);

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === 'accepted') {
        setIsInstallable(false);
        setShowBanner(false);
      }
      setDeferredPrompt(null);
    } else if (isIos) {
      alert(`📲 Para instalar ${siteName} en tu iPhone/iPad:\n\n1. Toca "Compartir" (cuadrado con flecha arriba en Safari).\n2. Elige "Añadir a la pantalla de inicio" ➕.`);
    } else {
      alert(`📲 Para instalar ${siteName} como programa/app:\n\nPulsa el icono de instalar en la barra de direcciones (PC) o "Instalar aplicación" en el menú de Chrome/Edge.`);
    }
  };

  if (!showBanner || isStandalone) return null;

  return (
    <div className="bg-gradient-to-r from-purple-900/90 via-indigo-900/90 to-slate-900 border-b border-purple-500/30 text-white px-4 py-2 flex flex-wrap items-center justify-between gap-2 text-xs shadow-lg animate-fade-in z-50">
      <div className="flex items-center gap-2">
        <span className="text-base">📱</span>
        <span>
          <strong>Instala {siteName} como App / Programa:</strong> Acceso directo en móvil y ordenador.
        </span>
      </div>

      <div className="flex items-center gap-2">
        <button
          onClick={handleInstallClick}
          className="px-3 py-1 rounded-lg bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 text-white font-bold text-xs shadow-md transition"
        >
          {isInstallable ? '📲 Instalar Ahora' : '📲 Cómo Instalar'}
        </button>
        <button
          onClick={() => setShowBanner(false)}
          className="text-gray-400 hover:text-white p-1 text-sm font-bold"
          aria-label="Cerrar aviso"
        >
          ✕
        </button>
      </div>
    </div>
  );
};
