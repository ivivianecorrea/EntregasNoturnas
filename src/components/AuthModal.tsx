import React, { useEffect, useState } from 'react';
import { firebaseEnabled } from '../firebase';
import {
  mapFirebaseAuthError,
  registerWithEmailAccount,
  signInWithEmailAccount,
  signInWithGoogleAccount,
  type AuthAccountSummary,
} from '../game/cloudSave';

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
  onAuthenticated: (account: AuthAccountSummary) => void;
  onPlayAsGuest: () => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  open,
  onClose,
  onAuthenticated,
  onPlayAsGuest,
}) => {
  const [tab, setTab] = useState<'login' | 'register'>('login');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!open) {
      setErrorMsg(null);
      setBusy(false);
      return;
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseEnabled) {
      setErrorMsg(
        'Firebase não configurado. Use "Jogar como Convidado" ou preencha firebase-applet-config.json.'
      );
      return;
    }
    if (!email.trim() || !password) {
      setErrorMsg('Preencha o e-mail e a palavra-passe.');
      return;
    }

    setBusy(true);
    setErrorMsg(null);
    try {
      const account =
        tab === 'login'
          ? await signInWithEmailAccount(email, password)
          : await registerWithEmailAccount(email, password, displayName);
      onAuthenticated(account);
      onClose();
    } catch (err) {
      setErrorMsg(mapFirebaseAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleGoogleSignIn = async () => {
    if (!firebaseEnabled) {
      setErrorMsg(
        'Firebase não configurado. Use "Jogar como Convidado" ou preencha firebase-applet-config.json.'
      );
      return;
    }
    setBusy(true);
    setErrorMsg(null);
    try {
      const account = await signInWithGoogleAccount();
      onAuthenticated(account);
      onClose();
    } catch (err) {
      setErrorMsg(mapFirebaseAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/80 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="auth-modal-title"
        className="ps1-wood-panel font-pixel max-h-[94vh] w-full max-w-md overflow-y-auto p-6"
      >
        <div className="ps1-wood-divider flex items-start justify-between gap-3 border-b-2 pb-3">
          <div>
            <h2
              id="auth-modal-title"
              className="text-xl font-bold uppercase tracking-wider text-white [text-shadow:2px_2px_0px_#000000] sm:text-2xl"
            >
              Conta do Mensageiro
            </h2>
            <p className="mt-1 text-xs text-white/90 sm:text-sm">
              Guarde e sincronize o seu progresso na nuvem.
            </p>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={onClose}
            className="ps1-wood-btn shrink-0 cursor-pointer px-3 py-1.5 text-sm font-bold text-white"
          >
            Fechar
          </button>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2.5" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'login'}
            disabled={busy}
            onClick={() => {
              setTab('login');
              setErrorMsg(null);
            }}
            className={`${
              tab === 'login' ? 'ps1-wood-btn-selected' : 'ps1-wood-btn'
            } cursor-pointer px-3 py-2 text-sm font-bold text-white`}
          >
            {tab === 'login' ? '> ' : ''}Entrar
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'register'}
            disabled={busy}
            onClick={() => {
              setTab('register');
              setErrorMsg(null);
            }}
            className={`${
              tab === 'register' ? 'ps1-wood-btn-selected' : 'ps1-wood-btn'
            } cursor-pointer px-3 py-2 text-sm font-bold text-white`}
          >
            {tab === 'register' ? '> ' : ''}Registar
          </button>
        </div>

        {!firebaseEnabled && (
          <div className="ps1-wood-box mt-3 px-3 py-2 text-xs leading-snug text-[#ffe885]">
            Modo local ativo: preencha as chaves em <code>firebase-applet-config.json</code> ou{' '}
            <code>.env</code> para ativar contas na nuvem.
          </div>
        )}

        {errorMsg && (
          <div
            role="alert"
            className="ps1-wood-box mt-3 border-[#f87171] px-3 py-2 text-xs font-bold leading-snug text-[#fecaca] sm:text-sm"
          >
            &gt; {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 flex flex-col gap-3">
          {tab === 'register' && (
            <label className="flex flex-col gap-1 text-xs font-bold text-white sm:text-sm">
              <span>Nome do Mensageiro</span>
              <input
                type="text"
                maxLength={64}
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Ex.: Lívia"
                disabled={busy}
                className="border-2 border-[#7a5118] bg-[#1a1009] px-3 py-2 text-sm text-white placeholder:text-white/40 focus:border-[#ffd966] focus:outline-none"
              />
            </label>
          )}

          <label className="flex flex-col gap-1 text-xs font-bold text-white sm:text-sm">
            <span>E-mail</span>
            <input
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="mensageiro@exemplo.com"
              disabled={busy}
              className="border-2 border-[#7a5118] bg-[#1a1009] px-3 py-2 text-sm text-white placeholder:text-white/40 focus:border-[#ffd966] focus:outline-none"
            />
          </label>

          <label className="flex flex-col gap-1 text-xs font-bold text-white sm:text-sm">
            <span>Palavra-passe</span>
            <input
              type="password"
              required
              minLength={6}
              autoComplete={tab === 'login' ? 'current-password' : 'new-password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Mínimo 6 caracteres"
              disabled={busy}
              className="border-2 border-[#7a5118] bg-[#1a1009] px-3 py-2 text-sm text-white placeholder:text-white/40 focus:border-[#ffd966] focus:outline-none"
            />
          </label>

          <button
            type="submit"
            disabled={busy || !firebaseEnabled}
            className="ps1-wood-btn-selected mt-1 cursor-pointer px-4 py-2.5 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-50 sm:text-base"
          >
            {busy
              ? 'A processar...'
              : tab === 'login'
              ? '> Entrar com E-mail'
              : '> Criar Conta'}
          </button>
        </form>

        <div className="ps1-wood-divider mt-4 flex flex-col gap-2.5 border-t-2 pt-4">
          <button
            type="button"
            disabled={busy || !firebaseEnabled}
            onClick={handleGoogleSignIn}
            className="ps1-wood-btn cursor-pointer px-4 py-2.5 text-sm font-bold text-[#ffd966] disabled:cursor-not-allowed disabled:opacity-50 sm:text-base"
          >
            Entrar com Google
          </button>

          <button
            type="button"
            disabled={busy}
            onClick={() => {
              onPlayAsGuest();
              onClose();
            }}
            className="ps1-wood-btn cursor-pointer px-4 py-2 text-xs font-bold text-white/90 sm:text-sm"
          >
            Continuar como Convidado (Local)
          </button>
        </div>
      </div>
    </div>
  );
};
