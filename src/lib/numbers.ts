import type { ModuleDef, ModuleId, NumberEntry } from '../types';

/* ------------------------------------------------------------------ *
 *  Russian spelling (Cyrillic)
 * ------------------------------------------------------------------ */

const RU_ONES = ['ноль', 'один', 'два', 'три', 'четыре', 'пять', 'шесть', 'семь', 'восемь', 'девять'];
const RU_TEENS = [
  'десять', 'одиннадцать', 'двенадцать', 'тринадцать', 'четырнадцать',
  'пятнадцать', 'шестнадцать', 'семнадцать', 'восемнадцать', 'девятнадцать',
];
const RU_TENS = ['', 'десять', 'двадцать', 'тридцать', 'сорок', 'пятьдесят', 'шестьдесят', 'семьдесят', 'восемьдесят', 'девяносто'];
const RU_HUNDREDS = ['', 'сто', 'двести', 'триста', 'четыреста', 'пятьсот', 'шестьсот', 'семьсот', 'восемьсот', 'девятьсот'];

/** Russian words for 0-999 */
export function russianBelow1000(n: number): string {
  if (n === 0) return RU_ONES[0];
  if (n < 10) return RU_ONES[n];
  if (n < 20) return RU_TEENS[n - 10];
  if (n < 100) {
    const t = Math.floor(n / 10);
    const u = n % 10;
    return u === 0 ? RU_TENS[t] : `${RU_TENS[t]} ${RU_ONES[u]}`;
  }
  const h = Math.floor(n / 100);
  const rem = n % 100;
  const head = RU_HUNDREDS[h];
  return rem === 0 ? head : `${head} ${russianBelow1000(rem)}`;
}

interface Scale {
  one: string;
  few: string;
  many: string;
  gender: 'm' | 'f';
}

const SCALES: Scale[] = [
  { one: 'миллиард', few: 'миллиарда', many: 'миллиардов', gender: 'm' },
  { one: 'миллион', few: 'миллиона', many: 'миллионов', gender: 'm' },
  { one: 'тысяча', few: 'тысячи', many: 'тысяч', gender: 'f' },
];

/** Choose the correct noun form for a Russian numeral group */
function nounForm(n: number, s: Scale): string {
  const h = n % 100;
  const last = n % 10;
  if (h >= 11 && h <= 14) return s.many;
  if (last === 1) return s.one;
  if (last >= 2 && last <= 4) return s.few;
  return s.many;
}

function groupWord(n: number, s: Scale): string {
  if (n === 0) return '';
  let word: string;
  if (s.gender === 'f') {
    const base = russianBelow1000(n);
    const last = n % 10;
    const h = n % 100;
    if (last === 1 && h !== 11) word = base.replace(/один$/, 'одна');
    else if (last === 2 && h !== 12) word = base.replace(/два$/, 'две');
    else word = base;
  } else {
    word = n === 1 ? 'один' : n === 2 ? 'два' : russianBelow1000(n);
  }
  return `${word} ${nounForm(n, s)}`;
}

/** Full Russian spelling for any non-negative integer */
export function russianNumber(n: number): string {
  if (!Number.isFinite(n) || n < 0) return '';
  if (n < 1000) return russianBelow1000(n);
  const parts: string[] = [];
  let rest = n;
  for (const scale of SCALES) {
    const group = Math.floor(rest / scaleFactor(scale));
    rest = rest % scaleFactor(scale);
    if (group > 0) parts.push(groupWord(group, scale));
    if (rest === 0 && parts.length > 0) break;
  }
  if (rest > 0) parts.push(russianBelow1000(rest));
  return parts.join(' ');
}

/**
 * Feminine form for 0-999 (used before «тысяча»): 21 → «двадцать одна».
 * Values ≥ 1000 fall back to the regular spelling.
 */
export function russianNumberFem(n: number): string {
  if (!Number.isFinite(n) || n < 0) return '';
  if (n >= 1000) return russianNumber(n);
  const base = russianBelow1000(n);
  const last = n % 10;
  const h = n % 100;
  if (last === 1 && h !== 11) return base.replace(/один$/, 'одна');
  if (last === 2 && h !== 12) return base.replace(/два$/, 'две');
  return base;
}

function scaleFactor(s: Scale): number {
  if (s.one === 'тысяча') return 1000;
  if (s.one === 'миллион') return 1_000_000;
  return 1_000_000_000;
}

/* ------------------------------------------------------------------ *
 *  Pronunciation approximation (Latin, Uzbek-friendly)
 * ------------------------------------------------------------------ */

const PR_ONES = ['nol\'', 'odin', 'dva', 'tri', 'chetire', 'pyat\'', 'shest\'', 'sem\'', 'vosem\'', 'devyat\''];
const PR_TEENS = [
  'desyat\'', 'odinnadtsat\'', 'dvenadtsat\'', 'trinadtsat\'', 'chetirnadtsat\'',
  'pyatnadtsat\'', 'shestnadtsat\'', 'semnadtsat\'', 'vosemnadtsat\'', 'devyatnadtsat\'',
];
const PR_TENS = ['', 'desyat\'', 'dvadtsat\'', 'tridtsat\'', 'sorok', 'pyatdesyat', 'shestdesyat', 'semdesyat', 'vosemdesyat', 'devyanosto'];
const PR_HUNDREDS = ['', 'sto', 'dvesti', 'trista', 'chetiresta', 'pyatsot', 'shestsot', 'semsot', 'vosemsot', 'devyatsot'];

export function pronunciationBelow1000(n: number): string {
  if (n === 0) return PR_ONES[0];
  if (n < 10) return PR_ONES[n];
  if (n < 20) return PR_TEENS[n - 10];
  if (n < 100) {
    const t = Math.floor(n / 10);
    const u = n % 10;
    return u === 0 ? PR_TENS[t] : `${PR_TENS[t]} ${PR_ONES[u]}`;
  }
  const h = Math.floor(n / 100);
  const rem = n % 100;
  const head = PR_HUNDREDS[h];
  return rem === 0 ? head : `${head} ${pronunciationBelow1000(rem)}`;
}

function prNounForm(n: number, one: string, few: string, many: string): string {
  const h = n % 100;
  const last = n % 10;
  if (h >= 11 && h <= 14) return many;
  if (last === 1) return one;
  if (last >= 2 && last <= 4) return few;
  return many;
}

function prWord(n: number, gender: 'm' | 'f'): string {
  if (n === 0) return '';
  if (gender === 'f') {
    const base = pronunciationBelow1000(n);
    const last = n % 10;
    const h = n % 100;
    if (last === 1 && h !== 11) return base.replace(/odin$/, 'odna');
    if (last === 2 && h !== 12) return base.replace(/dva$/, 'dve');
    return base;
  }
  return n === 1 ? 'odin' : n === 2 ? 'dva' : pronunciationBelow1000(n);
}

/** Latin approximation of the Russian pronunciation */
export function pronunciation(n: number): string {
  if (n < 1000) return pronunciationBelow1000(n);
  const scales: { f: number; one: string; few: string; many: string; g: 'm' | 'f' }[] = [
    { f: 1_000_000_000, one: 'milliard', few: 'milliarda', many: 'milliardov', g: 'm' },
    { f: 1_000_000, one: 'million', few: 'milliona', many: 'millionov', g: 'm' },
    { f: 1000, one: 'tisyacha', few: 'tisyachi', many: 'tisyach', g: 'f' },
  ];
  const parts: string[] = [];
  let rest = n;
  for (const s of scales) {
    const group = Math.floor(rest / s.f);
    rest = rest % s.f;
    if (group > 0) {
      const w = prWord(group, s.g);
      parts.push(`${w} ${prNounForm(group, s.one, s.few, s.many)}`);
    }
    if (rest === 0 && parts.length > 0) break;
  }
  if (rest > 0) parts.push(pronunciationBelow1000(rest));
  return parts.join(' ');
}

/* ------------------------------------------------------------------ *
 *  Uzbek translation (Latin)
 * ------------------------------------------------------------------ */

const UZ_ONES = ['nol', 'bir', 'ikki', 'uch', 'to\'rt', 'besh', 'olti', 'yetti', 'sakkiz', 'to\'qqiz'];
const UZ_TEENS = [
  'o\'n', 'o\'n bir', 'o\'n ikki', 'o\'n uch', 'o\'n to\'rt',
  'o\'n besh', 'o\'n olti', 'o\'n yetti', 'o\'n sakkiz', 'o\'n to\'qqiz',
];
const UZ_TENS = ['', 'o\'n', 'yigirma', 'o\'ttiz', 'qirq', 'ellik', 'oltmish', 'yetmish', 'sakson', 'to\'qson'];
const UZ_HUNDREDS = ['', 'yuz', 'ikki yuz', 'uch yuz', 'to\'rt yuz', 'besh yuz', 'olti yuz', 'yetti yuz', 'sakkiz yuz', 'to\'qqiz yuz'];

export function uzbekBelow1000(n: number): string {
  if (n < 10) return UZ_ONES[n];
  if (n < 20) return UZ_TEENS[n - 10];
  if (n < 100) {
    const t = Math.floor(n / 10);
    const u = n % 10;
    return u === 0 ? UZ_TENS[t] : `${UZ_TENS[t]} ${UZ_ONES[u]}`;
  }
  const h = Math.floor(n / 100);
  const rem = n % 100;
  const head = UZ_HUNDREDS[h];
  return rem === 0 ? head : `${head} ${uzbekBelow1000(rem)}`;
}

export function uzbekNumber(n: number): string {
  if (n < 1000) return uzbekBelow1000(n);
  const parts: string[] = [];
  let rest = n;
  const scales: { f: number; word: string }[] = [
    { f: 1_000_000_000, word: 'milliard' },
    { f: 1_000_000, word: 'million' },
    { f: 1000, word: 'ming' },
  ];
  for (const s of scales) {
    const group = Math.floor(rest / s.f);
    rest = rest % s.f;
    if (group > 0) parts.push(`${uzbekBelow1000(group)} ${s.word}`);
    if (rest === 0 && parts.length > 0) break;
  }
  if (rest > 0) parts.push(uzbekBelow1000(rest));
  return parts.join(' ');
}

/* ------------------------------------------------------------------ *
 *  Entry builder
 * ------------------------------------------------------------------ */

function ordinalUz(n: number): string {
  const map: Record<number, string> = {
    0: 'nol', 1: 'birinchi', 2: 'ikkinchi', 3: 'uchinchi', 4: 'to\'rtinchi',
    5: 'beshinchi', 6: 'oltinchi', 7: 'yettinchi', 8: 'sakkizinchi', 9: 'to\'qqizinchi', 10: 'o\'ninchi',
  };
  return map[n] ?? `${n}`;
}

function buildEntry(value: number, opts?: { isKey?: boolean; note?: string }): NumberEntry {
  const words = russianNumber(value);
  const uzbek = uzbekNumber(value);
  const pron = pronunciation(value);
  const explanation =
    `Bu son rus tilida «${words}» deb yoziladi va «${pron}» deb talaffuz qilinadi. ` +
    `O'zbek tilida esa «${uzbek}» deb ataladi.`;
  return { value, words, uzbek, pronunciation: pron, explanation, isKey: opts?.isKey, note: opts?.note };
}

/* ------------------------------------------------------------------ *
 *  Module definitions
 * ------------------------------------------------------------------ */

function range(from: number, to: number, keyPredicate?: (n: number) => boolean): NumberEntry[] {
  const out: NumberEntry[] = [];
  for (let n = from; n <= to; n++) {
    const isKey = keyPredicate ? keyPredicate(n) : false;
    let note: string | undefined;
    if (isKey && n >= 20 && n <= 90 && n % 10 === 0) {
      note = 'O\'nlik son. Undan keyin birlik qo\'shib yangi son hosil qilinadi (masalan, 21 = двадцать один).';
    }
    if (isKey && n >= 100 && n <= 900 && n % 100 === 0) {
      note = 'Yuzlik son. Yuzlikdan keyin o\'nlik va birlik qo\'shiladi.';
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
    'Eng asosiy raqamlardan boshlaymiz. Har bir sonning ruscha yozilishi (кириллча), talaffuzi va o\'zbekcha tarjimasi bilan tanishing. ' +
    'Rus tilida «ноль» (nol) faqat 0 uchun ishlatiladi. Eshitish tugmasini bosib, har bir sonni to\'g\'ri talaffuz qilishni o\'rganing.',
  numbers: range(0, 10, (n) => n % 1 === 0),
};

const MODULE_2: ModuleDef = {
  id: 'm2',
  title: 'Raqamlar 11–20',
  subtitle: 'Ikkinchi bosqich',
  rangeLabel: '11 dan 20 gacha',
  range: [11, 20],
  lesson:
    '11 dan 20 gacha bo\'lgan sonlar maxsus nomlanadi va ularni yoddan chiqarmasdan yod olish kerak. ' +
    'Masalan: 11 — одиннадцать, 15 — пятнадцать, 20 — двадцать. Bu sonlar keyingi bosqichdagi o\'nliklarga asos bo\'ladi.',
  numbers: range(11, 20),
};

const MODULE_3: ModuleDef = {
  id: 'm3',
  title: 'Raqamlar 20–99',
  subtitle: 'Uchinchi bosqich',
  rangeLabel: '20 dan 99 gacha',
  range: [20, 99],
  lesson:
    '20, 30, 40 ... 90 — bu «o\'nlik» sonlar (двадцать, тридцать, сорок ...). ' +
    'Ularga birlik qo\'shib istalgan sonni hosil qilamiz: 21 = двадцать один, 35 = тридцать пять, 48 = сорок восемь, 67 = шестьдесят семь, 99 = девяносто девять. ' +
    'E\'tibor bering: so\'zlar orasida bo\'sh joy bor va ular alohida o\'qiladi.',
  numbers: range(20, 99, (n) => n % 10 === 0),
};

// Module 4: 100–1000 inclusive — all 9 hundreds + curated examples across every hundred + 1000 (no duplicates).
export const M4_HUNDREDS = [100, 200, 300, 400, 500, 600, 700, 800, 900];
export const M4_EXAMPLES = [
  101, 105, 110, 115, 121, 125, 134, 147, 150, 168, 199,
  215, 256, 305, 347, 405, 450, 555, 640, 678, 725, 777, 850, 888, 909, 950, 999,
];
const M4_VALUES = Array.from(new Set([...M4_HUNDREDS, ...M4_EXAMPLES, 1000])).sort((a, b) => a - b);

const MODULE_4: ModuleDef = {
  id: 'm4',
  title: 'Raqamlar 100–1000',
  subtitle: 'To\'rtinchi bosqich',
  rangeLabel: '100 dan 1000 gacha',
  range: [100, 1000],
  lesson:
    'Yuzlik sonlar: сто (100), двести (200), триста (300) ... девятьсот (900) va ming — одна тысяча (1000). ' +
    'Yuzlikdan so\'ng o\'nlik va birlikni qo\'shamiz: 256 = двести пятьдесят шесть, 999 = девятьсот девяносто девять, 1000 = одна тысяча. ' +
    'Pastda barcha yuzliklar, 1000 va namunali sonlar keltirilgan. Mashqlarda 100 dan 1000 gacha barcha sonlar uchraydi.',
  numbers: M4_VALUES.map((n) => {
    if (n === 1000) {
      return buildEntry(1000, {
        isKey: true,
        note: 'Minglik bosqich boshlanishi: 1000 rus tilida «одна тысяча» (yoki qisqacha «тысяча») deyiladi.',
      });
    }
    if (n % 100 === 0) {
      return buildEntry(n, {
        isKey: true,
        note: 'Yuzlik son. Yuzlikdan keyin o\'nlik va birlik qo\'shiladi.',
      });
    }
    return buildEntry(n);
  }),
};

// Module 5: numbers strictly greater than 1000 up to 1 000 000 (unique values only).
export const M5_EXAMPLES = [
  1001, 1234, 2000, 3000, 5000, 5678, 10000, 15000, 20000, 21000,
  25000, 34567, 40000, 50000, 100000, 123456, 250000, 500000, 987654, 1000000,
];
const MODULE_5: ModuleDef = {
  id: 'm5',
  title: 'Katta sonlar',
  subtitle: 'Beshinchi bosqich',
  rangeLabel: '1000 dan kattaroq',
  range: [1001, 1_000_000],
  lesson:
    'Ming — тысяча: 2000 = две тысячи, 5000 = пять тысяч, 21 000 = двадцать одна тысяча. ' +
    'Mingdan keyin qolgan qismi oddiy tarzda qo\'shiladi: 1234 = одна тысяча двести тридцать четыре. ' +
    '1 000 000 — один миллион. Namunalarni eshitib ko\'ring.',
  numbers: Array.from(new Set(M5_EXAMPLES))
    .sort((a, b) => a - b)
    .map((n) =>
      buildEntry(n, {
        isKey: n === 2000 || n === 5000 || n === 10000 || n === 100000 || n === 1000000,
      }),
    ),
};

export const MODULES: ModuleDef[] = [MODULE_1, MODULE_2, MODULE_3, MODULE_4, MODULE_5];

export const MODULE_MAP: Record<ModuleId, ModuleDef> = MODULES.reduce((acc, m) => {
  acc[m.id] = m;
  return acc;
}, {} as Record<ModuleId, ModuleDef>);

/**
 * Audio clip key for a Russian scale word after a count:
 * 1 → `tys1/mil1/bil1` («тысяча/миллион/миллиард»),
 * 2-4 (except 12-14) → `*2` («тысячи/миллиона/миллиарда»), else `*3` (plural).
 */
export function scaleClipKey(n: number, kind: 'tys' | 'mil' | 'bil'): string {
  const abs = Math.abs(n);
  const last = abs % 10;
  const h = abs % 100;
  if (last === 1 && h !== 11) return `${kind}1`;
  if (last >= 2 && last <= 4 && (h < 12 || h > 14)) return `${kind}2`;
  return `${kind}3`;
}

const ENTRY_CACHE = new Map<number, NumberEntry>();
export function getEntry(value: number): NumberEntry {
  const cached = ENTRY_CACHE.get(value);
  if (cached) return cached;
  const entry = buildEntry(value);
  ENTRY_CACHE.set(value, entry);
  return entry;
}

export function moduleForValue(value: number): ModuleId | null {
  for (const m of MODULES) {
    if (value >= m.range[0] && value <= m.range[1]) return m.id;
  }
  return null;
}

/** Inclusive candidate space used by the smart-difficulty selector */
export const MODULE_SELECTION: Record<ModuleId, [number, number]> = {
  m1: [0, 10],
  m2: [11, 20],
  m3: [21, 99],
  m4: [100, 1000],
  m5: [1001, 1_000_000],
};
