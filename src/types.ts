export type ModuleId = 'm1' | 'm2' | 'm3' | 'm4' | 'm5';

export type GameMode = 'listen' | 'recognize' | 'speak' | 'type' | 'random';

export type Difficulty = 'easy' | 'medium' | 'hard';

export interface NumberEntry {
  value: number;
  /** Cyrillic spelling of the number */
  russian: string;
  /** Uzbek translation of the numeral */
  uzbek: string;
  /** Latin approximation of the Russian pronunciation, friendly to Uzbek speakers */
  pronunciation: string;
  /** Beginner-friendly Uzbek explanation */
  explanation: string;
  /** Short pattern hint shown on learning cards (optional) */
  note?: string;
  /** Marks anchor numbers such as tens / hundreds */
  isKey?: boolean;
}

export interface ModuleDef {
  id: ModuleId;
  title: string;
  subtitle: string;
  rangeLabel: string;
  /** Inclusive numeric range used for training / mastery */
  range: [number, number];
  /** Uzbek lesson explaining how the numbers in this module are built */
  lesson: string;
  numbers: NumberEntry[];
}

export interface NumberStat {
  correct: number;
  incorrect: number;
}

export interface QuizResult {
  mode: GameMode;
  value: number;
  correct: boolean;
  ts: number;
}

export interface TeacherConfig {
  /** When true, every module is unlocked regardless of mastery */
  unlockedAll: boolean;
  /** Selected modules for a focused session */
  modules: ModuleId[];
  difficulty: Difficulty;
  /** Number of questions in a guided session (0 = endless) */
  questionCount: number;
  /** Custom numeric range override (optional) */
  customRange: [number, number] | null;
  trainingActive: boolean;
}

export interface ProgressState {
  version: number;
  totalAnswered: number;
  correctCount: number;
  streak: number;
  bestStreak: number;
  daily: Record<string, number>;
  lastActiveDate: string | null;
  stats: Record<string, NumberStat>;
  recent: QuizResult[];
  unlocked: ModuleId[];
  teacher: TeacherConfig;
}
