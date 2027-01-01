/**
 * Shuffled practice tests for the "Raqamlar" learning site.
 * Run: npx tsx scripts/verify_shuffle.ts
 *
 * Covers:
 *  1. Practice decks are shuffled: every pool value once, never ascending.
 *  2. No two consecutive questions are consecutive numbers, also when a deck
 *     is cycled and a new shuffle starts.
 *  3. Many seeds give different orders and starting values.
 *  4. Answer choices are neighbours of the correct value, in random order.
 */
import { CONTENT, LANGS, MODULE_IDS } from '../src/lib/content';
import {
  buildDeck,
  makeQuestion,
  modulePool,
  neighbourValues,
  questionModeFor,
  rangePool,
  shuffle,
  type Pool,
  type Rng,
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
 * 4. Shuffled practice engine
 * ------------------------------------------------------------------ */

const progress = defaultProgress();

// Deterministic pseudo-random generator for repeatable randomness tests.
function seeded(seed: number): Rng {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// Pools stay ascending for the Learn pages; Practice shuffles them.
{
  const pool = modulePool('ru', 'm4');
  check(sameArray(pool.values, range(20, 100)), 'm4 pool must stay ascending 20..100');
  const range101 = rangePool(100, 200);
  check(range101.values.length === 101 && range101.values[0] === 100 && range101.values[100] === 200, 'range pool 100..200');
}

// A deck has every pool value exactly once; shuffled, not in ascending order.
for (const lang of LANGS) {
  for (const id of MODULE_IDS) {
    const pool = modulePool(lang, id);
    const deck = buildDeck(pool, seeded(42));
    check(deck.length === pool.values.length, `${lang}/${id}: deck size`);
    const sorted = deck.slice().sort((a, b) => a - b);
    check(sameArray(sorted, pool.values), `${lang}/${id}: deck must contain every pool value exactly once`);
    check(!sameArray(deck, pool.values), `${lang}/${id}: deck must not be in ascending order`);
  }
}

// No two consecutive questions are consecutive numbers, and cycling a pool
// never continues in order. Covers modules and a custom-range pool.
{
  const cases: Array<[string, Pool]> = [
    ['m1', modulePool('ru', 'm1')],
    ['m2', modulePool('ru', 'm2')],
    ['m3', modulePool('ru', 'm3')],
    ['m4', modulePool('ru', 'm4')],
    ['range 21–45', rangePool(21, 45)],
  ];
  for (const [label, pool] of cases) {
    const rng = seeded(1234);
    const asked: number[] = [];
    let prev: number | undefined;
    while (asked.length < 300) {
      const deck = buildDeck(pool, rng, prev);
      check(deck.length === pool.values.length, `${label}: deck size while cycling`);
      if (prev !== undefined) {
        const prevIdx = pool.values.indexOf(prev);
        const firstIdx = pool.values.indexOf(deck[0]);
        check(Math.abs(firstIdx - prevIdx) !== 1 && deck[0] !== prev,
          `${label}: new deck starts next to previous deck (${prev} → ${deck[0]})`);
      }
      for (const v of deck) asked.push(v);
      prev = deck[deck.length - 1];
    }
    let consecutivePairs = 0;
    let risingRuns = 0;
    let run = 1;
    for (let i = 1; i < asked.length; i++) {
      const a = pool.values.indexOf(asked[i - 1]);
      const b = pool.values.indexOf(asked[i]);
      if (Math.abs(a - b) === 1) consecutivePairs++;
      if (b === a + 1) {
        run++;
        if (run >= 3) risingRuns++;
      } else {
        run = 1;
      }
    }
    check(consecutivePairs === 0, `${label}: ${consecutivePairs} consecutive question pairs in 300 questions`);
    check(risingRuns === 0, `${label}: found ${risingRuns} runs of 3 ascending questions`);
    check(asked.length >= 300, `${label}: enough questions`);
  }
}

// Tens (m3) must not be asked in sequence either: 20, 30, 40 … is a rising run
// in pool-index space (already covered above), also check explicitly.
{
  const pool = modulePool('ru', 'm3');
  const deck = buildDeck(pool, seeded(7));
  let ascendingPairs = 0;
  for (let i = 1; i < deck.length; i++) {
    if (pool.values.indexOf(deck[i]) === pool.values.indexOf(deck[i - 1]) + 1) ascendingPairs++;
  }
  check(ascendingPairs === 0, `m3: ${ascendingPairs} ascending consecutive pairs`);
}

// Randomness: many seeds give different orders and different starting values.
{
  const pool = modulePool('ru', 'm1');
  const seen = new Set<string>();
  const firsts = new Set<number>();
  for (let seed = 1; seed <= 50; seed++) {
    const deck = buildDeck(pool, seeded(seed));
    seen.add(deck.join(','));
    firsts.add(deck[0]);
  }
  check(seen.size >= 45, `m1: only ${seen.size} different decks from 50 seeds`);
  check(firsts.size >= 8, `m1: only ${firsts.size} different starting values from 50 seeds`);
}

// A custom range 100–200 with 150 questions: shuffled, cycles without order.
{
  const pool = rangePool(100, 200);
  const rng = seeded(99);
  const asked: number[] = [];
  let prev: number | undefined;
  while (asked.length < 150) {
    const deck = buildDeck(pool, rng, prev);
    for (const v of deck) asked.push(v);
    prev = deck[deck.length - 1];
  }
  const session = asked.slice(0, 150);
  check(session.length === 150, 'range session length');
  let consecutivePairs = 0;
  for (let i = 1; i < session.length; i++) {
    if (Math.abs(session[i] - session[i - 1]) === 1) consecutivePairs++;
  }
  check(consecutivePairs === 0, `range 100–200: ${consecutivePairs} consecutive pairs in 150 questions`);
  check(!sameArray(session.slice(0, 20), range(100, 119)), 'range 100–200: must not start 100,101,102…');
  // Every number appears after one full pass through the pool.
  const firstPass = session.slice(0, 100).slice().sort((a, b) => a - b);
  check(firstPass.length === 100 && new Set(firstPass).size === 100, 'range 100–200: first 100 questions are unique');
}

// Every question: valid value, neighbour choices within the pool, correct included, labels right.
const choicePositions = new Set<number>();
for (const lang of LANGS) {
  for (const id of MODULE_IDS) {
    const pool = modulePool(lang, id);
    const rng = seeded(id.length + lang.length);
    // Sample values across the pool instead of every value of the 9000 pool.
    const step = Math.max(1, Math.floor(pool.values.length / 40));
    for (let vi = 0; vi < pool.values.length; vi += step) {
      const value = pool.values[vi];
      for (const qmode of ['listen', 'choose'] as const) {
        const q = makeQuestion(lang, qmode, value, pool, rng);
        choicePositions.add(q.correctIndex);
        check(q.value === value, `${lang}/${id}: question value`);
        check(q.mode === qmode, `${lang}/${id}: question mode`);
        check(q.words === CONTENT[lang].word(value), `${lang}/${id}: question words`);
        check(q.choices.length === Math.min(4, pool.values.length), `${lang}/${id}: choice count`);
        const valuesSet = new Set(q.choices.map((c) => c.value));
        check(valuesSet.size === q.choices.length, `${lang}/${id} ${value}: duplicate choices`);
        check(valuesSet.has(value), `${lang}/${id} ${value}: correct value missing`);
        check(q.correctIndex >= 0 && q.choices[q.correctIndex].value === value, `${lang}/${id} ${value}: correctIndex`);
        for (const c of q.choices) {
          check(pool.values.includes(c.value), `${lang}/${id} ${value}: choice ${c.value} outside pool`);
          const expectedLabel = qmode === 'listen' ? String(c.value) : CONTENT[lang].word(c.value);
          check(c.label === expectedLabel, `${lang}/${id} ${value}: choice label «${c.label}»`);
          check(Math.abs(pool.values.indexOf(c.value) - vi) <= 3 || pool.values.length <= 4,
            `${lang}/${id} ${value}: far choice ${c.value}`);
        }
      }
    }
  }
}
// The correct answer is not always in the same place.
check(choicePositions.size >= 4, `correct answer positions: only ${[...choicePositions].join(',')}`);

// Same question, many shuffles: correct choice lands in different slots.
{
  const pool = modulePool('ru', 'm4');
  const spots = new Set<number>();
  for (let seed = 1; seed <= 40; seed++) {
    const q = makeQuestion('ru', 'choose', 55, pool, seeded(seed));
    spots.add(q.correctIndex);
  }
  check(spots.size === 4, `choice placement: correct answer appeared in slots ${[...spots].join(',')}`);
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

// shuffle() returns a new array and keeps all items.
{
  const src = range(0, 20);
  const copy = src.slice();
  const out = shuffle(src, seeded(5));
  check(sameArray(src, copy), 'shuffle must not change the input');
  check(sameArray(out.slice().sort((a, b) => a - b), src), 'shuffle must keep every item');
  check(!sameArray(out, src), 'shuffle must change the order');
}

// Mix mode alternates listen / choose in a fixed order; questions themselves are shuffled.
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
