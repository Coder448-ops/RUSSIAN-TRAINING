import type { Difficulty, GameMode, LangId, ModuleId, ProgressState } from '../types';
import { CONTENT } from './content';
import { getEntry, russianNumber } from './numbers';
import { numericDistractors, selectQuestion, wordDistractors, randomInt } from './difficulty';

export interface QuizQuestion {
  mode: GameMode;
  value: number;
  /** Spelling of the answer in the learning language (ru Cyrillic / en Latin) */
  words: string;
  /** Display choices for multiple-choice modes (empty when the mode has none). */
  choices: string[];
  /** Parallel numeric values when mode === 'listen' (empty otherwise). */
  choiceValues: number[];
  /** Canonical spelling used as the answer key. */
  correctText: string;
}

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const ALL_MODES: GameMode[] = ['listen', 'recognize'];

const spell = (lang: LangId, v: number): string =>
  lang === 'en' ? CONTENT.en.word(v) : getEntry(v).words || russianNumber(v);

/**
 * True when `value` lies inside the inclusive custom range (null = no limit).
 * Every question generated under a configured range must satisfy this.
 */
export function inRange(value: number, range: [number, number] | null | undefined): boolean {
  if (!range) return true;
  return value >= range[0] && value <= range[1];
}

/**
 * Create a quiz question for the given mode.
 *
 * STRICT RANGE RULE: when `customRange` is set (min <= max), the question
 * value AND every distractor are drawn from that inclusive range only —
 * module selection is ignored. No number outside [min, max] can ever appear.
 */
export function makeQuestion(
  lang: LangId,
  mode: GameMode,
  progress: ProgressState,
  modules: ModuleId[],
  difficulty: Difficulty,
  customRange?: [number, number] | null,
): QuizQuestion {
  const effectiveModules: ModuleId[] = modules.length ? modules : ['m1'];
  const chosenMode: GameMode =
    mode === 'random' ? ALL_MODES[Math.floor(Math.random() * ALL_MODES.length)] : mode;

  // Teacher-provided custom numeric range overrides module-based selection.
  if (customRange && customRange[0] <= customRange[1]) {
    return buildFromRange(lang, chosenMode, customRange[0], customRange[1]);
  }

  const value = selectQuestion(progress, effectiveModules, difficulty);
  const entry = CONTENT[lang].entry(value);
  const words = entry.words;

  if (chosenMode === 'listen') {
    // Distractors stay inside the module family.
    const distract = numericDistractors(value, effectiveModules, difficulty, 3);
    const values = shuffle([value, ...distract]);
    return {
      mode: 'listen',
      value,
      words,
      choices: values.map((v) => String(v)),
      choiceValues: values,
      correctText: words,
    };
  }

  if (chosenMode === 'recognize') {
    const distract = wordDistractors(lang, value, effectiveModules, 3);
    const choices = shuffle([words, ...distract]);
    return {
      mode: 'recognize',
      value,
      words,
      choices,
      choiceValues: [],
      correctText: words,
    };
  }

  // Fallback: no choices.
  return {
    mode: chosenMode,
    value,
    words,
    choices: [],
    choiceValues: [],
    correctText: words,
  };
}

/**
 * Build a question from an explicit numeric range (teacher custom range).
 * STRICT: value and all distractors are inclusive-random inside [lo, hi].
 */
function buildFromRange(lang: LangId, mode: GameMode, lo: number, hi: number): QuizQuestion {
  const rand = (): number => randomInt(lo, hi);
  const value = rand();
  const entry = CONTENT[lang].entry(value);
  const words = entry.words;

  if (mode === 'listen') {
    // Numeric distractors from the SAME range (tiny ranges → fewer choices).
    const values = new Set<number>([value]);
    const wanted = Math.min(4, hi - lo + 1);
    let guard = 0;
    while (values.size < wanted && guard < 400) {
      values.add(rand());
      guard++;
    }
    const arr = shuffle(Array.from(values));
    return {
      mode: 'listen',
      value,
      words,
      choices: arr.map((v) => String(v)),
      choiceValues: arr,
      correctText: words,
    };
  }

  if (mode === 'recognize') {
    // Word distractors from numbers INSIDE the same range.
    const seen = new Set<number>([value]);
    const choices = [words];
    let guard = 0;
    while (choices.length < 4 && guard < 400) {
      const v = rand();
      if (!seen.has(v)) {
        seen.add(v);
        const w = spell(lang, v);
        if (w && w !== words) choices.push(w);
      }
      guard++;
    }
    return {
      mode: 'recognize',
      value,
      words,
      choices: shuffle(choices),
      choiceValues: [],
      correctText: words,
    };
  }

  return {
    mode,
    value,
    words,
    choices: [],
    choiceValues: [],
    correctText: words,
  };
}

export function normalize(s: string): string {
  return s
    .toLowerCase()
    .replace(/ё/g, 'е')
    .replace(/[^a-zа-я0-9 ]/gi, '')
    .replace(/\s+/g, ' ')
    .trim();
}
