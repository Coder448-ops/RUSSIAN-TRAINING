import type { LangId, ModuleDef, NumberEntry, VoiceOption } from '../types';
import {
  MODULES as RU_MODULES,
  getEntry as getRuEntry,
  scaleClipKey,
  russianNumber,
} from './numbers';
import {
  EN_MODULES,
  getEnglishEntry,
  englishNumber,
} from './english';

/**
 * One learning language: content modules, word spelling and the
 * decomposition of a number into pre-generated audio clip paths.
 *
 * Audio files live in `public/audio/{lang}/{voice}/…` (see
 * `scripts/list_audio_texts.ts` + `scripts/generate_audio.py`).
 * A "part" here is a relative path without extension, e.g.
 * `47`, `fem/21`, `scale/tys1`.
 */
export interface LangContent {
  id: LangId;
  label: string;
  shortLabel: string;
  flag: string;
  /** BCP-47 tag for speechSynthesis fallback */
  speechLang: string;
  /** Spelling of a number in the learning language */
  word(value: number): string;
  /** Full learning entry (words, uzbek, pronunciation, explanation) */
  entry(value: number): NumberEntry;
  /** Learning modules with Uzbek lessons */
  modules: ModuleDef[];
  /** Default pre-generated voice id */
  defaultVoice: string;
  /** Available playback voices (pre-generated AI + system fallback) */
  voices: VoiceOption[];
  /**
   * Decompose a number into ordered audio clip keys for `{lang}/{voice}/`.
   * Single-element arrays play directly; longer chains are concatenated.
   */
  parts(value: number): string[];
}

const RU_VOICES: VoiceOption[] = [
  { id: 'irina', label: 'Irina (AI ovoz)', ai: true },
  { id: 'dmitri', label: 'Dmitri (AI ovoz)', ai: true },
  { id: 'system', label: 'Tizim ovozi', ai: false },
];

const EN_VOICES: VoiceOption[] = [
  { id: 'lessac', label: 'Lessac (AI ovoz)', ai: true },
  { id: 'system', label: 'Tizim ovozi', ai: false },
];

/** Numbers ≥ 1e12 have no generated clips (UI caps ranges below that). */
const MAX_AUDIO_VALUE = 999_999_999_999;

/**
 * Russian decomposition, largest group first:
 * 12 345 678 → [12, mil3, 345, tys2, 678] = «двенадцать миллионов
 * триста сорок пять тысяч шестьсот семьдесят восемь».
 * Feminine thousands use the `fem/{n}` clip («одна тысяча», «двадцать две тысячи»).
 */
function ruParts(value: number): string[] {
  if (!Number.isFinite(value) || value < 0 || value > MAX_AUDIO_VALUE) return [];
  if (value < 1000) return [String(value)];
  const out: string[] = [];
  let rest = value;

  const bil = Math.floor(rest / 1_000_000_000);
  if (bil > 0) {
    out.push(String(bil), `scale/${scaleClipKey(bil, 'bil')}`);
    rest %= 1_000_000_000;
  }
  const mil = Math.floor(rest / 1_000_000);
  if (mil > 0) {
    out.push(String(mil), `scale/${scaleClipKey(mil, 'mil')}`);
    rest %= 1_000_000;
  }
  const tys = Math.floor(rest / 1000);
  if (tys > 0) {
    const fem = tys % 10 >= 1 && tys % 10 <= 2 && tys % 100 !== 11 && tys % 100 !== 12;
    out.push(fem ? `fem/${tys}` : String(tys), `scale/${scaleClipKey(tys, 'tys')}`);
    rest %= 1000;
  }
  if (rest > 0) out.push(String(rest));
  return out;
}

/**
 * English decomposition: 1 234 567 → [1, s2, 234, s1, 567]
 * = "one million two hundred thirty-four thousand five hundred sixty-seven".
 */
function enParts(value: number): string[] {
  if (!Number.isFinite(value) || value < 0 || value > MAX_AUDIO_VALUE) return [];
  if (value < 1000) return [String(value)];
  const out: string[] = [];
  let rest = value;

  const bil = Math.floor(rest / 1_000_000_000);
  if (bil > 0) {
    out.push(String(bil), 'scale/s3');
    rest %= 1_000_000_000;
  }
  const mil = Math.floor(rest / 1_000_000);
  if (mil > 0) {
    out.push(String(mil), 'scale/s2');
    rest %= 1_000_000;
  }
  const tys = Math.floor(rest / 1000);
  if (tys > 0) {
    out.push(String(tys), 'scale/s1');
    rest %= 1000;
  }
  if (rest > 0) out.push(String(rest));
  return out;
}

export const CONTENT: Record<LangId, LangContent> = {
  ru: {
    id: 'ru',
    label: 'Rus tili',
    shortLabel: 'Ruscha',
    flag: '🇷🇺',
    speechLang: 'ru-RU',
    word: (v) => russianNumber(v),
    entry: getRuEntry,
    modules: RU_MODULES,
    defaultVoice: 'irina',
    voices: RU_VOICES,
    parts: ruParts,
  },
  en: {
    id: 'en',
    label: 'Ingliz tili',
    shortLabel: 'Inglizcha',
    flag: '🇬🇧',
    speechLang: 'en-US',
    word: (v) => englishNumber(v),
    entry: getEnglishEntry,
    modules: EN_MODULES,
    defaultVoice: 'lessac',
    voices: EN_VOICES,
    parts: enParts,
  },
};

export const LANGS: LangId[] = ['ru', 'en'];

export function isLangId(v: unknown): v is LangId {
  return v === 'ru' || v === 'en';
}

/** Resolve a stored voice id to a valid one for the language. */
export function resolveVoice(lang: LangId, voice: string | undefined): string {
  const list = CONTENT[lang].voices;
  if (voice && list.some((v) => v.id === voice)) return voice;
  return CONTENT[lang].defaultVoice;
}
