import React, { useState } from 'react';
import {
  Swords,
  Shield,
  Eye,
  Handshake,
  TrendingUp,
  Cpu,
  CheckCircle2,
  Lock,
  Users,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import {
  AdvisorId,
  AttackType,
  CommandTab,
  DefenseActionType,
  DiplomacyActionType,
  EconomicPolicy,
  EspionageActionType,
  GameSnapshot,
} from '../types/game';
import { INITIAL_TECH_TREE } from '../data/middleEastData';
import { DerivedIsraelStats } from '../engine/gameEngine';
import { MilitaryTab } from './commands/MilitaryTab';
import { EspionageCyberTab } from './commands/EspionageCyberTab';
import { EconomyScoreTab } from './commands/EconomyScoreTab';
import { useLanguage } from '../i18n/LanguageContext';
import {
  ADVISOR_EN,
  getNationName,
  getTechBranchLabel,
  localizeEngineText,
  TECH_EN,
} from '../i18n/locale';

interface CommandPanelProps {
  snapshot: GameSnapshot;
  stats: DerivedIsraelStats;
  activeTab: CommandTab;
  onChangeTab: (tab: CommandTab) => void;
  onSelectNation: (nationId: string) => void;
  onAttack: (targetNationId: string, attackType: AttackType) => void;
  onDefense: (action: DefenseActionType) => void;
  onEspionage: (targetNationId: string, action: EspionageActionType) => void;
  onRecruit: (unitType: 'ARMOR' | 'AIR' | 'MISSILE' | 'STABILITY') => void;
  onDiplomacy: (targetNationId: string, action: DiplomacyActionType) => void;
  onChangePolicy: (policy: EconomicPolicy) => void;
  onUpgradeEconomy: (projectId: string) => void;
  onSelectResearch: (techId: string) => void;
  onBoostResearch: () => void;
  onAssignGarrison: (territoryId: string, delta: 1 | -1) => void;
  onInvestStabilization: (territoryId: string) => void;
  onAdoptAdvisor: (advisorId: AdvisorId) => void;
}

const TABS: {
  id: CommandTab;
  labelHe: string;
  labelEn: string;
  shortcut: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'MILITARY', labelHe: 'צבא', labelEn: 'Operations', shortcut: '1', icon: Swords },
  { id: 'DEFENSE', labelHe: 'הגנה', labelEn: 'Defense', shortcut: '2', icon: Shield },
  { id: 'INTEL_CYBER', labelHe: 'ביון וסייבר', labelEn: 'Intel & Cyber', shortcut: '3', icon: Eye },
  { id: 'DIPLOMACY', labelHe: 'דיפלומטיה', labelEn: 'Diplomacy', shortcut: '4', icon: Handshake },
  { id: 'ECONOMY', labelHe: 'כלכלה', labelEn: 'Economy', shortcut: '5', icon: TrendingUp },
  { id: 'RESEARCH', labelHe: 'מו״פ', labelEn: 'R&D', shortcut: '6', icon: Cpu },
];

function translateCabinetDirective(
  advisorId: AdvisorId,
  field: 'title' | 'detail' | 'bonus',
  heText: string,
  lang: 'he' | 'en'
): string {
  if (lang === 'he') return heText;

  if (field === 'title') {
    if (heText.startsWith('תגבור אבטחה ב־')) {
      return `Reinforce Garrison in ${localizeEngineText(heText.replace('תגבור אבטחה ב־', ''), 'en')}`;
    }
    if (heText === 'רענון מאגרי חימוש והכנת סד״כ') return 'Replenish Munitions & Readiness';
    if (heText === 'דריכות רב־זירתית ושילוב זרועות') return 'Multi-Theater Combined Readiness';
    if (heText.startsWith('חשיפת מודיעין ב')) {
      return `Expand Intel Clarity in ${localizeEngineText(heText.replace('חשיפת מודיעין ב', ''), 'en')}`;
    }
    if (heText === 'הקשחת רשתות וסיכול ממוקד') return 'Network Hardening & Counter-Intel';
    if (heText === 'הזרמת נזילות ובקרת גירעון') return 'Treasury Liquidity & Deficit Control';
    if (heText.startsWith('הרחבת תקרת התוצר')) {
      return heText.replace('הרחבת תקרת התוצר (חודש ', 'Expand GDP Ceiling (Month ');
    }
    if (heText === 'בלימת שחיקת הלגיטימציה האזורית') return 'Arrest Regional Legitimacy Erosion';
    if (heText.startsWith('העמקת קשרים מול ')) {
      return `Deepen Diplomatic Ties with ${localizeEngineText(heText.replace('העמקת קשרים מול ', ''), 'en')}`;
    }
    if (heText === 'שימור קואליציית ההגנה האזורית') return 'Maintain Regional Defense Coalition';
  }

  if (field === 'detail') {
    if (advisorId === 'IDF_CHIEF') {
      if (heText.includes('ייצוב')) return 'Strengthen garrison stability in territories under Israeli control.';
      if (heText.includes('מלאי החימוש נמוך')) return 'Munitions stockpile is low — prioritize logistical replenishment this month.';
      return 'Pairing EW + Air Strikes or Cyber + Missiles preserves squadrons and boosts effectiveness.';
    }
    if (advisorId === 'MOSSAD_HEAD') {
      if (heText.includes('בהירות המודיעין')) {
        return 'Deploy intelligence networks or cyber telemetry to reveal enemy capabilities and intents.';
      }
      return 'Continuous intelligence monitoring prevents strategic surprises and fortifies cyber defense.';
    }
    if (advisorId === 'FINANCE_MINISTER') {
      if (heText.includes('היתרה בקופה')) {
        return 'Treasury reserve is low — focus on net cashflow and avoid munitions overdraft fees.';
      }
      return 'Invest in national infrastructure & trade corridors to lift the monthly S-Curve GDP ceiling.';
    }
    if (heText.includes('מדד הלגיטימציה')) {
      return 'International legitimacy is nearing the diplomatic cooling threshold — advance diplomatic outreach.';
    }
    return 'Expanding peace and trade corridors delivers reliable revenue and joint forward air-defense coverage.';
  }

  // bonus field
  if (heText.includes('+3 חימוש מיידי')) return 'Adopt: +3 munitions immediately (+4 trust)';
  if (heText.includes('+1% חוסן')) return 'Adopt: +2 munitions, +1% resilience (+4 trust)';
  if (heText.includes('+2 חימוש למאגרים')) return 'Adopt: +2 munitions reserve (+4 trust)';
  if (heText.includes('+15% בהירות')) return 'Adopt: +15% target clarity & +8 RP (+4 trust)';
  if (heText.includes('+10 נק׳ מחקר')) return 'Adopt: +10 R&D points (+4 trust)';
  if (heText.includes('+12 מיל׳')) return 'Adopt: +12M treasury reserve (+4 trust)';
  if (heText.includes('+10 מיל׳')) return 'Adopt: +10M treasury & R&D boost (+4 trust)';
  if (heText.includes('+6% לגיטימציה')) return 'Adopt: +6% legitimacy, -3 tension (+4 trust)';
  return 'Adopt: +4% legitimacy, -2 tension (+4 trust)';
}

export const CommandPanel: React.FC<CommandPanelProps> = ({
  snapshot,
  stats,
  activeTab,
  onChangeTab,
  onSelectNation,
  onAttack,
  onDefense,
  onEspionage,
  onRecruit,
  onDiplomacy,
  onChangePolicy,
  onUpgradeEconomy,
  onSelectResearch,
  onBoostResearch,
  onAssignGarrison,
  onInvestStabilization,
  onAdoptAdvisor,
}) => {
  const { lang, tr } = useLanguage();
  const [cabinetOpen, setCabinetOpen] = useState<boolean>(false);
  const { israel, nations, selectedNationId } = snapshot;
  const selectedNation = nations.find((n) => n.id === selectedNationId) || nations[0];
  const foreignTargets = nations.filter((n) => n.id !== 'israel' && n.relation !== 'CONQUERED');
  const isTargetForeign =
    selectedNation.id !== 'israel' && selectedNation.relation !== 'CONQUERED';

  const canSpend = (money: number) => israel.treasury >= money;

  const activeTech = INITIAL_TECH_TREE.find((t) => t.id === israel.activeResearchId) || null;
  const cabinetRecs = israel.activeCabinetRecommendations || [];
  const adoptedCount = (israel.adoptedAdvisorIdsThisTurn || []).length;
  const unit = tr('מיל׳ ₪', 'M ILS');

  return (
    <div className="flex flex-col h-full bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
      {/* 6 Command Tabs */}
      <div className="grid grid-cols-3 sm:grid-cols-6 border-b border-slate-200 bg-slate-50">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          const label = lang === 'en' ? tab.labelEn : tab.labelHe;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onChangeTab(tab.id)}
              title={`${label} (${tr('קיצור מקלדת:', 'Shortcut:')} ${tab.shortcut})`}
              className={`flex flex-col items-center justify-center gap-1 py-2 px-1 text-[11px] font-bold border-b-2 cursor-pointer ${
                active
                  ? 'border-sky-600 text-sky-700 bg-white'
                  : 'border-transparent text-slate-600 hover:text-slate-900 hover:bg-slate-100/80'
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{label}</span>
            </button>
          );
        })}
      </div>

      {/* Collapsible 4-Advisor War Cabinet Strip */}
      <div className="shrink-0 border-b border-slate-200 bg-slate-50/70">
        <button
          type="button"
          onClick={() => setCabinetOpen((v) => !v)}
          className="w-full px-3.5 py-2 flex items-center justify-between text-xs font-bold text-slate-800 hover:bg-slate-100 cursor-pointer"
        >
          <span className="flex items-center gap-1.5">
            <Users className="w-3.5 h-3.5 text-sky-700" />
            <span>{tr('קבינט הנהגה (4 יועצים)', 'Strategic Cabinet (4 Advisors)')}</span>
          </span>
          <span className="flex items-center gap-2 text-[11px] text-slate-600 tabular-nums">
            <span>
              {tr('אומצו החודש:', 'Adopted:')} {adoptedCount}/2
            </span>
            {cabinetOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </span>
        </button>

        {cabinetOpen && (
          <div className="px-3.5 pb-3 pt-1 grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-64 overflow-y-auto animate-tabSwap">
            {cabinetRecs.map((rec) => {
              const trust = israel.cabinetTrust?.[rec.advisorId] ?? 68;
              const disabled = rec.adopted || adoptedCount >= 2;
              return (
                <div
                  key={rec.advisorId}
                  className={`rounded-xl border p-2.5 space-y-1.5 ${
                    rec.adopted
                      ? 'bg-emerald-50/70 border-emerald-300'
                      : 'bg-white border-slate-200'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="font-extrabold text-slate-900">
                      {lang === 'en' ? ADVISOR_EN[rec.advisorId].name : rec.advisorNameHe}
                    </span>
                    <span className="font-mono font-bold text-sky-700 tabular-nums">
                      {tr('אמון', 'Trust')} {trust}%
                    </span>
                  </div>
                  <div className="text-xs font-bold text-slate-800 leading-tight">
                    {translateCabinetDirective(rec.advisorId, 'title', rec.titleHe, lang)}
                  </div>
                  <p className="text-[11px] text-slate-600 leading-snug">
                    {translateCabinetDirective(rec.advisorId, 'detail', rec.detailHe, lang)}
                  </p>
                  <div className="flex items-center justify-between gap-2 pt-1">
                    <span className="text-[10.5px] font-semibold text-emerald-700 leading-tight">
                      {translateCabinetDirective(rec.advisorId, 'bonus', rec.bonusSummaryHe, lang)}
                    </span>
                    <button
                      type="button"
                      disabled={disabled}
                      onClick={() => onAdoptAdvisor(rec.advisorId)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold whitespace-nowrap cursor-pointer ${
                        rec.adopted
                          ? 'bg-emerald-100 text-emerald-800 border border-emerald-300 cursor-default'
                          : disabled
                            ? 'bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed'
                            : 'bg-sky-600 hover:bg-sky-700 text-white shadow-xs'
                      }`}
                    >
                      {rec.adopted ? tr('אושרה', 'Adopted') : tr('אמץ הנחיה', 'Adopt')}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Smooth Tab Body */}
      <div key={activeTab} className="animate-tabSwap flex-1 overflow-y-auto p-3.5 space-y-3.5">
        {activeTab === 'MILITARY' && (
          <MilitaryTab
            israel={israel}
            nations={nations}
            foreignTargets={foreignTargets}
            selectedNation={selectedNation}
            isTargetForeign={isTargetForeign}
            stats={stats}
            onSelectNation={onSelectNation}
            onAttack={onAttack}
          />
        )}

        {activeTab === 'DEFENSE' && (
          <div className="space-y-4">
            {/* Current Force & Defense Matrix */}
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 grid grid-cols-3 gap-2 text-center tabular-nums">
              <div>
                <div className="text-[11px] text-slate-500">
                  {tr('שריון וחי״ר (פנויות)', 'Ground (Available)')}
                </div>
                <div className="text-sm font-bold text-slate-900">
                  {stats.availableBrigades}/{israel.armorBrigades} {tr('חטיבות', 'brig.')}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-500">
                  {tr('חיל האוויר', 'Air Force')}
                </div>
                <div className="text-sm font-bold text-sky-700">
                  {israel.airSquadrons} {tr('טייסות', 'sq.')}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-500">
                  {tr('טילים מדויקים', 'Missiles')}
                </div>
                <div className="text-sm font-bold text-amber-700">
                  {israel.missileBatteries} {tr('סוללות', 'bat.')}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-500">
                  {tr('הגנה אווירית', 'Air Defense')}
                </div>
                <div className="text-xs font-bold text-emerald-700">
                  {tr('רמה', 'Lv.')} {israel.airDefenseLevel}/10 ({stats.airInterceptChance}%)
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-500">
                  {tr('ביצור גבולות', 'Border Forts')}
                </div>
                <div className="text-xs font-bold text-slate-800">
                  {tr('רמה', 'Lv.')} {israel.borderDefenseLevel}/10
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-500">
                  {tr('הגנת סייבר', 'Cyber Shield')}
                </div>
                <div className="text-xs font-bold text-cyan-700">
                  {tr('רמה', 'Lv.')} {israel.cyberDefenseLevel}/10
                </div>
              </div>
            </div>
            {stats.jointDefensePartnersCount > 0 && (
              <div className="text-[11px] font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2">
                {tr(
                  `שכבת הגנה אזורית משותפת פעילה עם ${stats.jointDefensePartnersCount} מדינות שלום (+${Math.min(15, stats.jointDefensePartnersCount * 5)}% יירוט קדמי).`,
                  `Joint regional air-defense shield active with ${stats.jointDefensePartnersCount} partner nations (+${Math.min(15, stats.jointDefensePartnersCount * 5)}% forward interception).`
                )}
              </div>
            )}

            {/* Defense Systems */}
            <div className="space-y-2">
              <h4 className="text-xs font-bold text-slate-700">
                {tr('מערכי הגנה והתראה', 'Defense & Early Warning')}
              </h4>
              {[
                {
                  action: 'IRON_DOME_DEPLOY' as DefenseActionType,
                  titleHe: 'עיבוי כיפת ברזל וקלע דוד',
                  titleEn: 'Iron Dome & David’s Sling Expansion',
                  descHe: '+1 רמת הגנה אווירית ו-+2% יציבות עורף (מגביר סיכויי יירוט רקטות).',
                  descEn: '+1 Air Defense level & +2% home-front resilience.',
                  money: 16,
                },
                {
                  action: 'ARROW_LASER_GRID' as DefenseActionType,
                  titleHe: 'פריסת חץ 3 ומגן אור (לייזר)',
                  titleEn: 'Deploy Arrow 3 & Iron Beam Laser Grid',
                  descHe: '+2 רמות הגנה אווירית נגד טילים בליסטיים ו-+4% יציבות.',
                  descEn: '+2 Air Defense levels against ballistic threats & +4% resilience.',
                  money: 28,
                },
                {
                  action: 'BORDER_FORTIFY' as DefenseActionType,
                  titleHe: 'ביצור גבולות וקהילות העורף',
                  titleEn: 'Border & Perimeter Community Fortification',
                  descHe: '+1 רמת ביצור גבולות לאבטחת כלל היישובים והגבולות.',
                  descEn: '+1 Border Fortification level securing communities nationwide.',
                  money: 15,
                },
                {
                  action: 'CYBER_SHIELD' as DefenseActionType,
                  titleHe: 'שדרוג מערך הסייבר הלאומי',
                  titleEn: 'Upgrade National Cyber Shield',
                  descHe: '+1 רמת הגנת סייבר + חיזוק עוצמת ההגנה והסייבר.',
                  descEn: '+1 Cyber Defense level and stronger cyber deterrence.',
                  money: 14,
                },
                {
                  action: 'RESERVE_MOBILIZATION' as DefenseActionType,
                  titleHe: 'צו 8 — גיוס מילואים ל-2 חודשים',
                  titleEn: 'Reserve Mobilization (2 Months)',
                  descHe:
                    israel.reserveMobilizedTurns > 0
                      ? `פעיל כעת לעוד ${israel.reserveMobilizedTurns} חודשים (+25% תקיפה, +30% הגנה).`
                      : '+25% עוצמה התקפית ו-+30% עוצמת הגנה ל-2 חודשים.',
                  descEn:
                    israel.reserveMobilizedTurns > 0
                      ? `Currently active for ${israel.reserveMobilizedTurns} more months (+25% offense, +30% defense).`
                      : '+25% offensive readiness and +30% defense strength for 2 months.',
                  money: 14,
                },
              ].map((d) => {
                const enabled = canSpend(d.money);
                return (
                  <button
                    key={d.action}
                    type="button"
                    onClick={() => onDefense(d.action)}
                    disabled={!enabled}
                    className={`w-full text-start p-2.5 rounded-xl border cursor-pointer ${
                      enabled
                        ? 'bg-white border-slate-200 hover:border-sky-400 hover:bg-sky-50/40 shadow-xs'
                        : 'bg-slate-100 border-slate-200 opacity-60 cursor-not-allowed'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-0.5">
                      <span className="text-xs font-bold text-slate-900">
                        {lang === 'en' ? d.titleEn : d.titleHe}
                      </span>
                      <span className="text-[11px] font-mono font-bold text-amber-700 bg-amber-50 border border-amber-200 px-1.5 py-0.5 rounded tabular-nums shrink-0">
                        {d.money} {unit}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-600">
                      {lang === 'en' ? d.descEn : d.descHe}
                    </p>
                  </button>
                );
              })}
            </div>

            {/* Military Recruitment */}
            <div className="space-y-2">
              <h4 className="text-xs font-bold text-slate-700">
                {tr('גיוס סד״כ והצטיידות', 'Force Procurement & Resilience')}
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {[
                  {
                    unit: 'ARMOR' as const,
                    titleHe: '+2 חטיבות שריון וחי״ר',
                    titleEn: '+2 Armor & Infantry Brigades',
                    money: 14,
                  },
                  {
                    unit: 'AIR' as const,
                    titleHe: '+2 טייסות קרב ומל״טים',
                    titleEn: '+2 Air & UAV Squadrons',
                    money: 18,
                  },
                  {
                    unit: 'MISSILE' as const,
                    titleHe: '+2 סוללות טילים מדויקים',
                    titleEn: '+2 Precision Missile Batteries',
                    money: 15,
                  },
                  {
                    unit: 'STABILITY' as const,
                    titleHe: '+10% חוסן ויציבות עורף',
                    titleEn: '+10% Home-Front Resilience',
                    money: 12,
                  },
                ].map((r) => {
                  const enabled = canSpend(r.money);
                  return (
                    <button
                      key={r.unit}
                      type="button"
                      onClick={() => onRecruit(r.unit)}
                      disabled={!enabled}
                      className={`text-start p-2.5 rounded-xl border cursor-pointer ${
                        enabled
                          ? 'bg-white border-slate-200 hover:border-emerald-400 hover:bg-emerald-50/40 shadow-xs'
                          : 'bg-slate-100 border-slate-200 opacity-60 cursor-not-allowed'
                      }`}
                    >
                      <div className="text-xs font-bold text-slate-900">
                        {lang === 'en' ? r.titleEn : r.titleHe}
                      </div>
                      <div className="text-[11px] font-mono font-semibold text-amber-700 tabular-nums mt-0.5">
                        {r.money} {unit}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'INTEL_CYBER' && (
          <EspionageCyberTab
            israel={israel}
            stats={stats}
            foreignTargets={foreignTargets}
            selectedNation={selectedNation}
            isTargetForeign={isTargetForeign}
            canSpend={canSpend}
            onSelectNation={onSelectNation}
            onEspionage={onEspionage}
          />
        )}

        {activeTab === 'DIPLOMACY' && (
          <div className="space-y-3.5">
            {/* Nation quick switcher */}
            <div>
              <div className="text-xs font-bold text-slate-700 mb-2">
                {tr('בחר מדינה למגעים מדיניים', 'Select State for Diplomatic Engagement')}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {foreignTargets.map((n) => {
                  const active = n.id === selectedNation.id;
                  return (
                    <button
                      key={n.id}
                      type="button"
                      onClick={() => onSelectNation(n.id)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-semibold border cursor-pointer ${
                        active
                          ? 'bg-sky-600 border-sky-700 text-white shadow-xs'
                          : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      {getNationName(n.id, n.nameHe, lang)}
                    </button>
                  );
                })}
              </div>
            </div>

            {isTargetForeign ? (
              <div className="space-y-2">
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 flex items-center justify-between">
                  <div>
                    <div className="text-xs text-slate-500">
                      {tr('מדינה נבחרת', 'Selected Nation')}
                    </div>
                    <div className="text-sm font-bold text-slate-900">
                      {getNationName(selectedNation.id, selectedNation.nameHe, lang)}
                    </div>
                    <div className="flex flex-wrap gap-2.5 mt-1 text-[10.5px] font-bold">
                      {selectedNation.tradeCorridorActive && (
                        <span className="text-emerald-700">
                          • {tr('מסדרון סחר פעיל', 'Trade Corridor Active')}
                        </span>
                      )}
                      {selectedNation.nonAggressionTurnsLeft > 0 && (
                        <span className="text-sky-700">
                          • {tr('אי-התקפה', 'Non-Aggression')} ({selectedNation.nonAggressionTurnsLeft}{' '}
                          {tr('תורות', 'mo')})
                        </span>
                      )}
                      {selectedNation.sanctionedTurnsLeft > 0 && (
                        <span className="text-amber-700">
                          • {tr('אמברגו נשק', 'Embargo')} ({selectedNation.sanctionedTurnsLeft}{' '}
                          {tr('תורות', 'mo')})
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="text-end text-xs tabular-nums">
                    <div className="text-slate-500">{tr('מדד יחסים', 'Relation Score')}</div>
                    <div
                      className={`font-bold ${
                        selectedNation.relationScore >= 15
                          ? 'text-emerald-700'
                          : selectedNation.relationScore <= -30
                            ? 'text-rose-700'
                            : 'text-amber-700'
                      }`}
                    >
                      {selectedNation.relationScore > 0 ? '+' : ''}
                      {selectedNation.relationScore}
                    </div>
                  </div>
                </div>

                {[
                  {
                    action: 'PEACE_TREATY' as DiplomacyActionType,
                    titleHe:
                      selectedNation.relation === 'PEACE'
                        ? 'שדרוג לברית אסטרטגית (הסכם אברהם)'
                        : selectedNation.relation === 'WAR'
                          ? 'יוזמת הפסקת אש ונורמליזציה'
                          : 'חתימה על הסכם שלום וסחר',
                    titleEn:
                      selectedNation.relation === 'PEACE'
                        ? 'Upgrade to Strategic Alliance (Abraham Accords)'
                        : selectedNation.relation === 'WAR'
                          ? 'Ceasefire & Normalization Initiative'
                          : 'Sign Peace & Trade Agreement',
                    descHe:
                      'מגדיל הכנסות סחר חודשיות, משפר יחסים, מוסיף ניקוד מדיני ומונע תקיפות עוינות.',
                    descEn:
                      'Increases monthly trade revenue, strengthens ties, raises score, and halts hostilities.',
                    money: 18,
                    blocked: false,
                  },
                  {
                    action: 'NON_AGGRESSION' as DiplomacyActionType,
                    titleHe: 'הסכם אי-התקפה (4 חודשים)',
                    titleEn: 'Non-Aggression Pact (4 Months)',
                    descHe: 'מנטרל איומים צבאיים מהמדינה למשך 4 חודשים כדי להתמקד בחזית אחרת.',
                    descEn: 'Neutralizes direct hostility from this state for 4 months.',
                    money: 10,
                    blocked: false,
                  },
                  {
                    action: 'TRADE_CORRIDOR' as DiplomacyActionType,
                    titleHe: 'הסכם מסחר ומסדרון כלכלי פתוח',
                    titleEn: 'Open Trade & Economic Corridor Agreement',
                    descHe:
                      'פותח מסדרון סחר רציף המגדיל משמעותית את ההכנסה החודשית והניקוד הכלכלי (לא זמין במצב מלחמה).',
                    descEn:
                      'Establishes a continuous trade corridor boosting monthly GDP & joint defense (unavailable at war).',
                    money: 15,
                    blocked: selectedNation.relation === 'WAR' || selectedNation.tradeCorridorActive,
                  },
                  {
                    action: 'INTEL_PARTNERSHIP' as DiplomacyActionType,
                    titleHe: 'שיתוף פעולה מודיעיני וטכנולוגי',
                    titleEn: 'Intelligence & Technology Partnership',
                    descHe: 'מניב +12 נק׳ מחקר מיידית ומשפר את היחסים הדיפלומטיים.',
                    descEn: 'Grants +12 R&D points immediately and boosts bilateral relations.',
                    money: 12,
                    blocked: false,
                  },
                  {
                    action: 'ARMS_EMBARGO_COALITION' as DiplomacyActionType,
                    titleHe: 'קואליציית אמברגו נשק וסנקציות (4 חודשים)',
                    titleEn: 'International Arms Embargo & Sanctions (4 Months)',
                    descHe:
                      'רתום לחץ בינלאומי לבלימת חימוש היריב, פגיעה ביציבותו והחלשת הגנות ב-12%.',
                    descEn:
                      'Mobilizes international pressure slowing rival rearmament and weakening defenses by 12%.',
                    money: 14,
                    blocked: false,
                  },
                  {
                    action: 'COVERT_BRIBE_INFLUENCE' as DiplomacyActionType,
                    titleHe: 'שדלנות מדינית והשפעה כלכלית (+32 יחסים)',
                    titleEn: 'Diplomatic Envoy & Economic Outreach (+32 Relations)',
                    descHe: 'מגשר על מתיחות מול משטרים עוינים ומקדם נורמליזציה מהירה.',
                    descEn: 'Bridges diplomatic gaps with rival governments to unlock normalization.',
                    money: 16,
                    blocked: false,
                  },
                  {
                    action: 'DECLARE_WAR' as DiplomacyActionType,
                    titleHe: 'הכרזת מלחמה פורמלית',
                    titleEn: 'Formal Declaration of War',
                    descHe: 'פותח חזית צבאית ישירה ללא עלות כספית (שובר הסכמי שלום קיימים).',
                    descEn: 'Opens an active military theater at zero cost (breaks existing peace agreements).',
                    money: 0,
                    blocked: selectedNation.relation === 'WAR',
                  },
                ].map((dip) => {
                  const enabled = !dip.blocked && canSpend(dip.money);
                  return (
                    <button
                      key={dip.action}
                      type="button"
                      onClick={() => onDiplomacy(selectedNation.id, dip.action)}
                      disabled={!enabled}
                      className={`w-full text-start p-2.5 rounded-xl border cursor-pointer ${
                        enabled
                          ? 'bg-white border-slate-200 hover:border-teal-400 hover:bg-teal-50/40 shadow-xs'
                          : 'bg-slate-100 border-slate-200 opacity-60 cursor-not-allowed'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-0.5">
                        <span className="text-xs font-bold text-slate-900">
                          {lang === 'en' ? dip.titleEn : dip.titleHe}
                        </span>
                        <span className="text-[11px] font-mono font-bold text-amber-700 bg-amber-50 border border-amber-200 px-1.5 py-0.5 rounded tabular-nums shrink-0">
                          {dip.money === 0 ? tr('ללא עלות', 'No Cost') : `${dip.money} ${unit}`}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-600">
                        {lang === 'en' ? dip.descEn : dip.descHe}
                      </p>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-xl p-4">
                {tr(
                  'כל מדינות היעד האחרות באזור כבר בשליטה!',
                  'All other regional territories are already under your control!'
                )}
              </div>
            )}
          </div>
        )}

        {activeTab === 'ECONOMY' && (
          <EconomyScoreTab
            israel={israel}
            nations={nations}
            turnNumber={snapshot.turnNumber}
            difficulty={snapshot.difficulty}
            stats={stats}
            canSpend={canSpend}
            onChangePolicy={onChangePolicy}
            onUpgradeEconomy={onUpgradeEconomy}
            onAssignGarrison={onAssignGarrison}
            onInvestStabilization={onInvestStabilization}
          />
        )}

        {activeTab === 'RESEARCH' && (
          <div className="space-y-3.5">
            {/* Active Research Status */}
            <div className="bg-amber-50/70 border border-amber-200 rounded-xl p-3.5 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="text-[11px] text-slate-600 tabular-nums">
                    {tr('מחקר פעיל (קצב ייצור:', 'Active R&D (Output:')} +{stats.researchPerTurn}{' '}
                    {tr('נק׳ מחקר לחודש', 'RP/month')}
                    {stats.rdEfficiencyMultiplier < 1
                      ? ` · ${tr('יעילות', 'Efficiency')} ${Math.round(stats.rdEfficiencyMultiplier * 100)}%`
                      : ''}
                    )
                  </div>
                  <div className="text-sm font-bold text-amber-800">
                    {activeTech
                      ? lang === 'en'
                        ? TECH_EN[activeTech.id]?.name ?? activeTech.nameHe
                        : activeTech.nameHe
                      : tr('כל הטכנולוגיות פותחו בהצלחה!', 'All Technologies Unlocked!')}
                  </div>
                </div>
                {activeTech && (
                  <button
                    type="button"
                    onClick={onBoostResearch}
                    disabled={!canSpend(16)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold tabular-nums cursor-pointer shrink-0 ${
                      canSpend(16)
                        ? 'bg-amber-600 hover:bg-amber-700 text-white shadow-xs'
                        : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                    }`}
                  >
                    {tr('האצת מו״פ (+28 נק׳ · 16 מיל׳ ₪)', 'Boost R&D (+28 RP · 16M)')}
                  </button>
                )}
              </div>
              {stats.rdEfficiencyMultiplier < 1 && (
                <div className="text-[11px] font-semibold text-amber-800 bg-white border border-amber-200 rounded-lg px-2.5 py-1.5">
                  {tr(
                    `התמקדות ממושכת באותו ענף (${israel.rdBranchStreak?.months || 3}+ חודשים) יוצרת תשואה פוחתת — גיוון לענף מחקר נוסף ישיב 100% יעילות.`,
                    `Sustained focus in the same branch (${israel.rdBranchStreak?.months || 3}+ months) reduces efficiency — switch branches to restore 100%.`
                  )}
                </div>
              )}

              {activeTech && (
                <div className="space-y-1">
                  <div className="flex justify-between text-[11px] text-slate-700 tabular-nums font-medium">
                    <span>{tr('התקדמות נוכחית', 'Current Progress')}</span>
                    <span>
                      {israel.activeResearchProgress} / {activeTech.costRp} {tr('נק׳', 'RP')}
                    </span>
                  </div>
                  <div className="h-2 w-full bg-amber-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-amber-500 transition-all duration-200"
                      style={{
                        width: `${Math.min(
                          100,
                          Math.round((israel.activeResearchProgress / activeTech.costRp) * 100)
                        )}%`,
                      }}
                    />
                  </div>
                </div>
              )}
            </div>

            {/* 10-Node Tech Tree */}
            <div className="space-y-2">
              {INITIAL_TECH_TREE.map((tech) => {
                const isUnlocked = israel.unlockedTechIds.includes(tech.id);
                const isActive = israel.activeResearchId === tech.id;
                const prereqUnlocked =
                  !tech.prerequisiteId || israel.unlockedTechIds.includes(tech.prerequisiteId);
                const prereqNode = tech.prerequisiteId
                  ? INITIAL_TECH_TREE.find((t) => t.id === tech.prerequisiteId)
                  : null;
                const techEn = TECH_EN[tech.id];
                const prereqName = prereqNode
                  ? lang === 'en'
                    ? TECH_EN[prereqNode.id]?.name ?? prereqNode.nameHe
                    : prereqNode.nameHe
                  : '';

                return (
                  <div
                    key={tech.id}
                    className={`p-3 rounded-xl border ${
                      isUnlocked
                        ? 'bg-emerald-50/70 border-emerald-300'
                        : isActive
                          ? 'bg-amber-50/70 border-amber-400'
                          : 'bg-white border-slate-200'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2 mb-1">
                      <div className="flex items-center gap-2">
                        {isUnlocked ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                        ) : !prereqUnlocked ? (
                          <Lock className="w-4 h-4 text-slate-400 shrink-0" />
                        ) : (
                          <Cpu className="w-4 h-4 text-amber-600 shrink-0" />
                        )}
                        <span className="text-xs sm:text-sm font-bold text-slate-900">
                          {lang === 'en' && techEn ? techEn.name : tech.nameHe}
                        </span>
                      </div>
                      <span className="text-[11px] font-mono font-bold text-amber-700 tabular-nums shrink-0">
                        {tech.costRp} {tr('נק׳ מחקר', 'RP')}
                      </span>
                    </div>

                    <p className="text-[11px] text-slate-600 leading-relaxed mb-2">
                      {lang === 'en' && techEn ? techEn.summary : tech.effectSummaryHe}
                    </p>

                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] text-slate-500 font-medium">
                        {prereqNode && !prereqUnlocked
                          ? `${tr('דרישת קדם:', 'Requires:')} ${prereqName}`
                          : getTechBranchLabel(tech.branch, lang)}
                      </span>

                      {!isUnlocked && (
                        <button
                          type="button"
                          disabled={!prereqUnlocked || isActive}
                          onClick={() => onSelectResearch(tech.id)}
                          className={`px-3 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
                            isActive
                              ? 'bg-amber-100 text-amber-800 border border-amber-300 cursor-default'
                              : prereqUnlocked
                                ? 'bg-slate-900 hover:bg-slate-800 text-white'
                                : 'bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed'
                          }`}
                        >
                          {isActive
                            ? tr('במחקר כעת', 'Researching')
                            : tr('בחר למחקר', 'Select Research')}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
