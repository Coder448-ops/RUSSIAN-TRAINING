import React from 'react';
import { Volume2, Check, X, VolumeX } from 'lucide-react';
import { speakText, ttsSupported } from '../lib/speech';
import { playNumber } from '../lib/audio';
import { CONTENT } from '../lib/content';
import { useApp } from '../context/AppContext';

/* ----------------------------------------------------------------- Speaker */

interface SpeakerButtonProps {
  text: string;
  /**
   * Numeric value: when given, plays the pre-generated AI clip for the
   * active language and selected voice (falls back to system TTS).
   */
  value?: number;
  size?: 'sm' | 'md' | 'lg';
  variant?: 'solid' | 'ghost' | 'soft';
  className?: string;
  label?: string;
}

export function SpeakerButton({ text, value, size = 'md', variant = 'soft', className = '', label }: SpeakerButtonProps) {
  const { lang, progress } = useApp();
  const [playing, setPlaying] = React.useState(false);
  // AI clips don't need speechSynthesis support.
  const supported = value !== undefined || ttsSupported();
  // Absolute cap so the icon can never spin forever if an end/error event
  // is lost (longest chain at 0.5× ≈ 14s → 20s covers every case).
  const safetyRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  React.useEffect(
    () => () => {
      if (safetyRef.current) clearTimeout(safetyRef.current);
    },
    [],
  );

  const armSafety = () => {
    if (safetyRef.current) clearTimeout(safetyRef.current);
    safetyRef.current = setTimeout(() => setPlaying(false), 20000);
  };
  const done = () => {
    if (safetyRef.current) clearTimeout(safetyRef.current);
    setPlaying(false);
  };

  const sizeMap = {
    sm: 'h-8 w-8',
    md: 'h-10 w-10',
    lg: 'h-14 w-14',
  } as const;
  const iconMap = { sm: 16, md: 18, lg: 24 } as const;

  const variantClass =
    variant === 'solid'
      ? 'bg-gradient-to-r from-indigo-500 to-violet-500 text-white shadow-glow'
      : variant === 'ghost'
        ? 'border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
        : 'bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-500/25';

  const onClick = () => {
    if (!supported) return;
    armSafety();
    if (value !== undefined) {
      // Primary path: generated AI audio for the exact number.
      playNumber(lang, value, {
        voice: progress.teacher.voice,
        rate: progress.teacher.rate,
        onStart: () => setPlaying(true),
        onEnd: done,
        onError: done,
      });
      return;
    }
    // Text path: system voice in the ACTIVE language.
    const ok = speakText(text, CONTENT[lang].speechLang, {
      rate: progress.teacher.rate,
      onStart: () => setPlaying(true),
      onEnd: done,
      onError: done,
    });
    if (!ok) done();
  };

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={!supported}
      aria-label={label ?? `Eshitish: ${text}`}
      title={supported ? 'Talaffuzni eshiting' : 'Brauzeringiz ovozli sintezni qo‘llab-quvvatlamaydi'}
      className={`relative inline-flex items-center justify-center rounded-full transition active:scale-90 ${sizeMap[size]} ${variantClass} ${className}`}
    >
      {playing && (
        <span className="absolute inset-0 rounded-full bg-indigo-400/40 animate-pulse-ring" />
      )}
      {supported ? (
        <Volume2 size={iconMap[size]} className={playing ? 'animate-pulse' : ''} />
      ) : (
        <VolumeX size={iconMap[size]} />
      )}
    </button>
  );
}

/* -------------------------------------------------------------------- Card */

export function Card({ className = '', children, ...rest }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={`card ${className}`} {...rest}>
      {children}
    </div>
  );
}

/* ---------------------------------------------------------------- StatCard */

interface StatCardProps {
  label: string;
  value: string | number;
  icon: React.ReactNode;
  accent?: string;
  hint?: string;
}

export function StatCard({ label, value, icon, accent = 'from-indigo-500 to-violet-500', hint }: StatCardProps) {
  return (
    <div className="card p-5 flex items-center gap-4">
      <div className={`grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-gradient-to-br ${accent} text-white shadow-glow`}>
        {icon}
      </div>
      <div className="min-w-0">
        <div className="text-2xl font-bold leading-tight text-slate-900 dark:text-white">{value}</div>
        <div className="text-sm text-slate-500 dark:text-slate-400">{label}</div>
        {hint && <div className="text-xs text-slate-400">{hint}</div>}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------- ProgressBar */

export function ProgressBar({ value, className = '' }: { value: number; className?: string }) {
  const pct = Math.max(0, Math.min(100, Math.round(value * 100)));
  return (
    <div className={`h-2.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800 ${className}`}>
      <div
        className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-violet-500 transition-all duration-500"
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}

/* ------------------------------------------------------------------- Badge */

export function Badge({
  children,
  tone = 'indigo',
  className = '',
}: {
  children: React.ReactNode;
  tone?: 'indigo' | 'emerald' | 'amber' | 'rose' | 'slate';
  className?: string;
}) {
  const tones: Record<string, string> = {
    indigo: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300',
    emerald: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300',
    amber: 'bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300',
    rose: 'bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300',
    slate: 'bg-slate-200 text-slate-700 dark:bg-slate-700/40 dark:text-slate-200',
  };
  return <span className={`chip ${tones[tone]} ${className}`}>{children}</span>;
}

/* ------------------------------------------------------------- OptionButton */

interface OptionButtonProps {
  children: React.ReactNode;
  onClick: () => void;
  state?: 'idle' | 'correct' | 'wrong' | 'reveal';
  disabled?: boolean;
  className?: string;
}

export function OptionButton({ children, onClick, state = 'idle', disabled, className = '' }: OptionButtonProps) {
  const base =
    'w-full rounded-xl border px-4 py-3 text-left font-medium transition active:scale-[0.98] flex items-center justify-between gap-3';
  const states: Record<string, string> = {
    idle: 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:border-indigo-400 hover:bg-indigo-50 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100',
    correct: 'border-emerald-400 bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300',
    wrong: 'border-rose-400 bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300',
    reveal: 'border-indigo-400 bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-200',
  };
  return (
    <button type="button" onClick={onClick} disabled={disabled} className={`${base} ${states[state]} ${className}`}>
      <span className="min-w-0 flex-1">{children}</span>
      {state === 'correct' && <Check className="h-5 w-5 shrink-0" />}
      {state === 'wrong' && <X className="h-5 w-5 shrink-0" />}
    </button>
  );
}

/* ------------------------------------------------------------ FeedbackBanner */

export function FeedbackBanner({ correct, message }: { correct: boolean; message: string }) {
  return (
    <div
      className={`flex items-center gap-3 rounded-xl px-4 py-3 font-medium animate-fade-up ${
        correct
          ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300'
          : 'bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300'
      }`}
    >
      {correct ? <Check className="h-5 w-5" /> : <X className="h-5 w-5" />}
      <span>{message}</span>
    </div>
  );
}

/* --------------------------------------------------------------- SectionTitle */

export function SectionTitle({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <div className="mb-4">
      <h2 className="text-xl font-bold text-slate-900 dark:text-white">{title}</h2>
      {subtitle && <p className="text-sm text-slate-500 dark:text-slate-400">{subtitle}</p>}
    </div>
  );
}
