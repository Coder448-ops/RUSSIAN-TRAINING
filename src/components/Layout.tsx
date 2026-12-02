import { NavLink, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  LayoutDashboard,
  BookOpen,
  Gamepad2,
  GraduationCap,
  Moon,
  Sun,
  Sparkles,
  X,
  Menu,
} from 'lucide-react';
import { useState } from 'react';
import { useApp } from '../context/AppContext';
import { CONTENT } from '../lib/content';
import { InstallAppButton } from './InstallAppButton';

const NAV = [
  { to: '/', label: 'Bosh sahifa', icon: LayoutDashboard, end: true },
  { to: '/learn', label: "O'rganish", icon: BookOpen },
  { to: '/train', label: 'Mashq', icon: Gamepad2 },
  { to: '/teacher', label: "O'qituvchi", icon: GraduationCap },
];

function Logo() {
  return (
    <div className="flex items-center gap-3 px-2">
      <div className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-500 text-white shadow-glow">
        <Sparkles className="h-5 w-5" />
      </div>
      <div className="leading-tight">
        <div className="font-display text-lg font-bold text-slate-900 dark:text-white">Raqamlar</div>
        <div className="text-xs text-slate-500 dark:text-slate-400">Shaxsiy o&apos;qituvchi</div>
      </div>
    </div>
  );
}

function NavItems({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <nav className="flex flex-col gap-1.5">
      {NAV.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          end={item.end}
          onClick={onNavigate}
          className={({ isActive }) =>
            `group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition ${
              isActive
                ? 'bg-gradient-to-r from-indigo-500 to-violet-500 text-white shadow-glow'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`
          }
        >
          <item.icon className="h-5 w-5" />
          {item.label}
        </NavLink>
      ))}
    </nav>
  );
}

function LangQuickSwitch() {
  const { lang, setLang } = useApp();
  const next = lang === 'ru' ? 'en' : 'ru';
  return (
    <button
      type="button"
      onClick={() => setLang(next)}
      aria-label={`Tilni almashtirish (${CONTENT[next].label})`}
      title={`Faol: ${CONTENT[lang].label} — ${CONTENT[next].label}ga o‘tish`}
      className="ghost-btn px-2.5 py-2 text-xs font-semibold"
    >
      <span className="text-base leading-none">{CONTENT[lang].flag}</span>
      <span className="hidden sm:inline">{CONTENT[lang].shortLabel}</span>
    </button>
  );
}

function ThemeToggle() {
  const { theme, toggleTheme } = useApp();
  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label="Mavzuni o'zgartirish"
      className="ghost-btn px-3"
    >
      {theme === 'dark' ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
    </button>
  );
}

export function Layout({ children }: { children: React.ReactNode }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();

  return (
    <div className="min-h-screen bg-app bg-app-gradient">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col gap-6 border-r border-slate-200/70 bg-white/70 px-4 py-6 backdrop-blur-xl dark:border-slate-800/70 dark:bg-slate-900/60 md:flex">
        <Logo />
        <NavItems />
        <div className="mt-auto space-y-3">
          <InstallAppButton variant="sidebar" />
          <div className="rounded-2xl bg-gradient-to-br from-indigo-500/10 to-violet-500/10 p-4 text-sm text-slate-600 dark:text-slate-300">
            <p className="font-semibold text-slate-800 dark:text-white">Mashq qildingizmi?</p>
            <p className="mt-1 text-xs">Har kuni kichik mashq — katta natija.</p>
          </div>
        </div>
      </aside>

      {/* Mobile top bar */}
      <header className="sticky top-0 z-20 flex items-center justify-between border-b border-slate-200/70 bg-white/80 px-4 py-3 backdrop-blur-xl dark:border-slate-800/70 dark:bg-slate-900/80 md:hidden">
        <Logo />
        <div className="flex items-center gap-1.5">
          <InstallAppButton variant="compact" />
          <LangQuickSwitch />
          <ThemeToggle />
          <button type="button" onClick={() => setMobileOpen(true)} className="ghost-btn px-3" aria-label="Menyu">
            <Menu className="h-5 w-5" />
          </button>
        </div>
      </header>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 md:hidden">
          <div className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm" onClick={() => setMobileOpen(false)} />
          <motion.aside
            initial={{ x: '-100%' }}
            animate={{ x: 0 }}
            exit={{ x: '-100%' }}
            className="absolute inset-y-0 left-0 flex w-72 flex-col gap-6 bg-white px-4 py-6 shadow-2xl dark:bg-slate-900"
          >
            <div className="flex items-center justify-between">
              <Logo />
              <button type="button" onClick={() => setMobileOpen(false)} className="ghost-btn px-3" aria-label="Yopish">
                <X className="h-5 w-5" />
              </button>
            </div>
            <NavItems onNavigate={() => setMobileOpen(false)} />
            <div className="mt-auto">
              <InstallAppButton variant="sidebar" />
            </div>
          </motion.aside>
        </div>
      )}

      {/* Main */}
      <main className="mx-auto w-full max-w-6xl px-4 pt-6 pb-24 md:pl-72 md:pr-8 md:py-10">
        <div className="mb-6 hidden items-center justify-between md:flex">
          <div className="text-sm text-slate-500 dark:text-slate-400">
            {location.pathname === '/' && 'Bosh sahifa'}
            {location.pathname.startsWith('/learn') && "O'rganish markazi"}
            {location.pathname.startsWith('/train') && 'Mashq va o‘yinlar'}
            {location.pathname.startsWith('/teacher') && "O'qituvchi paneli"}
          </div>
          <div className="flex items-center gap-2">
            <InstallAppButton variant="compact" />
            <LangQuickSwitch />
            <ThemeToggle />
          </div>
        </div>
        {children}
      </main>

      {/* Mobile bottom nav */}
      <nav className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-around border-t border-slate-200/70 bg-white/90 px-2 py-2 backdrop-blur-xl dark:border-slate-800/70 dark:bg-slate-900/90 md:hidden">
        {NAV.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) =>
              `flex flex-1 flex-col items-center gap-1 rounded-lg py-1.5 text-[11px] font-semibold transition ${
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
