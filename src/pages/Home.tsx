import { Link } from 'react-router-dom';
import { BookOpen, Gamepad2, GraduationCap, Flame, Target, CheckCircle2, ArrowRight } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { CONTENT } from '../lib/content';
import { Card, ProgressBar } from '../components/ui';
import type { LangId, ProgressState } from '../types';

function LangCard({
  id,
  state,
  active,
  onSelect,
}: {
  id: LangId;
  state: ProgressState;
  active: boolean;
  onSelect: () => void;
}) {
  const c = CONTENT[id];
  const acc = state.totalAnswered > 0 ? Math.round((state.correctCount / state.totalAnswered) * 100) : 0;
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={active}
      className={`card relative w-full overflow-hidden p-5 text-left transition active:scale-[0.99] ${
        active ? 'ring-2 ring-indigo-500' : 'hover:border-indigo-300'
      }`}
    >
      <div className="flex items-center gap-3">
        <span className="text-3xl leading-none">{c.flag}</span>
        <div className="flex-1">
          <div className="text-base font-extrabold text-slate-900 dark:text-white">{c.label}</div>
          <div className="text-xs muted">{c.shortLabel} raqamlar</div>
        </div>
        {active && (
          <span className="chip bg-indigo-500 text-white">Faol</span>
        )}
      </div>
      <div className="mt-4 grid grid-cols-2 gap-2 text-center">
        <div className="rounded-2xl bg-slate-100/80 px-2 py-2.5 dark:bg-slate-800/70">
          <div className="text-lg font-extrabold text-slate-900 dark:text-white">{state.totalAnswered}</div>
          <div className="text-[11px] muted">Javoblar</div>
        </div>
        <div className="rounded-2xl bg-slate-100/80 px-2 py-2.5 dark:bg-slate-800/70">
          <div className="text-lg font-extrabold text-slate-900 dark:text-white">{acc}%</div>
          <div className="text-[11px] muted">Aniqlik</div>
        </div>
      </div>
      <ProgressBar value={acc / 100} className="mt-3" />
    </button>
  );
}

export function Home() {
  const { lang, setLang, progress, otherLangProgress, accuracy } = useApp();
  const active = CONTENT[lang];
  const other: LangId = lang === 'ru' ? 'en' : 'ru';

  const actions = [
    {
      to: '/learn',
      title: "O'rganish",
      desc: 'Sonlarni ketma-ket o‘qing va eshiting',
      icon: BookOpen,
      color: 'from-indigo-500 to-blue-500',
    },
    {
      to: '/practice',
      title: 'Mashq qilish',
      desc: 'Eshitib tanlash, yozilishini tanlash, aralash',
      icon: Gamepad2,
      color: 'from-violet-500 to-fuchsia-500',
    },
    {
      to: '/teacher',
      title: "O'qituvchi paneli",
      desc: 'Til, diapazon, ovoz, tezlik va savollar soni',
      icon: GraduationCap,
      color: 'from-amber-500 to-orange-500',
    },
  ];

  return (
    <div className="space-y-6">
      <section className="card overflow-hidden p-6">
        <div className="text-xs font-bold uppercase tracking-wider text-indigo-500">O‘zbek tilida o‘qitamiz</div>
        <h1 className="mt-2 text-2xl font-extrabold leading-tight text-slate-900 dark:text-white sm:text-3xl">
          Ruscha va inglizcha sonlarni <span className="text-indigo-500">tiniq ovoz</span> bilan o‘rganing
        </h1>
        <p className="mt-2 text-sm leading-relaxed muted">
          Sonlar ketma-ket, tartib bilan keladi: 100, 101, 102, 103 … 120, 121, 122 … Tushib qolmaydi va sakramaydi.
        </p>
        <div className="mt-5 grid grid-cols-3 gap-2 text-center">
          <div className="rounded-2xl bg-indigo-500/10 px-2 py-3">
            <CheckCircle2 className="mx-auto mb-1 h-5 w-5 text-indigo-500" />
            <div className="text-lg font-extrabold text-slate-900 dark:text-white">{progress.totalAnswered}</div>
            <div className="text-[11px] muted">Javoblar</div>
          </div>
          <div className="rounded-2xl bg-violet-500/10 px-2 py-3">
            <Target className="mx-auto mb-1 h-5 w-5 text-violet-500" />
            <div className="text-lg font-extrabold text-slate-900 dark:text-white">
              {progress.totalAnswered > 0 ? Math.round(accuracy * 100) : 0}%
            </div>
            <div className="text-[11px] muted">Aniqlik</div>
          </div>
          <div className="rounded-2xl bg-amber-500/10 px-2 py-3">
            <Flame className="mx-auto mb-1 h-5 w-5 text-amber-500" />
            <div className="text-lg font-extrabold text-slate-900 dark:text-white">{progress.streak}</div>
            <div className="text-[11px] muted">Kun ketma-ket</div>
          </div>
        </div>
      </section>

      <section>
        <h2 className="mb-3 text-sm font-bold uppercase tracking-wide muted">O‘rganish tili</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <LangCard id={lang} state={progress} active onSelect={() => setLang(lang)} />
          <LangCard id={other} state={otherLangProgress} active={false} onSelect={() => setLang(other)} />
        </div>
        <p className="mt-2 text-xs muted">
          Har bir tilning progressi alohida saqlanadi. Hozir faol til: {active.flag} {active.label}.
        </p>
      </section>

      <section className="grid gap-3 sm:grid-cols-3">
        {actions.map((a) => (
          <Link key={a.to} to={a.to} className="card group flex items-center gap-4 p-4 transition hover:-translate-y-0.5 hover:shadow-md">
            <div className={`grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-gradient-to-br ${a.color} text-white shadow-lg`}>
              <a.icon className="h-6 w-6" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="font-extrabold text-slate-900 dark:text-white">{a.title}</div>
              <div className="text-xs muted">{a.desc}</div>
            </div>
            <ArrowRight className="h-5 w-5 text-slate-400 transition group-hover:translate-x-0.5" />
          </Link>
        ))}
      </section>
    </div>
  );
}
