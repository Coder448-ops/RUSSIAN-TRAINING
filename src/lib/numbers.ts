import type { NumberEntry } from '../types';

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

/** Russian words for 0–999 */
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
  factor: number;
}

const SCALES: Scale[] = [
  { one: 'миллиард', few: 'миллиарда', many: 'миллиардов', gender: 'm', factor: 1_000_000_000 },
  { one: 'миллион', few: 'миллиона', many: 'миллионов', gender: 'm', factor: 1_000_000 },
  { one: 'тысяча', few: 'тысячи', many: 'тысяч', gender: 'f', factor: 1000 },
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
  let word: string;
  if (s.gender === 'f') {
    const base = russianBelow1000(n);
    const last = n % 10;
    const h = n % 100;
    if (last === 1 && h !== 11) word = base.replace(/один$/, 'одна');
    else if (last === 2 && h !== 12) word = base.replace(/два$/, 'две');
    else word = base;
  } else {
    word = russianBelow1000(n);
  }
  return `${word} ${nounForm(n, s)}`;
}

/** Full Russian spelling for any non-negative integer */
export function russianNumber(n: number): string {
  if (!Number.isFinite(n) || n < 0) return '';
  const value = Math.floor(n);
  if (value < 1000) return russianBelow1000(value);
  const parts: string[] = [];
  let rest = value;
  for (const s of SCALES) {
    const group = Math.floor(rest / s.factor);
    rest = rest % s.factor;
    if (group > 0) parts.push(groupWord(group, s));
  }
  if (rest > 0) parts.push(russianBelow1000(rest));
  return parts.join(' ');
}

/**
 * Feminine form for 0–999 (used before «тысяча»): 21 → «двадцать одна».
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

/* ------------------------------------------------------------------ *
 *  Pronunciation approximation (Latin, Uzbek-friendly)
 * ------------------------------------------------------------------ */

const PR_ONES = ['nol', 'odin', 'dva', 'tri', 'chetire', 'pyat', 'shest', 'sem', 'vosem', 'devyat'];
const PR_TEENS = [
  'desyat', 'odinnatsat', 'dvenatsat', 'trinatsat', 'chetirnatsat',
  'pyatnatsat', 'shestnatsat', 'semnatsat', 'vosemnatsat', 'devyatnatsat',
];
const PR_TENS = ['', 'desyat', 'dvatsat', 'tridtsat', 'sorok', 'pyatdesyat', 'shestdesyat', 'semdesyat', 'vosemdesyat', 'devyanosto'];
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
  if (gender === 'f') {
    const base = pronunciationBelow1000(n);
    const last = n % 10;
    const h = n % 100;
    if (last === 1 && h !== 11) return base.replace(/odin$/, 'odna');
    if (last === 2 && h !== 12) return base.replace(/dva$/, 'dve');
    return base;
  }
  return pronunciationBelow1000(n);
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
  }
  if (rest > 0) parts.push(pronunciationBelow1000(rest));
  return parts.join(' ');
}

/* ------------------------------------------------------------------ *
 *  Uzbek translation (Latin)
 * ------------------------------------------------------------------ */

const UZ_ONES = ['nol', 'bir', 'ikki', 'uch', "to'rt", 'besh', 'olti', 'yetti', 'sakkiz', "to'qqiz"];
const UZ_TEENS = [
  "o'n", "o'n bir", "o'n ikki", "o'n uch", "o'n to'rt",
  "o'n besh", "o'n olti", "o'n yetti", "o'n sakkiz", "o'n to'qqiz",
];
const UZ_TENS = ['', "o'n", 'yigirma', "o'ttiz", 'qirq', 'ellik', 'oltmish', 'yetmish', 'sakson', "to'qson"];
const UZ_HUNDREDS = ['', 'yuz', 'ikki yuz', 'uch yuz', "to'rt yuz", 'besh yuz', 'olti yuz', 'yetti yuz', 'sakkiz yuz', "to'qqiz yuz"];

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
  if (!Number.isFinite(n) || n < 0) return '';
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
  }
  if (rest > 0) parts.push(uzbekBelow1000(rest));
  return parts.join(' ');
}

/* ------------------------------------------------------------------ *
 *  Entry builder + Russian memory hints
 * ------------------------------------------------------------------ */

const RU_NOTES: Record<number, string> = {
  0: "ноль — nol. «ноль» ham, «нуль» ham deyiladi, lekin hisoblashda «ноль» ko'p ishlatiladi.",
  1: "один — bir. «тысяча» so'zi oldidan «одна» shakli ishlatiladi (одна тысяча).",
  2: "два — ikki. «тысяча» oldidan «две» shakli ishlatiladi (две тысячи).",
  3: "три — uch.",
  40: "сорок — qirq. Bu o'nlik boshqalardan farqli yasaladi, yodlab olish kerak.",
  90: "девяносто — to'qson. Bu ham istisno son.",
  100: "сто — yuz.",
  200: "двести — ikki yuz.",
  300: "триста — uch yuz.",
  400: "четыреста — to'rt yuz.",
  500: "пятьсот — besh yuz.",
  600: "шестьсот — olti yuz.",
  700: "семьсот — yetti yuz.",
  800: "восемьсот — sakkiz yuz.",
  900: "девятьсот — to'qqiz yuz.",
  1000: "одна тысяча (yoki qisqacha тысяча) — bir ming.",
};

export function makeRuEntry(value: number): NumberEntry {
  const words = russianNumber(value);
  const uzbek = uzbekNumber(value);
  const pron = pronunciation(value);
  const explanation = `«${value}» soni rus tilida «${words}» deb yoziladi va «${pron}» deb o'qiladi. O'zbekchada — «${uzbek}».`;
  return { value, words, uzbek, pronunciation: pron, explanation, note: RU_NOTES[value] };
}

/* ------------------------------------------------------------------ *
 *  Audio clip key for Russian scale words
 * ------------------------------------------------------------------ */

export function scaleClipKey(n: number, kind: 'tys' | 'mil' | 'bil'): string {
  const abs = Math.abs(n);
  const last = abs % 10;
  const h = abs % 100;
  if (last === 1 && h !== 11) return `${kind}1`;
  if (last >= 2 && last <= 4 && (h < 12 || h > 14)) return `${kind}2`;
  return `${kind}3`;
}
