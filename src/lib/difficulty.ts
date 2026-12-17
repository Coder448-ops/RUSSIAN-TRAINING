import type { Difficulty, LangId, ModuleId, ProgressState } from '../types';
import { MODULE_SELECTION, moduleForValue, russianNumber } from './numbers';
import { CONTENT } from './content';

export const MODULE_ORDER: ModuleId[] = ['m1', 'm2', 'm3', 'm4', 'm5'];

export interface ModuleMastery {
  id: ModuleId;
  attempts: number;
  correct: number;
  accuracy: number; // 0..1
  mastered: boolean;
}

const MASTERY_THRESHOLD = 0.7;
const MASTERY_MIN_ATTEMPTS = 6;

export function inRange(value: number, range: [number, number]): boolean {
  return value >= range[0] && value <= range[1];
}

export function computeMastery(progress: ProgressState, id: ModuleId): ModuleMastery {
  const [lo, hi] = MODULE_SELECTION[id];
  let attempts = 0;
  let correct = 0;
  for (const [key, stat] of Object.entries(progress.stats)) {
    const v = Number(key);
    if (v >= lo && v <= hi) {
      attempts += stat.correct + stat.incorrect;
      correct += stat.correct;
    }
  }
  const accuracy = attempts > 0 ? correct / attempts : 0;
  return {
    id,
    attempts,
    correct,
    accuracy,
    mastered: attempts >= MASTERY_MIN_ATTEMPTS && accuracy >= MASTERY_THRESHOLD,
  };
}

export function isUnlocked(progress: ProgressState, id: ModuleId): boolean {
  if (progress.teacher.unlockedAll) return true;
  if (progress.unlocked.includes(id)) return true;
  const idx = MODULE_ORDER.indexOf(id);
  if (idx <= 0) return true;
  const prev = MODULE_ORDER[idx - 1];
  return computeMastery(progress, prev).mastered;
}

export function recomputeUnlocks(progress: ProgressState): ModuleId[] {
  const unlocked: ModuleId[] = ['m1'];
  for (let i = 1; i < MODULE_ORDER.length; i++) {
    const prev = MODULE_ORDER[i - 1];
    if (computeMastery(progress, prev).mastered || progress.teacher.unlockedAll) {
      unlocked.push(MODULE_ORDER[i]);
    } else {
      break;
    }
  }
  return unlocked;
}

/** Inclusive random integer in [lo, hi] */
export function randomInt(lo: number, hi: number): number {
  return lo + Math.floor(Math.random() * (hi - lo + 1));
}

function pickFromRange(lo: number, hi: number, count: number, exclude: number[]): number[] {
  const set = new Set(exclude);
  const out: number[] = [];
  let guard = 0;
  while (out.length < count && guard < 500) {
    const n = randomInt(lo, hi);
    if (!set.has(n)) {
      set.add(n);
      out.push(n);
    }
    guard++;
  }
  return out;
}

/** Distance used to make distractors plausible for the chosen difficulty. */
function difficultySpread(difficulty: Difficulty): number {
  switch (difficulty) {
    case 'easy':
      return 5;
    case 'medium':
      return 12;
    case 'hard':
      return 40;
  }
}

/**
 * Pick a question value, biased toward numbers the student struggles with
 * (smart difficulty). Honors the active module selection.
 */
export function selectQuestion(
  progress: ProgressState,
  modules: ModuleId[],
  difficulty: Difficulty = 'easy',
): number {
  const ranges = modules.map((m) => MODULE_SELECTION[m]);
  // Weighted random: struggle = (incorrect+1)/(correct+1) — bigger when weak.
  const candidates: { value: number; weight: number }[] = [];
  const spread = difficultySpread(difficulty);
  for (const [lo, hi] of ranges) {
    // Sample a handful of values per range to keep this cheap.
    const samples = 40;
    for (let i = 0; i < samples; i++) {
      const value = randomInt(lo, hi);
      const stat = progress.stats[String(value)];
      const correct = stat?.correct ?? 0;
      const incorrect = stat?.incorrect ?? 0;
      // Easy first: smaller numbers get a small bonus when difficulty is easy.
      const sizeBoost = difficulty === 'easy' ? 1 + (1 - value / Math.max(hi, 1)) * 0.6 : 1;
      const weight = ((incorrect + 1) / (correct + 1)) * sizeBoost;
      candidates.push({ value, weight });
    }
  }
  const total = candidates.reduce((s, c) => s + c.weight, 0);
  let r = Math.random() * total;
  for (const c of candidates) {
    r -= c.weight;
    if (r <= 0) return c.value;
  }
  return candidates[0]?.value ?? 1;
}

/** Distractor numeric values near the correct one. */
export function numericDistractors(
  correct: number,
  modules: ModuleId[],
  difficulty: Difficulty,
  count: number,
): number[] {
  const activeMod =
    modules.find((m) => inRange(correct, MODULE_SELECTION[m])) ??
    moduleForValue(correct) ??
    modules[0] ??
    'm3';
  const [lo, hi] = MODULE_SELECTION[activeMod];
  const spread = difficultySpread(difficulty);
  const pool: number[] = [];
  for (let d = 1; d <= spread; d++) {
    if (correct - d >= lo) pool.push(correct - d);
    if (correct + d <= hi) pool.push(correct + d);
  }
  // Also add some random ones from the active module for variety.
  const extras = pickFromRange(lo, hi, count * 2, [correct, ...pool]);
  const all = Array.from(new Set([...pool, ...extras]));
  // shuffle
  for (let i = all.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [all[i], all[j]] = [all[j], all[i]];
  }
  return all.slice(0, count);
}

/**
 * Distractor spellings from other numbers (same module family).
 * Language-aware: ru → Russian Cyrillic, en → English Latin spelling.
 * (Was `russianDistractors`.)
 */
export function wordDistractors(
  lang: LangId,
  correct: number,
  modules: ModuleId[],
  count: number,
): string[] {
  const activeMod =
    modules.find((m) => inRange(correct, MODULE_SELECTION[m])) ??
    moduleForValue(correct) ??
    modules[0] ??
    'm3';
  const [lo, hi] = MODULE_SELECTION[activeMod];
  const spell = (v: number): string => (lang === 'en' ? CONTENT.en.word(v) : russianNumber(v));
  const correctWord = spell(correct);
  const pool: string[] = [];
  const seen = new Set<string>([String(correct)]);
  let guard = 0;
  while (pool.length < count && guard < 300) {
    const v = randomInt(lo, hi);
    if (seen.has(String(v))) {
      guard++;
      continue;
    }
    seen.add(String(v));
    const word = spell(v);
    if (word && word !== correctWord) pool.push(word);
    guard++;
  }
  return pool;
}
