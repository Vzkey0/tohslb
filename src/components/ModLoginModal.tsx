import { useEffect, useState } from 'react';
import { ArrowLeft, CheckCircle2, KeyRound, Mail, ShieldCheck } from 'lucide-react';
import { useLeaderboard } from '../lib/store';
import { ModalDialog } from './ModalDialog';

interface ModLoginModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export function ModLoginModal({ open, onClose, onSuccess }: ModLoginModalProps) {
  const {
    isSupabaseMode,
    requestModEmailLogin,
    verifyModOtp,
    signInWithPassword,
  } = useLeaderboard();

  const [email, setEmail] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [password, setPassword] = useState('');
  const [step, setStep] = useState<'email' | 'otp' | 'password'>('email');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) {
      setStep('email');
      setError('');
      setOtpCode('');
      setPassword('');
      setBusy(false);
    }
  }, [open]);

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    const res = await requestModEmailLogin(email);
    setBusy(false);

    if (res.error) {
      setError(res.error);
      return;
    }

    if (res.mode === 'demo') {
      onSuccess();
      onClose();
      return;
    }

    setStep('otp');
  };

  const handleOtpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    const res = await verifyModOtp(email, otpCode);
    setBusy(false);

    if (res.error) {
      setError(res.error);
      return;
    }

    onSuccess();
    onClose();
  };

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    const res = await signInWithPassword(email, password);
    setBusy(false);

    if (res.error) {
      setError(res.error);
      return;
    }

    onSuccess();
    onClose();
  };

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      title="Moderator Sign In"
      subtitle="Access is restricted to verified ToHSLB staff emails."
      lightDismiss
      maxWidthClass="max-w-md"
    >
      <div className="space-y-4">
        {step === 'email' && (
          <form onSubmit={handleEmailSubmit} className="space-y-4">
            <div className="flex items-start gap-2.5 rounded-xl border border-amber-400/25 bg-amber-400/[0.07] p-3 text-xs leading-relaxed text-amber-100/90">
              <ShieldCheck
                className="mt-0.5 h-4 w-4 shrink-0 text-amber-300"
                aria-hidden="true"
              />
              <span>
                {isSupabaseMode
                  ? 'Enter your authorized moderator email. We will verify your access and send a one-click sign-in link to your inbox.'
                  : 'Enter your authorized moderator email to verify access in local preview mode.'}
              </span>
            </div>

            <label className="block">
              <span className="mb-1.5 block text-xs font-medium text-slate-300">
                Moderator Email
              </span>
              <div className="relative">
                <Mail
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500"
                  aria-hidden="true"
                />
                <input
                  type="email"
                  autoComplete="email"
                  autoFocus
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="your-email@gmail.com"
                  className="h-10 w-full rounded-xl border border-white/15 bg-slate-950/80 pl-9 pr-3 text-sm text-white placeholder:text-slate-500 focus:border-amber-400/75 focus:outline-none"
                />
              </div>
            </label>

            {error && (
              <p
                role="alert"
                className="rounded-xl border border-rose-400/35 bg-rose-500/15 px-3 py-2 text-xs text-rose-200"
              >
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={busy}
              className="btn-cta w-full rounded-xl px-4 py-2.5 text-xs font-bold disabled:opacity-50"
            >
              {busy
                ? 'Verifying...'
                : isSupabaseMode
                  ? 'Verify Email & Send Sign-In Link'
                  : 'Verify Email & Sign In'}
            </button>

            {isSupabaseMode && (
              <div className="text-center">
                <button
                  type="button"
                  onClick={() => {
                    setError('');
                    setStep('password');
                  }}
                  className="text-[11px] font-medium text-slate-400 transition-colors hover:text-slate-200"
                >
                  Have a password? Sign in with password instead
                </button>
              </div>
            )}
          </form>
        )}

        {step === 'otp' && (
          <form onSubmit={handleOtpSubmit} className="space-y-4">
            <div className="flex items-start gap-2.5 rounded-xl border border-emerald-400/30 bg-emerald-500/10 p-3.5 text-xs leading-relaxed text-emerald-100">
              <CheckCircle2
                className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300"
                aria-hidden="true"
              />
              <div>
                <p className="font-semibold text-emerald-200">
                  Authorized email verified!
                </p>
                <p className="mt-1 text-emerald-100/85">
                  We sent a sign-in link and code to{' '}
                  <strong className="text-white">{email.trim()}</strong>. Click the link
                  in your inbox, or enter the code below:
                </p>
              </div>
            </div>

            <label className="block">
              <span className="mb-1.5 block text-xs font-medium text-slate-300">
                Verification Code (optional if you click the email link)
              </span>
              <input
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                autoFocus
                value={otpCode}
                onChange={(e) => setOtpCode(e.target.value)}
                placeholder="123456"
                className="h-10 w-full rounded-xl border border-white/15 bg-slate-950/80 px-3 text-center font-mono text-base tracking-[0.3em] text-white placeholder:tracking-normal placeholder:text-slate-500 focus:border-amber-400/75 focus:outline-none"
              />
            </label>

            {error && (
              <p
                role="alert"
                className="rounded-xl border border-rose-400/35 bg-rose-500/15 px-3 py-2 text-xs text-rose-200"
              >
                {error}
              </p>
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setError('');
                  setStep('email');
                }}
                className="btn-surface inline-flex items-center gap-1 rounded-xl px-3 py-2.5 text-xs font-semibold"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                Back
              </button>
              <button
                type="submit"
                disabled={busy || !otpCode.trim()}
                className="btn-cta flex-1 rounded-xl px-4 py-2.5 text-xs font-bold disabled:opacity-50"
              >
                {busy ? 'Verifying Code...' : 'Verify Code'}
              </button>
            </div>
          </form>
        )}

        {step === 'password' && (
          <form onSubmit={handlePasswordSubmit} className="space-y-3.5">
            <label className="block">
              <span className="mb-1 block text-xs font-medium text-slate-300">
                Moderator Email
              </span>
              <input
                type="email"
                autoComplete="email"
                autoFocus
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="your-email@gmail.com"
                className="h-10 w-full rounded-xl border border-white/15 bg-slate-950/80 px-3 text-sm text-white placeholder:text-slate-500 focus:border-amber-400/75 focus:outline-none"
              />
            </label>

            <label className="block">
              <span className="mb-1 block text-xs font-medium text-slate-300">
                Password
              </span>
              <div className="relative">
                <KeyRound
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500"
                  aria-hidden="true"
                />
                <input
                  type="password"
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="h-10 w-full rounded-xl border border-white/15 bg-slate-950/80 pl-9 pr-3 text-sm text-white focus:border-amber-400/75 focus:outline-none"
                />
              </div>
            </label>

            {error && (
              <p
                role="alert"
                className="rounded-xl border border-rose-400/35 bg-rose-500/15 px-3 py-2 text-xs text-rose-200"
              >
                {error}
              </p>
            )}

            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  setError('');
                  setStep('email');
                }}
                className="btn-surface inline-flex items-center gap-1 rounded-xl px-3 py-2.5 text-xs font-semibold"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                Back
              </button>
              <button
                type="submit"
                disabled={busy}
                className="btn-cta flex-1 rounded-xl px-4 py-2.5 text-xs font-bold disabled:opacity-50"
              >
                {busy ? 'Signing in...' : 'Sign In'}
              </button>
            </div>
          </form>
        )}
      </div>
    </ModalDialog>
  );
}
