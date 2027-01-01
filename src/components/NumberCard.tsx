import type { NumberEntry } from '../types';
import { SpeakButton } from './SpeakButton';

/** One number: digit, spelling, pronunciation, Uzbek meaning and a play button. */
export function NumberCard({ entry }: { entry: NumberEntry }) {
  return (
    <div className="card flex items-start gap-4 p-4">
      <div className="grid h-14 min-w-[3.5rem] shrink-0 place-items-center rounded-2xl bg-indigo-500/10 px-2 text-xl font-extrabold text-indigo-600 dark:text-indigo-300">
        <span className="big-number">{entry.value}</span>
      </div>
      <div className="min-w-0 flex-1">
        <div className="text-lg font-bold leading-snug text-slate-900 dark:text-white">{entry.words}</div>
        <div className="mt-0.5 text-sm muted">
          O‘qilishi: <span className="font-medium text-slate-600 dark:text-slate-300">{entry.pronunciation}</span>
        </div>
        <div className="mt-0.5 text-sm muted">
          O‘zbekcha: <span className="font-semibold text-slate-700 dark:text-slate-200">{entry.uzbek}</span>
        </div>
        {entry.note && (
          <div className="mt-2 rounded-xl bg-amber-500/10 px-3 py-2 text-xs leading-relaxed text-amber-700 dark:text-amber-300">
            {entry.note}
          </div>
        )}
      </div>
      <SpeakButton value={entry.value} size="sm" />
    </div>
  );
}
