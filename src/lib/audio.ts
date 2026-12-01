/**
 * Number playback engine.
 *
 * Primary source: pre-generated Piper (AI) MP3s in `public/audio/{lang}/{voice}/`
 * — exactly the decomposition returned by `CONTENT[lang].parts(value)`:
 *   • single clip  → `<audio>` element (browser HTTP cache keeps it local)
 *   • multi clip   → Web Audio buffer chain, gapless concatenation
 * Fallback: `speechSynthesis` system voice (also the explicit "system" choice).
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

export function numberAudioUrl(lang: string, voice: string, part: string): string {
  return `/audio/${lang}/${voice}/${part}.mp3`;
}

/* ------------------------------------------------------------------ *
 *  State
 * ------------------------------------------------------------------ */

let htmlAudio: HTMLAudioElement | null = null;
let ctx: AudioContext | null = null;
const bufferCache = new Map<string, AudioBuffer>();
let activeSources: AudioBufferSourceNode[] = [];
let endTimer: ReturnType<typeof setTimeout> | null = null;

function clearTimers(): void {
  if (endTimer !== null) {
    clearTimeout(endTimer);
    endTimer = null;
  }
}

/** Stop everything currently playing. Safe to call repeatedly. */
export function stopNumberAudio(): void {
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
    const Ctor: typeof AudioContext =
      window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    ctx = new Ctor();
  }
  return ctx;
}

/* ------------------------------------------------------------------ *
 *  Fallback: system voice
 * ------------------------------------------------------------------ */

function speakFallback(lang: keyof typeof CONTENT | string, value: number, opts: PlayNumberOptions): void {
  const content = CONTENT[lang as 'ru' | 'en'];
  opts.onFallback?.();
  speakText(content.word(value), content.speechLang, {
    rate: clampRate(opts.rate),
    onEnd: opts.onEnd,
    onError: opts.onError,
  });
}

/* ------------------------------------------------------------------ *
 *  Public API
 * ------------------------------------------------------------------ */

/**
 * Play a number with the selected voice. Returns immediately.
 * Always resolves to *some* audible output (AI clip or system speech)
 * unless both mechanisms fail — then `onError` fires.
 */
export function playNumber(
  lang: 'ru' | 'en',
  value: number,
  opts: PlayNumberOptions = {},
): void {
  stopNumberAudio();
  cancelSpeech();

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
    playSingle(urls[0], rate, lang, value, opts);
    return;
  }

  playChain(urls, rate)
    .then((totalMs) => {
      opts.onStart?.();
      endTimer = setTimeout(() => {
        endTimer = null;
        opts.onEnd?.();
      }, totalMs + 80);
    })
    .catch(() => {
      // Any missing clip → speak the whole number instead.
      opts.onStart?.();
      speakFallback(lang, value, opts);
    });
}

function playSingle(
  url: string,
  rate: number,
  lang: 'ru' | 'en',
  value: number,
  opts: PlayNumberOptions,
): void {
  const el = new Audio(url);
  htmlAudio = el;
  el.playbackRate = rate;
  let started = false;

  el.onplay = () => {
    started = true;
    opts.onStart?.();
  };
  el.onended = () => {
    if (htmlAudio === el) htmlAudio = null;
    opts.onEnd?.();
  };
  el.onerror = () => {
    if (htmlAudio === el) htmlAudio = null;
    if (!started) {
      opts.onStart?.();
      speakFallback(lang, value, opts);
    } else {
      opts.onError?.();
    }
  };

  el.play().catch(() => {
    // Autoplay blocked or file missing.
    if (htmlAudio === el) htmlAudio = null;
    opts.onStart?.();
    speakFallback(lang, value, opts);
  });
}

/** Gapless concatenation of several clips via Web Audio scheduling. */
async function playChain(urls: string[], rate: number): Promise<number> {
  const audioCtx = ensureCtx();
  if (audioCtx.state === 'suspended') {
    try {
      await audioCtx.resume();
    } catch {
      /* ignore — resume may still succeed on next gesture */
    }
  }

  const buffers: AudioBuffer[] = [];
  for (const u of urls) {
    buffers.push(await loadBuffer(u)); // throws → caller falls back
  }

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
  const audioCtx = ensureCtx();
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
