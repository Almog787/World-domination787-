import {
  advanceTurnStreaks,
  BalanceAdjustments,
  BudgetPolicy,
  calculateMonthlyEconomy,
  DifficultyLevel,
  evaluateMonthlyBalance,
  TerritoryState,
  updateTerritoryIntegration,
} from './balanceEngine';
import {
  CrisisCard,
  CrisisOption,
  EndgameCounters,
  EndGameOutcome,
  evaluateEndgame,
  generateAmanAdvisory,
  maybePickCrisisCard,
} from './endgameAndCrisis';

export interface GameTurnState {
  currentTurn: number; // 1 = Jan 2026
  difficulty: DifficultyLevel;
  treasury: number;
  baseIsraelGdp: number;
  infrastructureTotalLevel: number;
  policy: BudgetPolicy;
  lastPolicyChangeTurn: number;
  homeFrontResilience: number;
  regionalThreat: number;

  techIncomeFlatBonus: number;
  techIncomePctBonus: number;
  tradeAndPeaceIncome: number;
  militaryUpkeepBase: number;
  techUpkeepDiscountPct: number;
  monthlyResearchBase: number;
  researchProgressPoints: number;

  munitionsStock: number;
  munitionsMaxCapacity: number;
  monthlyMunitionsProduction: number;
  munitionsUsedThisMonth: number;
  emergencyOverdraftCostBase: number;
  abilityCostMultipliers: Record<string, number>; // Read by UI before clicking an ability

  abilitiesUsedThisTurn: string[];
  previousAbilityStreaks: Record<string, number>;
  conquestHistoryCounts: number[]; // Initialized as [0]
  heavyStrikesThisMonth: number;
  reserveCallupActive: boolean;
  reserveCallupConsecutiveMonths: number;
  rdBranchUsedThisTurn: string;
  rdBranchStreak: { branch: string; months: number };
  diplomacyOrIntelUsedThisTurn: boolean;
  diplomacyOrIntelWindow: number[];

  territories: TerritoryState[];
  endgameCounters: EndgameCounters;
  recentCrisisIds: string[];

  airDefenseInterceptionsThisMonth: number;
  enemyAttackResilienceDamageThisMonth: number;
  strategicClockNaturalStepThisMonth: number;
}

export interface MonthlyReport {
  completedTurn: number;
  economy: {
    grossIncome: number;
    totalUpkeep: number;
    overdraftSurcharge: number;
    netCashFlow: number;
    newTreasury: number;
    effectiveBonusPct: number;
  };
  researchAdded: number;
  airDefenseInterceptions: number;
  underGarrisonedTerritories: string[];
  balanceNotices: BalanceAdjustments['reportNotices'];
  activeSynergies: string[];
  amanAdvisory: string[];
  regionalControlPct: number;
  crisisCard: CrisisCard | null;
  outcome: EndGameOutcome;
}

export function createInitialGameState(
  territories: TerritoryState[],
  difficulty: DifficultyLevel = 'balanced'
): GameTurnState {
  return {
    currentTurn: 1,
    difficulty,
    treasury: 120,
    baseIsraelGdp: 80,
    infrastructureTotalLevel: 0,
    policy: 'balanced',
    lastPolicyChangeTurn: -10, // No transition penalty on turn 1
    homeFrontResilience: 85,
    regionalThreat: 25,
    techIncomeFlatBonus: 0,
    techIncomePctBonus: 0,
    tradeAndPeaceIncome: 0,
    militaryUpkeepBase: 28,
    techUpkeepDiscountPct: 0,
    monthlyResearchBase: 10,
    researchProgressPoints: 0,
    munitionsStock: 12,
    munitionsMaxCapacity: 16,
    monthlyMunitionsProduction: 8,
    munitionsUsedThisMonth: 0,
    emergencyOverdraftCostBase: 8,
    abilityCostMultipliers: {},
    abilitiesUsedThisTurn: [],
    previousAbilityStreaks: {},
    conquestHistoryCounts: [0],
    heavyStrikesThisMonth: 0,
    reserveCallupActive: false,
    reserveCallupConsecutiveMonths: 0,
    rdBranchUsedThisTurn: '',
    rdBranchStreak: { branch: 'none', months: 0 },
    diplomacyOrIntelUsedThisTurn: false,
    diplomacyOrIntelWindow: [],
    territories,
    endgameCounters: {
      lowResilienceStreak: 0,
      insolvencyStreak: 0,
      strategicThreatClock: 10,
    },
    recentCrisisIds: [],
    airDefenseInterceptionsThisMonth: 0,
    enemyAttackResilienceDamageThisMonth: 0,
    strategicClockNaturalStepThisMonth: 4,
  };
}

export function switchBudgetPolicy(state: GameTurnState, newPolicy: BudgetPolicy): GameTurnState {
  if (state.policy === newPolicy) return state;
  return {
    ...state,
    policy: newPolicy,
    lastPolicyChangeTurn: state.currentTurn,
  };
}

export function recordTerritoryConquest(state: GameTurnState, territoryId: string): GameTurnState {
  const counts = state.conquestHistoryCounts.length > 0 ? [...state.conquestHistoryCounts] : [0];
  counts[counts.length - 1] += 1;

  return {
    ...state,
    conquestHistoryCounts: counts,
    territories: state.territories.map((t) =>
      t.id === territoryId
        ? {
            ...t,
            isConquered: true,
            hasPeaceTreaty: false,
            monthsSinceConquest: 0,
            pacificationProgress: 0.15,
          }
        : t
    ),
  };
}

export function applyCrisisChoice(state: GameTurnState, option: CrisisOption): GameTurnState {
  const fx = option.effects;
  const nextMaxMunitions = Math.max(4, state.munitionsMaxCapacity + (fx.munitionsCapacityDelta ?? 0));
  const nextMonthlyProd =
    state.monthlyMunitionsProduction + Math.max(0, Math.floor((fx.munitionsCapacityDelta ?? 0) / 2));

  return {
    ...state,
    treasury: state.treasury + (fx.treasuryDelta ?? 0),
    homeFrontResilience: Math.min(100, Math.max(0, state.homeFrontResilience + (fx.resilienceDelta ?? 0))),
    regionalThreat: Math.min(100, Math.max(0, state.regionalThreat + (fx.regionalThreatDelta ?? 0))),
    munitionsMaxCapacity: nextMaxMunitions,
    monthlyMunitionsProduction: nextMonthlyProd,
    munitionsStock: Math.min(
      nextMaxMunitions,
      Math.max(0, state.munitionsStock + (fx.munitionsStockDelta ?? 0))
    ),
    researchProgressPoints: Math.max(0, state.researchProgressPoints + (fx.researchPointsDelta ?? 0)),
    endgameCounters: {
      ...state.endgameCounters,
      strategicThreatClock: Math.min(
        100,
        Math.max(0, state.endgameCounters.strategicThreatClock + (fx.strategicThreatClockDelta ?? 0))
      ),
    },
  };
}

export function executeMonthlyTurn(state: GameTurnState): {
  nextState: GameTurnState;
  report: MonthlyReport;
} {
  // Step 1: Compute policy transition BEFORE incrementing currentTurn (preserves month-0 50% ramp)
  const turnsSincePolicyChange = Math.max(0, state.currentTurn - state.lastPolicyChangeTurn);

  const nextReserveMonths = state.reserveCallupActive
    ? state.reserveCallupConsecutiveMonths + 1
    : 0;

  const nextRdBranchStreak =
    state.rdBranchUsedThisTurn && state.rdBranchUsedThisTurn === state.rdBranchStreak.branch
      ? { branch: state.rdBranchUsedThisTurn, months: state.rdBranchStreak.months + 1 }
      : { branch: state.rdBranchUsedThisTurn || 'none', months: state.rdBranchUsedThisTurn ? 1 : 0 };

  const nextDipWindow = [
    ...state.diplomacyOrIntelWindow.slice(-2),
    state.diplomacyOrIntelUsedThisTurn ? 1 : 0,
  ];
  const diplomacyOrIntelLast3Months = nextDipWindow.reduce((a, b) => a + b, 0);
  const conquestsLast3Months = state.conquestHistoryCounts.slice(-3).reduce((a, b) => a + b, 0);

  // Step 2: Consecutive streaks & Combined Arms combos
  const { nextStreaks, combosDetected } = advanceTurnStreaks(
    state.previousAbilityStreaks,
    new Set(state.abilitiesUsedThisTurn)
  );

  // Step 3: Territory integration & Garrison insurgency check
  const integrationResult = updateTerritoryIntegration(state.territories);

  // Step 4: Parallel balance rules
  const balanceAdjustments = evaluateMonthlyBalance(
    {
      conquestsLast3Months,
      heavyStrikesThisMonth: state.heavyStrikesThisMonth,
      turnsSincePolicyChange,
      currentTurn: state.currentTurn,
      repeatedAbilityCounts: nextStreaks,
      reserveCallupConsecutiveMonths: nextReserveMonths,
      rdBranchStreak: nextRdBranchStreak,
      diplomacyOrIntelLast3Months,
      homeFrontResilience: state.homeFrontResilience,
      activeCombosThisMonth: combosDetected,
      munitionsUsedThisMonth: state.munitionsUsedThisMonth,
      munitionsMaxCapacity: state.munitionsMaxCapacity,
      territories: integrationResult.updated,
    },
    state.difficulty
  );

  if (integrationResult.underGarrisonedTerritories.length > 0) {
    balanceAdjustments.reportNotices.unshift({
      type: 'warning',
      messageHe: `התנגדות מקומית עקב חוסר בחיל־מצב (${integrationResult.underGarrisonedTerritories.join(', ')}): האינטגרציה נעצרה, מתיחות +${integrationResult.insurgencyThreatDelta}, חוסן -${integrationResult.resiliencePenalty}%.`,
    });
  }

  // Step 5: Monthly economy (S-Curve + +70% cap + overdraft surcharge)
  const economyResult = calculateMonthlyEconomy(
    {
      baseIsraelGdp: state.baseIsraelGdp,
      infrastructureTotalLevel: state.infrastructureTotalLevel,
      policy: state.policy,
      turnsSincePolicyChange,
      techIncomeFlatBonus: state.techIncomeFlatBonus,
      techIncomePctBonus: state.techIncomePctBonus,
      tradeAndPeaceIncome: state.tradeAndPeaceIncome,
      militaryUpkeepBase: state.militaryUpkeepBase,
      techUpkeepDiscountPct: state.techUpkeepDiscountPct,
      homeFrontResilience: state.homeFrontResilience,
      munitionsUsedThisMonth: state.munitionsUsedThisMonth,
      munitionsMaxCapacity: state.munitionsMaxCapacity,
      emergencyOverdraftCostBase: state.emergencyOverdraftCostBase,
      territories: integrationResult.updated,
    },
    balanceAdjustments
  );

  const newTreasury = state.treasury + economyResult.netCashFlow;

  // Step 6: R&D & Munitions replenishment
  const policyResearchBonus = state.policy === 'growth' ? 5 : 0;
  const researchAdded = Math.round(
    (state.monthlyResearchBase + policyResearchBonus) * balanceAdjustments.rdEfficiencyMultiplier
  );

  const remainingMunitions = Math.max(0, state.munitionsStock - state.munitionsUsedThisMonth);
  const nextMunitionsStock = Math.min(
    state.munitionsMaxCapacity,
    remainingMunitions + state.monthlyMunitionsProduction
  );

  // Step 7: Home-front resilience & regional threat updates
  const policyResilienceDelta =
    state.policy === 'growth' ? 1 : state.policy === 'emergency' ? -1 : 0;
  const nextResilience = Math.min(
    100,
    Math.max(
      0,
      state.homeFrontResilience +
        policyResilienceDelta +
        balanceAdjustments.resilienceDelta -
        integrationResult.resiliencePenalty -
        state.enemyAttackResilienceDamageThisMonth
    )
  );

  const nextRegionalThreat = Math.min(
    100,
    Math.max(
      0,
      state.regionalThreat +
        balanceAdjustments.regionalThreatDelta +
        integrationResult.insurgencyThreatDelta
    )
  );

  // Step 8: Endgame evaluation & Crisis Card
  const endgame = evaluateEndgame(
    integrationResult.updated,
    nextResilience,
    newTreasury,
    state.endgameCounters,
    state.strategicClockNaturalStepThisMonth,
    state.difficulty
  );

  const crisisCard =
    endgame.outcome.status === 'ongoing'
      ? maybePickCrisisCard(state.currentTurn, state.recentCrisisIds)
      : null;

  const amanAdvisory = generateAmanAdvisory({
    regionalThreat: nextRegionalThreat,
    strategicThreatClock: endgame.nextCounters.strategicThreatClock,
    underGarrisonedTerritories: integrationResult.underGarrisonedTerritories,
    munitionsStock: nextMunitionsStock,
    munitionsMaxCapacity: state.munitionsMaxCapacity,
    homeFrontResilience: nextResilience,
  });

  // Step 9: Advance turn counter ONLY at the very end
  const nextState: GameTurnState = {
    ...state,
    currentTurn: state.currentTurn + 1,
    treasury: newTreasury,
    baseIsraelGdp: economyResult.nextBaseIsraelGdp,
    homeFrontResilience: nextResilience,
    regionalThreat: nextRegionalThreat,
    researchProgressPoints: state.researchProgressPoints + researchAdded,
    munitionsStock: nextMunitionsStock,
    munitionsUsedThisMonth: 0,
    abilityCostMultipliers: balanceAdjustments.abilityCostMultipliers,
    abilitiesUsedThisTurn: [],
    previousAbilityStreaks: nextStreaks,
    conquestHistoryCounts: [...state.conquestHistoryCounts.slice(-2), 0],
    heavyStrikesThisMonth: 0,
    reserveCallupConsecutiveMonths: nextReserveMonths,
    rdBranchUsedThisTurn: '',
    rdBranchStreak: nextRdBranchStreak,
    diplomacyOrIntelUsedThisTurn: false,
    diplomacyOrIntelWindow: nextDipWindow,
    territories: integrationResult.updated,
    endgameCounters: endgame.nextCounters,
    recentCrisisIds: crisisCard
      ? [...state.recentCrisisIds, crisisCard.id].slice(-5)
      : state.recentCrisisIds,
    airDefenseInterceptionsThisMonth: 0,
    enemyAttackResilienceDamageThisMonth: 0,
  };

  const report: MonthlyReport = {
    completedTurn: state.currentTurn,
    economy: {
      grossIncome: economyResult.grossIncome,
      totalUpkeep: economyResult.totalUpkeep,
      overdraftSurcharge: economyResult.overdraftSurcharge,
      netCashFlow: economyResult.netCashFlow,
      newTreasury,
      effectiveBonusPct: economyResult.effectiveBonusPct,
    },
    researchAdded,
    airDefenseInterceptions: state.airDefenseInterceptionsThisMonth,
    underGarrisonedTerritories: integrationResult.underGarrisonedTerritories,
    balanceNotices: balanceAdjustments.reportNotices,
    activeSynergies: balanceAdjustments.activeSynergyBonuses,
    amanAdvisory,
    regionalControlPct: endgame.regionalControlPct,
    crisisCard,
    outcome: endgame.outcome,
  };

  return { nextState, report };
}
