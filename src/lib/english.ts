import type { ModuleDef, ModuleId, NumberEntry } from '../types';
import { M4_EXAMPLES, M5_EXAMPLES, uzbekNumber } from './numbers';

/* ------------------------------------------------------------------ *
 *  English spelling
 * ------------------------------------------------------------------ */

const EN_ONES = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];
const EN_TEENS = [
  'ten', 'eleven', 'twelve', 'thirteen', 'fourteen',
  'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen',
];
const EN_TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];

/** English words for 0-999 (hyphenated compounds: twenty-five) */
export function englishBelow1000(n: number): string {
  if (n < 10) return EN_ONES[n];
  if (n < 20) return EN_TEENS[n - 10];
  if (n < 100) {
    const t = Math.floor(n / 10);
    const u = n % 10;
    return u === 0 ? EN_TENS[t] : `${EN_TENS[t]}-${EN_ONES[u]}`;
  }
  const h = Math.floor(n / 100);
  const rem = n % 100;
  const head = `${EN_ONES[h]} hundred`;
  return rem === 0 ? head : `${head} ${englishBelow1000(rem)}`;
}

const EN_SCALES: { factor: number; word: string }[] = [
  { factor: 1_000_000_000, word: 'billion' },
  { factor: 1_000_000, word: 'million' },
  { factor: 1000, word: 'thousand' },
];

/** Full English spelling for any non-negative integer */
export function englishNumber(n: number): string {
  if (!Number.isFinite(n) || n < 0) return '';
  if (n < 1000) return englishBelow1000(n);
  const parts: string[] = [];
  let rest = n;
  for (const s of EN_SCALES) {
    const group = Math.floor(rest / s.factor);
    rest = rest % s.factor;
    if (group > 0) parts.push(`${englishBelow1000(group)} ${s.word}`);
    if (rest === 0 && parts.length > 0) break;
  }
  if (rest > 0) parts.push(englishBelow1000(rest));
  return parts.join(' ');
}

/* ------------------------------------------------------------------ *
 *  Pronunciation approximation (Latin, Uzbek-friendly)
 * ------------------------------------------------------------------ */

const PR_ONES = ['ziro', 'van', 'tu', 'sri', 'for', 'fayv', 'siks', 'sevn', 'eyt', 'nayn'];
const PR_TEENS = [
  'ten', 'ilivn', 'tvelv', 'sertin', 'fortin',
  'fiftin', 'sikstin', 'sevntin', 'eytin', 'nayntin',
];
const PR_TENS = ['', '', 'tventi', 'serti', 'forti', 'fifti', 'siksti', 'sevnti', 'eyti', 'naynti'];

function prBelow1000(n: number): string {
  if (n < 10) return PR_ONES[n];
  if (n < 20) return PR_TEENS[n - 10];
  if (n < 100) {
    const t = Math.floor(n / 10);
    const u = n % 10;
    return u === 0 ? PR_TENS[t] : `${PR_TENS[t]}-${PR_ONES[u]}`;
  }
  const h = Math.floor(n / 100);
  const rem = n % 100;
  const head = `${PR_ONES[h]} handred`;
  return rem === 0 ? head : `${head} ${prBelow1000(rem)}`;
}

/** Uzbek-friendly Latin approximation of the English pronunciation */
export function englishPronunciation(n: number): string {
  if (!Number.isFinite(n) || n < 0) return '';
  if (n < 1000) return prBelow1000(n);
  const scales: { factor: number; word: string }[] = [
    { factor: 1_000_000_000, word: 'bilyon' },
    { factor: 1_000_000, word: 'milion' },
    { factor: 1000, word: 'tauzend' },
  ];
  const parts: string[] = [];
  let rest = n;
  for (const s of scales) {
    const group = Math.floor(rest / s.factor);
    rest = rest % s.factor;
    if (group > 0) parts.push(`${prBelow1000(group)} ${s.word}`);
    if (rest === 0 && parts.length > 0) break;
  }
  if (rest > 0) parts.push(prBelow1000(rest));
  return parts.join(' ');
}

/* ------------------------------------------------------------------ *
 *  Entry builder
 * ------------------------------------------------------------------ */

const ENTRY_CACHE = new Map<number, NumberEntry>();

function buildEntry(value: number, opts?: { isKey?: boolean; note?: string }): NumberEntry {
  const words = englishNumber(value);
  const uzbek = uzbekNumber(value);
  const pron = englishPronunciation(value);
  const explanation =
    `Bu son ingliz tilida «${words}» deb yoziladi va «${pron}» deb talaffuz qilinadi. ` +
    `O'zbek tilida esa «${uzbek}» deb ataladi.`;
  return { value, words, uzbek, pronunciation: pron, explanation, isKey: opts?.isKey, note: opts?.note };
}

export function getEnglishEntry(value: number): NumberEntry {
  const cached = ENTRY_CACHE.get(value);
  if (cached) return cached;
  const entry = buildEntry(value);
  ENTRY_CACHE.set(value, entry);
  return entry;
}

/* ------------------------------------------------------------------ *
 *  Modules (same numeric boundaries as the Russian track)
 * ------------------------------------------------------------------ */

function range(from: number, to: number, keyPredicate?: (n: number) => boolean): NumberEntry[] {
  const out: NumberEntry[] = [];
  for (let n = from; n <= to; n++) {
    const isKey = keyPredicate ? keyPredicate(n) : false;
    let note: string | undefined;
    if (isKey && n >= 20 && n <= 90 && n % 10 === 0) {
      note = "O‘nlik son. Undan keyin tire qo‘shib yangi son hosil qilinadi (masalan, 25 = twenty-five).";
    }
    if (isKey && n >= 100 && n <= 900 && n % 100 === 0) {
      note = 'Yuzlik son. Ingliz tilida “and” qo‘shilmaydi: 125 = one hundred twenty-five.';
    }
    out.push(buildEntry(n, { isKey, note }));
  }
  return out;
}

const MODULE_1: ModuleDef = {
  id: 'm1',
  title: 'Raqamlar 0–10',
  subtitle: 'Birinchi bosqich',
  rangeLabel: '0 dan 10 gacha',
  range: [0, 10],
  lesson:
    "Eng asosiy raqamlardan boshlaymiz: zero, one, two, three… Har bir sonning inglizcha yozilishi, talaffuzi va o‘zbekcha tarjimasi bilan tanishing. " +
    'Eshitish tugmasini bosib, har bir sonni to‘g‘ri talaffuz qilishni o‘rganing.',
  numbers: range(0, 10, () => true),
};

const MODULE_2: ModuleDef = {
  id: 'm2',
  title: 'Raqamlar 11–20',
  subtitle: 'Ikkinchi bosqich',
  rangeLabel: '11 dan 20 gacha',
  range: [11, 20],
  lesson:
    '11 dan 20 gacha bo‘lgan sonlar -teen qo‘shimchasi bilan nomlanadi: thirteen, fourteen, fifteen… ' +
    'Bu sonlar keyingi bosqichdagi o‘nliklarga asos bo‘ladi.',
  numbers: range(11, 20),
};

const MODULE_3: ModuleDef = {
  id: 'm3',
  title: 'Raqamlar 20–100',
  subtitle: 'Uchinchi bosqich',
  rangeLabel: '20 dan 99 gacha',
  range: [20, 99],
  lesson:
    '20, 30, 40 … 90 — bu o‘nlik sonlar (twenty, thirty, forty …). ' +
    "Ularga birlik qo‘shib istalgan sonni hosil qilamiz — diqqat: ikki qism orasida TIRE bor: 25 = twenty-five, 47 = forty-seven, 99 = ninety-nine. " +
    'Yuzliklarda esa “and” ishlatilmaydi.',
  numbers: range(20, 99, (n) => n % 10 === 0),
};

const MODULE_4: ModuleDef = {
  id: 'm4',
  title: 'Raqamlar 100–1000',
  subtitle: 'To‘rtinchi bosqich',
  rangeLabel: '100 dan 999 gacha',
  range: [100, 999],
  lesson:
    'Yuzlik sonlar: one hundred (100), two hundred (200), three hundred (300) … nine hundred (900). ' +
    'Yuzlikdan keyin qolgan qism qo‘shiladi: 256 = two hundred fifty-six, 999 = nine hundred ninety-nine. ' +
    'Ingliz tilida “and” qo‘shilmaydi: 125 = one hundred twenty-five.',
  numbers: [
    ...range(100, 900, (n) => n % 100 === 0),
    ...M4_EXAMPLES.filter((n) => n % 100 !== 0).map((n) => buildEntry(n)),
  ].sort((a, b) => a.value - b.value),
};

const MODULE_5: ModuleDef = {
  id: 'm5',
  title: 'Katta sonlar',
  subtitle: 'Beshinchi bosqich',
  rangeLabel: '1000 dan kattaroq',
  range: [1000, 999_999],
  lesson:
    'Ming — thousand. 1000 = one thousand, 2000 = two thousand, 5000 = five thousand. ' +
    'Mingdan keyin qolgan qism oddiy tarzda qo‘shiladi: 1234 = one thousand two hundred thirty-four. ' +
    'Yana kattaroq sonlar uchun million (million) ishlatiladi. Namunalarni eshitib ko‘ring.',
  numbers: M5_EXAMPLES.map((n) => buildEntry(n)).sort((a, b) => a.value - b.value),
};

export const EN_MODULES: ModuleDef[] = [MODULE_1, MODULE_2, MODULE_3, MODULE_4, MODULE_5];

export const EN_MODULE_MAP: Record<ModuleId, ModuleDef> = EN_MODULES.reduce((acc, m) => {
  acc[m.id] = m;
  return acc;
}, {} as Record<ModuleId, ModuleDef>);
