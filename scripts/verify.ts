/**
 * Acceptance tests for the "Raqamlar" learning site.
 * Run: npx tsx scripts/verify.ts
 *
 * Covers:
 *  1. Every topic is in strict sequential order with no gaps (100…1000 all present).
 *  2. Russian / English / Uzbek spellings and Uzbek explanations.
 *  3. Every number's audio clips exist and are real MP3 files (all AI voices).
 *  4. Practice questions follow the pool in order and choices are neighbours.
 */
import { existsSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { CONTENT, LANGS, M6_VALUES, MODULE_IDS } from '../src/lib/content';
import { englishNumber, englishPronunciation } from '../src/lib/english';
import { russianNumber, russianNumberFem, uzbekNumber } from '../src/lib/numbers';
import {
  advanceCursor,
  makeQuestion,
  modulePool,
  neighbourValues,
  questionModeFor,
  rangePool,
  valueAt,
} from '../src/lib/quiz';
import { defaultProgress } from '../src/lib/storage';

let failures = 0;
function check(cond: boolean, msg: string) {
  if (!cond) {
    failures++;
    console.error(`FAIL: ${msg}`);
  }
}

const range = (lo: number, hi: number) => Array.from({ length: hi - lo + 1 }, (_, i) => lo + i);
const sameArray = (a: number[], b: number[]) => a.length === b.length && a.every((v, i) => v === b[i]);

/* ------------------------------------------------------------------ *
 * 1. Sequential topics
 * ------------------------------------------------------------------ */

for (const lang of LANGS) {
  const modules = CONTENT[lang].modules;
  check(modules.length === 6, `${lang}: 6 topics, got ${modules.length}`);
  check(sameArray(modules.map((m) => m.id), MODULE_IDS), `${lang}: topic order`);

  const byId = Object.fromEntries(modules.map((m) => [m.id, m]));

  check(sameArray(byId.m1.values, range(0, 10)), `${lang}: m1 must be 0..10 in order`);
  check(sameArray(byId.m2.values, range(11, 20)), `${lang}: m2 must be 11..20 in order`);
  check(
    sameArray(byId.m3.values, [20, 30, 40, 50, 60, 70, 80, 90]),
    `${lang}: m3 must be tens 20..90 in order`,
  );
  check(sameArray(byId.m4.values, range(20, 100)), `${lang}: m4 must be 20..100 in order`);
  check(sameArray(byId.m5.values, range(100, 1000)), `${lang}: m5 must be 100..1000 in order`);
  check(sameArray(byId.m6.values, M6_VALUES), `${lang}: m6 values`);
  check(sameArray(byId.m6.values, range(1001, 10000)), `${lang}: m6 must be 1001..10000 in order`);
  check(byId.m6.values.length === 9000, `${lang}: m6 must have 9000 numbers, got ${byId.m6.values.length}`);
  check(byId.m6.values[0] === 1001 && byId.m6.values[8999] === 10000, `${lang}: m6 endpoints`);

  for (const m of modules) {
    for (let i = 0; i < m.values.length; i++) {
      check(Number.isInteger(m.values[i]), `${lang}/${m.id}: non-integer ${m.values[i]}`);
      if (i > 0) {
        check(m.values[i] > m.values[i - 1], `${lang}/${m.id}: not ascending at index ${i}`);
      }
    }
    check(m.lesson.length > 30, `${lang}/${m.id}: lesson text`);
    check(m.values.length > 0, `${lang}/${m.id}: no numbers`);
  }
}

// Count and continuity report for every topic.
for (const lang of LANGS) {
  const parts = CONTENT[lang].modules.map((m) => `${m.id}=${m.values.length}`);
  console.log(`numbers ${lang}: ${parts.join(' ')} (total ${CONTENT[lang].modules.reduce((n, m) => n + m.values.length, 0)})`);
  for (const m of CONTENT[lang].modules) {
    let contiguous = true;
    for (let i = 1; i < m.values.length; i++) {
      if (m.values[i] !== m.values[i - 1] + 1 && m.id !== 'm3') contiguous = false;
    }
    check(contiguous, `${lang}/${m.id}: values are not consecutive`);
  }
}

// The exact user complaint: 100..200 must run 100, 101, 102 … 120, 121 … without jumps.
{
  const m5 = CONTENT.ru.modules.find((m) => m.id === 'm5')!;
  const block = m5.values.filter((v) => v >= 100 && v <= 200);
  check(block.length === 101, `100..200 block must have 101 numbers, got ${block.length}`);
  let consecutive = true;
  for (let i = 1; i < block.length; i++) {
    if (block[i] !== block[i - 1] + 1) consecutive = false;
  }
  check(consecutive, '100..200 must be fully consecutive (100, 101, 102, …)');
  check(block[20] === 120 && block[21] === 121 && block[25] === 125, '120, 121, 125 positions');
  check(block[100] === 200, 'block ends at 200');
}

/* ------------------------------------------------------------------ *
 * 2. Spellings, translations and explanations
 * ------------------------------------------------------------------ */

const RU_EXPECT: [number, string][] = [
  [0, 'ноль'], [1, 'один'], [2, 'два'], [3, 'три'], [4, 'четыре'], [5, 'пять'], [6, 'шесть'],
  [7, 'семь'], [8, 'восемь'], [9, 'девять'], [10, 'десять'], [11, 'одиннадцать'],
  [12, 'двенадцать'], [13, 'тринадцать'], [14, 'четырнадцать'], [15, 'пятнадцать'],
  [16, 'шестнадцать'], [17, 'семнадцать'], [18, 'восемнадцать'], [19, 'девятнадцать'],
  [20, 'двадцать'], [30, 'тридцать'], [40, 'сорок'], [50, 'пятьдесят'], [60, 'шестьдесят'],
  [70, 'семьдесят'], [80, 'восемьдесят'], [90, 'девяносто'], [100, 'сто'],
  [101, 'сто один'], [110, 'сто десять'], [111, 'сто одиннадцать'], [120, 'сто двадцать'],
  [121, 'сто двадцать один'], [125, 'сто двадцать пять'], [199, 'сто девяносто девять'],
  [200, 'двести'], [300, 'триста'], [400, 'четыреста'], [500, 'пятьсот'], [600, 'шестьсот'],
  [700, 'семьсот'], [800, 'восемьсот'], [900, 'девятьсот'], [999, 'девятьсот девяносто девять'],
  [1000, 'одна тысяча'], [1001, 'одна тысяча один'], [1010, 'одна тысяча десять'],
  [1100, 'одна тысяча сто'], [1234, 'одна тысяча двести тридцать четыре'],
  [2000, 'две тысячи'], [5000, 'пять тысяч'], [21000, 'двадцать одна тысяча'],
  [100000, 'сто тысяч'], [123456, 'сто двадцать три тысячи четыреста пятьдесят шесть'],
  [1000000, 'один миллион'],
];
for (const [n, expected] of RU_EXPECT) {
  check(russianNumber(n) === expected, `ru ${n}: got «${russianNumber(n)}», expected «${expected}»`);
}
check(russianNumberFem(1) === 'одна', 'fem 1');
check(russianNumberFem(2) === 'две', 'fem 2');
check(russianNumberFem(21) === 'двадцать одна', 'fem 21');
check(russianNumberFem(22) === 'двадцать две', 'fem 22');
check(russianNumberFem(11) === 'одиннадцать', 'fem 11');
check(russianNumberFem(12) === 'двенадцать', 'fem 12');

const EN_EXPECT: [number, string][] = [
  [0, 'zero'], [1, 'one'], [7, 'seven'], [10, 'ten'], [11, 'eleven'], [12, 'twelve'],
  [13, 'thirteen'], [15, 'fifteen'], [18, 'eighteen'], [20, 'twenty'], [21, 'twenty-one'],
  [30, 'thirty'], [40, 'forty'], [47, 'forty-seven'], [50, 'fifty'], [80, 'eighty'],
  [90, 'ninety'], [99, 'ninety-nine'], [100, 'one hundred'], [101, 'one hundred one'],
  [120, 'one hundred twenty'], [121, 'one hundred twenty-one'], [125, 'one hundred twenty-five'],
  [200, 'two hundred'], [999, 'nine hundred ninety-nine'], [1000, 'one thousand'],
  [1001, 'one thousand one'], [1010, 'one thousand ten'], [1234, 'one thousand two hundred thirty-four'],
  [2000, 'two thousand'], [5000, 'five thousand'], [21000, 'twenty-one thousand'],
  [100000, 'one hundred thousand'],
  [123456, 'one hundred twenty-three thousand four hundred fifty-six'],
  [1000000, 'one million'],
];
for (const [n, expected] of EN_EXPECT) {
  check(englishNumber(n) === expected, `en ${n}: got «${englishNumber(n)}», expected «${expected}»`);
}
check(englishNumber(125).includes('twenty-five'), 'en 125 has twenty-five');
check(englishPronunciation(47).includes('forti'), `en pron 47 → ${englishPronunciation(47)}`);
check(!englishNumber(125).includes(' and '), 'en 125 must not use "and"');

const UZ_EXPECT: [number, string][] = [
  [0, 'nol'], [7, 'yetti'], [11, "o'n bir"], [21, 'yigirma bir'], [40, 'qirq'],
  [47, 'qirq yetti'], [100, 'yuz'], [125, 'yuz yigirma besh'], [1000, 'bir ming'],
  [2000, 'ikki ming'], [1000000, 'bir million'],
];
for (const [n, expected] of UZ_EXPECT) {
  check(uzbekNumber(n) === expected, `uz ${n}: got «${uzbekNumber(n)}», expected «${expected}»`);
}

// Every entry in every topic has a full explanation and unique spelling per language.
for (const lang of LANGS) {
  const seen = new Map<string, number>();
  for (const m of CONTENT[lang].modules) {
    for (const v of m.values) {
      const e = CONTENT[lang].entry(v);
      check(e.value === v, `${lang} entry ${v}: wrong value`);
      check(e.words === CONTENT[lang].word(v), `${lang} entry ${v}: words mismatch`);
      check(e.words.length > 0, `${lang} entry ${v}: empty words`);
      check(e.uzbek.length > 0, `${lang} entry ${v}: empty uzbek`);
      check(e.pronunciation.length > 0, `${lang} entry ${v}: empty pronunciation`);
      check(e.explanation.includes(String(v)) && e.explanation.includes(e.words),
        `${lang} entry ${v}: explanation incomplete`);
      const prev = seen.get(e.words);
      check(prev === undefined || prev === v, `${lang}: duplicate spelling «${e.words}» for ${prev} and ${v}`);
      seen.set(e.words, v);
    }
  }
}
// 0..1000 spellings are all unique per language.
for (const lang of LANGS) {
  const words = new Set<string>();
  for (let v = 0; v <= 1000; v++) words.add(CONTENT[lang].word(v));
  check(words.size === 1001, `${lang}: 0..1000 words must be unique, got ${words.size}`);
}

/* ------------------------------------------------------------------ *
 * 3. Audio files
 * ------------------------------------------------------------------ */

const audioRoot = join(process.cwd(), 'public', 'audio');

function isMp3(path: string): boolean {
  const buf = readFileSync(path);
  if (buf.length < 400) return false;
  if (buf[0] === 0x49 && buf[1] === 0x44 && buf[2] === 0x33) return true; // ID3
  return buf[0] === 0xff && (buf[1] & 0xe0) === 0xe0; // MPEG frame sync
}

const requiredClips = new Map<string, Set<string>>(); // voice -> clip keys

for (const lang of LANGS) {
  const content = CONTENT[lang];
  for (const voice of content.voices.filter((v) => v.ai)) {
    const key = `${lang}/${voice.id}`;
    const set = new Set<string>();
    requiredClips.set(key, set);
    // Every number listed in any topic.
    for (const m of content.modules) {
      for (const v of m.values) {
        const parts = content.parts(v);
        check(parts.length > 0, `${key}: no audio parts for ${v}`);
        for (const p of parts) set.add(p);
      }
    }
    // Full base range 0..999 and feminine thousand forms.
    for (let v = 0; v <= 999; v++) {
      set.add(String(v));
      if (lang === 'ru') {
        const last = v % 10;
        const h = v % 100;
        if (v >= 1 && last >= 1 && last <= 2 && h !== 11 && h !== 12) set.add(`fem/${v}`);
      }
    }
    const scaleKeys = lang === 'ru'
      ? ['tys1', 'tys2', 'tys3', 'mil1', 'mil2', 'mil3', 'bil1', 'bil2', 'bil3']
      : ['s1', 's2', 's3'];
    for (const s of scaleKeys) set.add(`scale/${s}`);

    for (const clip of set) {
      const file = join(audioRoot, key, `${clip}.mp3`);
      if (!existsSync(file)) {
        check(false, `missing audio ${key}/${clip}.mp3`);
        continue;
      }
      const size = statSync(file).size;
      check(size > 400, `audio ${key}/${clip}.mp3 too small (${size} bytes)`);
      check(isMp3(file), `audio ${key}/${clip}.mp3 is not a valid MP3`);
    }
    console.error(`audio ok: ${key} — ${set.size} clips`);
  }
}

// Pronunciation decomposition checks.
const partsOf = (lang: 'ru' | 'en', v: number) => CONTENT[lang].parts(v);
check(sameStringArray(partsOf('ru', 120), ['120']), 'ru 120 must be a single clip');
check(sameStringArray(partsOf('en', 125), ['125']), 'en 125 must be a single clip');
check(sameStringArray(partsOf('ru', 1000), ['fem/1', 'scale/tys1']), 'ru 1000 decomposition');
check(sameStringArray(partsOf('en', 1000), ['1', 'scale/s1']), 'en 1000 decomposition');
check(sameStringArray(partsOf('ru', 2000), ['fem/2', 'scale/tys2']), 'ru 2000 decomposition');
check(sameStringArray(partsOf('ru', 1001), ['fem/1', 'scale/tys1', '1']), 'ru 1001 decomposition');
check(sameStringArray(partsOf('ru', 5000), ['5', 'scale/tys3']), 'ru 5000 decomposition');
check(sameStringArray(partsOf('ru', 21000), ['fem/21', 'scale/tys1']), 'ru 21000 decomposition');
check(sameStringArray(partsOf('ru', 1000000), ['1', 'scale/mil1']), 'ru 1000000 decomposition');
check(sameStringArray(partsOf('en', 2000), ['2', 'scale/s1']), 'en 2000 decomposition');
check(sameStringArray(partsOf('en', 1000000), ['1', 'scale/s2']), 'en 1000000 decomposition');

function sameStringArray(a: string[], b: string[]): boolean {
  return a.length === b.length && a.every((v, i) => v === b[i]);
}

/* ------------------------------------------------------------------ *
 * 4. Sequential practice engine
 * ------------------------------------------------------------------ */

const progress = defaultProgress();

// Module session: 20–100, 10 questions starting at 0 → 20, 21, … 29 in order.
{
  const pool = modulePool('ru', 'm4');
  const got = Array.from({ length: 10 }, (_, i) => valueAt(pool, 0, i));
  check(sameArray(got, range(20, 29)), `m4 first session: ${got.join(',')}`);
}

// Custom range 100–200, 150 questions: sequential, wraps around cleanly.
{
  const pool = rangePool(100, 200);
  check(pool.values.length === 101 && pool.values[0] === 100 && pool.values[100] === 200, 'range pool 100..200');
  const seq = Array.from({ length: 150 }, (_, i) => valueAt(pool, 0, i));
  check(seq.slice(0, 101).every((v, i) => v === 100 + i), 'range pool must be 100,101,…,200');
  check(seq[101] === 100 && seq[149] === 148, 'range pool wraps sequentially');
  const cursorAfter10 = advanceCursor(pool, 0, 10);
  check(cursorAfter10 === 10, 'cursor advances by answered count');
  check(valueAt(pool, cursorAfter10, 0) === 110, 'next session continues at 110');
  check(advanceCursor(pool, 95, 10) === 4, 'cursor wraps modulo pool size');
}

// Every question: sequential value, neighbour choices within pool, ascending, correct included.
for (const lang of LANGS) {
  for (const id of MODULE_IDS) {
    const pool = modulePool(lang, id);
    for (let i = 0; i < pool.values.length; i++) {
      const value = valueAt(pool, 0, i);
      for (const qmode of ['listen', 'choose'] as const) {
        const q = makeQuestion(lang, qmode, value, pool);
        check(q.value === value, `${lang}/${id}: question value`);
        check(q.mode === qmode, `${lang}/${id}: question mode`);
        check(q.words === CONTENT[lang].word(value), `${lang}/${id}: question words`);
        check(q.choices.length === Math.min(4, pool.values.length), `${lang}/${id}: choice count`);
        let sorted = true;
        for (let c = 1; c < q.choices.length; c++) {
          if (q.choices[c].value <= q.choices[c - 1].value) sorted = false;
        }
        check(sorted, `${lang}/${id} ${value}: choices not ascending`);
        const valuesSet = new Set(q.choices.map((c) => c.value));
        check(valuesSet.size === q.choices.length, `${lang}/${id} ${value}: duplicate choices`);
        check(valuesSet.has(value), `${lang}/${id} ${value}: correct value missing`);
        check(q.correctIndex >= 0 && q.choices[q.correctIndex].value === value, `${lang}/${id} ${value}: correctIndex`);
        for (const c of q.choices) {
          check(pool.values.includes(c.value), `${lang}/${id} ${value}: choice ${c.value} outside pool`);
          const expectedLabel = qmode === 'listen' ? String(c.value) : CONTENT[lang].word(c.value);
          check(c.label === expectedLabel, `${lang}/${id} ${value}: choice label «${c.label}»`);
          const vi = pool.values.indexOf(value);
          const ci = pool.values.indexOf(c.value);
          check(Math.abs(ci - vi) <= 3 || pool.values.length <= 4,
            `${lang}/${id} ${value}: far choice ${c.value}`);
        }
      }
    }
  }
}

// Neighbours never leave a custom range such as 21–45.
{
  const pool = rangePool(21, 45);
  for (const v of pool.values) {
    const near = neighbourValues(pool, v, 4);
    check(near.length === 4, `range 21–45 neighbour count for ${v}`);
    for (const n of near) {
      check(n >= 21 && n <= 45, `range 21–45: neighbour ${n} outside range for ${v}`);
    }
    check(near.includes(v), `range 21–45: correct ${v} missing`);
  }
}

// Mix mode alternates in a fixed, predictable order.
for (let i = 0; i < 6; i++) {
  check(questionModeFor('mix', i) === (i % 2 === 0 ? 'listen' : 'choose'), `mix mode at ${i}`);
}
check(questionModeFor('listen', 1) === 'listen', 'listen mode fixed');
check(questionModeFor('choose', 0) === 'choose', 'choose mode fixed');

/* ------------------------------------------------------------------ */

if (failures === 0) {
  console.log('ALL CHECKS PASSED');
} else {
  console.error(`${failures} FAILURES`);
  process.exit(1);
}
void progress;
