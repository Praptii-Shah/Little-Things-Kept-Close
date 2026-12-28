import { useEffect, useState, type FormEvent } from 'react';
import {
  createUserWithEmailAndPassword,
  getRedirectResult,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
} from 'firebase/auth';
import { Lock, Sparkles } from 'lucide-react';
import { BrandLogo } from '@/src/components/BrandLogo';
import { auth, googleProvider } from '@/src/lib/firebase';
import { getDailyQuote } from '@/src/data/quotes';

type AuthMode = 'login' | 'register' | 'reset';

const HERO_IMG = '/src/assets/images/hero_keepsake_table_1798367364888.jpg';

function friendlyAuthError(err: unknown, context: 'email' | 'google' = 'email'): string {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code)
      : '';

  if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') {
    return 'We could not find a matching email and password. Please try again.';
  }
  if (code === 'auth/email-already-in-use') {
    return 'An account already exists for this email. Try signing in instead.';
  }
  if (code === 'auth/weak-password') {
    return 'Please choose a password with at least 6 characters.';
  }
  if (code === 'auth/invalid-email') {
    return 'Please enter a valid email address.';
  }
  if (code === 'auth/operation-not-allowed') {
    if (context === 'google') {
      return 'Google sign-in is not enabled in Firebase yet. Enable it under Firebase Console → Authentication → Sign-in method → Google.';
    }
    return 'Email & password sign-in is not enabled in your Firebase project yet. Enable it under Firebase Console → Authentication → Sign-in method, or use Continue with Google below.';
  }
  if (code === 'auth/unauthorized-domain') {
    const host = typeof window !== 'undefined' ? window.location.hostname : 'this domain';
    return `This domain (${host}) is not authorized for Firebase sign-in yet. Add it under Firebase Console → Authentication → Settings → Authorized domains.`;
  }
  if (code === 'auth/popup-blocked') {
    return 'Your browser blocked the Google sign-in window. Please allow popups for this site or open the app in a new tab and try again.';
  }
  if (code === 'auth/operation-not-supported-in-this-environment') {
    return 'Google sign-in popup is not supported in this browser window. Please open the app directly in Chrome or Safari and try again.';
  }
  if (code === 'auth/popup-closed-by-user') {
    return 'Google sign-in was closed before completing.';
  }
  if (code === 'auth/cancelled-popup-request') {
    return 'Another sign-in window was already opened. Please try clicking Continue with Google again.';
  }
  if (code === 'auth/web-storage-unsupported') {
    return 'Browser storage is blocked. Enable cookies/storage for this site to sign in with Google.';
  }
  if (code === 'auth/network-request-failed') {
    return 'Network error. Please check your connection and try again.';
  }
  return code
    ? `Unable to complete sign-in right now (${code}). Please try again.`
    : 'Unable to complete sign-in right now. Please try again.';
}

function isRunningInIframe(): boolean {
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

interface AuthPageProps {
  onStartDemo?: () => void;
}

export function AuthPage({ onStartDemo }: AuthPageProps = {}) {
  const [mode, setMode] = useState<AuthMode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [googleBusy, setGoogleBusy] = useState(false);
  const [error, setError] = useState('');
  const [googleError, setGoogleError] = useState('');
  const [notice, setNotice] = useState('');

  const quote = getDailyQuote();

  useEffect(() => {
    let active = true;
    getRedirectResult(auth).catch((err) => {
      if (!active) return;
      setGoogleError(friendlyAuthError(err, 'google'));
    });
    return () => {
      active = false;
    };
  }, []);

  const handleEmailSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setGoogleError('');
    setNotice('');
    setBusy(true);

    try {
      if (mode === 'login') {
        await signInWithEmailAndPassword(auth, email.trim(), password);
      } else if (mode === 'register') {
        if (password !== confirmPassword) {
          setError('Passwords do not match.');
          setBusy(false);
          return;
        }
        const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
        try {
          await sendEmailVerification(cred.user);
        } catch {
          // Non-blocking verification send
        }
      } else {
        await sendPasswordResetEmail(auth, email.trim());
        setNotice('If an account exists for that email, a password reset link has been sent.');
      }
    } catch (err) {
      setError(friendlyAuthError(err, 'email'));
    } finally {
      setBusy(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setError('');
    setGoogleError('');
    setNotice('');
    setBusy(true);
    setGoogleBusy(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: unknown }).code)
          : '';
      if (
        (code === 'auth/popup-blocked' ||
          code === 'auth/operation-not-supported-in-this-environment') &&
        !isRunningInIframe()
      ) {
        try {
          await signInWithRedirect(auth, googleProvider);
          return;
        } catch (redirectErr) {
          setGoogleError(friendlyAuthError(redirectErr, 'google'));
        }
      } else {
        setGoogleError(friendlyAuthError(err, 'google'));
      }
    } finally {
      setBusy(false);
      setGoogleBusy(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row items-stretch">
      {/* Left editorial photography panel */}
      <div className="relative lg:w-[54%] min-h-[300px] lg:min-h-screen overflow-hidden bg-[#1d1814]">
        <img
          src={HERO_IMG}
          alt="Warm sunlit linen table with dried chamomile, pressed lavender, folded cotton notes, and two vintage glass jars"
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover opacity-55"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#18130f]/92 via-[#18130f]/68 to-[#18130f]/52"
        />
        <div className="absolute inset-0 flex flex-col justify-between p-7 sm:p-12 text-[#fdfbf7]">
          <div className="inline-flex items-center gap-2.5 font-serif italic text-2xl tracking-tight drop-shadow-[0_1px_8px_rgba(0,0,0,0.45)]">
            <BrandLogo className="w-9 h-9 drop-shadow-sm" />
            <span>little things, kept close</span>
          </div>
          <div className="max-w-lg space-y-4 drop-shadow-[0_1px_10px_rgba(0,0,0,0.45)]">
            <h1 className="font-serif text-4xl sm:text-5xl font-normal leading-[1.12]">
              Two quiet jars for the year you are living.
            </h1>
            <p className="text-sm sm:text-base text-[#fdfbf7]/92 leading-relaxed">
              Some moments deserve to be celebrated. Some deserve to be understood.
              Encrypted on your device before they ever leave your hands.
            </p>
            <blockquote className="pt-4 border-t border-[#fdfbf7]/30 text-xs sm:text-sm italic font-serif text-[#fdfbf7]/90">
              “{quote.text}”{quote.author ? ` — ${quote.author}` : ''}
            </blockquote>
          </div>
        </div>
      </div>

      {/* Right calm auth column */}
      <div className="flex-1 flex items-center justify-center px-6 py-12 sm:px-12 bg-[#f8f4ec] dark:bg-[#161311]">
        <div className="w-full max-w-md space-y-7">
          <div className="space-y-2">
            <h2 className="font-serif text-3xl sm:text-4xl font-medium text-[#26211c] dark:text-[#f1ebe1]">
              {mode === 'login'
                ? 'Welcome back'
                : mode === 'register'
                  ? 'Begin your keepsake'
                  : 'Reset your password'}
            </h2>
            <p className="text-sm text-[#655d54] dark:text-[#aba195]">
              {mode === 'login'
                ? 'Sign in to reach your encrypted Gratitude and Reflection jars.'
                : mode === 'register'
                  ? 'Create an account. Next, you will choose a separate private encryption passphrase.'
                  : 'Enter your email and we will send a link to reset your login password.'}
            </p>
          </div>

          {onStartDemo && (
            <div className="space-y-1.5 text-center pb-1">
              <button
                type="button"
                onClick={onStartDemo}
                className="w-full py-2.5 px-4 text-xs font-medium rounded-full border border-[#b0893b]/42 bg-[#faf2de]/70 dark:bg-[#b0893b]/14 text-[#6e5118] dark:text-[#e7c97e] hover:bg-[#faf2de] dark:hover:bg-[#b0893b]/22 active:scale-[0.99] transition-all cursor-pointer flex items-center justify-center gap-2"
              >
                <Sparkles className="w-3.5 h-3.5" />
                Explore live preview — no sign-up needed
              </button>
              <p className="text-[11px] text-[#7a6f64] dark:text-[#9c9286]">
                Peek inside with sample entries. Nothing leaves your browser.
              </p>
            </div>
          )}

          <form onSubmit={handleEmailSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="auth-email" className="block text-xs font-medium text-[#655d54] dark:text-[#aba195]">
                Email address
              </label>
              <input
                id="auth-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-xl px-4 py-3 text-sm bg-[#fdfbf7] dark:bg-[#211d19] text-[#26211c] dark:text-[#f1ebe1] border border-[#26211c]/12 dark:border-[#f1ebe1]/12 focus:outline-none focus:border-[#b0893b]"
              />
            </div>

            {mode !== 'reset' && (
              <div className="space-y-1.5">
                <label htmlFor="auth-password" className="block text-xs font-medium text-[#655d54] dark:text-[#aba195]">
                  Login password
                </label>
                <input
                  id="auth-password"
                  type="password"
                  required
                  minLength={6}
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-xl px-4 py-3 text-sm bg-[#fdfbf7] dark:bg-[#211d19] text-[#26211c] dark:text-[#f1ebe1] border border-[#26211c]/12 dark:border-[#f1ebe1]/12 focus:outline-none focus:border-[#b0893b]"
                />
              </div>
            )}

            {mode === 'register' && (
              <div className="space-y-1.5">
                <label htmlFor="auth-confirm" className="block text-xs font-medium text-[#655d54] dark:text-[#aba195]">
                  Confirm password
                </label>
                <input
                  id="auth-confirm"
                  type="password"
                  required
                  minLength={6}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-xl px-4 py-3 text-sm bg-[#fdfbf7] dark:bg-[#211d19] text-[#26211c] dark:text-[#f1ebe1] border border-[#26211c]/12 dark:border-[#f1ebe1]/12 focus:outline-none focus:border-[#b0893b]"
                />
              </div>
            )}

            {error && (
              <p className="text-sm leading-relaxed text-[#9c3d32] dark:text-[#f0a599]" role="alert">
                {error}
              </p>
            )}
            {notice && (
              <p className="text-sm leading-relaxed text-[#4f644a] dark:text-[#b4c8ae]" role="status">
                {notice}
              </p>
            )}

            <button
              type="submit"
              disabled={busy}
              className="w-full py-3 text-sm font-medium rounded-full bg-[#26211c] text-[#f8f4ec] dark:bg-[#e7c97e] dark:text-[#161311] hover:opacity-90 disabled:opacity-60 transition-opacity cursor-pointer"
            >
              {busy
                ? 'Please wait...'
                : mode === 'login'
                  ? 'Sign in'
                  : mode === 'register'
                    ? 'Create account'
                    : 'Send reset link'}
            </button>
          </form>

          <div className="relative flex items-center py-1">
            <div className="flex-grow border-t border-[#26211c]/10 dark:border-[#f1ebe1]/10" />
            <span className="px-3 text-xs text-[#655d54] dark:text-[#aba195]">or</span>
            <div className="flex-grow border-t border-[#26211c]/10 dark:border-[#f1ebe1]/10" />
          </div>

          <div className="space-y-2.5">
            <button
              type="button"
              disabled={busy}
              onClick={handleGoogleSignIn}
              className="w-full py-3 px-4 text-sm font-medium rounded-full border border-[#26211c]/18 dark:border-[#f1ebe1]/18 bg-[#fdfbf7] dark:bg-[#211d19] text-[#26211c] dark:text-[#f1ebe1] hover:bg-[#26211c]/4 dark:hover:bg-[#f1ebe1]/6 transition-colors disabled:opacity-60 cursor-pointer flex items-center justify-center gap-2.5"
            >
              <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                />
              </svg>
              {googleBusy ? 'Opening Google sign-in...' : 'Continue with Google'}
            </button>
            {googleError && (
              <p className="text-sm leading-relaxed text-[#9c3d32] dark:text-[#f0a599]" role="alert">
                {googleError}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#655d54] dark:text-[#aba195]">
            {mode === 'login' ? (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setError('');
                    setNotice('');
                    setMode('register');
                  }}
                  className="hover:text-[#26211c] dark:hover:text-[#f1ebe1] underline underline-offset-4 cursor-pointer"
                >
                  Create an account
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setError('');
                    setNotice('');
                    setMode('reset');
                  }}
                  className="hover:text-[#26211c] dark:hover:text-[#f1ebe1] underline underline-offset-4 cursor-pointer"
                >
                  Forgot password?
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setError('');
                  setNotice('');
                  setMode('login');
                }}
                className="hover:text-[#26211c] dark:hover:text-[#f1ebe1] underline underline-offset-4 cursor-pointer"
              >
                Back to sign in
              </button>
            )}
          </div>

          <div className="pt-5 border-t border-[#26211c]/8 dark:border-[#f1ebe1]/10 flex items-start gap-2.5 text-xs leading-relaxed text-[#655d54] dark:text-[#aba195]">
            <Lock className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#6c7f67]" />
            <p>
              Your memories are sealed on your device with AES-256-GCM before syncing.
              Your encryption passphrase is never sent to any server.
            </p>
          </div>

          <p className="text-center text-[11px] text-[#7a6f64] dark:text-[#9c9286]">
            © {new Date().getFullYear()} Little Things, Kept Close. All rights reserved.
          </p>
        </div>
      </div>
    </div>
  );
}
