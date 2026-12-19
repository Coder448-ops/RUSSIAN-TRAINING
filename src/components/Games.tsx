import { useCallback, useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  RotateCcw,
  Headphones,
  MessageSquare,
} from 'lucide-react';
import type { Difficulty, GameMode, ModuleId } from '../types';
import { useApp } from '../context/AppContext';
import { CONTENT } from '../lib/content';
import { makeQuestion, normalize, inRange, type QuizQuestion } from '../lib/quiz';
import { playNumber, stopNumberAudio } from '../lib/audio';
import { GameFrame, ResultSummary, type MistakeItem } from './GameFrame';
import { OptionButton, SpeakerButton, FeedbackBanner, Badge } from './ui';

const MODE_LABELS: Record<GameMode, string> = {
  listen: "Eshitib tanlang",
  recognize: "Sonni tanib oling",
  random: "Aralash savollar",
};

export interface GameScreenProps {
  mode: GameMode;
  modules?: ModuleId[];
  difficulty?: Difficulty;
  questionCount?: number;
  onExit: () => void;
}

export function GameScreen({ mode, modules, difficulty, questionCount: questionCountProp, onExit }: GameScreenProps) {
  const { progress, recordAnswer, activeModules, isUnlocked, lang } = useApp();
  const explicitModuleSession = Boolean(modules && modules.length);
  // When an explicit module is requested (e.g. ?m=m4 from O'rganish), honor THAT
  // exact module instead of falling back to m1. Otherwise respect unlocking.
  const unlockedActive = progress.teacher.unlockedAll
    ? activeModules
    : activeModules.filter((m) => isUnlocked(m));
  const effectiveModules: ModuleId[] = explicitModuleSession
    ? modules!
    : unlockedActive.length
      ? unlockedActive
      : ['m1'];
  const effectiveDifficulty: Difficulty = difficulty ?? progress.teacher.difficulty;
  const questionCount = questionCountProp ?? progress.teacher.questionCount;

  // STRICT: when no explicit module was requested (?m=), the teacher's
  // custom range governs the whole session — every question must lie in it.
  const customRange = explicitModuleSession ? null : progress.teacher.customRange ?? null;

  const [question, setQuestion] = useState<QuizQuestion | null>(null);
  const [asked, setAsked] = useState(0);
  const [score, setScore] = useState(0);
  const [mistakes, setMistakes] = useState<MistakeItem[]>([]);
  const [locked, setLocked] = useState(false);
  const [selected, setSelected] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<{ correct: boolean; message: string } | null>(null);
  const [finished, setFinished] = useState(false);
  // Listening choices stay hidden until the audio has actually started
  // (never reveal anything before the learner could hear the number).
  const [audioStarted, setAudioStarted] = useState(false);

  const newQuestion = useCallback(() => {
    let q = makeQuestion(
      lang,
      mode,
      progress,
      effectiveModules,
      effectiveDifficulty,
      customRange,
    );
    // Belt & suspenders: validate EVERY generated number against the range
    // before it is ever spoken; rebuild if anything slipped through.
    if (customRange) {
      for (let i = 0; i < 8 && !inRange(q.value, customRange); i++) {
        q = makeQuestion(lang, mode, progress, effectiveModules, effectiveDifficulty, customRange);
      }
      if (!inRange(q.value, customRange)) {
        // Last resort: clamp into range (still strictly inside).
        const lo = customRange[0];
        const hi = customRange[1];
        const v = Math.min(hi, Math.max(lo, q.value));
        q = makeQuestion(lang, 'recognize', progress, effectiveModules, effectiveDifficulty, [v, v]);
      }
    }
    setQuestion(q);
    setAsked((a) => a + 1);
    setSelected(null);
    setLocked(false);
    setFeedback(null);
    setAudioStarted(false);
  }, [lang, mode, progress, effectiveModules, effectiveDifficulty, customRange]);

  // Generate the first question on mount.
  useEffect(() => {
    newQuestion();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Auto-play generated AI audio for listen mode (system-voice fallback).
  useEffect(() => {
    if (!question || question.mode !== 'listen') return;
    let forced = false;
    const reveal = () => {
      if (!forced) {
        forced = true;
        setAudioStarted(true);
      }
    };
    const t = setTimeout(() => {
      playNumber(lang, question.value, {
        voice: progress.teacher.voice,
        rate: progress.teacher.rate,
        onStart: reveal,
        onEnd: reveal,
        onError: reveal,
      });
    }, 300);
    // Safety: show choices even if audio events never fire (max 2.5s).
    const force = setTimeout(reveal, 2500);
    return () => {
      clearTimeout(t);
      clearTimeout(force);
      stopNumberAudio();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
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
      setMistakes((m) => [...m, { value: question.value, words: question.words, yourAnswer }]);
    }
    setFeedback({
      correct,
      message: correct
        ? 'To‘g‘ri! Ajoyib. 👏'
        : question.mode === 'listen'
          ? `To‘g‘ri javob: ${question.value} (${question.words}).`
          : `To‘g‘ri javob: ${question.correctText}.`,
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

  const replayAudio = () => {
    playNumber(lang, question.value, {
      voice: progress.teacher.voice,
      rate: progress.teacher.rate,
      onStart: () => setAudioStarted(true),
      onEnd: () => setAudioStarted(true),
      onError: () => setAudioStarted(true),
    });
  };

  // STRICT: listening choices are only revealed once the audio has started
  // (or the safety timeout passed) — the answer is never shown early.
  const choicesVisible = question.mode !== 'listen' || audioStarted;
  const langWord = lang === 'ru' ? 'ruscha' : 'inglizcha';
  const subtitleText = customRange
    ? `Diapazon: ${customRange[0]}–${customRange[1]}`
    : effectiveModules
        .map((m) => CONTENT[lang].modules.find((mod) => mod.id === m)?.title ?? m.toUpperCase())
        .join(' · ');

  return (
    <GameFrame
      title={MODE_LABELS[mode]}
      subtitle={subtitleText}
      onExit={onExit}
      progress={progressValue}
      progressLabel={progressLabel}
      right={
        <Badge tone="indigo">
          {question.mode === 'listen' && <Headphones className="h-3.5 w-3.5" />}
          {question.mode === 'recognize' && <MessageSquare className="h-3.5 w-3.5" />}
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
              <SpeakerButton text={question.words} value={question.value} size="lg" variant="solid" />
              <button
                type="button"
                onClick={replayAudio}
                className="mt-3 block w-full text-sm text-indigo-600 hover:underline dark:text-indigo-300"
              >
                Qayta eshitish
              </button>
              {!choicesVisible && (
                <p className="mt-2 text-xs text-slate-400 dark:text-slate-500">Tanlovlar yuklanmoqda…</p>
              )}
            </>
          ) : question.mode === 'recognize' ? (
            <>
              <p className="mb-2 text-sm text-slate-500 dark:text-slate-400">
                Bu sonning {langWord} yozilishini tanlang
              </p>
              <div className="text-7xl font-extrabold gradient-text">{question.value}</div>
              <div className="mt-3">
                <SpeakerButton text={question.words} value={question.value} size="sm" label="Eshitish" />
              </div>
            </>
          ) : null}
        </div>

        {/* CHOICES — listen choices only after the audio has started */}
        {choicesVisible && (question.mode === 'listen' || question.mode === 'recognize') && (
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
