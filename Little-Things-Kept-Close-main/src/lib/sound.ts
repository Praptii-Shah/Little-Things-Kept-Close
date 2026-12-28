const SOUND_STORAGE_KEY = 'ltk_chime_enabled';

export function isSoundEnabled(): boolean {
  try {
    const val = window.localStorage.getItem(SOUND_STORAGE_KEY);
    return val === null ? true : val === '1';
  } catch {
    return true;
  }
}

export function setSoundEnabled(enabled: boolean): void {
  try {
    window.localStorage.setItem(SOUND_STORAGE_KEY, enabled ? '1' : '0');
  } catch {
    // Ignore storage quota or private-mode restrictions
  }
}

let sharedCtx: AudioContext | null = null;

function ensureAudioContext(): AudioContext | null {
  try {
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!sharedCtx) {
      sharedCtx = new AudioCtx();
    }
    return sharedCtx;
  } catch {
    return null;
  }
}

/**
 * Call synchronously inside a user click/pointer gesture so deferred sounds
 * inside animations (like unfolding a chit) are never blocked by autoplay rules.
 */
export function unlockAudio(): void {
  if (!isSoundEnabled()) return;
  const ctx = ensureAudioContext();
  if (!ctx) return;
  if (ctx.state === 'suspended') {
    void ctx.resume().catch(() => {});
  }
  try {
    // Tiny silent tick inside the user gesture reliably unlocks Web Audio on Safari/Chrome
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    gain.gain.value = 0.0001;
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(ctx.currentTime);
    osc.stop(ctx.currentTime + 0.01);
  } catch {
    // Ignore unlock failures
  }
}

function withReadyContext(fn: (ctx: AudioContext) => void): void {
  if (!isSoundEnabled()) return;
  const ctx = ensureAudioContext();
  if (!ctx) return;
  if (ctx.state === 'suspended') {
    ctx
      .resume()
      .then(() => {
        try {
          fn(ctx);
        } catch {
          // Optional enhancement
        }
      })
      .catch(() => {});
    return;
  }
  try {
    fn(ctx);
  } catch {
    // Optional enhancement
  }
}

/**
 * Delicate glass-jar chime played when a folded chit settles inside a jar.
 */
export function playGlassChime(jarType: 'gratitude' | 'reflection' = 'gratitude'): void {
  withReadyContext((ctx) => {
    const now = ctx.currentTime + 0.01;
    // Warm sunlit bell for Gratitude, soft moonlit lavender bell chord for Reflection
    const notes =
      jarType === 'gratitude'
        ? [
            { freq: 880, offset: 0, peak: 0.11, dur: 1.3 },
            { freq: 1318.5, offset: 0.09, peak: 0.075, dur: 1.45 },
          ]
        : [
            { freq: 523.25, offset: 0, peak: 0.1, dur: 1.5 },
            { freq: 659.25, offset: 0.1, peak: 0.085, dur: 1.55 },
            { freq: 783.99, offset: 0.2, peak: 0.065, dur: 1.65 },
          ];

    notes.forEach(({ freq, offset, peak, dur }) => {
      const osc = ctx.createOscillator();
      const harmonic = ctx.createOscillator();
      const gain = ctx.createGain();
      const harmonicGain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + offset);
      harmonic.type = 'triangle';
      harmonic.frequency.setValueAtTime(freq * 2, now + offset);

      gain.gain.setValueAtTime(0.0001, now + offset);
      gain.gain.exponentialRampToValueAtTime(peak, now + offset + 0.028);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + offset + dur);

      harmonicGain.gain.setValueAtTime(0.0001, now + offset);
      harmonicGain.gain.exponentialRampToValueAtTime(peak * 0.22, now + offset + 0.02);
      harmonicGain.gain.exponentialRampToValueAtTime(0.0001, now + offset + dur * 0.55);

      osc.connect(gain);
      harmonic.connect(harmonicGain);
      harmonicGain.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now + offset);
      harmonic.start(now + offset);
      osc.stop(now + offset + dur + 0.05);
      harmonic.stop(now + offset + dur * 0.6 + 0.05);
    });
  });
}

/**
 * Crisp, warm paper-unfold whisper played when unfolding a chit from either jar.
 */
export function playPaperRustle(): void {
  withReadyContext((ctx) => {
    const duration = 0.34;
    const sampleRate = ctx.sampleRate;
    const length = Math.floor(sampleRate * duration);
    const buffer = ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      const env = Math.sin((i / length) * Math.PI);
      data[i] = (Math.random() * 2 - 1) * env;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1100, ctx.currentTime);
    filter.frequency.exponentialRampToValueAtTime(2400, ctx.currentTime + duration * 0.7);
    filter.Q.value = 0.85;

    const gain = ctx.createGain();
    const now = ctx.currentTime + 0.01;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.13, now + 0.055);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(now);
  });
}

/**
 * Combined delicate chit-opening sound: soft paper rustle paired with a
 * jar-matched chime (warm golden sparkle for Gratitude, dreamy moonlit chord for Reflection).
 */
export function playChitOpenSound(jarType: 'gratitude' | 'reflection'): void {
  playPaperRustle();
  window.setTimeout(() => {
    playGlassChime(jarType);
  }, 70);
}

/**
 * Soft cork pop when opening a jar to reach inside.
 */
export function playCorkPop(): void {
  withReadyContext((ctx) => {
    const now = ctx.currentTime + 0.01;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(260, now);
    osc.frequency.exponentialRampToValueAtTime(620, now + 0.065);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.12, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.095);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.11);
  });
}
