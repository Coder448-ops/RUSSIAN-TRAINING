import { useCallback, useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Mic,
  MicOff,
  CheckCircle2,
  XCircle,
  ArrowRight,
  RotateCcw,
  Headphones,
  Type as TypeIcon,
  MessageSquare,
} from 'lucide-react';
import type { Difficulty, GameMode, ModuleId } from '../types';
import { useApp } from '../context/AppContext';
import { getEntry } from '../lib/numbers';
import { makeQuestion, normalize, type QuizQuestion } from '../lib/quiz';
import {
  getSpeechRecognitionCtor,
  isCloseMatch,
  speakRussian,
  speechRecognitionSupported,
} from '../lib/speech';
import { GameFrame, ResultSummary, type MistakeItem } from './GameFrame';
import { OptionButton, SpeakerButton, FeedbackBanner, Badge } from './ui';

const MODE_LABELS: Record<GameMode, string> = {
  listen: "Eshitib tanlang",
  recognize: "Sonni tanib oling",
  speak: "Talaffuz qiling",
  type: "Yozib ko'ring",
  random: "Aralash savollar",
};

/** User-facing (Uzbek) messages for SpeechRecognition error codes. */
const SR_ERRORS: Record<string, string> = {
  'not-allowed':
    'Mikrofon ruxsati berilmadi. Brauzer manba panelidan (kamera/mikrofon qilgich) mikrofonga ruxsat bering.',
  'service-not-allowed': 'Mikrofon xizmati taqiqlangan. Brauzer sozlamalarini tekshirib, qayta urinib ko‘ring.',
  'audio-capture': 'Mikrofon topilmadi. Qurilmani tekshirib, qayta urinib ko‘ring.',
  network: 'Tarmoq xatosi: ovoz tanib olish xizmatiga ulanib bo‘lmadi. Internetni tekshiring.',
  'no-speech': 'Ovoz eshitilmadi. Yana bir bor aniq va baland gapiring.',
  'language-not-supported': 'Rus tili (ru-RU) ovoz modeli bu brauzerda mavjud emas.',
  aborted: '',
  'start-failed': 'Mikrofonni yoqib bo‘lmadi. Sahifani yangilab, qayta urinib ko‘ring.',
  timeout: 'Juda ko‘p kutildik. Mikrofonni bosib, yana gapiring.',
  unsupported: 'Bu brauzerda ovoz tanib olish mavjud emas.',
  error: 'Xatolik yuz berdi. Qayta urinib ko‘ring.',
};

function useSpeechRecognition() {
  const [supported] = useState(() => speechRecognitionSupported());
  const [listening, setListening] = useState(false);
  const recRef = useRef<any>(null);
  const sessionRef = useRef<{ handled: boolean; timer: number } | null>(null);

  const start = useCallback(
    (onResult: (text: string) => void, onError?: (code: string) => void) => {
      const Ctor = getSpeechRecognitionCtor();
      if (!Ctor) {
        onError?.('unsupported');
        return;
      }
      // Abort any previous session first: a second concurrent start() throws
      // InvalidStateError in Chrome, which used to fail silently.
      try {
        recRef.current?.abort?.();
      } catch {
        /* noop */
      }
      recRef.current = null;

      // Per-session state so a stale session's events can never clobber a new one.
      const s = { handled: false, timer: 0 };
      sessionRef.current = s;
      const isCurrent = () => sessionRef.current === s;

      const settle = (code?: string) => {
        if (s.handled) return;
        s.handled = true;
        if (s.timer) {
          window.clearTimeout(s.timer);
          s.timer = 0;
        }
        if (!isCurrent()) return;
        setListening(false);
        if (code && code !== 'aborted') onError?.(code);
      };

      try {
        const rec = new Ctor();
        rec.lang = 'ru-RU';
        rec.continuous = false;
        rec.interimResults = false;
        rec.maxAlternatives = 1;
        rec.onresult = (e: any) => {
          if (s.handled || !isCurrent()) return;
          const list = e?.results;
          const transcript: string = list?.[list.length - 1]?.[0]?.transcript ?? '';
          const text = transcript.trim();
          if (!text) {
            settle('no-speech');
            return;
          }
          settle();
          onResult(text);
        };
        rec.onerror = (e: any) => settle(typeof e?.error === 'string' ? e.error : 'error');
        rec.onend = () => {
          // Ended without a result and without an error (e.g. pure silence).
          settle('no-speech');
        };
        recRef.current = rec;
        rec.start();
        setListening(true);
        // Safety net: some browsers never fire onerror/onend.
        s.timer = window.setTimeout(() => {
          settle('timeout');
          try {
            rec.abort();
          } catch {
            /* noop */
          }
        }, 20000);
      } catch {
        settle('start-failed');
      }
    },
    [],
  );

  const stop = useCallback(() => {
    const s = sessionRef.current;
    if (s) {
      if (s.timer) window.clearTimeout(s.timer);
      s.handled = true; // deliberate stop — never surface as an error
    }
    try {
      recRef.current?.stop();
    } catch {
      /* noop */
    }
    setListening(false);
  }, []);

  // Release the microphone when the game screen unmounts.
  useEffect(
    () => () => {
      const s = sessionRef.current;
      if (s) {
        if (s.timer) window.clearTimeout(s.timer);
        s.handled = true;
      }
      try {
        recRef.current?.abort?.();
      } catch {
        /* noop */
      }
    },
    [],
  );

  return { supported, listening, start, stop };
}

export interface GameScreenProps {
  mode: GameMode;
  modules?: ModuleId[];
  difficulty?: Difficulty;
  questionCount?: number;
  onExit: () => void;
}

export function GameScreen({ mode, modules, difficulty, questionCount = 0, onExit }: GameScreenProps) {
  const { progress, recordAnswer, activeModules, isUnlocked } = useApp();
  const requested = modules && modules.length ? modules : activeModules;
  // Respect module unlocking unless the teacher has unlocked everything.
  const unlockedOnly = progress.teacher.unlockedAll ? requested : requested.filter((m) => isUnlocked(m));
  const effectiveModules: ModuleId[] = unlockedOnly.length ? unlockedOnly : ['m1'];
  const effectiveDifficulty: Difficulty = difficulty ?? progress.teacher.difficulty;

  const [question, setQuestion] = useState<QuizQuestion | null>(null);
  const [asked, setAsked] = useState(0);
  const [score, setScore] = useState(0);
  const [mistakes, setMistakes] = useState<MistakeItem[]>([]);
  const [locked, setLocked] = useState(false);
  const [selected, setSelected] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<{ correct: boolean; message: string } | null>(null);
  const [finished, setFinished] = useState(false);
  const [typeInput, setTypeInput] = useState('');
  const [selfReport, setSelfReport] = useState(false);
  const [srError, setSrError] = useState<string | null>(null);

  const sr = useSpeechRecognition();

  // Surface microphone errors instead of failing silently; after a persistent
  // failure offer the self-assessment fallback so the mode is never a dead end.
  const handleSrError = useCallback((code: string) => {
    if (code === 'aborted') return;
    setSrError(SR_ERRORS[code] ?? SR_ERRORS.error);
    if (code !== 'no-speech' && code !== 'timeout') setSelfReport(true);
  }, []);

  const newQuestion = useCallback(() => {
    const q = makeQuestion(
      mode,
      progress,
      effectiveModules,
      effectiveDifficulty,
      modules ? null : progress.teacher.customRange,
    );
    setQuestion(q);
    setAsked((a) => a + 1);
    setSelected(null);
    setLocked(false);
    setFeedback(null);
    setTypeInput('');
    setSelfReport(false);
    setSrError(null);
  }, [mode, progress, effectiveModules, effectiveDifficulty]);

  // Generate the first question on mount.
  useEffect(() => {
    newQuestion();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Auto-play audio for listen mode.
  useEffect(() => {
    if (question && question.mode === 'listen') {
      const t = setTimeout(() => speakRussian(question.russian), 350);
      return () => clearTimeout(t);
    }
  }, [question]);

  const finishIfDone = useCallback(() => {
    if (questionCount > 0 && asked >= questionCount) {
      setFinished(true);
      return true;
    }
    return false;
  }, [questionCount, asked]);

  const handleChoice = (i: number) => {
    if (!question || locked) return;
    let correct = false;
    let yourAnswer = '';
    if (question.mode === 'listen') {
      const chosen = question.choiceValues[i];
      correct = chosen === question.value;
      yourAnswer = String(chosen);
    } else {
      const chosen = question.choices[i];
      correct = normalize(chosen) === normalize(question.correctText);
      yourAnswer = chosen;
    }
    recordAnswer(question.value, correct, question.mode);
    setSelected(i);
    setLocked(true);
    setScore((s) => s + (correct ? 1 : 0));
    if (!correct) {
      setMistakes((m) => [...m, { value: question.value, russian: question.russian, yourAnswer }]);
    }
    setFeedback({
      correct,
      message: correct
        ? 'To‘g‘ri! Ajoyib. 👏'
        : question.mode === 'listen'
          ? `To‘g‘ri javob: ${question.value} (${question.russian}).`
          : `To‘g‘ri javob: ${question.correctText}.`,
    });
  };

  const handleType = () => {
    if (!question || locked) return;
    const correct = normalize(typeInput) === normalize(question.correctText);
    recordAnswer(question.value, correct, 'type');
    setLocked(true);
    setScore((s) => s + (correct ? 1 : 0));
    if (!correct) {
      setMistakes((m) => [...m, { value: question.value, russian: question.russian, yourAnswer: typeInput }]);
    }
    setFeedback({
      correct,
      message: correct ? 'To‘g‘ri! Zo‘r yozdingiz. ✍️' : `To‘g‘ri yozilishi: ${question.correctText}.`,
    });
  };

  const handleSpeakResult = (text: string) => {
    if (!question || locked) return;
    const said = (text || '').trim();
    const norm = normalize(said);
    // Accept a transcript that came back as digits ("21") as well as words.
    const correct = /^\d+$/.test(norm)
      ? Number(norm) === question.value
      : isCloseMatch(said, question.correctText, 0.6);
    setSrError(null);
    setSelfReport(false);
    recordAnswer(question.value, correct, 'speak');
    setLocked(true);
    setScore((s) => s + (correct ? 1 : 0));
    if (!correct) {
      setMistakes((m) => [...m, { value: question.value, russian: question.russian, yourAnswer: said || '—' }]);
    }
    setFeedback({
      correct,
      message: correct
        ? 'Aynan to‘g‘ri! Ajoyib talaffuz. 🎙️'
        : `Siz aytdingiz: «${said || '—'}». To‘g‘ri: ${question.correctText}.`,
    });
  };

  const next = () => {
    if (finishIfDone()) return;
    newQuestion();
  };

  if (finished) {
    return (
      <ResultSummary
        correct={score}
        total={asked}
        mistakes={mistakes}
        onReplay={() => {
          setAsked(0);
          setScore(0);
          setMistakes([]);
          setFinished(false);
          newQuestion();
        }}
        onExit={onExit}
        title={questionCount > 0 ? 'Mashq yakunlandi' : 'Natija'}
      />
    );
  }

  if (!question) {
    return (
      <GameFrame title={MODE_LABELS[mode]} onExit={onExit}>
        <div className="py-20 text-center text-slate-400">Yuklanmoqda…</div>
      </GameFrame>
    );
  }

  const progressValue = questionCount > 0 ? asked / questionCount : undefined;
  const progressLabel =
    questionCount > 0 ? `Savol ${asked} / ${questionCount}` : `Savol ${asked} · To'g'ri: ${score}`;

  const correctChoiceIndex =
    question.mode === 'listen'
      ? question.choiceValues.indexOf(question.value)
      : question.choices.findIndex((c) => normalize(c) === normalize(question.correctText));

  const optionState = (i: number): 'idle' | 'correct' | 'wrong' | 'reveal' => {
    if (!locked) return 'idle';
    if (i === selected) return question.mode === 'listen'
      ? question.choiceValues[i] === question.value
        ? 'correct'
        : 'wrong'
      : normalize(question.choices[i]) === normalize(question.correctText)
        ? 'correct'
        : 'wrong';
    if (i === correctChoiceIndex) return 'reveal';
    return 'idle';
  };

  return (
    <GameFrame
      title={MODE_LABELS[mode]}
      subtitle={effectiveModules.map((m) => m.toUpperCase()).join(' · ')}
      onExit={onExit}
      progress={progressValue}
      progressLabel={progressLabel}
      right={
        <Badge tone="indigo">
          {question.mode === 'listen' && <Headphones className="h-3.5 w-3.5" />}
          {question.mode === 'recognize' && <MessageSquare className="h-3.5 w-3.5" />}
          {question.mode === 'speak' && <Mic className="h-3.5 w-3.5" />}
          {question.mode === 'type' && <TypeIcon className="h-3.5 w-3.5" />}
          {MODE_LABELS[question.mode]}
        </Badge>
      }
    >
      <motion.div
        key={asked + question.value}
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="card p-6 sm:p-8"
      >
        {/* PROMPT */}
        <div className="mb-6 text-center">
          {question.mode === 'listen' ? (
            <>
              <p className="mb-3 text-sm text-slate-500 dark:text-slate-400">Eshiting va raqamni tanlang</p>
              <SpeakerButton text={question.russian} size="lg" variant="solid" />
              <button
                type="button"
                onClick={() => speakRussian(question.russian)}
                className="mt-3 block w-full text-sm text-indigo-600 hover:underline dark:text-indigo-300"
              >
                Qayta eshitish
              </button>
            </>
          ) : question.mode === 'recognize' ? (
            <>
              <p className="mb-2 text-sm text-slate-500 dark:text-slate-400">Bu sonning ruscha yozilishini tanlang</p>
              <div className="text-7xl font-extrabold gradient-text">{question.value}</div>
              <div className="mt-3">
                <SpeakerButton text={question.russian} size="sm" label="Eshitish" />
              </div>
            </>
          ) : question.mode === 'type' ? (
            <>
              <p className="mb-2 text-sm text-slate-500 dark:text-slate-400">Rus tilida yozing</p>
              <div className="text-7xl font-extrabold gradient-text">{question.value}</div>
              <div className="mt-3">
                <SpeakerButton text={question.russian} size="sm" label="Eshitish" />
              </div>
            </>
          ) : (
            <>
              <p className="mb-2 text-sm text-slate-500 dark:text-slate-400">Bu sonni ruscha talaffuz qiling</p>
              <div className="text-7xl font-extrabold gradient-text">{question.value}</div>
              <div className="mt-1 font-cyrillic text-2xl text-slate-700 dark:text-slate-200">{question.russian}</div>
              <div className="mt-2">
                <SpeakerButton text={question.russian} size="sm" label="Namunani eshiting" />
              </div>
            </>
          )}
        </div>

        {/* CHOICES */}
        {(question.mode === 'listen' || question.mode === 'recognize') && (
          <div className="grid grid-cols-2 gap-3">
            {question.choices.map((c, i) => (
              <OptionButton key={i} state={optionState(i)} disabled={locked} onClick={() => handleChoice(i)}>
                <span className={question.mode === 'listen' ? 'text-2xl font-bold' : 'font-cyrillic text-lg'}>
                  {c}
                </span>
              </OptionButton>
            ))}
          </div>
        )}

        {/* TYPE */}
        {question.mode === 'type' && (
          <div>
            <input
              autoFocus
              value={typeInput}
              onChange={(e) => setTypeInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && !locked && handleType()}
              placeholder="Masalan: двадцать один"
              className="input font-cyrillic text-center text-lg"
              disabled={locked}
            />
            {!locked && (
              <button type="button" onClick={handleType} className="gradient-btn mt-3 w-full">
                Tekshirish
              </button>
            )}
          </div>
        )}

        {/* SPEAK */}
        {question.mode === 'speak' && (
          <div className="text-center">
            {!sr.supported ? (
              <div className="rounded-xl bg-amber-50 p-4 text-sm text-amber-700 dark:bg-amber-500/10 dark:text-amber-300">
                Brauzeringiz mikrofoni qo‘llab-quvvatlamaydi. O‘zingizni baholang:
                <div className="mt-3 flex justify-center gap-3">
                  <button type="button" className="gradient-btn" onClick={() => handleSpeakResult(question.correctText)}>
                    <CheckCircle2 className="h-4 w-4" /> To‘g‘ri aytdim
                  </button>
                  <button
                    type="button"
                    className="ghost-btn"
                    onClick={() => handleSpeakResult('__wrong__')}
                  >
                    <XCircle className="h-4 w-4" /> Xato qildim
                  </button>
                </div>
              </div>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setSrError(null);
                    setSelfReport(false);
                    sr.start(handleSpeakResult, handleSrError);
                  }}
                  disabled={locked || sr.listening}
                  className={`relative mx-auto flex h-24 w-24 items-center justify-center rounded-full text-white transition active:scale-95 ${
                    sr.listening
                      ? 'bg-rose-500'
                      : 'bg-gradient-to-br from-indigo-500 to-violet-500 shadow-glow'
                  }`}
                >
                  {sr.listening && <span className="absolute inset-0 rounded-full bg-rose-400/40 animate-pulse-ring" />}
                  {sr.listening ? <MicOff className="h-9 w-9 animate-pulse" /> : <Mic className="h-9 w-9" />}
                </button>
                {sr.listening && <p className="mt-3 text-sm text-rose-500">Tinglanmoqda… gapiring!</p>}
                {srError && (
                  <p
                    role="alert"
                    className="mx-auto mt-4 max-w-md rounded-lg bg-rose-50 px-4 py-3 text-sm text-rose-600 dark:bg-rose-500/10 dark:text-rose-300"
                  >
                    {srError}
                  </p>
                )}
                {selfReport && !locked && (
                  <div className="mx-auto mt-4 max-w-md rounded-xl bg-amber-50 p-4 text-sm text-amber-700 dark:bg-amber-500/10 dark:text-amber-300">
                    Mikrofondan foydalanib bo‘lmadi. O‘zingizni baholang:
                    <div className="mt-3 flex justify-center gap-3">
                      <button
                        type="button"
                        className="gradient-btn"
                        onClick={() => handleSpeakResult(question.correctText)}
                      >
                        <CheckCircle2 className="h-4 w-4" /> To‘g‘ri aytdim
                      </button>
                      <button
                        type="button"
                        className="ghost-btn"
                        onClick={() => handleSpeakResult('__wrong__')}
                      >
                        <XCircle className="h-4 w-4" /> Xato qildim
                      </button>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {/* FEEDBACK */}
        {feedback && (
          <div className="mt-5 space-y-3">
            <FeedbackBanner correct={feedback.correct} message={feedback.message} />
            <button type="button" onClick={next} className="gradient-btn w-full">
              Keyingi savol <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        )}
      </motion.div>
    </GameFrame>
  );
}
