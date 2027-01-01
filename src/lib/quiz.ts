import type { LangId, ModuleId, PracticeMode, QuestionMode } from '../types';
import { CONTENT, getModule } from './content';

/**
 * Practice question engine.
 *
 * The pool of a module (or custom range) stays in ascending order for the
 * Learn pages. In Practice, every session builds a shuffled deck from the
 * pool: questions come in random order, never two consecutive numbers in a
 * row, and when a deck is used up a fresh shuffle continues without
 * continuing the previous number. Answer choices are the neighbouring values
 * of the correct one, shown in random order.
 */

export interface Choice {
  value: number;
  label: string;
}

export interface Question {
  mode: QuestionMode;
  value: number;
  words: string;
  /** Choices in shuffled order */
  choices: Choice[];
  correctIndex: number;
}

export interface Pool {
  /** Stable key, e.g. `m5` or `r100-200` */
  key: string;
  /** Ordered values, strictly ascending */
  values: number[];
  label: string;
}

export type Rng = () => number;

export function modulePool(lang: LangId, id: ModuleId): Pool {
  const mod = getModule(lang, id);
  return { key: `m:${id}`, values: mod.values, label: `${mod.title} (${mod.rangeLabel})` };
}

export function rangePool(lo: number, hi: number): Pool {
  const a = Math.max(0, Math.min(lo, hi));
  const b = Math.min(1_000_000, Math.max(lo, hi));
  const values: number[] = [];
  for (let n = a; n <= b; n++) values.push(n);
  return { key: `r:${a}-${b}`, values, label: `${a}–${b} oralig‘i` };
}

/* ------------------------------ Shuffle ------------------------------ */

/** Fisher–Yates shuffle; returns a new array and never changes the input. */
export function shuffle<T>(items: T[], rng: Rng = Math.random): T[] {
  const out = items.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

function isNeighbourIndex(a: number, b: number): boolean {
  return Math.abs(a - b) === 1;
}

/**
 * Shuffled deck of all pool values.
 *
 * For pools of 4+ values no two adjacent deck entries are consecutive numbers.
 * If `prevValue` is given (the last value of the previous deck), the new deck
 * does not start next to it, so cycling a small pool never continues in order.
 */
export function buildDeck(pool: Pool, rng: Rng = Math.random, prevValue?: number): number[] {
  const n = pool.values.length;
  if (n === 0) return [];
  const prevIdx = prevValue === undefined ? -1 : pool.values.indexOf(prevValue);
  const strict = n >= 4;

  for (let attempt = 0; attempt < 500; attempt++) {
    const order = shuffle(Array.from({ length: n }, (_, i) => i), rng);
    let ok = true;
    for (let i = 1; i < n; i++) {
      if (strict && isNeighbourIndex(order[i], order[i - 1])) {
        ok = false;
        break;
      }
    }
    if (ok && strict && prevIdx >= 0) {
      // The first value must not continue the previous deck. Swap it with a
      // fitting value and keep both sides of the swap free of neighbours.
      const oldFirst = order[0];
      const frontOk = (idx: number) => idx !== prevIdx && !isNeighbourIndex(idx, prevIdx);
      if (!frontOk(oldFirst)) {
        let j = -1;
        for (let k = 1; k < n; k++) {
          const idx = order[k];
          const okAtFront = frontOk(idx) && !isNeighbourIndex(idx, order[1]);
          const oldAtK =
            !isNeighbourIndex(oldFirst, order[k - 1]) &&
            (k === n - 1 || !isNeighbourIndex(oldFirst, order[k + 1]));
          if (okAtFront && oldAtK) {
            j = k;
            break;
          }
        }
        if (j < 0) {
          ok = false;
        } else {
          [order[0], order[j]] = [order[j], order[0]];
        }
      }
    }
    if (ok) return order.map((i) => pool.values[i]);
  }
  // Fallback for tiny pools where the restrictions cannot be met.
  return shuffle(pool.values, rng);
}

/** Neighbouring values around `value` inside the pool (ascending). */
export function neighbourValues(pool: Pool, value: number, count: number): number[] {
  const idx = pool.values.indexOf(value);
  if (idx < 0) return [value];
  const out = new Set<number>([value]);
  for (let d = 1; out.size < count && d < pool.values.length; d++) {
    if (idx + d < pool.values.length) out.add(pool.values[idx + d]);
    if (out.size < count && idx - d >= 0) out.add(pool.values[idx - d]);
  }
  // Tiny pool fallback: wrap around so we still offer `count` options.
  for (let k = 0; out.size < count && k < pool.values.length; k++) {
    out.add(pool.values[k]);
  }
  return Array.from(out).sort((a, b) => a - b);
}

/** Build a question for `value`. `mode` decides what is asked. */
export function makeQuestion(
  lang: LangId,
  mode: QuestionMode,
  value: number,
  pool: Pool,
  rng: Rng = Math.random,
): Question {
  const content = CONTENT[lang];
  const words = content.word(value);
  const neighbours = neighbourValues(pool, value, 4);
  // Choices are the neighbours of the correct value, shown in random order.
  const choices: Choice[] = shuffle(
    neighbours.map((v) => ({
      value: v,
      label: mode === 'listen' ? String(v) : content.word(v),
    })),
    rng,
  );
  const correctIndex = choices.findIndex((c) => c.value === value);
  return { mode, value, words, choices, correctIndex };
}

/** Mode of question `index` for a session mode (`mix` alternates listen / choose). */
export function questionModeFor(mode: PracticeMode, index: number): QuestionMode {
  if (mode === 'listen' || mode === 'choose') return mode;
  return index % 2 === 0 ? 'listen' : 'choose';
}

export function questionCountLabel(count: number): string {
  return count > 0 ? `${count} ta savol` : 'Cheksiz';
}

export const PRACTICE_MODE_INFO: Record<PracticeMode, { title: string; desc: string }> = {
  listen: {
    title: 'Eshitib tanlang',
    desc: 'Sonni eshiting va to‘g‘ri raqamni tanlang.',
  },
  choose: {
    title: 'Yozilishini tanlang',
    desc: 'Raqamni ko‘ring va uning yozilishini tanlang.',
  },
  mix: {
    title: 'Aralash mashq',
    desc: 'Bir savol eshitishga, keyingisi yozilishga oid.',
  },
};
