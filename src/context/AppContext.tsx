import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { GameMode, LangId, ModuleId, ProgressState, TeacherConfig } from '../types';
import {
  clearProgress,
  defaultProgress,
  loadLang,
  loadProgress,
  saveLang,
  saveProgress,
  todayKey,
} from '../lib/storage';
import { computeMastery, isUnlocked, MODULE_ORDER, recomputeUnlocks } from '../lib/difficulty';

type Theme = 'light' | 'dark';

interface AppContextValue {
  /** Active learning language — UI stays Uzbek, content is ru/en */
  lang: LangId;
  setLang: (lang: LangId) => void;
  theme: Theme;
  toggleTheme: () => void;
  progress: ProgressState;
  recordAnswer: (value: number, correct: boolean, mode: GameMode) => void;
  resetProgress: () => void;
  updateTeacher: (partial: Partial<TeacherConfig>) => void;
  setTrainingActive: (active: boolean) => void;
  isUnlocked: (id: ModuleId) => boolean;
  masteryOf: (id: ModuleId) => ReturnType<typeof computeMastery>;
  accuracy: number;
  weakestGroups: { label: string; accuracy: number; attempts: number }[];
  activeModules: ModuleId[];
}

const AppContext = createContext<AppContextValue | null>(null);

function getInitialTheme(): Theme {
  if (typeof document !== 'undefined' && document.documentElement.classList.contains('dark')) {
    return 'dark';
  }
  return 'light';
}

function groupsForWeakness(progress: ProgressState) {
  const buckets: Record<string, { correct: number; attempts: number }> = {};
  for (const [key, stat] of Object.entries(progress.stats)) {
    const v = Number(key);
    const decadeNum = v < 100 ? Math.floor(v / 10) * 10 : null;
    const label = decadeNum !== null ? `${decadeNum}–${decadeNum + 9}` : v < 1000 ? '100+ (yuzlik)' : '1000+ (ming)';
    if (!buckets[label]) buckets[label] = { correct: 0, attempts: 0 };
    buckets[label].correct += stat.correct;
    buckets[label].attempts += stat.correct + stat.incorrect;
  }
  return Object.entries(buckets)
    .map(([label, { correct, attempts }]) => ({
      label,
      attempts,
      accuracy: attempts > 0 ? correct / attempts : 1,
    }))
    .filter((g) => g.attempts > 0)
    .sort((a, b) => a.accuracy - b.accuracy)
    .slice(0, 4);
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<Theme>(getInitialTheme);
  // Active language; progress always corresponds to this language.
  const [lang, setLangState] = useState<LangId>(() => loadLang());
  const [progress, setProgress] = useState<ProgressState>(() => loadProgress(loadLang()));

  useEffect(() => {
    if (theme === 'dark') document.documentElement.classList.add('dark');
    else document.documentElement.classList.remove('dark');
    try {
      localStorage.setItem('rnt-theme', theme);
    } catch {
      /* ignore */
    }
  }, [theme]);

  // Persist progress for the ACTIVE language only.
  useEffect(() => {
    saveProgress(lang, progress);
  }, [progress, lang]);

  const setLang = useCallback((next: LangId) => {
    // Persist the choice and swap in the other language's independent progress.
    saveLang(next);
    setLangState(next);
    setProgress(loadProgress(next));
  }, []);

  const toggleTheme = useCallback(() => setTheme((t) => (t === 'dark' ? 'light' : 'dark')), []);

  const recordAnswer = useCallback(
    (value: number, correct: boolean, mode: GameMode) => {
      setProgress((prev) => {
        const today = todayKey();
        const stat = prev.stats[String(value)] ?? { correct: 0, incorrect: 0 };
        const newStat = {
          correct: stat.correct + (correct ? 1 : 0),
          incorrect: stat.incorrect + (correct ? 0 : 1),
        };
        const stats = { ...prev.stats, [String(value)]: newStat };
        const recent = [{ mode, value, correct, ts: Date.now() }, ...prev.recent].slice(0, 25);
        const daily = { ...prev.daily };
        daily[today] = (daily[today] ?? 0) + 1;

        let streak = prev.streak;
        let bestStreak = prev.bestStreak;
        if (prev.lastActiveDate !== today) {
          const yesterday = todayKey(new Date(Date.now() - 86400000));
          streak = prev.lastActiveDate === yesterday ? prev.streak + 1 : 1;
          bestStreak = Math.max(bestStreak, streak);
        }

        const next: ProgressState = {
          ...prev,
          totalAnswered: prev.totalAnswered + 1,
          correctCount: prev.correctCount + (correct ? 1 : 0),
          streak,
          bestStreak,
          daily,
          lastActiveDate: today,
          stats,
          recent,
        };
        next.unlocked = recomputeUnlocks(next);
        return next;
      });
    },
    [],
  );

  const resetProgress = useCallback(() => {
    clearProgress(lang);
    setProgress(defaultProgress());
  }, [lang]);

  const updateTeacher = useCallback((partial: Partial<TeacherConfig>) => {
    setProgress((prev) => ({ ...prev, teacher: { ...prev.teacher, ...partial } }));
  }, []);

  const setTrainingActive = useCallback(
    (active: boolean) => updateTeacher({ trainingActive: active }),
    [updateTeacher],
  );

  const unlockedFn = useCallback((id: ModuleId) => isUnlocked(progress, id), [progress]);

  const masteryOf = useCallback(
    (id: ModuleId) => computeMastery(progress, id),
    [progress],
  );

  const accuracy = progress.totalAnswered > 0 ? progress.correctCount / progress.totalAnswered : 0;

  const weakestGroups = useMemo(() => groupsForWeakness(progress), [progress]);

  const activeModules = useMemo(
    () => (progress.teacher.modules.length ? progress.teacher.modules : MODULE_ORDER),
    [progress.teacher.modules],
  );

  const value: AppContextValue = {
    lang,
    setLang,
    theme,
    toggleTheme,
    progress,
    recordAnswer,
    resetProgress,
    updateTeacher,
    setTrainingActive,
    isUnlocked: unlockedFn,
    masteryOf,
    accuracy,
    weakestGroups,
    activeModules,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
