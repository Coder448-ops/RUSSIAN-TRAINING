import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Play, Square, GraduationCap, ListMusic } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { CONTENT } from '../lib/content';
import { playNumber, stopNumberAudio } from '../lib/audio';
import type { ModuleId } from '../types';
import { Card, Badge, ProgressBar, PageTitle } from '../components/ui';
import { NumberCard } from '../components/NumberCard';

const PAGE_SIZE = 10;

export function Learn() {
  const { lang, progress, moduleSummary } = useApp();
  const content = CONTENT[lang];
  const [modId, setModId] = useState<ModuleId>('m1');
  const [page, setPage] = useState(0);
  const [chainPos, setChainPos] = useState<number | null>(null);
  const chainToken = useRef(0);
  const chainTimer = useRef<number | null>(null);

  const mod = content.modules.find((m) => m.id === modId) ?? content.modules[0];
  const values = mod.values;
  const totalPages = Math.max(1, Math.ceil(values.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages - 1);
  const pageValues = useMemo(
    () => values.slice(safePage * PAGE_SIZE, safePage * PAGE_SIZE + PAGE_SIZE),
    [values, safePage],
  );
  const entries = useMemo(() => pageValues.map((v) => content.entry(v)), [content, pageValues]);
  const summary = moduleSummary(mod.id);
  const [jump, setJump] = useState('');
  const [jumpError, setJumpError] = useState(false);

  const stopChain = () => {
    chainToken.current++;
    if (chainTimer.current !== null) {
      window.clearTimeout(chainTimer.current);
      chainTimer.current = null;
    }
    stopNumberAudio();
    setChainPos(null);
  };

  // Stop any playback when the page, topic or language changes.
  useEffect(() => {
    return () => {
      chainToken.current++;
      if (chainTimer.current !== null) window.clearTimeout(chainTimer.current);
      stopNumberAudio();
    };
  }, [modId, safePage, lang]);

  const selectModule = (id: ModuleId) => {
    if (id === modId) return;
    stopChain();
    setModId(id);
    setPage(0);
    setJump('');
    setJumpError(false);
  };

  const goPage = (next: number) => {
    if (next === safePage) return;
    stopChain();
    setPage(Math.max(0, Math.min(totalPages - 1, next)));
  };

  const playFrom = (pos: number, token: number) => {
    if (token !== chainToken.current) return;
    if (pos >= pageValues.length) {
      setChainPos(null);
      return;
    }
    setChainPos(pos);
    playNumber(lang, pageValues[pos], {
      voice: progress.teacher.voice,
      rate: progress.teacher.rate,
      onEnd: () => {
        if (token !== chainToken.current) return;
        chainTimer.current = window.setTimeout(() => playFrom(pos + 1, token), 700);
      },
      onError: () => {
        if (token !== chainToken.current) return;
        chainTimer.current = window.setTimeout(() => playFrom(pos + 1, token), 300);
      },
    });
  };

  const toggleChain = () => {
    if (chainPos !== null) {
      stopChain();
      return;
    }
    stopNumberAudio();
    const token = ++chainToken.current;
    playFrom(0, token);
  };

  const submitJump = () => {
    const n = Number(jump.trim());
    if (!Number.isFinite(n) || jump.trim() === '' || !values.includes(Math.floor(n))) {
      setJumpError(true);
      return;
    }
    const idx = values.indexOf(Math.floor(n));
    stopChain();
    setPage(Math.floor(idx / PAGE_SIZE));
    setJumpError(false);
  };

  const firstShown = safePage * PAGE_SIZE + 1;
  const lastShown = Math.min(values.length, (safePage + 1) * PAGE_SIZE);

  return (
    <div className="space-y-5">
      <PageTitle
        title="O‘rganish"
        subtitle={`${content.shortLabel} sonlar — yozilishi, o‘qilishi va o‘zbekcha ma’nosi`}
      />

      {/* Topic chips */}
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
        {content.modules.map((m) => {
          const active = m.id === mod.id;
          const s = moduleSummary(m.id);
          return (
            <button
              key={m.id}
              type="button"
              onClick={() => selectModule(m.id)}
              aria-pressed={active}
              className={`rounded-2xl border px-2 py-3 text-center transition active:scale-[0.98] ${
                active
                  ? 'border-indigo-500 bg-gradient-to-br from-indigo-500/15 to-violet-500/15 shadow-sm'
                  : 'border-slate-200 bg-white hover:border-indigo-300 dark:border-slate-800 dark:bg-slate-900'
              }`}
            >
              <div className="text-sm font-extrabold text-slate-900 dark:text-white">{m.title}</div>
              <div className="mt-0.5 text-[10px] muted">{m.values.length} ta son</div>
              {s.attempts > 0 && (
                <div className="mt-1 text-[10px] font-bold text-indigo-500">{Math.round(s.accuracy * 100)}%</div>
              )}
            </button>
          );
        })}
      </div>

      {/* Lesson */}
      <Card className="bg-gradient-to-br from-indigo-500/5 to-violet-500/5 p-5">
        <div className="mb-2 flex flex-wrap items-center gap-2">
          <GraduationCap className="h-5 w-5 text-indigo-500" />
          <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">{mod.title}</h2>
          <Badge tone="indigo">{mod.rangeLabel}</Badge>
          {summary.attempts > 0 && (
            <Badge tone={summary.accuracy >= 0.8 ? 'emerald' : 'slate'}>
              Mashq aniqligi: {Math.round(summary.accuracy * 100)}%
            </Badge>
          )}
        </div>
        <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">{mod.lesson}</p>
        {summary.attempts > 0 && <ProgressBar value={summary.accuracy} className="mt-3" />}
      </Card>

      {/* Sequential number list */}
      <div>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
            Sonlar: {values[firstShown - 1]}
            {lastShown > firstShown ? `–${values[lastShown - 1]}` : ''}
            <span className="ml-1 text-xs font-medium muted">
              ({firstShown}–{lastShown} / {values.length})
            </span>
          </h3>
          <button type="button" onClick={toggleChain} className="btn-ghost px-3 py-2 text-xs">
            {chainPos !== null ? (
              <>
                <Square className="h-4 w-4" /> To‘xtatish
              </>
            ) : (
              <>
                <ListMusic className="h-4 w-4" /> Shu sahifani ketma-ket eshitish
              </>
            )}
          </button>
        </div>

        <div key={`${lang}-${mod.id}-${safePage}`} className="grid gap-3 lg:grid-cols-2">
          {entries.map((entry, i) => {
            const inChain = chainPos === i;
            return (
              <div
                key={`${lang}-${mod.id}-${entry.value}`}
                className={inChain ? 'rounded-3xl ring-2 ring-indigo-500' : ''}
              >
                <NumberCard entry={entry} />
              </div>
            );
          })}
        </div>

        {/* Pager */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => goPage(safePage - 1)}
            disabled={safePage === 0}
            className="btn-ghost flex-1 py-3 disabled:opacity-40 sm:flex-none"
          >
            <ChevronLeft className="h-5 w-5" /> Oldingi
          </button>
          <div className="order-3 w-full text-center text-xs muted sm:order-2 sm:w-auto">
            {safePage + 1} / {totalPages} sahifa
          </div>
          <button
            type="button"
            onClick={() => goPage(safePage + 1)}
            disabled={safePage >= totalPages - 1}
            className="btn-primary flex-1 py-3 sm:flex-none"
          >
            Keyingi <ChevronRight className="h-5 w-5" />
          </button>
        </div>

        {/* Jump to number */}
        <div className="mt-4 flex items-center gap-2">
          <input
            className="input max-w-[10rem] py-2.5"
            inputMode="numeric"
            placeholder="Sonni toping…"
            value={jump}
            onChange={(e) => {
              setJump(e.target.value.replace(/[^0-9]/g, ''));
              setJumpError(false);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') submitJump();
            }}
            aria-label="Sonni topish"
          />
          <button type="button" onClick={submitJump} className="btn-ghost py-2.5">
            <Play className="h-4 w-4" /> Topish
          </button>
          {jumpError && (
            <span className="text-xs font-semibold text-rose-500">
              Bu mavzuda bunday son yo‘q
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
