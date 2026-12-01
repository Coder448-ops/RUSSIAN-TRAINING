import { useState } from 'react';
import { motion } from 'framer-motion';
import { Lock, BookOpen, Headphones, MessageSquare, Shuffle, GraduationCap } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { CONTENT } from '../lib/content';
import { MODULE_ORDER } from '../lib/difficulty';
import type { ModuleId } from '../types';
import { NumberCard } from '../components/NumberCard';
import { Card, ProgressBar, Badge, SpeakerButton } from '../components/ui';

const PRACTICE = [
  { mode: 'listen', label: "Eshitib tanlang", icon: Headphones },
  { mode: 'recognize', label: "Tanib oling", icon: MessageSquare },
  { mode: 'random', label: 'Aralash', icon: Shuffle },
] as const;

export function Learn() {
  const { isUnlocked, masteryOf, lang } = useApp();
  const MODULES = CONTENT[lang].modules;
  const [selected, setSelected] = useState<ModuleId>('m1');
  const module = MODULES.find((m) => m.id === selected)!;
  const unlocked = isUnlocked(selected);
  const mastery = masteryOf(selected);
  const langWord = lang === 'ru' ? 'ruscha' : 'inglizcha';

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">O‘rganish markazi</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Har bir sonning {langWord} yozilishi, talaffuzi va o‘zbekcha ma’nosini o‘rganing.
        </p>
      </div>

      {/* Module selector */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {MODULES.map((m, i) => {
          const open = isUnlocked(m.id);
          const active = m.id === selected;
          return (
            <button
              key={m.id}
              type="button"
              onClick={() => open && setSelected(m.id)}
              className={`relative overflow-hidden rounded-2xl border p-4 text-left transition active:scale-[0.98] ${
                active
                  ? 'border-indigo-500 bg-gradient-to-br from-indigo-500/10 to-violet-500/10 shadow-glow'
                  : 'border-slate-200 bg-white hover:border-indigo-300 dark:border-slate-800 dark:bg-slate-900'
              } ${!open ? 'cursor-not-allowed opacity-60' : ''}`}
            >
              <div className="mb-2 flex items-center justify-between">
                <span className="grid h-8 w-8 place-items-center rounded-lg bg-gradient-to-br from-indigo-500 to-violet-500 text-sm font-bold text-white">
                  {i + 1}
                </span>
                {!open && <Lock className="h-4 w-4 text-slate-400" />}
              </div>
              <div className="text-sm font-semibold text-slate-800 dark:text-slate-100">{m.title}</div>
              <div className="text-xs text-slate-500 dark:text-slate-400">{m.rangeLabel}</div>
              <div className="mt-2 text-[11px] text-slate-400">{m.numbers.length} ta son</div>
            </button>
          );
        })}
      </div>

      {/* Lesson */}
      <Card className="bg-gradient-to-br from-indigo-500/5 to-violet-500/5 p-5">
        <div className="mb-2 flex items-center gap-2">
          <GraduationCap className="h-5 w-5 text-indigo-500" />
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">{module.title}</h2>
          <Badge tone="indigo">{module.rangeLabel}</Badge>
        </div>
        <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">{module.lesson}</p>
        {!unlocked && (
          <div className="mt-3 flex items-center gap-2 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-700 dark:bg-amber-500/10 dark:text-amber-300">
            <Lock className="h-4 w-4" /> Bu modul hozircha yopiq. Oldingi modulni yakunlang yoki o‘qituvchidan ochishni so‘rang.
          </div>
        )}
      </Card>

      {/* Practice launcher */}
      <div>
        <h3 className="mb-3 text-sm font-semibold text-slate-700 dark:text-slate-200">Bu modul bo‘yicha mashq</h3>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {PRACTICE.map((p) => (
            <Link
              key={p.mode}
              to={`/train/${p.mode}?m=${selected}`}
              className={`flex flex-col items-center gap-2 rounded-2xl border p-4 text-center transition hover:-translate-y-0.5 hover:border-indigo-400 hover:shadow-card ${
                unlocked
                  ? 'border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900'
                  : 'pointer-events-none border-slate-200 bg-slate-50 opacity-50 dark:border-slate-800 dark:bg-slate-900'
              }`}
            >
              <p.icon className="h-6 w-6 text-indigo-500" />
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">{p.label}</span>
            </Link>
          ))}
        </div>
      </div>

      {/* Number cards */}
      <div>
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-200">
            Sonlar ({module.numbers.length})
          </h3>
          <SpeakerButton
            text={module.numbers[0]?.words ?? ''}
            value={module.numbers[0]?.value}
            size="sm"
            label="Birinchi sonni eshiting"
          />
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {module.numbers.map((entry, i) => (
            <NumberCard key={entry.value} entry={entry} index={i} />
          ))}
        </div>
      </div>
    </div>
  );
}
