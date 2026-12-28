import { useState, type FormEvent } from 'react';
import {
  deleteUser,
  sendEmailVerification,
  updatePassword,
  type User,
} from 'firebase/auth';
import { Check, Copy, Download, Flame, KeyRound, Leaf, Lock, LogOut, MoonStar, Sun, Trash2, Volume2, VolumeX } from 'lucide-react';
import { ATMOSPHERES, getAtmosphereDef, type AtmosphereId } from '@/src/lib/atmosphere';
import { regenerateRecoveryKeyWrap, rewrapPassphrase } from '@/src/lib/crypto';
import { isSoundEnabled, playGlassChime, setSoundEnabled } from '@/src/lib/sound';
import { PasswordInput } from '@/src/components/PasswordInput';
import {
  COVER_PALETTES,
  SCRAPBOOK_COVER_QUOTES,
  loadCoverConfig,
} from '@/src/components/ScrapbookCoverCard';
import { exportRichScrapbookPdf } from '@/src/lib/scrapbookPdf';
import {
  exportKeepsakePdf,
  exportMemoriesAsJson,
  exportMemoriesAsMarkdown,
} from '@/src/lib/export';
import {
  deleteAllUserData,
  updateUserProfile,
  updateVaultPassphraseWrap,
  updateVaultRecoveryWrap,
} from '@/src/lib/storage';
import {
  VAULT_LIMITS,
  type DecryptedMemory,
  type DecryptedScrapbookPage,
  type ThemeMode,
  type VaultConfigDoc,
} from '@/src/types';

interface SettingsPageProps {
  user: User;
  masterKey: CryptoKey;
  vaultConfig: VaultConfigDoc;
  memories: DecryptedMemory[];
  scrapbookPages?: DecryptedScrapbookPage[];
  theme: ThemeMode;
  atmosphere: AtmosphereId;
  onAtmosphereChange: (next: AtmosphereId, originEl: HTMLElement | null) => void;
  onVaultConfigUpdate: (config: VaultConfigDoc) => void;
  onDeleteMemory: (memory: DecryptedMemory) => Promise<void>;
  onLockVault: () => void;
  onSignOut: () => Promise<void>;
}

export function SettingsPage({
  user,
  masterKey,
  vaultConfig,
  memories,
  scrapbookPages = [],
  atmosphere,
  onAtmosphereChange,
  onVaultConfigUpdate,
  onDeleteMemory,
  onLockVault,
  onSignOut,
}: SettingsPageProps) {
  const isPasswordUser = user.providerData.some((p) => p.providerId === 'password');

  const [newPassword, setNewPassword] = useState('');
  const [passMsg, setPassMsg] = useState('');
  const [passErr, setPassErr] = useState('');

  const [newPassphrase, setNewPassphrase] = useState('');
  const [confirmPassphrase, setConfirmPassphrase] = useState('');
  const [vaultMsg, setVaultMsg] = useState('');
  const [vaultErr, setVaultErr] = useState('');

  const [newRecoveryKey, setNewRecoveryKey] = useState('');
  const [copiedRecovery, setCopiedRecovery] = useState(false);

  const [verifyMsg, setVerifyMsg] = useState('');
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [deleteErr, setDeleteErr] = useState('');
  const [deleting, setDeleting] = useState(false);

  const [soundOn, setSoundOn] = useState<boolean>(() => isSoundEnabled());
  const [confirmFreshId, setConfirmFreshId] = useState<string | null>(null);
  const [deletingFreshId, setDeletingFreshId] = useState<string | null>(null);
  const [exportingScrapbook, setExportingScrapbook] = useState(false);

  const recentMemories = memories
    .filter((m) => Date.now() - m.createdAtMs <= 24 * 60 * 60 * 1000)
    .sort((a, b) => b.createdAtMs - a.createdAtMs);

  const handleToggleSound = () => {
    const next = !soundOn;
    setSoundOn(next);
    setSoundEnabled(next);
    if (next) {
      playGlassChime('gratitude');
    }
  };

  const handleDeleteFreshMemory = async (memory: DecryptedMemory) => {
    setDeletingFreshId(memory.id);
    try {
      await onDeleteMemory(memory);
      setConfirmFreshId(null);
    } finally {
      setDeletingFreshId(null);
    }
  };

  const handlePasswordChange = async (e: FormEvent) => {
    e.preventDefault();
    setPassMsg('');
    setPassErr('');
    if (newPassword.length < 6) {
      setPassErr('Password must be at least 6 characters.');
      return;
    }
    try {
      await updatePassword(user, newPassword);
      setNewPassword('');
      setPassMsg('Your login password has been updated.');
    } catch (err) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: unknown }).code)
          : '';
      if (code === 'auth/requires-recent-login') {
        setPassErr('For security, please sign out and sign back in before changing your password.');
      } else {
        setPassErr('Unable to update password right now.');
      }
    }
  };

  const handlePassphraseChange = async (e: FormEvent) => {
    e.preventDefault();
    setVaultMsg('');
    setVaultErr('');
    if (newPassphrase.length < VAULT_LIMITS.PASSPHRASE_MIN) {
      setVaultErr(`Passphrase must be at least ${VAULT_LIMITS.PASSPHRASE_MIN} characters.`);
      return;
    }
    if (newPassphrase !== confirmPassphrase) {
      setVaultErr('Passphrases do not match.');
      return;
    }
    try {
      const wrap = await rewrapPassphrase(masterKey, newPassphrase, vaultConfig.iterations);
      await updateVaultPassphraseWrap(user.uid, wrap);
      onVaultConfigUpdate({ ...vaultConfig, ...wrap });
      setNewPassphrase('');
      setConfirmPassphrase('');
      setVaultMsg('Your encryption passphrase has been updated. All memories remain intact.');
    } catch {
      setVaultErr('Unable to update encryption passphrase. Please try again.');
    }
  };

  const handleRegenerateRecovery = async () => {
    setVaultMsg('');
    setVaultErr('');
    try {
      const result = await regenerateRecoveryKeyWrap(masterKey, vaultConfig.iterations);
      await updateVaultRecoveryWrap(user.uid, {
        recoverySalt: result.recoverySalt,
        recoveryIv: result.recoveryIv,
        recoveryWrappedKey: result.recoveryWrappedKey,
      });
      onVaultConfigUpdate({
        ...vaultConfig,
        recoverySalt: result.recoverySalt,
        recoveryIv: result.recoveryIv,
        recoveryWrappedKey: result.recoveryWrappedKey,
      });
      setNewRecoveryKey(result.recoveryKey);
    } catch {
      setVaultErr('Unable to regenerate recovery key right now.');
    }
  };

  const handleSelectAtmosphere = async (nextId: AtmosphereId, originEl: HTMLElement | null) => {
    onAtmosphereChange(nextId, originEl);
    try {
      await updateUserProfile(user.uid, { theme: getAtmosphereDef(nextId).mode });
    } catch {
      // Atmosphere still applied locally
    }
  };

  const handleResendVerification = async () => {
    try {
      await sendEmailVerification(user);
      setVerifyMsg('Verification email sent. Check your inbox.');
    } catch {
      setVerifyMsg('Unable to send verification email right now.');
    }
  };

  const handleDeleteAccount = async () => {
    if (deleteConfirmText.trim() !== 'DELETE') return;
    setDeleting(true);
    setDeleteErr('');
    try {
      await deleteAllUserData(user.uid);
      await deleteUser(user);
    } catch (err) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: unknown }).code)
          : '';
      if (code === 'auth/requires-recent-login') {
        setDeleteErr('Your encrypted memories were cleared, but please sign in again to finish deleting your auth account.');
      } else {
        setDeleteErr('Unable to complete account deletion right now. Please sign in again and retry.');
      }
      setDeleting(false);
    }
  };

  return (
    <main className="max-w-4xl mx-auto px-5 sm:px-8 py-10 sm:py-14 space-y-10">
      <section className="space-y-2">
        <h1 className="font-serif text-4xl sm:text-5xl font-normal text-[#26211c] dark:text-[#f1ebe1]">
          Settings
        </h1>
        <p className="text-sm text-[#655d54] dark:text-[#aba195]">
          Manage your account, encryption keys, exports, and reading preferences.
        </p>
      </section>

      {/* Account Details */}
      <section className="rounded-2xl p-6 sm:p-8 bg-[#fdfbf7] dark:bg-[#211d19] border border-[#26211c]/10 dark:border-[#f1ebe1]/10 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="font-serif text-2xl text-[#26211c] dark:text-[#f1ebe1]">Account</h2>
            <p className="text-sm text-[#655d54] dark:text-[#aba195] mt-1">
              {user.email || 'Signed in'} ·{' '}
              {user.emailVerified ? 'Email verified' : 'Email not yet verified'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onLockVault}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-full border border-[#26211c]/15 dark:border-[#f1ebe1]/15 text-[#26211c] dark:text-[#f1ebe1] hover:bg-[#26211c]/5 cursor-pointer"
            >
              <Lock className="w-3.5 h-3.5" />
              Lock vault
            </button>
            <button
              type="button"
              onClick={() => void onSignOut()}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-full border border-[#26211c]/15 dark:border-[#f1ebe1]/15 text-[#26211c] dark:text-[#f1ebe1] hover:bg-[#26211c]/5 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign out
            </button>
          </div>
        </div>

        {!user.emailVerified && isPasswordUser && (
          <div className="pt-3 border-t border-[#26211c]/8 dark:border-[#f1ebe1]/8 flex flex-wrap items-center justify-between gap-3 text-xs text-[#655d54] dark:text-[#aba195]">
            <span>{verifyMsg || 'Verify your email address to help keep your login account secure.'}</span>
            <button
              type="button"
              onClick={() => void handleResendVerification()}
              className="underline underline-offset-4 hover:text-[#26211c] dark:hover:text-[#f1ebe1] cursor-pointer"
            >
              Send verification email
            </button>
          </div>
        )}

        {isPasswordUser && (
          <form
            onSubmit={handlePasswordChange}
            className="pt-5 border-t border-[#26211c]/8 dark:border-[#f1ebe1]/8 space-y-3"
          >
            <label htmlFor="new-login-pw" className="block text-xs font-medium text-[#655d54] dark:text-[#aba195]">
              Change login password
            </label>
            <div className="flex flex-col sm:flex-row gap-3">
              <PasswordInput
                id="new-login-pw"
                wrapperClassName="flex-1"
                minLength={6}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="New password (6+ characters)"
                className="rounded-xl pl-4 py-2.5 text-sm bg-[#f8f4ec] dark:bg-[#161311] text-[#26211c] dark:text-[#f1ebe1] border border-[#26211c]/12 dark:border-[#f1ebe1]/12 focus:outline-none focus:border-[#b0893b]"
              />
              <button
                type="submit"
                className="px-5 py-2.5 text-xs font-medium rounded-full bg-[#26211c] text-[#f8f4ec] dark:bg-[#e7c97e] dark:text-[#161311] hover:opacity-90 cursor-pointer whitespace-nowrap"
              >
                Update password
              </button>
            </div>
            {passMsg && <p className="text-xs text-[#4f644a] dark:text-[#b4c8ae]">{passMsg}</p>}
            {passErr && <p className="text-xs text-[#9c3d32] dark:text-[#f0a599]">{passErr}</p>}
          </form>
        )}
      </section>

      {/* Encryption & Recovery Key */}
      <section className="rounded-2xl p-6 sm:p-8 bg-[#fdfbf7] dark:bg-[#211d19] border border-[#26211c]/10 dark:border-[#f1ebe1]/10 space-y-6">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 text-xs text-[#6c7f67] font-medium">
            <KeyRound className="w-3.5 h-3.5" />
            End-to-end client-side encryption
          </div>
          <h2 className="font-serif text-2xl text-[#26211c] dark:text-[#f1ebe1]">
            Encryption passphrase & recovery key
          </h2>
          <p className="text-xs leading-relaxed text-[#655d54] dark:text-[#aba195]">
            Changing your passphrase re-wraps your vault key locally—every saved memory remains intact.
          </p>
        </div>

        <form onSubmit={handlePassphraseChange} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <PasswordInput
              minLength={VAULT_LIMITS.PASSPHRASE_MIN}
              value={newPassphrase}
              onChange={(e) => setNewPassphrase(e.target.value)}
              placeholder="New encryption passphrase"
              className="rounded-xl pl-4 py-2.5 text-sm bg-[#f8f4ec] dark:bg-[#161311] text-[#26211c] dark:text-[#f1ebe1] border border-[#26211c]/12 dark:border-[#f1ebe1]/12 focus:outline-none focus:border-[#b0893b]"
            />
            <PasswordInput
              minLength={VAULT_LIMITS.PASSPHRASE_MIN}
              value={confirmPassphrase}
              onChange={(e) => setConfirmPassphrase(e.target.value)}
              placeholder="Confirm new passphrase"
              className="rounded-xl pl-4 py-2.5 text-sm bg-[#f8f4ec] dark:bg-[#161311] text-[#26211c] dark:text-[#f1ebe1] border border-[#26211c]/12 dark:border-[#f1ebe1]/12 focus:outline-none focus:border-[#b0893b]"
            />
          </div>
          <button
            type="submit"
            className="px-5 py-2.5 text-xs font-medium rounded-full border border-[#26211c]/18 dark:border-[#f1ebe1]/18 text-[#26211c] dark:text-[#f1ebe1] hover:bg-[#26211c]/5 cursor-pointer"
          >
            Update encryption passphrase
          </button>
          {vaultMsg && <p className="text-xs text-[#4f644a] dark:text-[#b4c8ae]">{vaultMsg}</p>}
          {vaultErr && <p className="text-xs text-[#9c3d32] dark:text-[#f0a599]">{vaultErr}</p>}
        </form>

        <div className="pt-5 border-t border-[#26211c]/8 dark:border-[#f1ebe1]/8 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-medium text-[#26211c] dark:text-[#f1ebe1]">
                Recovery key backup
              </h3>
              <p className="text-xs text-[#655d54] dark:text-[#aba195]">
                Generating a new recovery key immediately invalidates any previous recovery key.
              </p>
            </div>
            <button
              type="button"
              onClick={() => void handleRegenerateRecovery()}
              className="px-4 py-2 text-xs font-medium rounded-full border border-[#b0893b]/40 text-[#26211c] dark:text-[#f1ebe1] hover:bg-[#faf2de] dark:hover:bg-[#b0893b]/15 cursor-pointer whitespace-nowrap"
            >
              Generate new recovery key
            </button>
          </div>

          {newRecoveryKey && (
            <div className="rounded-xl p-4 bg-[#f8f4ec] dark:bg-[#161311] border border-[#b0893b]/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <code className="font-mono text-xs break-all text-[#26211c] dark:text-[#e7c97e] select-all">
                {newRecoveryKey}
              </code>
              <button
                type="button"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(newRecoveryKey);
                    setCopiedRecovery(true);
                    window.setTimeout(() => setCopiedRecovery(false), 2000);
                  } catch {
                    // ignore clipboard restrictions
                  }
                }}
                className="inline-flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-full border border-[#26211c]/15 cursor-pointer shrink-0"
              >
                {copiedRecovery ? <Check className="w-3.5 h-3.5 text-[#6c7f67]" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedRecovery ? 'Copied' : 'Copy'}
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Export Data */}
      <section className="rounded-2xl p-6 sm:p-8 bg-[#fdfbf7] dark:bg-[#211d19] border border-[#26211c]/10 dark:border-[#f1ebe1]/10 space-y-4">
        <div className="space-y-1">
          <h2 className="font-serif text-2xl text-[#26211c] dark:text-[#f1ebe1]">Export your memories</h2>
          <p className="text-xs leading-relaxed text-[#655d54] dark:text-[#aba195]">
            Generated locally in your browser from your decrypted memories ({memories.length} total).
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() =>
              exportKeepsakePdf({
                title: 'Little Things, Kept Close',
                subtitle: 'Complete personal archive',
                memories,
                filename: `little-things-kept-close-archive-${new Date().toISOString().slice(0, 10)}.pdf`,
              })
            }
            className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium rounded-full bg-[#26211c] text-[#f8f4ec] dark:bg-[#e7c97e] dark:text-[#161311] hover:opacity-90 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Export Jars PDF
          </button>
          <button
            type="button"
            disabled={exportingScrapbook}
            onClick={async () => {
              setExportingScrapbook(true);
              try {
                const cfg = loadCoverConfig();
                const pal =
                  COVER_PALETTES.find((p) => p.id === cfg.paletteId) ?? COVER_PALETTES[0];
                await exportRichScrapbookPdf({
                  pages: scrapbookPages,
                  coverQuote:
                    SCRAPBOOK_COVER_QUOTES[cfg.quoteIndex % SCRAPBOOK_COVER_QUOTES.length],
                  coverStyle: {
                    title: cfg.title,
                    bg: pal.bg,
                    spine: pal.spine,
                    text: pal.text,
                    muted: pal.muted,
                    accent: pal.accent,
                    showFrame: cfg.showFrame,
                  },
                });
              } finally {
                setExportingScrapbook(false);
              }
            }}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium rounded-full border border-[#b0893b]/45 bg-[#faf2de]/75 dark:bg-[#b0893b]/15 text-[#6f521a] dark:text-[#e7c97e] hover:opacity-90 disabled:opacity-50 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            {exportingScrapbook
              ? 'Creating Scrapbook PDF…'
              : `Export Scrapbook PDF (${scrapbookPages.length})`}
          </button>
          <button
            type="button"
            onClick={() => exportMemoriesAsMarkdown(memories)}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium rounded-full border border-[#26211c]/18 dark:border-[#f1ebe1]/18 text-[#26211c] dark:text-[#f1ebe1] hover:bg-[#26211c]/5 cursor-pointer"
          >
            Export Markdown
          </button>
          <button
            type="button"
            onClick={() => exportMemoriesAsJson(memories)}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium rounded-full border border-[#26211c]/18 dark:border-[#f1ebe1]/18 text-[#26211c] dark:text-[#f1ebe1] hover:bg-[#26211c]/5 cursor-pointer"
          >
            Export JSON
          </button>
        </div>
      </section>

      {/* Appearance Preferences */}
      <section className="rounded-2xl p-6 sm:p-8 bg-[#fdfbf7] dark:bg-[#211d19] border border-[#26211c]/10 dark:border-[#f1ebe1]/10 space-y-6">
        <div className="space-y-4">
          <div>
            <h2 className="font-serif text-2xl text-[#26211c] dark:text-[#f1ebe1]">Atmosphere</h2>
            <p className="text-xs text-[#655d54] dark:text-[#aba195]">
              You can also cycle atmospheres anytime with the round button at the top.
            </p>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {ATMOSPHERES.map((item) => {
              const active = atmosphere === item.id;
              const Icon =
                item.id === 'candlelight'
                  ? Flame
                  : item.id === 'sage'
                    ? Leaf
                    : item.id === 'twilight'
                      ? MoonStar
                      : Sun;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={(e) => void handleSelectAtmosphere(item.id, e.currentTarget)}
                  className={`rounded-2xl p-3 text-left border transition-all cursor-pointer space-y-2 ${
                    active
                      ? 'border-[#b0893b] dark:border-[#e7c97e] ring-2 ring-[#b0893b]/20 dark:ring-[#e7c97e]/20'
                      : 'border-[#26211c]/12 dark:border-[#f1ebe1]/12 hover:border-[#26211c]/30 dark:hover:border-[#f1ebe1]/30'
                  }`}
                  style={{ background: item.swatchBg }}
                >
                  <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-white/70 dark:bg-black/30">
                    <Icon className="w-3.5 h-3.5" style={{ color: item.iconColor }} />
                  </span>
                  <div>
                    <p
                      className={`text-xs font-medium leading-tight ${
                        item.mode === 'dark' ? 'text-[#f1ebe1]' : 'text-[#26211c]'
                      }`}
                    >
                      {item.label}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="pt-5 border-t border-[#26211c]/8 dark:border-[#f1ebe1]/8 flex items-start justify-between gap-4">
          <div className="space-y-1 max-w-lg">
            <h3 className="text-sm font-medium text-[#26211c] dark:text-[#f1ebe1] inline-flex items-center gap-2">
              {soundOn ? (
                <Volume2 className="w-4 h-4 text-[#b0893b] dark:text-[#e7c97e]" />
              ) : (
                <VolumeX className="w-4 h-4 text-[#655d54] dark:text-[#aba195]" />
              )}
              Gentle chimes & paper sounds
            </h3>
            <p className="text-xs leading-relaxed text-[#655d54] dark:text-[#aba195]">
              Soft glass chime when a note settles inside a jar, and a quiet paper whisper when you
              unfold a chit.
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={soundOn}
            onClick={handleToggleSound}
            className={`px-4 py-1.5 text-xs font-medium rounded-full border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              soundOn
                ? 'border-[#b0893b]/50 bg-[#faf2de] dark:bg-[#b0893b]/15 text-[#7d5e21] dark:text-[#e7c97e]'
                : 'border-[#26211c]/15 dark:border-[#f1ebe1]/15 text-[#655d54] dark:text-[#aba195]'
            }`}
          >
            {soundOn ? 'On' : 'Muted'}
          </button>
        </div>
      </section>

      {/* Fresh notes cleanup (last 24 hours only) */}
      <section className="rounded-2xl p-6 sm:p-8 bg-[#fdfbf7] dark:bg-[#211d19] border border-[#26211c]/10 dark:border-[#f1ebe1]/10 space-y-5">
        <div className="space-y-1">
          <h2 className="font-serif text-2xl text-[#26211c] dark:text-[#f1ebe1]">
            Fresh notes (last 24 hours)
          </h2>
          <p className="text-xs leading-relaxed text-[#655d54] dark:text-[#aba195]">
            Tidy up test or accidental notes written within the past day. Older memories stay safely
            sealed until December 2027.
          </p>
        </div>

        {recentMemories.length === 0 ? (
          <p className="text-xs text-[#655d54] dark:text-[#aba195] italic">
            No notes added in the last 24 hours.
          </p>
        ) : (
          <ul className="divide-y divide-[#26211c]/8 dark:divide-[#f1ebe1]/8 border-t border-b border-[#26211c]/8 dark:border-[#f1ebe1]/8">
            {recentMemories.map((m) => {
              const snippet = m.title || m.content;
              const display = snippet.length > 90 ? `${snippet.slice(0, 90)}…` : snippet;
              const minutesAgo = Math.max(1, Math.round((Date.now() - m.createdAtMs) / 60000));
              const timeLabel =
                minutesAgo < 60
                  ? `${minutesAgo}m ago`
                  : `${Math.round(minutesAgo / 60)}h ago`;

              return (
                <li
                  key={m.id}
                  className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex items-center gap-2 text-[11px] text-[#655d54] dark:text-[#aba195]">
                      <span
                        className={
                          m.jarType === 'gratitude'
                            ? 'text-[#9e7830] dark:text-[#e7c97e] font-medium'
                            : 'text-[#6c5c86] dark:text-[#cbc0de] font-medium'
                        }
                      >
                        {m.jarType === 'gratitude' ? 'Gratitude' : 'Reflection'}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{timeLabel}</span>
                    </div>
                    <p className="text-sm text-[#26211c] dark:text-[#f1ebe1] truncate">
                      {display}
                    </p>
                  </div>

                  {confirmFreshId === m.id ? (
                    <div className="flex items-center gap-3 text-xs shrink-0">
                      <button
                        type="button"
                        disabled={deletingFreshId === m.id}
                        onClick={() => void handleDeleteFreshMemory(m)}
                        className="font-medium text-[#9c3d32] dark:text-[#f0a599] hover:underline cursor-pointer disabled:opacity-50"
                      >
                        {deletingFreshId === m.id ? 'Removing…' : 'Remove'}
                      </button>
                      <button
                        type="button"
                        disabled={deletingFreshId === m.id}
                        onClick={() => setConfirmFreshId(null)}
                        className="text-[#655d54] dark:text-[#aba195] cursor-pointer"
                      >
                        Keep
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmFreshId(m.id)}
                      className="inline-flex items-center gap-1.5 text-xs text-[#7a6f64] dark:text-[#9c9286] hover:text-[#9c3d32] dark:hover:text-[#f0a599] transition-colors cursor-pointer shrink-0 self-start sm:self-center"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Remove
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* Honest Privacy & Encryption Disclosure */}
      <section className="rounded-2xl p-6 sm:p-8 bg-[#f5efe4]/80 dark:bg-[#1f1b17] border border-[#26211c]/10 dark:border-[#f1ebe1]/10 space-y-4 text-sm leading-relaxed text-[#4b443d] dark:text-[#d5cdc1]">
        <h2 className="font-serif text-2xl text-[#26211c] dark:text-[#f1ebe1]">
          How your privacy is protected
        </h2>
        <ul className="space-y-2 list-disc pl-5 text-xs sm:text-sm">
          <li>
            <strong>What is encrypted client-side:</strong> Every memory title, body, date, tag,
            memorable flag, and year-end note is sealed in your browser using AES-256-GCM with a
            unique random 12-byte IV on every save.
          </li>
          <li>
            <strong>Key derivation:</strong> Your private passphrase derives a wrapping key using
            PBKDF2-SHA-256 (310,000 iterations) with a unique 16-byte random salt to protect a
            random 256-bit vault key. Neither your passphrase nor decrypted key is sent to Firestore.
          </li>
          <li>
            <strong>What minimal metadata is not encrypted:</strong> To support account access and
            year/jar indexing, Firestore stores your account UID, each memory’s jar type
            (gratitude or reflection), calendar year, and server timestamps. Authentication email is
            managed solely by Firebase Auth.
          </li>
          <li>
            <strong>Important limitation:</strong> If you lose both your encryption passphrase and
            your recovery key, no administrator or support team can recover your encrypted memories.
          </li>
        </ul>
      </section>

      {/* Danger Zone: Account Deletion */}
      <section className="rounded-2xl p-6 sm:p-8 bg-[#fdfbf7] dark:bg-[#211d19] border border-[#9c3d32]/25 space-y-4">
        <div className="space-y-1">
          <h2 className="font-serif text-2xl text-[#9c3d32] dark:text-[#f0a599]">Delete account</h2>
          <p className="text-xs leading-relaxed text-[#655d54] dark:text-[#aba195]">
            Permanently deletes your encrypted vault, all memories, year-end rituals, and login
            account. Type <strong>DELETE</strong> to confirm.
          </p>
        </div>
        <div className="flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            value={deleteConfirmText}
            onChange={(e) => setDeleteConfirmText(e.target.value)}
            placeholder="Type DELETE"
            className="flex-1 max-w-xs rounded-xl px-4 py-2.5 text-sm bg-[#f8f4ec] dark:bg-[#161311] text-[#26211c] dark:text-[#f1ebe1] border border-[#9c3d32]/25 focus:outline-none focus:border-[#9c3d32]"
          />
          <button
            type="button"
            disabled={deleteConfirmText.trim() !== 'DELETE' || deleting}
            onClick={() => void handleDeleteAccount()}
            className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 text-xs font-medium rounded-full bg-[#9c3d32] text-white hover:opacity-90 disabled:opacity-40 cursor-pointer whitespace-nowrap"
          >
            <Trash2 className="w-3.5 h-3.5" />
            {deleting ? 'Deleting account...' : 'Delete permanently'}
          </button>
        </div>
        {deleteErr && <p className="text-xs text-[#9c3d32] dark:text-[#f0a599]">{deleteErr}</p>}
      </section>
    </main>
  );
}
