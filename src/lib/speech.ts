/* Russian text-to-speech helpers. */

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
