import type { NumberEntry } from '../types';
import { uzbekNumber } from './numbers';

/* ------------------------------------------------------------------ *
 *  English spelling
 * ------------------------------------------------------------------ */

const EN_ONES = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];
const EN_TEENS = [
  'ten', 'eleven', 'twelve', 'thirteen', 'fourteen',
  'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen',
];
const EN_TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];

/** English words for 0–999 (hyphenated compounds: twenty-five) */
export function englishBelow1000(raw: number): string {
  const n = Math.floor(raw);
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
export function englishNumber(raw: number): string {
  if (!Number.isFinite(raw) || raw < 0) return '';
  const n = Math.floor(raw);
  if (n < 1000) return englishBelow1000(n);
  const parts: string[] = [];
  let rest = n;
  for (const s of EN_SCALES) {
    const group = Math.floor(rest / s.factor);
    rest = rest % s.factor;
    if (group > 0) parts.push(`${englishBelow1000(group)} ${s.word}`);
  }
  if (rest > 0) parts.push(englishBelow1000(rest));
  return parts.join(' ');
}

/* ------------------------------------------------------------------ *
 *  Pronunciation approximation (Latin, Uzbek-friendly)
 * ------------------------------------------------------------------ */

const PR_ONES = ['zirou', 'uan', 'tu', 'sri', 'for', 'fayv', 'siks', 'sevn', 'eyt', 'nayn'];
const PR_TEENS = [
  'ten', 'ilevn', 'tuelv', 'sertin', 'fortin',
  'fiftin', 'sikstin', 'sevntin', 'eytin', 'nayntin',
];
const PR_TENS = ['', '', 'tuenti', 'serti', 'forti', 'fifti', 'siksti', 'sevnti', 'eyti', 'naynti'];

function prBelow1000(raw: number): string {
  const n = Math.floor(raw);
  if (n < 10) return PR_ONES[n];
  if (n < 20) return PR_TEENS[n - 10];
  if (n < 100) {
    const t = Math.floor(n / 10);
    const u = n % 10;
    return u === 0 ? PR_TENS[t] : `${PR_TENS[t]}-${PR_ONES[u]}`;
  }
  const h = Math.floor(n / 100);
  const rem = n % 100;
  const head = `${PR_ONES[h]} handrid`;
  return rem === 0 ? head : `${head} ${prBelow1000(rem)}`;
}

/** Uzbek-friendly Latin approximation of the English pronunciation */
export function englishPronunciation(raw: number): string {
  if (!Number.isFinite(raw) || raw < 0) return '';
  const n = Math.floor(raw);
  if (n < 1000) return prBelow1000(n);
  const scales: { factor: number; word: string }[] = [
    { factor: 1_000_000_000, word: 'bilyon' },
    { factor: 1_000_000, word: 'milyon' },
    { factor: 1000, word: 'sauzand' },
  ];
  const parts: string[] = [];
  let rest = n;
  for (const s of scales) {
    const group = Math.floor(rest / s.factor);
    rest = rest % s.factor;
    if (group > 0) parts.push(`${prBelow1000(group)} ${s.word}`);
  }
  if (rest > 0) parts.push(prBelow1000(rest));
  return parts.join(' ');
}

/* ------------------------------------------------------------------ *
 *  Entry builder + English memory hints
 * ------------------------------------------------------------------ */

const EN_NOTES: Record<number, string> = {
  0: 'zero — nol.',
  11: 'eleven — o‘n bir. Maxsus so‘z, yodlab olish kerak.',
  12: 'twelve — o‘n ikki. Maxsus so‘z, yodlab olish kerak.',
  13: 'thirteen — o‘n uch. three → thir- ga o‘zgaradi.',
  15: 'fifteen — o‘n besh. five → fif- ga o‘zgaradi.',
  20: 'twenty — yigirma. Undan keyin tire (-) bilan birlik qo‘shiladi: twenty-one.',
  30: 'thirty — o‘ttiz. three → thir-.',
  40: 'forty — qirq. Diqqat: bu yerda «u» harfi yozilmaydi (four emas, forty).',
  50: 'fifty — ellik. five → fif-.',
  80: 'eighty — sakson. «eighty», «eightty» emas.',
  100: 'one hundred — yuz. Ingliz tilida «hundred» ko‘plikda -s olmaydi.',
  1000: 'one thousand — bir ming. «thousand» ham -s olmaydi.',
};

export function makeEnEntry(value: number): NumberEntry {
  const words = englishNumber(value);
  const uzbek = uzbekNumber(value);
  const pron = englishPronunciation(value);
  const explanation = `«${value}» soni ingliz tilida «${words}» deb yoziladi va taxminan «${pron}» deb o‘qiladi. O‘zbekchada — «${uzbek}».`;
  return { value, words, uzbek, pronunciation: pron, explanation, note: EN_NOTES[value] };
}
