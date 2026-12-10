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
  shortcut: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'MILITARY', labelHe: 'צבא', shortcut: '1', icon: Swords },
  { id: 'DEFENSE', labelHe: 'הגנה', shortcut: '2', icon: Shield },
  { id: 'INTEL_CYBER', labelHe: 'ביון וסייבר', shortcut: '3', icon: Eye },
  { id: 'DIPLOMACY', labelHe: 'דיפלומטיה', shortcut: '4', icon: Handshake },
  { id: 'ECONOMY', labelHe: 'כלכלה', shortcut: '5', icon: TrendingUp },
  { id: 'RESEARCH', labelHe: 'מו״פ', shortcut: '6', icon: Cpu },
];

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

  return (
    <div className="flex flex-col h-full bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
      {/* 6 Command Tabs */}
      <div className="grid grid-cols-3 sm:grid-cols-6 border-b border-slate-200 bg-slate-50">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onChangeTab(tab.id)}
              title={`${tab.labelHe} (קיצור מקלדת: ${tab.shortcut})`}
              className={`flex flex-col items-center justify-center gap-1 py-2 px-1 text-[11px] font-bold border-b-2 cursor-pointer ${
                active
                  ? 'border-sky-600 text-sky-700 bg-white'
                  : 'border-transparent text-slate-600 hover:text-slate-900 hover:bg-slate-100/80'
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{tab.labelHe}</span>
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
            <span>קבינט המלחמה (4 יועצים)</span>
          </span>
          <span className="flex items-center gap-2 text-[11px] text-slate-600 tabular-nums">
            <span>אומצו החודש: {adoptedCount}/2</span>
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
                    <span className="font-extrabold text-slate-900">{rec.advisorNameHe}</span>
                    <span className="font-mono font-bold text-sky-700 tabular-nums">
                      אמון {trust}%
                    </span>
                  </div>
                  <div className="text-xs font-bold text-slate-800 leading-tight">{rec.titleHe}</div>
                  <p className="text-[11px] text-slate-600 leading-snug">{rec.detailHe}</p>
                  <div className="flex items-center justify-between gap-2 pt-1">
                    <span className="text-[10.5px] font-semibold text-emerald-700 leading-tight">
                      {rec.bonusSummaryHe}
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
                      {rec.adopted ? 'אושרה' : 'אמץ הנחיה'}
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
                <div className="text-[11px] text-slate-500">שריון וחי״ר (פנויות)</div>
                <div className="text-sm font-bold text-slate-900">
                  {stats.availableBrigades}/{israel.armorBrigades} חטיבות
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-500">חיל האוויר</div>
                <div className="text-sm font-bold text-sky-700">{israel.airSquadrons} טייסות</div>
              </div>
              <div>
                <div className="text-[11px] text-slate-500">טילים מדויקים</div>
                <div className="text-sm font-bold text-amber-700">
                  {israel.missileBatteries} סוללות
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-500">הגנה אווירית</div>
                <div className="text-xs font-bold text-emerald-700">
                  רמה {israel.airDefenseLevel}/10 ({stats.airInterceptChance}%)
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-500">ביצור גבולות</div>
                <div className="text-xs font-bold text-slate-800">
                  רמה {israel.borderDefenseLevel}/10
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-500">הגנת סייבר</div>
                <div className="text-xs font-bold text-cyan-700">
                  רמה {israel.cyberDefenseLevel}/10
                </div>
              </div>
            </div>
            {stats.jointDefensePartnersCount > 0 && (
              <div className="text-[11px] font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2">
                שכבת הגנה אזורית משותפת פעילה עם {stats.jointDefensePartnersCount} מדינות שלום (+
                {Math.min(15, stats.jointDefensePartnersCount * 5)}% יירוט קדמי).
              </div>
            )}

            {/* Defense Systems */}
            <div className="space-y-2">
              <h4 className="text-xs font-bold text-slate-700">מערכי הגנה והתראה</h4>
              {[
                {
                  action: 'IRON_DOME_DEPLOY' as DefenseActionType,
                  titleHe: 'עיבוי כיפת ברזל וקלע דוד',
                  descHe: '+1 רמת הגנה אווירית ו-+2% יציבות עורף (מגביר סיכויי יירוט רקטות).',
                  money: 16,
                },
                {
                  action: 'ARROW_LASER_GRID' as DefenseActionType,
                  titleHe: 'פריסת חץ 3 ומגן אור (לייזר)',
                  descHe: '+2 רמות הגנה אווירית נגד טילים בליסטיים ו-+4% יציבות.',
                  money: 28,
                },
                {
                  action: 'BORDER_FORTIFY' as DefenseActionType,
                  titleHe: 'ביצור יישובי יו״ש, הגולן, הצפון והעוטף',
                  descHe: '+1 רמת ביצור גבולות לאבטחת כל היישובים בגבולות ישראל.',
                  money: 15,
                },
                {
                  action: 'CYBER_SHIELD' as DefenseActionType,
                  titleHe: 'שדרוג מערך הסייבר הלאומי',
                  descHe: '+1 רמת הגנת סייבר + חיזוק עוצמת תקיפות הסייבר שלנו.',
                  money: 14,
                },
                {
                  action: 'RESERVE_MOBILIZATION' as DefenseActionType,
                  titleHe: 'צו 8 — גיוס מילואים ל-2 חודשים',
                  descHe:
                    israel.reserveMobilizedTurns > 0
                      ? `פעיל כעת לעוד ${israel.reserveMobilizedTurns} חודשים (+25% תקיפה, +30% הגנה).`
                      : '+25% עוצמה התקפית ו-+30% עוצמת הגנה ל-2 חודשים.',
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
                    className={`w-full text-right p-2.5 rounded-xl border cursor-pointer ${
                      enabled
                        ? 'bg-white border-slate-200 hover:border-sky-400 hover:bg-sky-50/40 shadow-xs'
                        : 'bg-slate-100 border-slate-200 opacity-60 cursor-not-allowed'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-0.5">
                      <span className="text-xs font-bold text-slate-900">{d.titleHe}</span>
                      <span className="text-[11px] font-mono font-bold text-amber-700 bg-amber-50 border border-amber-200 px-1.5 py-0.5 rounded tabular-nums shrink-0">
                        {d.money} מיל׳ ₪
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-600">{d.descHe}</p>
                  </button>
                );
              })}
            </div>

            {/* Military Recruitment */}
            <div className="space-y-2">
              <h4 className="text-xs font-bold text-slate-700">גיוס סד״כ והצטיידות</h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {[
                  {
                    unit: 'ARMOR' as const,
                    titleHe: '+2 חטיבות שריון וחי״ר',
                    money: 14,
                  },
                  {
                    unit: 'AIR' as const,
                    titleHe: '+2 טייסות קרב ומל״טים',
                    money: 18,
                  },
                  {
                    unit: 'MISSILE' as const,
                    titleHe: '+2 סוללות טילים מדויקים',
                    money: 15,
                  },
                  {
                    unit: 'STABILITY' as const,
                    titleHe: '+10% חוסן ויציבות עורף',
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
                      className={`text-right p-2.5 rounded-xl border cursor-pointer ${
                        enabled
                          ? 'bg-white border-slate-200 hover:border-emerald-400 hover:bg-emerald-50/40 shadow-xs'
                          : 'bg-slate-100 border-slate-200 opacity-60 cursor-not-allowed'
                      }`}
                    >
                      <div className="text-xs font-bold text-slate-900">{r.titleHe}</div>
                      <div className="text-[11px] font-mono font-semibold text-amber-700 tabular-nums mt-0.5">
                        {r.money} מיל׳ ₪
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
              <div className="text-xs font-bold text-slate-700 mb-2">בחר מדינה למגעים מדיניים</div>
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
                      {n.nameHe}
                    </button>
                  );
                })}
              </div>
            </div>

            {isTargetForeign ? (
              <div className="space-y-2">
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 flex items-center justify-between">
                  <div>
                    <div className="text-xs text-slate-500">מדינה נבחרת</div>
                    <div className="text-sm font-bold text-slate-900">{selectedNation.nameHe}</div>
                    <div className="flex flex-wrap gap-1.5 mt-1 text-[10px]">
                      {selectedNation.tradeCorridorActive && (
                        <span className="px-1.5 py-0.5 rounded bg-emerald-100 border border-emerald-300 text-emerald-800 font-bold">
                          מסדרון סחר פעיל
                        </span>
                      )}
                      {selectedNation.nonAggressionTurnsLeft > 0 && (
                        <span className="px-1.5 py-0.5 rounded bg-sky-100 border border-sky-300 text-sky-800 font-bold">
                          אי-התקפה ({selectedNation.nonAggressionTurnsLeft} תורות)
                        </span>
                      )}
                      {selectedNation.sanctionedTurnsLeft > 0 && (
                        <span className="px-1.5 py-0.5 rounded bg-amber-100 border border-amber-300 text-amber-800 font-bold">
                          אמברגו נשק ({selectedNation.sanctionedTurnsLeft} תורות)
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="text-left text-xs tabular-nums">
                    <div className="text-slate-500">מדד יחסים</div>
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
                    descHe: 'מגדיל הכנסות סחר חודשיות, משפר יחסים, מוסיף ניקוד מדיני ומונע תקיפות עוינות.',
                    money: 18,
                    blocked: false,
                  },
                  {
                    action: 'NON_AGGRESSION' as DiplomacyActionType,
                    titleHe: 'הסכם אי-התקפה (4 חודשים)',
                    descHe: 'מנטרל איומים צבאיים מהמדינה למשך 4 חודשים כדי להתמקד בחזית אחרת.',
                    money: 10,
                    blocked: false,
                  },
                  {
                    action: 'TRADE_CORRIDOR' as DiplomacyActionType,
                    titleHe: 'הסכם מסחר ומסדרון כלכלי פתוח',
                    descHe:
                      'פותח מסדרון סחר רציף המגדיל משמעותית את ההכנסה החודשית והניקוד הכלכלי (לא זמין במצב מלחמה).',
                    money: 15,
                    blocked: selectedNation.relation === 'WAR' || selectedNation.tradeCorridorActive,
                  },
                  {
                    action: 'INTEL_PARTNERSHIP' as DiplomacyActionType,
                    titleHe: 'שיתוף פעולה מודיעיני וטכנולוגי',
                    descHe: 'מניב +12 נק׳ מחקר מיידית ומשפר את היחסים הדיפלומטיים.',
                    money: 12,
                    blocked: false,
                  },
                  {
                    action: 'ARMS_EMBARGO_COALITION' as DiplomacyActionType,
                    titleHe: 'קואליציית אמברגו נשק וסנקציות (4 חודשים)',
                    descHe:
                      'רתום לחץ בינלאומי לבלימת חימוש היריב, פגיעה ביציבותו והחלשת הגנות ב-12%.',
                    money: 14,
                    blocked: false,
                  },
                  {
                    action: 'COVERT_BRIBE_INFLUENCE' as DiplomacyActionType,
                    titleHe: 'שדלנות מדינית והשפעה כלכלית (+32 יחסים)',
                    descHe: 'מגשר על מתיחות מול משטרים עוינים ומקדם נורמליזציה מהירה.',
                    money: 16,
                    blocked: false,
                  },
                  {
                    action: 'DECLARE_WAR' as DiplomacyActionType,
                    titleHe: 'הכרזת מלחמה פורמלית',
                    descHe: 'פותח חזית צבאית ישירה ללא עלות כספית (שובר הסכמי שלום קיימים).',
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
                      className={`w-full text-right p-2.5 rounded-xl border cursor-pointer ${
                        enabled
                          ? 'bg-white border-slate-200 hover:border-teal-400 hover:bg-teal-50/40 shadow-xs'
                          : 'bg-slate-100 border-slate-200 opacity-60 cursor-not-allowed'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-0.5">
                        <span className="text-xs font-bold text-slate-900">{dip.titleHe}</span>
                        <span className="text-[11px] font-mono font-bold text-amber-700 bg-amber-50 border border-amber-200 px-1.5 py-0.5 rounded tabular-nums shrink-0">
                          {dip.money === 0 ? 'ללא עלות' : `${dip.money} מיל׳ ₪`}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-600">{dip.descHe}</p>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-xl p-4">
                כל מדינות היעד האחרות באזור כבר נכבשו!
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
                    מחקר פעיל (קצב ייצור: +{stats.researchPerTurn} נק׳ מחקר לחודש
                    {stats.rdEfficiencyMultiplier < 1
                      ? ` · יעילות ${Math.round(stats.rdEfficiencyMultiplier * 100)}%`
                      : ''}
                    )
                  </div>
                  <div className="text-sm font-bold text-amber-800">
                    {activeTech ? activeTech.nameHe : 'כל הטכנולוגיות פותחו בהצלחה!'}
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
                    האצת מו״פ (+28 נק׳ · 16 מיל׳ ₪)
                  </button>
                )}
              </div>
              {stats.rdEfficiencyMultiplier < 1 && (
                <div className="text-[11px] font-semibold text-amber-800 bg-white border border-amber-200 rounded-lg px-2.5 py-1.5">
                  התמקדות ממושכת באותו ענף ({israel.rdBranchStreak?.months || 3}+ חודשים) יוצרת תשואה פוחתת — גיוון לענף מחקר נוסף ישיב 100% יעילות.
                </div>
              )}

              {activeTech && (
                <div className="space-y-1">
                  <div className="flex justify-between text-[11px] text-slate-700 tabular-nums font-medium">
                    <span>התקדמות נוכחית</span>
                    <span>
                      {israel.activeResearchProgress} / {activeTech.costRp} נק׳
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
                          {tech.nameHe}
                        </span>
                      </div>
                      <span className="text-[11px] font-mono font-bold text-amber-700 tabular-nums shrink-0">
                        {tech.costRp} נק׳ מחקר
                      </span>
                    </div>

                    <p className="text-[11px] text-slate-600 leading-relaxed mb-2">
                      {tech.effectSummaryHe}
                    </p>

                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] text-slate-500 font-medium">
                        {prereqNode && !prereqUnlocked
                          ? `דרישת קדם: ${prereqNode.nameHe}`
                          : tech.branch === 'MILITARY'
                            ? 'ענף צבאי'
                            : tech.branch === 'DEFENSE'
                              ? 'ענף הגנה'
                              : tech.branch === 'ECONOMY'
                                ? 'ענף כלכלה'
                                : 'ענף סייבר ומודיעין'}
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
                          {isActive ? 'במחקר כעת' : 'בחר למחקר'}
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
