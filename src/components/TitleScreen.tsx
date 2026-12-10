import React, { useRef, useState } from 'react';
import { Shield, Swords, Cpu, TrendingUp, Play, RotateCcw, MapPin, Upload } from 'lucide-react';
import { DifficultyLevel } from '../types/game';
import { PWAInstallButton } from './PWAInstallButton';

interface TitleScreenProps {
  hasSavedGame: boolean;
  savedTurnNumber?: number;
  onStartNewGame: (difficulty: DifficultyLevel) => void;
  onContinueGame: () => void;
  onImportSaveFile: (rawJson: string) => void;
}

const DIFFICULTIES: {
  id: DifficultyLevel;
  labelHe: string;
  descHe: string;
}[] = [
  {
    id: 'BALANCED',
    labelHe: 'מאוזן',
    descHe: 'תקציב פתיחה נדיב (120 מיל׳ ₪) ואיומים אזוריים בקצב מדורג.',
  },
  {
    id: 'CHALLENGE',
    labelHe: 'אתגר אסטרטגי',
    descHe: 'תקציב התחלתי מופחת (95 מיל׳ ₪) וצבאות יריבים מחוזקים.',
  },
  {
    id: 'IRON',
    labelHe: 'מצב ברזל',
    descHe: 'תקציב מצומצם (75 מיל׳ ₪), התעצמות אויב מהירה ומבחן פיקוד מלא.',
  },
];

export const TitleScreen: React.FC<TitleScreenProps> = ({
  hasSavedGame,
  savedTurnNumber,
  onStartNewGame,
  onContinueGame,
  onImportSaveFile,
}) => {
  const [selectedDifficulty, setSelectedDifficulty] = useState<DifficultyLevel>('BALANCED');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onImportSaveFile(reader.result);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="animate-screenEnter h-[100dvh] w-full bg-slate-100 text-slate-900 flex items-start sm:items-center justify-center p-4 sm:p-8 overflow-y-auto">
      <div
        className="fixed inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(circle at 22% 18%, rgba(2, 132, 199, 0.12), transparent 45%), radial-gradient(circle at 82% 82%, rgba(217, 119, 6, 0.09), transparent 45%)',
        }}
      />

      <div className="relative z-10 w-full max-w-4xl bg-white border border-slate-200 rounded-2xl p-6 sm:p-9 shadow-xl">
        <div className="flex flex-col gap-2 mb-6 border-b border-slate-200 pb-6">
          <div className="flex items-center gap-2 text-sky-700 text-xs font-bold tracking-wide">
            <MapPin className="w-4 h-4" />
            <span>שלב 1 מתוך המערכה העולמית · זירת המזרח התיכון</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
            מבצע מזרח התיכון: הנהגת מדינת ישראל
          </h1>
          <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-3xl">
            קח פיקוד מלא על מדינת ישראל בגבולותיה המאוחדים — מירושלים, יהודה ושומרון (אריאל, כפר תפוח, חברון וקריית ארבע) ורמת הגולן ועד אילת. נהל צבא, ביון וסייבר, כלכלה, טכנולוגיה, הגנת עורף ודיפלומטיה בתורות עד לשליטה אזורית ופתיחת הדרך לכיבוש העולם.
          </p>
        </div>

        {/* Core Pillars */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mb-7">
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5">
            <Swords className="w-5 h-5 text-rose-600 mb-2" />
            <h2 className="text-sm font-bold text-slate-900 mb-1">8 יכולות וסינרגיות</h2>
            <p className="text-xs text-slate-600 leading-relaxed">
              מלאי חימוש חודשי, סינרגיות כוחות משולבים, מתארי תווך (מנהרות ובונקרים) ואיתותי אויב מקדימים.
            </p>
          </div>
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5">
            <Shield className="w-5 h-5 text-sky-600 mb-2" />
            <h2 className="text-sm font-bold text-slate-900 mb-1">קבינט, מודיעין והגנה</h2>
            <p className="text-xs text-slate-600 leading-relaxed">
              4 יועצי קבינט עם הנחיות חודשיות, חשיפת מודיעין, קשתות פעילות במפה וכיפת הגנה אווירית.
            </p>
          </div>
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5">
            <TrendingUp className="w-5 h-5 text-emerald-600 mb-2" />
            <h2 className="text-sm font-bold text-slate-900 mb-1">כלכלה, תזרים וייצוב</h2>
            <p className="text-xs text-slate-600 leading-relaxed">
              סימולטור "מה אם?" לתזרים, צמיחת S-Curve עם 6 פרויקטי תשתית, לגיטימציה וחיל־מצב.
            </p>
          </div>
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5">
            <Cpu className="w-5 h-5 text-amber-600 mb-2" />
            <h2 className="text-sm font-bold text-slate-900 mb-1">מו״פ, משברים ו־PWA</h2>
            <p className="text-xs text-slate-600 leading-relaxed">
              10 טכנולוגיות אסטרטגיות, תרחישי משבר מותנים (Storylets), ייבוא/ייצוא שמירה ועבודה אופליין.
            </p>
          </div>
        </div>

        {/* Difficulty Selector */}
        <div className="mb-7">
          <div className="text-sm font-bold text-slate-800 mb-2.5">בחר רמת קושי למערכה</div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {DIFFICULTIES.map((diff) => {
              const active = selectedDifficulty === diff.id;
              return (
                <button
                  key={diff.id}
                  type="button"
                  onClick={() => setSelectedDifficulty(diff.id)}
                  className={`text-right p-3.5 rounded-xl border cursor-pointer ${
                    active
                      ? 'bg-sky-50 border-sky-600 text-slate-900 shadow-sm ring-1 ring-sky-500/30'
                      : 'bg-slate-50 border-slate-200 text-slate-700 hover:border-slate-300 hover:bg-white'
                  }`}
                >
                  <div className="text-sm font-bold mb-1 text-slate-900">{diff.labelHe}</div>
                  <div className="text-xs text-slate-600 leading-relaxed">{diff.descHe}</div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onStartNewGame(selectedDifficulty)}
              className="flex items-center gap-2 px-6 py-3 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold text-sm cursor-pointer shadow-md shadow-sky-600/20"
            >
              <Play className="w-4 h-4" />
              התחל מערכה חדשה
            </button>

            {hasSavedGame && (
              <button
                type="button"
                onClick={onContinueGame}
                className="flex items-center gap-2 px-5 py-3 rounded-xl bg-white hover:bg-slate-50 text-slate-800 font-semibold text-sm border border-slate-300 cursor-pointer shadow-xs"
              >
                <RotateCcw className="w-4 h-4 text-emerald-600" />
                המשך מערכה שמורה {savedTurnNumber ? `(חודש ${savedTurnNumber})` : ''}
              </button>
            )}

            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              onChange={handleFileChange}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex items-center gap-2 px-4 py-3 rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-700 font-semibold text-sm border border-slate-300 cursor-pointer"
            >
              <Upload className="w-4 h-4 text-sky-600" />
              ייבוא שמירה (.json)
            </button>

            <PWAInstallButton variant="title" />
          </div>

          <span className="text-xs text-slate-500 font-medium">
            השמירה מאומתת מקומית אוטומטית בדפדפן
          </span>
        </div>
      </div>
    </div>
  );
};
