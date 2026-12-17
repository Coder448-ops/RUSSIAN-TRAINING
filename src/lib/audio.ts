/**
 * Number playback engine.
 *
 * Primary source: pre-generated Piper (AI) MP3s in `public/audio/{lang}/{voice}/`
 * — exactly the decomposition returned by `CONTENT[lang].parts(value)`:
 *   • single clip  → `<audio>` element (browser HTTP cache keeps it local)
 *   • multi clip   → Web Audio buffer chain, gapless concatenation
 * Fallback: `speechSynthesis` system voice (also the explicit "system" choice).
 *
 * Hardening (bug fixes):
 *   • `playToken` invalidates in-flight loads/schedulers so a stopped
 *     playback can never start late and talk over the next question.
 *   • A suspended AudioContext can no longer hang playback forever:
 *     `resume()` races a timeout and a non-running context falls back to
 *     system speech instead of going silent.
 *   • Media-element error paths are guarded so the fallback fires exactly
 *     once, and `stopNumberAudio()` also cancels any system-speech fallback.
 */

import { CONTENT, resolveVoice } from './content';
import { cancelSpeech, speakText } from './speech';

export interface PlayNumberOptions {
  /** Stored voice id; resolved per language ('system' = browser voice) */
  voice?: string;
  /** Playback speed 0.5–1.5 */
  rate?: number;
  onStart?: () => void;
  onEnd?: () => void;
  /** Fired when playback failed entirely (rare) */
  onError?: () => void;
  /** Fired when we fell back to speechSynthesis (missing clip / blocked autoplay) */
  onFallback?: () => void;
}

const clampRate = (r: number | undefined): number =>
  r && r >= 0.5 && r <= 1.5 ? r : 1;

const BASE_URL: string =
  (typeof import.meta !== 'undefined' &&
    (import.meta as unknown as { env?: { BASE_URL?: string } }).env?.BASE_URL) ||
  '/';

export function numberAudioUrl(lang: string, voice: string, part: string): string {
  const prefix = BASE_URL.endsWith('/') ? BASE_URL : `${BASE_URL}/`;
  return `${prefix}audio/${lang}/${voice}/${part}.mp3`;
}

/* ------------------------------------------------------------------ *
 *  State
 * ------------------------------------------------------------------ */

let htmlAudio: HTMLAudioElement | null = null;
let ctx: AudioContext | null = null;
const bufferCache = new Map<string, AudioBuffer>();
let activeSources: AudioBufferSourceNode[] = [];
let endTimer: ReturnType<typeof setTimeout> | null = null;

/**
 * Monotonic playback generation. Bumped by every stop/play so async work
 * started for an older request can detect it has been superseded.
 */
let playToken = 0;

/** Thrown when async playback work was superseded — must be silent. */
class StaleAbort extends Error {
  constructor() {
    super('playback superseded');
    this.name = 'StaleAbort';
  }
}

function clearTimers(): void {
  if (endTimer !== null) {
    clearTimeout(endTimer);
    endTimer = null;
  }
}

/** Stop everything currently playing (AI clips AND system-speech fallback). */
export function stopNumberAudio(): void {
  playToken++;
  clearTimers();
  if (htmlAudio) {
    try {
      // Detach handlers first so stopping can't fire stale events
      // into the next question's callbacks.
      htmlAudio.onplay = null;
      htmlAudio.onended = null;
      htmlAudio.onerror = null;
      htmlAudio.pause();
      htmlAudio.src = '';
    } catch {
      /* ignore */
    }
    htmlAudio = null;
  }
  for (const s of activeSources) {
    try {
      s.stop();
    } catch {
      /* already stopped */
    }
  }
  activeSources = [];
  // A fallback spoken for the previous number must not keep talking
  // over the next question (e.g. listen → recognize transitions).
  cancelSpeech();
}

/* ------------------------------------------------------------------ *
 *  Buffer loading (cached in memory + HTTP cache)
 * ------------------------------------------------------------------ */

async function loadBuffer(url: string): Promise<AudioBuffer> {
  const cached = bufferCache.get(url);
  if (cached) return cached;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`audio fetch failed: ${res.status} ${url}`);
  const raw = await res.arrayBuffer();
  const audioCtx = ensureCtx();
  const buf = await audioCtx.decodeAudioData(raw);
  bufferCache.set(url, buf);
  return buf;
}

function ensureCtx(): AudioContext {
  if (!ctx) {
    const Ctor: typeof AudioContext | undefined =
      typeof window !== 'undefined'
        ? window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
        : undefined;
    if (!Ctor) throw new Error('Web Audio unavailable');
    ctx = new Ctor();
  }
  return ctx;
}

/** Max time to wait for AudioContext.resume() before treating it as blocked. */
const RESUME_TIMEOUT_MS = 600;

async function ensureRunning(audioCtx: AudioContext): Promise<void> {
  if (audioCtx.state === 'running') return;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error('audio context resume timed out')), RESUME_TIMEOUT_MS);
  });
  try {
    await Promise.race([audioCtx.resume(), timeout]);
  } finally {
    if (timer !== undefined) clearTimeout(timer);
  }
  // A context outside a user gesture can stay 'suspended' even after a
  // resolved resume() — never let playback hang silently in that state.
  // (state read via helper: TS can't see mutations through resume().)
  const stateNow = (): AudioContextState => audioCtx.state;
  if (stateNow() !== 'running') {
    throw new Error(`audio context blocked (${stateNow()})`);
  }
}

/* ------------------------------------------------------------------ *
 *  Fallback: system voice
 * ------------------------------------------------------------------ */

function speakFallback(lang: string, value: number, opts: PlayNumberOptions): void {
  const content = CONTENT[lang as 'ru' | 'en'];
  const text = content.word(value);
  if (!text) {
    // Nothing sensible to speak (invalid value) — report failure.
    opts.onError?.();
    return;
  }
  opts.onFallback?.();
  const ok = speakText(text, content.speechLang, {
    rate: clampRate(opts.rate),
    onEnd: opts.onEnd,
    onError: opts.onError,
  });
  // speakText only wires its callbacks when it actually accepted the text;
  // if the system voice is unavailable, surface the failure.
  if (!ok) opts.onError?.();
}

/* ------------------------------------------------------------------ *
 *  Public API
 * ------------------------------------------------------------------ */

/**
 * Play a number with the selected voice. Returns immediately.
 * Always produces *some* audible output (AI clip or system speech)
 * unless both mechanisms fail — then `onError` fires.
 */
export function playNumber(
  lang: 'ru' | 'en',
  value: number,
  opts: PlayNumberOptions = {},
): void {
  stopNumberAudio(); // bumps playToken, clears timers, cancels speech
  const token = playToken;

  const content = CONTENT[lang];
  const voice = resolveVoice(lang, opts.voice);
  const rate = clampRate(opts.rate);

  if (voice === 'system') {
    opts.onStart?.();
    speakFallback(lang, value, opts);
    return;
  }

  const parts = content.parts(value);
  if (parts.length === 0) {
    opts.onStart?.();
    speakFallback(lang, value, opts);
    return;
  }

  const urls = parts.map((p) => numberAudioUrl(lang, voice, p));

  if (urls.length === 1) {
    playSingle(urls[0], rate, lang, value, opts, token);
    return;
  }

  playChain(urls, rate, token)
    .then((totalMs) => {
      if (token !== playToken) return; // superseded while resolving
      opts.onStart?.();
      endTimer = setTimeout(() => {
        endTimer = null;
        if (token !== playToken) return;
        opts.onEnd?.();
      }, totalMs + 80);
    })
    .catch((err: unknown) => {
      if (err instanceof StaleAbort || token !== playToken) return; // silent
      // Missing clip / blocked context → speak the whole number instead.
      opts.onStart?.();
      speakFallback(lang, value, opts);
    });
}

function playSingle(
  url: string,
  rate: number,
  lang: string,
  value: number,
  opts: PlayNumberOptions,
  token: number,
): void {
  const el = new Audio(url);
  htmlAudio = el;
  el.playbackRate = rate;
  let started = false;
  let fallbackFired = false;

  const alive = (): boolean => token === playToken;

  // Exactly one fallback per attempt, never after a stop.
  const fallbackOnce = (): void => {
    if (fallbackFired || !alive()) return;
    fallbackFired = true;
    if (!started) {
      started = true;
      opts.onStart?.();
    }
    speakFallback(lang, value, opts);
  };

  el.onplay = () => {
    if (!alive()) return;
    started = true;
    opts.onStart?.();
  };
  el.onended = () => {
    if (!alive()) return;
    if (htmlAudio === el) htmlAudio = null;
    opts.onEnd?.();
  };
  el.onerror = () => {
    if (htmlAudio === el) htmlAudio = null;
    if (!alive()) return;
    // Network/format error before or during playback → guarantee audio.
    fallbackOnce();
  };

  el.play().catch(() => {
    // Autoplay blocked or file missing.
    if (htmlAudio === el) htmlAudio = null;
    if (!alive()) return;
    fallbackOnce();
  });
}

/** Gapless concatenation of several clips via Web Audio scheduling. */
async function playChain(urls: string[], rate: number, token: number): Promise<number> {
  const audioCtx = ensureCtx();

  // Never hang on a suspended context (no user gesture yet).
  await ensureRunning(audioCtx);

  const buffers: AudioBuffer[] = [];
  for (const u of urls) {
    if (token !== playToken) throw new StaleAbort();
    buffers.push(await loadBuffer(u)); // throws → caller falls back
  }
  if (token !== playToken) throw new StaleAbort();
  if (audioCtx.state !== 'running') throw new Error('audio context not running');

  // Stop any previous chain before scheduling a new one.
  for (const s of activeSources) {
    try {
      s.stop();
    } catch {
      /* ignore */
    }
  }
  activeSources = [];

  let t = audioCtx.currentTime + 0.04;
  for (const b of buffers) {
    const src = audioCtx.createBufferSource();
    src.buffer = b;
    src.playbackRate.value = rate;
    src.connect(audioCtx.destination);
    src.start(t);
    activeSources.push(src);
    t += b.duration / rate;
  }
  const totalMs = (t - audioCtx.currentTime - 0.04) * 1000;
  return totalMs;
}

/** Warm the buffer cache for a value (optional optimization). */
export function preloadNumberAudio(lang: 'ru' | 'en', value: number, voice?: string): void {
  const v = resolveVoice(lang, voice);
  if (v === 'system') return;
  const parts = CONTENT[lang].parts(value);
  if (parts.length < 2) return; // single files rely on HTTP cache via <audio>
  let audioCtx: AudioContext;
  try {
    audioCtx = ensureCtx();
  } catch {
    return;
  }
  for (const p of parts) {
    const url = numberAudioUrl(lang, v, p);
    if (bufferCache.has(url)) continue;
    fetch(url)
      .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status)))))
      .then((raw) => audioCtx.decodeAudioData(raw))
      .then((buf) => bufferCache.set(url, buf))
      .catch(() => undefined);
  }
}
