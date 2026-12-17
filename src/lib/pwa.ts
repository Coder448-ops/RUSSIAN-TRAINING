import { useCallback, useEffect, useState } from 'react';

export interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
  prompt(): Promise<void>;
}

declare global {
  interface Window {
    __rntDeferredPrompt?: BeforeInstallPromptEvent | null;
  }
}

export type InstallPlatform = 'ios' | 'android' | 'macos-safari' | 'desktop';

export function detectInstallPlatform(): InstallPlatform {
  if (typeof navigator === 'undefined') return 'desktop';
  const ua = navigator.userAgent || '';
  const isIOS =
    /iPad|iPhone|iPod/.test(ua) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  if (isIOS) return 'ios';
  if (/Android/i.test(ua)) return 'android';
  const isMacSafari =
    /Macintosh/.test(ua) && /Safari/.test(ua) && !/Chrome|Chromium|Edg|OPR/.test(ua);
  if (isMacSafari) return 'macos-safari';
  return 'desktop';
}

export function isRunningStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  const nav = window.navigator as Navigator & { standalone?: boolean };
  if (nav.standalone === true) return true;
  try {
    return (
      window.matchMedia('(display-mode: standalone)').matches ||
      window.matchMedia('(display-mode: window-controls-overlay)').matches ||
      window.matchMedia('(display-mode: fullscreen)').matches
    );
  } catch {
    return false;
  }
}

function getStoredPrompt(): BeforeInstallPromptEvent | null {
  if (typeof window === 'undefined') return null;
  return window.__rntDeferredPrompt ?? null;
}

export interface PwaInstallState {
  /** True when the app is currently running inside an installed standalone window */
  isStandalone: boolean;
  /** True right after the user accepted installation in this browser tab */
  justInstalled: boolean;
  /** True when Chromium's native beforeinstallprompt event is ready */
  canPromptNatively: boolean;
  /** True once the offline Service Worker is active */
  swReady: boolean;
  platform: InstallPlatform;
  /**
   * Triggers the real native OS/browser install prompt when available.
   * Returns 'accepted' | 'dismissed' | 'manual' ('manual' = browser requires native menu / Share).
   */
  install(): Promise<'accepted' | 'dismissed' | 'manual'>;
}

export function usePwaInstall(): PwaInstallState {
  const [isStandalone, setIsStandalone] = useState<boolean>(() => isRunningStandalone());
  const [justInstalled, setJustInstalled] = useState(false);
  const [canPromptNatively, setCanPromptNatively] = useState<boolean>(() => Boolean(getStoredPrompt()));
  const [swReady, setSwReady] = useState(false);
  const platform = detectInstallPlatform();

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const syncPrompt = () => setCanPromptNatively(Boolean(getStoredPrompt()));
    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      window.__rntDeferredPrompt = e as BeforeInstallPromptEvent;
      setCanPromptNatively(true);
    };
    const onInstalled = () => {
      window.__rntDeferredPrompt = null;
      setCanPromptNatively(false);
      setJustInstalled(true);
    };

    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('rnt-install-available', syncPrompt);
    window.addEventListener('appinstalled', onInstalled);
    window.addEventListener('rnt-app-installed', onInstalled);

    let mql: MediaQueryList | null = null;
    const onDisplayChange = () => setIsStandalone(isRunningStandalone());
    try {
      mql = window.matchMedia('(display-mode: standalone)');
      mql.addEventListener?.('change', onDisplayChange);
    } catch {
      /* ignore */
    }

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.ready
        .then(() => setSwReady(true))
        .catch(() => {});
    }

    syncPrompt();

    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('rnt-install-available', syncPrompt);
      window.removeEventListener('appinstalled', onInstalled);
      window.removeEventListener('rnt-app-installed', onInstalled);
      mql?.removeEventListener?.('change', onDisplayChange);
    };
  }, []);

  const install = useCallback(async (): Promise<'accepted' | 'dismissed' | 'manual'> => {
    let promptEvent = getStoredPrompt();

    // If SW just finished registering, give the browser a brief moment to emit beforeinstallprompt.
    if (!promptEvent && typeof window !== 'undefined' && platform !== 'ios' && platform !== 'macos-safari') {
      await new Promise<void>((resolve) => {
        const done = () => {
          window.removeEventListener('rnt-install-available', done);
          resolve();
        };
        window.addEventListener('rnt-install-available', done, { once: true });
        setTimeout(done, 450);
      });
      promptEvent = getStoredPrompt();
    }

    if (!promptEvent) {
      return 'manual';
    }

    try {
      await promptEvent.prompt();
      const choice = await promptEvent.userChoice;
      window.__rntDeferredPrompt = null;
      setCanPromptNatively(false);
      if (choice.outcome === 'accepted') {
        setJustInstalled(true);
        return 'accepted';
      }
      return 'dismissed';
    } catch {
      return 'manual';
    }
  }, [platform]);

  return {
    isStandalone,
    justInstalled,
    canPromptNatively,
    swReady,
    platform,
    install,
  };
}
