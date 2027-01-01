import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { LangId, ModuleId, ProgressState, QuestionMode, TeacherConfig } from '../types';
import {
  clearProgress,
  defaultProgress,
  loadLang,
  loadProgress,
  loadTheme,
  saveLang,
  saveProgress,
  saveTheme,
  todayKey,
} from '../lib/storage';
import { CONTENT } from '../lib/content';

type Theme = 'light' | 'dark';

export interface ModuleStatSummary {
  attempts: number;
  correct: number;
  accuracy: number;
}

interface AppContextValue {
  lang: LangId;
  setLang: (lang: LangId) => void;
  theme: Theme;
  toggleTheme: () => void;
  progress: ProgressState;
  recordAnswer: (value: number, mode: QuestionMode, correct: boolean) => void;
  setCursor: (key: string, position: number) => void;
  resetProgress: () => void;
  updateTeacher: (partial: Partial<TeacherConfig>) => void;
  accuracy: number;
  moduleSummary: (id: ModuleId) => ModuleStatSummary;
  /** Progress snapshot of the other language (for the home screen cards). */
  otherLangProgress: ProgressState;
}

const AppContext = createContext<AppContextValue | null>(null);

function getInitialTheme(): Theme {
  if (typeof document !== 'undefined' && document.documentElement.classList.contains('dark')) {
    return 'dark';
  }
  return loadTheme();
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<Theme>(getInitialTheme);
  const [lang, setLangState] = useState<LangId>(() => loadLang());
  const [progress, setProgress] = useState<ProgressState>(() => loadProgress(loadLang()));
  const [otherLangProgress, setOtherLangProgress] = useState<ProgressState>(() =>
    loadProgress(loadLang() === 'ru' ? 'en' : 'ru'),
  );

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    saveTheme(theme);
  }, [theme]);

  useEffect(() => {
    saveProgress(lang, progress);
  }, [progress, lang]);

  const setLang = useCallback(
    (next: LangId) => {
      if (next === lang) return;
      saveProgress(lang, progress);
      setOtherLangProgress(progress);
      saveLang(next);
      setLangState(next);
      setProgress(loadProgress(next));
    },
    [lang, progress],
  );

  const toggleTheme = useCallback(() => setTheme((t) => (t === 'dark' ? 'light' : 'dark')), []);

  const recordAnswer = useCallback((value: number, mode: QuestionMode, correct: boolean) => {
    setProgress((prev) => {
      const today = todayKey();
      const stat = prev.stats[String(value)] ?? { correct: 0, incorrect: 0 };
      const stats = {
        ...prev.stats,
        [String(value)]: {
          correct: stat.correct + (correct ? 1 : 0),
          incorrect: stat.incorrect + (correct ? 0 : 1),
        },
      };
      const daily = { ...prev.daily };
      daily[today] = (daily[today] ?? 0) + 1;

      let streak = prev.streak;
      let bestStreak = prev.bestStreak;
      if (prev.lastActiveDate !== today) {
        const yesterday = todayKey(new Date(Date.now() - 86400000));
        streak = prev.lastActiveDate === yesterday ? prev.streak + 1 : 1;
        bestStreak = Math.max(bestStreak, streak);
      }

      return {
        ...prev,
        totalAnswered: prev.totalAnswered + 1,
        correctCount: prev.correctCount + (correct ? 1 : 0),
        streak,
        bestStreak,
        daily,
        lastActiveDate: today,
        stats,
        recent: [{ mode, value, correct, ts: Date.now() }, ...prev.recent].slice(0, 30),
      };
    });
  }, []);

  const setCursor = useCallback((key: string, position: number) => {
    setProgress((prev) => ({ ...prev, cursors: { ...prev.cursors, [key]: position } }));
  }, []);

  const resetProgress = useCallback(() => {
    clearProgress(lang);
    setProgress(defaultProgress());
  }, [lang]);

  const updateTeacher = useCallback((partial: Partial<TeacherConfig>) => {
    setProgress((prev) => ({ ...prev, teacher: { ...prev.teacher, ...partial } }));
  }, []);

  const accuracy = progress.totalAnswered > 0 ? progress.correctCount / progress.totalAnswered : 0;

  const moduleSummary = useCallback(
    (id: ModuleId): ModuleStatSummary => {
      const mod = CONTENT[lang].modules.find((m) => m.id === id);
      if (!mod) return { attempts: 0, correct: 0, accuracy: 0 };
      let attempts = 0;
      let correct = 0;
      for (const v of mod.values) {
        const stat = progress.stats[String(v)];
        if (!stat) continue;
        attempts += stat.correct + stat.incorrect;
        correct += stat.correct;
      }
      return { attempts, correct, accuracy: attempts > 0 ? correct / attempts : 0 };
    },
    [lang, progress.stats],
  );

  const value = useMemo<AppContextValue>(
    () => ({
      lang,
      setLang,
      theme,
      toggleTheme,
      progress,
      recordAnswer,
      setCursor,
      resetProgress,
      updateTeacher,
      accuracy,
      moduleSummary,
      otherLangProgress,
    }),
    [
      lang,
      setLang,
      theme,
      toggleTheme,
      progress,
      recordAnswer,
      setCursor,
      resetProgress,
      updateTeacher,
      accuracy,
      moduleSummary,
      otherLangProgress,
    ],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
