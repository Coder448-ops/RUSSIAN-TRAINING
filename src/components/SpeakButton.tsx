import { useEffect, useRef, useState } from 'react';
import { Volume2, Square } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { playNumber, stopNumberAudio } from '../lib/audio';

interface Props {
  value: number;
  size?: 'sm' | 'md' | 'lg';
  label?: string;
  autoPlay?: boolean;
  onEnd?: () => void;
}

/** Big, thumb-friendly play button for one number in the active language. */
export function SpeakButton({ value, size = 'md', label, autoPlay = false, onEnd }: Props) {
  const { lang, progress } = useApp();
  const [playing, setPlaying] = useState(false);
  const tokenRef = useRef(0);

  const dims =
    size === 'lg'
      ? 'h-20 w-20'
      : size === 'sm'
        ? 'h-9 w-9'
        : 'h-12 w-12';
  const iconDims = size === 'lg' ? 'h-9 w-9' : size === 'sm' ? 'h-4 w-4' : 'h-6 w-6';

  const play = () => {
    const token = ++tokenRef.current;
    setPlaying(true);
    playNumber(lang, value, {
      voice: progress.teacher.voice,
      rate: progress.teacher.rate,
      onStart: () => {
        if (tokenRef.current === token) setPlaying(true);
      },
      onEnd: () => {
        if (tokenRef.current !== token) return;
        setPlaying(false);
        onEnd?.();
      },
      onError: () => {
        if (tokenRef.current === token) setPlaying(false);
      },
    });
  };

  const stop = () => {
    tokenRef.current++;
    stopNumberAudio();
    setPlaying(false);
  };

  useEffect(() => {
    if (autoPlay) play();
    return () => {
      tokenRef.current++;
      stopNumberAudio();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoPlay, value, lang]);

  const aria = label ?? `${value} sonini eshitish`;

  return (
    <button
      type="button"
      onClick={playing ? stop : play}
      aria-label={aria}
      title={aria}
      className={`grid shrink-0 place-items-center rounded-full bg-gradient-to-br from-indigo-500 to-violet-500 text-white shadow-lg shadow-indigo-500/30 transition active:scale-95 ${dims} ${
        playing ? 'animate-pulse' : ''
      }`}
    >
      {playing ? <Square className={iconDims} /> : <Volume2 className={iconDims} />}
    </button>
  );
}
