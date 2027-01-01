import type { LangId, ProgressState, TeacherConfig } from '../types';

const LEGACY_PROGRESS_KEY = (lang: LangId) => `rnt-progress-${lang}`;
const progressKey = (lang: LangId) => `rnt2-progress-${lang}`;
const LANG_KEY = 'rnt2-lang';
const THEME_KEY = 'rnt-theme';

export const DEFAULT_TEACHER: TeacherConfig = {
  customRange: null,
  mode: 'listen',
  voice: '',
  rate: 1,
  questionCount: 10,
};

export function defaultProgress(): ProgressState {
  return {
    version: 3,
    totalAnswered: 0,
    correctCount: 0,
    streak: 0,
    bestStreak: 0,
    daily: {},
    lastActiveDate: null,
    stats: {},
    recent: [],
    cursors: {},
    teacher: { ...DEFAULT_TEACHER },
  };
}

function parse(raw: string | null): ProgressState | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<ProgressState>;
    const base = defaultProgress();
    return {
      ...base,
      totalAnswered: Number(parsed.totalAnswered) || 0,
      correctCount: Number(parsed.correctCount) || 0,
      streak: Number(parsed.streak) || 0,
      bestStreak: Number(parsed.bestStreak) || 0,
      daily: parsed.daily && typeof parsed.daily === 'object' ? parsed.daily : {},
      lastActiveDate: typeof parsed.lastActiveDate === 'string' ? parsed.lastActiveDate : null,
      stats: parsed.stats && typeof parsed.stats === 'object' ? parsed.stats : {},
      recent: Array.isArray(parsed.recent) ? parsed.recent : [],
      cursors: parsed.cursors && typeof parsed.cursors === 'object' ? parsed.cursors : {},
      teacher: { ...base.teacher, ...(parsed.teacher || {}) },
    };
  } catch {
    return null;
  }
}

/** Load progress for one language. Older `rnt-progress-*` data is migrated once. */
export function loadProgress(lang: LangId): ProgressState {
  try {
    const direct = parse(localStorage.getItem(progressKey(lang)));
    if (direct) return direct;
    const legacy = parse(localStorage.getItem(LEGACY_PROGRESS_KEY(lang)));
    if (legacy) {
      saveProgress(lang, legacy);
      return legacy;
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
    localStorage.removeItem(LEGACY_PROGRESS_KEY(lang));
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

export function loadTheme(): 'light' | 'dark' {
  try {
    return localStorage.getItem(THEME_KEY) === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

export function saveTheme(theme: 'light' | 'dark'): void {
  try {
    localStorage.setItem(THEME_KEY, theme);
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
