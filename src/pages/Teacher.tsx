import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Volume2, Gauge, ListChecks, Ruler, Play, Trash2, Check, Languages, Mic } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { CONTENT, resolveVoice } from '../lib/content';
import { playNumber, stopNumberAudio } from '../lib/audio';
import { PRACTICE_MODE_INFO, questionCountLabel } from '../lib/quiz';
import type { LangId, PracticeMode } from '../types';
import { Card, Badge, PageTitle } from '../components/ui';

const PRESETS: [number, number][] = [
  [0, 10],
  [11, 20],
  [20, 100],
  [100, 200],
  [100, 1000],
  [1000, 2000],
];

const COUNTS = [
  { n: 5, label: '5 ta' },
  { n: 10, label: '10 ta' },
  { n: 20, label: '20 ta' },
  { n: 0, label: 'Cheksiz' },
];

const MODES: PracticeMode[] = ['listen', 'choose', 'mix'];

export function Teacher() {
  const { lang, setLang, progress, updateTeacher, resetProgress } = useApp();
  const navigate = useNavigate();
  const teacher = progress.teacher;
  const content = CONTENT[lang];
  const selectedVoice = resolveVoice(lang, teacher.voice);

  const [minStr, setMinStr] = useState(teacher.customRange ? String(teacher.customRange[0]) : '');
  const [maxStr, setMaxStr] = useState(teacher.customRange ? String(teacher.customRange[1]) : '');
  const [rangeError, setRangeError] = useState('');

  useEffect(() => {
    return () => {
      stopNumberAudio();
    };
  }, []);

  const applyRange = () => {
    if (minStr.trim() === '' && maxStr.trim() === '') {
      updateTeacher({ customRange: null });
      setRangeError('');
      return;
    }
    const lo = Number(minStr);
    const hi = Number(maxStr);
    if (
      minStr.trim() === '' ||
      maxStr.trim() === '' ||
      !Number.isInteger(lo) ||
      !Number.isInteger(hi) ||
      lo < 0 ||
      hi > 1_000_000 ||
      lo > hi
    ) {
      setRangeError('0 dan 1 000 000 gacha son kiriting. Kichik son katta sondan oshmasin.');
      return;
    }
    updateTeacher({ customRange: [lo, hi] });
    setRangeError('');
  };

  const clearRange = () => {
    setMinStr('');
    setMaxStr('');
    setRangeError('');
    updateTeacher({ customRange: null });
  };

  const pickPreset = (lo: number, hi: number) => {
    setMinStr(String(lo));
    setMaxStr(String(hi));
    setRangeError('');
    updateTeacher({ customRange: [lo, hi] });
  };

  const previewVoice = (id: string) => {
    updateTeacher({ voice: id });
    playNumber(lang, 7, { voice: id, rate: teacher.rate });
  };

  const startPractice = () => {
    stopNumberAudio();
    if (teacher.customRange) navigate('/practice?auto=1&range=1');
    else navigate('/practice?auto=1&m=m1');
  };

  const onReset = () => {
    if (window.confirm("Bu tildagi barcha statistika va sozlamalar o'chiriladi. Davom etamizmi?")) {
      resetProgress();
      setMinStr('');
      setMaxStr('');
      setRangeError('');
    }
  };

  return (
    <div className="space-y-5">
      <PageTitle title="O‘qituvchi paneli" subtitle="Mashq shartlarini o‘zingiz uchun belgilang." />

      {/* Language */}
      <Card className="p-5">
        <div className="mb-3 flex items-center gap-2">
          <Languages className="h-5 w-5 text-indigo-500" />
          <h2 className="text-base font-extrabold text-slate-900 dark:text-white">Til</h2>
        </div>
        <div className="grid grid-cols-2 gap-3">
          {(['ru', 'en'] as LangId[]).map((id) => {
            const active = lang === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setLang(id)}
                aria-pressed={active}
                className={`flex items-center gap-3 rounded-2xl border px-4 py-3 text-left transition active:scale-[0.99] ${
                  active
                    ? 'border-indigo-500 bg-indigo-500/10'
                    : 'border-slate-200 hover:border-indigo-300 dark:border-slate-700'
                }`}
              >
                <span className="text-2xl leading-none">{CONTENT[id].flag}</span>
                <div>
                  <div className="font-extrabold text-slate-900 dark:text-white">{CONTENT[id].label}</div>
                  <div className="text-xs muted">{CONTENT[id].shortLabel}</div>
                </div>
                {active && <Check className="ml-auto h-5 w-5 text-indigo-500" />}
              </button>
            );
          })}
        </div>
        <p className="mt-2 text-xs muted">Har bir tilning o‘z progressi, ovozi va sozlamalari bor.</p>
      </Card>

      {/* Range */}
      <Card className="p-5">
        <div className="mb-3 flex items-center gap-2">
          <Ruler className="h-5 w-5 text-indigo-500" />
          <h2 className="text-base font-extrabold text-slate-900 dark:text-white">Diapazon</h2>
          {teacher.customRange && (
            <Badge tone="amber">
              Faol: {teacher.customRange[0]}–{teacher.customRange[1]}
            </Badge>
          )}
        </div>
        <p className="mb-3 text-xs muted">
          Diapazon belgilanmasa, mashq tanlangan mavzu (0–10, 20–100, 100–1000 …) sonlari ichidan aralash tartibda boradi.
          Diapazon belgilansa, savollar faqat shu oraliqdagi sonlardan aralash tartibda keladi.
        </p>
        <div className="grid grid-cols-2 gap-3">
          <label className="block">
            <span className="mb-1 block text-xs font-semibold muted">Kichik son (min)</span>
            <input
              className="input"
              inputMode="numeric"
              placeholder="masalan 100"
              value={minStr}
              onChange={(e) => setMinStr(e.target.value.replace(/[^0-9]/g, ''))}
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-xs font-semibold muted">Katta son (max)</span>
            <input
              className="input"
              inputMode="numeric"
              placeholder="masalan 200"
              value={maxStr}
              onChange={(e) => setMaxStr(e.target.value.replace(/[^0-9]/g, ''))}
            />
          </label>
        </div>
        {rangeError && <div className="mt-2 text-xs font-semibold text-rose-500">{rangeError}</div>}
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" onClick={applyRange} className="btn-primary py-2.5 text-xs">
            Qo‘llash
          </button>
          {teacher.customRange && (
            <button type="button" onClick={clearRange} className="btn-ghost py-2.5 text-xs">
              Diapazonni olib tashlash
            </button>
          )}
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          {PRESETS.map(([lo, hi]) => (
            <button
              key={`${lo}-${hi}`}
              type="button"
              onClick={() => pickPreset(lo, hi)}
              className="rounded-full border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-600 transition hover:border-indigo-400 dark:border-slate-700 dark:text-slate-300"
            >
              {lo}–{hi}
            </button>
          ))}
        </div>
      </Card>

      {/* Voice */}
      <Card className="p-5">
        <div className="mb-3 flex items-center gap-2">
          <Mic className="h-5 w-5 text-indigo-500" />
          <h2 className="text-base font-extrabold text-slate-900 dark:text-white">Ovoz</h2>
        </div>
        <div className="space-y-2">
          {content.voices.map((v) => {
            const active = selectedVoice === v.id;
            return (
              <button
                key={v.id}
                type="button"
                onClick={() => previewVoice(v.id)}
                aria-pressed={active}
                className={`flex w-full items-center justify-between gap-2 rounded-2xl border px-4 py-3 text-left transition active:scale-[0.99] ${
                  active
                    ? 'border-indigo-500 bg-indigo-500/10'
                    : 'border-slate-200 hover:border-indigo-300 dark:border-slate-700'
                }`}
              >
                <span className="flex items-center gap-2 text-sm font-bold text-slate-800 dark:text-slate-100">
                  {active ? <Check className="h-4 w-4 text-indigo-500" /> : <Volume2 className="h-4 w-4 text-slate-400" />}
                  {v.label}
                </span>
                <span className="text-[11px] font-semibold muted">Tinglash</span>
              </button>
            );
          })}
        </div>
        <p className="mt-2 text-xs muted">
          AI ovozlar sayt ichida tayyorlangan MP3 fayllardan ijro etiladi. Fayl bo‘lmasa, telefon ovozi zaxira
          sifatida ishlaydi.
        </p>
      </Card>

      {/* Speed */}
      <Card className="p-5">
        <div className="mb-3 flex items-center gap-2">
          <Gauge className="h-5 w-5 text-indigo-500" />
          <h2 className="text-base font-extrabold text-slate-900 dark:text-white">Tezlik</h2>
          <Badge tone="indigo">{teacher.rate.toFixed(2)}×</Badge>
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
        <div className="mt-1 flex justify-between text-[11px] muted">
          <span>0.5× sekin</span>
          <span>1× oddiy</span>
          <span>1.5× tez</span>
        </div>
      </Card>

      {/* Question count + mode */}
      <Card className="p-5">
        <div className="mb-3 flex items-center gap-2">
          <ListChecks className="h-5 w-5 text-indigo-500" />
          <h2 className="text-base font-extrabold text-slate-900 dark:text-white">Savollar soni va turi</h2>
        </div>
        <div className="flex flex-wrap gap-2">
          {COUNTS.map((c) => (
            <button
              key={c.n}
              type="button"
              onClick={() => updateTeacher({ questionCount: c.n })}
              className={`rounded-2xl border px-4 py-2.5 text-sm font-bold transition ${
                teacher.questionCount === c.n
                  ? 'border-indigo-500 bg-indigo-500 text-white'
                  : 'border-slate-300 text-slate-600 dark:border-slate-700 dark:text-slate-300'
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>
        <div className="mt-4 grid gap-2 sm:grid-cols-3">
          {MODES.map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => updateTeacher({ mode: m })}
              className={`rounded-2xl border px-3 py-2.5 text-left transition ${
                teacher.mode === m
                  ? 'border-indigo-500 bg-indigo-500/10'
                  : 'border-slate-200 hover:border-indigo-300 dark:border-slate-700'
              }`}
            >
              <div className="text-sm font-bold text-slate-800 dark:text-slate-100">
                {PRACTICE_MODE_INFO[m].title}
              </div>
              <div className="text-[11px] muted">{PRACTICE_MODE_INFO[m].desc}</div>
            </button>
          ))}
        </div>
      </Card>

      {/* Actions */}
      <Card className="p-5">
        <div className="mb-3 flex flex-wrap gap-2">
          <Badge tone="indigo">
            {content.flag} {content.shortLabel}
          </Badge>
          <Badge tone="slate">{questionCountLabel(teacher.questionCount)}</Badge>
          <Badge tone="slate">Tezlik {teacher.rate.toFixed(2)}×</Badge>
          {teacher.customRange && (
            <Badge tone="amber">
              Diapazon {teacher.customRange[0]}–{teacher.customRange[1]}
            </Badge>
          )}
        </div>
        <button type="button" onClick={startPractice} className="btn-primary w-full py-3.5 text-base">
          <Play className="h-5 w-5" /> Mashqni boshlash
        </button>
        <button
          type="button"
          onClick={onReset}
          className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-rose-500 hover:underline"
        >
          <Trash2 className="h-4 w-4" /> {content.shortLabel} progressini tozalash
        </button>
      </Card>
    </div>
  );
}
