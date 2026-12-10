import {
  advanceTurnStreaks,
  BalanceAdjustments,
  BudgetPolicy,
  calculateMonthlyEconomy,
  DifficultyLevel as BalanceDifficulty,
  evaluateMonthlyBalance,
  TerritoryState,
  updateTerritoryIntegration,
} from './balanceEngine';
import {
  CrisisCard,
  EndgameCounters,
  EndGameOutcome,
  evaluateEndgame,
  generateAmanAdvisory,
} from './endgameAndCrisis';
import {
  computeTelegraphedIntents,
  resolveRegionalAiTurn,
} from './aiEngine';
import {
  generateMonthlyCabinetRecommendations,
  pickStoryletOrCrisis,
  recordTriggeredStorylet,
} from './storyletEngine';
import {
  AdvisorRecommendation,
  DifficultyLevel,
  IsraelState,
  MapArcFlow,
  Nation,
  StoryletState,
  TelegraphedIntent,
  TurnEventEntry,
} from '../types/game';

export interface CoreTurnPipelineInput {
  currentTurn: number;
  difficulty: DifficultyLevel;
  balanceDifficulty: BalanceDifficulty;
  policy: BudgetPolicy;
  policyStabilityDelta: number;
  israel: IsraelState;
  nations: Nation[];
  territories: TerritoryState[];
  infrastructureTotalLevel: number;
  techIncomeFlatBonus: number;
  techIncomePctBonus: number;
  tradeAndPeaceIncome: number;
  militaryUpkeepBase: number;
  techUpkeepDiscountPct: number;
  rdBranchUsed: string;
  monthlyResearchBase: number;
  airInterceptChance: number;
  defensePower: number;
  jointDefensePartnersCount: number;
  techClarityBoost: number;
}

export interface CoreTurnPipelineResult {
  nextTurn: number;
  nextTreasury: number;
  nextBaseIsraelGdp: number;
  nextStability: number;
  nextLegitimacy: number;
  nextRegionalThreat: number;
  nextMunitionsStock: number;
  researchAdded: number;
  nextRngSeed: number;
  nextTradeDisruptionTurnsLeft: number;
  nextTradeDisruptionPct: number;
  nextArmorBrigades: number;
  nextStreaks: Record<string, number>;
  combosDetected: string[];
  nextReserveMonths: number;
  nextRdBranchStreak: { branch: string; months: number };
  nextDipWindow: number[];
  nextNations: Nation[];
  updatedTerritories: TerritoryState[];
  underGarrisonedTerritories: string[];
  balanceAdjustments: BalanceAdjustments;
  economyResult: ReturnType<typeof calculateMonthlyEconomy>;
  endgame: {
    regionalControlPct: number;
    nextCounters: EndgameCounters;
    outcome: EndGameOutcome;
  };
  crisisCard: CrisisCard | null;
  nextStoryletState: StoryletState;
  amanAdvisory: string[];
  telegraphedIntents: TelegraphedIntent[];
  mapArcFlows: MapArcFlow[];
  aiEvents: TurnEventEntry[];
  aiIntentSummaryHe: string[];
  blockedCount: number;
  nextCabinetRecommendations: AdvisorRecommendation[];
  effectiveTradeDisruptionPct: number;
}

/**
 * Pure, DOM-free Single Source of Truth turn pipeline used by both the browser game engine
 * (`gameEngine.ts`) and automated Monte Carlo simulations (`tests/monteCarlo.spec.ts`).
 */
export function runCoreTurnPipeline(input: CoreTurnPipelineInput): CoreTurnPipelineResult {
  const { israel, currentTurn } = input;

  // Step 1: Policy transition ramp BEFORE incrementing turn counter
  const turnsSincePolicyChange = Math.max(0, currentTurn - (israel.lastPolicyChangeTurn ?? -10));
  const nextReserveMonths =
    israel.reserveMobilizedTurns > 0 ? (israel.reserveCallupConsecutiveMonths || 0) + 1 : 0;

  const nextRdBranchStreak =
    input.rdBranchUsed && input.rdBranchUsed === israel.rdBranchStreak?.branch
      ? { branch: input.rdBranchUsed, months: (israel.rdBranchStreak?.months || 0) + 1 }
      : { branch: input.rdBranchUsed || 'none', months: input.rdBranchUsed ? 1 : 0 };

  const nextDipWindow = [
    ...(israel.diplomacyOrIntelWindow || []).slice(-2),
    israel.diplomacyOrIntelUsedThisTurn ? 1 : 0,
  ];
  const diplomacyOrIntelLast3Months = nextDipWindow.reduce((a, b) => a + b, 0);
  const conquestsLast3Months = (israel.conquestHistoryCounts || [0])
    .slice(-3)
    .reduce((a, b) => a + b, 0);

  // Step 2: Consecutive streaks & Combined Arms combos
  const { nextStreaks, combosDetected } = advanceTurnStreaks(
    israel.previousAbilityStreaks || {},
    new Set(israel.abilitiesUsedThisTurn || [])
  );

  // Step 3: Territory integration & Garrison insurgency check
  const integrationResult = updateTerritoryIntegration(input.territories);
  const integrationById = new Map(integrationResult.updated.map((t) => [t.id, t]));

  // Step 4: Parallel balance rules
  const balanceAdjustments = evaluateMonthlyBalance(
    {
      conquestsLast3Months,
      heavyStrikesThisMonth: israel.heavyStrikesThisMonth || 0,
      turnsSincePolicyChange,
      currentTurn,
      repeatedAbilityCounts: nextStreaks,
      reserveCallupConsecutiveMonths: nextReserveMonths,
      rdBranchStreak: nextRdBranchStreak,
      diplomacyOrIntelLast3Months,
      homeFrontResilience: israel.stability,
      activeCombosThisMonth: combosDetected,
      munitionsUsedThisMonth: israel.munitionsUsedThisMonth || 0,
      munitionsMaxCapacity: israel.munitionsMaxCapacity || 16,
      territories: integrationResult.updated,
    },
    input.balanceDifficulty
  );

  if (integrationResult.underGarrisonedTerritories.length > 0) {
    balanceAdjustments.reportNotices.unshift({
      type: 'warning',
      messageHe: `התנגדות מקומית עקב חוסר בחיל־מצב (${integrationResult.underGarrisonedTerritories.join(', ')}): האינטגרציה נעצרה, מתיחות +${integrationResult.insurgencyThreatDelta}, חוסן -${integrationResult.resiliencePenalty}%.`,
    });
  }

  // Apply Yemen Red Sea shipping disruption cut to trade income (25%-45% when active)
  const effectiveTradeDisruptionPct =
    (israel.tradeDisruptionTurnsLeft ?? 0) > 0 ? (israel.tradeDisruptionPct ?? 0) : 0;
  const effectiveTradeIncome = Math.round(
    input.tradeAndPeaceIncome * (1 - effectiveTradeDisruptionPct / 100)
  );

  if (effectiveTradeDisruptionPct > 0) {
    balanceAdjustments.reportNotices.push({
      type: 'warning',
      messageHe: `שיבוש ספנות בים סוף מקצץ החודש ${effectiveTradeDisruptionPct}% מהכנסות הסחר הבינלאומי.`,
    });
  }

  // Step 5: Monthly economy (S-Curve + +70% cap + overdraft surcharge)
  const economyResult = calculateMonthlyEconomy(
    {
      baseIsraelGdp: israel.baseIncome,
      infrastructureTotalLevel: input.infrastructureTotalLevel,
      policy: input.policy,
      turnsSincePolicyChange,
      techIncomeFlatBonus: input.techIncomeFlatBonus,
      techIncomePctBonus: input.techIncomePctBonus,
      tradeAndPeaceIncome: effectiveTradeIncome,
      militaryUpkeepBase: input.militaryUpkeepBase,
      techUpkeepDiscountPct: input.techUpkeepDiscountPct,
      homeFrontResilience: israel.stability,
      munitionsUsedThisMonth: israel.munitionsUsedThisMonth || 0,
      munitionsMaxCapacity: israel.munitionsMaxCapacity || 16,
      emergencyOverdraftCostBase: israel.emergencyOverdraftCostBase || 8,
      territories: integrationResult.updated,
    },
    balanceAdjustments
  );

  // Step 6: R&D & Munitions replenishment
  const researchAdded = Math.max(
    4,
    Math.round(input.monthlyResearchBase * balanceAdjustments.rdEfficiencyMultiplier)
  );
  const remainingMunitions = Math.max(0, israel.munitionsStock);
  const nextMunitionsStock = Math.min(
    israel.munitionsMaxCapacity,
    remainingMunitions + israel.monthlyMunitionsProduction
  );

  // Step 7: Regional AI resolution (deterministic Mulberry32)
  const aiResult = resolveRegionalAiTurn({
    israel,
    nations: input.nations,
    turnNumber: currentTurn,
    difficulty: input.difficulty,
    airInterceptChance: input.airInterceptChance,
    defensePower: input.defensePower,
    jointDefensePartnersCount: input.jointDefensePartnersCount,
    techClarityBoost: input.techClarityBoost,
    integrationById,
  });

  const nextTreasury = israel.treasury + economyResult.netCashFlow + aiResult.nextTreasuryDelta;
  const stabilityRecovery = nextTreasury > 10 && israel.stability < 95 ? 2 : 0;
  const nextStability = Math.min(
    100,
    Math.max(
      0,
      israel.stability +
        input.policyStabilityDelta +
        balanceAdjustments.resilienceDelta -
        integrationResult.resiliencePenalty -
        aiResult.enemyResilienceDamage +
        stabilityRecovery
    )
  );

  const heavyStrikeLegitimacyPenalty =
    (israel.heavyStrikesThisMonth || 0) >= 3
      ? -3
      : (israel.heavyStrikesThisMonth || 0) === 0
        ? 1
        : 0;
  const nextLegitimacy = Math.min(
    100,
    Math.max(
      0,
      (israel.legitimacy ?? 78) + heavyStrikeLegitimacyPenalty + aiResult.legitimacyDelta
    )
  );

  const nextRegionalThreat = Math.min(
    100,
    Math.max(
      0,
      (israel.regionalThreat ?? 25) +
        balanceAdjustments.regionalThreatDelta +
        integrationResult.insurgencyThreatDelta
    )
  );

  // Iran Strategic Clock step
  const iran = aiResult.nextNations.find((n) => n.id === 'iran');
  let clockStep = 4;
  if (
    !iran ||
    iran.relation === 'CONQUERED' ||
    iran.relation === 'PEACE' ||
    iran.relation === 'ALLIED'
  ) {
    clockStep = 0;
  } else {
    if (iran.sanctionedTurnsLeft > 0) clockStep -= 2;
    if (iran.cyberDisruptedTurnsLeft > 0 || (iran.blockadedTurnsLeft || 0) > 0) clockStep -= 1;
    clockStep = Math.max(1, clockStep);
  }

  // Step 8: Endgame evaluation, QBN Storylets & AMAN Advisory
  const updatedTerritories = aiResult.nextNations.map((n) => ({
    id: n.id,
    nameHe: n.nameHe,
    baseGdp: n.gdpPerTurn,
    isConquered: n.relation === 'CONQUERED',
    hasPeaceTreaty: n.relation === 'PEACE' || n.relation === 'ALLIED',
    monthsSinceConquest: n.monthsSinceConquest ?? 0,
    pacificationProgress: n.pacificationProgress ?? 0.15,
    assignedGarrisonUnits: n.assignedGarrisonUnits ?? 0,
    requiredGarrisonUnits: n.requiredGarrisonUnits ?? 2,
    stabilizationInvested: n.stabilizationInvested ?? false,
  }));

  const endgame = evaluateEndgame(
    updatedTerritories,
    nextStability,
    nextTreasury,
    israel.endgameCounters,
    clockStep,
    input.balanceDifficulty
  );

  const tempNextIsrael: IsraelState = {
    ...israel,
    treasury: nextTreasury,
    baseIncome: economyResult.nextBaseIsraelGdp,
    stability: nextStability,
    legitimacy: nextLegitimacy,
    rngSeed: aiResult.nextRngSeed,
    tradeDisruptionTurnsLeft: aiResult.nextTradeDisruptionTurnsLeft,
    tradeDisruptionPct: aiResult.nextTradeDisruptionPct,
    regionalThreat: nextRegionalThreat,
    munitionsStock: nextMunitionsStock,
    endgameCounters: endgame.nextCounters,
  };

  const crisisCard =
    endgame.outcome.status === 'ongoing'
      ? pickStoryletOrCrisis({
          turnNumber: currentTurn,
          israel: tempNextIsrael,
          nations: aiResult.nextNations,
          storyletState: israel.storyletState || { tags: [], cooldowns: {}, triggerCounts: {} },
        })
      : null;

  const nextStoryletState = crisisCard
    ? recordTriggeredStorylet(
        israel.storyletState || { tags: [], cooldowns: {}, triggerCounts: {} },
        crisisCard.id,
        currentTurn
      )
    : israel.storyletState || { tags: [], cooldowns: {}, triggerCounts: {} };

  const amanAdvisory = generateAmanAdvisory({
    regionalThreat: nextRegionalThreat,
    strategicThreatClock: endgame.nextCounters.strategicThreatClock,
    underGarrisonedTerritories: integrationResult.underGarrisonedTerritories,
    munitionsStock: nextMunitionsStock,
    munitionsMaxCapacity: israel.munitionsMaxCapacity,
    homeFrontResilience: nextStability,
    legitimacy: nextLegitimacy,
    tradeDisruptionPct: aiResult.nextTradeDisruptionPct,
  });

  const telegraphedIntents = computeTelegraphedIntents({
    israel: tempNextIsrael,
    nations: aiResult.nextNations,
    difficulty: input.difficulty,
    turnNumber: currentTurn + 1,
  });

  const nextCabinetRecommendations = generateMonthlyCabinetRecommendations(
    tempNextIsrael,
    aiResult.nextNations,
    currentTurn + 1
  );

  return {
    nextTurn: currentTurn + 1,
    nextTreasury,
    nextBaseIsraelGdp: economyResult.nextBaseIsraelGdp,
    nextStability,
    nextLegitimacy,
    nextRegionalThreat,
    nextMunitionsStock,
    researchAdded,
    nextRngSeed: aiResult.nextRngSeed,
    nextTradeDisruptionTurnsLeft: aiResult.nextTradeDisruptionTurnsLeft,
    nextTradeDisruptionPct: aiResult.nextTradeDisruptionPct,
    nextArmorBrigades: Math.max(2, israel.armorBrigades - aiResult.armorLoss),
    nextStreaks,
    combosDetected,
    nextReserveMonths,
    nextRdBranchStreak,
    nextDipWindow,
    nextNations: aiResult.nextNations,
    updatedTerritories,
    underGarrisonedTerritories: integrationResult.underGarrisonedTerritories,
    balanceAdjustments,
    economyResult,
    endgame,
    crisisCard,
    nextStoryletState,
    amanAdvisory,
    telegraphedIntents,
    mapArcFlows: aiResult.mapArcFlows,
    aiEvents: aiResult.events,
    aiIntentSummaryHe: aiResult.aiIntentSummaryHe,
    blockedCount: aiResult.blockedCount,
    nextCabinetRecommendations,
    effectiveTradeDisruptionPct,
  };
}
