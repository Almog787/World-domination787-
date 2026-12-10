import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Download,
  Maximize2,
  MoreVertical,
  Share,
  Smartphone,
  X,
} from 'lucide-react';
import { usePWAInstall } from '../utils/usePWAInstall';
import { useLanguage } from '../i18n/LanguageContext';

interface PWAInstallButtonProps {
  variant?: 'header' | 'title' | 'title-card' | 'in-game-banner';
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ variant = 'header' }) => {
  const { tr } = useLanguage();
  const {
    canInstallNatively,
    isIOS,
    isMobile,
    isInstalled,
    isBannerDismissed,
    dismissBanner,
    triggerInstall,
  } = usePWAInstall();
  const [showGuideModal, setShowGuideModal] = useState(false);

  useEffect(() => {
    if (!showGuideModal) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowGuideModal(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [showGuideModal]);

  if (isInstalled) {
    return null;
  }

  // Dedicated mobile layout recommendation card on TitleScreen
  if (variant === 'title-card') {
    if (!isMobile && !isIOS) {
      return null;
    }
  } else if (variant === 'title') {
    // Avoid duplicating the mobile card: show compact title button only on desktop if natively installable
    if (isMobile || isIOS || !canInstallNatively) {
      return null;
    }
  } else if (variant === 'in-game-banner') {
    if (!isMobile || isBannerDismissed) {
      return null;
    }
  } else if (!canInstallNatively && !isIOS && !isMobile) {
    return null;
  }

  const handleClick = () => {
    if (canInstallNatively) {
      void triggerInstall().then((outcome) => {
        if (outcome === 'unavailable') {
          setShowGuideModal(true);
        }
      });
    } else {
      setShowGuideModal(true);
    }
  };

  return (
    <>
      {variant === 'title-card' ? (
        <section
          aria-label={tr('המלצה להתקנה במובייל', 'Mobile app installation recommendation')}
          className="mb-5 rounded-2xl bg-sky-50/80 border border-sky-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 text-start"
        >
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-white border border-sky-200 flex items-center justify-center shrink-0 text-sky-700 shadow-xs">
              <Maximize2 className="w-5 h-5" />
            </div>
            <div className="space-y-1">
              <h2 className="text-sm font-extrabold text-slate-900 leading-snug">
                {tr(
                  'המלצה למובייל: הורידו את המשחק כאפליקציה לתצוגה נוחה יותר',
                  'Recommended on Mobile: Install as an App for a Cleaner Layout'
                )}
              </h2>
              <p className="text-xs text-slate-600 leading-relaxed">
                {tr(
                  'ההתקנה למסך הבית מסירה את שורת הכתובת של הדפדפן, מפנה מקום למפה וללוח הפיקוד, ומאפשרת לשחק במסך מלא גם ללא חיבור לרשת.',
                  'Installing to your home screen removes the browser URL bar, gives the map and command panels more room, and unlocks smooth full-screen & offline play.'
                )}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleClick}
            className="min-h-[44px] px-4 py-2.5 rounded-xl bg-sky-700 hover:bg-sky-800 active:scale-[0.98] text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-2 cursor-pointer shadow-sm whitespace-nowrap shrink-0 transition-transform"
          >
            <Download className="w-4 h-4 shrink-0" />
            <span>{tr('הורד והתקן כאפליקציה', 'Install Mobile App')}</span>
          </button>
        </section>
      ) : variant === 'in-game-banner' ? (
        <div
          role="region"
          aria-label={tr('המלצת התקנת אפליקציה למובייל', 'Mobile app recommendation')}
          className="lg:hidden shrink-0 bg-sky-50 border-b border-sky-200 px-3 py-1.5 flex items-center justify-between gap-2 text-xs"
        >
          <div className="flex items-center gap-2 min-w-0">
            <Smartphone className="w-4 h-4 text-sky-700 shrink-0" />
            <span className="text-slate-800 font-medium truncate">
              {tr(
                'לתצוגה מלאה ונוחה יותר במובייל — התקינו כאפליקציה',
                'For a cleaner full-screen mobile view — install as an app'
              )}
            </span>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={handleClick}
              className="min-h-[36px] px-3 py-1 rounded-lg bg-sky-700 hover:bg-sky-800 text-white font-bold text-[11px] flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5 shrink-0" />
              <span>{tr('התקן אפליקציה', 'Install App')}</span>
            </button>
            <button
              type="button"
              onClick={dismissBanner}
              aria-label={tr('הסתר המלצה', 'Dismiss recommendation')}
              title={tr('הסתר המלצה', 'Dismiss recommendation')}
              className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-900 hover:bg-sky-100 cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      ) : variant === 'title' ? (
        <button
          type="button"
          onClick={handleClick}
          className="min-h-[44px] flex items-center gap-2 px-4 py-2.5 rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-900 font-bold text-sm border border-sky-300 cursor-pointer whitespace-nowrap shrink-0"
        >
          <Smartphone className="w-4 h-4 text-sky-700 shrink-0" />
          <span>{tr('התקן כאפליקציה', 'Install App')}</span>
        </button>
      ) : (
        <button
          type="button"
          onClick={handleClick}
          title={tr('התקן כאפליקציה במסך הבית (PWA)', 'Install as Home Screen App (PWA)')}
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-sky-50 hover:bg-sky-100 text-sky-900 border border-sky-300 text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
        >
          <Download className="w-3.5 h-3.5 text-sky-700 shrink-0" />
          <span className="hidden sm:inline">{tr('התקן אפליקציה', 'Install App')}</span>
          <span className="sm:hidden">{tr('התקן', 'Install')}</span>
        </button>
      )}

      {showGuideModal && (
        <div className="fixed inset-0 z-[1200] flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="w-full max-w-sm bg-white border border-slate-200 rounded-2xl p-5 shadow-2xl text-start space-y-3.5 animate-modalEnter">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Smartphone className="w-5 h-5 text-sky-700 shrink-0" />
                <h3 className="text-base font-extrabold text-slate-900">
                  {isIOS
                    ? tr('התקנה ב־iPhone / iPad (Safari)', 'Install on iPhone / iPad (Safari)')
                    : tr('התקנה כאפליקציה בדפדפן הנייד', 'Install via Mobile Browser')}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowGuideModal(false)}
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg hover:bg-slate-100 text-slate-500 cursor-pointer shrink-0"
                aria-label={tr('סגור', 'Close')}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="rounded-xl bg-sky-50 border border-sky-200 p-3 text-xs text-sky-950 flex items-start gap-2 leading-relaxed">
              <CheckCircle2 className="w-4 h-4 text-sky-700 shrink-0 mt-0.5" />
              <span>
                {tr(
                  'התקנת המשחק מעניקה חלון עצמאי במסך מלא ללא שורת הכתובת של הדפדפן, גלישה מהירה ומפה רחבה ונוחה יותר.',
                  'Installing gives the game a dedicated full-screen window without the browser bar, freeing up space for the map and controls.'
                )}
              </span>
            </div>

            {isIOS ? (
              <ol className="text-xs text-slate-700 space-y-2.5 leading-relaxed list-decimal list-inside">
                <li className="flex items-center gap-1.5">
                  <Share className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                  <span>
                    {tr(
                      'פתח את האתר ב־Safari ולחץ על כפתור השיתוף (Share).',
                      'Open this site in Safari and tap the Share button.'
                    )}
                  </span>
                </li>
                <li>
                  {tr(
                    'גלול מטה ובחר "הוסף למסך הבית" (Add to Home Screen).',
                    'Scroll down and tap "Add to Home Screen".'
                  )}
                </li>
                <li>
                  {tr(
                    'לחץ "הוסף" — המשחק ייפתח במסך מלא כמו אפליקציה ויעבוד גם אופליין.',
                    'Tap "Add" — the app opens full-screen and works offline.'
                  )}
                </li>
              </ol>
            ) : (
              <ol className="text-xs text-slate-700 space-y-2.5 leading-relaxed list-decimal list-inside">
                <li className="flex items-center gap-1.5">
                  <MoreVertical className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                  <span>
                    {tr(
                      'פתח את האתר בדפדפן Chrome / Edge במובייל ולחץ על תפריט הדפדפן (⋮).',
                      'Open this site in Chrome / Edge and tap the browser menu (⋮).'
                    )}
                  </span>
                </li>
                <li>
                  {tr(
                    'בחר "התקן אפליקציה" או "הוסף למסך הבית".',
                    'Select "Install App" or "Add to Home Screen".'
                  )}
                </li>
                <li>
                  {tr(
                    'אשר את ההתקנה — המשחק יופיע כאייקון במסך הבית וייפתח בחלון עצמאי.',
                    'Confirm installation — the game will launch as a standalone app icon.'
                  )}
                </li>
              </ol>
            )}

            <p className="text-[11px] text-slate-500 leading-snug">
              {tr(
                'הערה: אם פתחת את המשחק מתוך תצוגה מקדימה מוטמעת, פתח תחילה את כתובת האתר ישירות בדפדפן הנייד:',
                'Note: If viewing inside an embedded frame, open the direct game URL in your mobile browser first:'
              )}{' '}
              <a
                href="https://almog787.github.io/World-domination787-/"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-sky-700 hover:text-sky-800 underline break-all"
              >
                almog787.github.io/World-domination787-/
              </a>
            </p>

            <button
              type="button"
              onClick={() => setShowGuideModal(false)}
              className="w-full min-h-[44px] py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold cursor-pointer"
            >
              {tr('הבנתי', 'Got it')}
            </button>
          </div>
        </div>
      )}
    </>
  );
};
