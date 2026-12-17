import { useState } from 'react';
import { motion } from 'framer-motion';
import { ChevronDown, Info } from 'lucide-react';
import type { NumberEntry } from '../types';
import { SpeakerButton, Badge } from './ui';

export function NumberCard({ entry, index = 0 }: { entry: NumberEntry; index?: number }) {
  const [open, setOpen] = useState(false);
  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay: Math.min(index * 0.02, 0.4) }}
      className="card overflow-hidden"
    >
      <div className="flex items-start justify-between gap-3 p-4">
        <div className="flex items-center gap-3">
          <div className="grid h-14 w-14 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-indigo-500/10 to-violet-500/10 text-2xl font-bold text-indigo-600 dark:text-indigo-300">
            {entry.value}
          </div>
          <div>
            <div className="font-cyrillic text-xl font-bold text-slate-900 dark:text-white">{entry.words}</div>
            <div className="text-xs text-slate-500 dark:text-slate-400">{entry.pronunciation}</div>
          </div>
        </div>
        <SpeakerButton text={entry.words} value={entry.value} size="md" />
      </div>
      <div className="flex items-center justify-between px-4 pb-2">
        <Badge tone="slate">O'zbekcha: {entry.uzbek}</Badge>
        {entry.isKey && <Badge tone="amber">Asosiy</Badge>}
      </div>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center justify-between border-t border-slate-100 px-4 py-2.5 text-sm font-medium text-slate-500 transition hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/50 dark:text-slate-400"
      >
        <span className="flex items-center gap-1.5">
          <Info className="h-4 w-4" /> Tushuntirish
        </span>
        <ChevronDown className={`h-4 w-4 transition ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <motion.div
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: 'auto', opacity: 1 }}
          className="overflow-hidden border-t border-slate-100 px-4 py-3 text-sm text-slate-600 dark:border-slate-800 dark:text-slate-300"
        >
          <p>{entry.explanation}</p>
          {entry.note && (
            <p className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300">
              {entry.note}
            </p>
          )}
        </motion.div>
      )}
    </motion.div>
  );
}
