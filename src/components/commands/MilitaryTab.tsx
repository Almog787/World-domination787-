import React from 'react';
import {
  Plane,
  Radio,
  Anchor,
  Flame,
  Zap,
  Crosshair,
  ShieldAlert,
  Flag,
  Package,
  Sparkles,
} from 'lucide-react';
import { AttackType, IsraelState, Nation } from '../../types/game';
import {
  DerivedIsraelStats,
  evaluateAttackMatchup,
  formatIntelRange,
  isNationAdjacentToControlled,
} from '../../engine/gameEngine';

interface MilitaryTabProps {
  israel: IsraelState;
  nations: Nation[];
  foreignTargets: Nation[];
  selectedNation: Nation;
  isTargetForeign: boolean;
  stats: DerivedIsraelStats;
  onSelectNation: (nationId: string) => void;
  onAttack: (targetNationId: string, attackType: AttackType) => void;
}

export const MilitaryTab: React.FC<MilitaryTabProps> = ({
  israel,
  nations,
  foreignTargets,
  selectedNation,
  isTargetForeign,
  stats,
  onSelectNation,
  onAttack,
}) => {
  const munitionsPct = Math.min(
    100,
    Math.round((israel.munitionsStock / Math.max(1, israel.munitionsMaxCapacity)) * 100)
  );
  const isOverdraft = israel.munitionsUsedThisMonth > israel.munitionsMaxCapacity;

  if (!isTargetForeign) {
    return (
      <div className="space-y-3">
        <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-2 tabular-nums">
          <div className="flex items-center justify-between text-xs font-bold text-slate-800">
            <span className="flex items-center gap-1.5">
              <Package className="w-3.5 h-3.5 text-amber-600" />
              מלאי חימוש וגיחות חודשי
            </span>
            <span>
              {israel.munitionsStock}/{israel.munitionsMaxCapacity} (ייצור +{israel.monthlyMunitionsProduction}/חודש)
            </span>
          </div>
          <div className="h-2 bg-slate-200 rounded-full overflow-hidden">
            <div
              className={`h-full transition-all duration-200 ${
                isOverdraft ? 'bg-rose-600' : munitionsPct < 35 ? 'bg-amber-500' : 'bg-sky-600'
              }`}
              style={{ width: `${munitionsPct}%` }}
            />
          </div>
        </div>

        <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-2.5">
          <div className="text-sm font-bold text-slate-900">בחר יעד צבאי לתקיפה</div>
          <p className="text-xs text-slate-600">
            תקיפות ממומנות מתקציב המדינה וממלאי החימוש החודשי, ותוצאתן נקבעת לפי טכנולוגיה, סינרגיות כוחות ויחסי הכוחות. בחר מדינת יעד:
          </p>
          <div className="grid grid-cols-2 gap-2">
            {foreignTargets.map((n) => (
              <button
                key={n.id}
                type="button"
                onClick={() => onSelectNation(n.id)}
                className="flex items-center justify-between px-2.5 py-2 rounded-lg bg-white hover:bg-rose-50 border border-slate-200 hover:border-rose-300 text-xs text-right cursor-pointer shadow-xs"
              >
                <span className="font-semibold text-slate-800 truncate">{n.nameHe}</span>
                <span className="text-[11px] text-rose-700 font-mono font-bold tabular-nums">
                  {formatIntelRange(n.militaryPower, n.intelClarityPct ?? 45)}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  const isAdjacent = isNationAdjacentToControlled(selectedNation.id, nations);
  const groundMatchup = evaluateAttackMatchup(
    israel,
    selectedNation,
    stats,
    'GROUND_INVASION',
    isAdjacent
  );
  const clarity = selectedNation.intelClarityPct ?? 45;

  const operationsMeta: {
    type: AttackType;
    titleHe: string;
    descHe: string;
    icon: React.ComponentType<{ className?: string }>;
    accent: string;
  }[] = [
    {
      type: 'AIR_STRIKE',
      titleHe: 'תקיפה אווירית מדויקת (חיל האוויר מול סוללות נ״מ)',
      descHe: 'טייסות התקיפה מול מערכי הנ״מ. שילוב עם ל״א באותו חודש מעניק -65% אבדות ו-+35% נזק.',
      icon: Plane,
      accent: 'text-sky-600',
    },
    {
      type: 'ELECTRONIC_WARFARE',
      titleHe: 'לוחמה אלקטרונית ושיבוש מכ״מים (ל״א)',
      descHe: 'משתקת הגנה אווירית ל-2 חודשים ומכינה סינרגיה קטלנית לתקיפה האווירית.',
      icon: Radio,
      accent: 'text-indigo-600',
    },
    {
      type: 'NAVAL_BLOCKADE',
      titleHe: 'הטלת סגר ימי ואווירי',
      descHe: 'מקצץ 60% מהתעצמות האויב. בשילוב מבצע תודעה מפחית 25% מהתנגדות הכיבוש.',
      icon: Anchor,
      accent: 'text-blue-600',
    },
    {
      type: 'MISSILE_BARRAGE',
      titleHe: 'מטח טילים מדויקים מול ביצורים',
      descHe: 'פורץ ביצורים ושוחק הגנות. בשילוב סייבר קרבי עוקף 50% ממערך הביצורים.',
      icon: Flame,
      accent: 'text-amber-600',
    },
    {
      type: 'EMP_STRIKE',
      titleHe: 'תקיפת EMP ושיתוק רשתות',
      descHe: 'משבית חשמל, מכ״ם וסייבר אויב במקביל ומפחית 18 נק׳ הגנה (ופוגע בשעון האיום באיראן).',
      icon: Zap,
      accent: 'text-fuchsia-600',
    },
    {
      type: 'COMMANDO_RAID',
      titleHe: 'פשיטת קומנדו וסיכול ממוקד',
      descHe: 'מניב מחקר ושלל כספי. בשילוב תקיפה אווירית באותו חודש מכפיל את השלל פי 1.5.',
      icon: Crosshair,
      accent: 'text-emerald-600',
    },
    {
      type: 'CYBER_ATTACK',
      titleHe: 'חדירת סייבר קרבית לפיקוד ושליטה',
      descHe: 'משבשת מערכות פו״ש ל-2 חודשים, משפרת מודיעין ומכינה את השטח למטח טילים.',
      icon: ShieldAlert,
      accent: 'text-cyan-600',
    },
    {
      type: 'GROUND_INVASION',
      titleHe: 'פלישה קרקעית וכיבוש מלא',
      descHe: isAdjacent
        ? `תמרון משולב (${stats.availableBrigades} חטיבות פנויות) לכיבוש הטריטוריה.`
        : 'מבצע משולב מרוחק להכנעה וסיפוח של היעד לשליטת ישראל.',
      icon: Flag,
      accent: 'text-rose-600',
    },
  ];

  return (
    <div className="space-y-3">
      {/* Munitions & Combined Arms Status Strip */}
      <div className="bg-slate-50 border border-slate-200 rounded-xl p-2.5 space-y-1.5 tabular-nums">
        <div className="flex items-center justify-between text-[11px] font-bold text-slate-800">
          <span className="flex items-center gap-1.5">
            <Package className="w-3.5 h-3.5 text-amber-600" />
            חימוש: {israel.munitionsStock}/{israel.munitionsMaxCapacity} (נוצל החודש: {israel.munitionsUsedThisMonth})
          </span>
          <span className="text-slate-600">חטיבות פנויות: {stats.availableBrigades}</span>
        </div>
        <div className="h-1.5 bg-slate-200 rounded-full overflow-hidden">
          <div
            className={`h-full transition-all duration-200 ${
              isOverdraft ? 'bg-rose-600' : munitionsPct < 35 ? 'bg-amber-500' : 'bg-sky-600'
            }`}
            style={{ width: `${munitionsPct}%` }}
          />
        </div>
        {isOverdraft && (
          <div className="text-[11px] font-semibold text-rose-700">
            חריגה ממלאי החימוש — פתיחת מאגרי חירום תגרור היטל עלות ({stats.projectedOverdraftSurcharge} מיל׳ ₪) בסוף החודש.
          </div>
        )}
        {stats.activeCombosThisMonth.length > 0 && (
          <div className="flex items-center gap-1.5 text-[11px] font-bold text-emerald-700">
            <Sparkles className="w-3.5 h-3.5 shrink-0" />
            <span>סינרגיות חודשיות פעילות: {stats.activeCombosThisMonth.join(' · ')}</span>
          </div>
        )}
      </div>

      {/* Nation quick selector */}
      <div className="flex flex-wrap gap-1.5">
        {foreignTargets.map((n) => (
          <button
            key={n.id}
            type="button"
            onClick={() => onSelectNation(n.id)}
            className={`px-2 py-1 rounded-md text-[11px] font-semibold border cursor-pointer ${
              n.id === selectedNation.id
                ? 'bg-rose-600 border-rose-700 text-white shadow-xs'
                : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100'
            }`}
          >
            {n.nameHe}
          </button>
        ))}
      </div>

      {/* Selected Target Tactical Card with Fog of War */}
      <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <div className="text-[11px] text-slate-500 tabular-nums">
              יעד נבחר · בהירות מודיעין {clarity}% {clarity < 80 ? '(הערכת טווח)' : '(מדויק)'}
              {selectedNation.terrainType === 'UNDERGROUND'
                ? ' · תווך תת־קרקעי'
                : selectedNation.terrainType === 'DEEP_BUNKERS'
                  ? ' · בונקרים עמוקים'
                  : ''}
            </div>
            <div className="text-base font-extrabold text-slate-900">{selectedNation.nameHe}</div>
          </div>
          <div className="text-left tabular-nums">
            <div className="text-[11px] text-slate-500">מאזן פלישה משוקלל</div>
            <div className="text-xs font-bold text-blue-700">
              ישראל {groundMatchup.attackerPower} מול{' '}
              {clarity >= 80
                ? groundMatchup.defenderPower
                : formatIntelRange(groundMatchup.defenderPower, clarity)}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-4 gap-1.5 text-center tabular-nums text-[11px]">
          <div className="bg-white border border-slate-200 rounded-lg py-1">
            <span className="text-slate-500 block">צבא</span>
            <span className="font-bold text-rose-700">
              {formatIntelRange(selectedNation.militaryPower, clarity)}
            </span>
          </div>
          <div className="bg-white border border-slate-200 rounded-lg py-1">
            <span className="text-slate-500 block">סוללות נ״מ</span>
            <span className="font-bold text-amber-700">
              {formatIntelRange(selectedNation.airDefense, clarity)}
            </span>
          </div>
          <div className="bg-white border border-slate-200 rounded-lg py-1">
            <span className="text-slate-500 block">סייבר</span>
            <span className="font-bold text-cyan-700">
              {formatIntelRange(selectedNation.cyberDefense, clarity)}
            </span>
          </div>
          <div className="bg-white border border-slate-200 rounded-lg py-1">
            <span className="text-slate-500 block">ביצור</span>
            <span className="font-bold text-slate-800">
              {clarity >= 80 ? `רמה ${selectedNation.fortificationLevel}` : `~${selectedNation.fortificationLevel}`}
            </span>
          </div>
        </div>

        {(selectedNation.electronicJammedTurnsLeft > 0 ||
          selectedNation.blockadedTurnsLeft > 0 ||
          selectedNation.cyberDisruptedTurnsLeft > 0 ||
          selectedNation.sanctionedTurnsLeft > 0 ||
          selectedNation.spyNetworkPlanted) && (
          <div className="flex flex-wrap gap-2 pt-0.5 text-[10.5px] font-bold text-slate-700">
            {selectedNation.spyNetworkPlanted && (
              <span className="text-violet-700">• רשת ריגול (+18% עוצמה)</span>
            )}
            {selectedNation.electronicJammedTurnsLeft > 0 && (
              <span className="text-indigo-700">
                • שיתוק ל״א ({selectedNation.electronicJammedTurnsLeft} חודשים)
              </span>
            )}
            {selectedNation.blockadedTurnsLeft > 0 && (
              <span className="text-blue-700">
                • סגר ימי ({selectedNation.blockadedTurnsLeft} חודשים)
              </span>
            )}
            {selectedNation.cyberDisruptedTurnsLeft > 0 && (
              <span className="text-cyan-700">
                • שיבוש סייבר ({selectedNation.cyberDisruptedTurnsLeft} חודשים)
              </span>
            )}
            {selectedNation.sanctionedTurnsLeft > 0 && (
              <span className="text-amber-700">
                • אמברגו ({selectedNation.sanctionedTurnsLeft} חודשים)
              </span>
            )}
          </div>
        )}
      </div>

      {/* 8 Military Attack Capabilities */}
      <div className="space-y-2">
        {operationsMeta.map((op) => {
          const Icon = op.icon;
          const matchup = evaluateAttackMatchup(
            israel,
            selectedNation,
            stats,
            op.type,
            isAdjacent
          );
          const hasBudget = israel.treasury >= matchup.money;
          const enabled = matchup.requirementMet && hasBudget;
          const outlookColor =
            matchup.ratio >= 1.15
              ? 'text-emerald-700 bg-emerald-50 border-emerald-200'
              : matchup.ratio >= 0.8
                ? 'text-amber-700 bg-amber-50 border-amber-200'
                : 'text-rose-700 bg-rose-50 border-rose-200';

          return (
            <button
              key={op.type}
              type="button"
              onClick={() => onAttack(selectedNation.id, op.type)}
              disabled={!enabled}
              title={
                matchup.costMultiplier > 1
                  ? `התייקרות זמנית (x${matchup.costMultiplier}) עקב שימוש רצוף — מנוחה של חודש תאפס את העלות`
                  : undefined
              }
              className={`w-full text-right p-2.5 rounded-xl border cursor-pointer ${
                enabled
                  ? 'bg-white border-slate-200 hover:border-rose-400 hover:bg-rose-50/40 shadow-xs'
                  : 'bg-slate-100 border-slate-200 opacity-60 cursor-not-allowed'
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-1">
                <div className="flex items-center gap-2 min-w-0">
                  <Icon className={`w-4 h-4 shrink-0 ${op.accent}`} />
                  <span className="text-xs font-bold text-slate-900 truncate">{op.titleHe}</span>
                </div>
                <span className="text-[11px] font-mono font-bold text-slate-700 bg-slate-100 border border-slate-200 px-1.5 py-0.5 rounded tabular-nums shrink-0">
                  {matchup.money} מיל׳ ₪
                  {matchup.munitionsCost > 0 ? ` · ${matchup.munitionsCost} חימוש` : ''}
                  {matchup.costMultiplier > 1 ? ` (x${matchup.costMultiplier})` : ''}
                </span>
              </div>
              <p className="text-[11px] text-slate-600 leading-relaxed">{op.descHe}</p>
              {matchup.comboActiveHe && (
                <div className="mt-1 text-[10.5px] font-bold text-emerald-700">
                  {matchup.comboActiveHe}
                </div>
              )}
              {matchup.terrainNoteHe && (
                <div className="mt-1 text-[10.5px] font-bold text-amber-800">
                  {matchup.terrainNoteHe}
                </div>
              )}
              <div className="mt-1.5 flex flex-wrap items-center justify-between gap-1.5 text-[10.5px] tabular-nums">
                <div className="flex items-center gap-1.5">
                  <span className="font-bold text-slate-700">
                    תוקף {matchup.attackerPower} מול{' '}
                    {clarity >= 80
                      ? matchup.defenderPower
                      : formatIntelRange(matchup.defenderPower, clarity)}
                  </span>
                  <span className={`px-1.5 py-0.5 rounded border font-bold ${outlookColor}`}>
                    {matchup.outlookHe}
                  </span>
                </div>
                {!matchup.requirementMet ? (
                  <span className="text-rose-700 font-bold">{matchup.requirementTextHe}</span>
                ) : !hasBudget ? (
                  <span className="text-rose-700 font-bold">תקציב חימוש חסר</span>
                ) : null}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
