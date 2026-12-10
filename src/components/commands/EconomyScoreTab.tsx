import React, { useState } from 'react';
import {
  Award,
  Plus,
  Minus,
  Scale,
  ShieldCheck,
  AlertTriangle,
  Landmark,
  SlidersHorizontal,
  Ship,
} from 'lucide-react';
import { DifficultyLevel, EconomicPolicy, IsraelState, Nation } from '../../types/game';
import { ECONOMIC_POLICY_CONFIG, ECONOMY_PROJECTS } from '../../data/middleEastData';
import {
  computeCreditRating,
  DerivedIsraelStats,
  simulateWhatIfCashflow,
} from '../../engine/gameEngine';

interface EconomyScoreTabProps {
  israel: IsraelState;
  nations: Nation[];
  turnNumber: number;
  difficulty: DifficultyLevel;
  stats: DerivedIsraelStats;
  canSpend: (money: number) => boolean;
  onChangePolicy: (policy: EconomicPolicy) => void;
  onUpgradeEconomy: (projectId: string) => void;
  onAssignGarrison: (territoryId: string, delta: 1 | -1) => void;
  onInvestStabilization: (territoryId: string) => void;
}

const POLICIES: EconomicPolicy[] = ['GROWTH', 'BALANCED', 'WAR_ECONOMY'];

export const EconomyScoreTab: React.FC<EconomyScoreTabProps> = ({
  israel,
  nations,
  turnNumber,
  difficulty,
  stats,
  canSpend,
  onChangePolicy,
  onUpgradeEconomy,
  onAssignGarrison,
  onInvestStabilization,
}) => {
  const [simPolicy, setSimPolicy] = useState<EconomicPolicy>(israel.economicPolicy || 'BALANCED');
  const [simToggleReserve, setSimToggleReserve] = useState<boolean>(false);

  const conqueredTerritories = nations.filter((n) => n.relation === 'CONQUERED');
  const creditSummary = computeCreditRating(israel, stats);
  const whatIf = simulateWhatIfCashflow(israel, nations, turnNumber, difficulty, {
    policy: simPolicy,
    toggleReserve: simToggleReserve,
  });

  const legitimacyPct = israel.legitimacy ?? 78;
  const disruptionTurns = israel.tradeDisruptionTurnsLeft ?? 0;

  return (
    <div className="space-y-3.5">
      {/* Multi-Pillar National Score Card */}
      <div className="bg-amber-50/70 border border-amber-200 rounded-xl p-3.5 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Award className="w-4 h-4 text-amber-600 shrink-0" />
            <div>
              <div className="text-[11px] text-slate-600">דירוג ומדד עוצמה לאומי</div>
              <div className="text-sm font-extrabold text-amber-800">{stats.score.rankTitleHe}</div>
            </div>
          </div>
          <div className="text-left tabular-nums">
            <div className="text-[11px] text-slate-600">ניקוד כולל</div>
            <div className="text-lg font-black text-slate-900">{stats.score.totalScore}</div>
          </div>
        </div>

        <div className="grid grid-cols-4 gap-1.5 text-center tabular-nums text-[11px]">
          <div className="bg-white border border-slate-200 rounded-lg py-1.5 px-1">
            <span className="text-slate-500 block">כלכלה</span>
            <span className="font-bold text-emerald-700">{stats.score.economyScore}</span>
          </div>
          <div className="bg-white border border-slate-200 rounded-lg py-1.5 px-1">
            <span className="text-slate-500 block">צבא</span>
            <span className="font-bold text-rose-700">{stats.score.militaryScore}</span>
          </div>
          <div className="bg-white border border-slate-200 rounded-lg py-1.5 px-1">
            <span className="text-slate-500 block">טכ׳ וביון</span>
            <span className="font-bold text-violet-700">{stats.score.techIntelScore}</span>
          </div>
          <div className="bg-white border border-slate-200 rounded-lg py-1.5 px-1">
            <span className="text-slate-500 block">מדיני</span>
            <span className="font-bold text-sky-700">{stats.score.diplomacyStabilityScore}</span>
          </div>
        </div>
      </div>

      {/* Sovereign Credit Rating (Display-only) & International Legitimacy */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-1">
          <div className="flex items-center justify-between text-xs font-bold text-slate-800">
            <span className="flex items-center gap-1.5">
              <Landmark className="w-3.5 h-3.5 text-sky-700" />
              דירוג אשראי ריבוני
            </span>
            <span
              className={`font-mono text-sm font-black ${
                creditSummary.tone === 'positive'
                  ? 'text-emerald-700'
                  : creditSummary.tone === 'negative'
                    ? 'text-rose-700'
                    : 'text-amber-700'
              }`}
            >
              {creditSummary.rating}
            </span>
          </div>
          <p className="text-[11px] text-slate-600 leading-snug">{creditSummary.outlookHe}</p>
        </div>

        <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-1.5 tabular-nums">
          <div className="flex items-center justify-between text-xs font-bold text-slate-800">
            <span>לגיטימציה בינלאומית</span>
            <span
              className={
                legitimacyPct >= 60
                  ? 'text-emerald-700'
                  : legitimacyPct >= 45
                    ? 'text-amber-700'
                    : 'text-rose-700'
              }
            >
              {legitimacyPct}%
            </span>
          </div>
          <div className="h-1.5 bg-slate-200 rounded-full overflow-hidden">
            <div
              className={`h-full transition-all duration-200 ${
                legitimacyPct >= 60
                  ? 'bg-emerald-600'
                  : legitimacyPct >= 45
                    ? 'bg-amber-500'
                    : 'bg-rose-600'
              }`}
              style={{ width: `${legitimacyPct}%` }}
            />
          </div>
          <p className="text-[10.5px] text-slate-600">
            מתחת ל-45% שכנות מתונות עלולות לצנן קשרים ומסדרונות סחר.
          </p>
        </div>
      </div>

      {/* Red Sea Trade Disruption Warning (Yemen Proxy Maritime Action) */}
      {disruptionTurns > 0 && (
        <div className="bg-amber-50 border border-amber-300 rounded-xl p-3 flex items-start gap-2 text-xs text-amber-950">
          <Ship className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
          <div>
            <div className="font-bold">
              שיבוש סחר בים סוף פעיל (-{israel.tradeDisruptionPct}% להכנסות סחר, עוד {disruptionTurns} חודשים)
            </div>
            <div className="text-[11px] text-amber-900 mt-0.5">
              הטלת סגר ימי או תקיפת סייבר על תימן תסיר מיידית את השיבוש.
            </div>
          </div>
        </div>
      )}

      {/* Economic Policy Switcher with Asymmetric Ramp Indicator */}
      <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-2">
        <div className="flex items-center justify-between gap-2 text-xs font-bold text-slate-800">
          <div className="flex items-center gap-1.5">
            <Scale className="w-3.5 h-3.5 text-sky-600" />
            <span>מדיניות תקציב ומשק (ללא עלות)</span>
          </div>
          <span className="text-[11px] font-bold text-emerald-700 tabular-nums">
            צמיחת S-Curve: +{stats.projectedBaseGrowth}/חודש
          </span>
        </div>
        <div className="grid grid-cols-3 gap-1.5">
          {POLICIES.map((pol) => {
            const cfg = ECONOMIC_POLICY_CONFIG[pol];
            const active = israel.economicPolicy === pol;
            return (
              <button
                key={pol}
                type="button"
                onClick={() => onChangePolicy(pol)}
                className={`px-2 py-2 rounded-lg text-[11px] font-bold border cursor-pointer ${
                  active
                    ? 'bg-sky-600 border-sky-700 text-white shadow-xs'
                    : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
              >
                {cfg.labelHe}
              </button>
            );
          })}
        </div>
        <p className="text-[11px] text-slate-600 leading-relaxed">
          {ECONOMIC_POLICY_CONFIG[israel.economicPolicy || 'BALANCED'].descHe}
        </p>
        {stats.isPolicyTransitioning && (
          <div className="text-[11px] font-semibold text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5">
            חודש הסתגלות אסימטרי: יתרונות המדיניות החדשה פועלים החודש ב-50% והעלויות ב-100%, ובחודש הבא יבשילו ל-100%.
          </div>
        )}
      </div>

      {/* Pre-Turn What-If Cashflow Simulator (pure preview, never mutates live state) */}
      <div className="bg-white border border-slate-200 rounded-xl p-3 space-y-2.5">
        <div className="flex items-center justify-between gap-2 text-xs font-bold text-slate-800">
          <span className="flex items-center gap-1.5">
            <SlidersHorizontal className="w-3.5 h-3.5 text-sky-600" />
            סימולטור "מה אם?" לתזרים החודשי
          </span>
          <span className="text-[10.5px] text-slate-500">תצוגה מקדימה בלבד</span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {POLICIES.map((pol) => (
            <button
              key={`sim-${pol}`}
              type="button"
              onClick={() => setSimPolicy(pol)}
              className={`px-2 py-1 rounded-md text-[11px] font-semibold border cursor-pointer ${
                simPolicy === pol
                  ? 'bg-slate-900 border-slate-950 text-white'
                  : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
              }`}
            >
              {ECONOMIC_POLICY_CONFIG[pol].labelHe}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setSimToggleReserve((v) => !v)}
            className={`px-2 py-1 rounded-md text-[11px] font-semibold border cursor-pointer ${
              simToggleReserve
                ? 'bg-amber-600 border-amber-700 text-white'
                : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
            }`}
          >
            {israel.reserveMobilizedTurns > 0 ? 'הדמה שחרור צו 8' : 'הדמה הפעלת צו 8'}
          </button>
        </div>

        <div className="grid grid-cols-4 gap-1.5 text-center tabular-nums text-[11px] bg-slate-50 border border-slate-200 rounded-lg p-2">
          <div>
            <span className="text-slate-500 block">הכנסה</span>
            <span className="font-bold text-emerald-700">+{whatIf.grossIncome}</span>
          </div>
          <div>
            <span className="text-slate-500 block">תחזוקה</span>
            <span className="font-bold text-rose-700">-{whatIf.upkeepPerTurn}</span>
          </div>
          <div>
            <span className="text-slate-500 block">תזרים צפוי</span>
            <span
              className={`font-bold ${
                whatIf.netCashFlow >= 0 ? 'text-sky-700' : 'text-rose-700'
              }`}
            >
              {whatIf.netCashFlow >= 0 ? '+' : ''}
              {whatIf.netCashFlow}
            </span>
          </div>
          <div>
            <span className="text-slate-500 block">הפרש מהמצב</span>
            <span
              className={`font-bold ${
                whatIf.deltaFromCurrent >= 0 ? 'text-emerald-700' : 'text-rose-700'
              }`}
            >
              {whatIf.deltaFromCurrent >= 0 ? '+' : ''}
              {whatIf.deltaFromCurrent}
            </span>
          </div>
        </div>
      </div>

      {/* Monthly Cashflow & S-Curve Breakdown */}
      <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-2.5">
        <div className="grid grid-cols-4 gap-2 text-center tabular-nums">
          <div>
            <div className="text-[10px] text-slate-500">הכנסה חודשית</div>
            <div className="text-xs font-bold text-emerald-700">+{stats.totalIncomePerTurn}</div>
          </div>
          <div>
            <div className="text-[10px] text-slate-500">סחר וכיבושים</div>
            <div className="text-xs font-bold text-teal-700">
              +{stats.tradeIncome + stats.conqueredIncome}
            </div>
          </div>
          <div>
            <div className="text-[10px] text-slate-500">תחזוקה/חימוש</div>
            <div className="text-xs font-bold text-rose-700">
              -{stats.upkeepPerTurn + stats.projectedOverdraftSurcharge}
            </div>
          </div>
          <div>
            <div className="text-[10px] text-slate-500">תזרים נטו/חודש</div>
            <div
              className={`text-xs font-bold ${
                stats.netIncomePerTurn >= 0 ? 'text-sky-700' : 'text-rose-700'
              }`}
            >
              {stats.netIncomePerTurn >= 0 ? '+' : ''}
              {stats.netIncomePerTurn}
            </div>
          </div>
        </div>

        <div className="border-t border-slate-200 pt-2">
          <div className="flex items-center justify-between text-[10.5px] font-bold text-slate-600 mb-1.5 tabular-nums">
            <span>פירוט מקורות ההכנסה (תקרת תוצר {stats.gdpCeiling})</span>
            <span>תקרת בונוס: +{stats.incomeBonusPct}% / 70%</span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 text-[11px] tabular-nums">
            <div className="bg-white border border-slate-200 rounded-lg px-2 py-1 flex items-center justify-between">
              <span className="text-slate-500">תוצר בסיס</span>
              <span className="font-bold text-slate-800">+{stats.baseIncome}</span>
            </div>
            <div className="bg-white border border-slate-200 rounded-lg px-2 py-1 flex items-center justify-between">
              <span className="text-slate-500">תשתיות משק</span>
              <span className="font-bold text-emerald-700">+{stats.econIncome}</span>
            </div>
            <div className="bg-white border border-slate-200 rounded-lg px-2 py-1 flex items-center justify-between">
              <span className="text-slate-500">מו״פ כלכלי</span>
              <span className="font-bold text-amber-700">+{stats.techFlatIncome}</span>
            </div>
            <div className="bg-white border border-slate-200 rounded-lg px-2 py-1 flex items-center justify-between">
              <span className="text-slate-500">שטחים כבושים</span>
              <span className="font-bold text-sky-700">+{stats.conqueredIncome}</span>
            </div>
            <div className="bg-white border border-slate-200 rounded-lg px-2 py-1 flex items-center justify-between">
              <span className="text-slate-500">מסדרונות סחר</span>
              <span className="font-bold text-teal-700">+{stats.tradeIncome}</span>
            </div>
            <div className="bg-white border border-slate-200 rounded-lg px-2 py-1 flex items-center justify-between">
              <span className="text-slate-500">תקרת S-Curve</span>
              <span className="font-bold text-violet-700">
                {stats.baseIncome}/{stats.gdpCeiling}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Conquered Territory Pacification & Garrison Management */}
      {conqueredTerritories.length > 0 && (
        <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-2.5">
          <div className="flex items-center justify-between text-xs font-bold text-slate-800 tabular-nums">
            <span className="flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-sky-600" />
              אינטגרציה וחיל־מצב בשטחים כבושים
            </span>
            <span className="text-[11px] text-slate-600">
              חטיבות פנויות: {stats.availableBrigades}
            </span>
          </div>

          <div className="space-y-2">
            {conqueredTerritories.map((t) => {
              const pacPct = Math.round((t.pacificationProgress ?? 0.15) * 100);
              const assigned = t.assignedGarrisonUnits ?? 0;
              const required = t.requiredGarrisonUnits ?? 2;
              const underGarrisoned = assigned < required;
              const currentMonthlyContribution = Math.round(
                t.gdpPerTurn * (t.pacificationProgress ?? 0.15)
              );

              return (
                <div
                  key={t.id}
                  className="bg-white border border-slate-200 rounded-lg p-2.5 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2 text-xs tabular-nums">
                    <div>
                      <span className="font-bold text-slate-900">{t.nameHe}</span>
                      <span className="text-slate-500 mr-2 text-[11px]">
                        תפוקה נוכחית: +{currentMonthlyContribution} מיל׳/חודש ({pacPct}% / 85%)
                      </span>
                    </div>
                    {underGarrisoned && (
                      <span className="flex items-center gap-1 text-[10.5px] font-bold text-rose-700">
                        <AlertTriangle className="w-3 h-3" />
                        חסר חיל־מצב
                      </span>
                    )}
                  </div>

                  <div className="h-1.5 bg-slate-200 rounded-full overflow-hidden">
                    <div
                      className={`h-full transition-all duration-200 ${
                        pacPct >= 85
                          ? 'bg-emerald-600'
                          : underGarrisoned
                            ? 'bg-rose-500'
                            : 'bg-sky-600'
                      }`}
                      style={{ width: `${Math.min(100, Math.round((pacPct / 85) * 100))}%` }}
                    />
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] tabular-nums">
                    <div className="flex items-center gap-1.5">
                      <span className="text-slate-600 font-medium">
                        חיל־מצב: {assigned}/{required} חטיבות
                      </span>
                      <button
                        type="button"
                        onClick={() => onAssignGarrison(t.id, -1)}
                        disabled={assigned <= 0}
                        className="p-1 rounded border border-slate-200 bg-slate-50 hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
                        title="הורד חטיבה לעתודה"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onAssignGarrison(t.id, 1)}
                        disabled={stats.availableBrigades <= 1}
                        className="p-1 rounded border border-slate-200 bg-slate-50 hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
                        title="הצב חטיבת חיל־מצב"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>

                    {pacPct < 85 && (
                      <button
                        type="button"
                        disabled={t.stabilizationInvested || !canSpend(12)}
                        onClick={() => onInvestStabilization(t.id)}
                        className={`px-2.5 py-1 rounded-md font-bold cursor-pointer ${
                          t.stabilizationInvested
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 cursor-default'
                            : canSpend(12)
                              ? 'bg-sky-600 hover:bg-sky-700 text-white'
                              : 'bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed'
                        }`}
                      >
                        {t.stabilizationInvested ? 'ייצוב פעיל (+25% החודש)' : 'ייצוב מהיר (12 מיל׳)'}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 6 National Infrastructure & Economy Projects */}
      <div className="space-y-2.5">
        {ECONOMY_PROJECTS.map((proj) => {
          const currentLevel = israel.economyLevels[proj.id] || 0;
          const isMax = currentLevel >= proj.maxLevel;
          const cost = proj.baseCost + currentLevel * 8;
          const enabled = !isMax && canSpend(cost);

          return (
            <div
              key={proj.id}
              className="bg-white border border-slate-200 rounded-xl p-3 space-y-2 shadow-xs"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-xs sm:text-sm font-bold text-slate-900">{proj.nameHe}</div>
                  <div className="text-[11px] font-semibold text-sky-700">{proj.regionNoteHe}</div>
                </div>
                <span className="text-xs font-mono font-bold text-slate-700 tabular-nums shrink-0">
                  רמה {currentLevel}/{proj.maxLevel}
                </span>
              </div>
              <p className="text-[11px] text-slate-600 leading-relaxed">{proj.descriptionHe}</p>
              <div className="flex items-center justify-between gap-2 pt-1">
                <div className="text-[11px] font-semibold text-emerald-700 tabular-nums">
                  לרמה הבאה: +{proj.incomeGainPerLevel} הכנסה/חודש · +12 תקרת תוצר
                  {proj.rpGainPerLevel > 0 ? ` · +${proj.rpGainPerLevel} מחקר` : ''}
                  {proj.defenseGainPerLevel > 0 ? ` · +${proj.defenseGainPerLevel} הגנה` : ''}
                </div>
                <button
                  type="button"
                  disabled={!enabled}
                  onClick={() => onUpgradeEconomy(proj.id)}
                  className={`flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold tabular-nums cursor-pointer ${
                    isMax
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-300 cursor-default'
                      : enabled
                        ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs'
                        : 'bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed'
                  }`}
                >
                  {isMax ? (
                    'מקסימום'
                  ) : (
                    <>
                      <Plus className="w-3.5 h-3.5" />
                      שדרג ({cost} מיל׳)
                    </>
                  )}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
