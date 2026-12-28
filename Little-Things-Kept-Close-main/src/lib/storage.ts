import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Timestamp,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import {
  decryptJsonPayload,
  encryptJsonPayload,
} from './crypto';
import {
  VAULT_LIMITS,
  type DecryptedMemory,
  type DecryptedScrapbookPage,
  type JarType,
  type MemoryPayload,
  type RitualPayload,
  type ScrapbookPagePayload,
  type ThemeMode,
  type UserProfile,
  type VaultConfigDoc,
} from '@/src/types';

function toMillis(value: unknown): number {
  if (value && typeof (value as Timestamp).toMillis === 'function') {
    return (value as Timestamp).toMillis();
  }
  return Date.now();
}

export function sanitizeMemoryPayload(payload: MemoryPayload): MemoryPayload {
  const cleanTags = Array.from(
    new Set(
      (payload.tags || [])
        .map((t) => t.trim().slice(0, VAULT_LIMITS.TAG_MAX))
        .filter((t) => t.length > 0),
    ),
  ).slice(0, VAULT_LIMITS.TAGS_COUNT_MAX);

  const dateMatch = /^\d{4}-\d{2}-\d{2}$/.test(payload.memoryDate)
    ? payload.memoryDate
    : new Date().toISOString().slice(0, 10);

  return {
    title: payload.title.trim().slice(0, VAULT_LIMITS.TITLE_MAX),
    content: payload.content.trim().slice(0, VAULT_LIMITS.CONTENT_MAX),
    memoryDate: dateMatch,
    tags: cleanTags,
    memorable: Boolean(payload.memorable),
  };
}

export function extractYearFromDate(memoryDate: string): number {
  const parsed = Number.parseInt(memoryDate.slice(0, 4), 10);
  if (Number.isFinite(parsed) && parsed >= 1900 && parsed <= 2200) {
    return parsed;
  }
  return new Date().getFullYear();
}

export async function ensureUserProfile(userId: string): Promise<UserProfile> {
  const path = `users/${userId}`;
  const ref = doc(db, 'users', userId);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const data = snap.data();
      return {
        ownerId: userId,
        theme: data.theme === 'dark' ? 'dark' : 'light',
        aiConsentEnabled: Boolean(data.aiConsentEnabled),
        hasVault: Boolean(data.hasVault),
      };
    }
    const newProfile: UserProfile = {
      ownerId: userId,
      theme: 'light',
      aiConsentEnabled: true,
      hasVault: false,
    };
    await setDoc(ref, {
      ...newProfile,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return newProfile;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateUserProfile(
  userId: string,
  updates: Partial<Pick<UserProfile, 'theme' | 'aiConsentEnabled' | 'hasVault'>>,
): Promise<void> {
  const path = `users/${userId}`;
  const ref = doc(db, 'users', userId);
  try {
    await updateDoc(ref, {
      ...updates,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fetchVaultConfig(userId: string): Promise<VaultConfigDoc | null> {
  const path = `users/${userId}/vault/config`;
  const ref = doc(db, 'users', userId, 'vault', 'config');
  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) return null;
    return snap.data() as VaultConfigDoc;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveVaultConfig(
  userId: string,
  envelope: Omit<VaultConfigDoc, 'createdAt' | 'updatedAt'>,
): Promise<void> {
  const path = `users/${userId}/vault/config`;
  const vaultRef = doc(db, 'users', userId, 'vault', 'config');
  const profileRef = doc(db, 'users', userId);
  try {
    const batch = writeBatch(db);
    batch.set(vaultRef, {
      ...envelope,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.update(profileRef, {
      hasVault: true,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateVaultPassphraseWrap(
  userId: string,
  wrap: { passphraseSalt: string; passphraseIv: string; passphraseWrappedKey: string },
): Promise<void> {
  const path = `users/${userId}/vault/config`;
  try {
    await updateDoc(doc(db, 'users', userId, 'vault', 'config'), {
      ...wrap,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateVaultRecoveryWrap(
  userId: string,
  wrap: { recoverySalt: string; recoveryIv: string; recoveryWrappedKey: string },
): Promise<void> {
  const path = `users/${userId}/vault/config`;
  try {
    await updateDoc(doc(db, 'users', userId, 'vault', 'config'), {
      ...wrap,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fetchAndDecryptMemories(
  userId: string,
  masterKey: CryptoKey,
): Promise<{ memories: DecryptedMemory[]; failedCount: number }> {
  const path = `users/${userId}/memories`;
  try {
    const q = query(
      collection(db, 'users', userId, 'memories'),
      where('ownerId', '==', userId),
      limit(500),
    );
    const snapshot = await getDocs(q);
    const memories: DecryptedMemory[] = [];
    let failedCount = 0;

    for (const docSnap of snapshot.docs) {
      const data = docSnap.data();
      try {
        const decrypted = await decryptJsonPayload<MemoryPayload>(
          masterKey,
          String(data.ciphertext || ''),
          String(data.iv || ''),
        );
        memories.push({
          id: docSnap.id,
          jarType: data.jarType === 'reflection' ? 'reflection' : 'gratitude',
          memoryYear: Number(data.memoryYear) || extractYearFromDate(decrypted.memoryDate),
          title: decrypted.title || '',
          content: decrypted.content || '',
          memoryDate: decrypted.memoryDate || new Date().toISOString().slice(0, 10),
          tags: Array.isArray(decrypted.tags) ? decrypted.tags : [],
          memorable: Boolean(decrypted.memorable),
          createdAtMs: toMillis(data.createdAt),
          updatedAtMs: toMillis(data.updatedAt),
        });
      } catch {
        failedCount += 1;
      }
    }

    memories.sort((a, b) => {
      if (b.memoryDate !== a.memoryDate) return b.memoryDate.localeCompare(a.memoryDate);
      return b.createdAtMs - a.createdAtMs;
    });

    return { memories, failedCount };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createEncryptedMemory(
  userId: string,
  masterKey: CryptoKey,
  jarType: JarType,
  rawPayload: MemoryPayload,
): Promise<DecryptedMemory> {
  const clean = sanitizeMemoryPayload(rawPayload);
  const memoryYear = extractYearFromDate(clean.memoryDate);
  const { ciphertext, iv } = await encryptJsonPayload(masterKey, clean);

  if (ciphertext.length > VAULT_LIMITS.CIPHERTEXT_MAX) {
    throw new Error('This memory is too long to save. Please shorten it slightly.');
  }

  const memoryId = doc(collection(db, 'users', userId, 'memories')).id;
  const path = `users/${userId}/memories/${memoryId}`;

  try {
    await setDoc(doc(db, 'users', userId, 'memories', memoryId), {
      ownerId: userId,
      jarType,
      memoryYear,
      ciphertext,
      iv,
      version: 1,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    const now = Date.now();
    return {
      id: memoryId,
      jarType,
      memoryYear,
      ...clean,
      createdAtMs: now,
      updatedAtMs: now,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateEncryptedMemory(
  userId: string,
  masterKey: CryptoKey,
  memoryId: string,
  jarType: JarType,
  rawPayload: MemoryPayload,
  createdAtMs: number,
): Promise<DecryptedMemory> {
  const clean = sanitizeMemoryPayload(rawPayload);
  const memoryYear = extractYearFromDate(clean.memoryDate);
  const { ciphertext, iv } = await encryptJsonPayload(masterKey, clean);

  if (ciphertext.length > VAULT_LIMITS.CIPHERTEXT_MAX) {
    throw new Error('This memory is too long to save. Please shorten it slightly.');
  }

  const path = `users/${userId}/memories/${memoryId}`;
  try {
    await updateDoc(doc(db, 'users', userId, 'memories', memoryId), {
      jarType,
      memoryYear,
      ciphertext,
      iv,
      updatedAt: serverTimestamp(),
    });
    return {
      id: memoryId,
      jarType,
      memoryYear,
      ...clean,
      createdAtMs,
      updatedAtMs: Date.now(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteEncryptedMemory(userId: string, memoryId: string): Promise<void> {
  const path = `users/${userId}/memories/${memoryId}`;
  try {
    await deleteDoc(doc(db, 'users', userId, 'memories', memoryId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchEncryptedRitual(
  userId: string,
  masterKey: CryptoKey,
  year: string,
): Promise<RitualPayload | null> {
  const path = `users/${userId}/rituals/${year}`;
  try {
    const snap = await getDoc(doc(db, 'users', userId, 'rituals', year));
    if (!snap.exists()) return null;
    const data = snap.data();
    return await decryptJsonPayload<RitualPayload>(
      masterKey,
      String(data.ciphertext || ''),
      String(data.iv || ''),
    );
  } catch (error) {
    if (error instanceof Error && error.message.toLowerCase().includes('permission')) {
      handleFirestoreError(error, OperationType.GET, path);
    }
    return null;
  }
}

export async function saveEncryptedRitual(
  userId: string,
  masterKey: CryptoKey,
  year: string,
  payload: RitualPayload,
): Promise<void> {
  const path = `users/${userId}/rituals/${year}`;
  const { ciphertext, iv } = await encryptJsonPayload(masterKey, payload);
  if (ciphertext.length > VAULT_LIMITS.RITUAL_CIPHERTEXT_MAX) {
    throw new Error('This ritual summary exceeds the storage limit.');
  }

  const ref = doc(db, 'users', userId, 'rituals', year);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      await updateDoc(ref, {
        ciphertext,
        iv,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ownerId: userId,
        year,
        ciphertext,
        iv,
        version: 1,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchAndDecryptScrapbookPages(
  userId: string,
  masterKey: CryptoKey,
): Promise<DecryptedScrapbookPage[]> {
  const path = `users/${userId}/scrapbook`;
  try {
    const q = query(
      collection(db, 'users', userId, 'scrapbook'),
      where('ownerId', '==', userId),
      limit(100),
    );
    const snapshot = await getDocs(q);
    const pages: DecryptedScrapbookPage[] = [];

    for (const docSnap of snapshot.docs) {
      const data = docSnap.data();
      try {
        const decrypted = await decryptJsonPayload<ScrapbookPagePayload>(
          masterKey,
          String(data.ciphertext || ''),
          String(data.iv || ''),
        );
        const rawFont = String(decrypted.font || 'serif');
        const safeFont =
          rawFont === 'hand'
            ? 'caveat'
            : rawFont === 'caveat' ||
                rawFont === 'dancing' ||
                rawFont === 'patrick' ||
                rawFont === 'sans' ||
                rawFont === 'serif'
              ? rawFont
              : 'serif';

        pages.push({
          id: docSnap.id,
          title: decrypted.title || 'Untitled page',
          sessionId: decrypted.sessionId || 'gentle-checkin',
          freeWrite: Boolean(decrypted.freeWrite),
          promptQuestion: decrypted.promptQuestion || '',
          answer: decrypted.answer || '',
          dateIso: decrypted.dateIso || new Date().toISOString().slice(0, 10),
          paper: decrypted.paper || 'ivory',
          cover: decrypted.cover || 'gold',
          font: safeFont,
          frame: decrypted.frame || 'gold-rule',
          moodLabel: decrypted.moodLabel || '',
          photos: Array.isArray(decrypted.photos) ? decrypted.photos : [],
          stickers: Array.isArray(decrypted.stickers) ? decrypted.stickers : [],
          extraSheets: Array.isArray(decrypted.extraSheets) ? decrypted.extraSheets : [],
          drawingDataUrl: decrypted.drawingDataUrl || '',
          photoLayout: decrypted.photoLayout || 'beside',
          layout: decrypted.layout ?? null,
          createdAtMs: toMillis(data.createdAt),
          updatedAtMs: toMillis(data.updatedAt),
        });
      } catch {
        // Skip unreadable page quietly
      }
    }

    pages.sort((a, b) => b.updatedAtMs - a.updatedAtMs);
    return pages;
  } catch (error) {
    if (error instanceof Error && error.message.toLowerCase().includes('permission')) {
      handleFirestoreError(error, OperationType.LIST, path);
    }
    return [];
  }
}

export async function saveEncryptedScrapbookPage(
  userId: string,
  masterKey: CryptoKey,
  pageId: string | null,
  payload: ScrapbookPagePayload,
  existingCreatedAtMs?: number,
): Promise<DecryptedScrapbookPage> {
  const id = pageId || doc(collection(db, 'users', userId, 'scrapbook')).id;
  const path = `users/${userId}/scrapbook/${id}`;
  const { ciphertext, iv } = await encryptJsonPayload(masterKey, payload);

  if (ciphertext.length > VAULT_LIMITS.SCRAPBOOK_CIPHERTEXT_MAX) {
    throw new Error('This page has too much photo data. Try removing one photo to save.');
  }

  const ref = doc(db, 'users', userId, 'scrapbook', id);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      await updateDoc(ref, {
        ciphertext,
        iv,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ownerId: userId,
        pageId: id,
        ciphertext,
        iv,
        version: 1,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    const now = Date.now();
    return {
      ...payload,
      id,
      createdAtMs: existingCreatedAtMs ?? now,
      updatedAtMs: now,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteEncryptedScrapbookPage(
  userId: string,
  pageId: string,
): Promise<void> {
  const path = `users/${userId}/scrapbook/${pageId}`;
  try {
    await deleteDoc(doc(db, 'users', userId, 'scrapbook', pageId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function deleteAllUserData(userId: string): Promise<void> {
  const memoriesPath = `users/${userId}/memories`;
  try {
    const memSnap = await getDocs(
      query(collection(db, 'users', userId, 'memories'), where('ownerId', '==', userId), limit(500)),
    );
    const ritualSnap = await getDocs(
      query(collection(db, 'users', userId, 'rituals'), where('ownerId', '==', userId), limit(100)),
    );
    const scrapbookSnap = await getDocs(
      query(collection(db, 'users', userId, 'scrapbook'), where('ownerId', '==', userId), limit(100)),
    );

    const refs = [
      ...memSnap.docs.map((d) => d.ref),
      ...ritualSnap.docs.map((d) => d.ref),
      ...scrapbookSnap.docs.map((d) => d.ref),
    ];

    // Commit deletes in batches of 400
    for (let i = 0; i < refs.length; i += 400) {
      const batch = writeBatch(db);
      refs.slice(i, i + 400).forEach((ref) => batch.delete(ref));
      await batch.commit();
    }

    const vaultRef = doc(db, 'users', userId, 'vault', 'config');
    const vaultSnap = await getDoc(vaultRef);
    if (vaultSnap.exists()) {
      await deleteDoc(vaultRef);
    }

    await deleteDoc(doc(db, 'users', userId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, memoriesPath);
  }
}

export type { ThemeMode };
