import { useState } from 'react';
import { createPortal } from 'react-dom';
import { Download, CheckCircle2, Share, MoreVertical, MonitorSmartphone, X, WifiOff } from 'lucide-react';
import { usePwaInstall } from '../lib/pwa';

interface InstallAppButtonProps {
  variant?: 'hero' | 'compact' | 'sidebar';
  className?: string;
}

export function InstallAppButton({ variant = 'compact', className = '' }: InstallAppButtonProps) {
  const { isStandalone, justInstalled, swReady, platform, install } = usePwaInstall();
  const [guideOpen, setGuideOpen] = useState(false);
  const [installing, setInstalling] = useState(false);

  // Already running inside the installed standalone app — no download button needed.
  if (isStandalone) return null;

  if (justInstalled) {
    if (variant === 'compact') {
      return (
        <span className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
          <CheckCircle2 className="h-4 w-4" /> O‘rnatildi
        </span>
      );
    }
    return (
      <div className="inline-flex items-center gap-2 rounded-xl bg-emerald-500/20 px-4 py-2.5 text-sm font-semibold text-white backdrop-blur">
        <CheckCircle2 className="h-4 w-4" /> Ilova qurilmangizga o‘rnatildi!
      </div>
    );
  }

  const handleClick = async () => {
    setInstalling(true);
    const outcome = await install();
    setInstalling(false);
    if (outcome === 'manual') {
      setGuideOpen(true);
    }
  };

  const buttonNode =
    variant === 'hero' ? (
      <button
        type="button"
        onClick={handleClick}
        disabled={installing}
        className={`inline-flex items-center gap-2 rounded-xl border border-white/50 bg-white/15 px-5 py-3 font-semibold text-white backdrop-blur transition hover:bg-white/25 active:scale-[0.98] ${className}`}
      >
        <Download className="h-4 w-4" />
        {installing ? 'O‘rnatilmoqda…' : 'Ilovani yuklab olish'}
      </button>
    ) : variant === 'sidebar' ? (
      <button
        type="button"
        onClick={handleClick}
        disabled={installing}
        className={`gradient-btn w-full py-2.5 text-sm ${className}`}
      >
        <Download className="h-4 w-4" />
        {installing ? 'O‘rnatilmoqda…' : 'Ilovani yuklab olish'}
      </button>
    ) : (
      <button
        type="button"
        onClick={handleClick}
        disabled={installing}
        aria-label="Ilovani yuklab olish"
        className={`inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-500 to-violet-500 px-3 py-2 text-xs font-semibold text-white shadow-glow transition hover:brightness-110 active:scale-[0.98] ${className}`}
      >
        <Download className="h-4 w-4" />
        <span className="hidden sm:inline">{installing ? 'Kutib turing…' : 'Ilovani yuklab olish'}</span>
      </button>
    );

  const modal =
    guideOpen && typeof document !== 'undefined'
      ? createPortal(
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div
              className="absolute inset-0 bg-slate-950/60 backdrop-blur-sm"
              onClick={() => setGuideOpen(false)}
            />
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="pwa-install-title"
              className="relative z-10 w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="mb-4 flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <img
                    src={`${import.meta.env.BASE_URL}icons/icon-192.png`}
                    alt="Raqamlar"
                    className="h-12 w-12 rounded-xl shadow"
                  />
                  <div>
                    <h3 id="pwa-install-title" className="font-display text-lg font-bold text-slate-900 dark:text-white">
                      «Raqamlar» ilovasini o‘rnatish
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Haqiqiy PWA ilova · Internet bo‘lmaganda ham ishlaydi
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setGuideOpen(false)}
                  aria-label="Yopish"
                  className="ghost-btn px-2.5 py-2"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {platform === 'ios' ? (
                <ol className="space-y-3 text-sm text-slate-700 dark:text-slate-200">
                  <li className="flex items-start gap-3 rounded-xl bg-slate-50 p-3 dark:bg-slate-800/70">
                    <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-indigo-500 text-xs font-bold text-white">
                      1
                    </span>
                    <span>
                      Safari pastki panelidagi <Share className="mx-1 inline h-4 w-4 text-indigo-500" />{' '}
                      <strong>Ulashish (Share)</strong> tugmasini bosing.
                    </span>
                  </li>
                  <li className="flex items-start gap-3 rounded-xl bg-slate-50 p-3 dark:bg-slate-800/70">
                    <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-indigo-500 text-xs font-bold text-white">
                      2
                    </span>
                    <span>
                      Ro‘yxatdan <strong>«Asosiy ekranga qo‘shish» (Add to Home Screen)</strong> bandini tanlang.
                    </span>
                  </li>
                  <li className="flex items-start gap-3 rounded-xl bg-slate-50 p-3 dark:bg-slate-800/70">
                    <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-indigo-500 text-xs font-bold text-white">
                      3
                    </span>
                    <span>
                      Yuqori o‘ng burchakdagi <strong>Qo‘shish (Add)</strong> tugmasini bosing — ilova telefoningizga o‘rnatiladi.
                    </span>
                  </li>
                </ol>
              ) : platform === 'macos-safari' ? (
                <ol className="space-y-3 text-sm text-slate-700 dark:text-slate-200">
                  <li className="flex items-start gap-3 rounded-xl bg-slate-50 p-3 dark:bg-slate-800/70">
                    <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-indigo-500 text-xs font-bold text-white">
                      1
                    </span>
                    <span>
                      Safari yuqori menyusidan <strong>File → Add to Dock…</strong> (yoki{' '}
                      <Share className="mx-1 inline h-4 w-4 text-indigo-500" /> <strong>Share → Add to Dock</strong>) ni tanlang.
                    </span>
                  </li>
                  <li className="flex items-start gap-3 rounded-xl bg-slate-50 p-3 dark:bg-slate-800/70">
                    <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-indigo-500 text-xs font-bold text-white">
                      2
                    </span>
                    <span>
                      <strong>Add</strong> tugmasini bosing — «Raqamlar» alohida dastur sifatida ochiladi.
                    </span>
                  </li>
                </ol>
              ) : platform === 'android' ? (
                <ol className="space-y-3 text-sm text-slate-700 dark:text-slate-200">
                  <li className="flex items-start gap-3 rounded-xl bg-slate-50 p-3 dark:bg-slate-800/70">
                    <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-indigo-500 text-xs font-bold text-white">
                      1
                    </span>
                    <span>
                      Brauzerning yuqori o‘ng burchagidagi{' '}
                      <MoreVertical className="mx-0.5 inline h-4 w-4 text-indigo-500" /> menyu tugmasini bosing.
                    </span>
                  </li>
                  <li className="flex items-start gap-3 rounded-xl bg-slate-50 p-3 dark:bg-slate-800/70">
                    <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-indigo-500 text-xs font-bold text-white">
                      2
                    </span>
                    <span>
                      <strong>«Ilovani o‘rnatish» (Install app / Установить приложение)</strong> bandini bosing va tasdiqlang.
                    </span>
                  </li>
                </ol>
              ) : (
                <ol className="space-y-3 text-sm text-slate-700 dark:text-slate-200">
                  <li className="flex items-start gap-3 rounded-xl bg-slate-50 p-3 dark:bg-slate-800/70">
                    <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-indigo-500 text-xs font-bold text-white">
                      1
                    </span>
                    <span>
                      Manzil satrining o‘ng tomonidagi{' '}
                      <MonitorSmartphone className="mx-1 inline h-4 w-4 text-indigo-500" />{' '}
                      <strong>O‘rnatish (Install Raqamlar)</strong> belgisini bosing.
                    </span>
                  </li>
                  <li className="flex items-start gap-3 rounded-xl bg-slate-50 p-3 dark:bg-slate-800/70">
                    <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-indigo-500 text-xs font-bold text-white">
                      2
                    </span>
                    <span>
                      Yoki brauzer menyusidan (<MoreVertical className="inline h-4 w-4 text-indigo-500" />) →{' '}
                      <strong>Save and share → Install Raqamlar…</strong> bandini tanlang.
                    </span>
                  </li>
                </ol>
              )}

              <div className="mt-4 flex items-center justify-between rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
                <span className="flex items-center gap-1.5">
                  <WifiOff className="h-3.5 w-3.5 text-emerald-500" />
                  {swReady ? 'Oflayn kesh faol — ilova tayyor' : 'Oflayn xizmat faollashmoqda…'}
                </span>
                <button
                  type="button"
                  onClick={() => setGuideOpen(false)}
                  className="font-semibold text-indigo-600 hover:underline dark:text-indigo-300"
                >
                  Tushunarli
                </button>
              </div>
            </div>
          </div>,
          document.body,
        )
      : null;

  return (
    <>
      {buttonNode}
      {modal}
    </>
  );
}
