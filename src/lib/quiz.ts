import type { Difficulty, GameMode, ModuleId, ProgressState } from '../types';
import { getEntry, russianNumber } from './numbers';
import {
  numericDistractors,
  russianDistractors,
  selectQuestion,
} from './difficulty';

export interface QuizQuestion {
  mode: GameMode;
  value: number;
  russian: string;
  /** Display choices for multiple-choice modes (empty for type / speak). */
  choices: string[];
  /** Parallel numeric values when mode === 'listen' (empty otherwise). */
  choiceValues: number[];
  /** Canonical Russian spelling used as the answer key. */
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

const ALL_MODES: GameMode[] = ['listen', 'recognize', 'speak', 'type'];

export function makeQuestion(
  mode: GameMode,
  progress: ProgressState,
  modules: ModuleId[],
  difficulty: Difficulty,
  customRange?: [number, number] | null,
): QuizQuestion {
  const effectiveModules: ModuleId[] = modules.length ? modules : ['m1'];
  const chosenMode: GameMode = mode === 'random' ? ALL_MODES[Math.floor(Math.random() * ALL_MODES.length)] : mode;

  // Teacher-provided custom numeric range overrides module-based selection.
  if (customRange && customRange[0] <= customRange[1]) {
    return buildFromRange(chosenMode, customRange[0], customRange[1]);
  }

  const value = selectQuestion(progress, effectiveModules, difficulty);
  const entry = getEntry(value);

  if (chosenMode === 'listen') {
    const distract = numericDistractors(value, effectiveModules, difficulty, 3);
    const values = shuffle([value, ...distract]);
    return {
      mode: 'listen',
      value,
      russian: entry.russian,
      choices: values.map((v) => String(v)),
      choiceValues: values,
      correctText: entry.russian,
    };
  }

  if (chosenMode === 'recognize') {
    const distract = russianDistractors(value, effectiveModules, 3);
    const choices = shuffle([entry.russian, ...distract]);
    return {
      mode: 'recognize',
      value,
      russian: entry.russian,
      choices,
      choiceValues: [],
      correctText: entry.russian,
    };
  }

  // type / speak
  return {
    mode: chosenMode,
    value,
    russian: entry.russian,
    choices: [],
    choiceValues: [],
    correctText: entry.russian,
  };
}

/** Build a question from an explicit numeric range (teacher custom range). */
function buildFromRange(mode: GameMode, lo: number, hi: number): QuizQuestion {
  const rand = () => lo + Math.floor(Math.random() * (hi - lo + 1));
  const value = rand();
  const entry = getEntry(value);

  if (mode === 'listen') {
    const values = new Set<number>([value]);
    let guard = 0;
    while (values.size < 4 && guard < 200) {
      values.add(rand());
      guard++;
    }
    const arr = shuffle(Array.from(values));
    return {
      mode: 'listen',
      value,
      russian: entry.russian,
      choices: arr.map((v) => String(v)),
      choiceValues: arr,
      correctText: entry.russian,
    };
  }

  if (mode === 'recognize') {
    const seen = new Set<number>([value]);
    const choices = [entry.russian];
    let guard = 0;
    while (choices.length < 4 && guard < 300) {
      const v = rand();
      if (!seen.has(v)) {
        seen.add(v);
        choices.push(russianNumber(v));
      }
      guard++;
    }
    return {
      mode: 'recognize',
      value,
      russian: entry.russian,
      choices: shuffle(choices),
      choiceValues: [],
      correctText: entry.russian,
    };
  }

  return {
    mode,
    value,
    russian: entry.russian,
    choices: [],
    choiceValues: [],
    correctText: entry.russian,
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
