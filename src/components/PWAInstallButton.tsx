import React, { useEffect, useState } from 'react';
import { Download, MoreVertical, Share, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../utils/usePWAInstall';
import { useLanguage } from '../i18n/LanguageContext';

interface PWAInstallButtonProps {
  variant?: 'header' | 'title';
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ variant = 'header' }) => {
  const { tr } = useLanguage();
  const { canInstallNatively, isIOS, isMobile, isInstalled, triggerInstall } = usePWAInstall();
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

  if (!canInstallNatively && !isIOS && !isMobile) {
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
      {variant === 'title' ? (
        <button
          type="button"
          onClick={handleClick}
          className="flex items-center gap-2 px-4 py-3 rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-900 font-bold text-sm border border-sky-300 cursor-pointer whitespace-nowrap"
        >
          <Smartphone className="w-4 h-4 text-sky-700" />
          <span>{tr('התקן כאפליקציה למובייל', 'Install Mobile App')}</span>
        </button>
      ) : (
        <button
          type="button"
          onClick={handleClick}
          title={tr('התקן כאפליקציה במסך הבית (PWA)', 'Install as Home Screen App (PWA)')}
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-sky-50 hover:bg-sky-100 text-sky-900 border border-sky-300 text-xs font-semibold cursor-pointer whitespace-nowrap"
        >
          <Download className="w-3.5 h-3.5 text-sky-700" />
          <span className="hidden sm:inline">{tr('התקן אפליקציה', 'Install App')}</span>
          <span className="sm:hidden">{tr('התקן', 'Install')}</span>
        </button>
      )}

      {showGuideModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 backdrop-blur-xs p-4">
          <div className="w-full max-w-sm bg-white border border-slate-200 rounded-2xl p-5 shadow-2xl text-start space-y-3 animate-modalEnter">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-slate-900">
                {isIOS
                  ? tr('התקנה ב־iPhone / iPad (Safari)', 'Install on iPhone / iPad (Safari)')
                  : tr('התקנה כאפליקציה בדפדפן הנייד', 'Install via Mobile Browser')}
              </h3>
              <button
                type="button"
                onClick={() => setShowGuideModal(false)}
                className="p-1 rounded-lg hover:bg-slate-100 text-slate-500 cursor-pointer"
                aria-label={tr('סגור', 'Close')}
              >
                <X className="w-4 h-4" />
              </button>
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
              className="w-full py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold cursor-pointer"
            >
              {tr('הבנתי', 'Got it')}
            </button>
          </div>
        </div>
      )}
    </>
  );
};
