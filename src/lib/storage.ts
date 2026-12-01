import type { ModuleId, ProgressState, TeacherConfig } from '../types';

const STORAGE_KEY = 'rnt-progress-v1';

export const DEFAULT_TEACHER: TeacherConfig = {
  unlockedAll: false,
  modules: ['m1', 'm2', 'm3', 'm4', 'm5'],
  difficulty: 'easy',
  questionCount: 0,
  customRange: null,
  trainingActive: false,
};

export function defaultProgress(): ProgressState {
  return {
    version: 1,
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

export function loadProgress(): ProgressState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultProgress();
    const parsed = JSON.parse(raw) as Partial<ProgressState>;
    const base = defaultProgress();
    const merged: ProgressState = {
      ...base,
      ...parsed,
      teacher: { ...base.teacher, ...(parsed.teacher || {}) },
      stats: parsed.stats || {},
      recent: parsed.recent || [],
      unlocked: parsed.unlocked && parsed.unlocked.length ? parsed.unlocked : ['m1'],
      daily: parsed.daily || {},
    };
    return merged;
  } catch {
    return defaultProgress();
  }
}

export function saveProgress(state: ProgressState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    /* ignore quota / private mode errors */
  }
}

export function clearProgress(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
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
