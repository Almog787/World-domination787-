import React, { useRef, useState } from 'react';
import {
  Shield,
  Swords,
  Cpu,
  TrendingUp,
  Play,
  RotateCcw,
  Compass,
  Upload,
} from 'lucide-react';
import { DifficultyLevel } from '../types/game';
import { useLanguage } from '../i18n/LanguageContext';
import { PWAInstallButton } from './PWAInstallButton';
import { LanguageSwitch } from './LanguageSwitch';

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
  labelEn: string;
  descHe: string;
  descEn: string;
}[] = [
  {
    id: 'BALANCED',
    labelHe: 'מאוזן',
    labelEn: 'Balanced',
    descHe: 'תקציב פתיחה נדיב (120 מיל׳ ₪) ואתגרים אזוריים בקצב מדורג.',
    descEn: 'Generous opening treasury (120M ILS) and paced regional challenges.',
  },
  {
    id: 'CHALLENGE',
    labelHe: 'אתגר אסטרטגי',
    labelEn: 'Strategic Challenge',
    descHe: 'תקציב התחלתי מופחת (95 מיל׳ ₪) ומאזן כוחות אזורי מורכב יותר.',
    descEn: 'Tighter starting treasury (95M ILS) and stronger regional rivals.',
  },
  {
    id: 'IRON',
    labelHe: 'מצב ברזל',
    labelEn: 'Iron Mode',
    descHe: 'תקציב מצומצם (75 מיל׳ ₪), דינמיקה מהירה ומבחן פיקוד מלא.',
    descEn: 'Lean budget (75M ILS), rapid escalation, and a full strategic test.',
  },
];

export const TitleScreen: React.FC<TitleScreenProps> = ({
  hasSavedGame,
  savedTurnNumber,
  onStartNewGame,
  onContinueGame,
  onImportSaveFile,
}) => {
  const { lang, tr } = useLanguage();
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
      {/* Soft Daylight Strategic Backdrop */}
      <div
        className="fixed inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(circle at 20% 18%, rgba(2, 132, 199, 0.13), transparent 46%), radial-gradient(circle at 82% 82%, rgba(217, 119, 6, 0.10), transparent 46%)',
        }}
      />

      <div className="relative z-10 w-full max-w-4xl bg-white border border-slate-200 rounded-2xl p-5 sm:p-8 shadow-xl overflow-hidden">
        {/* Subtle Animated Telemetry Coordinate Arcs in Hero Corner */}
        <svg
          aria-hidden="true"
          viewBox="0 0 320 140"
          className="pointer-events-none absolute top-0 end-0 w-72 h-32 opacity-30 text-sky-600 hidden sm:block"
        >
          <path
            d="M 18 122 Q 145 14 304 54"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.25"
            strokeDasharray="6 6"
            className="title-arc-glide"
          />
          <path
            d="M 55 130 Q 190 42 314 102"
            fill="none"
            stroke="#0d9488"
            strokeWidth="1"
            strokeDasharray="4 6"
            className="title-arc-glide"
          />
          <circle cx="145" cy="40" r="2.5" fill="#0284c7" />
          <circle cx="255" cy="70" r="2.5" fill="#d97706" />
        </svg>

        {/* Hero Header & Language Bar */}
        <div className="relative flex flex-col gap-3 mb-6 border-b border-slate-200 pb-6 animate-titleStagger title-delay-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sky-700 text-xs font-bold tracking-wide">
              <Compass className="w-4 h-4 shrink-0" />
              <span>
                {tr(
                  'שלב 1 מתוך המערכה העולמית · סימולציית הנהגה ואסטרטגיה',
                  'Stage 1 of Global Campaign · Civic & Strategic Simulation'
                )}
              </span>
            </div>

            <LanguageSwitch variant="card" />
          </div>

          <div className="flex items-center gap-4">
            {/* Animated Strategic Compass / Radar Emblem */}
            <div className="hidden sm:flex shrink-0 w-16 h-16 rounded-2xl bg-sky-50 border border-sky-200 items-center justify-center shadow-xs">
              <svg viewBox="0 0 120 120" className="w-14 h-14" aria-hidden="true">
                <circle cx="60" cy="60" r="46" fill="none" stroke="#bae6fd" strokeWidth="1.5" />
                <circle
                  cx="60"
                  cy="60"
                  r="31"
                  fill="none"
                  stroke="#7dd3fc"
                  strokeWidth="1.2"
                  strokeDasharray="4 4"
                />
                <circle cx="60" cy="60" r="15" fill="none" stroke="#38bdf8" strokeWidth="1.2" />
                <line x1="60" y1="8" x2="60" y2="112" stroke="#e0f2fe" strokeWidth="1" />
                <line x1="8" y1="60" x2="112" y2="60" stroke="#e0f2fe" strokeWidth="1" />
                <g className="title-radar-sweep">
                  <path
                    d="M 60 60 L 60 14 A 46 46 0 0 1 101 40 Z"
                    fill="rgba(2, 132, 199, 0.22)"
                  />
                  <line x1="60" y1="60" x2="60" y2="14" stroke="#0284c7" strokeWidth="2" />
                </g>
                <circle cx="60" cy="60" r="4" fill="#0369a1" />
              </svg>
            </div>

            <div className="space-y-1.5">
              <h1
                className="text-2xl sm:text-4xl font-extrabold text-slate-900 tracking-tight"
                style={{ textWrap: 'balance' }}
              >
                {tr(
                  'מבצע מזרח התיכון: הנהגת מדינת ישראל',
                  'Operation Middle East: Israel Strategic Leadership'
                )}
              </h1>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-3xl">
                {tr(
                  'סימולציית ניהול מדינה בתורות המתאימה לקהל הרחב: הובל את ישראל מירושלים, הגליל והגולן ועד אילת — איזון כלכלי, טכנולוגיה ומחקר, דיפלומטיה אזורית, קבינט יועצים, הגנת עורף ובניית יציבות לטווח ארוך.',
                  'A public-friendly turn-based statecraft and strategic simulation: guide Israel from Jerusalem and the Galilee to Eilat across economy, R&D, regional diplomacy, Cabinet leadership, civil defense, and long-term stability.'
                )}
              </p>
            </div>
          </div>
        </div>

        {/* Core Pillars (Staggered Entrance + Subtle Hover Lift) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mb-6 animate-titleStagger title-delay-2">
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 transition-transform duration-150 hover:-translate-y-0.5 hover:bg-white hover:shadow-xs">
            <Swords className="w-5 h-5 text-rose-600 mb-2" />
            <h2 className="text-sm font-bold text-slate-900 mb-1">
              {tr('יכולות משולבות והגנה', 'Combined Capabilities')}
            </h2>
            <p className="text-xs text-slate-600 leading-relaxed">
              {tr(
                'מלאי חימוש חודשי, סינרגיות כוחות, מתארי תווך, ואיתותים מקדימים במפה אינטראקטיבית.',
                'Monthly munitions logistics, combined-arms synergies, terrain modifiers, and early intent alerts.'
              )}
            </p>
          </div>
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 transition-transform duration-150 hover:-translate-y-0.5 hover:bg-white hover:shadow-xs">
            <Shield className="w-5 h-5 text-sky-600 mb-2" />
            <h2 className="text-sm font-bold text-slate-900 mb-1">
              {tr('קבינט, מודיעין ועורף', 'Cabinet & Civil Defense')}
            </h2>
            <p className="text-xs text-slate-600 leading-relaxed">
              {tr(
                '4 יועצי קבינט עם הנחיות חודשיות, הבהרת ערפל מודיעיני, וכיפת הגנה אווירית רב-שכבתית.',
                'Four Cabinet advisors with monthly directives, intelligence clarity, and multi-layered air defense.'
              )}
            </p>
          </div>
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 transition-transform duration-150 hover:-translate-y-0.5 hover:bg-white hover:shadow-xs">
            <TrendingUp className="w-5 h-5 text-emerald-600 mb-2" />
            <h2 className="text-sm font-bold text-slate-900 mb-1">
              {tr('כלכלה, דיפלומטיה וייצוב', 'Economy & Diplomacy')}
            </h2>
            <p className="text-xs text-slate-600 leading-relaxed">
              {tr(
                'סימולטור "מה אם?" לתזרים, צמיחת S-Curve עם 6 פרויקטי תשתית, הסכמי שלום ולגיטימציה.',
                'What-If fiscal simulator, S-Curve growth across 6 national projects, peace treaties, and legitimacy.'
              )}
            </p>
          </div>
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 transition-transform duration-150 hover:-translate-y-0.5 hover:bg-white hover:shadow-xs">
            <Cpu className="w-5 h-5 text-amber-600 mb-2" />
            <h2 className="text-sm font-bold text-slate-900 mb-1">
              {tr('מו״פ, משברים ו־PWA', 'R&D, Storylets & PWA')}
            </h2>
            <p className="text-xs text-slate-600 leading-relaxed">
              {tr(
                '10 טכנולוגיות אסטרטגיות, אירועי הכרעה דינמיים, שמירה בטוחה ותמיכה מלאה בנייד ובאופליין.',
                '10 strategic technologies, dynamic crisis storylets, verified saves, and offline mobile app support.'
              )}
            </p>
          </div>
        </div>

        {/* Difficulty Selector */}
        <div className="mb-6 animate-titleStagger title-delay-3">
          <div className="text-sm font-bold text-slate-800 mb-2.5">
            {tr('בחר רמת קושי למערכה', 'Select Campaign Difficulty')}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {DIFFICULTIES.map((diff) => {
              const active = selectedDifficulty === diff.id;
              return (
                <button
                  key={diff.id}
                  type="button"
                  onClick={() => setSelectedDifficulty(diff.id)}
                  className={`text-start p-3.5 rounded-xl border cursor-pointer ${
                    active
                      ? 'bg-sky-50 border-sky-600 text-slate-900 shadow-sm ring-1 ring-sky-500/30'
                      : 'bg-slate-50 border-slate-200 text-slate-700 hover:border-slate-300 hover:bg-white'
                  }`}
                >
                  <div className="text-sm font-bold mb-1 text-slate-900">
                    {lang === 'en' ? diff.labelEn : diff.labelHe}
                  </div>
                  <div className="text-xs text-slate-600 leading-relaxed">
                    {lang === 'en' ? diff.descEn : diff.descHe}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Mobile App Recommendation Card (visible automatically on mobile / touch devices when not installed) */}
        <div className="animate-titleStagger title-delay-4">
          <PWAInstallButton variant="title-card" />
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 animate-titleStagger title-delay-4">
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onStartNewGame(selectedDifficulty)}
              className="flex items-center gap-2 px-6 py-3 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold text-sm cursor-pointer shadow-md shadow-sky-600/20"
            >
              <Play className="w-4 h-4" />
              {tr('התחל מערכה חדשה', 'Start New Campaign')}
            </button>

            {hasSavedGame && (
              <button
                type="button"
                onClick={onContinueGame}
                className="flex items-center gap-2 px-5 py-3 rounded-xl bg-white hover:bg-slate-50 text-slate-800 font-semibold text-sm border border-slate-300 cursor-pointer shadow-xs"
              >
                <RotateCcw className="w-4 h-4 text-emerald-600" />
                {tr(
                  `המשך מערכה שמורה ${savedTurnNumber ? `(חודש ${savedTurnNumber})` : ''}`,
                  `Continue Saved Campaign ${savedTurnNumber ? `(Month ${savedTurnNumber})` : ''}`
                )}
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
              {tr('ייבוא שמירה (.json)', 'Import Save (.json)')}
            </button>

            <PWAInstallButton variant="title" />
          </div>

          <span className="text-xs text-slate-500 font-medium">
            {tr(
              'השמירה מאומתת מקומית אוטומטית בדפדפן',
              'Progress auto-saved & schema-verified locally'
            )}
          </span>
        </div>
      </div>
    </div>
  );
};
