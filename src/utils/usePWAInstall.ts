import { useCallback, useEffect, useState } from 'react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const BANNER_DISMISSED_KEY = 'israel_me_pwa_banner_dismissed';

// Module-level cache so beforeinstallprompt is never missed if fired before component mount
let cachedDeferredPrompt: BeforeInstallPromptEvent | null = null;
const promptListeners = new Set<(ev: BeforeInstallPromptEvent | null) => void>();

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e: Event) => {
    e.preventDefault();
    cachedDeferredPrompt = e as BeforeInstallPromptEvent;
    promptListeners.forEach((cb) => cb(cachedDeferredPrompt));
  });

  window.addEventListener('appinstalled', () => {
    cachedDeferredPrompt = null;
    promptListeners.forEach((cb) => cb(null));
  });
}

function checkIsStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    window.matchMedia('(display-mode: fullscreen)').matches ||
    (window.navigator as { standalone?: boolean }).standalone === true
  );
}

function checkIsIOS(): boolean {
  if (typeof navigator === 'undefined') return false;
  return (
    (/iPad|iPhone|iPod/.test(navigator.userAgent) ||
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) &&
    !(window as unknown as { MSStream?: unknown }).MSStream
  );
}

function checkIsMobileDeviceOrViewport(): boolean {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return false;
  const mobileUA = /Android|webOS|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
  const coarsePointer = window.matchMedia?.('(pointer: coarse)')?.matches ?? false;
  const narrowViewport = window.matchMedia?.('(max-width: 767px)')?.matches ?? false;
  return checkIsIOS() || mobileUA || (coarsePointer && window.innerWidth <= 1024) || narrowViewport;
}

function loadBannerDismissed(): boolean {
  try {
    return typeof window !== 'undefined' && window.localStorage?.getItem(BANNER_DISMISSED_KEY) === '1';
  } catch {
    return false;
  }
}

export function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(
    () => cachedDeferredPrompt
  );
  const [isInstalled, setIsInstalled] = useState<boolean>(() => checkIsStandalone());
  const [isMobileViewport, setIsMobileViewport] = useState<boolean>(() =>
    checkIsMobileDeviceOrViewport()
  );
  const [isBannerDismissed, setIsBannerDismissed] = useState<boolean>(() => loadBannerDismissed());
  const isIOS = checkIsIOS();

  useEffect(() => {
    const onPromptChange = (ev: BeforeInstallPromptEvent | null) => {
      setDeferredPrompt(ev);
    };
    const onInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
    };
    const onResizeOrMedia = () => {
      setIsMobileViewport(checkIsMobileDeviceOrViewport());
      setIsInstalled(checkIsStandalone());
    };

    promptListeners.add(onPromptChange);
    window.addEventListener('appinstalled', onInstalled);
    window.addEventListener('resize', onResizeOrMedia);

    const mqStandalone = window.matchMedia?.('(display-mode: standalone)');
    mqStandalone?.addEventListener?.('change', onResizeOrMedia);

    return () => {
      promptListeners.delete(onPromptChange);
      window.removeEventListener('appinstalled', onInstalled);
      window.removeEventListener('resize', onResizeOrMedia);
      mqStandalone?.removeEventListener?.('change', onResizeOrMedia);
    };
  }, []);

  const dismissBanner = useCallback(() => {
    setIsBannerDismissed(true);
    try {
      window.localStorage?.setItem(BANNER_DISMISSED_KEY, '1');
    } catch {
      // Ignore storage write errors
    }
  }, []);

  const triggerInstall = async (): Promise<'accepted' | 'dismissed' | 'unavailable'> => {
    const promptEvent = deferredPrompt || cachedDeferredPrompt;
    if (!promptEvent) return 'unavailable';
    await promptEvent.prompt();
    const { outcome } = await promptEvent.userChoice;
    if (outcome === 'accepted') {
      cachedDeferredPrompt = null;
      setDeferredPrompt(null);
      setIsInstalled(true);
    }
    return outcome;
  };

  return {
    canInstallNatively: Boolean(deferredPrompt) && !isInstalled,
    isIOS: isIOS && !isInstalled,
    isMobile: isMobileViewport && !isInstalled,
    isInstalled,
    isBannerDismissed,
    dismissBanner,
    triggerInstall,
  };
}
