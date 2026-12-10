import React, { useEffect, useState } from 'react';
import { Download, MoreVertical, Share, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../utils/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'header' | 'title';
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ variant = 'header' }) => {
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

  // Already running as an installed standalone PWA -> hide button cleanly
  if (isInstalled) {
    return null;
  }

  // On desktop when browser hasn't offered install prompt, keep header uncluttered;
  // on mobile (iOS or Android) or whenever Chromium prompt is ready, always expose install CTA.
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
          <span>התקן כאפליקציה למובייל</span>
        </button>
      ) : (
        <button
          type="button"
          onClick={handleClick}
          title="התקן כאפליקציה במסך הבית (PWA)"
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-sky-50 hover:bg-sky-100 text-sky-900 border border-sky-300 text-xs font-semibold cursor-pointer whitespace-nowrap"
        >
          <Download className="w-3.5 h-3.5 text-sky-700" />
          <span className="hidden sm:inline">התקן אפליקציה</span>
          <span className="sm:hidden">התקן</span>
        </button>
      )}

      {showGuideModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 backdrop-blur-xs p-4">
          <div className="w-full max-w-sm bg-white border border-slate-200 rounded-2xl p-5 shadow-2xl text-right space-y-3 animate-modalEnter">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-slate-900">
                {isIOS ? 'התקנה ב־iPhone / iPad (Safari)' : 'התקנה כאפליקציה בדפדפן הנייד'}
              </h3>
              <button
                type="button"
                onClick={() => setShowGuideModal(false)}
                className="p-1 rounded-lg hover:bg-slate-100 text-slate-500 cursor-pointer"
                aria-label="סגור"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {isIOS ? (
              <ol className="text-xs text-slate-700 space-y-2.5 leading-relaxed list-decimal list-inside">
                <li className="flex items-center gap-1.5">
                  <Share className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                  <span>פתח את האתר ב־Safari ולחץ על כפתור השיתוף (Share).</span>
                </li>
                <li>גלול מטה ובחר &ldquo;הוסף למסך הבית&rdquo; (Add to Home Screen).</li>
                <li>לחץ &ldquo;הוסף&rdquo; — המשחק ייפתח במסך מלא כמו אפליקציה ויעבוד גם אופליין.</li>
              </ol>
            ) : (
              <ol className="text-xs text-slate-700 space-y-2.5 leading-relaxed list-decimal list-inside">
                <li className="flex items-center gap-1.5">
                  <MoreVertical className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                  <span>פתח את האתר בדפדפן Chrome / Edge במובייל ולחץ על תפריט הדפדפן (⋮).</span>
                </li>
                <li>בחר &ldquo;התקן אפליקציה&rdquo; או &ldquo;הוסף למסך הבית&rdquo;.</li>
                <li>אשר את ההתקנה — המשחק יופיע כאייקון במסך הבית וייפתח בחלון עצמאי.</li>
              </ol>
            )}

            <p className="text-[11px] text-slate-500 leading-snug">
              הערה: אם פתחת את המשחק מתוך תצוגה מקדימה מוטמעת, פתח תחילה את כתובת האתר ישירות בדפדפן הנייד.
            </p>

            <button
              type="button"
              onClick={() => setShowGuideModal(false)}
              className="w-full py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold cursor-pointer"
            >
              הבנתי
            </button>
          </div>
        </div>
      )}
    </>
  );
};
