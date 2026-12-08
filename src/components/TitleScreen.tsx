import React, { useState } from 'react';
import { Shield, Swords, Cpu, TrendingUp, Play, RotateCcw, MapPin } from 'lucide-react';
import { DifficultyLevel } from '../types/game';

interface TitleScreenProps {
  hasSavedGame: boolean;
  savedTurnNumber?: number;
  onStartNewGame: (difficulty: DifficultyLevel) => void;
  onContinueGame: () => void;
}

const DIFFICULTIES: {
  id: DifficultyLevel;
  labelHe: string;
  descHe: string;
}[] = [
  {
    id: 'BALANCED',
    labelHe: 'מאוזן',
    descHe: 'תקציב פתיחה נדיב (105 מיל׳ ₪) ואיומים אזוריים בקצב מדורג.',
  },
  {
    id: 'CHALLENGE',
    labelHe: 'אתגר אסטרטגי',
    descHe: 'תקציב התחלתי מופחת (80 מיל׳ ₪) וצבאות יריבים מחוזקים.',
  },
  {
    id: 'IRON',
    labelHe: 'מצב ברזל',
    descHe: 'תקציב מצומצם (65 מיל׳ ₪), התעצמות אויב מהירה ומבחן פיקוד מלא.',
  },
];

export const TitleScreen: React.FC<TitleScreenProps> = ({
  hasSavedGame,
  savedTurnNumber,
  onStartNewGame,
  onContinueGame,
}) => {
  const [selectedDifficulty, setSelectedDifficulty] = useState<DifficultyLevel>('BALANCED');

  return (
    <div className="animate-screenEnter min-h-screen w-full bg-slate-100 text-slate-900 flex items-center justify-center p-4 sm:p-8 overflow-y-auto">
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
              מלאי חימוש חודשי, סינרגיות כוחות משולבים (ל״א + אוויר, סייבר + טילים) ושליטה במכפילי תגובה של היריב.
            </p>
          </div>
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5">
            <Shield className="w-5 h-5 text-sky-600 mb-2" />
            <h2 className="text-sm font-bold text-slate-900 mb-1">ערפל קרב, ביון והגנה</h2>
            <p className="text-xs text-slate-600 leading-relaxed">
              חשיפת מודיעין מדויקת באמצעות רשתות ריגול וסייבר, הגנה אווירית משותפת עם בעלות ברית וכיפת ברזל ומגן אור.
            </p>
          </div>
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5">
            <TrendingUp className="w-5 h-5 text-emerald-600 mb-2" />
            <h2 className="text-sm font-bold text-slate-900 mb-1">כלכלה, תשתיות וחיל־מצב</h2>
            <p className="text-xs text-slate-600 leading-relaxed">
              צמיחה לוגיסטית הנפתחת עם 6 פרויקטי תשתית, מעבר מדיניות אסימטרי והקצאת חטיבות חיל־מצב לייצוב שטחים כבושים.
            </p>
          </div>
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5">
            <Cpu className="w-5 h-5 text-amber-600 mb-2" />
            <h2 className="text-sm font-bold text-slate-900 mb-1">מו״פ, משברים ותדרוך אמ״ן</h2>
            <p className="text-xs text-slate-600 leading-relaxed">
              10 טכנולוגיות אסטרטגיות, קלפי משבר תלת־חודשיים ותדרוך אמ״ן ודוח שינויים מלא בכל סיום חודש.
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
          </div>

          <span className="text-xs text-slate-500 font-medium">
            השמירה מתבצעת מקומית אוטומטית בדפדפן
          </span>
        </div>
      </div>
    </div>
  );
};
