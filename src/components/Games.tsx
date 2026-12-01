import { useCallback, useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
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
import { speakRussian } from '../lib/speech';
import { GameFrame, ResultSummary, type MistakeItem } from './GameFrame';
import { OptionButton, SpeakerButton, FeedbackBanner, Badge } from './ui';

const MODE_LABELS: Record<GameMode, string> = {
  listen: "Eshitib tanlang",
  recognize: "Sonni tanib oling",
  type: "Yozib ko'ring",
  random: "Aralash savollar",
};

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
          ) : null}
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
