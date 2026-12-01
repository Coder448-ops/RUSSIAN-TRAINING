/* Russian text-to-speech + speech recognition helpers. */

let voiceCache: SpeechSynthesisVoice[] = [];
let voicesReady = false;

function loadVoices(): SpeechSynthesisVoice[] {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return [];
  const voices = window.speechSynthesis.getVoices();
  if (voices.length) {
    voiceCache = voices;
    voicesReady = true;
  }
  return voiceCache;
}

if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  loadVoices();
  window.speechSynthesis.onvoiceschanged = () => loadVoices();
}

export function getRussianVoice(): SpeechSynthesisVoice | null {
  const voices = loadVoices();
  return (
    voices.find((v) => v.lang === 'ru-RU') ||
    voices.find((v) => v.lang?.toLowerCase().startsWith('ru')) ||
    null
  );
}

export function ttsSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

export interface SpeakOptions {
  rate?: number;
  pitch?: number;
  onStart?: () => void;
  onEnd?: () => void;
}

let speaking = false;
export function isSpeaking(): boolean {
  return speaking;
}

/** Speaks a whole Russian number/phrase using ru-RU when available. */
export function speakRussian(text: string, opts: SpeakOptions = {}): boolean {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return false;
  if (!text) return false;
  try {
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'ru-RU';
    const v = getRussianVoice();
    if (v) u.voice = v;
    u.rate = opts.rate ?? 0.85;
    u.pitch = opts.pitch ?? 1;
    u.onstart = () => {
      speaking = true;
      opts.onStart?.();
    };
    u.onend = () => {
      speaking = false;
      opts.onEnd?.();
    };
    u.onerror = () => {
      speaking = false;
    };
    window.speechSynthesis.speak(u);
    return true;
  } catch {
    return false;
  }
}

export function cancelSpeech(): void {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
    speaking = false;
  }
}

/* ------------------------------------------------------------------ *
 *  Speech recognition (microphone)
 * ------------------------------------------------------------------ */

export interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onresult: ((event: any) => void) | null;
  onerror: ((event: any) => void) | null;
  onend: ((event: any) => void) | null;
}

export function getSpeechRecognitionCtor(): any | null {
  if (typeof window === 'undefined') return null;
  const w = window as any;
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}

export function speechRecognitionSupported(): boolean {
  return getSpeechRecognitionCtor() !== null;
}

export function normalize(s: string): string {
  return s
    .toLowerCase()
    .replace(/ё/g, 'е')
    .replace(/[^a-zа-я0-9 ]/gi, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Loose similarity for comparing two Russian phrases. */
export function isCloseMatch(a: string, b: string, threshold = 0.7): boolean {
  const na = normalize(a);
  const nb = normalize(b);
  if (!na || !nb) return false;
  if (na === nb) return true;
  const distance = levenshtein(na, nb);
  const maxLen = Math.max(na.length, nb.length);
  return 1 - distance / maxLen >= threshold;
}

function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;
  const dp = Array.from({ length: m + 1 }, (_, i) => [i, ...Array(n).fill(0)]);
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
    }
  }
  return dp[m][n];
}
