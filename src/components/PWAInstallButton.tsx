import React, { useEffect, useState } from 'react';
import { Download, Share, X } from 'lucide-react';
import { usePWAInstall } from '../utils/usePWAInstall';

export const PWAInstallButton: React.FC = () => {
  const { canInstallNatively, isIOS, isInstalled, triggerInstall } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  useEffect(() => {
    if (!showIOSGuide) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowIOSGuide(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [showIOSGuide]);

  if (isInstalled || (!canInstallNatively && !isIOS)) {
    return null;
  }

  return (
    <>
      <button
        type="button"
        onClick={() => {
          if (canInstallNatively) {
            void triggerInstall();
          } else if (isIOS) {
            setShowIOSGuide(true);
          }
        }}
        title="התקן כאפליקציה במכשיר (PWA)"
        className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-200 text-xs font-semibold cursor-pointer whitespace-nowrap"
      >
        <Download className="w-3.5 h-3.5 text-sky-700" />
        <span className="hidden lg:inline">התקן אפליקציה</span>
      </button>

      {showIOSGuide && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 backdrop-blur-xs p-4">
          <div className="w-full max-w-sm bg-white border border-slate-200 rounded-2xl p-5 shadow-2xl text-right space-y-3 animate-modalEnter">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-slate-900">התקנה ב־iPhone / iPad</h3>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="p-1 rounded-lg hover:bg-slate-100 text-slate-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <ol className="text-xs text-slate-700 space-y-2 leading-relaxed list-decimal list-inside">
              <li className="flex items-center gap-1.5">
                <Share className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                <span>לחץ על כפתור השיתוף (Share) בסרגל Safari.</span>
              </li>
              <li>בחר &ldquo;הוסף למסך הבית&rdquo; (Add to Home Screen).</li>
              <li>אשר להפעלה מלאה במסך מלא גם ללא חיבור לרשת.</li>
            </ol>
            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="w-full py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold cursor-pointer"
            >
              הבנתי
            </button>
          </div>
        </div>
      )}
    </>
  );
};
