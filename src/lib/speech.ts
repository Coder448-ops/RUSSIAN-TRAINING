/* Speech helpers: system TTS (speechSynthesis) for Russian and English. */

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

function findVoice(langTag: string): SpeechSynthesisVoice | null {
  const voices = loadVoices();
  if (!voices.length) return null;
  const exact = voices.find((v) => v.lang === langTag);
  if (exact) return exact;
  const loose = voices.find((v) => v.lang?.toLowerCase().startsWith(langTag.slice(0, 2)));
  return loose || null;
}

export function getRussianVoice(): SpeechSynthesisVoice | null {
  return findVoice('ru-RU');
}

export function getEnglishVoice(): SpeechSynthesisVoice | null {
  return findVoice('en-US');
}

export function ttsSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

export interface SpeakOptions {
  rate?: number;
  pitch?: number;
  onStart?: () => void;
  onEnd?: () => void;
  onError?: () => void;
}

let speaking = false;
export function isSpeaking(): boolean {
  return speaking;
}

/** Pending speak() issued right after cancel() — cleared by cancelSpeech(). */
let pendingSpeak: ReturnType<typeof setTimeout> | null = null;

/** Speak arbitrary text in the given BCP-47 language with a system voice. */
export function speakText(text: string, langTag: string, opts: SpeakOptions = {}): boolean {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return false;
  if (!text) return false;
  try {
    // Chrome can drop speak() when it is called synchronously right after
    // cancel() — schedule it a tick later and track it so a subsequent
    // cancelSpeech() can still discard it.
    if (pendingSpeak !== null) {
      clearTimeout(pendingSpeak);
      pendingSpeak = null;
    }
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = langTag;
    const v = findVoice(langTag);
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
      opts.onError?.();
    };
    pendingSpeak = setTimeout(() => {
      pendingSpeak = null;
      try {
        window.speechSynthesis.speak(u);
      } catch {
        opts.onError?.();
      }
    }, 50);
    return true;
  } catch {
    return false;
  }
}

/** Speaks a whole Russian number/phrase using ru-RU when available. */
export function speakRussian(text: string, opts: SpeakOptions = {}): boolean {
  return speakText(text, 'ru-RU', opts);
}

export function cancelSpeech(): void {
  // Discard a speak() that is still waiting on its post-cancel tick.
  if (pendingSpeak !== null) {
    clearTimeout(pendingSpeak);
    pendingSpeak = null;
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
    speaking = false;
  }
}

void voicesReady;
