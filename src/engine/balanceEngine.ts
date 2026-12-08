export type DifficultyLevel = 'balanced' | 'strategic' | 'iron';
export type BudgetPolicy = 'growth' | 'balanced' | 'emergency';

export interface TerritoryState {
  id: string;
  nameHe: string;
  baseGdp: number;
  isConquered: boolean;
  hasPeaceTreaty: boolean;
  monthsSinceConquest: number;
  pacificationProgress: number; // Starts at 0.15 -> max 0.85
  assignedGarrisonUnits: number;
  requiredGarrisonUnits: number;
  stabilizationInvested: boolean;
}

export interface EconomyInputs {
  baseIsraelGdp: number;
  infrastructureTotalLevel: number; // Sum of 6 national projects (0..30)
  policy: BudgetPolicy;
  turnsSincePolicyChange: number;
  techIncomeFlatBonus: number;
  techIncomePctBonus: number;
  tradeAndPeaceIncome: number;
  militaryUpkeepBase: number;
  techUpkeepDiscountPct: number;
  homeFrontResilience: number;
  munitionsUsedThisMonth: number;
  munitionsMaxCapacity: number;
  emergencyOverdraftCostBase: number; // Base ₪ penalty per overdraft unit
  territories: TerritoryState[];
}

export interface MonthlyActionSnapshot {
  conquestsLast3Months: number;
  heavyStrikesThisMonth: number;
  turnsSincePolicyChange: number;
  currentTurn: number;
  repeatedAbilityCounts: Record<string, number>;
  reserveCallupConsecutiveMonths: number;
  rdBranchStreak: { branch: string; months: number };
  diplomacyOrIntelLast3Months: number;
  homeFrontResilience: number;
  activeCombosThisMonth: string[];
  munitionsUsedThisMonth: number;
  munitionsMaxCapacity: number;
  territories: TerritoryState[];
}

export interface BalanceAdjustments {
  resilienceEconomyFactor: number;
  upkeepMultiplierDelta: number;
  munitionsCostMultiplier: number;
  abilityCostMultipliers: Record<string, number>;
  rdEfficiencyMultiplier: number;
  regionalThreatDelta: number;
  resilienceDelta: number;
  activeSynergyBonuses: string[];
  reportNotices: { type: 'warning' | 'synergy' | 'info'; messageHe: string }[];
}

const MAX_POSITIVE_INCOME_BONUS_PCT = 0.7;

const ABILITY_LABELS_HE: Record<string, string> = {
  AIR_STRIKE: 'תקיפה אווירית',
  ELECTRONIC_WARFARE: 'לוחמה אלקטרונית',
  NAVAL_BLOCKADE: 'סגר ימי ואווירי',
  MISSILE_BARRAGE: 'מטח טילים',
  EMP_STRIKE: 'תקיפת EMP',
  COMMANDO_RAID: 'פשיטת קומנדו',
  CYBER_ATTACK: 'חדירת סייבר קרבית',
  GROUND_INVASION: 'פלישה קרקעית',
  ew_jamming: 'לוחמה אלקטרונית',
  airstrike: 'תקיפה אווירית',
  combat_cyber: 'חדירת סייבר קרבית',
  precision_missiles: 'מטח טילים מדויקים',
  commando_raid: 'פשיטת קומנדו',
  naval_air_blockade: 'סגר ימי ואווירי',
  psyops: 'מבצע תודעה',
};

const BRANCH_LABELS_HE: Record<string, string> = {
  MILITARY: 'צבא',
  DEFENSE: 'הגנה',
  ECONOMY: 'כלכלה',
  CYBER: 'סייבר ומודיעין',
};

/**
 * 1. Updates consecutive ability streaks (resets unused to 0) & detects Combined Arms combos.
 */
export function advanceTurnStreaks(
  previousStreaks: Record<string, number>,
  abilitiesUsedThisTurn: Set<string>
): { nextStreaks: Record<string, number>; combosDetected: string[] } {
  const nextStreaks: Record<string, number> = {};
  const allKeys = new Set([...Object.keys(previousStreaks), ...abilitiesUsedThisTurn]);

  for (const ability of allKeys) {
    nextStreaks[ability] = abilitiesUsedThisTurn.has(ability)
      ? (previousStreaks[ability] ?? 0) + 1
      : 0;
  }

  const hasEW = abilitiesUsedThisTurn.has('ew_jamming') || abilitiesUsedThisTurn.has('ELECTRONIC_WARFARE');
  const hasAir = abilitiesUsedThisTurn.has('airstrike') || abilitiesUsedThisTurn.has('AIR_STRIKE');
  const hasCyber =
    abilitiesUsedThisTurn.has('combat_cyber') ||
    abilitiesUsedThisTurn.has('CYBER_ATTACK') ||
    abilitiesUsedThisTurn.has('CYBER_INFRASTRUCTURE_HIT');
  const hasMissiles =
    abilitiesUsedThisTurn.has('precision_missiles') || abilitiesUsedThisTurn.has('MISSILE_BARRAGE');
  const hasCommando =
    abilitiesUsedThisTurn.has('commando_raid') || abilitiesUsedThisTurn.has('COMMANDO_RAID');
  const hasBlockade =
    abilitiesUsedThisTurn.has('naval_air_blockade') || abilitiesUsedThisTurn.has('NAVAL_BLOCKADE');
  const hasPsyops =
    abilitiesUsedThisTurn.has('psyops') || abilitiesUsedThisTurn.has('FALSE_FLAG_DISINFO');

  const combosDetected: string[] = [];
  if (hasEW && hasAir) {
    combosDetected.push('ew_plus_airstrike');
  }
  if (hasCyber && hasMissiles) {
    combosDetected.push('cyber_plus_missiles');
  }
  if (hasCommando && hasAir) {
    combosDetected.push('commando_plus_airstrike');
  }
  if (hasBlockade && hasPsyops) {
    combosDetected.push('blockade_plus_psyops');
  }

  return { nextStreaks, combosDetected };
}

/**
 * 2. Advances territory integration curve (15% -> 85%) gated by Garrison units.
 */
export function updateTerritoryIntegration(territories: TerritoryState[]): {
  updated: TerritoryState[];
  insurgencyThreatDelta: number;
  resiliencePenalty: number;
  underGarrisonedTerritories: string[];
} {
  let insurgencyThreatDelta = 0;
  let resiliencePenalty = 0;
  const underGarrisonedTerritories: string[] = [];

  const updated = territories.map((t) => {
    if (!t.isConquered) return t;

    const months = t.monthsSinceConquest + 1;
    const hasSufficientGarrison = t.assignedGarrisonUnits >= t.requiredGarrisonUnits;

    let nextProgress = t.pacificationProgress;
    if (hasSufficientGarrison) {
      const step = t.stabilizationInvested ? 0.25 : 0.15;
      nextProgress = Math.min(0.85, Number((t.pacificationProgress + step).toFixed(2)));
    } else {
      insurgencyThreatDelta += 4;
      resiliencePenalty += 1;
      underGarrisonedTerritories.push(t.nameHe);
    }

    return {
      ...t,
      monthsSinceConquest: months,
      pacificationProgress: nextProgress,
      stabilizationInvested: false,
    };
  });

  return { updated, insurgencyThreatDelta, resiliencePenalty, underGarrisonedTerritories };
}

/**
 * 3. Evaluates all 8 independent rules in parallel (zero short-circuiting).
 */
export function evaluateMonthlyBalance(
  snap: MonthlyActionSnapshot,
  difficulty: DifficultyLevel
): BalanceAdjustments {
  const strictness = difficulty === 'iron' ? 1.35 : difficulty === 'strategic' ? 1.15 : 1.0;

  const out: BalanceAdjustments = {
    resilienceEconomyFactor: 1.0,
    upkeepMultiplierDelta: 0,
    munitionsCostMultiplier: 1.0,
    abilityCostMultipliers: {},
    rdEfficiencyMultiplier: 1.0,
    regionalThreatDelta: 0,
    resilienceDelta: 0,
    activeSynergyBonuses: [],
    reportNotices: [],
  };

  // Rule 1: Conquest tempo & macro overextension (>= boundary fixed)
  const conquestLimit = difficulty === 'balanced' ? 3 : difficulty === 'strategic' ? 2 : 1;
  const unpacifiedCount = snap.territories.filter(
    (t) => t.isConquered && t.pacificationProgress < 0.65
  ).length;

  if (
    snap.conquestsLast3Months >= conquestLimit ||
    snap.heavyStrikesThisMonth >= 4 ||
    unpacifiedCount >= 2
  ) {
    out.upkeepMultiplierDelta += 0.14 * strictness + unpacifiedCount * 0.05;
    out.regionalThreatDelta += Math.round(10 * strictness);
    out.reportNotices.push({
      type: 'warning',
      messageHe: `עומס שליטה והתרחבות (${unpacifiedCount} טריטוריות בייצוב): עלויות התחזוקה והמתיחות האזורית עלו.`,
    });
  } else if (snap.heavyStrikesThisMonth === 0 && snap.conquestsLast3Months === 0) {
    // Natural calm-month threat cool-down
    out.regionalThreatDelta -= 2;
  }

  // Rule 2: Asymmetric policy transition ramp notice
  if (snap.turnsSincePolicyChange === 0) {
    out.reportNotices.push({
      type: 'info',
      messageHe: 'הסתגלות משקית: יתרונות המדיניות החדשה פועלים החודש ב־50% ויבשילו ל־100% בחודש הבא.',
    });
  }

  // Rule 3: Munitions overdraft escalation
  if (snap.munitionsUsedThisMonth > snap.munitionsMaxCapacity) {
    const overdraftRatio =
      (snap.munitionsUsedThisMonth - snap.munitionsMaxCapacity) /
      Math.max(1, snap.munitionsMaxCapacity);
    out.munitionsCostMultiplier += Math.min(0.8, overdraftRatio * 0.6 * strictness);
    out.reportNotices.push({
      type: 'warning',
      messageHe: 'חריגה ממלאי החימוש החודשי: פתיחת מאגרי חירום גררה היטל עלות מבצעית.',
    });
  }

  // Rule 4: Repeated single-ability adaptation (outputs per-ability multipliers for next turn UI)
  for (const [ability, streak] of Object.entries(snap.repeatedAbilityCounts)) {
    if (streak >= 2) {
      const mult = Number((1 + 0.18 * (streak - 1) * strictness).toFixed(2));
      out.abilityCostMultipliers[ability] = mult;
      const abilityLabel = ABILITY_LABELS_HE[ability] || ability;
      out.reportNotices.push({
        type: 'warning',
        messageHe: `הסתגלות אויב מול ${abilityLabel} (רצף ${streak}): עלות השימוש בתור הבא עלתה ל־x${mult}.`,
      });
    }
  }

  // Rule 5: Prolonged reserve call-up (Tzav 8)
  if (snap.reserveCallupConsecutiveMonths > 2) {
    out.upkeepMultiplierDelta += 0.12 * strictness;
    out.resilienceDelta -= Math.round(3 * strictness);
    out.resilienceEconomyFactor -= 0.06 * strictness;
    out.reportNotices.push({
      type: 'warning',
      messageHe: 'שחיקת צו 8 ממושך: שחרור חלקי של המילואים ישיב תפוקה אזרחית וחוסן עורף.',
    });
  }

  // Rule 6: R&D branch diminishing returns
  if (snap.rdBranchStreak.months >= 3) {
    out.rdEfficiencyMultiplier = Math.max(0.65, 1.0 - 0.12 * (snap.rdBranchStreak.months - 2));
    const branchLabel = BRANCH_LABELS_HE[snap.rdBranchStreak.branch] || snap.rdBranchStreak.branch;
    out.reportNotices.push({
      type: 'info',
      messageHe: `תשואה שולית פוחתת בענף ${branchLabel}: גיוון לענף מו״פ נוסף ישפר יעילות.`,
    });
  }

  // Rule 7: Home-front resilience friction (applied post-cap)
  if (snap.homeFrontResilience < 50) {
    const penalty = snap.homeFrontResilience < 30 ? 0.22 : 0.1;
    out.resilienceEconomyFactor -= penalty * strictness;
    out.reportNotices.push({
      type: 'warning',
      messageHe: 'חוסן עורף נמוך פוגע בתפוקת המשק — חזק הגנה אווירית וביצור יישובים.',
    });
  }

  // Rule 8: Neglecting intel & diplomacy
  if (snap.diplomacyOrIntelLast3Months === 0 && snap.currentTurn >= 3) {
    out.regionalThreatDelta += 8;
    out.reportNotices.push({
      type: 'info',
      messageHe: 'היעדר ביון ודיפלומטיה מגביר מתיחות אזורית ומשאיר את ערפל המודיעין גבוה.',
    });
  }

  // Combined Arms Synergies
  if (snap.activeCombosThisMonth.includes('ew_plus_airstrike')) {
    out.activeSynergyBonuses.push('ל״א + תקיפה אווירית (-65% אבדות, +35% נזק)');
    out.reportNotices.push({
      type: 'synergy',
      messageHe: 'סינרגיה מבצעית: שיבוש מכ״מים במקביל לגיחות הפחית דרמטית את סיכוני הטייסות.',
    });
  }
  if (snap.activeCombosThisMonth.includes('cyber_plus_missiles')) {
    out.activeSynergyBonuses.push('סייבר + טילים (עקיפת 50% ביצורים)');
    out.reportNotices.push({
      type: 'synergy',
      messageHe: 'סינרגיה מבצעית: חדירת הסייבר חשפה מטרות איכות למטח הטילים המדויקים.',
    });
  }
  if (snap.activeCombosThisMonth.includes('commando_plus_airstrike')) {
    out.activeSynergyBonuses.push('קומנדו + אוויר (x1.5 שלל מחקר וכסף)');
  }
  if (snap.activeCombosThisMonth.includes('blockade_plus_psyops')) {
    out.activeSynergyBonuses.push('סגר + תודעה (-25% התנגדות לכיבוש)');
  }

  return out;
}

/**
 * 4. Computes monthly income, S-Curve growth, and overdraft munitions surcharge.
 */
export function calculateMonthlyEconomy(
  econ: EconomyInputs,
  bal: BalanceAdjustments
): {
  grossIncome: number;
  totalUpkeep: number;
  overdraftSurcharge: number;
  netCashFlow: number;
  nextBaseIsraelGdp: number;
  effectiveBonusPct: number;
  gdpCeiling: number;
  actualBaseGrowth: number;
} {
  const positiveRamp = econ.turnsSincePolicyChange === 0 ? 0.5 : 1.0;

  let policyIncomePct = 0;
  let policyUpkeepPct = 0;
  let maxRawGrowth = 2;

  if (econ.policy === 'growth') {
    policyIncomePct = 0.18 * positiveRamp;
    policyUpkeepPct = 0.1;
    maxRawGrowth = 3;
  } else if (econ.policy === 'balanced') {
    maxRawGrowth = 2;
  } else if (econ.policy === 'emergency') {
    policyIncomePct = -0.1;
    policyUpkeepPct = -0.25 * positiveRamp;
    maxRawGrowth = 1;
  }

  const gdpCeiling = 160 + econ.infrastructureTotalLevel * 12;
  const headroomRatio = Math.max(0, 1 - econ.baseIsraelGdp / gdpCeiling);
  const resilienceGrowthBonus = econ.homeFrontResilience >= 80 ? 1 : 0;
  const actualBaseGrowth = Number(((maxRawGrowth + resilienceGrowthBonus) * headroomRatio).toFixed(2));
  const nextBaseIsraelGdp = Number((econ.baseIsraelGdp + actualBaseGrowth).toFixed(2));

  const conqueredIncome = econ.territories
    .filter((t) => t.isConquered)
    .reduce((sum, t) => sum + t.baseGdp * t.pacificationProgress, 0);

  const uncappedBonusPct = Math.max(0, policyIncomePct + econ.techIncomePctBonus);
  const cappedBonusPct = Math.min(MAX_POSITIVE_INCOME_BONUS_PCT, uncappedBonusPct);
  const negativePolicyFactor = policyIncomePct < 0 ? 1 + policyIncomePct : 1;

  const preFrictionIncome =
    (nextBaseIsraelGdp + econ.techIncomeFlatBonus + econ.tradeAndPeaceIncome + conqueredIncome) *
    (1 + cappedBonusPct) *
    negativePolicyFactor;

  const grossIncome = Math.round(preFrictionIncome * Math.max(0.5, bal.resilienceEconomyFactor));

  const upkeepDiscount = Math.min(0.45, econ.techUpkeepDiscountPct);
  const totalUpkeep = Math.max(
    4,
    Math.round(
      econ.militaryUpkeepBase * (1 - upkeepDiscount) * (1 + policyUpkeepPct + bal.upkeepMultiplierDelta)
    )
  );

  // Connect munitionsCostMultiplier to actual financial overdraft surcharge
  const overdraftUnits = Math.max(0, econ.munitionsUsedThisMonth - econ.munitionsMaxCapacity);
  const overdraftSurcharge = Math.round(
    overdraftUnits * econ.emergencyOverdraftCostBase * bal.munitionsCostMultiplier
  );

  return {
    grossIncome,
    totalUpkeep,
    overdraftSurcharge,
    netCashFlow: grossIncome - totalUpkeep - overdraftSurcharge,
    nextBaseIsraelGdp,
    effectiveBonusPct: Math.round(cappedBonusPct * 100),
    gdpCeiling,
    actualBaseGrowth,
  };
}
