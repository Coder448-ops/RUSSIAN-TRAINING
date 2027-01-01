export type LangId = 'ru' | 'en';

export type ModuleId = 'm1' | 'm2' | 'm3' | 'm4' | 'm5' | 'm6';

/** Practice session types. `mix` alternates listen / choose in order. */
export type PracticeMode = 'listen' | 'choose' | 'mix';

/** What a single question asks: hear → pick number, or see number → pick spelling. */
export type QuestionMode = 'listen' | 'choose';

export interface NumberEntry {
  value: number;
  /** Spelling in the learning language (Cyrillic for ru, Latin for en) */
  words: string;
  /** Uzbek translation */
  uzbek: string;
  /** Latin pronunciation approximation, friendly to Uzbek speakers */
  pronunciation: string;
  /** Uzbek explanation shown on the learning card */
  explanation: string;
  /** Short memory hint for special numbers */
  note?: string;
}

export interface ModuleDef {
  id: ModuleId;
  title: string;
  subtitle: string;
  rangeLabel: string;
  /** Uzbek lesson text */
  lesson: string;
  /** Ordered numbers of this module (ascending, no gaps inside a topic) */
  values: number[];
}

export interface NumberStat {
  correct: number;
  incorrect: number;
}

export interface QuizResult {
  mode: QuestionMode;
  value: number;
  correct: boolean;
  ts: number;
}

export interface VoiceOption {
  id: string;
  label: string;
  ai: boolean;
}

export interface TeacherConfig {
  /** Custom inclusive range; null = use the selected topic */
  customRange: [number, number] | null;
  mode: PracticeMode;
  voice: string;
  /** Playback speed 0.5–1.5 */
  rate: number;
  /** Questions per session, 0 = endless */
  questionCount: number;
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
  /** Sequential positions per topic key, so the next session continues in order */
  cursors: Record<string, number>;
  teacher: TeacherConfig;
}
