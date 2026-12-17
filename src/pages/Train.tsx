import { motion } from 'framer-motion';
import { Headphones, MessageSquare, Shuffle, Play, Lock, Check, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { CONTENT } from '../lib/content';
import { MODULE_ORDER } from '../lib/difficulty';
import type { Difficulty, GameMode, ModuleId } from '../types';
import { Card, Badge } from '../components/ui';

const MODES: { mode: GameMode; title: string; desc: (langWord: string) => string; icon: typeof Headphones; color: string }[] = [
  {
    mode: 'listen',
    title: 'Eshitib tanlang',
    desc: (w) => `${w.charAt(0).toUpperCase() + w.slice(1)} sonni eshiting va to‘g‘ri raqamni tanlang.`,
    icon: Headphones,
    color: 'from-indigo-500 to-blue-500',
  },
  {
    mode: 'recognize',
    title: 'Sonni tanib oling',
    desc: (w) => `Raqamni ko‘ring va uning ${w} yozilishini tanlang.`,
    icon: MessageSquare,
    color: 'from-violet-500 to-fuchsia-500',
  },
  {
    mode: 'random',
    title: 'Aralash mashq',
    desc: () => 'Barcha turlardan tasodifiy savollar.',
    icon: Shuffle,
    color: 'from-amber-500 to-orange-500',
  },
];

const DIFFICULTIES: { id: Difficulty; label: string; desc: string }[] = [
  { id: 'easy', label: 'Oson', desc: 'Yaqin variantlar, kichik sonlar' },
  { id: 'medium', label: 'O‘rta', desc: 'Yaxshiroq aralashtirilgan' },
  { id: 'hard', label: 'Qiyin', desc: 'Katta farqdagi variantlar' },
];

const DIFFICULTY_LABEL: Record<Difficulty, string> = {
  easy: 'Oson',
  medium: 'O‘rta',
  hard: 'Qiyin',
};

const COUNTS = [
  { n: 0, label: 'Cheksiz' },
  { n: 5, label: '5 ta' },
  { n: 10, label: '10 ta' },
  { n: 20, label: '20 ta' },
];

export function Train() {
  const { progress, isUnlocked, updateTeacher, activeModules, lang } = useApp();
  const teacher = progress.teacher;
  const MODULES = CONTENT[lang].modules;
  const langWord = lang === 'ru' ? 'ruscha' : 'inglizcha';

  const unlockedActiveCount =
    (teacher.unlockedAll ? activeModules : activeModules.filter((m) => isUnlocked(m))).length || 1;

  const toggleModule = (id: ModuleId) => {
    if (!isUnlocked(id)) return;
    const currentlySelectedUnlocked = teacher.modules.filter((m) => isUnlocked(m));
    const has = currentlySelectedUnlocked.includes(id);
    // Never allow deselecting the last unlocked module.
    if (has && currentlySelectedUnlocked.length <= 1) return;
    const nextUnlocked = has
      ? currentlySelectedUnlocked.filter((m) => m !== id)
      : [...currentlySelectedUnlocked, id];
    updateTeacher({ modules: MODULE_ORDER.filter((m) => nextUnlocked.includes(m)) });
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">Mashq zonalari</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          O‘yin tarzida o‘rganing. Har bir rejim sizning zaif sonlaringizga ko‘proq e’tibor beradi.
        </p>
      </div>

      {/* Mode cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {MODES.map((m, i) => (
          <motion.div key={m.mode} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
            <Link to={`/train/${m.mode}`} className="group block h-full">
              <Card className="flex h-full flex-col gap-3 p-5 transition group-hover:-translate-y-1 group-hover:shadow-glow">
                <div className={`grid h-12 w-12 place-items-center rounded-xl bg-gradient-to-br ${m.color} text-white shadow-glow`}>
                  <m.icon className="h-6 w-6" />
                </div>
                <div>
                  <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">{m.title}</h3>
                  <p className="text-sm text-slate-500 dark:text-slate-400">{m.desc(langWord)}</p>
                </div>
                <span className="mt-auto inline-flex items-center gap-1 text-sm font-semibold text-indigo-600 transition-all group-hover:gap-2 dark:text-indigo-300">
                  <Play className="h-4 w-4" /> Boshlash
                </span>
              </Card>
            </Link>
          </motion.div>
        ))}
      </div>

      {/* Settings */}
      <Card className="p-5">
        <div className="mb-4 flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-indigo-500" />
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">Mashq sozlamalari</h2>
        </div>

        <div className="space-y-5">
          <div>
            <div className="mb-2 text-sm font-semibold text-slate-700 dark:text-slate-200">Modullar</div>
            <div className="flex flex-wrap gap-2">
              {MODULES.map((m) => {
                const unlocked = isUnlocked(m.id);
                const selected = teacher.modules.includes(m.id) && unlocked;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => toggleModule(m.id)}
                    disabled={!unlocked}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-medium transition ${
                      selected
                        ? 'border-indigo-500 bg-indigo-500 text-white'
                        : 'border-slate-300 text-slate-600 dark:border-slate-700 dark:text-slate-300'
                    } ${!unlocked ? 'cursor-not-allowed opacity-50' : 'hover:border-indigo-400'}`}
                  >
                    {!unlocked && <Lock className="h-3.5 w-3.5" />}
                    {m.title}
                    {selected && unlocked && <Check className="h-3.5 w-3.5" />}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <div className="mb-2 text-sm font-semibold text-slate-700 dark:text-slate-200">Qiyinlik darajasi</div>
            <div className="grid grid-cols-3 gap-2">
              {DIFFICULTIES.map((d) => (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => updateTeacher({ difficulty: d.id })}
                  className={`rounded-xl border p-3 text-left transition ${
                    teacher.difficulty === d.id
                      ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-500/10'
                      : 'border-slate-300 hover:border-indigo-300 dark:border-slate-700'
                  }`}
                >
                  <div className="text-sm font-bold text-slate-800 dark:text-slate-100">{d.label}</div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">{d.desc}</div>
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="mb-2 text-sm font-semibold text-slate-700 dark:text-slate-200">Savollar soni</div>
            <div className="flex flex-wrap gap-2">
              {COUNTS.map((c) => (
                <button
                  key={c.n}
                  type="button"
                  onClick={() => updateTeacher({ questionCount: c.n })}
                  className={`rounded-xl border px-4 py-2 text-sm font-semibold transition ${
                    teacher.questionCount === c.n
                      ? 'border-indigo-500 bg-indigo-500 text-white'
                      : 'border-slate-300 text-slate-600 dark:border-slate-700 dark:text-slate-300'
                  }`}
                >
                  {c.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <Badge tone="indigo">{lang === 'ru' ? '🇷🇺 Ruscha' : '🇬🇧 Inglizcha'}</Badge>
            <Badge tone="slate">Faol modullar: {unlockedActiveCount}</Badge>
            <Badge tone="slate">Qiyinlik: {DIFFICULTY_LABEL[teacher.difficulty]}</Badge>
            <Badge tone="slate">{teacher.questionCount > 0 ? `${teacher.questionCount} ta savol` : 'Cheksiz rejim'}</Badge>
            {teacher.customRange && (
              <Badge tone="amber">Diapazon {teacher.customRange[0]}–{teacher.customRange[1]}</Badge>
            )}
          </div>
        </div>
      </Card>
    </div>
  );
}
