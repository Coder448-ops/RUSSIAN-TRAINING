import type { LangId, ModuleDef, ModuleId, NumberEntry, VoiceOption } from '../types';
import { makeRuEntry, russianNumber, scaleClipKey, uzbekNumber } from './numbers';
import { englishNumber, makeEnEntry } from './english';

export interface LangContent {
  id: LangId;
  label: string;
  shortLabel: string;
  flag: string;
  /** BCP-47 tag for the speechSynthesis fallback */
  speechLang: string;
  /** Spelling of a number in the learning language */
  word(value: number): string;
  /** Full learning entry (words, uzbek, pronunciation, explanation) */
  entry(value: number): NumberEntry;
  /** Learning topics in teaching order */
  modules: ModuleDef[];
  /** Default pre-generated voice id */
  defaultVoice: string;
  /** Playable voices (pre-generated AI + system fallback) */
  voices: VoiceOption[];
  /**
   * Decompose a number into ordered audio clip keys for `{lang}/{voice}/`.
   * One key plays a single file; more keys are chained gaplessly.
   */
  parts(value: number): string[];
}

const RU_VOICES: VoiceOption[] = [
  { id: 'irina', label: 'Irina (ayol ovozi)', ai: true },
  { id: 'dmitri', label: 'Dmitriy (erkak ovozi)', ai: true },
  { id: 'system', label: 'Telefon ovozi (zaxira)', ai: false },
];

const EN_VOICES: VoiceOption[] = [
  { id: 'lessac', label: 'Lessac (AI ovoz)', ai: true },
  { id: 'system', label: 'Telefon ovozi (zaxira)', ai: false },
];

/** Numbers above this have no audio clips. */
const MAX_AUDIO_VALUE = 999_999_999_999;

/**
 * Russian decomposition, largest group first:
 * 12 345 678 → [12, mil3, 345, tys2, 678].
 * Feminine thousands use the `fem/{n}` clip («одна тысяча», «двадцать две тысячи»).
 */
function ruParts(value: number): string[] {
  if (!Number.isFinite(value) || value < 0 || value > MAX_AUDIO_VALUE) return [];
  const v = Math.floor(value);
  if (v < 1000) return [String(v)];
  const out: string[] = [];
  let rest = v;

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

/** English decomposition: 1 234 567 → [1, s2, 234, s1, 567]. */
function enParts(value: number): string[] {
  if (!Number.isFinite(value) || value < 0 || value > MAX_AUDIO_VALUE) return [];
  const v = Math.floor(value);
  if (v < 1000) return [String(v)];
  const out: string[] = [];
  let rest = v;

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

/* ------------------------------------------------------------------ *
 *  Topic definitions (same numeric scope for both languages)
 * ------------------------------------------------------------------ */

function inclusive(lo: number, hi: number): number[] {
  const out: number[] = [];
  for (let n = lo; n <= hi; n++) out.push(n);
  return out;
}

const TENS = [20, 30, 40, 50, 60, 70, 80, 90];

/**
 * 1000+ topic — strictly ascending. It starts with 1001…1010 in order, then
 * continues with round milestones (1100, 1200, …) up to one million.
 */
export const M6_VALUES: number[] = [
  ...inclusive(1001, 1010),
  1100, 1200, 1300, 1500,
  2000, 2500, 3000, 4000, 5000, 6000, 7000, 8000, 9000,
  10000, 11000, 12000, 15000, 20000, 25000, 30000, 40000, 50000,
  60000, 70000, 80000, 90000, 100000, 150000, 200000, 250000, 500000, 1000000,
];

const MODULE_VALUES: Record<ModuleId, number[]> = {
  m1: inclusive(0, 10),
  m2: inclusive(11, 20),
  m3: TENS,
  m4: inclusive(20, 100),
  m5: inclusive(100, 1000),
  m6: M6_VALUES,
};

interface ModuleMeta {
  id: ModuleId;
  title: string;
  subtitle: string;
  rangeLabel: string;
  lesson: (word: (n: number) => string) => string;
}

const MODULE_META: ModuleMeta[] = [
  {
    id: 'm1',
    title: '0–10',
    subtitle: 'Birinchi qadam',
    rangeLabel: '0 dan 10 gacha',
    lesson: (w) =>
      'Eng asosiy sonlardan boshlaymiz: 0, 1, 2, 3 … 10. Har bir sonni ketma-ket eshiting, yozilishini o‘qing va takrorlang. ' +
      `Masalan: 0 — «${w(0)}», 1 — «${w(1)}», 5 — «${w(5)}», 10 — «${w(10)}».`,
  },
  {
    id: 'm2',
    title: '11–20',
    subtitle: 'Ikkinchi qadam',
    rangeLabel: '11 dan 20 gacha',
    lesson: (w) =>
      '11 dan 19 gacha sonlar o‘ziga xos yasaladi, ularni yodlab olish kerak. 20 esa keyingi o‘nliklarga asos bo‘ladi. ' +
      `Ketma-ket o‘qing: 11 — «${w(11)}», 12 — «${w(12)}», 15 — «${w(15)}», 20 — «${w(20)}».`,
  },
  {
    id: 'm3',
    title: 'O‘nliklar',
    subtitle: 'Dumaloq o‘nliklar',
    rangeLabel: '20, 30, 40 … 90',
    lesson: (w) =>
      'Bular dumaloq o‘nliklar: 20, 30, 40, 50, 60, 70, 80, 90. Ularni yoddan bilsangiz, qolgan sonlarni yasash oson. ' +
      `20 — «${w(20)}», 40 — «${w(40)}», 90 — «${w(90)}».`,
  },
  {
    id: 'm4',
    title: '20–100',
    subtitle: 'O‘nlik va birlik',
    rangeLabel: '20 dan 100 gacha',
    lesson: (w) =>
      'Har bir o‘nlikka birlik qo‘shib son yasaladi. Sonlar shu yerda 20, 21, 22, 23 … 100 tartibida ketma-ket berilgan — hech biri tushib qolmaydi. ' +
      `21 — «${w(21)}», 35 — «${w(35)}», 47 — «${w(47)}», 99 — «${w(99)}», 100 — «${w(100)}».`,
  },
  {
    id: 'm5',
    title: '100–1000',
    subtitle: 'Yuzliklar',
    rangeLabel: '100 dan 1000 gacha',
    lesson: (w) =>
      'Avval yuzliklarni bilib oling: 100, 200, 300 … 900. Keyin yuzlikka o‘nlik va birlik qo‘shiladi. ' +
      'Barcha sonlar 100, 101, 102, 103 … 120, 121, 122 … 1000 tartibida to‘liq va ketma-ket berilgan. ' +
      `120 — «${w(120)}», 125 — «${w(125)}», 256 — «${w(256)}», 1000 — «${w(1000)}».`,
  },
  {
    id: 'm6',
    title: '1000+',
    subtitle: 'Katta sonlar',
    rangeLabel: '1000 dan kattaroq',
    lesson: (w) =>
      'Mingdan katta sonlar minglik, so‘ng yuzlik, o‘nlik va birlikdan yasaladi. Ro‘yxat 1001, 1002, 1003 … tartibida boshlanadi, keyin dumaloq sonlar keladi. ' +
      `1001 — «${w(1001)}», 2000 — «${w(2000)}», 5000 — «${w(5000)}», 1000000 — «${w(1000000)}».`,
  },
];

function buildModules(word: (n: number) => string): ModuleDef[] {
  return MODULE_META.map((m) => ({
    id: m.id,
    title: m.title,
    subtitle: m.subtitle,
    rangeLabel: m.rangeLabel,
    lesson: m.lesson(word),
    values: MODULE_VALUES[m.id],
  }));
}

export const CONTENT: Record<LangId, LangContent> = {
  ru: {
    id: 'ru',
    label: 'Rus tili',
    shortLabel: 'Ruscha',
    flag: '🇷🇺',
    speechLang: 'ru-RU',
    word: russianNumber,
    entry: makeRuEntry,
    modules: buildModules(russianNumber),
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
    word: englishNumber,
    entry: makeEnEntry,
    modules: buildModules(englishNumber),
    defaultVoice: 'lessac',
    voices: EN_VOICES,
    parts: enParts,
  },
};

export const LANGS: LangId[] = ['ru', 'en'];

export const MODULE_IDS: ModuleId[] = ['m1', 'm2', 'm3', 'm4', 'm5', 'm6'];

export function getModule(lang: LangId, id: ModuleId): ModuleDef {
  return CONTENT[lang].modules.find((m) => m.id === id) ?? CONTENT[lang].modules[0];
}

export function resolveVoice(lang: LangId, voice: string | undefined): string {
  const list = CONTENT[lang].voices;
  if (voice && list.some((v) => v.id === voice)) return voice;
  return CONTENT[lang].defaultVoice;
}

export { uzbekNumber };
