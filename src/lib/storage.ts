import type { LangId, ProgressState, TeacherConfig } from '../types';

const LEGACY_KEY = 'rnt-progress-v1';
const progressKey = (lang: LangId) => `rnt-progress-${lang}`;
const LANG_KEY = 'rnt-lang';

export const DEFAULT_TEACHER: TeacherConfig = {
  unlockedAll: false,
  modules: ['m1', 'm2', 'm3', 'm4', 'm5'],
  difficulty: 'easy',
  questionCount: 0,
  customRange: null,
  trainingActive: false,
  voice: '',
  rate: 1,
};

export function defaultProgress(): ProgressState {
  return {
    version: 2,
    totalAnswered: 0,
    correctCount: 0,
    streak: 0,
    bestStreak: 0,
    daily: {},
    lastActiveDate: null,
    stats: {},
    recent: [],
    unlocked: ['m1'],
    teacher: { ...DEFAULT_TEACHER },
  };
}

function parse(raw: string | null): ProgressState | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<ProgressState>;
    const base = defaultProgress();
    const merged: ProgressState = {
      ...base,
      ...parsed,
      version: 2,
      teacher: { ...base.teacher, ...(parsed.teacher || {}) },
      stats: parsed.stats || {},
      recent: parsed.recent || [],
      unlocked: parsed.unlocked && parsed.unlocked.length ? parsed.unlocked : ['m1'],
      daily: parsed.daily || {},
    };
    return merged;
  } catch {
    return null;
  }
}

/** Load progress for one language. Russian migrates from the legacy single-key store. */
export function loadProgress(lang: LangId): ProgressState {
  try {
    const direct = parse(localStorage.getItem(progressKey(lang)));
    if (direct) return direct;
    if (lang === 'ru') {
      // Migrate pre-dual-language data into the Russian store.
      const legacy = parse(localStorage.getItem(LEGACY_KEY));
      if (legacy) {
        localStorage.setItem(progressKey('ru'), JSON.stringify(legacy));
        try {
          localStorage.removeItem(LEGACY_KEY);
        } catch {
          /* ignore */
        }
        return legacy;
      }
    }
    return defaultProgress();
  } catch {
    return defaultProgress();
  }
}

export function saveProgress(lang: LangId, state: ProgressState): void {
  try {
    localStorage.setItem(progressKey(lang), JSON.stringify(state));
  } catch {
    /* ignore quota / private mode errors */
  }
}

export function clearProgress(lang: LangId): void {
  try {
    localStorage.removeItem(progressKey(lang));
    if (lang === 'ru') localStorage.removeItem(LEGACY_KEY);
  } catch {
    /* ignore */
  }
}

export function loadLang(): LangId {
  try {
    return localStorage.getItem(LANG_KEY) === 'en' ? 'en' : 'ru';
  } catch {
    return 'ru';
  }
}

export function saveLang(lang: LangId): void {
  try {
    localStorage.setItem(LANG_KEY, lang);
  } catch {
    /* ignore */
  }
}

export function todayKey(d = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}
