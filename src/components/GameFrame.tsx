import { ArrowLeft, RotateCcw, Home, Trophy, TrendingUp } from 'lucide-react';
import { ProgressBar } from './ui';
import { SpeakerButton } from './ui';

export function GameFrame({
  title,
  subtitle,
  onExit,
  progress,
  progressLabel,
  right,
  children,
}: {
  title: string;
  subtitle?: string;
  onExit: () => void;
  progress?: number; // 0..1
  progressLabel?: string;
  right?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="mx-auto max-w-2xl">
      <div className="mb-5 flex items-center justify-between">
        <button type="button" onClick={onExit} className="ghost-btn px-3">
          <ArrowLeft className="h-4 w-4" /> Chiqish
        </button>
        {right}
      </div>
      <div className="mb-1 flex items-end justify-between">
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">{title}</h2>
          {subtitle && <p className="text-sm text-slate-500 dark:text-slate-400">{subtitle}</p>}
        </div>
        {progressLabel && <span className="text-sm font-semibold text-indigo-600 dark:text-indigo-300">{progressLabel}</span>}
      </div>
      {typeof progress === 'number' && <ProgressBar value={progress} className="mb-6 mt-3" />}
      {children}
    </div>
  );
}

export interface MistakeItem {
  value: number;
  /** Spelling in the active learning language */
  words: string;
  yourAnswer?: string;
}

export function ResultSummary({
  correct,
  total,
  mistakes,
  onReplay,
  onExit,
  title = 'Natija',
}: {
  correct: number;
  total: number;
  mistakes?: MistakeItem[];
  onReplay: () => void;
  onExit: () => void;
  title?: string;
}) {
  const accuracy = total > 0 ? correct / total : 0;
  const pct = Math.round(accuracy * 100);
  const message =
    accuracy >= 0.9
      ? 'Ajoyib! Siz deyarli hammasini bilasiz. 🎉'
      : accuracy >= 0.7
        ? 'Yaxshi natija! Biroz mashq qilsangiz mukammal bo‘ladi.'
        : accuracy >= 0.4
          ? 'Yomon emas, lekin ko‘proq mashq kerak.'
          : 'Hech gap emas — boshidan boshlab o‘rganamiz!';

  return (
    <div className="mx-auto max-w-2xl animate-fade-up">
      <div className="card overflow-hidden p-8 text-center">
        <div className="mx-auto mb-4 grid h-16 w-16 place-items-center rounded-full bg-gradient-to-br from-indigo-500 to-violet-500 text-white shadow-glow">
          <Trophy className="h-8 w-8" />
        </div>
        <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">{title}</h2>
        <div className="my-4 text-5xl font-extrabold gradient-text">{pct}%</div>
        <p className="text-slate-600 dark:text-slate-300">
          {correct} ta to‘g‘ri, {total - correct} ta xato ({total} tadan)
        </p>
        <p className="mt-3 rounded-xl bg-slate-50 px-4 py-3 text-sm text-slate-600 dark:bg-slate-800/60 dark:text-slate-300">
          {message}
        </p>

        {mistakes && mistakes.length > 0 && (
          <div className="mt-6 text-left">
            <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-rose-600 dark:text-rose-300">
              <TrendingUp className="h-4 w-4" /> Tuzatish kerak bo‘lgan sonlar
            </div>
            <div className="space-y-2">
              {mistakes.slice(0, 8).map((m, i) => (
                <div
                  key={i}
                  className="flex items-center justify-between rounded-xl border border-slate-200 px-3 py-2 dark:border-slate-700"
                >
                  <span className="font-semibold text-slate-800 dark:text-slate-100">{m.value}</span>
                  <span className="flex items-center gap-2">
                    <span className="font-cyrillic text-slate-700 dark:text-slate-200">{m.words}</span>
                    <SpeakerButton text={m.words} value={m.value} size="sm" />
                  </span>
                  {m.yourAnswer && (
                    <span className="text-xs text-rose-500 line-through">{m.yourAnswer}</span>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <button type="button" onClick={onReplay} className="gradient-btn">
            <RotateCcw className="h-4 w-4" /> Qayta o‘ynash
          </button>
          <button type="button" onClick={onExit} className="ghost-btn justify-center">
            <Home className="h-4 w-4" /> Bosh sahifaga
          </button>
        </div>
      </div>
    </div>
  );
}
