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
import { useLanguage } from '../../i18n/LanguageContext';
import { getNationName } from '../../i18n/locale';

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
  const { lang, tr } = useLanguage();

  const covertOps: {
    action: EspionageActionType;
    requiresForeignTarget: boolean;
    titleHe: string;
    titleEn: string;
    effectTagHe: string;
    effectTagEn: string;
    descHe: string;
    descEn: string;
    money: number;
    icon: React.ComponentType<{ className?: string }>;
    accent: string;
    alreadyDone?: boolean;
  }[] = [
    {
      action: 'PLANT_SPY_NETWORK',
      requiresForeignTarget: true,
      titleHe: 'השתלת רשת סוכנים ותאי מודיעין',
      titleEn: 'Establish Intelligence Network',
      effectTagHe: '+18% פגיעה במבצעים · +3 מחקר/חודש',
      effectTagEn: '+18% operation precision · +3 RP/month',
      descHe: 'מבססת תשתית מודיעין קבועה בתוך מדינת היעד ומעלה ניקוד ויעילות אסטרטגית.',
      descEn:
        'Builds permanent intelligence coverage inside the target, lifting fog of war to 100% and boosting research.',
      money: 15,
      icon: Eye,
      accent: 'text-violet-600',
      alreadyDone: isTargetForeign && selectedNation.spyNetworkPlanted,
    },
    {
      action: 'CYBER_INFRASTRUCTURE_HIT',
      requiresForeignTarget: true,
      titleHe: 'מתקפת סייבר עמוקה על תשתיות',
      titleEn: 'Deep Infrastructure Cyber Strike',
      effectTagHe: 'שיבוש סייבר 2 חודשים · -18 הגנה',
      effectTagEn: '2-month cyber disruption · -18 defense',
      descHe: 'פוגעת ברשת החשמל, הנמלים ומרכזי הפיקוד של האויב מבלי לסכן כוחות.',
      descEn: 'Disrupts adversary power, port, and command infrastructure with zero troop risk.',
      money: 14,
      icon: Terminal,
      accent: 'text-cyan-600',
    },
    {
      action: 'STEAL_TECH_BLUEPRINTS',
      requiresForeignTarget: true,
      titleHe: 'השגת מסמכי מחקר ותוכניות טכנולוגיות',
      titleEn: 'Acquire R&D Blueprints & Telemetry',
      effectTagHe: '+20+ מחקר · +14 התקדמות מו״פ פעיל',
      effectTagEn: '+20+ RP · +14 active research progress',
      descHe: 'מאיץ משמעותית את עץ הטכנולוגיות הישראלי על חשבון מאגרי היעד.',
      descEn: 'Accelerates Israel’s technology tree using captured technical blueprints.',
      money: 14,
      icon: Cpu,
      accent: 'text-amber-600',
    },
    {
      action: 'SABOTAGE_WEAPONS_DEPOT',
      requiresForeignTarget: true,
      titleHe: 'סיכול ומבצע חשאי במחסני אמל״ח',
      titleEn: 'Covert Arsenal Neutralization',
      effectTagHe: 'השמדת כוח אויב · -1 ביצור',
      effectTagEn: 'Reduces adversary power · -1 fortification',
      descHe: 'פוגעת במצבורי תחמושת וביצורים בחשאיות מבלי לפתוח מלחמה גלויה.',
      descEn: 'Neutralizes missile stockpiles & lowers strategic threat clock without open war.',
      money: 17,
      icon: Bomb,
      accent: 'text-rose-600',
    },
    {
      action: 'FALSE_FLAG_DISINFO',
      requiresForeignTarget: true,
      titleHe: 'מבצע תודעה, דיפלומטיה חשאית והשפעה',
      titleEn: 'Strategic Influence & Information Op',
      effectTagHe: '-18% יציבות פנימית ביעד',
      effectTagEn: '-18% target internal cohesion',
      descHe: 'מערערת את הלכידות והמוכנות של הנהגת היעד לקראת מהלך מדיני או צבאי.',
      descEn: 'Weakens adversary leadership cohesion ahead of diplomatic pressure or blockades.',
      money: 12,
      icon: Megaphone,
      accent: 'text-fuchsia-600',
    },
    {
      action: 'COUNTER_INTELLIGENCE',
      requiresForeignTarget: false,
      titleHe: 'מבצע סיכול ריגול והקשחת מערך ביון',
      titleEn: 'Domestic Counter-Intelligence Shield',
      effectTagHe: '+1 רמת מודיעין · +1 סייבר · +3% חוסן',
      effectTagEn: '+1 Intel Lv. · +1 Cyber Defense · +3% resilience',
      descHe: 'מנקה תאי אויב בשטח ישראל, מחזק את הסיכול ומעלה סיכויי הצלחה במבצעי ביון.',
      descEn: 'Hardens domestic networks against foreign espionage and boosts intel capabilities.',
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
          <div className="text-[11px] text-slate-500">
            {tr('רמת מערך הביון', 'Intelligence Level')}
          </div>
          <div className="text-sm font-bold text-violet-700">{israel.intelNetworkLevel || 2}/10</div>
        </div>
        <div>
          <div className="text-[11px] text-slate-500">
            {tr('רשתות פעילות', 'Active Networks')}
          </div>
          <div className="text-sm font-bold text-cyan-700">
            {stats.activeSpyNetworksCount} {tr('מדינות', 'states')}
          </div>
        </div>
        <div>
          <div className="text-[11px] text-slate-500">
            {tr('בונוס הצלחת סייבר', 'Cyber Success Bonus')}
          </div>
          <div className="text-sm font-bold text-emerald-700">+{stats.spySuccessBonusPct}%</div>
        </div>
      </div>

      {/* Target Nation Picker */}
      <div>
        <div className="text-xs font-bold text-slate-700 mb-1.5">
          {tr('יעד למבצעי ריגול וסייבר', 'Target for Intelligence & Cyber Ops')}
        </div>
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
              {getNationName(n.id, n.nameHe, lang)} {n.spyNetworkPlanted ? '●' : ''}
            </button>
          ))}
        </div>
      </div>

      {isTargetForeign && (
        <div className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 flex items-center justify-between text-xs">
          <div>
            <span className="text-slate-500">{tr('יעד נבחר: ', 'Target: ')}</span>
            <span className="font-bold text-slate-900">
              {getNationName(selectedNation.id, selectedNation.nameHe, lang)}
            </span>
          </div>
          <div className="flex items-center gap-3 tabular-nums">
            <span className="text-cyan-700 font-semibold">
              {tr('סייבר', 'Cyber')} {selectedNation.cyberDefense}
            </span>
            <span
              className={`text-[11px] font-bold ${
                selectedNation.spyNetworkPlanted ? 'text-violet-700' : 'text-slate-500'
              }`}
            >
              {selectedNation.spyNetworkPlanted
                ? tr('רשת פעילה', 'Network Active')
                : tr('ללא רשת', 'No Network')}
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
              className={`w-full text-start p-2.5 rounded-xl border cursor-pointer ${
                enabled
                  ? 'bg-white border-slate-200 hover:border-violet-400 hover:bg-violet-50/40 shadow-xs'
                  : 'bg-slate-100 border-slate-200 opacity-60 cursor-not-allowed'
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-0.5">
                <div className="flex items-center gap-2">
                  <Icon className={`w-4 h-4 shrink-0 ${op.accent}`} />
                  <span className="text-xs font-bold text-slate-900">
                    {lang === 'en' ? op.titleEn : op.titleHe}
                  </span>
                </div>
                <span className="text-[11px] font-mono font-bold text-amber-700 bg-amber-50 border border-amber-200 px-1.5 py-0.5 rounded tabular-nums shrink-0">
                  {op.money} {tr('מיל׳ ₪', 'M ILS')}
                </span>
              </div>
              <p className="text-[11px] text-slate-600 leading-relaxed">
                {lang === 'en' ? op.descEn : op.descHe}
              </p>
              <div className="mt-1 flex items-center justify-between text-[10px]">
                <span className="text-violet-700 font-semibold">
                  {lang === 'en' ? op.effectTagEn : op.effectTagHe}
                </span>
                {op.alreadyDone && (
                  <span className="text-emerald-700 font-bold">
                    {tr('רשת כבר מושתלת ביעד', 'Network already active')}
                  </span>
                )}
                {targetMissing && (
                  <span className="text-rose-700 font-bold">
                    {tr('בחר מדינת יעד זרה למעלה', 'Select a foreign target above')}
                  </span>
                )}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
