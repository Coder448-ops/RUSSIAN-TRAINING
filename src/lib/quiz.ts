import type { LangId, ModuleId, PracticeMode, QuestionMode } from '../types';
import { CONTENT, getModule } from './content';

/**
 * Sequential question engine.
 *
 * A session walks through its number pool in ascending order, starting at the
 * saved cursor of the pool. Nothing jumps: questions are consecutive numbers
 * (e.g. 100, 101, 102 …), and answer choices are the neighbouring numbers of
 * the correct one — never far-away random values.
 */

export interface Choice {
  value: number;
  label: string;
}

export interface Question {
  mode: QuestionMode;
  value: number;
  words: string;
  /** Choices sorted ascending by numeric value */
  choices: Choice[];
  correctIndex: number;
}

export interface Pool {
  /** Stable cursor key, e.g. `m5` or `r100-200` */
  key: string;
  /** Ordered values, strictly ascending */
  values: number[];
  label: string;
}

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

/** Value for question `index` (0-based) of a session starting at `start`. */
export function valueAt(pool: Pool, start: number, index: number): number {
  const size = pool.values.length;
  if (size === 0) return 0;
  const pos = (((start + index) % size) + size) % size;
  return pool.values[pos];
}

/** Cursor after answering `answered` questions from `start`. */
export function advanceCursor(pool: Pool, start: number, answered: number): number {
  const size = pool.values.length;
  if (size === 0) return 0;
  return (start + answered) % size;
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
export function makeQuestion(lang: LangId, mode: QuestionMode, value: number, pool: Pool): Question {
  const content = CONTENT[lang];
  const words = content.word(value);
  const neighbours = neighbourValues(pool, value, 4);
  const choices: Choice[] = neighbours.map((v) => ({
    value: v,
    label: mode === 'listen' ? String(v) : content.word(v),
  }));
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
