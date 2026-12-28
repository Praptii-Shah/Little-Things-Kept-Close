import { useState, type FormEvent } from 'react';
import { Copy, Check, Download, KeyRound, Lock, LogOut } from 'lucide-react';
import { BrandLogo } from '@/src/components/BrandLogo';
import {
  createEncryptedVault,
  unlockVaultWithPassphrase,
  unlockVaultWithRecoveryKey,
} from '@/src/lib/crypto';
import { saveVaultConfig } from '@/src/lib/storage';
import { VAULT_LIMITS, type VaultConfigDoc } from '@/src/types';

interface VaultGatePageProps {
  userId: string;
  userEmail: string | null;
  vaultConfig: VaultConfigDoc | null;
  onUnlocked: (masterKey: CryptoKey, config: VaultConfigDoc) => void;
  onSignOut: () => Promise<void>;
}

export function VaultGatePage({
  userId,
  userEmail,
  vaultConfig,
  onUnlocked,
  onSignOut,
}: VaultGatePageProps) {
  const isSetup = !vaultConfig;

  const [passphrase, setPassphrase] = useState('');
  const [confirmPassphrase, setConfirmPassphrase] = useState('');
  const [recoveryInput, setRecoveryInput] = useState('');
  const [useRecovery, setUseRecovery] = useState(false);
  const [understood, setUnderstood] = useState(false);

  const [pendingSetup, setPendingSetup] = useState<{
    recoveryKey: string;
    masterKey: CryptoKey;
    config: VaultConfigDoc;
  } | null>(null);
  const [copied, setCopied] = useState(false);
  const [savedConfirmed, setSavedConfirmed] = useState(false);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const handleCreateVault = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (passphrase.length < VAULT_LIMITS.PASSPHRASE_MIN) {
      setError(`Please choose a passphrase of at least ${VAULT_LIMITS.PASSPHRASE_MIN} characters.`);
      return;
    }
    if (passphrase !== confirmPassphrase) {
      setError('Passphrases do not match.');
      return;
    }
    if (!understood) {
      setError('Please confirm that you understand your passphrase cannot be reset by us.');
      return;
    }

    setBusy(true);
    try {
      const { envelope, masterKey, recoveryKey } = await createEncryptedVault(userId, passphrase);
      await saveVaultConfig(userId, envelope);
      setPendingSetup({
        recoveryKey,
        masterKey,
        config: envelope,
      });
      setPassphrase('');
      setConfirmPassphrase('');
    } catch {
      setError('We could not create your encrypted vault. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const handleUnlock = async (e: FormEvent) => {
    e.preventDefault();
    if (!vaultConfig) return;
    setError('');
    setBusy(true);
    try {
      const key = useRecovery
        ? await unlockVaultWithRecoveryKey(vaultConfig, recoveryInput)
        : await unlockVaultWithPassphrase(vaultConfig, passphrase);

      if (!key) {
        setError(
          useRecovery
            ? 'That recovery key did not match this vault. Please check every character.'
            : 'Incorrect passphrase. Try again or unlock using your saved recovery key.',
        );
        return;
      }

      setPassphrase('');
      setRecoveryInput('');
      onUnlocked(key, vaultConfig);
    } finally {
      setBusy(false);
    }
  };

  const copyRecoveryKey = async () => {
    if (!pendingSetup) return;
    try {
      await navigator.clipboard.writeText(pendingSetup.recoveryKey);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard may be restricted in some environments
    }
  };

  const downloadRecoveryKey = () => {
    if (!pendingSetup) return;
    const text = [
      'Little Things, Kept Close — Emergency Recovery Key',
      '=============================================',
      '',
      `Account: ${userEmail || userId}`,
      `Created: ${new Date().toLocaleDateString()}`,
      '',
      `Recovery Key: ${pendingSetup.recoveryKey}`,
      '',
      'Store this file somewhere private and offline.',
      'If you ever forget your encryption passphrase, this key is the only way to unlock your memories.',
    ].join('\n');

    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'little-things-kept-recovery-key.txt';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen flex flex-col justify-center items-center px-5 py-12 bg-[#f8f4ec] dark:bg-[#161311]">
      <div className="w-full max-w-xl rounded-2xl bg-[#fdfbf7] dark:bg-[#211d19] border border-[#26211c]/10 dark:border-[#f1ebe1]/10 shadow-[0_20px_50px_rgba(38,33,28,0.06)] p-7 sm:p-10 space-y-6">
        <div className="flex items-center justify-between gap-4">
          <span className="inline-flex items-center gap-2 font-serif italic text-xl text-[#26211c] dark:text-[#f1ebe1]">
            <BrandLogo className="w-8 h-8 shrink-0" />
            <span>little things, kept close</span>
          </span>
          <button
            type="button"
            onClick={() => void onSignOut()}
            className="inline-flex items-center gap-1.5 text-xs text-[#655d54] dark:text-[#aba195] hover:text-[#26211c] dark:hover:text-[#f1ebe1] transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign out
          </button>
        </div>

        {/* Recovery key backup step after initial creation */}
        {pendingSetup ? (
          <div className="space-y-6 pt-2">
            <div className="space-y-2">
              <h1 className="font-serif text-3xl sm:text-4xl font-medium text-[#26211c] dark:text-[#f1ebe1]">
                Save your recovery key
              </h1>
              <p className="text-sm leading-relaxed text-[#655d54] dark:text-[#aba195]">
                Your encrypted keepsake vault is ready. Because we never store your passphrase,
                this recovery key is your only backup if you ever forget it.
              </p>
            </div>

            <div className="rounded-xl p-5 bg-[#f8f4ec] dark:bg-[#161311] border border-[#b0893b]/30 text-center space-y-4">
              <code className="block font-mono text-sm sm:text-base tracking-wide break-all text-[#26211c] dark:text-[#e7c97e] select-all">
                {pendingSetup.recoveryKey}
              </code>
              <div className="flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => void copyRecoveryKey()}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-full border border-[#26211c]/15 dark:border-[#f1ebe1]/15 text-[#26211c] dark:text-[#f1ebe1] hover:bg-[#26211c]/5 dark:hover:bg-[#f1ebe1]/8 transition-colors cursor-pointer"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-[#6c7f67]" /> : <Copy className="w-3.5 h-3.5" />}
                  {copied ? 'Copied' : 'Copy key'}
                </button>
                <button
                  type="button"
                  onClick={downloadRecoveryKey}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-full border border-[#26211c]/15 dark:border-[#f1ebe1]/15 text-[#26211c] dark:text-[#f1ebe1] hover:bg-[#26211c]/5 dark:hover:bg-[#f1ebe1]/8 transition-colors cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  Download backup
                </button>
              </div>
            </div>

            <label className="flex items-start gap-3 text-sm text-[#4b443d] dark:text-[#d5cdc1] cursor-pointer">
              <input
                type="checkbox"
                checked={savedConfirmed}
                onChange={(e) => setSavedConfirmed(e.target.checked)}
                className="mt-1 accent-[#b0893b]"
              />
              <span>I have copied or downloaded my recovery key and saved it somewhere safe.</span>
            </label>

            <button
              type="button"
              disabled={!savedConfirmed}
              onClick={() => onUnlocked(pendingSetup.masterKey, pendingSetup.config)}
              className="w-full py-3 text-sm font-medium rounded-full bg-[#26211c] text-[#f8f4ec] dark:bg-[#e7c97e] dark:text-[#161311] hover:opacity-90 disabled:opacity-45 transition-opacity cursor-pointer"
            >
              Open my memory jars
            </button>
          </div>
        ) : isSetup ? (
          /* Initial encryption passphrase creation */
          <form onSubmit={handleCreateVault} className="space-y-5 pt-2">
            <div className="space-y-2">
              <h1 className="font-serif text-3xl sm:text-4xl font-medium text-[#26211c] dark:text-[#f1ebe1]">
                Create your private passphrase
              </h1>
              <p className="text-sm leading-relaxed text-[#655d54] dark:text-[#aba195]">
                This passphrase is separate from your login password. It locks and unlocks your
                memories using AES-256-GCM encryption directly inside your browser.
              </p>
            </div>

            <div className="rounded-xl p-4 bg-[#f5efe4] dark:bg-[#2a241f] text-xs leading-relaxed text-[#4b443d] dark:text-[#d5cdc1] space-y-1.5">
              <div className="flex items-center gap-2 font-medium text-[#26211c] dark:text-[#f1ebe1]">
                <Lock className="w-3.5 h-3.5 text-[#6c7f67]" />
                Zero-knowledge promise & important limitation
              </div>
              <p>
                Your passphrase and encryption key never leave your device. If you forget your
                passphrase and lose your recovery key, your memories cannot be recovered by anyone.
              </p>
            </div>

            <div className="space-y-3">
              <div className="space-y-1.5">
                <label htmlFor="vault-pass" className="block text-xs font-medium text-[#655d54] dark:text-[#aba195]">
                  Private passphrase (minimum {VAULT_LIMITS.PASSPHRASE_MIN} characters)
                </label>
                <input
                  id="vault-pass"
                  type="password"
                  required
                  minLength={VAULT_LIMITS.PASSPHRASE_MIN}
                  value={passphrase}
                  onChange={(e) => setPassphrase(e.target.value)}
                  placeholder="A memorable phrase only you know"
                  className="w-full rounded-xl px-4 py-3 text-sm bg-[#f8f4ec] dark:bg-[#161311] text-[#26211c] dark:text-[#f1ebe1] border border-[#26211c]/12 dark:border-[#f1ebe1]/12 focus:outline-none focus:border-[#b0893b]"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="vault-confirm" className="block text-xs font-medium text-[#655d54] dark:text-[#aba195]">
                  Confirm passphrase
                </label>
                <input
                  id="vault-confirm"
                  type="password"
                  required
                  minLength={VAULT_LIMITS.PASSPHRASE_MIN}
                  value={confirmPassphrase}
                  onChange={(e) => setConfirmPassphrase(e.target.value)}
                  placeholder="Re-enter your passphrase"
                  className="w-full rounded-xl px-4 py-3 text-sm bg-[#f8f4ec] dark:bg-[#161311] text-[#26211c] dark:text-[#f1ebe1] border border-[#26211c]/12 dark:border-[#f1ebe1]/12 focus:outline-none focus:border-[#b0893b]"
                />
              </div>
            </div>

            <label className="flex items-start gap-3 text-xs leading-relaxed text-[#4b443d] dark:text-[#d5cdc1] cursor-pointer">
              <input
                type="checkbox"
                checked={understood}
                onChange={(e) => setUnderstood(e.target.checked)}
                className="mt-0.5 accent-[#b0893b]"
              />
              <span>
                I understand that this passphrase is never stored on a server and that losing both
                my passphrase and recovery key will make my saved memories unrecoverable.
              </span>
            </label>

            {error && (
              <p className="text-sm text-[#9c3d32] dark:text-[#f0a599]" role="alert">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={busy}
              className="w-full py-3 text-sm font-medium rounded-full bg-[#26211c] text-[#f8f4ec] dark:bg-[#e7c97e] dark:text-[#161311] hover:opacity-90 disabled:opacity-60 transition-opacity cursor-pointer"
            >
              {busy ? 'Deriving key in browser...' : 'Seal vault & generate recovery key'}
            </button>
          </form>
        ) : (
          /* Returning user unlock flow */
          <form onSubmit={handleUnlock} className="space-y-5 pt-2">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 text-xs text-[#655d54] dark:text-[#aba195]">
                <KeyRound className="w-3.5 h-3.5 text-[#b0893b] dark:text-[#e7c97e]" />
                <span>{userEmail || 'Private keepsake'}</span>
              </div>
              <h1 className="font-serif text-3xl sm:text-4xl font-medium text-[#26211c] dark:text-[#f1ebe1]">
                {useRecovery ? 'Unlock with recovery key' : 'Unlock your jars'}
              </h1>
              <p className="text-sm leading-relaxed text-[#655d54] dark:text-[#aba195]">
                {useRecovery
                  ? 'Enter the backup key you saved when setting up your vault. Once unlocked, you can set a new passphrase in Settings.'
                  : 'Enter your private encryption passphrase to decrypt your memories locally on this device.'}
              </p>
            </div>

            {useRecovery ? (
              <div className="space-y-1.5">
                <label htmlFor="unlock-recovery" className="block text-xs font-medium text-[#655d54] dark:text-[#aba195]">
                  Recovery key
                </label>
                <input
                  id="unlock-recovery"
                  type="text"
                  required
                  value={recoveryInput}
                  onChange={(e) => setRecoveryInput(e.target.value)}
                  placeholder="LTK-XXXX-XXXX-XXXX-XXXX-..."
                  className="w-full rounded-xl px-4 py-3 font-mono text-sm bg-[#f8f4ec] dark:bg-[#161311] text-[#26211c] dark:text-[#f1ebe1] border border-[#26211c]/12 dark:border-[#f1ebe1]/12 focus:outline-none focus:border-[#b0893b]"
                />
              </div>
            ) : (
              <div className="space-y-1.5">
                <label htmlFor="unlock-pass" className="block text-xs font-medium text-[#655d54] dark:text-[#aba195]">
                  Encryption passphrase
                </label>
                <input
                  id="unlock-pass"
                  type="password"
                  required
                  autoFocus
                  value={passphrase}
                  onChange={(e) => setPassphrase(e.target.value)}
                  placeholder="Enter your private passphrase"
                  className="w-full rounded-xl px-4 py-3 text-sm bg-[#f8f4ec] dark:bg-[#161311] text-[#26211c] dark:text-[#f1ebe1] border border-[#26211c]/12 dark:border-[#f1ebe1]/12 focus:outline-none focus:border-[#b0893b]"
                />
              </div>
            )}

            {error && (
              <p className="text-sm text-[#9c3d32] dark:text-[#f0a599]" role="alert">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={busy}
              className="w-full py-3 text-sm font-medium rounded-full bg-[#26211c] text-[#f8f4ec] dark:bg-[#e7c97e] dark:text-[#161311] hover:opacity-90 disabled:opacity-60 transition-opacity cursor-pointer"
            >
              {busy ? 'Decrypting vault key...' : 'Unlock memories'}
            </button>

            <div className="flex items-center justify-center pt-1">
              <button
                type="button"
                onClick={() => {
                  setError('');
                  setUseRecovery((prev) => !prev);
                }}
                className="text-xs text-[#655d54] dark:text-[#aba195] hover:text-[#26211c] dark:hover:text-[#f1ebe1] underline underline-offset-4 cursor-pointer"
              >
                {useRecovery ? 'Use passphrase instead' : 'Forgot passphrase? Use recovery key'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
