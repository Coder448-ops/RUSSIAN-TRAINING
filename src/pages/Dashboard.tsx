import { motion } from 'framer-motion';
import {
  Trophy,
  Target,
  Percent,
  Flame,
  Lock,
  BookOpen,
  Play,
  ArrowRight,
  TrendingDown,
  Clock,
  CheckCircle2,
  XCircle,
  Sparkles,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { CONTENT } from '../lib/content';
import { MODULE_ORDER } from '../lib/difficulty';
import { InstallAppButton } from '../components/InstallAppButton';
import { Card, StatCard, ProgressBar, Badge } from '../components/ui';

function greeting(): string {
  const h = new Date().getHours();
  if (h < 6) return 'Xayrli tun';
  if (h < 12) return 'Xayrli tong';
  if (h < 18) return 'Xayrli kun';
  return 'Xayrli oqshom';
}

// "speak" / "type" stay listed only so results saved before their removal still render.
const MODE_LABEL: Record<string, string> = {
  listen: 'Eshitish',
  recognize: 'Tanib olish',
  speak: 'Talaffuz',
  type: 'Yozish',
  random: 'Aralash',
};

function timeAgo(ts: number): string {
  const diff = Date.now() - ts;
  const m = Math.floor(diff / 60000);
  if (m < 1) return 'hozir';
  if (m < 60) return `${m} daq oldin`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h} soat oldin`;
  return `${Math.floor(h / 24)} kun oldin`;
}

export function Dashboard() {
  const { progress, accuracy, masteryOf, isUnlocked, weakestGroups, lang, setLang } = useApp();
  const content = CONTENT[lang];
  const MODULES = content.modules;
  const langWord = lang === 'ru' ? 'rus' : 'ingliz';

  const accuracyPct = Math.round(accuracy * 100);
  const unlockedCount = MODULE_ORDER.filter((m) => isUnlocked(m)).length;

  return (
    <div className="space-y-8">
      {/* Hero */}
      <motion.section
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-600 via-violet-600 to-fuchsia-600 p-8 text-white shadow-glow"
      >
        <div className="absolute inset-0 bg-grid opacity-20" />
        <div className="relative">
          <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold backdrop-blur">
            <Sparkles className="h-3.5 w-3.5" /> Shaxsiy o'qituvchi
          </div>
          <h1 className="font-display text-3xl font-extrabold sm:text-4xl">
            {greeting()}! Keling, {langWord} raqamlarini o‘rganamiz.
          </h1>
          <p className="mt-2 max-w-xl text-indigo-100">
            {content.shortLabel} raqamlarni eshitib, ko‘rib va talaffuz qilib o‘rganing. Har bir son uchun talaffuz va
            o‘zbekcha tushuntirish tayyor.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link to="/train/random" className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 font-bold text-indigo-700 shadow transition hover:scale-[1.02]">
              <Play className="h-4 w-4" /> Mashqni boshlash
            </Link>
            <Link to="/learn" className="inline-flex items-center gap-2 rounded-xl border border-white/40 px-5 py-3 font-semibold text-white transition hover:bg-white/10">
              <BookOpen className="h-4 w-4" /> O‘rganish markazi
            </Link>
            <InstallAppButton variant="hero" />
          </div>
        </div>
      </motion.section>

      {/* Language selector — RU and EN are fully independent tracks */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.05 }}
        className="space-y-2"
      >
        <div className="text-center text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
          O‘rganish tili
        </div>
        <div className="grid grid-cols-2 gap-3 sm:max-w-lg sm:mx-auto">
          {(['ru', 'en'] as const).map((id) => {
            const c = CONTENT[id];
            const active = lang === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setLang(id)}
                className={`flex items-center justify-center gap-2 rounded-2xl border-2 px-4 py-3 font-semibold transition active:scale-[0.98] ${
                  active
                    ? 'border-indigo-500 bg-indigo-50 shadow-glow dark:bg-indigo-500/10 text-indigo-700 dark:text-indigo-300'
                    : 'border-slate-200 bg-white text-slate-600 hover:border-indigo-300 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                }`}
              >
                <span className="text-xl leading-none">{c.flag}</span>
                <span>{c.label}</span>
                {active && <Badge tone="indigo">faol</Badge>}
              </button>
            );
          })}
        </div>
        <p className="text-center text-xs text-slate-400 dark:text-slate-500">
          Har bir til uchun modullar, talaffuz va progress alohida saqlanadi.
        </p>
      </motion.section>

      {/* Stats */}
      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Jami savollar" value={progress.totalAnswered} icon={<Target className="h-6 w-6" />} />
        <StatCard
          label="To‘g‘ri javoblar"
          value={progress.correctCount}
          icon={<Trophy className="h-6 w-6" />}
          accent="from-emerald-500 to-teal-500"
        />
        <StatCard
          label="Aniqlik"
          value={`${accuracyPct}%`}
          icon={<Percent className="h-6 w-6" />}
          accent="from-violet-500 to-fuchsia-500"
          hint={progress.totalAnswered > 0 ? `${progress.totalAnswered} tadan` : 'Hali boshlanmadi'}
        />
        <StatCard
          label="Davomiy kunlar"
          value={progress.streak}
          icon={<Flame className="h-6 w-6" />}
          accent="from-amber-500 to-orange-500"
          hint={`Eng yaxshi: ${progress.bestStreak}`}
        />
      </section>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Module progress */}
        <section className="lg:col-span-2">
          <h2 className="mb-4 text-xl font-bold text-slate-900 dark:text-white">Modullar holati</h2>
          <div className="space-y-3">
            {MODULES.map((m, i) => {
              const unlocked = isUnlocked(m.id);
              const mastery = masteryOf(m.id);
              return (
                <motion.div
                  key={m.id}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.05 }}
                >
                  <Card className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-center gap-3">
                      <div
                        className={`grid h-11 w-11 place-items-center rounded-xl text-lg font-bold ${
                          unlocked
                            ? 'bg-gradient-to-br from-indigo-500 to-violet-500 text-white'
                            : 'bg-slate-200 text-slate-400 dark:bg-slate-800'
                        }`}
                      >
                        {i + 1}
                      </div>
                      <div>
                        <div className="font-semibold text-slate-900 dark:text-white">{m.title}</div>
                        <div className="text-xs text-slate-500 dark:text-slate-400">{m.rangeLabel}</div>
                      </div>
                    </div>
                    <div className="flex flex-1 items-center gap-3 sm:max-w-[260px]">
                      {unlocked ? (
                        <>
                          <ProgressBar value={mastery.accuracy} className="flex-1" />
                          <span className="w-12 text-right text-sm font-semibold text-slate-600 dark:text-slate-300">
                            {Math.round(mastery.accuracy * 100)}%
                          </span>
                        </>
                      ) : (
                        <Badge tone="slate">
                          <Lock className="h-3.5 w-3.5" /> Yo‘nalish uchun oldingi modulni yakunlang
                        </Badge>
                      )}
                    </div>
                    <Link to={`/learn?m=${m.id}`} className="ghost-btn px-3 py-1.5 text-sm">
                      O‘rganish <ArrowRight className="h-4 w-4" />
                    </Link>
                  </Card>
                </motion.div>
              );
            })}
          </div>
        </section>

        {/* Side: weakest + recent */}
        <section className="space-y-6">
          <div>
            <h2 className="mb-3 text-xl font-bold text-slate-900 dark:text-white">Zaif guruhlar</h2>
            <Card className="p-4">
              {weakestGroups.length === 0 ? (
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  Hali savollar yo‘q. Mashq boshlang — tahlil bu yerda paydo bo‘ladi.
                </p>
              ) : (
                <div className="space-y-3">
                  {weakestGroups.map((g) => (
                    <div key={g.label}>
                      <div className="mb-1 flex items-center justify-between text-sm">
                        <span className="flex items-center gap-1.5 font-medium text-slate-700 dark:text-slate-200">
                          <TrendingDown className="h-4 w-4 text-rose-500" /> {g.label}
                        </span>
                        <span className="font-semibold text-rose-500">{Math.round(g.accuracy * 100)}%</span>
                      </div>
                      <ProgressBar value={g.accuracy} className="h-2" />
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>

          <div>
            <h2 className="mb-3 text-xl font-bold text-slate-900 dark:text-white">So‘nggi natijalar</h2>
            <Card className="p-4">
              {progress.recent.length === 0 ? (
                <p className="text-sm text-slate-500 dark:text-slate-400">Hali natijalar yo‘q.</p>
              ) : (
                <div className="space-y-2">
                  {progress.recent.slice(0, 6).map((r, i) => (
                    <div key={i} className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 dark:bg-slate-800/60">
                      <div className="flex items-center gap-2">
                        {r.correct ? (
                          <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                        ) : (
                          <XCircle className="h-4 w-4 text-rose-500" />
                        )}
                        <span className="font-cyrillic text-sm font-semibold text-slate-800 dark:text-slate-100">{r.value}</span>
                        <Badge tone="slate">{MODE_LABEL[r.mode]}</Badge>
                      </div>
                      <span className="flex items-center gap-1 text-xs text-slate-400">
                        <Clock className="h-3 w-3" /> {timeAgo(r.ts)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>

          <div className="rounded-2xl bg-gradient-to-br from-indigo-500/10 to-violet-500/10 p-4 text-sm text-slate-600 dark:text-slate-300">
            Ochiq modullar: <span className="font-bold text-indigo-600 dark:text-indigo-300">{unlockedCount} / 5</span>.
            Keyingi modulni ochish uchun oldingi modulda kamida 6 ta savolga 70% aniqlikka erishing.
          </div>
        </section>
      </div>
    </div>
  );
}
