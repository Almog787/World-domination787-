import React from 'react';
import {
  Eye,
  Cpu,
  Terminal,
  Bomb,
  Megaphone,
  ShieldCheck,
} from 'lucide-react';
import { EspionageActionType, IsraelState, Nation } from '../../types/game';
import { DerivedIsraelStats } from '../../engine/gameEngine';

interface EspionageCyberTabProps {
  israel: IsraelState;
  stats: DerivedIsraelStats;
  foreignTargets: Nation[];
  selectedNation: Nation;
  isTargetForeign: boolean;
  canSpend: (money: number) => boolean;
  onSelectNation: (nationId: string) => void;
  onEspionage: (targetNationId: string, action: EspionageActionType) => void;
}

export const EspionageCyberTab: React.FC<EspionageCyberTabProps> = ({
  israel,
  stats,
  foreignTargets,
  selectedNation,
  isTargetForeign,
  canSpend,
  onSelectNation,
  onEspionage,
}) => {
  const covertOps: {
    action: EspionageActionType;
    requiresForeignTarget: boolean;
    titleHe: string;
    effectTagHe: string;
    descHe: string;
    money: number;
    icon: React.ComponentType<{ className?: string }>;
    accent: string;
    alreadyDone?: boolean;
  }[] = [
    {
      action: 'PLANT_SPY_NETWORK',
      requiresForeignTarget: true,
      titleHe: 'השתלת רשת סוכנים ותאי מודיעין',
      effectTagHe: '+18% פגיעה במבצעים · +3 מחקר/חודש',
      descHe: 'מבססת תשתית מודיעין קבועה בתוך מדינת היעד ומעלה ניקוד ויעילות צבאית.',
      money: 15,
      icon: Eye,
      accent: 'text-violet-600',
      alreadyDone: isTargetForeign && selectedNation.spyNetworkPlanted,
    },
    {
      action: 'CYBER_INFRASTRUCTURE_HIT',
      requiresForeignTarget: true,
      titleHe: 'מתקפת סייבר עמוקה על תשתיות',
      effectTagHe: 'שיבוש סייבר 2 חודשים · -18 הגנה',
      descHe: 'פוגעת ברשת החשמל, הנמלים ומרכזי הפיקוד של האויב מבלי לסכן כוחות.',
      money: 14,
      icon: Terminal,
      accent: 'text-cyan-600',
    },
    {
      action: 'STEAL_TECH_BLUEPRINTS',
      requiresForeignTarget: true,
      titleHe: 'גניבת מסמכי מחקר ותוכניות נשק',
      effectTagHe: '+20+ מחקר · +14 התקדמות מו״פ פעיל',
      descHe: 'מאיץ משמעותית את עץ הטכנולוגיות הישראלי על חשבון מאגרי היעד.',
      money: 14,
      icon: Cpu,
      accent: 'text-amber-600',
    },
    {
      action: 'SABOTAGE_WEAPONS_DEPOT',
      requiresForeignTarget: true,
      titleHe: 'חבלה חשאית במחסני טילים ונשק',
      effectTagHe: 'השמדת כוח אויב · -1 ביצור',
      descHe: 'פוגעת במצבורי תחמושת וביצורים בחשאיות מבלי לפתוח מלחמה גלויה.',
      money: 17,
      icon: Bomb,
      accent: 'text-rose-600',
    },
    {
      action: 'FALSE_FLAG_DISINFO',
      requiresForeignTarget: true,
      titleHe: 'מבצע תודעה, דיסאינפורמציה והתססה',
      effectTagHe: '-18% יציבות פנימית באויב',
      descHe: 'מערערת את הלכידות והמשילות של שלטון היעד לקראת מהלך מדיני או צבאי.',
      money: 12,
      icon: Megaphone,
      accent: 'text-fuchsia-600',
    },
    {
      action: 'COUNTER_INTELLIGENCE',
      requiresForeignTarget: false,
      titleHe: 'מבצע סיכול ריגול והקשחת מערך ביון',
      effectTagHe: '+1 רמת מודיעין · +1 סייבר · +3% חוסן',
      descHe: 'מנקה תאי אויב בשטח ישראל, מחזק את הסיכול ומעלה סיכויי הצלחה במבצעי ביון.',
      money: 13,
      icon: ShieldCheck,
      accent: 'text-emerald-600',
    },
  ];

  return (
    <div className="space-y-3.5">
      {/* Intel Agency Overview */}
      <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 grid grid-cols-3 gap-2 text-center tabular-nums">
        <div>
          <div className="text-[11px] text-slate-500">רמת מערך הביון</div>
          <div className="text-sm font-bold text-violet-700">{israel.intelNetworkLevel || 2}/10</div>
        </div>
        <div>
          <div className="text-[11px] text-slate-500">רשתות פעילות</div>
          <div className="text-sm font-bold text-cyan-700">{stats.activeSpyNetworksCount} מדינות</div>
        </div>
        <div>
          <div className="text-[11px] text-slate-500">בונוס הצלחת סייבר</div>
          <div className="text-sm font-bold text-emerald-700">+{stats.spySuccessBonusPct}%</div>
        </div>
      </div>

      {/* Target Nation Picker */}
      <div>
        <div className="text-xs font-bold text-slate-700 mb-1.5">יעד למבצעי ריגול וסייבר</div>
        <div className="flex flex-wrap gap-1.5">
          {foreignTargets.map((n) => (
            <button
              key={n.id}
              type="button"
              onClick={() => onSelectNation(n.id)}
              className={`px-2 py-1 rounded-md text-[11px] font-semibold border cursor-pointer ${
                n.id === selectedNation.id
                  ? 'bg-violet-600 border-violet-700 text-white shadow-xs'
                  : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100'
              }`}
            >
              {n.nameHe} {n.spyNetworkPlanted ? '●' : ''}
            </button>
          ))}
        </div>
      </div>

      {isTargetForeign && (
        <div className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 flex items-center justify-between text-xs">
          <div>
            <span className="text-slate-500">יעד נבחר: </span>
            <span className="font-bold text-slate-900">{selectedNation.nameHe}</span>
          </div>
          <div className="flex items-center gap-2 tabular-nums">
            <span className="text-cyan-700 font-semibold">סייבר {selectedNation.cyberDefense}</span>
            <span
              className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                selectedNation.spyNetworkPlanted
                  ? 'bg-violet-100 text-violet-800 border-violet-300'
                  : 'bg-white text-slate-600 border-slate-200'
              }`}
            >
              {selectedNation.spyNetworkPlanted ? 'רשת פעילה' : 'ללא רשת'}
            </span>
          </div>
        </div>
      )}

      {/* Covert Operations List */}
      <div className="space-y-2">
        {covertOps.map((op) => {
          const Icon = op.icon;
          const targetMissing = op.requiresForeignTarget && !isTargetForeign;
          const enabled = !targetMissing && !op.alreadyDone && canSpend(op.money);

          return (
            <button
              key={op.action}
              type="button"
              disabled={!enabled}
              onClick={() => onEspionage(selectedNation.id, op.action)}
              className={`w-full text-right p-2.5 rounded-xl border cursor-pointer ${
                enabled
                  ? 'bg-white border-slate-200 hover:border-violet-400 hover:bg-violet-50/40 shadow-xs'
                  : 'bg-slate-100 border-slate-200 opacity-60 cursor-not-allowed'
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-0.5">
                <div className="flex items-center gap-2">
                  <Icon className={`w-4 h-4 shrink-0 ${op.accent}`} />
                  <span className="text-xs font-bold text-slate-900">{op.titleHe}</span>
                </div>
                <span className="text-[11px] font-mono font-bold text-amber-700 bg-amber-50 border border-amber-200 px-1.5 py-0.5 rounded tabular-nums shrink-0">
                  {op.money} מיל׳ ₪
                </span>
              </div>
              <p className="text-[11px] text-slate-600 leading-relaxed">{op.descHe}</p>
              <div className="mt-1 flex items-center justify-between text-[10px]">
                <span className="text-violet-700 font-semibold">{op.effectTagHe}</span>
                {op.alreadyDone && (
                  <span className="text-emerald-700 font-bold">רשת כבר מושתלת ביעד</span>
                )}
                {targetMissing && (
                  <span className="text-rose-700 font-bold">בחר מדינת יעד זרה למעלה</span>
                )}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
