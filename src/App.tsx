import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import { onAuthStateChanged, signOut, type User } from 'firebase/auth';
import { auth } from './lib/firebase';
import {
  createEncryptedMemory,
  deleteEncryptedMemory,
  deleteEncryptedScrapbookPage,
  ensureUserProfile,
  fetchAndDecryptMemories,
  fetchAndDecryptScrapbookPages,
  fetchEncryptedRitual,
  fetchVaultConfig,
  saveEncryptedRitual,
  saveEncryptedScrapbookPage,
  updateEncryptedMemory,
} from './lib/storage';
import {
  applyAtmosphereToDocument,
  getAtmosphereDef,
  getNextAtmosphere,
  loadSavedAtmosphere,
  saveAtmosphere,
  transitionAtmosphere,
  type AtmosphereId,
} from './lib/atmosphere';
import { stripBodyLinesFromStoredLayouts } from './lib/scrapbookPdf';
import { ErrorBoundary } from './components/ErrorBoundary';
import { BrandLogo } from './components/BrandLogo';
import { Header } from './components/Header';
import { AddMemoryModal } from './components/AddMemoryModal';
import { MemoryDetailModal } from './components/MemoryDetailModal';
import { QuotePopupModal } from './components/QuotePopupModal';
import {
  createDemoMemories,
  createDemoRitualPayload,
  createDemoScrapbookPages,
} from './data/demoData';
import { AuthPage } from './pages/AuthPage';
import { VaultGatePage } from './pages/VaultGatePage';
import { HomePage } from './pages/HomePage';
import { PickChitPage, type PickMode } from './pages/PickChitPage';
import { JarDetailPage } from './pages/JarDetailPage';
import { MyMemoriesPage } from './pages/MyMemoriesPage';
import { MyFirstsPage } from './pages/MyFirstsPage';
import { ScrapbookPage, type ScrapbookTab } from './pages/ScrapbookPage';
import { RitualPage } from './pages/RitualPage';
import { SettingsPage } from './pages/SettingsPage';
import type {
  AppView,
  DecryptedMemory,
  DecryptedScrapbookPage,
  FirstsChecklistState,
  JarType,
  JournalBook,
  MemoryPayload,
  RitualPayload,
  ScrapbookPagePayload,
  SealedFutureLetter,
  ThemeMode,
  VaultConfigDoc,
} from './types';

function AppShell() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);

  const [loadingVaultMeta, setLoadingVaultMeta] = useState(false);
  const [vaultConfig, setVaultConfig] = useState<VaultConfigDoc | null>(null);
  const [masterKey, setMasterKey] = useState<CryptoKey | null>(null);

  const [memories, setMemories] = useState<DecryptedMemory[]>([]);
  const [loadingMemories, setLoadingMemories] = useState(false);
  const [failedDecryptCount, setFailedDecryptCount] = useState(0);

  const [atmosphere, setAtmosphere] = useState<AtmosphereId>(
    () => loadSavedAtmosphere() ?? 'ivory',
  );
  const theme: ThemeMode = getAtmosphereDef(atmosphere).mode;

  const [currentView, setCurrentView] = useState<AppView>('jars');
  const [activeJar, setActiveJar] = useState<JarType>('gratitude');
  const [initialPickMode, setInitialPickMode] = useState<PickMode | null>(null);

  const [shakingJar, setShakingJar] = useState<JarType | null>(null);
  const [rippleKeys, setRippleKeys] = useState<Record<JarType, number>>({
    gratitude: 0,
    reflection: 0,
  });

  const [addModalOpen, setAddModalOpen] = useState(false);
  const [addDefaultJar, setAddDefaultJar] = useState<JarType>('gratitude');
  const [editingMemory, setEditingMemory] = useState<DecryptedMemory | null>(null);
  const [selectedMemory, setSelectedMemory] = useState<DecryptedMemory | null>(null);

  const [toast, setToast] = useState('');
  const [demoMode, setDemoMode] = useState(false);
  const [quotePopupOpen, setQuotePopupOpen] = useState(true);
  const [scrapbookPages, setScrapbookPages] = useState<DecryptedScrapbookPage[]>([]);
  const [scrapbookInitialTab, setScrapbookInitialTab] = useState<ScrapbookTab>('book');
  const [ritual2027, setRitual2027] = useState<RitualPayload>({
    memorableIds: [],
    personalAchievements: '',
    personalLessons: '',
    futureLetter: null,
    futureLetters: [],
    firstsChecklist: { checkedDates: {}, customItems: [] },
  });

  const normalizedFutureLetters = useMemo<SealedFutureLetter[]>(() => {
    if (ritual2027.futureLetters && ritual2027.futureLetters.length > 0) {
      return ritual2027.futureLetters;
    }
    return ritual2027.futureLetter ? [ritual2027.futureLetter] : [];
  }, [ritual2027.futureLetters, ritual2027.futureLetter]);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(''), 2800);
  };

  const jarCounts = useMemo<Record<JarType, number>>(
    () => ({
      gratitude: memories.filter((m) => m.jarType === 'gratitude').length,
      reflection: memories.filter((m) => m.jarType === 'reflection').length,
    }),
    [memories],
  );

  // Apply active keepsake atmosphere (and .dark flag) cleanly on <html>
  useEffect(() => {
    applyAtmosphereToDocument(atmosphere);
  }, [atmosphere]);

  const handleAtmosphereChange = (
    nextId: AtmosphereId,
    originEl: HTMLElement | null = null,
  ) => {
    const def = getAtmosphereDef(nextId);
    transitionAtmosphere(nextId, originEl, (committedId) => {
      setAtmosphere(committedId);
      showToast(`${def.label} · ${def.tagline}`);
    });
  };

  // Remove any previously cached diary text (bodyLines) from saved scrapbook layout geometry
  useEffect(() => {
    stripBodyLinesFromStoredLayouts();
  }, []);

  // Listen to Firebase Auth state
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);

      if (!nextUser) {
        setMasterKey(null);
        setVaultConfig(null);
        setMemories([]);
        setSelectedMemory(null);
        setEditingMemory(null);
        setCurrentView('jars');
        setFailedDecryptCount(0);
        setScrapbookPages([]);
        setRitual2027({
          memorableIds: [],
          personalAchievements: '',
          personalLessons: '',
          futureLetter: null,
          firstsChecklist: { checkedDates: {}, customItems: [] },
        });
      }
    });
    return unsubscribe;
  }, []);

  // Load user profile & vault envelope after sign-in
  useEffect(() => {
    if (!authReady || !user) return;
    let active = true;
    setLoadingVaultMeta(true);

    Promise.all([ensureUserProfile(user.uid), fetchVaultConfig(user.uid)])
      .then(([profile, config]) => {
        if (!active) return;
        const saved = loadSavedAtmosphere();
        if (!saved || getAtmosphereDef(saved).mode !== profile.theme) {
          const fallback: AtmosphereId = profile.theme === 'dark' ? 'candlelight' : 'ivory';
          setAtmosphere(fallback);
          saveAtmosphere(fallback);
        }
        setVaultConfig(config);
      })
      .finally(() => {
        if (active) setLoadingVaultMeta(false);
      });

    return () => {
      active = false;
    };
  }, [authReady, user]);

  // Decrypt memories strictly in memory once masterKey is unlocked
  useEffect(() => {
    if (!user || !masterKey) return;
    let active = true;
    setLoadingMemories(true);

    fetchAndDecryptMemories(user.uid, masterKey)
      .then(({ memories: decrypted, failedCount }) => {
        if (!active) return;
        setMemories(decrypted);
        setFailedDecryptCount(failedCount);
      })
      .finally(() => {
        if (active) setLoadingMemories(false);
      });

    fetchEncryptedRitual(user.uid, masterKey, '2027')
      .then((loaded) => {
        if (!active || !loaded) return;
        setRitual2027({
          ...loaded,
          firstsChecklist: loaded.firstsChecklist ?? { checkedDates: {}, customItems: [] },
        });
      })
      .catch(() => {
        // Ignore if 2027 ritual doc has not been created yet
      });

    fetchAndDecryptScrapbookPages(user.uid, masterKey)
      .then((loadedPages) => {
        if (!active) return;
        setScrapbookPages(loadedPages);
      })
      .catch(() => {
        // Ignore if scrapbook collection is empty or rules haven't propagated yet
      });

    return () => {
      active = false;
    };
  }, [user, masterKey]);

  const navigate = (view: AppView) => {
    if (view !== 'pick') {
      setInitialPickMode(null);
    }
    if (view === 'scrapbook') {
      setScrapbookInitialTab('book');
    }
    setCurrentView(view);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openLetterView = () => {
    setScrapbookInitialTab('letter');
    setCurrentView('scrapbook');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const startPick = (mode: PickMode) => {
    setInitialPickMode(mode);
    setCurrentView('pick');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleStartDemo = () => {
    setDemoMode(true);
    setMemories(createDemoMemories());
    setScrapbookPages(createDemoScrapbookPages());
    setRitual2027(createDemoRitualPayload());
    setFailedDecryptCount(0);
    setCurrentView('jars');
    setQuotePopupOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleExitDemo = () => {
    setDemoMode(false);
    setMemories([]);
    setScrapbookPages([]);
    setSelectedMemory(null);
    setEditingMemory(null);
    setCurrentView('jars');
    setInitialPickMode(null);
    setRitual2027({
      memorableIds: [],
      personalAchievements: '',
      personalLessons: '',
      futureLetter: null,
      futureLetters: [],
      firstsChecklist: { checkedDates: {}, customItems: [] },
    });
  };

  const handleLockVault = () => {
    if (demoMode) {
      handleExitDemo();
      return;
    }
    setMasterKey(null);
    setMemories([]);
    setSelectedMemory(null);
    setEditingMemory(null);
    setCurrentView('jars');
  };

  const handleSignOut = async () => {
    handleLockVault();
    if (!demoMode) {
      await signOut(auth);
    }
  };

  const openAddModal = (jar: JarType = 'gratitude') => {
    setEditingMemory(null);
    setAddDefaultJar(jar);
    setAddModalOpen(true);
  };

  const handleSaveMemory = async (
    jarType: JarType,
    payload: MemoryPayload,
    editingId?: string,
  ) => {
    if (demoMode) {
      const now = Date.now();
      const memYear = Number(payload.memoryDate.slice(0, 4)) || new Date().getFullYear();
      if (editingId) {
        const existing = memories.find((m) => m.id === editingId);
        const updated: DecryptedMemory = {
          id: editingId,
          jarType,
          memoryYear: memYear,
          createdAtMs: existing?.createdAtMs ?? now,
          updatedAtMs: now,
          ...payload,
        };
        setMemories((prev) =>
          prev
            .map((m) => (m.id === editingId ? updated : m))
            .sort((a, b) => b.memoryDate.localeCompare(a.memoryDate) || b.createdAtMs - a.createdAtMs),
        );
        if (selectedMemory?.id === editingId) setSelectedMemory(updated);
        showToast('Memory updated in preview');
      } else {
        const created: DecryptedMemory = {
          id: `demo-mem-${now}`,
          jarType,
          memoryYear: memYear,
          createdAtMs: now,
          updatedAtMs: now,
          ...payload,
        };
        setMemories((prev) =>
          [created, ...prev].sort(
            (a, b) => b.memoryDate.localeCompare(a.memoryDate) || b.createdAtMs - a.createdAtMs,
          ),
        );
        setShakingJar(jarType);
        setRippleKeys((prev) => ({ ...prev, [jarType]: now }));
        window.setTimeout(() => setShakingJar(null), 1100);
      }
      return;
    }
    if (!user || !masterKey) return;
    if (editingId) {
      const existing = memories.find((m) => m.id === editingId);
      const updated = await updateEncryptedMemory(
        user.uid,
        masterKey,
        editingId,
        jarType,
        payload,
        existing?.createdAtMs ?? Date.now(),
      );
      setMemories((prev) =>
        prev
          .map((m) => (m.id === editingId ? updated : m))
          .sort((a, b) => b.memoryDate.localeCompare(a.memoryDate) || b.createdAtMs - a.createdAtMs),
      );
      if (selectedMemory?.id === editingId) {
        setSelectedMemory(updated);
      }
      showToast('Memory updated');
    } else {
      const created = await createEncryptedMemory(user.uid, masterKey, jarType, payload);
      setMemories((prev) =>
        [created, ...prev].sort(
          (a, b) => b.memoryDate.localeCompare(a.memoryDate) || b.createdAtMs - a.createdAtMs,
        ),
      );
      // Celebrate inside the destination jar on homepage when modal finishes
      setShakingJar(jarType);
      setRippleKeys((prev) => ({ ...prev, [jarType]: Date.now() }));
      window.setTimeout(() => setShakingJar(null), 1100);
    }
  };

  const handleMoveMemory = async (memory: DecryptedMemory, targetJar: JarType) => {
    if (demoMode) {
      const updated: DecryptedMemory = { ...memory, jarType: targetJar, updatedAtMs: Date.now() };
      setMemories((prev) => prev.map((m) => (m.id === memory.id ? updated : m)));
      setSelectedMemory(updated);
      showToast(`Moved to ${targetJar === 'gratitude' ? 'Gratitude' : 'Reflection'} Jar`);
      return;
    }
    if (!user || !masterKey) return;
    const updated = await updateEncryptedMemory(
      user.uid,
      masterKey,
      memory.id,
      targetJar,
      {
        title: memory.title,
        content: memory.content,
        memoryDate: memory.memoryDate,
        tags: memory.tags,
        memorable: memory.memorable,
      },
      memory.createdAtMs,
    );
    setMemories((prev) => prev.map((m) => (m.id === memory.id ? updated : m)));
    setSelectedMemory(updated);
    showToast(`Moved to ${targetJar === 'gratitude' ? 'Gratitude' : 'Reflection'} Jar`);
  };

  const handleToggleMemorable = async (memory: DecryptedMemory) => {
    if (demoMode) {
      const updated: DecryptedMemory = {
        ...memory,
        memorable: !memory.memorable,
        updatedAtMs: Date.now(),
      };
      setMemories((prev) => prev.map((m) => (m.id === memory.id ? updated : m)));
      if (selectedMemory?.id === memory.id) setSelectedMemory(updated);
      showToast(updated.memorable ? 'Saved in Keepsakes' : 'Removed from Keepsakes');
      return;
    }
    if (!user || !masterKey) return;
    const updated = await updateEncryptedMemory(
      user.uid,
      masterKey,
      memory.id,
      memory.jarType,
      {
        title: memory.title,
        content: memory.content,
        memoryDate: memory.memoryDate,
        tags: memory.tags,
        memorable: !memory.memorable,
      },
      memory.createdAtMs,
    );
    setMemories((prev) => prev.map((m) => (m.id === memory.id ? updated : m)));
    if (selectedMemory?.id === memory.id) {
      setSelectedMemory(updated);
    }
    showToast(updated.memorable ? 'Saved in Keepsakes' : 'Removed from Keepsakes');
  };

  const handleDeleteMemory = async (memory: DecryptedMemory) => {
    if (demoMode) {
      setMemories((prev) => prev.filter((m) => m.id !== memory.id));
      showToast('Memory removed in preview');
      return;
    }
    if (!user) return;
    await deleteEncryptedMemory(user.uid, memory.id);
    setMemories((prev) => prev.filter((m) => m.id !== memory.id));
    showToast('Memory removed');
  };

  const persistRitual2027Patch = async (patch: Partial<RitualPayload>) => {
    if (demoMode) {
      setRitual2027((prev) => ({
        ...prev,
        ...patch,
        lastRevisitedAt: new Date().toISOString(),
      }));
      return;
    }
    if (!user || !masterKey) return;
    const latest = (await fetchEncryptedRitual(user.uid, masterKey, '2027').catch(() => null)) ?? ritual2027;
    const merged: RitualPayload = {
      ...latest,
      ...patch,
      lastRevisitedAt: new Date().toISOString(),
    };
    await saveEncryptedRitual(user.uid, masterKey, '2027', merged);
    setRitual2027(merged);
  };

  const handleAddFutureLetter = async (letter: SealedFutureLetter) => {
    const next = [letter, ...normalizedFutureLetters];
    await persistRitual2027Patch({
      futureLetters: next,
      futureLetter: next[0] ?? null,
    });
    showToast(demoMode ? 'Letter sealed in preview' : 'Letter sealed safely');
  };

  const handleDeleteFutureLetter = async (letter: SealedFutureLetter) => {
    const next = normalizedFutureLetters.filter(
      (l) => (l.id && letter.id ? l.id !== letter.id : l.sealedAtIso !== letter.sealedAtIso),
    );
    await persistRitual2027Patch({
      futureLetters: next,
      futureLetter: next[0] ?? null,
    });
    showToast('Envelope removed');
  };

  const todayLocalIso = (() => {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  })();

  const todayPickedIds = useMemo(() => {
    const log = ritual2027.dailyPicks;
    if (!log || log.dateIso !== todayLocalIso || !Array.isArray(log.memoryIds)) return [];
    return log.memoryIds.slice(0, 2);
  }, [ritual2027.dailyPicks, todayLocalIso]);

  const handleRecordDailyPick = async (memoryId: string) => {
    const existing =
      ritual2027.dailyPicks?.dateIso === todayLocalIso &&
      Array.isArray(ritual2027.dailyPicks.memoryIds)
        ? ritual2027.dailyPicks.memoryIds
        : [];
    const nextIds = existing.includes(memoryId)
      ? existing.slice(0, 2)
      : [...existing, memoryId].slice(0, 2);
    const nextLog = { dateIso: todayLocalIso, memoryIds: nextIds };
    setRitual2027((prev) => ({ ...prev, dailyPicks: nextLog }));
    await persistRitual2027Patch({ dailyPicks: nextLog });
  };

  const handleUpdateFirsts = async (next: FirstsChecklistState) => {
    setRitual2027((prev) => ({ ...prev, firstsChecklist: next }));
    await persistRitual2027Patch({ firstsChecklist: next });
  };

  const handleUpdateJournals = async (next: JournalBook[]) => {
    setRitual2027((prev) => ({ ...prev, journals: next }));
    await persistRitual2027Patch({ journals: next });
  };

  const handleSaveScrapbookPage = async (
    pageId: string | null,
    payload: ScrapbookPagePayload,
    existingCreatedAtMs?: number,
  ): Promise<DecryptedScrapbookPage> => {
    if (demoMode) {
      const now = Date.now();
      const id = pageId ?? `demo-page-${now}`;
      const saved: DecryptedScrapbookPage = {
        ...payload,
        id,
        createdAtMs: existingCreatedAtMs ?? now,
        updatedAtMs: now,
      };
      setScrapbookPages((prev) => {
        const filtered = prev.filter((p) => p.id !== saved.id);
        return [saved, ...filtered].sort((a, b) => b.updatedAtMs - a.updatedAtMs);
      });
      return saved;
    }
    if (!user || !masterKey) {
      throw new Error('Vault is locked.');
    }
    const saved = await saveEncryptedScrapbookPage(
      user.uid,
      masterKey,
      pageId,
      payload,
      existingCreatedAtMs,
    );
    setScrapbookPages((prev) => {
      const filtered = prev.filter((p) => p.id !== saved.id);
      return [saved, ...filtered].sort((a, b) => b.updatedAtMs - a.updatedAtMs);
    });
    return saved;
  };

  const handleDeleteScrapbookPage = async (pageId: string) => {
    if (demoMode) {
      setScrapbookPages((prev) => prev.filter((p) => p.id !== pageId));
      showToast('Scrapbook page removed in preview');
      return;
    }
    if (!user) return;
    await deleteEncryptedScrapbookPage(user.uid, pageId);
    setScrapbookPages((prev) => prev.filter((p) => p.id !== pageId));
    showToast('Scrapbook page removed');
  };

  if (!authReady || (user && loadingVaultMeta)) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#faf6ef] dark:bg-[#1c1815]">
        <div className="text-center space-y-2">
          <p className="font-serif italic text-3xl text-[#26211c] dark:text-[#f1ebe1]">
            little things, kept close
          </p>
          <p className="text-xs text-[#655d54] dark:text-[#aba195]">Preparing your keepsake…</p>
        </div>
      </div>
    );
  }

  if (!demoMode && !user) {
    return <AuthPage onStartDemo={handleStartDemo} />;
  }

  if (!demoMode && (!user || !masterKey || !vaultConfig)) {
    return (
      <VaultGatePage
        userId={user!.uid}
        userEmail={user!.email}
        vaultConfig={vaultConfig}
        onUnlocked={(key, config) => {
          setVaultConfig(config);
          setMasterKey(key);
        }}
        onSignOut={handleSignOut}
      />
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      {demoMode && (
        <div className="bg-[#faf2de] dark:bg-[#2a2319] border-b border-[#b0893b]/25 px-4 sm:px-8 py-2 text-xs text-[#6e5118] dark:text-[#e7c97e]">
          <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-2">
            <span>
              Live preview mode · Exploring with sample entries (nothing is saved to the cloud).
            </span>
            <button
              type="button"
              onClick={handleExitDemo}
              className="px-3.5 py-1 rounded-full bg-[#26211c] text-[#faf6ef] dark:bg-[#e7c97e] dark:text-[#161311] font-medium hover:opacity-90 transition-opacity cursor-pointer whitespace-nowrap"
            >
              Create private account
            </button>
          </div>
        </div>
      )}
      <Header
        currentView={currentView}
        atmosphere={atmosphere}
        onAtmosphereChange={handleAtmosphereChange}
        onNavigate={navigate}
        onAddMemory={() => openAddModal(currentView === 'jar-detail' ? activeJar : 'gratitude')}
      />

      {failedDecryptCount > 0 && (
        <div className="bg-[#f5efe4] dark:bg-[#2a241f] border-b border-[#b0893b]/20 px-5 py-2.5 text-center text-xs text-[#655d54] dark:text-[#d5cdc1]">
          {failedDecryptCount} saved{' '}
          {failedDecryptCount === 1 ? 'note could' : 'notes could'} not be decrypted with the current
          key.
        </div>
      )}

      <div className="flex-1">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={loadingMemories ? 'loading-memories' : currentView}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
          >
        {loadingMemories ? (
          <div className="py-28 text-center space-y-2">
            <p className="font-serif italic text-2xl text-[#26211c] dark:text-[#f1ebe1]">
              Decrypting your jars locally…
            </p>
          </div>
        ) : currentView === 'jars' ? (
          <HomePage
            memories={memories}
            shakingJar={shakingJar}
            rippleKeys={rippleKeys}
            hasFutureLetter={normalizedFutureLetters.length > 0}
            onAddMemory={openAddModal}
            onNavigate={navigate}
            onOpenLetter={openLetterView}
            onOpenQuote={() => setQuotePopupOpen(true)}
          />
        ) : currentView === 'pick' ? (
          <PickChitPage
            memories={memories}
            initialMode={initialPickMode}
            todayPickedIds={todayPickedIds}
            onRecordPick={handleRecordDailyPick}
            onAddMemory={openAddModal}
            onEditMemory={(mem) => {
              setEditingMemory(mem);
              setAddDefaultJar(mem.jarType);
              setAddModalOpen(true);
            }}
            onToggleFavourite={handleToggleMemorable}
            onDeleteMemory={handleDeleteMemory}
            onBack={() => navigate('jars')}
          />
        ) : currentView === 'scrapbook' ? (
          <ScrapbookPage
            pages={scrapbookPages}
            journals={ritual2027.journals ?? []}
            futureLetters={normalizedFutureLetters}
            firstsChecklist={ritual2027.firstsChecklist ?? { checkedDates: {}, customItems: [] }}
            initialTab={scrapbookInitialTab}
            onSavePage={handleSaveScrapbookPage}
            onDeletePage={handleDeleteScrapbookPage}
            onUpdateJournals={handleUpdateJournals}
            onAddFutureLetter={handleAddFutureLetter}
            onDeleteFutureLetter={handleDeleteFutureLetter}
            onUpdateFirsts={handleUpdateFirsts}
          />
        ) : currentView === 'jar-detail' ? (
          <JarDetailPage
            jarType={activeJar}
            memories={memories}
            onBack={() => navigate('jars')}
            onAddMemory={openAddModal}
            onSelectMemory={setSelectedMemory}
          />
        ) : currentView === 'memories' ? (
          <MyMemoriesPage
            memories={memories}
            onAddMemory={openAddModal}
            onStartPick={startPick}
            onNavigate={navigate}
          />
        ) : currentView === 'firsts' ? (
          <MyFirstsPage
            checklist={ritual2027.firstsChecklist ?? { checkedDates: {}, customItems: [] }}
            year={2027}
            onChange={handleUpdateFirsts}
          />
        ) : currentView === 'ritual' ? (
          <RitualPage
            userId={user?.uid}
            masterKey={masterKey}
            memories={memories}
            futureLetters={normalizedFutureLetters}
            onAddFutureLetter={handleAddFutureLetter}
            onDeleteFutureLetter={handleDeleteFutureLetter}
            onToggleMemorable={handleToggleMemorable}
            onStartPick={startPick}
            onAddMemory={openAddModal}
          />
        ) : demoMode || !user || !masterKey || !vaultConfig ? (
          <main className="max-w-2xl mx-auto px-5 sm:px-8 py-16 text-center space-y-6">
            <div className="rounded-3xl p-8 sm:p-10 stationery-card border border-[#b0893b]/24 dark:border-[#e7c97e]/20 space-y-4">
              <p className="text-xs text-[#9e7830] dark:text-[#e7c97e] font-medium">
                Live preview mode
              </p>
              <h1 className="font-serif text-4xl font-normal text-[#26211c] dark:text-[#f1ebe1]">
                Your private encrypted vault
              </h1>
              <p className="text-sm leading-relaxed text-[#655d54] dark:text-[#aba195] max-w-md mx-auto">
                Account settings, appearance, recovery keys, and full AES-256-GCM encryption unlock
                once you create your own private account.
              </p>
              <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={(e) =>
                    handleAtmosphereChange(getNextAtmosphere(atmosphere), e.currentTarget)
                  }
                  className="px-5 py-2.5 text-xs font-medium rounded-full border border-[#26211c]/16 dark:border-[#f1ebe1]/18 text-[#26211c] dark:text-[#f1ebe1] hover:bg-[#26211c]/5 cursor-pointer"
                >
                  Try next atmosphere
                </button>
                <button
                  type="button"
                  onClick={handleExitDemo}
                  className="px-6 py-2.5 text-xs font-medium rounded-full bg-[#26211c] text-[#faf6ef] dark:bg-[#e7c97e] dark:text-[#161311] hover:opacity-90 cursor-pointer"
                >
                  Create private account
                </button>
              </div>
            </div>
          </main>
        ) : (
          <SettingsPage
            user={user}
            masterKey={masterKey}
            vaultConfig={vaultConfig}
            memories={memories}
            scrapbookPages={scrapbookPages}
            theme={theme}
            atmosphere={atmosphere}
            onAtmosphereChange={handleAtmosphereChange}
            onVaultConfigUpdate={setVaultConfig}
            onDeleteMemory={handleDeleteMemory}
            onLockVault={handleLockVault}
            onSignOut={handleSignOut}
          />
        )}
          </motion.div>
        </AnimatePresence>
      </div>

      <footer className="mt-12 border-t border-[#26211c]/8 dark:border-[#f1ebe1]/8 py-7 px-5 sm:px-8">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#655d54] dark:text-[#aba195]">
          <span className="inline-flex items-center gap-2 font-serif italic text-base text-[#26211c] dark:text-[#f1ebe1]">
            <BrandLogo className="w-6 h-6 shrink-0" />
            <span>little things, kept close</span>
          </span>
          <div className="flex flex-col sm:items-end items-center gap-1 text-center sm:text-right">
            <span>End-to-end encrypted in your browser · Kept quietly for you</span>
            <span className="text-[11px] opacity-85">
              © {new Date().getFullYear()} Little Things, Kept Close. All rights reserved.
            </span>
          </div>
        </div>
      </footer>

      <AddMemoryModal
        open={addModalOpen}
        defaultJarType={addDefaultJar}
        editingMemory={editingMemory}
        jarCounts={jarCounts}
        onClose={() => {
          setAddModalOpen(false);
          setEditingMemory(null);
        }}
        onSave={handleSaveMemory}
      />

      <MemoryDetailModal
        memory={selectedMemory}
        onClose={() => setSelectedMemory(null)}
        onEdit={(mem) => {
          setSelectedMemory(null);
          setEditingMemory(mem);
          setAddDefaultJar(mem.jarType);
          setAddModalOpen(true);
        }}
        onMove={handleMoveMemory}
        onToggleMemorable={handleToggleMemorable}
        onDelete={handleDeleteMemory}
      />

      <QuotePopupModal
        open={quotePopupOpen}
        onClose={() => setQuotePopupOpen(false)}
      />

      <AnimatePresence>
        {toast && (
          <motion.div
            key="status-toast"
            role="status"
            initial={{ opacity: 0, y: 12, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.96 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 px-5 py-2.5 rounded-full text-xs font-medium bg-[#26211c] text-[#faf6ef] dark:bg-[#e7c97e] dark:text-[#161311] shadow-lg whitespace-nowrap max-w-[calc(100vw-2rem)] truncate"
          >
            {toast}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <ErrorBoundary>
        <AppShell />
      </ErrorBoundary>
    </MotionConfig>
  );
}
