import React, { useState } from 'react';
import { Lock, ShieldCheck, UserRound, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { AuthSession, UserRole } from '../types';

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
  defaultTab?: 'entrar' | 'cadastrar';
  defaultRole?: UserRole;
  onSuccess?: (session: AuthSession) => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  open,
  onClose,
  defaultTab = 'entrar',
  defaultRole = 'cliente',
  onSuccess,
}) => {
  const { loginWithPin, registerWithPin, loginWithGoogle } = useApp();
  const [tab, setTab] = useState<'entrar' | 'cadastrar'>(defaultTab);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [pin, setPin] = useState('');
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState<UserRole>(defaultRole);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!open) return null;

  const resetAndClose = () => {
    setError('');
    setPin('');
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const result =
        tab === 'entrar'
          ? await loginWithPin({ firstName, lastName, pin })
          : await registerWithPin({ firstName, lastName, pin, phone, role });

      if (!result.ok) {
        setError(result.error || 'Verifique os dados informados.');
        return;
      }
      if (result.session && onSuccess) {
        onSuccess(result.session);
      }
      resetAndClose();
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogle = async () => {
    setError('');
    setSubmitting(true);
    try {
      const result = await loginWithGoogle();
      if (!result.ok) {
        setError(result.error || 'Não foi possível entrar com Google.');
        return;
      }
      if (result.session && onSuccess) {
        onSuccess(result.session);
      }
      resetAndClose();
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemoAdmin = () => {
    setTab('entrar');
    setFirstName('Admin');
    setLastName('Demo');
    setPin('1234');
    setError('');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/55 backdrop-blur-sm p-0 sm:p-4"
      onClick={resetAndClose}
    >
      <div
        className="w-full max-w-md rounded-t-3xl sm:rounded-2xl bg-white p-6 sm:p-7 shadow-2xl max-h-[92vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-slate-200 sm:hidden" />

        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-semibold text-slate-900">
              {tab === 'entrar' ? 'Acessar sua conta' : 'Criar acesso rápido'}
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Apenas primeiro nome, último nome e senha livre de 4 dígitos.
            </p>
          </div>
          <button
            type="button"
            onClick={resetAndClose}
            aria-label="Fechar janela de acesso"
            className="flex h-10 w-10 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 btn-tactile"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Interactive tab selector */}
        <div className="mt-5 grid grid-cols-2 gap-1 rounded-lg bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => {
              setTab('entrar');
              setError('');
            }}
            className={`min-h-[40px] rounded-md text-sm font-medium btn-tactile ${
              tab === 'entrar'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Entrar
          </button>
          <button
            type="button"
            onClick={() => {
              setTab('cadastrar');
              setError('');
            }}
            className={`min-h-[40px] rounded-md text-sm font-medium btn-tactile ${
              tab === 'cadastrar'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Criar conta
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="auth-first" className="block text-xs font-medium text-slate-700 mb-1.5">
                Primeiro nome
              </label>
              <input
                id="auth-first"
                type="text"
                required
                autoComplete="given-name"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                placeholder="Ex: Maria"
                className="w-full min-h-[44px] rounded-lg border border-slate-200 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[var(--brand-primary)] focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="auth-last" className="block text-xs font-medium text-slate-700 mb-1.5">
                Último nome
              </label>
              <input
                id="auth-last"
                type="text"
                required
                autoComplete="family-name"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                placeholder="Ex: Silva"
                className="w-full min-h-[44px] rounded-lg border border-slate-200 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[var(--brand-primary)] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label htmlFor="auth-pin" className="block text-xs font-medium text-slate-700 mb-1.5">
              Senha de 4 dígitos
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                id="auth-pin"
                type="password"
                inputMode="numeric"
                pattern="\d{4}"
                maxLength={4}
                required
                value={pin}
                onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                placeholder="0000"
                className="w-full min-h-[44px] rounded-lg border border-slate-200 bg-white pl-10 pr-4 font-mono text-base tracking-[0.4em] text-slate-900 placeholder:tracking-normal placeholder:text-slate-400 focus:border-[var(--brand-primary)] focus:outline-none tabular-nums"
              />
            </div>
          </div>

          {tab === 'cadastrar' && (
            <>
              <div>
                <label htmlFor="auth-phone" className="block text-xs font-medium text-slate-700 mb-1.5">
                  Telefone de contato (opcional)
                </label>
                <input
                  id="auth-phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="(11) 99999-0000"
                  className="w-full min-h-[44px] rounded-lg border border-slate-200 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[var(--brand-primary)] focus:outline-none"
                />
              </div>

              <div>
                <span className="block text-xs font-medium text-slate-700 mb-1.5">
                  Tipo de perfil
                </span>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setRole('cliente')}
                    className={`flex items-center justify-center gap-2 min-h-[44px] rounded-lg border text-sm font-medium btn-tactile ${
                      role === 'cliente'
                        ? 'border-[var(--brand-primary)] bg-[var(--brand-soft)] text-[var(--brand-primary)]'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <UserRound className="h-4 w-4" />
                    Cliente
                  </button>
                  <button
                    type="button"
                    onClick={() => setRole('admin')}
                    className={`flex items-center justify-center gap-2 min-h-[44px] rounded-lg border text-sm font-medium btn-tactile ${
                      role === 'admin'
                        ? 'border-[var(--brand-primary)] bg-[var(--brand-soft)] text-[var(--brand-primary)]'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <ShieldCheck className="h-4 w-4" />
                    Administrador
                  </button>
                </div>
              </div>
            </>
          )}

          {error && (
            <p className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full min-h-[48px] rounded-lg bg-[var(--brand-primary)] px-5 py-3 text-sm font-semibold text-white hover:bg-[var(--brand-secondary)] active:bg-[var(--brand-secondary)] disabled:opacity-60 btn-tactile"
          >
            {submitting
              ? 'Verificando...'
              : tab === 'entrar'
                ? 'Entrar agora'
                : 'Concluir cadastro'}
          </button>
        </form>

        {tab === 'entrar' && (
          <div className="mt-4 flex items-center justify-between gap-2 rounded-lg bg-[#F8FAFB] px-3.5 py-2.5 text-xs text-slate-600 border border-slate-200/70">
            <span>
              Teste admin: <strong className="text-slate-800">Admin Demo</strong> · senha{' '}
              <span className="font-mono font-semibold text-slate-900">1234</span>
            </span>
            <button
              type="button"
              onClick={fillDemoAdmin}
              className="font-semibold text-[var(--brand-primary)] hover:text-[var(--brand-secondary)] whitespace-nowrap shrink-0"
            >
              Preencher
            </button>
          </div>
        )}

        <div className="mt-5 pt-4 border-t border-slate-100">
          <button
            type="button"
            onClick={handleGoogle}
            disabled={submitting}
            className="w-full min-h-[44px] rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 hover:border-slate-300 active:bg-slate-100 btn-tactile"
          >
            Conectar conta Google (sincronizar nuvem)
          </button>
        </div>
      </div>
    </div>
  );
};
