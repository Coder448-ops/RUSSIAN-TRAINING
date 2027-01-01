import { NavLink } from 'react-router-dom';
import { Home, BookOpen, Gamepad2, GraduationCap, Moon, Sun, Hash } from 'lucide-react';
import { useApp } from '../context/AppContext';

const NAV = [
  { to: '/', label: 'Asosiy', icon: Home, end: true },
  { to: '/learn', label: "O'rganish", icon: BookOpen },
  { to: '/practice', label: 'Mashq', icon: Gamepad2 },
  { to: '/teacher', label: "O'qituvchi", icon: GraduationCap },
];

function Logo() {
  return (
    <div className="flex items-center gap-2.5">
      <div className="grid h-10 w-10 place-items-center rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-500 text-white shadow-lg shadow-indigo-500/30">
        <Hash className="h-5 w-5" />
      </div>
      <div className="leading-tight">
        <div className="text-base font-extrabold tracking-tight text-slate-900 dark:text-white">Raqamlar</div>
        <div className="text-[11px] muted">Ruscha · Inglizcha</div>
      </div>
    </div>
  );
}

function LangSwitch() {
  const { lang, setLang } = useApp();
  return (
    <div className="flex rounded-full border border-slate-200 bg-white/70 p-1 dark:border-slate-700 dark:bg-slate-900/70">
      {(['ru', 'en'] as const).map((id) => (
        <button
          key={id}
          type="button"
          onClick={() => setLang(id)}
          aria-pressed={lang === id}
          className={`flex items-center gap-1 rounded-full px-2.5 py-1.5 text-xs font-bold transition ${
            lang === id
              ? 'bg-gradient-to-r from-indigo-500 to-violet-500 text-white shadow'
              : 'text-slate-500 dark:text-slate-400'
          }`}
        >
          <span className="text-sm leading-none">{id === 'ru' ? '🇷🇺' : '🇬🇧'}</span>
          <span>{id === 'ru' ? 'RU' : 'EN'}</span>
        </button>
      ))}
    </div>
  );
}

function ThemeButton() {
  const { theme, toggleTheme } = useApp();
  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label="Kunduzgi yoki tungi rejim"
      className="btn-ghost px-3 py-2"
    >
      {theme === 'dark' ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
    </button>
  );
}

export function Layout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-app bg-app-gradient">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col gap-7 border-r border-slate-200/70 bg-white/70 px-4 py-6 backdrop-blur-xl dark:border-slate-800/70 dark:bg-slate-900/60 md:flex">
        <Logo />
        <nav className="flex flex-col gap-1.5">
          {NAV.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-2xl px-3.5 py-3 text-sm font-semibold transition ${
                  isActive
                    ? 'bg-gradient-to-r from-indigo-500 to-violet-500 text-white shadow-lg shadow-indigo-500/25'
                    : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                }`
              }
            >
              <item.icon className="h-5 w-5" />
              {item.label}
            </NavLink>
          ))}
        </nav>
        <div className="mt-auto rounded-2xl bg-indigo-500/10 p-4 text-xs leading-relaxed muted">
          <p className="mb-1 font-bold text-slate-800 dark:text-white">Maslahat</p>
          Har kuni 10 daqiqa mashq qiling. Sonlar ketma-ket, tartib bilan o‘rganiladi.
        </div>
      </aside>

      {/* Mobile header */}
      <header className="sticky top-0 z-30 flex items-center justify-between gap-2 border-b border-slate-200/70 bg-white/80 px-4 py-3 backdrop-blur-xl dark:border-slate-800/70 dark:bg-slate-900/80 md:hidden">
        <Logo />
        <div className="flex items-center gap-1.5">
          <LangSwitch />
          <ThemeButton />
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl px-4 pb-28 pt-5 md:pb-12 md:pl-72 md:pr-8 md:pt-8">
        <div className="mb-6 hidden items-center justify-end gap-2 md:flex">
          <LangSwitch />
          <ThemeButton />
        </div>
        {children}
      </main>

      {/* Mobile bottom navigation */}
      <nav
        className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-around border-t border-slate-200/70 bg-white/95 px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2 backdrop-blur-xl dark:border-slate-800/70 dark:bg-slate-900/95 md:hidden"
      >
        {NAV.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) =>
              `flex flex-1 flex-col items-center gap-1 rounded-xl py-1.5 text-[11px] font-semibold transition ${
                isActive ? 'text-indigo-600 dark:text-indigo-300' : 'text-slate-500 dark:text-slate-400'
              }`
            }
          >
            <item.icon className="h-5 w-5" />
            {item.label}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
