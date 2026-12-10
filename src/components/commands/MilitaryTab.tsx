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
import { useLanguage } from '../../i18n/LanguageContext';
import { getNationName, localizeEngineText } from '../../i18n/locale';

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

const MATCHUP_OUTLOOK_EN: Record<string, string> = {
  'יתרון מובהק': 'Clear Advantage',
  שקול: 'Even Matchup',
  'נחיתות מול המגינים': 'Defender Advantage',
};

const MATCHUP_STRINGS_EN: Record<string, string> = {
  'נדרשות לפחות 2 טייסות קרב': 'Requires at least 2 fighter squadrons',
  'דורש טכנולוגיית ל״א / סייבר או 4 טייסות': 'Requires EW / Cyber tech or 4 squadrons',
  'דורש 3 טייסות ו-2 סוללות טילים': 'Requires 3 squadrons & 2 missile batteries',
  'דורש לפחות 2 סוללות טילים': 'Requires at least 2 missile batteries',
  'דורש 6 טייסות או סייבר קוונטי / ל״א': 'Requires 6 squadrons or Quantum Cyber / EW',
  'דורש 2 חטיבות פנויות או רמת ביון 4 / כטב״מים':
    'Requires 2 available brigades or Intel Lv.4 / UAV tech',
  'דורש רמת סייבר 3 או סייבר קוונטי': 'Requires Cyber Defense Lv.3 or Quantum Cyber',
  'דורש לפחות 3 חטיבות פנויות (מעבר לחיל־המצב)':
    'Requires at least 3 available brigades (beyond garrisons)',
  'יעד מרוחק דורש 8 טייסות או עליונות חמקנית':
    'Distant target requires 8 squadrons or Stealth Air Superiority',
  'סינרגיה פעילה (ל״א): -65% אבדות ו-+35% נזק':
    'Active Synergy (EW): -65% losses & +35% strike damage',
  'סינרגיה פעילה (קומנדו): תקיפה משלימה':
    'Active Synergy (Commando): complementary strike',
  'סינרגיה פעילה: ל״א + תקיפה אווירית': 'Active Synergy: EW + Air Strike',
  'סינרגיית סגר + תודעה: -25% התנגדות לכיבוש':
    'Blockade + Info Op Synergy: -25% occupation resistance',
  'סינרגיית סייבר + טילים: עקיפת 50% מהביצורים':
    'Cyber + Missiles Synergy: bypasses 50% fortifications',
  'סינרגיית קומנדו + אוויר: x1.5 שלל כספי ומו״פ':
    'Commando + Air Synergy: 1.5x treasury & R&D yield',
  'סינרגיית סייבר + טילים פעילה': 'Active Synergy: Cyber + Missiles',
  'תווך תת־קרקעי (-35% לתקיפת אוויר/טילים; קומנדו וסייבר עדיפים)':
    'Underground Terrain (-35% air/missile effectiveness; Commando & Cyber favored)',
  'יתרון תווך: לוחמת קומנדו/סייבר עוקפת מנהרות (+15%)':
    'Terrain Advantage: Commando/Cyber bypasses tunnels (+15%)',
  'בונקרים עמוקים (-28% לתקיפה רגילה; חמקנות/EMP/סייבר עוקפים)':
    'Deep Bunkers (-28% conventional strikes; Stealth/EMP/Cyber bypass)',
  'מתאר חדירת עומק (+12% מול בונקרים)': 'Deep Penetration Profile (+12% vs. bunkers)',
};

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
  const { lang, tr } = useLanguage();
  const munitionsPct = Math.min(
    100,
    Math.round((israel.munitionsStock / Math.max(1, israel.munitionsMaxCapacity)) * 100)
  );
  const isOverdraft = israel.munitionsUsedThisMonth > israel.munitionsMaxCapacity;

  const translateMatchupNote = (s?: string) => {
    if (!s || lang === 'he') return s;
    return MATCHUP_STRINGS_EN[s] ?? s;
  };

  if (!isTargetForeign) {
    return (
      <div className="space-y-3">
        <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-2 tabular-nums">
          <div className="flex items-center justify-between text-xs font-bold text-slate-800">
            <span className="flex items-center gap-1.5">
              <Package className="w-3.5 h-3.5 text-amber-600" />
              {tr('מלאי חימוש וגיחות חודשי', 'Monthly Munitions & Sorties')}
            </span>
            <span>
              {israel.munitionsStock}/{israel.munitionsMaxCapacity} (
              {tr(`ייצור +${israel.monthlyMunitionsProduction}/חודש`, `+${israel.monthlyMunitionsProduction}/mo output`)})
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
          <div className="text-sm font-bold text-slate-900">
            {tr('בחר יעד צבאי למבצע', 'Select Operational Target')}
          </div>
          <p className="text-xs text-slate-600">
            {tr(
              'פעולות ממומנות מתקציב המדינה וממלאי החימוש החודשי, ותוצאתן נקבעת לפי טכנולוגיה, סינרגיות כוחות ויחסי הכוחות. בחר מדינת יעד:',
              'Operations draw from the national treasury and monthly munitions stock, weighted by technology, combined-arms synergies, and terrain. Choose a target:'
            )}
          </p>
          <div className="grid grid-cols-2 gap-2">
            {foreignTargets.map((n) => (
              <button
                key={n.id}
                type="button"
                onClick={() => onSelectNation(n.id)}
                className="flex items-center justify-between px-2.5 py-2 rounded-lg bg-white hover:bg-rose-50 border border-slate-200 hover:border-rose-300 text-xs text-start cursor-pointer shadow-xs"
              >
                <span className="font-semibold text-slate-800 truncate">
                  {getNationName(n.id, n.nameHe, lang)}
                </span>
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
    titleEn: string;
    descHe: string;
    descEn: string;
    icon: React.ComponentType<{ className?: string }>;
    accent: string;
  }[] = [
    {
      type: 'AIR_STRIKE',
      titleHe: 'תקיפה אווירית מדויקת (חיל האוויר מול סוללות נ״מ)',
      titleEn: 'Precision Air Strike (Air Squadrons vs. Air Defense)',
      descHe:
        'טייסות התקיפה מול מערכי הנ״מ. שילוב עם ל״א באותו חודש מעניק -65% אבדות ו-+35% נזק.',
      descEn:
        'Strike squadrons vs. air defenses. Pairing with EW in the same month grants -65% losses and +35% damage.',
      icon: Plane,
      accent: 'text-sky-600',
    },
    {
      type: 'ELECTRONIC_WARFARE',
      titleHe: 'לוחמה אלקטרונית ושיבוש מכ״מים (ל״א)',
      titleEn: 'Electronic Warfare & Radar Jamming (EW)',
      descHe: 'משתקת הגנה אווירית ל-2 חודשים ומכינה סינרגיה יעילה לתקיפה האווירית.',
      descEn: 'Suppresses radar & air defense for 2 months and primes synergy for air strikes.',
      icon: Radio,
      accent: 'text-indigo-600',
    },
    {
      type: 'NAVAL_BLOCKADE',
      titleHe: 'הטלת סגר ימי ואווירי',
      titleEn: 'Naval & Air Blockade',
      descHe: 'מקצץ 60% מהתעצמות האויב. בשילוב מבצע תודעה מפחית 25% מהתנגדות הכיבוש.',
      descEn: 'Cuts adversary buildup by 60%. Combined with an Info Op, lowers resistance by 25%.',
      icon: Anchor,
      accent: 'text-blue-600',
    },
    {
      type: 'MISSILE_BARRAGE',
      titleHe: 'מטח טילים מדויקים מול ביצורים',
      titleEn: 'Precision Missile Barrage vs. Fortifications',
      descHe: 'פורץ ביצורים ושוחק הגנות. בשילוב סייבר קרבי עוקף 50% ממערך הביצורים.',
      descEn: 'Breaches fortifications and degrades defenses. Paired with Cyber, bypasses 50% forts.',
      icon: Flame,
      accent: 'text-amber-600',
    },
    {
      type: 'EMP_STRIKE',
      titleHe: 'תקיפת EMP ושיתוק רשתות',
      titleEn: 'EMP & Grid Disruption Strike',
      descHe:
        'משבית חשמל, מכ״ם וסייבר אויב במקביל ומפחית 18 נק׳ הגנה (ופוגע בשעון האיום באיראן).',
      descEn:
        'Disrupts power, radar, and cyber grids simultaneously (-18 defense; slows Iran threat clock).',
      icon: Zap,
      accent: 'text-fuchsia-600',
    },
    {
      type: 'COMMANDO_RAID',
      titleHe: 'פשיטת קומנדו וסיכול ממוקד',
      titleEn: 'Special Forces Commando Raid',
      descHe: 'מניב מחקר ושלל כספי. בשילוב תקיפה אווירית באותו חודש מכפיל את השלל פי 1.5.',
      descEn: 'Yields intelligence R&D and funds. Paired with Air Strike, yields 1.5x rewards.',
      icon: Crosshair,
      accent: 'text-emerald-600',
    },
    {
      type: 'CYBER_ATTACK',
      titleHe: 'חדירת סייבר קרבית לפיקוד ושליטה',
      titleEn: 'Combat Cyber Command Strike',
      descHe: 'משבשת מערכות פו״ש ל-2 חודשים, משפרת מודיעין ומכינה את השטח למטח טילים.',
      descEn: 'Disrupts C2 networks for 2 months, boosts clarity, and primes missile barrages.',
      icon: ShieldAlert,
      accent: 'text-cyan-600',
    },
    {
      type: 'GROUND_INVASION',
      titleHe: 'פלישה קרקעית וכיבוש מלא',
      titleEn: 'Combined Ground Operation & Stabilization',
      descHe: isAdjacent
        ? `תמרון משולב (${stats.availableBrigades} חטיבות פנויות) להכנעת היעד וניהולו.`
        : 'מבצע משולב מרוחק להכנעה ונטילת שליטה אסטרטגית על היעד.',
      descEn: isAdjacent
        ? `Combined maneuver (${stats.availableBrigades} available brigades) to secure the territory.`
        : 'Long-range joint operation to secure strategic control over a distant target.',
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
            {tr('חימוש:', 'Munitions:')} {israel.munitionsStock}/{israel.munitionsMaxCapacity} (
            {tr(`נוצל החודש: ${israel.munitionsUsedThisMonth}`, `used: ${israel.munitionsUsedThisMonth}`)})
          </span>
          <span className="text-slate-600">
            {tr('חטיבות פנויות:', 'Available Brigades:')} {stats.availableBrigades}
          </span>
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
            {tr(
              `חריגה ממלאי החימוש — פתיחת מאגרי חירום תגרור היטל עלות (${stats.projectedOverdraftSurcharge} מיל׳ ₪) בסוף החודש.`,
              `Munitions capacity exceeded — emergency reserves incur a ${stats.projectedOverdraftSurcharge}M ILS surcharge at month end.`
            )}
          </div>
        )}
        {stats.activeCombosThisMonth.length > 0 && (
          <div className="flex items-center gap-1.5 text-[11px] font-bold text-emerald-700">
            <Sparkles className="w-3.5 h-3.5 shrink-0" />
            <span>
              {tr('סינרגיות חודשיות פעילות:', 'Active Synergies:')}{' '}
              {stats.activeCombosThisMonth.map((s) => localizeEngineText(s, lang)).join(' · ')}
            </span>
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
            {getNationName(n.id, n.nameHe, lang)}
          </button>
        ))}
      </div>

      {/* Selected Target Tactical Card with Fog of War */}
      <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <div className="text-[11px] text-slate-500 tabular-nums">
              {tr('יעד נבחר · בהירות מודיעין', 'Target · Intel Clarity')} {clarity}%{' '}
              {clarity < 80 ? tr('(הערכת טווח)', '(estimated)') : tr('(מדויק)', '(exact)')}
              {selectedNation.terrainType === 'UNDERGROUND'
                ? tr(' · תווך תת־קרקעי', ' · Underground Tunnels')
                : selectedNation.terrainType === 'DEEP_BUNKERS'
                  ? tr(' · בונקרים עמוקים', ' · Deep Bunkers')
                  : ''}
            </div>
            <div className="text-base font-extrabold text-slate-900">
              {getNationName(selectedNation.id, selectedNation.nameHe, lang)}
            </div>
          </div>
          <div className="text-end tabular-nums">
            <div className="text-[11px] text-slate-500">
              {tr('מאזן פלישה משוקלל', 'Weighted Ground Balance')}
            </div>
            <div className="text-xs font-bold text-blue-700">
              {tr('ישראל', 'Israel')} {groundMatchup.attackerPower} {tr('מול', 'vs.')}{' '}
              {clarity >= 80
                ? groundMatchup.defenderPower
                : formatIntelRange(groundMatchup.defenderPower, clarity)}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-4 gap-1.5 text-center tabular-nums text-[11px]">
          <div className="bg-white border border-slate-200 rounded-lg py-1">
            <span className="text-slate-500 block">{tr('צבא', 'Military')}</span>
            <span className="font-bold text-rose-700">
              {formatIntelRange(selectedNation.militaryPower, clarity)}
            </span>
          </div>
          <div className="bg-white border border-slate-200 rounded-lg py-1">
            <span className="text-slate-500 block">{tr('סוללות נ״מ', 'Air Def.')}</span>
            <span className="font-bold text-amber-700">
              {formatIntelRange(selectedNation.airDefense, clarity)}
            </span>
          </div>
          <div className="bg-white border border-slate-200 rounded-lg py-1">
            <span className="text-slate-500 block">{tr('סייבר', 'Cyber')}</span>
            <span className="font-bold text-cyan-700">
              {formatIntelRange(selectedNation.cyberDefense, clarity)}
            </span>
          </div>
          <div className="bg-white border border-slate-200 rounded-lg py-1">
            <span className="text-slate-500 block">{tr('ביצור', 'Forts')}</span>
            <span className="font-bold text-slate-800">
              {clarity >= 80
                ? `${tr('רמה', 'Lv.')} ${selectedNation.fortificationLevel}`
                : `~${selectedNation.fortificationLevel}`}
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
              <span className="text-violet-700">
                • {tr('רשת ריגול (+18% עוצמה)', 'Spy Network (+18% power)')}
              </span>
            )}
            {selectedNation.electronicJammedTurnsLeft > 0 && (
              <span className="text-indigo-700">
                • {tr('שיתוק ל״א', 'EW Jammed')} ({selectedNation.electronicJammedTurnsLeft}{' '}
                {tr('חודשים', 'mo')})
              </span>
            )}
            {selectedNation.blockadedTurnsLeft > 0 && (
              <span className="text-blue-700">
                • {tr('סגר ימי', 'Blockaded')} ({selectedNation.blockadedTurnsLeft}{' '}
                {tr('חודשים', 'mo')})
              </span>
            )}
            {selectedNation.cyberDisruptedTurnsLeft > 0 && (
              <span className="text-cyan-700">
                • {tr('שיבוש סייבר', 'Cyber Disrupted')} ({selectedNation.cyberDisruptedTurnsLeft}{' '}
                {tr('חודשים', 'mo')})
              </span>
            )}
            {selectedNation.sanctionedTurnsLeft > 0 && (
              <span className="text-amber-700">
                • {tr('אמברגו', 'Embargoed')} ({selectedNation.sanctionedTurnsLeft}{' '}
                {tr('חודשים', 'mo')})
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

          const outlookDisplay =
            lang === 'en'
              ? MATCHUP_OUTLOOK_EN[matchup.outlookHe] ?? matchup.outlookHe
              : matchup.outlookHe;

          return (
            <button
              key={op.type}
              type="button"
              onClick={() => onAttack(selectedNation.id, op.type)}
              disabled={!enabled}
              title={
                matchup.costMultiplier > 1
                  ? tr(
                      `התייקרות זמנית (x${matchup.costMultiplier}) עקב שימוש רצוף — מנוחה של חודש תאפס את העלות`,
                      `Temporary adaptation cost (x${matchup.costMultiplier}) from consecutive use — resting 1 month resets cost`
                    )
                  : undefined
              }
              className={`w-full text-start p-2.5 rounded-xl border cursor-pointer ${
                enabled
                  ? 'bg-white border-slate-200 hover:border-rose-400 hover:bg-rose-50/40 shadow-xs'
                  : 'bg-slate-100 border-slate-200 opacity-60 cursor-not-allowed'
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-1">
                <div className="flex items-center gap-2 min-w-0">
                  <Icon className={`w-4 h-4 shrink-0 ${op.accent}`} />
                  <span className="text-xs font-bold text-slate-900 truncate">
                    {lang === 'en' ? op.titleEn : op.titleHe}
                  </span>
                </div>
                <span className="text-[11px] font-mono font-bold text-slate-700 bg-slate-100 border border-slate-200 px-1.5 py-0.5 rounded tabular-nums shrink-0">
                  {matchup.money} {tr('מיל׳ ₪', 'M ILS')}
                  {matchup.munitionsCost > 0
                    ? ` · ${matchup.munitionsCost} ${tr('חימוש', 'mun')}`
                    : ''}
                  {matchup.costMultiplier > 1 ? ` (x${matchup.costMultiplier})` : ''}
                </span>
              </div>
              <p className="text-[11px] text-slate-600 leading-relaxed">
                {lang === 'en' ? op.descEn : op.descHe}
              </p>
              {matchup.comboActiveHe && (
                <div className="mt-1 text-[10.5px] font-bold text-emerald-700">
                  {translateMatchupNote(matchup.comboActiveHe)}
                </div>
              )}
              {matchup.terrainNoteHe && (
                <div className="mt-1 text-[10.5px] font-bold text-amber-800">
                  {translateMatchupNote(matchup.terrainNoteHe)}
                </div>
              )}
              <div className="mt-1.5 flex flex-wrap items-center justify-between gap-1.5 text-[10.5px] tabular-nums">
                <div className="flex items-center gap-1.5">
                  <span className="font-bold text-slate-700">
                    {tr('תוקף', 'Offense')} {matchup.attackerPower} {tr('מול', 'vs.')}{' '}
                    {clarity >= 80
                      ? matchup.defenderPower
                      : formatIntelRange(matchup.defenderPower, clarity)}
                  </span>
                  <span className={`px-1.5 py-0.5 rounded border font-bold ${outlookColor}`}>
                    {outlookDisplay}
                  </span>
                </div>
                {!matchup.requirementMet ? (
                  <span className="text-rose-700 font-bold">
                    {translateMatchupNote(matchup.requirementTextHe)}
                  </span>
                ) : !hasBudget ? (
                  <span className="text-rose-700 font-bold">
                    {tr('תקציב חימוש חסר', 'Insufficient Treasury')}
                  </span>
                ) : null}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
