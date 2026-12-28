import { VAULT_LIMITS, type VaultConfigDoc } from '@/src/types';

const VERIFIER_PLAINTEXT = 'LTK-VAULT-VERIFIED-v1';
const TEXT_ENCODER = new TextEncoder();
const TEXT_DECODER = new TextDecoder();
const RECOVERY_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function base64ToBytes(b64: string): Uint8Array<ArrayBuffer> {
  const binary = atob(b64);
  const buffer = new ArrayBuffer(binary.length);
  const bytes = new Uint8Array(buffer);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function randomBytes(length: number): Uint8Array<ArrayBuffer> {
  const buffer = new ArrayBuffer(length);
  const bytes = new Uint8Array(buffer);
  crypto.getRandomValues(bytes);
  return bytes;
}

export function generateRecoveryKey(): string {
  const raw = randomBytes(32);
  const groups: string[] = [];
  for (let g = 0; g < 8; g += 1) {
    let chunk = '';
    for (let i = 0; i < 4; i += 1) {
      const idx = raw[g * 4 + i] % RECOVERY_ALPHABET.length;
      chunk += RECOVERY_ALPHABET[idx];
    }
    groups.push(chunk);
  }
  return `LTK-${groups.join('-')}`;
}

export function normalizeRecoveryKey(input: string): string {
  return input.trim().toUpperCase().replace(/\s+/g, '');
}

async function deriveWrappingKey(
  secret: string,
  salt: Uint8Array<ArrayBuffer>,
  iterations: number,
): Promise<CryptoKey> {
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    TEXT_ENCODER.encode(secret),
    { name: 'PBKDF2' },
    false,
    ['deriveKey'],
  );

  return crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt,
      iterations,
      hash: 'SHA-256',
    },
    keyMaterial,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  );
}

async function wrapMasterKeyBytes(
  masterKeyBytes: Uint8Array<ArrayBuffer>,
  secret: string,
  iterations: number,
): Promise<{ salt: string; iv: string; wrappedKey: string }> {
  const salt = randomBytes(16);
  const iv = randomBytes(12);
  const wrappingKey = await deriveWrappingKey(secret, salt, iterations);
  const wrapped = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    wrappingKey,
    masterKeyBytes,
  );
  return {
    salt: bytesToBase64(salt),
    iv: bytesToBase64(iv),
    wrappedKey: bytesToBase64(new Uint8Array(wrapped)),
  };
}

async function unwrapMasterKeyBytes(
  secret: string,
  saltB64: string,
  ivB64: string,
  wrappedKeyB64: string,
  iterations: number,
): Promise<Uint8Array<ArrayBuffer>> {
  const salt = base64ToBytes(saltB64);
  const iv = base64ToBytes(ivB64);
  const wrappedBytes = base64ToBytes(wrappedKeyB64);
  const wrappingKey = await deriveWrappingKey(secret, salt, iterations);
  const rawBuffer = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv },
    wrappingKey,
    wrappedBytes,
  );
  return new Uint8Array(rawBuffer);
}

async function importMasterKey(rawBytes: Uint8Array<ArrayBuffer>): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    'raw',
    rawBytes,
    { name: 'AES-GCM', length: 256 },
    true,
    ['encrypt', 'decrypt'],
  );
}

async function verifyMasterKey(
  masterKey: CryptoKey,
  verifierIvB64: string,
  verifierCiphertextB64: string,
): Promise<boolean> {
  try {
    const decrypted = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: base64ToBytes(verifierIvB64) },
      masterKey,
      base64ToBytes(verifierCiphertextB64),
    );
    return TEXT_DECODER.decode(decrypted) === VERIFIER_PLAINTEXT;
  } catch {
    return false;
  }
}

export interface CreatedVaultResult {
  envelope: Omit<VaultConfigDoc, 'createdAt' | 'updatedAt'>;
  masterKey: CryptoKey;
  recoveryKey: string;
}

export async function createEncryptedVault(
  ownerId: string,
  passphrase: string,
): Promise<CreatedVaultResult> {
  const iterations = VAULT_LIMITS.PBKDF2_ITERATIONS;
  const masterKeyBytes = randomBytes(32);
  const recoveryKey = generateRecoveryKey();

  const passphraseWrap = await wrapMasterKeyBytes(masterKeyBytes, passphrase, iterations);
  const recoveryWrap = await wrapMasterKeyBytes(
    masterKeyBytes,
    normalizeRecoveryKey(recoveryKey),
    iterations,
  );

  const masterKey = await importMasterKey(masterKeyBytes);
  const verifierIv = randomBytes(12);
  const verifierBuffer = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv: verifierIv },
    masterKey,
    TEXT_ENCODER.encode(VERIFIER_PLAINTEXT),
  );

  // Best-effort zeroing of raw bytes after importing into Web Crypto
  masterKeyBytes.fill(0);

  return {
    envelope: {
      ownerId,
      version: 1,
      kdf: 'PBKDF2-SHA256',
      iterations,
      passphraseSalt: passphraseWrap.salt,
      passphraseIv: passphraseWrap.iv,
      passphraseWrappedKey: passphraseWrap.wrappedKey,
      recoverySalt: recoveryWrap.salt,
      recoveryIv: recoveryWrap.iv,
      recoveryWrappedKey: recoveryWrap.wrappedKey,
      verifierIv: bytesToBase64(verifierIv),
      verifierCiphertext: bytesToBase64(new Uint8Array(verifierBuffer)),
    },
    masterKey,
    recoveryKey,
  };
}

export async function unlockVaultWithPassphrase(
  config: VaultConfigDoc,
  passphrase: string,
): Promise<CryptoKey | null> {
  try {
    const rawBytes = await unwrapMasterKeyBytes(
      passphrase,
      config.passphraseSalt,
      config.passphraseIv,
      config.passphraseWrappedKey,
      config.iterations,
    );
    const masterKey = await importMasterKey(rawBytes);
    rawBytes.fill(0);
    const valid = await verifyMasterKey(masterKey, config.verifierIv, config.verifierCiphertext);
    return valid ? masterKey : null;
  } catch {
    return null;
  }
}

export async function unlockVaultWithRecoveryKey(
  config: VaultConfigDoc,
  recoveryKey: string,
): Promise<CryptoKey | null> {
  try {
    const rawBytes = await unwrapMasterKeyBytes(
      normalizeRecoveryKey(recoveryKey),
      config.recoverySalt,
      config.recoveryIv,
      config.recoveryWrappedKey,
      config.iterations,
    );
    const masterKey = await importMasterKey(rawBytes);
    rawBytes.fill(0);
    const valid = await verifyMasterKey(masterKey, config.verifierIv, config.verifierCiphertext);
    return valid ? masterKey : null;
  } catch {
    return null;
  }
}

export async function rewrapPassphrase(
  masterKey: CryptoKey,
  newPassphrase: string,
  iterations: number,
): Promise<{
  passphraseSalt: string;
  passphraseIv: string;
  passphraseWrappedKey: string;
}> {
  const exported = await crypto.subtle.exportKey('raw', masterKey);
  const rawBytes = new Uint8Array(exported);
  const wrapped = await wrapMasterKeyBytes(rawBytes, newPassphrase, iterations);
  rawBytes.fill(0);
  return {
    passphraseSalt: wrapped.salt,
    passphraseIv: wrapped.iv,
    passphraseWrappedKey: wrapped.wrappedKey,
  };
}

export async function regenerateRecoveryKeyWrap(
  masterKey: CryptoKey,
  iterations: number,
): Promise<{
  recoveryKey: string;
  recoverySalt: string;
  recoveryIv: string;
  recoveryWrappedKey: string;
}> {
  const exported = await crypto.subtle.exportKey('raw', masterKey);
  const rawBytes = new Uint8Array(exported);
  const recoveryKey = generateRecoveryKey();
  const wrapped = await wrapMasterKeyBytes(
    rawBytes,
    normalizeRecoveryKey(recoveryKey),
    iterations,
  );
  rawBytes.fill(0);
  return {
    recoveryKey,
    recoverySalt: wrapped.salt,
    recoveryIv: wrapped.iv,
    recoveryWrappedKey: wrapped.wrappedKey,
  };
}

export async function encryptJsonPayload<T>(
  masterKey: CryptoKey,
  payload: T,
): Promise<{ ciphertext: string; iv: string }> {
  const iv = randomBytes(12);
  const plaintext = TEXT_ENCODER.encode(JSON.stringify(payload));
  const encryptedBuffer = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    masterKey,
    plaintext,
  );
  return {
    ciphertext: bytesToBase64(new Uint8Array(encryptedBuffer)),
    iv: bytesToBase64(iv),
  };
}

export async function decryptJsonPayload<T>(
  masterKey: CryptoKey,
  ciphertextB64: string,
  ivB64: string,
): Promise<T> {
  const decryptedBuffer = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: base64ToBytes(ivB64) },
    masterKey,
    base64ToBytes(ciphertextB64),
  );
  return JSON.parse(TEXT_DECODER.decode(decryptedBuffer)) as T;
}
