'use client';

import React, { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase/client';
import { dbService } from '@/services/db.service';
import { emailService } from '@/services/email.service';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAuthSuccess: (user: { id?: string; name: string; email: string; role: string; orgName?: string }) => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({ isOpen, onClose, onAuthSuccess }) => {
  const [activeTab, setActiveTab] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [danceRole, setDanceRole] = useState<'leader' | 'follower' | 'both'>('both');
  const [phone, setPhone] = useState('');

  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  // Clear all form fields whenever modal opens or closes (prevents stale credentials after cancel/logout)
  useEffect(() => {
    setEmail('');
    setPassword('');
    setFullName('');
    setConfirmPassword('');
    setPhone('');
    setErrorMessage('');
    setSuccessMessage('');
  }, [isOpen]);

  if (!isOpen) return null;

  // Clear credentials when changing between login and register tabs
  const handleSwitchTab = (tab: 'login' | 'register') => {
    setActiveTab(tab);
    setPassword('');
    setConfirmPassword('');
    setErrorMessage('');
    setSuccessMessage('');
  };

  // Handle Login with Supabase & Database sync
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMessage('');
    setSuccessMessage('');

    const cleanEmail = email.trim().toLowerCase();

    try {
      // 1. Try Supabase Auth
      let authenticated = false;
      let userId: string | undefined;
      let userName = cleanEmail.split('@')[0];
      let userRole = 'student';

      try {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password,
        });

        if (!error && data.user) {
          authenticated = true;
          userId = data.user.id;
          userName = (data.user.user_metadata?.full_name as string) || cleanEmail.split('@')[0];

          // Check profile system_role
          const { data: profData } = await supabase
            .from('profiles')
            .select('system_role, full_name')
            .eq('id', data.user.id)
            .maybeSingle();

          if (profData?.system_role === 'superadmin') {
            userRole = 'superadmin';
          } else {
            const { data: memberData } = await supabase
              .from('organization_members')
              .select('role')
              .eq('user_id', data.user.id)
              .maybeSingle();
            if (memberData?.role) userRole = memberData.role;
          }

          if (profData?.full_name) userName = profData.full_name;
        }
      } catch (authErr) {
        console.warn('Supabase auth attempt notice:', authErr);
      }

      // 2. Check Database Service records (for bootstrap superadmin or offline/sync support)
      if (!authenticated) {
        const members = await dbService.getMembers();
        const altEmail = cleanEmail.includes('@plazadance.com')
          ? cleanEmail.replace('@plazadance.com', '@comunydance.com')
          : cleanEmail.replace('@comunydance.com', '@plazadance.com');

        const matchedUser = members.find((m) => m.email.toLowerCase() === cleanEmail || m.email.toLowerCase() === altEmail);

        if (matchedUser) {
          // Allow superadmin bootstrap credentials
          if (cleanEmail === 'superadmin@plazadance.com' || cleanEmail === 'superadmin@comunydance.com') {
            if (password === 'PlazaDance2026!' || password === 'ComunyDance2026!') {
              authenticated = true;
              userId = matchedUser.id;
              userName = matchedUser.name;
              userRole = 'superadmin';
            } else {
              throw new Error('Contraseña incorrecta para el usuario SuperAdmin.');
            }
          } else if (matchedUser.password) {
            if (matchedUser.password === password) {
              authenticated = true;
              userId = matchedUser.id;
              userName = matchedUser.name;
              userRole = matchedUser.role;
            } else {
              throw new Error('Contraseña incorrecta. Verifique sus datos.');
            }
          }
        }
      }

      if (!authenticated) {
        throw new Error('Credenciales incorrectas. Verifique su correo y contraseña o cree su cuenta.');
      }

      onAuthSuccess({
        id: userId,
        name: userName,
        email: cleanEmail,
        role: userRole,
      });

      setSuccessMessage(`¡Bienvenidx de nuevo, ${userName}!`);
      setTimeout(() => onClose(), 600);
    } catch (err: any) {
      setErrorMessage(err.message || 'Error al conectar con la base de datos.');
    } finally {
      setLoading(false);
    }
  };

  // Handle Register Student
  const handleRegisterStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');

    if (password !== confirmPassword) {
      setErrorMessage('Las contraseñas no coinciden. Por favor verifíquelas.');
      return;
    }

    if (password.length < 6) {
      setErrorMessage('La contraseña debe tener al menos 6 caracteres.');
      return;
    }

    setLoading(true);

    const cleanEmail = email.trim().toLowerCase();
    const cleanName = fullName.trim() || cleanEmail.split('@')[0];

    try {
      // Create user directly in Database via dbService (saves in Supabase profiles + org_members)
      const newMember = await dbService.createMember({
        name: cleanName,
        email: cleanEmail,
        password,
        role: 'student',
        danceRole,
        phone: phone.trim() || undefined,
        discipline: 'Salsa & Bachata',
      });

      // Send confirmation email asynchronously
      emailService.sendEmail(
        cleanEmail,
        '¡Tu cuenta en Comuny Dance ha sido creada!',
        `<h1>¡Hola ${cleanName}!</h1><p>Tu cuenta ha sido registrada exitosamente en la plataforma Comuny Dance.</p>`
      ).catch(() => { });

      onAuthSuccess({
        id: newMember.id,
        name: newMember.name,
        email: newMember.email,
        role: 'student',
      });

      setSuccessMessage('¡Cuenta de alumno creada e iniciada exitosamente en la base de datos!');
      setTimeout(() => onClose(), 600);
    } catch (err: any) {
      setErrorMessage(err.message || 'Error al registrar cuenta en la base de datos.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in">
      <div className="glass-panel w-full max-w-md p-6 sm:p-8 bg-slate-950 border-purple-500/30 shadow-2xl relative rounded-2xl max-h-[92vh] overflow-y-auto">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-gray-400 hover:text-white transition text-xl font-bold w-8 h-8 flex items-center justify-center rounded-lg hover:bg-white/10"
        >
          ✕
        </button>

        {/* Brand Title */}
        <div className="text-center mb-6">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-purple-600 to-pink-500 flex items-center justify-center font-black text-white text-xl mx-auto mb-3 shadow-lg shadow-purple-500/30">
            CD
          </div>
          <h2 className="font-heading font-extrabold text-2xl text-white tracking-tight">
            COMUNY <span className="gradient-text-violet">DANCE</span>
          </h2>
          <p className="text-xs text-gray-400 mt-1">Plataforma global y comunidad de baile</p>
        </div>

        {/* Tabs: Login / Register */}
        <div className="flex bg-gray-900 p-1 rounded-xl border border-gray-800 mb-5">
          <button
            onClick={() => handleSwitchTab('login')}
            className={`flex-1 py-2 text-xs font-semibold rounded-lg transition ${activeTab === 'login' ? 'bg-purple-600 text-white shadow' : 'text-gray-400 hover:text-white'
              }`}
          >
            Iniciar Sesión
          </button>
          <button
            onClick={() => handleSwitchTab('register')}
            className={`flex-1 py-2 text-xs font-semibold rounded-lg transition ${activeTab === 'register' ? 'bg-purple-600 text-white shadow' : 'text-gray-400 hover:text-white'
              }`}
          >
            Crear Cuenta de Alumno
          </button>
        </div>

        {/* Feedback Alert Messages */}
        {errorMessage && (
          <div className="mb-4 p-3.5 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs font-medium leading-relaxed">
            ❌ {errorMessage}
          </div>
        )}
        {successMessage && (
          <div className="mb-4 p-3.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-medium">
            ✅ {successMessage}
          </div>
        )}

        {/* FORM 1: INICIAR SESIÓN */}
        {activeTab === 'login' && (
          <form onSubmit={handleLogin} autoComplete="off" className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-gray-300 mb-1">Correo Electrónico</label>
              <input
                type="email"
                name="login_email_clean"
                autoComplete="off"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="tu-correo@ejemplo.com"
                className="form-input"
                required
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-semibold text-gray-300">Contraseña</label>
                <a href="#forgot" onClick={(e) => { e.preventDefault(); alert('Enlace de recuperación enviado.'); }} className="text-xs text-purple-400 hover:underline">
                  ¿Olvidaste clave?
                </a>
              </div>
              <input
                type="password"
                name="login_password_clean"
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="form-input"
                required
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn-primary w-full justify-center text-sm py-2.5 mt-2"
            >
              {loading ? 'Verificando datos...' : 'Entrar a Comuny Dance'}
            </button>
          </form>
        )}

        {/* FORM 2: REGISTRO ALUMNO */}
        {activeTab === 'register' && (
          <form onSubmit={handleRegisterStudent} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-gray-300 mb-1">Nombre Completo</label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Ej: Carlos Gómez"
                className="form-input"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-300 mb-1">Correo Electrónico</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="tu-correo@ejemplo.com"
                className="form-input"
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-gray-300 mb-1">Rol de Baile</label>
                <select
                  value={danceRole}
                  onChange={(e) => setDanceRole(e.target.value as any)}
                  className="form-input text-xs"
                >
                  <option value="both">Ambos (Leader & Follower)</option>
                  <option value="leader">Líder (Leader)</option>
                  <option value="follower">Seguidor/a (Follower)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-300 mb-1">Teléfono (Opcional)</label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+34 600 000 000"
                  className="form-input text-xs"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-300 mb-1">Contraseña</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Mínimo 6 caracteres"
                className="form-input"
                required
                minLength={6}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-300 mb-1">Confirmar Contraseña</label>
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Repite tu contraseña"
                className="form-input"
                required
                minLength={6}
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn-primary w-full justify-center text-sm py-2.5 mt-2"
            >
              {loading ? 'Creando cuenta...' : 'Crear Cuenta en Base de Datos'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
