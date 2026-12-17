import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Play,
  Square,
  RotateCcw,
  CheckCircle2,
  XCircle,
  Target,
  Flame,
  Percent,
  Lock,
  Unlock,
  Check,
  AlertTriangle,
  GraduationCap,
  ListChecks,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { CONTENT } from '../lib/content';
import { MODULE_ORDER } from '../lib/difficulty';
import type { Difficulty, ModuleId } from '../types';
import { Card, Badge, ProgressBar, StatCard } from '../components/ui';

const DIFFICULTIES: { id: Difficulty; label: string }[] = [
  { id: 'easy', label: 'Oson' },
  { id: 'medium', label: 'O‘rta' },
  { id: 'hard', label: 'Qiyin' },
];

const DIFFICULTY_LABEL: Record<Difficulty, string> = {
  easy: 'Oson',
  medium: 'O‘rta',
  hard: 'Qiyin',
};

const COUNTS = [0, 5, 10, 20, 30];

// "speak" / "type" stay listed only so results saved before their removal still render.
const MODE_LABEL: Record<string, string> = {
  listen: 'Eshitish',
  recognize: 'Tanib olish',
  speak: 'Talaffuz',
  type: 'Yozish',
  random: 'Aralash',
};

function timeAgo(ts: number): string {
  const m = Math.floor((Date.now() - ts) / 60000);
  if (m < 1) return 'hozir';
  if (m < 60) return `${m} daq oldin`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h} soat oldin`;
  return `${Math.floor(h / 24)} kun oldin`;
}

export function Teacher() {
  const { progress, isUnlocked, updateTeacher, setTrainingActive, resetProgress, masteryOf, accuracy, weakestGroups, lang, setLang } =
    useApp();
  const teacher = progress.teacher;
  const content = CONTENT[lang];
  const MODULES = content.modules;
  const [confirmReset, setConfirmReset] = useState(false);
  const [customOn, setCustomOn] = useState(!!teacher.customRange);
  const [customMin, setCustomMin] = useState(teacher.customRange?.[0] ?? 1);
  const [customMax, setCustomMax] = useState(teacher.customRange?.[1] ?? 50);
  const [rangeError, setRangeError] = useState<string | null>(null);

  // Sync local form state whenever the active language (or its saved customRange) switches.
  useEffect(() => {
    setCustomOn(!!teacher.customRange);
    setCustomMin(teacher.customRange?.[0] ?? 1);
    setCustomMax(teacher.customRange?.[1] ?? 50);
    setRangeError(null);
    setConfirmReset(false);
  }, [lang, teacher.customRange]);

  const toggleModule = (id: ModuleId) => {
    if (!isUnlocked(id)) return;
    const currentlySelectedUnlocked = teacher.modules.filter((m) => isUnlocked(m));
    const has = currentlySelectedUnlocked.includes(id);
    if (has && currentlySelectedUnlocked.length <= 1) return;
    const nextUnlocked = has
      ? currentlySelectedUnlocked.filter((m) => m !== id)
      : [...currentlySelectedUnlocked, id];
    updateTeacher({ modules: MODULE_ORDER.filter((m) => nextUnlocked.includes(m)) });
  };

  // Switch learning language; each track keeps its own stored voice (resolveVoice handles defaults).
  const switchLang = (next: 'ru' | 'en') => {
    setLang(next);
  };

  const applyCustomRange = () => {
    if (!Number.isFinite(customMin) || !Number.isFinite(customMax) || customMin < 0 || customMax < 0) {
      setRangeError('Diapazon 0 dan 1 000 000 gacha bo‘lishi kerak.');
      return;
    }
    if (customMin > 1_000_000 || customMax > 1_000_000) {
      setRangeError('Maksimal qiymat 1 000 000 dan oshmasligi kerak.');
      return;
    }
    const lo = Math.max(0, Math.min(Math.floor(customMin), Math.floor(customMax)));
    const hi = Math.min(1_000_000, Math.max(Math.floor(customMin), Math.floor(customMax)));
    setRangeError(null);
    setCustomMin(lo);
    setCustomMax(hi);
    updateTeacher({ customRange: [lo, hi] });
  };

  const accuracyPct = Math.round(accuracy * 100);
  const incorrect = progress.totalAnswered - progress.correctCount;
  const activeUnlockedCount =
    (teacher.unlockedAll ? teacher.modules : teacher.modules.filter((m) => isUnlocked(m))).length || 1;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">O‘qituvchi paneli</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Mashqni boshqaring, diapazonni tanlang va o‘quvchi natijalarini kuzating.
          </p>
        </div>
        <div className="flex items-center gap-3">
          {teacher.trainingActive ? (
            <Badge tone="emerald">
              <span className="mr-1 h-2 w-2 animate-pulse rounded-full bg-emerald-500" /> Mashq faol
            </Badge>
          ) : (
            <Badge tone="slate">Mashq to‘xtatilgan</Badge>
          )}
          <button
            type="button"
            onClick={() => setTrainingActive(!teacher.trainingActive)}
            className={teacher.trainingActive ? 'ghost-btn' : 'gradient-btn'}
          >
            {teacher.trainingActive ? <Square className="h-4 w-4" /> : <Play className="h-4 w-4" />}
            {teacher.trainingActive ? 'To‘xtatish' : 'Mashqni boshlash'}
          </button>
        </div>
      </div>

      {teacher.trainingActive && (
        <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} className="card bg-gradient-to-r from-indigo-500/10 to-violet-500/10 p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-slate-600 dark:text-slate-300">
              Mashq faol. O‘quvchi quyidagi sozlamalar bilan shug‘ullanmoqda:{' '}
              <span className="font-semibold">{activeUnlockedCount} modul</span> ·{' '}
              <span className="font-semibold">{DIFFICULTY_LABEL[teacher.difficulty]}</span> ·{' '}
              <span className="font-semibold">{teacher.questionCount > 0 ? `${teacher.questionCount} ta savol` : 'cheksiz'}</span>
              {teacher.customRange && (
                <span className="font-semibold"> · diapazon {teacher.customRange[0]}–{teacher.customRange[1]}</span>
              )}
            </p>
            <Link to="/train/random" className="gradient-btn">
              <Play className="h-4 w-4" /> Mashqqa o‘tish
            </Link>
          </div>
        </motion.div>
      )}

      {/* Control panel */}
      <Card className="p-5">
        <div className="mb-4 flex items-center gap-2">
          <GraduationCap className="h-5 w-5 text-indigo-500" />
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">Mashq sozlamalari</h2>
        </div>

        {/* Language · Voice · Speed — configured BEFORE starting a session */}
        <div className="mb-6 space-y-4 rounded-2xl border border-slate-200 p-4 dark:border-slate-700">
          <div className="grid gap-4 md:grid-cols-3">
            <div>
              <div className="mb-2 text-sm font-semibold text-slate-700 dark:text-slate-200">Til</div>
              <div className="flex gap-2">
                {(['ru', 'en'] as const).map((id) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => switchLang(id)}
                    className={`flex flex-1 items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-sm font-semibold transition ${
                      lang === id
                        ? 'border-indigo-500 bg-indigo-500 text-white'
                        : 'border-slate-300 text-slate-600 hover:border-indigo-400 dark:border-slate-700 dark:text-slate-300'
                    }`}
                  >
                    <span>{CONTENT[id].flag}</span> {CONTENT[id].shortLabel}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="mb-2 text-sm font-semibold text-slate-700 dark:text-slate-200">Ovoz</div>
              <div className="flex flex-wrap gap-2">
                {content.voices.map((v) => {
                  const currentVoice = content.voices.some((opt) => opt.id === teacher.voice)
                    ? teacher.voice
                    : content.defaultVoice;
                  return (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => updateTeacher({ voice: v.id })}
                      className={`rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                        currentVoice === v.id
                          ? 'border-indigo-500 bg-indigo-50 text-indigo-700 dark:bg-indigo-500/10 dark:text-indigo-300'
                          : 'border-slate-300 text-slate-600 hover:border-indigo-300 dark:border-slate-700 dark:text-slate-300'
                      }`}
                    >
                      {v.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <div className="mb-2 flex items-center justify-between text-sm font-semibold text-slate-700 dark:text-slate-200">
                <span>Tezlik</span>
                <span className="tabular-nums text-indigo-600 dark:text-indigo-300">{teacher.rate.toFixed(2)}×</span>
              </div>
              <input
                type="range"
                min={0.5}
                max={1.5}
                step={0.05}
                value={teacher.rate}
                onChange={(e) => updateTeacher({ rate: Number(e.target.value) })}
                className="w-full accent-indigo-500"
                aria-label="Ovoz tezligi"
              />
              <div className="mt-0.5 flex justify-between text-[10px] text-slate-400">
                <span>0.5× sekin</span>
                <span>1.5× tez</span>
              </div>
            </div>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Ovozlar oldindan yaratilgan AI (Piper) fayllaridan ijro etiladi; «Tizim ovozi» brauzer sinteziga o‘tadi.
            Tezlik barcha rejimlarda qo‘llanadi.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          <div>
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm font-semibold text-slate-700 dark:text-slate-200">Modullar</span>
              <button
                type="button"
                onClick={() => updateTeacher({ unlockedAll: !teacher.unlockedAll })}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
                  teacher.unlockedAll
                    ? 'border-emerald-500 bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300'
                    : 'border-slate-300 text-slate-600 hover:border-indigo-400 dark:border-slate-700 dark:text-slate-300'
                }`}
              >
                {teacher.unlockedAll ? <Unlock className="h-3.5 w-3.5" /> : <Lock className="h-3.5 w-3.5" />}
                {teacher.unlockedAll ? 'Barcha modullar ochiq' : 'Barcha modullarni ochish'}
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {MODULES.map((m) => {
                const unlocked = isUnlocked(m.id);
                const sel = teacher.modules.includes(m.id) && unlocked;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => toggleModule(m.id)}
                    disabled={!unlocked}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-medium transition ${
                      sel ? 'border-indigo-500 bg-indigo-500 text-white' : 'border-slate-300 text-slate-600 dark:border-slate-700 dark:text-slate-300'
                    } ${!unlocked ? 'cursor-not-allowed opacity-50' : 'hover:border-indigo-400'}`}
                  >
                    {!unlocked && <Lock className="h-3.5 w-3.5" />}
                    {m.title}
                    {sel && unlocked && <Check className="h-3.5 w-3.5" />}
                  </button>
                );
              })}
            </div>

            <div className="mt-4 flex items-center gap-2">
              <input
                type="checkbox"
                id="customRange"
                checked={customOn}
                onChange={(e) => {
                  setCustomOn(e.target.checked);
                  if (!e.target.checked) updateTeacher({ customRange: null });
                }}
                className="h-4 w-4 accent-indigo-500"
              />
              <label htmlFor="customRange" className="text-sm font-medium text-slate-700 dark:text-slate-200">
                Maxsus son diapazonini belgilash
              </label>
            </div>
            {customOn && (
              <div className="mt-2 space-y-2">
                <div className="flex flex-wrap items-center gap-2 text-sm">
                  <input
                    type="number"
                    value={customMin}
                    min={0}
                    max={1000000}
                    onChange={(e) => setCustomMin(Number(e.target.value))}
                    className="input w-28 py-2"
                    aria-label="Minimal son"
                  />
                  <span className="text-slate-400">dan</span>
                  <input
                    type="number"
                    value={customMax}
                    min={0}
                    max={1000000}
                    onChange={(e) => setCustomMax(Number(e.target.value))}
                    className="input w-28 py-2"
                    aria-label="Maksimal son"
                  />
                  <span className="text-slate-400">gacha</span>
                  <button type="button" onClick={applyCustomRange} className="ghost-btn px-3 py-2 text-sm">
                    Qo‘llash
                  </button>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  0–1 000 000 oralig‘i. Savollar shu diapazon ichidan TANLANADI: {customMin}–{customMax} dan
                  chiqmaydi.
                </p>
                {rangeError && (
                  <p className="text-xs font-medium text-rose-600 dark:text-rose-400">{rangeError}</p>
                )}
                {teacher.customRange && (
                  <p className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
                    Faol diapazon: {teacher.customRange[0]} – {teacher.customRange[1]} (barcha rejimlarda qat’iy
                    cheklov)
                  </p>
                )}
              </div>
            )}
          </div>

          <div className="space-y-4">
            <div>
              <div className="mb-2 text-sm font-semibold text-slate-700 dark:text-slate-200">Qiyinlik darajasi</div>
              <div className="grid grid-cols-3 gap-2">
                {DIFFICULTIES.map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => updateTeacher({ difficulty: d.id })}
                    className={`rounded-xl border px-3 py-2 text-sm font-semibold transition ${
                      teacher.difficulty === d.id ? 'border-indigo-500 bg-indigo-500 text-white' : 'border-slate-300 text-slate-600 dark:border-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {d.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="mb-2 text-sm font-semibold text-slate-700 dark:text-slate-200">Savollar soni</div>
              <div className="flex flex-wrap gap-2">
                {COUNTS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => updateTeacher({ questionCount: c })}
                    className={`rounded-xl border px-4 py-2 text-sm font-semibold transition ${
                      teacher.questionCount === c ? 'border-indigo-500 bg-indigo-500 text-white' : 'border-slate-300 text-slate-600 dark:border-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {c === 0 ? 'Cheksiz' : `${c} ta`}
                  </button>
                ))}
              </div>
            </div>

            <Link to="/train/random" className="gradient-btn w-full">
              <Play className="h-4 w-4" /> Tanlangan sozlamalar bilan boshlash
            </Link>
          </div>
        </div>
      </Card>

      {/* Monitoring */}
      <div>
        <h2 className="mb-3 font-display text-lg font-bold text-slate-900 dark:text-white">O‘quvchi natijalari</h2>
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <StatCard label="Jami savollar" value={progress.totalAnswered} icon={<Target className="h-6 w-6" />} />
          <StatCard label="To‘g‘ri" value={progress.correctCount} icon={<CheckCircle2 className="h-6 w-6" />} accent="from-emerald-500 to-teal-500" />
          <StatCard label="Xato" value={incorrect} icon={<XCircle className="h-6 w-6" />} accent="from-rose-500 to-pink-500" />
          <StatCard label="Aniqlik" value={`${accuracyPct}%`} icon={<Percent className="h-6 w-6" />} accent="from-violet-500 to-fuchsia-500" />
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Module mastery */}
        <Card className="p-5">
          <h3 className="mb-3 font-semibold text-slate-800 dark:text-slate-100">Modullar bo‘yicha o‘zlashtirish</h3>
          <div className="space-y-3">
            {MODULES.map((m) => {
              const mastery = masteryOf(m.id);
              return (
                <div key={m.id}>
                  <div className="mb-1 flex items-center justify-between text-sm">
                    <span className="font-medium text-slate-700 dark:text-slate-200">{m.title}</span>
                    <span className="text-slate-500 dark:text-slate-400">
                      {mastery.attempts} ta · {Math.round(mastery.accuracy * 100)}%
                      {mastery.mastered && <Badge tone="emerald" className="ml-2">O‘zlashtirildi</Badge>}
                    </span>
                  </div>
                  <ProgressBar value={mastery.accuracy} />
                </div>
              );
            })}
          </div>
        </Card>

        {/* Weakest + streak */}
        <Card className="p-5">
          <h3 className="mb-3 font-semibold text-slate-800 dark:text-slate-100">Kuzatuv</h3>
          <div className="mb-4 flex items-center gap-3 rounded-xl bg-amber-50 px-4 py-3 dark:bg-amber-500/10">
            <Flame className="h-6 w-6 text-amber-500" />
            <div>
              <div className="text-xl font-bold text-slate-900 dark:text-white">{progress.streak} kun</div>
              <div className="text-xs text-slate-500 dark:text-slate-400">Davomiy mashq · eng yaxshi: {progress.bestStreak}</div>
            </div>
          </div>
          <div className="text-sm font-medium text-slate-600 dark:text-slate-300">Eng zaif guruhlar</div>
          {weakestGroups.length === 0 ? (
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Hali yetarli ma’lumot yo‘q.</p>
          ) : (
            <div className="mt-2 space-y-2">
              {weakestGroups.map((g) => (
                <div key={g.label}>
                  <div className="mb-1 flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-600 dark:text-slate-300">{g.label}</span>
                    <span className="font-semibold text-rose-500">{Math.round(g.accuracy * 100)}%</span>
                  </div>
                  <ProgressBar value={g.accuracy} className="h-2" />
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* Recent answers */}
      <Card className="p-5">
        <div className="mb-3 flex items-center gap-2">
          <ListChecks className="h-5 w-5 text-indigo-500" />
          <h3 className="font-semibold text-slate-800 dark:text-slate-100">So‘nggi javoblar</h3>
        </div>
        {progress.recent.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400">Hali javoblar yo‘q.</p>
        ) : (
          <div className="space-y-2">
            {progress.recent.slice(0, 12).map((r, i) => (
              <div key={i} className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 dark:bg-slate-800/60">
                <div className="flex items-center gap-2">
                  {r.correct ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                  ) : (
                    <XCircle className="h-4 w-4 text-rose-500" />
                  )}
                  <span className="font-cyrillic text-sm font-bold text-slate-800 dark:text-slate-100">{r.value}</span>
                  <Badge tone="slate">{MODE_LABEL[r.mode]}</Badge>
                </div>
                <span className="text-xs text-slate-400">{timeAgo(r.ts)}</span>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Danger zone */}
      <Card className="border-rose-200 p-5 dark:border-rose-900/40">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="flex items-center gap-2 font-semibold text-rose-600 dark:text-rose-400">
              <AlertTriangle className="h-5 w-5" /> O‘quvchi progressini tozalash
            </h3>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Barcha statistika, davomiy kunlar va ochilgan modullar o‘chiriladi. Bu amalni ortga qaytarib bo‘lmaydi.
            </p>
          </div>
          {!confirmReset ? (
            <button type="button" onClick={() => setConfirmReset(true)} className="ghost-btn border-rose-300 text-rose-600 hover:bg-rose-50 dark:border-rose-800 dark:text-rose-400">
              <RotateCcw className="h-4 w-4" /> Tozalash
            </button>
          ) : (
            <div className="flex gap-2">
              <button type="button" onClick={() => setConfirmReset(false)} className="ghost-btn">
                Bekor qilish
              </button>
              <button
                type="button"
                onClick={() => {
                  resetProgress();
                  setConfirmReset(false);
                }}
                className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-4 py-2 font-semibold text-white transition hover:bg-rose-700"
              >
                <Check className="h-4 w-4" /> Ha, tozalash
              </button>
            </div>
          )}
        </div>
      </Card>
    </div>
  );
}
