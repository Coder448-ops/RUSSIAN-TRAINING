import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Headphones,
  MessageSquare,
  Shuffle,
  X,
  Check,
  ArrowRight,
  Settings2,
  RotateCcw,
  Trophy,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { CONTENT, MODULE_IDS, resolveVoice } from '../lib/content';
import { playNumber, stopNumberAudio } from '../lib/audio';
import {
  PRACTICE_MODE_INFO,
  buildDeck,
  makeQuestion,
  modulePool,
  questionCountLabel,
  questionModeFor,
  rangePool,
  type Pool,
} from '../lib/quiz';
import type { ModuleId, PracticeMode } from '../types';
import { Card, Badge, ProgressBar, PageTitle } from '../components/ui';
import { SpeakButton } from '../components/SpeakButton';

type Scope = 'teacher' | ModuleId;
type Phase = 'setup' | 'play' | 'done';

const MODE_ICON: Record<PracticeMode, typeof Headphones> = {
  listen: Headphones,
  choose: MessageSquare,
  mix: Shuffle,
};

const MODE_COLOR: Record<PracticeMode, string> = {
  listen: 'from-indigo-500 to-blue-500',
  choose: 'from-violet-500 to-fuchsia-500',
  mix: 'from-amber-500 to-orange-500',
};

const MODES: PracticeMode[] = ['listen', 'choose', 'mix'];

function isModuleId(v: string | null): v is ModuleId {
  return !!v && (MODULE_IDS as string[]).includes(v);
}

function isPracticeMode(v: string | null): v is PracticeMode {
  return !!v && (MODES as string[]).includes(v);
}

export function Practice() {
  const { lang, progress, recordAnswer } = useApp();
  const [params, setParams] = useSearchParams();
  const content = CONTENT[lang];
  const teacher = progress.teacher;

  const mParam = params.get('m');
  const rangeParam = params.get('range') === '1';
  const modeParam = params.get('mode');
  const autoParam = params.get('auto') === '1';

  const initialScope: Scope = isModuleId(mParam)
    ? mParam
    : rangeParam || teacher.customRange
      ? 'teacher'
      : 'm1';

  const [phase, setPhase] = useState<Phase>('setup');
  const [scope, setScope] = useState<Scope>(initialScope);
  const [mode, setMode] = useState<PracticeMode>(isPracticeMode(modeParam) ? modeParam : teacher.mode);
  const [pool, setPool] = useState<Pool | null>(null);
  const [deck, setDeck] = useState<number[]>([]);
  const [deckPos, setDeckPos] = useState(0);
  const [index, setIndex] = useState(0);
  const [answered, setAnswered] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [result, setResult] = useState<'correct' | 'wrong' | null>(null);
  const answeredRef = useRef(0);
  const timerRef = useRef<number | null>(null);
  const autoStarted = useRef(false);

  const count = teacher.questionCount;

  const buildPool = useCallback(
    (sc: Scope): Pool => {
      if (sc === 'teacher' && teacher.customRange) {
        return rangePool(teacher.customRange[0], teacher.customRange[1]);
      }
      return modulePool(lang, sc === 'teacher' ? 'm1' : sc);
    },
    [lang, teacher.customRange],
  );

  const clearTimer = () => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  const begin = useCallback(
    (sc: Scope, md: PracticeMode) => {
      clearTimer();
      stopNumberAudio();
      const p = buildPool(sc);
      answeredRef.current = 0;
      setPool(p);
      // Shuffled deck: questions come in random order, never in sequence.
      setDeck(buildDeck(p));
      setDeckPos(0);
      setScope(sc);
      setMode(md);
      setIndex(0);
      setAnswered(0);
      setCorrect(0);
      setSelected(null);
      setResult(null);
      setPhase('play');
    },
    [buildPool],
  );

  // Auto-start when launched from the teacher panel or the learning page.
  useEffect(() => {
    if (autoStarted.current) return;
    if (autoParam) {
      autoStarted.current = true;
      begin(initialScope, isPracticeMode(modeParam) ? modeParam : teacher.mode);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoParam]);

  useEffect(() => {
    return () => {
      clearTimer();
      stopNumberAudio();
    };
  }, []);

  const qMode = questionModeFor(mode, index);
  const value = pool && deck.length > 0 ? deck[deckPos % deck.length] : 0;
  const question = useMemo(
    () => (pool ? makeQuestion(lang, qMode, value, pool) : null),
    [lang, qMode, value, pool],
  );

  const finish = () => {
    clearTimer();
    stopNumberAudio();
    setPhase('done');
  };

  const goNext = () => {
    if (count > 0 && answeredRef.current >= count) {
      finish();
      return;
    }
    // Move through the shuffled deck. When it is used up, shuffle again and
    // make sure the new deck does not continue with the number just shown.
    if (pool && deckPos + 1 >= deck.length) {
      setDeck(buildDeck(pool, Math.random, value));
      setDeckPos(0);
    } else {
      setDeckPos((p) => p + 1);
    }
    setIndex((i) => i + 1);
    setSelected(null);
    setResult(null);
  };

  const answer = (choiceIdx: number) => {
    if (!pool || !question || result !== null) return;
    const ok = choiceIdx === question.correctIndex;
    const n = answeredRef.current + 1;
    answeredRef.current = n;
    setSelected(choiceIdx);
    setResult(ok ? 'correct' : 'wrong');
    setAnswered(n);
    if (ok) setCorrect((c) => c + 1);
    recordAnswer(value, question.mode, ok);
    // The learner moves on with the "Keyingi savol" button, so the next
    // number never plays before they are ready to hear it.
    if (!ok || question.mode === 'choose') {
      playNumber(lang, value, { voice: teacher.voice, rate: teacher.rate });
    }
  };

  const restart = () => {
    if (!pool) return;
    begin(scope, mode);
  };

  const backToSetup = () => {
    clearTimer();
    stopNumberAudio();
    setPhase('setup');
    setParams({}, { replace: true });
  };

  const setupPool = buildPool(scope);
  const langWord = lang === 'ru' ? 'ruscha' : 'inglizcha';

  /* ------------------------------- Setup ------------------------------- */
  if (phase === 'setup') {
    return (
      <div className="space-y-5">
        <PageTitle title="Mashq" subtitle="Savollar aralash tartibda keladi — tartibdan javobni topib bo‘lmaydi." />

        <div className="grid gap-3 sm:grid-cols-3">
          {MODES.map((m) => {
            const info = PRACTICE_MODE_INFO[m];
            const Icon = MODE_ICON[m];
            const active = mode === m;
            return (
              <button
                key={m}
                type="button"
                onClick={() => setMode(m)}
                aria-pressed={active}
                className={`card flex items-start gap-3 p-4 text-left transition active:scale-[0.99] ${
                  active ? 'ring-2 ring-indigo-500' : 'hover:border-indigo-300'
                }`}
              >
                <div className={`grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-gradient-to-br ${MODE_COLOR[m]} text-white shadow-lg`}>
                  <Icon className="h-5 w-5" />
                </div>
                <div>
                  <div className="font-extrabold text-slate-900 dark:text-white">{info.title}</div>
                  <div className="text-xs muted">{info.desc}</div>
                </div>
              </button>
            );
          })}
        </div>

        <Card className="p-5">
          <h2 className="mb-3 text-sm font-bold uppercase tracking-wide muted">Qaysi sonlardan mashq qilamiz?</h2>
          <div className="flex flex-wrap gap-2">
            {teacher.customRange && (
              <button
                type="button"
                onClick={() => setScope('teacher')}
                className={`rounded-full border px-3.5 py-2 text-sm font-semibold transition ${
                  scope === 'teacher'
                    ? 'border-indigo-500 bg-indigo-500 text-white'
                    : 'border-slate-300 text-slate-600 dark:border-slate-700 dark:text-slate-300'
                }`}
              >
                O‘qituvchi diapazoni: {teacher.customRange[0]}–{teacher.customRange[1]}
              </button>
            )}
            {content.modules.map((m) => {
              const active = scope === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setScope(m.id)}
                  className={`rounded-full border px-3.5 py-2 text-sm font-semibold transition ${
                    active
                      ? 'border-indigo-500 bg-indigo-500 text-white'
                      : 'border-slate-300 text-slate-600 dark:border-slate-700 dark:text-slate-300'
                  }`}
                >
                  {m.title}
                </button>
              );
            })}
          </div>

          <div className="mt-4 rounded-2xl bg-slate-100/80 px-4 py-3 text-sm dark:bg-slate-800/70">
            <div className="font-semibold text-slate-800 dark:text-slate-100">{setupPool.label}</div>
            <div className="mt-0.5 text-xs muted">
              Aralash tartibda: {setupPool.values.length} ta son ichidan tasodifiy savollar
              {setupPool.values.length > 1 ? ' (masalan, ketma-ket emas)' : ''}
            </div>
            <div className="mt-1 text-xs muted">
              {questionCountLabel(count)} · {content.flag} {content.shortLabel}
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => begin(scope, mode)}
              className="btn-primary flex-1 py-3.5 text-base sm:flex-none"
            >
              Boshlash <ArrowRight className="h-5 w-5" />
            </button>
            <Link to="/teacher" className="btn-ghost py-3">
              <Settings2 className="h-4 w-4" /> O‘qituvchi sozlamalari
            </Link>
          </div>
        </Card>
      </div>
    );
  }

  /* -------------------------------- Done ------------------------------- */
  if (phase === 'done') {
    const acc = answered > 0 ? Math.round((correct / answered) * 100) : 0;
    return (
      <div className="mx-auto max-w-lg space-y-5">
        <Card className="p-6 text-center">
          <div className="mx-auto mb-3 grid h-16 w-16 place-items-center rounded-3xl bg-gradient-to-br from-indigo-500 to-violet-500 text-white shadow-lg shadow-indigo-500/30">
            <Trophy className="h-8 w-8" />
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">Mashq tugadi!</h1>
          <p className="mt-1 text-sm muted">
            {content.flag} {content.shortLabel} · {PRACTICE_MODE_INFO[mode].title}
          </p>
          <div className="mt-5 grid grid-cols-3 gap-2">
            <div className="rounded-2xl bg-emerald-500/10 px-2 py-3">
              <div className="text-2xl font-extrabold text-emerald-600 dark:text-emerald-300">{correct}</div>
              <div className="text-[11px] muted">To‘g‘ri</div>
            </div>
            <div className="rounded-2xl bg-rose-500/10 px-2 py-3">
              <div className="text-2xl font-extrabold text-rose-500">{answered - correct}</div>
              <div className="text-[11px] muted">Xato</div>
            </div>
            <div className="rounded-2xl bg-indigo-500/10 px-2 py-3">
              <div className="text-2xl font-extrabold text-indigo-600 dark:text-indigo-300">{acc}%</div>
              <div className="text-[11px] muted">Aniqlik</div>
            </div>
          </div>
          <div className="mt-6 flex flex-col gap-2">
            <button type="button" onClick={restart} className="btn-primary py-3.5">
              <RotateCcw className="h-5 w-5" /> Yana mashq qilish
            </button>
            <button type="button" onClick={backToSetup} className="btn-ghost py-3">
              Sozlamalarga qaytish
            </button>
          </div>
        </Card>
      </div>
    );
  }

  /* -------------------------------- Play ------------------------------- */
  if (!question || !pool) return null;
  const progressValue = count > 0 ? Math.min(1, index / count) : 0;
  const correctLabel = question.words;
  const correctUzbek = content.entry(value).uzbek;
  const voiceName = resolveVoice(lang, teacher.voice);

  return (
    <div className="mx-auto max-w-2xl space-y-4" key={`${lang}-${pool.key}-${mode}`}>
      {/* Session header */}
      <div className="flex items-center gap-3">
        <button type="button" onClick={finish} className="btn-ghost px-3 py-2" aria-label="Mashqni to‘xtatish">
          <X className="h-5 w-5" />
        </button>
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between text-xs font-semibold">
            <span className="truncate text-slate-700 dark:text-slate-200">
              {content.flag} {PRACTICE_MODE_INFO[mode].title} · {pool.label}
            </span>
            <span className="ml-2 shrink-0 muted">
              {count > 0 ? `${Math.min(index + 1, count)} / ${count}` : `${index + 1}`}
            </span>
          </div>
          <ProgressBar value={progressValue} className="mt-1.5 h-1.5" />
        </div>
        <Badge tone="emerald">✓ {correct}</Badge>
      </div>

      {/* Question card */}
      <Card className="p-5 sm:p-7">
        {question.mode === 'listen' ? (
          <>
            <div className="text-center text-base font-extrabold text-slate-900 dark:text-white">
              Bu necha?
            </div>
            <div className="mt-0.5 text-center text-sm font-semibold muted">
              Sonni eshiting va to‘g‘ri raqamni tanlang
            </div>
            <div className="my-6 flex flex-col items-center gap-3">
              <SpeakButton key={`listen-${index}-${pool.key}`} value={value} size="lg" autoPlay />
              <span className="text-xs muted">
                Ovoz: {voiceName === 'system' ? 'telefon ovozi' : voiceName} · {teacher.rate}× · qayta eshitish uchun tugmani bosing
              </span>
            </div>
          </>
        ) : (
          <>
            <div className="text-center text-sm font-semibold muted">
              Bu son {langWord} qanday yoziladi?
            </div>
            <div className="my-5 flex flex-col items-center gap-2">
              <div className="big-number text-5xl font-extrabold text-slate-900 dark:text-white sm:text-6xl">
                {value}
              </div>
              <SpeakButton key={`choose-${index}-${pool.key}`} value={value} size="md" />
            </div>
          </>
        )}

        {/* Choices */}
        <div className={question.mode === 'listen' ? 'grid grid-cols-2 gap-3' : 'flex flex-col gap-2.5'}>
          {question.choices.map((choice, i) => {
            const isCorrect = i === question.correctIndex;
            const isPicked = i === selected;
            let cls =
              'border-slate-200 bg-white text-slate-800 hover:border-indigo-400 active:scale-[0.98] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100';
            if (result !== null) {
              if (isCorrect) cls = 'border-emerald-500 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300';
              else if (isPicked) cls = 'border-rose-500 bg-rose-500/10 text-rose-600 dark:text-rose-300';
              else cls = 'border-slate-200 opacity-50 dark:border-slate-700';
            }
            return (
              <button
                key={`${choice.value}-${i}`}
                type="button"
                disabled={result !== null}
                onClick={() => answer(i)}
                className={`flex items-center justify-between gap-2 rounded-2xl border px-4 font-bold transition ${cls} ${
                  question.mode === 'listen' ? 'py-5 text-center text-2xl' : 'py-3.5 text-left text-base'
                }`}
              >
                <span className={question.mode === 'listen' ? 'w-full big-number' : 'flex-1'}>
                  {choice.label}
                </span>
                {result !== null && isCorrect && <Check className="h-5 w-5 shrink-0" />}
              </button>
            );
          })}
        </div>

        {/* Feedback */}
        {result === 'wrong' && (
          <div className="mt-5 rounded-2xl bg-rose-500/10 p-4">
            <div className="text-sm font-bold text-rose-600 dark:text-rose-300">
              Xato. To‘g‘ri javob: {value} — «{correctLabel}»
            </div>
            <div className="mt-1 text-xs muted">
              O‘zbekcha: «{correctUzbek}». Son yana eshitildi — takrorlang va davom eting.
            </div>
            <button
              type="button"
              onClick={() => {
                clearTimer();
                goNext();
              }}
              className="btn-primary mt-3 w-full py-3"
            >
              Keyingi savol <ArrowRight className="h-5 w-5" />
            </button>
          </div>
        )}
        {result === 'correct' && (
          <div className="mt-5 rounded-2xl bg-emerald-500/10 p-4">
            <div className="flex items-center justify-center gap-2 text-sm font-bold text-emerald-600 dark:text-emerald-300">
              <Check className="h-5 w-5" /> To‘g‘ri! {value} — «{correctLabel}»
            </div>
            <div className="mt-1 text-center text-xs muted">O‘zbekcha: «{correctUzbek}»</div>
            <button
              type="button"
              onClick={() => {
                clearTimer();
                goNext();
              }}
              className="btn-primary mt-3 w-full py-3"
            >
              Keyingi savol <ArrowRight className="h-5 w-5" />
            </button>
          </div>
        )}
      </Card>
    </div>
  );
}
