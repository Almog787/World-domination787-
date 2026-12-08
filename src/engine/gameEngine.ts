import {
  AttackType,
  DefenseActionType,
  DifficultyLevel,
  DiplomacyActionType,
  EconomicPolicy,
  EspionageActionType,
  GameSnapshot,
  IsraelState,
  Nation,
  NationalScoreBreakdown,
  TurnEventEntry,
  TurnSummaryReport,
} from '../types/game';
import {
  createInitialIsraelState,
  createInitialNations,
  ECONOMIC_POLICY_CONFIG,
  ECONOMY_PROJECTS,
  INITIAL_TECH_TREE,
} from '../data/middleEastData';
import {
  advanceTurnStreaks,
  BudgetPolicy,
  calculateMonthlyEconomy,
  DifficultyLevel as BalanceDifficulty,
  evaluateMonthlyBalance,
  TerritoryState,
  updateTerritoryIntegration,
} from './balanceEngine';
import {
  computeRegionalControlPct,
  CrisisOption,
  evaluateEndgame,
  generateAmanAdvisory,
  maybePickCrisisCard,
} from './endgameAndCrisis';

export const SAVE_STORAGE_KEY = 'israel_me_strategy_save_v2';

export const ABILITY_MUNITIONS_COST: Record<AttackType, number> = {
  AIR_STRIKE: 2,
  ELECTRONIC_WARFARE: 1,
  NAVAL_BLOCKADE: 2,
  MISSILE_BARRAGE: 3,
  EMP_STRIKE: 3,
  COMMANDO_RAID: 1,
  CYBER_ATTACK: 0,
  GROUND_INVASION: 4,
};

const HEAVY_STRIKE_TYPES = new Set<AttackType>([
  'AIR_STRIKE',
  'MISSILE_BARRAGE',
  'EMP_STRIKE',
  'GROUND_INVASION',
]);

export function toBalanceDifficulty(d: DifficultyLevel): BalanceDifficulty {
  return d === 'IRON' ? 'iron' : d === 'CHALLENGE' ? 'strategic' : 'balanced';
}

function toBudgetPolicy(p: EconomicPolicy): BudgetPolicy {
  return p === 'GROWTH' ? 'growth' : p === 'WAR_ECONOMY' ? 'emergency' : 'balanced';
}

export function nationsToTerritories(nations: Nation[]): TerritoryState[] {
  return nations.map((n) => ({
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
}

export function formatIntelRange(value: number, clarityPct: number): string {
  if (clarityPct >= 80) return `${value}`;
  const uncertainty = Math.max(0.12, (100 - clarityPct) / 140);
  const low = Math.max(1, Math.round(value * (1 - uncertainty)));
  const high = Math.max(low + 2, Math.round(value * (1 + uncertainty)));
  return `~${low}-${high}`;
}

export interface DerivedIsraelStats {
  baseIncome: number;
  econIncome: number;
  techFlatIncome: number;
  incomeBonusPct: number;
  uncappedIncomeBonusPct: number;
  policyIncomeMultiplier: number;
  isPolicyTransitioning: boolean;
  gdpCeiling: number;
  projectedBaseGrowth: number;
  totalIncomePerTurn: number;
  tradeIncome: number;
  conqueredIncome: number;
  upkeepPerTurn: number;
  projectedOverdraftSurcharge: number;
  netIncomePerTurn: number;
  researchPerTurn: number;
  rdEfficiencyMultiplier: number;
  offensePower: number;
  airStrikePower: number;
  groundInvasionPower: number;
  defensePower: number;
  airInterceptChance: number;
  jointDefensePartnersCount: number;
  casualtyReductionPct: number;
  spySuccessBonusPct: number;
  activeSpyNetworksCount: number;
  cyberUnlocked: boolean;
  totalAssignedGarrisons: number;
  availableBrigades: number;
  underGarrisonedCount: number;
  regionalControlPct: number;
  activeCombosThisMonth: string[];
  score: NationalScoreBreakdown;
}

const HEBREW_MONTHS = [
  'ינואר',
  'פברואר',
  'מרץ',
  'אפריל',
  'מאי',
  'יוני',
  'יולי',
  'אוגוסט',
  'ספטמבר',
  'אוקטובר',
  'נובמבר',
  'דצמבר',
];

export function formatTurnDateHe(turn: number): string {
  const startYear = 2026;
  const zeroBased = Math.max(0, turn - 1);
  const year = startYear + Math.floor(zeroBased / 12);
  const monthName = HEBREW_MONTHS[zeroBased % 12];
  return `${monthName} ${year}`;
}

export function computeDerivedStats(
  israel: IsraelState,
  nations: Nation[],
  turnNumber = 1,
  difficulty: DifficultyLevel = 'BALANCED'
): DerivedIsraelStats {
  const unlocked = new Set(israel.unlockedTechIds);
  const policyCfg = ECONOMIC_POLICY_CONFIG[israel.economicPolicy || 'BALANCED'];
  const budgetPolicy = toBudgetPolicy(israel.economicPolicy || 'BALANCED');
  const turnsSincePolicyChange = Math.max(0, turnNumber - (israel.lastPolicyChangeTurn ?? -10));
  const isPolicyTransitioning = turnsSincePolicyChange === 0;

  let techIncomeBonusPct = 0;
  let techFlatIncome = 0;
  let upkeepReductionPct = 0;
  let rpTechBonus = 0;
  let attackBonusPct = 0;
  let airBonusPct = 0;
  let groundBonusPct = 0;
  let defenseBonusPct = 0;
  let casualtyReductionPct = 0;
  let spyBonusPct = 0;

  for (const tech of INITIAL_TECH_TREE) {
    if (!unlocked.has(tech.id)) continue;
    techIncomeBonusPct += tech.incomeBonusPct || 0;
    techFlatIncome += tech.flatIncomeBonus || 0;
    upkeepReductionPct += tech.upkeepReductionPct || 0;
    rpTechBonus += tech.rpPerTurnBonus || 0;
    attackBonusPct += tech.attackBonusPct || 0;
    airBonusPct += tech.airStrikeBonusPct || 0;
    groundBonusPct += tech.groundInvasionBonusPct || 0;
    defenseBonusPct += tech.defenseBonusPct || 0;
    casualtyReductionPct += tech.casualtyReductionPct || 0;
    spyBonusPct += tech.spyBonusPct || 0;
  }

  let econIncome = 0;
  let econRp = 0;
  let econDefense = 0;
  let totalEconLevels = 0;
  for (const proj of ECONOMY_PROJECTS) {
    const lvl = israel.economyLevels[proj.id] || 0;
    totalEconLevels += lvl;
    econIncome += lvl * proj.incomeGainPerLevel;
    econRp += lvl * proj.rpGainPerLevel;
    econDefense += lvl * proj.defenseGainPerLevel;
  }

  let conqueredIncome = 0;
  let conqueredRp = 0;
  let tradeIncome = 0;
  let conqueredCount = 0;
  let alliedCount = 0;
  let peaceCount = 0;
  let activeSpyNetworksCount = 0;
  let totalAssignedGarrisons = 0;
  let underGarrisonedCount = 0;
  let jointDefensePartnersCount = 0;

  for (const n of nations) {
    if (n.id === 'israel') continue;
    if (n.spyNetworkPlanted && n.relation !== 'CONQUERED') {
      activeSpyNetworksCount += 1;
    }
    if (n.relation === 'CONQUERED') {
      conqueredCount += 1;
      const pacification = n.pacificationProgress ?? 0.15;
      conqueredIncome += Math.round(n.gdpPerTurn * pacification);
      conqueredRp += Math.round(n.researchBonus * Math.max(0.35, pacification));
      const assigned = n.assignedGarrisonUnits ?? 0;
      const required = n.requiredGarrisonUnits ?? 2;
      totalAssignedGarrisons += assigned;
      if (assigned < required) underGarrisonedCount += 1;
    } else if (n.relation === 'ALLIED') {
      alliedCount += 1;
      tradeIncome += Math.round(n.gdpPerTurn * (n.tradeCorridorActive ? 0.45 : 0.3));
      if (['jordan', 'egypt', 'saudi', 'uae'].includes(n.id)) {
        jointDefensePartnersCount += 1;
      }
    } else if (n.relation === 'PEACE') {
      peaceCount += 1;
      tradeIncome += Math.round(n.gdpPerTurn * (n.tradeCorridorActive ? 0.28 : 0.14));
      if (['jordan', 'egypt', 'saudi', 'uae'].includes(n.id) && n.tradeCorridorActive) {
        jointDefensePartnersCount += 1;
      }
    } else if (n.tradeCorridorActive) {
      tradeIncome += Math.round(n.gdpPerTurn * 0.16);
    }
  }

  const territories = nationsToTerritories(nations);
  const { nextStreaks, combosDetected } = advanceTurnStreaks(
    israel.previousAbilityStreaks || {},
    new Set(israel.abilitiesUsedThisTurn || [])
  );
  const nextReserveMonths =
    israel.reserveMobilizedTurns > 0 ? (israel.reserveCallupConsecutiveMonths || 0) + 1 : 0;

  const activeTechNode = israel.activeResearchId
    ? INITIAL_TECH_TREE.find((t) => t.id === israel.activeResearchId)
    : null;
  const currentRdBranch = israel.rdBranchUsedThisTurn || activeTechNode?.branch || '';
  const rdBranchStreak =
    currentRdBranch && currentRdBranch === israel.rdBranchStreak?.branch
      ? { branch: currentRdBranch, months: (israel.rdBranchStreak?.months || 0) + 1 }
      : { branch: currentRdBranch || 'none', months: currentRdBranch ? 1 : 0 };

  const dipWindow = [
    ...(israel.diplomacyOrIntelWindow || []).slice(-2),
    israel.diplomacyOrIntelUsedThisTurn ? 1 : 0,
  ];
  const diplomacyOrIntelLast3Months = dipWindow.reduce((a, b) => a + b, 0);
  const conquestsLast3Months = (israel.conquestHistoryCounts || [0])
    .slice(-3)
    .reduce((a, b) => a + b, 0);

  const previewBal = evaluateMonthlyBalance(
    {
      conquestsLast3Months,
      heavyStrikesThisMonth: israel.heavyStrikesThisMonth || 0,
      turnsSincePolicyChange,
      currentTurn: turnNumber,
      repeatedAbilityCounts: nextStreaks,
      reserveCallupConsecutiveMonths: nextReserveMonths,
      rdBranchStreak,
      diplomacyOrIntelLast3Months,
      homeFrontResilience: israel.stability,
      activeCombosThisMonth: combosDetected,
      munitionsUsedThisMonth: israel.munitionsUsedThisMonth || 0,
      munitionsMaxCapacity: israel.munitionsMaxCapacity || 16,
      territories,
    },
    toBalanceDifficulty(difficulty)
  );

  const militaryUpkeepBase =
    israel.armorBrigades * 0.52 +
    israel.airSquadrons * 0.72 +
    israel.missileBatteries * 0.58 +
    (israel.airDefenseLevel + israel.borderDefenseLevel + israel.cyberDefenseLevel) * 0.42 +
    (israel.reserveMobilizedTurns > 0 ? 7 : 0);

  const previewEcon = calculateMonthlyEconomy(
    {
      baseIsraelGdp: israel.baseIncome,
      infrastructureTotalLevel: totalEconLevels,
      policy: budgetPolicy,
      turnsSincePolicyChange,
      techIncomeFlatBonus: econIncome + techFlatIncome,
      techIncomePctBonus: techIncomeBonusPct / 100,
      tradeAndPeaceIncome: tradeIncome,
      militaryUpkeepBase,
      techUpkeepDiscountPct: upkeepReductionPct / 100,
      homeFrontResilience: israel.stability,
      munitionsUsedThisMonth: israel.munitionsUsedThisMonth || 0,
      munitionsMaxCapacity: israel.munitionsMaxCapacity || 16,
      emergencyOverdraftCostBase: israel.emergencyOverdraftCostBase || 8,
      territories,
    },
    previewBal
  );

  const rawRp =
    israel.baseResearchPerTurn +
    econRp +
    rpTechBonus +
    conqueredRp +
    (israel.economicPolicy === 'GROWTH' ? (isPolicyTransitioning ? 3 : 5) : 0) +
    activeSpyNetworksCount * 3;
  const researchPerTurn = Math.max(
    4,
    Math.round(rawRp * previewBal.rdEfficiencyMultiplier)
  );

  const availableBrigades = Math.max(1, israel.armorBrigades - totalAssignedGarrisons);
  const mobilizationBonus = israel.reserveMobilizedTurns > 0 ? 1.25 : 1;
  const baseMilitary =
    availableBrigades * 6 + israel.airSquadrons * 7.5 + israel.missileBatteries * 5.5;

  const offensePower = Math.round(baseMilitary * mobilizationBonus * (1 + attackBonusPct / 100));
  const airStrikePower = Math.round(
    (israel.airSquadrons * 10 + israel.missileBatteries * 4) *
      (1 + (attackBonusPct + airBonusPct) / 100)
  );
  const groundInvasionPower = Math.round(
    (availableBrigades * 8.5 +
      israel.airSquadrons * 5 +
      israel.missileBatteries * 3.5 +
      (israel.reserveMobilizedTurns > 0 ? 22 : 0)) *
      (1 + (attackBonusPct + groundBonusPct) / 100)
  );

  const rawDefense =
    israel.airDefenseLevel * 9 +
    israel.borderDefenseLevel * 8 +
    israel.cyberDefenseLevel * 6 +
    econDefense +
    israel.armorBrigades * 2 +
    jointDefensePartnersCount * 6;

  const defensePower = Math.round(
    rawDefense * (israel.reserveMobilizedTurns > 0 ? 1.3 : 1) * (1 + defenseBonusPct / 100)
  );

  const jointAirBonus = Math.min(15, jointDefensePartnersCount * 5);
  const airInterceptChance = Math.min(
    95,
    38 +
      israel.airDefenseLevel * 5 +
      (unlocked.has('tech-iron-laser') ? 16 : 0) +
      jointAirBonus
  );

  const economyScore = Math.round(
    previewEcon.grossIncome * 5.5 +
      Math.max(0, israel.treasury) * 1.1 +
      totalEconLevels * 22 +
      tradeIncome * 4
  );
  const militaryScore = Math.round(
    offensePower * 2.4 +
      defensePower * 1.8 +
      conqueredCount * 150 +
      (israel.combatWinsCount || 0) * 28
  );
  const techIntelScore = Math.round(
    unlocked.size * 95 +
      researchPerTurn * 5 +
      (israel.intelNetworkLevel || 2) * 32 +
      activeSpyNetworksCount * 55 +
      (israel.covertOpsCount || 0) * 24
  );
  const diplomacyStabilityScore = Math.round(
    israel.stability * 4.2 + alliedCount * 95 + peaceCount * 55
  );
  const totalScore = economyScore + militaryScore + techIntelScore + diplomacyStabilityScore;

  let rankTitleHe = 'מדינה אזורית';
  if (totalScore >= 3200 || conqueredCount >= 9) {
    rankTitleHe = 'מעצמה עולמית בהתהוות';
  } else if (totalScore >= 2400 || conqueredCount >= 6) {
    rankTitleHe = 'מעצמת-על מזרח תיכונית';
  } else if (totalScore >= 1750 || conqueredCount >= 3) {
    rankTitleHe = 'מעצמה אזורית';
  } else if (totalScore >= 1250) {
    rankTitleHe = 'כוח אזורי מוביל';
  }

  return {
    baseIncome: Math.round(israel.baseIncome),
    econIncome,
    techFlatIncome,
    incomeBonusPct: previewEcon.effectiveBonusPct,
    uncappedIncomeBonusPct:
      techIncomeBonusPct + (israel.economicPolicy === 'GROWTH' ? 18 : 0),
    policyIncomeMultiplier: policyCfg.incomeMultiplier,
    isPolicyTransitioning,
    gdpCeiling: previewEcon.gdpCeiling,
    projectedBaseGrowth: previewEcon.actualBaseGrowth,
    totalIncomePerTurn: previewEcon.grossIncome,
    tradeIncome,
    conqueredIncome,
    upkeepPerTurn: previewEcon.totalUpkeep,
    projectedOverdraftSurcharge: previewEcon.overdraftSurcharge,
    netIncomePerTurn: previewEcon.netCashFlow,
    researchPerTurn,
    rdEfficiencyMultiplier: previewBal.rdEfficiencyMultiplier,
    offensePower,
    airStrikePower,
    groundInvasionPower,
    defensePower,
    airInterceptChance,
    jointDefensePartnersCount,
    casualtyReductionPct: Math.min(60, casualtyReductionPct),
    spySuccessBonusPct: spyBonusPct + (israel.intelNetworkLevel || 2) * 5,
    activeSpyNetworksCount,
    cyberUnlocked: unlocked.has('tech-cyber-quantum'),
    totalAssignedGarrisons,
    availableBrigades,
    underGarrisonedCount,
    regionalControlPct: computeRegionalControlPct(territories),
    activeCombosThisMonth: previewBal.activeSynergyBonuses,
    score: {
      economyScore,
      militaryScore,
      techIntelScore,
      diplomacyStabilityScore,
      totalScore,
      rankTitleHe,
    },
  };
}

export function isNationAdjacentToControlled(targetId: string, nations: Nation[]): boolean {
  const target = nations.find((n) => n.id === targetId);
  if (!target) return false;
  return target.neighbors.some((nId) => {
    const nb = nations.find((x) => x.id === nId);
    return nb && (nb.id === 'israel' || nb.relation === 'CONQUERED');
  });
}

export function createNewGameSnapshot(difficulty: DifficultyLevel, soundEnabled = true): GameSnapshot {
  const israel = createInitialIsraelState(difficulty);
  const nations = createInitialNations(difficulty);
  const stats = computeDerivedStats(israel, nations, 1, difficulty);
  return {
    gameState: 'PLAYING',
    difficulty,
    turnNumber: 1,
    israel,
    nations,
    selectedNationId: 'israel',
    pendingTurnEvents: [],
    pendingConquests: [],
    pendingBlockedCount: 0,
    turnStartTreasury: israel.treasury,
    turnStartStability: israel.stability,
    turnStartScore: stats.score.totalScore,
    turnHistory: [],
    latestTurnSummary: null,
    activeCrisisCard: null,
    soundEnabled,
  };
}

export function saveGameToStorage(snapshot: GameSnapshot): void {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(snapshot));
    }
  } catch {
    // Ignore storage quota issues
  }
}

export function loadGameFromStorage(): GameSnapshot | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const raw = window.localStorage.getItem(SAVE_STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as GameSnapshot;
      if (parsed && parsed.israel && Array.isArray(parsed.nations)) {
        const diff = parsed.difficulty || 'BALANCED';
        const templateIsrael = createInitialIsraelState(diff);
        const templateNations = createInitialNations(diff);
        const hydratedNations = parsed.nations.map((savedNation) => {
          const tpl = templateNations.find((t) => t.id === savedNation.id);
          return {
            ...tpl,
            ...savedNation,
            monthsSinceConquest: savedNation.monthsSinceConquest ?? 0,
            pacificationProgress:
              savedNation.pacificationProgress ??
              (savedNation.relation === 'CONQUERED' ? 0.55 : tpl?.pacificationProgress ?? 0.15),
            assignedGarrisonUnits: savedNation.assignedGarrisonUnits ?? 0,
            requiredGarrisonUnits: savedNation.requiredGarrisonUnits ?? tpl?.requiredGarrisonUnits ?? 2,
            stabilizationInvested: savedNation.stabilizationInvested ?? false,
            intelClarityPct:
              savedNation.intelClarityPct ??
              (savedNation.spyNetworkPlanted || savedNation.relation === 'CONQUERED'
                ? 100
                : tpl?.intelClarityPct ?? 45),
            centerLatLng:
              savedNation.centerLatLng || tpl?.centerLatLng || { lat: 31.78, lng: 35.12 },
            territoryPolygons:
              Array.isArray(savedNation.territoryPolygons) && savedNation.territoryPolygons.length > 0
                ? savedNation.territoryPolygons
                : tpl?.territoryPolygons || [],
          };
        });
        return {
          ...parsed,
          activeCrisisCard: parsed.activeCrisisCard ?? null,
          israel: {
            ...templateIsrael,
            ...parsed.israel,
            endgameCounters: {
              ...templateIsrael.endgameCounters,
              ...(parsed.israel.endgameCounters || {}),
            },
            rdBranchStreak: parsed.israel.rdBranchStreak || templateIsrael.rdBranchStreak,
          },
          nations: hydratedNations,
        };
      }
    }
  } catch {
    // Ignore corrupt cache
  }
  return null;
}

export interface ActionFeedback {
  snapshot: GameSnapshot;
  ok: boolean;
  messageHe: string;
  soundType: 'click' | 'attack' | 'conquer' | 'defense' | 'victory' | 'error';
}

export function setEconomicPolicy(snap: GameSnapshot, policy: EconomicPolicy): ActionFeedback {
  if (snap.israel.economicPolicy === policy) {
    return {
      snapshot: snap,
      ok: false,
      messageHe: 'מדיניות כלכלית זו כבר פעילה.',
      soundType: 'error',
    };
  }
  const cfg = ECONOMIC_POLICY_CONFIG[policy];
  const ev: TurnEventEntry = {
    id: `ev-${Date.now()}-${Math.random()}`,
    category: 'ECONOMY',
    titleHe: `מעבר ל${cfg.labelHe}`,
    detailHe: `${cfg.descHe} (בחודש המעבר היתרונות פועלים ב-50% והעלויות ב-100%, ובחודש הבא ב-100%).`,
    impactTone: 'neutral',
  };

  return {
    snapshot: {
      ...snap,
      israel: {
        ...snap.israel,
        economicPolicy: policy,
        lastPolicyChangeTurn: snap.turnNumber,
      },
      pendingTurnEvents: [ev, ...snap.pendingTurnEvents],
    },
    ok: true,
    messageHe: `המדיניות הכלכלית עודכנה ל${cfg.labelHe} (הסתגלות משקית: 50% החודש, 100% בחודש הבא).`,
    soundType: 'click',
  };
}

export interface AttackMatchup {
  attackType: AttackType;
  money: number;
  baseMoney: number;
  costMultiplier: number;
  munitionsCost: number;
  ap: 0;
  attackerPower: number;
  defenderPower: number;
  ratio: number;
  requirementMet: boolean;
  requirementTextHe?: string;
  comboActiveHe?: string;
  outlookHe: 'יתרון מובהק' | 'שקול' | 'נחיתות מול המגינים';
}

export function evaluateAttackMatchup(
  israel: IsraelState,
  target: Nation,
  stats: DerivedIsraelStats,
  attackType: AttackType,
  isAdjacent: boolean
): AttackMatchup {
  const unlocked = new Set(israel.unlockedTechIds);
  const usedThisMonth = new Set(israel.abilitiesUsedThisTurn || []);
  const spyMult = target.spyNetworkPlanted ? 1.18 : 1;
  const cyberPenalty = target.cyberDisruptedTurnsLeft > 0 ? 0.68 : 1;
  const ewPenalty = target.electronicJammedTurnsLeft > 0 ? 0.55 : 1;
  const blockadePenalty = target.blockadedTurnsLeft > 0 ? 0.85 : 1;
  const sanctionPenalty = target.sanctionedTurnsLeft > 0 ? 0.88 : 1;

  let baseMoney = 12;
  let attackerPower = 0;
  let defenderPower = 20;
  let requirementMet = true;
  let requirementTextHe: string | undefined;
  let comboActiveHe: string | undefined;

  if (attackType === 'AIR_STRIKE') {
    baseMoney = 12;
    const ewCombo = usedThisMonth.has('ELECTRONIC_WARFARE');
    if (ewCombo) comboActiveHe = 'סינרגיה פעילה (ל״א): -65% אבדות ו-+35% נזק';
    else if (usedThisMonth.has('COMMANDO_RAID'))
      comboActiveHe = 'סינרגיה פעילה (קומנדו): תקיפה משלימה';
    attackerPower = Math.round(stats.airStrikePower * spyMult * (ewCombo ? 1.2 : 1));
    defenderPower = Math.max(15, Math.round(target.airDefense * 1.35 * cyberPenalty * ewPenalty));
    if (israel.airSquadrons < 2) {
      requirementMet = false;
      requirementTextHe = 'נדרשות לפחות 2 טייסות קרב';
    }
  } else if (attackType === 'ELECTRONIC_WARFARE') {
    baseMoney = 11;
    if (usedThisMonth.has('AIR_STRIKE')) comboActiveHe = 'סינרגיה פעילה: ל״א + תקיפה אווירית';
    const techBonus = unlocked.has('tech-electronic-warfare') ? 40 : 0;
    attackerPower = Math.round(
      (israel.airSquadrons * 8 + israel.cyberDefenseLevel * 7 + techBonus) * spyMult
    );
    defenderPower = Math.max(
      15,
      Math.round((target.airDefense * 0.8 + target.cyberDefense * 0.7) * cyberPenalty)
    );
    if (
      !unlocked.has('tech-electronic-warfare') &&
      !unlocked.has('tech-cyber-quantum') &&
      israel.airSquadrons < 4
    ) {
      requirementMet = false;
      requirementTextHe = 'דורש טכנולוגיית ל״א / סייבר או 4 טייסות';
    }
  } else if (attackType === 'NAVAL_BLOCKADE') {
    baseMoney = 16;
    if (usedThisMonth.has('FALSE_FLAG_DISINFO'))
      comboActiveHe = 'סינרגיית סגר + תודעה: -25% התנגדות לכיבוש';
    const techBonus = unlocked.has('tech-autonomous-uav') ? 25 : 0;
    attackerPower = Math.round(
      (israel.airSquadrons * 7 + israel.missileBatteries * 8 + techBonus) * spyMult
    );
    defenderPower = Math.max(
      18,
      Math.round((target.defenseRating * 0.8 + target.militaryPower * 0.45) * ewPenalty)
    );
    if (israel.airSquadrons < 3 || israel.missileBatteries < 2) {
      requirementMet = false;
      requirementTextHe = 'דורש 3 טייסות ו-2 סוללות טילים';
    }
  } else if (attackType === 'MISSILE_BARRAGE') {
    baseMoney = 15;
    const cyberCombo =
      usedThisMonth.has('CYBER_ATTACK') || usedThisMonth.has('CYBER_INFRASTRUCTURE_HIT');
    if (cyberCombo) comboActiveHe = 'סינרגיית סייבר + טילים: עקיפת 50% מהביצורים';
    const techBonus = unlocked.has('tech-sat-intel') ? 25 : 0;
    attackerPower = Math.round((israel.missileBatteries * 11 + techBonus + 12) * spyMult);
    const fortFactor = cyberCombo ? 7 : 14;
    defenderPower = Math.max(
      15,
      Math.round((target.airDefense * 0.85 + target.fortificationLevel * fortFactor) * ewPenalty * cyberPenalty)
    );
    if (israel.missileBatteries < 2) {
      requirementMet = false;
      requirementTextHe = 'דורש לפחות 2 סוללות טילים';
    }
  } else if (attackType === 'EMP_STRIKE') {
    baseMoney = 22;
    const techBonus = stats.cyberUnlocked ? 38 : unlocked.has('tech-electronic-warfare') ? 24 : 0;
    attackerPower = Math.round(
      (israel.airSquadrons * 8 + israel.cyberDefenseLevel * 9 + techBonus) * spyMult
    );
    defenderPower = Math.max(
      20,
      Math.round((target.airDefense * 0.75 + target.cyberDefense * 0.95) * ewPenalty)
    );
    if (
      israel.airSquadrons < 6 &&
      !stats.cyberUnlocked &&
      !unlocked.has('tech-electronic-warfare')
    ) {
      requirementMet = false;
      requirementTextHe = 'דורש 6 טייסות או סייבר קוונטי / ל״א';
    }
  } else if (attackType === 'COMMANDO_RAID') {
    baseMoney = 14;
    if (usedThisMonth.has('AIR_STRIKE'))
      comboActiveHe = 'סינרגיית קומנדו + אוויר: x1.5 שלל כספי ומו״פ';
    const techBonus = unlocked.has('tech-autonomous-uav') ? 22 : 0;
    attackerPower = Math.round(
      (stats.availableBrigades * 6 + (israel.intelNetworkLevel || 2) * 8 + techBonus) * spyMult
    );
    defenderPower = Math.max(
      15,
      Math.round((target.militaryPower * 0.5 + target.fortificationLevel * 13) * cyberPenalty)
    );
    if (
      stats.availableBrigades < 2 &&
      (israel.intelNetworkLevel || 2) < 4 &&
      !unlocked.has('tech-autonomous-uav')
    ) {
      requirementMet = false;
      requirementTextHe = 'דורש 2 חטיבות פנויות או רמת ביון 4 / כטב״מים';
    }
  } else if (attackType === 'CYBER_ATTACK') {
    baseMoney = 10;
    if (usedThisMonth.has('MISSILE_BARRAGE'))
      comboActiveHe = 'סינרגיית סייבר + טילים פעילה';
    const techBonus = (stats.cyberUnlocked ? 48 : 14) + (unlocked.has('tech-mossad-ai') ? 30 : 0);
    attackerPower = Math.round((israel.cyberDefenseLevel * 13 + techBonus) * spyMult);
    defenderPower = Math.max(15, Math.round(target.cyberDefense * 1.15));
    if (israel.cyberDefenseLevel < 3 && !stats.cyberUnlocked) {
      requirementMet = false;
      requirementTextHe = 'דורש רמת סייבר 3 או סייבר קוונטי';
    }
  } else {
    // GROUND_INVASION
    baseMoney = isAdjacent ? 24 : 32;
    const blockadePsyopsCombo =
      (usedThisMonth.has('NAVAL_BLOCKADE') || target.blockadedTurnsLeft > 0) &&
      usedThisMonth.has('FALSE_FLAG_DISINFO');
    if (blockadePsyopsCombo) {
      comboActiveHe = 'סינרגיית סגר + תודעה: -25% התנגדות לכיבוש';
    }
    attackerPower = Math.round(stats.groundInvasionPower * spyMult);
    const resistanceScale = blockadePsyopsCombo ? 0.75 : 1;
    defenderPower = Math.max(
      20,
      Math.round(
        (target.militaryPower * 0.55 + target.defenseRating * 0.7 + target.fortificationLevel * 12) *
          cyberPenalty *
          ewPenalty *
          blockadePenalty *
          sanctionPenalty *
          resistanceScale
      )
    );
    if (stats.availableBrigades < 3) {
      requirementMet = false;
      requirementTextHe = 'דורש לפחות 3 חטיבות פנויות (מעבר לחיל־המצב)';
    } else if (!isAdjacent && israel.airSquadrons < 8 && !unlocked.has('tech-stealth-air')) {
      requirementMet = false;
      requirementTextHe = 'יעד מרוחק דורש 8 טייסות או עליונות חמקנית';
    }
  }

  const costMultiplier = israel.abilityCostMultipliers?.[attackType] ?? 1;
  const money = Math.round(baseMoney * costMultiplier);
  const munitionsCost = ABILITY_MUNITIONS_COST[attackType];
  const ratio = attackerPower / Math.max(10, defenderPower);
  const outlookHe =
    ratio >= 1.15 ? 'יתרון מובהק' : ratio >= 0.8 ? 'שקול' : 'נחיתות מול המגינים';

  return {
    attackType,
    money,
    baseMoney,
    costMultiplier,
    munitionsCost,
    ap: 0,
    attackerPower,
    defenderPower,
    ratio,
    requirementMet,
    requirementTextHe,
    comboActiveHe,
    outlookHe,
  };
}

export function executeAttackOperation(
  snap: GameSnapshot,
  targetNationId: string,
  attackType: AttackType
): ActionFeedback {
  const target = snap.nations.find((n) => n.id === targetNationId);
  if (!target || target.id === 'israel' || target.relation === 'CONQUERED') {
    return {
      snapshot: snap,
      ok: false,
      messageHe: 'לא ניתן לתקוף יעד זה.',
      soundType: 'error',
    };
  }

  const stats = computeDerivedStats(snap.israel, snap.nations, snap.turnNumber, snap.difficulty);
  const isAdjacent = isNationAdjacentToControlled(targetNationId, snap.nations);
  const matchup = evaluateAttackMatchup(snap.israel, target, stats, attackType, isAdjacent);

  if (!matchup.requirementMet) {
    return {
      snapshot: snap,
      ok: false,
      messageHe: matchup.requirementTextHe || 'לא מתקיימים תנאי הכוח והטכנולוגיה לתקיפה זו.',
      soundType: 'error',
    };
  }

  if (snap.israel.treasury < matchup.money) {
    return {
      snapshot: snap,
      ok: false,
      messageHe: `אין מספיק תקציב חימוש ולוגיסטיקה (נדרש ${matchup.money} מיל׳ ₪).`,
      soundType: 'error',
    };
  }

  const usedBefore = new Set(snap.israel.abilitiesUsedThisTurn || []);
  const nextMunitionsUsed = (snap.israel.munitionsUsedThisMonth || 0) + matchup.munitionsCost;
  const nextMunitionsStock = Math.max(0, (snap.israel.munitionsStock ?? 12) - matchup.munitionsCost);
  const isOverdraft = nextMunitionsUsed > (snap.israel.munitionsMaxCapacity ?? 16);

  const nextConquestCounts = [...(snap.israel.conquestHistoryCounts || [0])];
  if (nextConquestCounts.length === 0) nextConquestCounts.push(0);

  const nextIsrael: IsraelState = {
    ...snap.israel,
    treasury: snap.israel.treasury - matchup.money,
    combatWinsCount: (snap.israel.combatWinsCount || 0) + (matchup.ratio >= 0.85 ? 1 : 0),
    munitionsStock: nextMunitionsStock,
    munitionsUsedThisMonth: nextMunitionsUsed,
    abilitiesUsedThisTurn: [...(snap.israel.abilitiesUsedThisTurn || []), attackType],
    heavyStrikesThisMonth:
      (snap.israel.heavyStrikesThisMonth || 0) + (HEAVY_STRIKE_TYPES.has(attackType) ? 1 : 0),
    conquestHistoryCounts: nextConquestCounts,
    endgameCounters: { ...snap.israel.endgameCounters },
  };

  const breakingPeace = target.relation === 'PEACE' || target.relation === 'ALLIED';
  if (breakingPeace) {
    nextIsrael.stability = Math.max(0, nextIsrael.stability - 6);
  }

  let updatedTarget: Nation = {
    ...target,
    relation: 'WAR',
    relationScore: Math.max(-100, target.relationScore - 35),
    nonAggressionTurnsLeft: 0,
    intelClarityPct: Math.min(100, (target.intelClarityPct ?? 40) + 12),
  };

  let eventEntry: TurnEventEntry;
  let resultMsg = '';
  let soundType: ActionFeedback['soundType'] = 'attack';
  let conqueredName: string | null = null;
  const ratio = matchup.ratio;
  const casualtyScale = 1 - stats.casualtyReductionPct / 100;

  if (attackType === 'AIR_STRIKE') {
    const ewCombo = usedBefore.has('ELECTRONIC_WARFARE');
    const damageScale = ewCombo ? 1.35 : 1;
    if (ratio < 0.72) {
      const rawJetLoss = Math.min(Math.max(1, nextIsrael.airSquadrons - 1), 2);
      const jetLoss = ewCombo ? Math.max(0, Math.round(rawJetLoss * 0.35)) : rawJetLoss;
      nextIsrael.airSquadrons = Math.max(1, nextIsrael.airSquadrons - jetLoss);
      updatedTarget.militaryPower = Math.max(8, updatedTarget.militaryPower - 5);
      updatedTarget.airDefense = Math.max(5, updatedTarget.airDefense - 3);
      resultMsg = `סוללות הנ״מ של ${target.nameHe} בלמו את הגל האווירי. אבדות: ${jetLoss} טייסות.`;
      eventEntry = {
        id: `ev-${Date.now()}-${Math.random()}`,
        category: 'MILITARY',
        titleHe: `יירוט כבד בתקיפה אווירית — ${target.nameHe}`,
        detailHe: resultMsg,
        impactTone: 'negative',
      };
    } else {
      const milDmg = Math.max(12, Math.round(18 * Math.min(2.4, ratio) * damageScale));
      const airDefDmg = Math.max(9, Math.round(14 * Math.min(2.1, ratio) * damageScale));
      const jetLoss = ratio < 1.05 && !ewCombo ? 1 : 0;
      nextIsrael.airSquadrons = Math.max(1, nextIsrael.airSquadrons - jetLoss);
      updatedTarget.militaryPower = Math.max(8, updatedTarget.militaryPower - milDmg);
      updatedTarget.airDefense = Math.max(5, updatedTarget.airDefense - airDefDmg);
      updatedTarget.defenseRating = Math.max(
        10,
        updatedTarget.defenseRating - Math.round(airDefDmg * 0.7)
      );

      resultMsg = `עליונות אווירית ב${target.nameHe}${ewCombo ? ' (סינרגיית ל״א +35% נזק)' : ''}: השמדת ${milDmg} כוח אויב והפחתת סוללות נ״מ ב-${airDefDmg}.`;
      eventEntry = {
        id: `ev-${Date.now()}-${Math.random()}`,
        category: 'MILITARY',
        titleHe: `תקיפה אווירית מדויקת — ${target.nameHe}`,
        detailHe: resultMsg,
        impactTone: 'positive',
      };
    }
  } else if (attackType === 'ELECTRONIC_WARFARE') {
    if (ratio >= 0.85) {
      updatedTarget.electronicJammedTurnsLeft = 2;
      updatedTarget.airDefense = Math.max(5, Math.round(updatedTarget.airDefense * 0.7));
      resultMsg = `לוחמה אלקטרונית שיתקה את מכ״מי ${target.nameHe} ל-2 חודשים והנמיכה נ״מ ב-30%.`;
    } else {
      updatedTarget.electronicJammedTurnsLeft = 1;
      updatedTarget.airDefense = Math.max(5, Math.round(updatedTarget.airDefense * 0.88));
      resultMsg = `שיבוש ל״א חלקי מול מערכות ${target.nameHe}: הנ״מ נחלש ב-12% לחודש אחד.`;
    }
    eventEntry = {
      id: `ev-${Date.now()}-${Math.random()}`,
      category: 'MILITARY',
      titleHe: `לוחמה אלקטרונית — ${target.nameHe}`,
      detailHe: resultMsg,
      impactTone: ratio >= 0.85 ? 'positive' : 'neutral',
    };
  } else if (attackType === 'NAVAL_BLOCKADE') {
    const turns = ratio >= 0.9 ? 3 : 1;
    const stabDrop = ratio >= 0.9 ? 11 : 5;
    const milDrop = ratio >= 0.9 ? 10 : 4;
    updatedTarget.blockadedTurnsLeft = Math.max(updatedTarget.blockadedTurnsLeft, turns);
    updatedTarget.stability = Math.max(15, updatedTarget.stability - stabDrop);
    updatedTarget.militaryPower = Math.max(8, updatedTarget.militaryPower - milDrop);
    resultMsg = `סגר ימי ואווירי על ${target.nameHe} ל-${turns} חודשים (-${stabDrop}% יציבות אויב).`;
    eventEntry = {
      id: `ev-${Date.now()}-${Math.random()}`,
      category: 'MILITARY',
      titleHe: `סגר ימי ואווירי — ${target.nameHe}`,
      detailHe: resultMsg,
      impactTone: ratio >= 0.9 ? 'positive' : 'neutral',
    };
  } else if (attackType === 'EMP_STRIKE') {
    if (ratio >= 0.9) {
      updatedTarget.cyberDisruptedTurnsLeft = 2;
      updatedTarget.electronicJammedTurnsLeft = 2;
      updatedTarget.cyberDefense = Math.max(6, updatedTarget.cyberDefense - 22);
      updatedTarget.airDefense = Math.max(6, updatedTarget.airDefense - 20);
      updatedTarget.defenseRating = Math.max(10, updatedTarget.defenseRating - 18);
      updatedTarget.stability = Math.max(12, updatedTarget.stability - 14);
      if (target.id === 'iran') {
        nextIsrael.endgameCounters.strategicThreatClock = Math.max(
          0,
          nextIsrael.endgameCounters.strategicThreatClock - 12
        );
      }
      resultMsg = `תקיפת EMP שיתקה תשתיות חשמל, סייבר ומכ״ם ב${target.nameHe} (-18 הגנה, -14% יציבות${target.id === 'iran' ? ', -12% שעון איום' : ''}).`;
    } else {
      updatedTarget.cyberDisruptedTurnsLeft = 1;
      updatedTarget.electronicJammedTurnsLeft = 1;
      updatedTarget.defenseRating = Math.max(10, updatedTarget.defenseRating - 8);
      if (ratio < 0.7 && nextIsrael.airSquadrons > 1) {
        nextIsrael.airSquadrons -= 1;
      }
      resultMsg = `תקיפת EMP חלקית מול הגנות ${target.nameHe} (-8 הגנה, שיבוש לחודש 1).`;
    }
    eventEntry = {
      id: `ev-${Date.now()}-${Math.random()}`,
      category: 'MILITARY',
      titleHe: `תקיפת EMP — ${target.nameHe}`,
      detailHe: resultMsg,
      impactTone: ratio >= 0.9 ? 'positive' : 'neutral',
    };
  } else if (attackType === 'CYBER_ATTACK') {
    if (ratio >= 0.9) {
      updatedTarget.cyberDisruptedTurnsLeft = 2;
      updatedTarget.defenseRating = Math.max(10, updatedTarget.defenseRating - 15);
      updatedTarget.stability = Math.max(15, updatedTarget.stability - 9);
      updatedTarget.intelClarityPct = Math.min(100, updatedTarget.intelClarityPct + 25);
      if (target.id === 'iran') {
        nextIsrael.endgameCounters.strategicThreatClock = Math.max(
          0,
          nextIsrael.endgameCounters.strategicThreatClock - 8
        );
      }
      resultMsg = `חדירת סייבר קרבית ב${target.nameHe} שיבשה מערכות ל-2 חודשים והבהירה מודיעין.${target.id === 'iran' ? ' (-8% שעון איום)' : ''}`;
      eventEntry = {
        id: `ev-${Date.now()}-${Math.random()}`,
        category: 'MILITARY',
        titleHe: `חדירת סייבר קרבית — ${target.nameHe}`,
        detailHe: resultMsg,
        impactTone: 'positive',
      };
    } else {
      updatedTarget.cyberDisruptedTurnsLeft = 1;
      updatedTarget.defenseRating = Math.max(10, updatedTarget.defenseRating - 5);
      resultMsg = `חומת הסייבר של ${target.nameHe} הדפה חלקית את המתקפה (שיבוש לחודש 1).`;
      eventEntry = {
        id: `ev-${Date.now()}-${Math.random()}`,
        category: 'MILITARY',
        titleHe: `מתקפת סייבר חלקית — ${target.nameHe}`,
        detailHe: resultMsg,
        impactTone: 'neutral',
      };
    }
  } else if (attackType === 'MISSILE_BARRAGE') {
    const cyberCombo =
      usedBefore.has('CYBER_ATTACK') || usedBefore.has('CYBER_INFRASTRUCTURE_HIT');
    const fortDrop = ratio >= 1.35 || (cyberCombo && ratio >= 1.0) ? 2 : ratio >= 0.8 ? 1 : 0;
    const defDrop = Math.max(4, Math.round(14 * Math.min(2.2, ratio) * (cyberCombo ? 1.25 : 1)));
    const milDrop = Math.max(4, Math.round(12 * Math.min(2.1, ratio)));
    updatedTarget.fortificationLevel = Math.max(0, updatedTarget.fortificationLevel - fortDrop);
    updatedTarget.defenseRating = Math.max(8, updatedTarget.defenseRating - defDrop);
    updatedTarget.militaryPower = Math.max(6, updatedTarget.militaryPower - milDrop);
    resultMsg =
      fortDrop > 0
        ? `מטח טילים ב${target.nameHe}${cyberCombo ? ' (סינרגיית סייבר)' : ''} פרץ ביצורים (-${fortDrop} רמות) והוריד ${defDrop} הגנה.`
        : `מערכות היירוט של ${target.nameHe} יירטו את רוב מטח הטילים (נזק מוגבל: -${defDrop} הגנה).`;
    eventEntry = {
      id: `ev-${Date.now()}-${Math.random()}`,
      category: 'MILITARY',
      titleHe: `מטח טילים וארטילריה — ${target.nameHe}`,
      detailHe: resultMsg,
      impactTone: fortDrop > 0 ? 'positive' : 'neutral',
    };
  } else if (attackType === 'COMMANDO_RAID') {
    const airCombo = usedBefore.has('AIR_STRIKE');
    if (ratio < 0.75) {
      if (nextIsrael.armorBrigades > 2) nextIsrael.armorBrigades -= 1;
      updatedTarget.militaryPower = Math.max(6, updatedTarget.militaryPower - 5);
      resultMsg = `הפשיטה ל${target.nameHe} נתקלה בכוחות מגן עדיפים. חטיבה 1 נפגעה.`;
      eventEntry = {
        id: `ev-${Date.now()}-${Math.random()}`,
        category: 'MILITARY',
        titleHe: `פשיטת קומנדו תחת אש — ${target.nameHe}`,
        detailHe: resultMsg,
        impactTone: 'negative',
      };
    } else {
      const comboMult = airCombo ? 1.5 : 1;
      const loot = Math.round((10 + target.gdpPerTurn * 0.4) * Math.min(1.6, ratio) * comboMult);
      const rpGain = Math.round((ratio >= 1.2 ? 10 : 7) * comboMult);
      nextIsrael.treasury += loot;
      nextIsrael.researchPoints += rpGain;
      updatedTarget.stability = Math.max(12, updatedTarget.stability - 12);
      updatedTarget.militaryPower = Math.max(
        6,
        updatedTarget.militaryPower - Math.round(11 * Math.min(1.8, ratio))
      );
      updatedTarget.intelClarityPct = Math.min(100, updatedTarget.intelClarityPct + 25);
      if (target.id === 'iran') {
        nextIsrael.endgameCounters.strategicThreatClock = Math.max(
          0,
          nextIsrael.endgameCounters.strategicThreatClock - 10
        );
      }
      resultMsg = `פשיטת קומנדו מוצלחת ב${target.nameHe}${airCombo ? ' (סינרגיית אוויר x1.5)' : ''}: +${rpGain} מחקר, +${loot} מיל׳ ₪ שלל${target.id === 'iran' ? ', -10% שעון איום' : ''}.`;
      eventEntry = {
        id: `ev-${Date.now()}-${Math.random()}`,
        category: 'MILITARY',
        titleHe: `מבצע קומנדו וסיכול ממוקד — ${target.nameHe}`,
        detailHe: resultMsg,
        impactTone: 'positive',
      };
    }
  } else {
    // GROUND_INVASION
    if (ratio >= 0.96) {
      const armorLoss = Math.max(1, Math.round((2 / Math.max(0.8, ratio)) * casualtyScale));
      const airLoss = ratio < 1.2 ? 1 : 0;
      nextIsrael.armorBrigades = Math.max(2, nextIsrael.armorBrigades - armorLoss);
      nextIsrael.airSquadrons = Math.max(1, nextIsrael.airSquadrons - airLoss);
      nextIsrael.treasury += Math.round(target.gdpPerTurn * 0.85);
      nextIsrael.stability = Math.min(100, nextIsrael.stability + 3);
      nextConquestCounts[nextConquestCounts.length - 1] += 1;

      if (target.id === 'iran') {
        nextIsrael.endgameCounters.strategicThreatClock = Math.max(
          0,
          nextIsrael.endgameCounters.strategicThreatClock - 35
        );
      }

      const initialGarrison = Math.min(
        Math.max(0, nextIsrael.armorBrigades - 2),
        target.requiredGarrisonUnits || 1
      );

      updatedTarget = {
        ...updatedTarget,
        relation: 'CONQUERED',
        relationScore: 100,
        militaryPower: 0,
        defenseRating: 0,
        fortificationLevel: 0,
        stability: 78,
        spyNetworkPlanted: false,
        monthsSinceConquest: 0,
        pacificationProgress: 0.15,
        assignedGarrisonUnits: initialGarrison,
        stabilizationInvested: false,
        intelClarityPct: 100,
      };
      conqueredName = target.nameHe;
      soundType = 'conquer';
      const startingMonthlyGain = Math.round(target.gdpPerTurn * 0.15);
      resultMsg = `ניצחון! ${target.nameHe} נכבשה (15% אינטגרציה: +${startingMonthlyGain} מיל׳ ₪/חודש, יטפס עד 85% עם חיל־מצב של ${updatedTarget.requiredGarrisonUnits} חטיבות).`;
      eventEntry = {
        id: `ev-${Date.now()}-${Math.random()}`,
        category: 'MILITARY',
        titleHe: `כיבוש מלא — ${target.nameHe}`,
        detailHe: resultMsg,
        impactTone: 'positive',
      };
    } else {
      const armorLoss = Math.max(1, Math.round(3 * casualtyScale));
      nextIsrael.armorBrigades = Math.max(2, nextIsrael.armorBrigades - armorLoss);
      const enemyLoss = Math.round(target.militaryPower * Math.min(0.45, ratio * 0.42));
      const defLoss = Math.round(target.defenseRating * 0.28);
      updatedTarget.militaryPower = Math.max(10, updatedTarget.militaryPower - enemyLoss);
      updatedTarget.defenseRating = Math.max(10, updatedTarget.defenseRating - defLoss);

      resultMsg = `הפלישה ל${target.nameHe} נבלמה אך שחקה את האויב (-${enemyLoss} כוח). אבדות: ${armorLoss} חטיבות.`;
      eventEntry = {
        id: `ev-${Date.now()}-${Math.random()}`,
        category: 'MILITARY',
        titleHe: `קרב הבקעה ב${target.nameHe}`,
        detailHe: resultMsg,
        impactTone: 'negative',
      };
    }
  }

  if (isOverdraft) {
    resultMsg += ' (אזהרה: חריגה ממלאי החימוש החודשי תגרור היטל חירום בסיכום החודש).';
  }

  const nextNations = snap.nations.map((n) => (n.id === targetNationId ? updatedTarget : n));
  const endgameCheck = evaluateEndgame(
    nationsToTerritories(nextNations),
    nextIsrael.stability,
    nextIsrael.treasury,
    nextIsrael.endgameCounters,
    0,
    toBalanceDifficulty(snap.difficulty)
  );

  let nextGameState = snap.gameState;
  let victoryReasonHe = snap.victoryReasonHe;
  if (endgameCheck.outcome.status === 'victory') {
    nextGameState = 'VICTORY';
    victoryReasonHe = endgameCheck.outcome.reasonHe;
    soundType = 'victory';
  }

  return {
    snapshot: {
      ...snap,
      gameState: nextGameState,
      victoryReasonHe,
      israel: nextIsrael,
      nations: nextNations,
      pendingTurnEvents: [eventEntry, ...snap.pendingTurnEvents],
      pendingConquests: conqueredName
        ? [...snap.pendingConquests, conqueredName]
        : snap.pendingConquests,
    },
    ok: true,
    messageHe: resultMsg,
    soundType,
  };
}

export function assignGarrisonUnits(
  snap: GameSnapshot,
  territoryId: string,
  delta: 1 | -1
): ActionFeedback {
  const target = snap.nations.find((n) => n.id === territoryId && n.relation === 'CONQUERED');
  if (!target) {
    return {
      snapshot: snap,
      ok: false,
      messageHe: 'חיל־מצב מוקצה רק לטריטוריות שנכבשו.',
      soundType: 'error',
    };
  }

  const stats = computeDerivedStats(snap.israel, snap.nations, snap.turnNumber, snap.difficulty);
  if (delta > 0 && stats.availableBrigades <= 1) {
    return {
      snapshot: snap,
      ok: false,
      messageHe: 'לא ניתן להקצות עוד חטיבות — יש לשמור לפחות חטיבה אחת בעתודה הניידת או לגייס כוחות.',
      soundType: 'error',
    };
  }

  const nextAssigned = Math.max(0, (target.assignedGarrisonUnits ?? 0) + delta);
  if (delta < 0 && (target.assignedGarrisonUnits ?? 0) === 0) {
    return {
      snapshot: snap,
      ok: false,
      messageHe: 'אין כוחות מוצבים בטריטוריה זו.',
      soundType: 'error',
    };
  }

  const nextNations = snap.nations.map((n) =>
    n.id === territoryId ? { ...n, assignedGarrisonUnits: nextAssigned } : n
  );

  return {
    snapshot: { ...snap, nations: nextNations },
    ok: true,
    messageHe: `חיל־המצב ב${target.nameHe} עודכן ל-${nextAssigned}/${target.requiredGarrisonUnits} חטיבות.`,
    soundType: 'click',
  };
}

export function investTerritoryStabilization(
  snap: GameSnapshot,
  territoryId: string
): ActionFeedback {
  const target = snap.nations.find((n) => n.id === territoryId && n.relation === 'CONQUERED');
  if (!target) {
    return { snapshot: snap, ok: false, messageHe: 'טריטוריה אינה כבושה.', soundType: 'error' };
  }
  if (target.pacificationProgress >= 0.85) {
    return {
      snapshot: snap,
      ok: false,
      messageHe: `${target.nameHe} כבר השלימה אינטגרציה מלאה (85%).`,
      soundType: 'error',
    };
  }
  if (target.stabilizationInvested) {
    return {
      snapshot: snap,
      ok: false,
      messageHe: `תוכנית ייצוב כבר הופעלה החודש ב${target.nameHe}.`,
      soundType: 'error',
    };
  }
  const cost = 12;
  if (snap.israel.treasury < cost) {
    return {
      snapshot: snap,
      ok: false,
      messageHe: `תקציב חסר (נדרש ${cost} מיל׳ ₪).`,
      soundType: 'error',
    };
  }

  const detailHe = `הוקצו ${cost} מיל׳ ₪ לשיקום וייצוב אזרחי ב${target.nameHe} (+25% קצב אינטגרציה בסוף החודש).`;
  return {
    snapshot: {
      ...snap,
      israel: {
        ...snap.israel,
        treasury: snap.israel.treasury - cost,
      },
      nations: snap.nations.map((n) =>
        n.id === territoryId ? { ...n, stabilizationInvested: true } : n
      ),
      pendingTurnEvents: [
        {
          id: `ev-${Date.now()}-${Math.random()}`,
          category: 'ECONOMY',
          titleHe: `ייצוב אזרחי — ${target.nameHe}`,
          detailHe,
          impactTone: 'positive',
        },
        ...snap.pendingTurnEvents,
      ],
    },
    ok: true,
    messageHe: detailHe,
    soundType: 'click',
  };
}

export function executeEspionageOperation(
  snap: GameSnapshot,
  targetNationId: string,
  action: EspionageActionType
): ActionFeedback {
  const stats = computeDerivedStats(snap.israel, snap.nations, snap.turnNumber, snap.difficulty);

  if (action === 'COUNTER_INTELLIGENCE') {
    const money = 13;
    if (snap.israel.treasury < money) {
      return {
        snapshot: snap,
        ok: false,
        messageHe: `תקציב חסר (נדרש ${money} מיל׳ ₪).`,
        soundType: 'error',
      };
    }
    const nextIntel = Math.min(10, (snap.israel.intelNetworkLevel || 2) + 1);
    const nextCyber = Math.min(10, snap.israel.cyberDefenseLevel + 1);
    const detailHe = `מבצע סיכול ריגול ארצי: רמת המודיעין עלתה ל-${nextIntel}/10 והגנת הסייבר ל-${nextCyber}/10 (+3% חוסן).`;
    return {
      snapshot: {
        ...snap,
        israel: {
          ...snap.israel,
          treasury: snap.israel.treasury - money,
          intelNetworkLevel: nextIntel,
          cyberDefenseLevel: nextCyber,
          stability: Math.min(100, snap.israel.stability + 3),
          covertOpsCount: (snap.israel.covertOpsCount || 0) + 1,
          diplomacyOrIntelUsedThisTurn: true,
        },
        pendingTurnEvents: [
          {
            id: `ev-${Date.now()}-${Math.random()}`,
            category: 'INTEL',
            titleHe: 'סיכול ריגול והקשחת מערך הסייבר',
            detailHe,
            impactTone: 'positive',
          },
          ...snap.pendingTurnEvents,
        ],
      },
      ok: true,
      messageHe: detailHe,
      soundType: 'defense',
    };
  }

  const target = snap.nations.find((n) => n.id === targetNationId);
  if (!target || target.id === 'israel' || target.relation === 'CONQUERED') {
    return {
      snapshot: snap,
      ok: false,
      messageHe: 'בחר מדינת יעד זרה למבצע הביון והסייבר.',
      soundType: 'error',
    };
  }

  const configs: Record<Exclude<EspionageActionType, 'COUNTER_INTELLIGENCE'>, { money: number }> = {
    PLANT_SPY_NETWORK: { money: 15 },
    CYBER_INFRASTRUCTURE_HIT: { money: 14 },
    STEAL_TECH_BLUEPRINTS: { money: 14 },
    SABOTAGE_WEAPONS_DEPOT: { money: 17 },
    FALSE_FLAG_DISINFO: { money: 12 },
  };
  const cfg = configs[action];

  if (snap.israel.treasury < cfg.money) {
    return {
      snapshot: snap,
      ok: false,
      messageHe: `תקציב חסר למבצע (נדרש ${cfg.money} מיל׳ ₪).`,
      soundType: 'error',
    };
  }

  if (action === 'PLANT_SPY_NETWORK' && target.spyNetworkPlanted) {
    return {
      snapshot: snap,
      ok: false,
      messageHe: `רשת סוכנים כבר פעילה ב${target.nameHe}.`,
      soundType: 'error',
    };
  }

  let nextIsrael: IsraelState = {
    ...snap.israel,
    treasury: snap.israel.treasury - cfg.money,
    covertOpsCount: (snap.israel.covertOpsCount || 0) + 1,
    diplomacyOrIntelUsedThisTurn: true,
    abilitiesUsedThisTurn: [...(snap.israel.abilitiesUsedThisTurn || []), action],
    endgameCounters: { ...snap.israel.endgameCounters },
  };
  let updatedTarget = { ...target };
  let titleHe = '';
  let detailHe = '';

  const spyStrength = 55 + stats.spySuccessBonusPct + (target.spyNetworkPlanted ? 18 : 0);

  if (action === 'PLANT_SPY_NETWORK') {
    updatedTarget.spyNetworkPlanted = true;
    updatedTarget.intelClarityPct = 100;
    titleHe = `הקמת רשת ריגול — ${target.nameHe}`;
    detailHe = `תאי מודיעין הושתלו ב${target.nameHe}: ערפל מודיעיני הוסר לחלוטין (100%), +18% יעילות תקיפה ו-+3 נק׳ מחקר לחודש.`;
  } else if (action === 'CYBER_INFRASTRUCTURE_HIT') {
    const dmg = spyStrength >= target.cyberDefense ? 18 : 11;
    updatedTarget.cyberDisruptedTurnsLeft = 2;
    updatedTarget.defenseRating = Math.max(10, updatedTarget.defenseRating - dmg);
    updatedTarget.stability = Math.max(15, updatedTarget.stability - 10);
    updatedTarget.intelClarityPct = Math.min(100, updatedTarget.intelClarityPct + 25);
    titleHe = `שיתוק תשתיות סייבר — ${target.nameHe}`;
    detailHe = `מבצע סייבר עמוק פגע ברשת החשמל והפיקוד של ${target.nameHe} (-${dmg} הגנה, שיבוש ל-2 חודשים).`;
  } else if (action === 'STEAL_TECH_BLUEPRINTS') {
    const rpGain = 20 + Math.round(target.researchBonus * 0.8);
    nextIsrael.researchPoints += rpGain;
    updatedTarget.intelClarityPct = Math.min(100, updatedTarget.intelClarityPct + 30);
    if (nextIsrael.activeResearchId) {
      const node = INITIAL_TECH_TREE.find((t) => t.id === nextIsrael.activeResearchId);
      if (node) {
        nextIsrael.activeResearchProgress += 14;
        if (nextIsrael.activeResearchProgress >= node.costRp) {
          nextIsrael.unlockedTechIds = [...nextIsrael.unlockedTechIds, node.id];
          nextIsrael.activeResearchProgress -= node.costRp;
          const nextCand = INITIAL_TECH_TREE.find(
            (t) =>
              !nextIsrael.unlockedTechIds.includes(t.id) &&
              (!t.prerequisiteId || nextIsrael.unlockedTechIds.includes(t.prerequisiteId))
          );
          nextIsrael.activeResearchId = nextCand ? nextCand.id : null;
        }
      }
    }
    titleHe = `גניבת טכנולוגיות ומסמכים — ${target.nameHe}`;
    detailHe = `סוכני המודיעין השיגו תוכניות סודיות מ${target.nameHe}: +${rpGain} נק׳ מחקר ו-+14 התקדמות למו״פ הפעיל.`;
  } else if (action === 'SABOTAGE_WEAPONS_DEPOT') {
    const milDmg = Math.max(14, Math.round(spyStrength * 0.28));
    updatedTarget.militaryPower = Math.max(8, updatedTarget.militaryPower - milDmg);
    updatedTarget.fortificationLevel = Math.max(0, updatedTarget.fortificationLevel - 1);
    updatedTarget.intelClarityPct = Math.min(100, updatedTarget.intelClarityPct + 20);
    if (target.id === 'iran') {
      nextIsrael.endgameCounters.strategicThreatClock = Math.max(
        0,
        nextIsrael.endgameCounters.strategicThreatClock - 14
      );
    } else if (target.id === 'syria' || target.id === 'yemen') {
      nextIsrael.endgameCounters.strategicThreatClock = Math.max(
        0,
        nextIsrael.endgameCounters.strategicThreatClock - 6
      );
    }
    titleHe = `חבלה חשאית במחסני נשק — ${target.nameHe}`;
    detailHe = `פעולת חבלה נקודתית ב${target.nameHe} השמידה מאגרי טילים (-${milDmg} כוח אויב, -1 ביצור${target.id === 'iran' ? ', -14% שעון איום' : ''}).`;
  } else {
    // FALSE_FLAG_DISINFO
    updatedTarget.stability = Math.max(10, updatedTarget.stability - 18);
    updatedTarget.cyberDisruptedTurnsLeft = Math.max(updatedTarget.cyberDisruptedTurnsLeft, 1);
    updatedTarget.intelClarityPct = Math.min(100, updatedTarget.intelClarityPct + 20);
    titleHe = `מבצע תודעה ופיצול פנימי — ${target.nameHe}`;
    detailHe = `מערכה פסיכולוגית ותקשורתית פגעה בלכידות השלטון ב${target.nameHe} (-18% יציבות אויב).`;
  }

  return {
    snapshot: {
      ...snap,
      israel: nextIsrael,
      nations: snap.nations.map((n) => (n.id === targetNationId ? updatedTarget : n)),
      pendingTurnEvents: [
        {
          id: `ev-${Date.now()}-${Math.random()}`,
          category: 'INTEL',
          titleHe,
          detailHe,
          impactTone: 'positive',
        },
        ...snap.pendingTurnEvents,
      ],
    },
    ok: true,
    messageHe: detailHe,
    soundType: 'defense',
  };
}

export function executeDefenseOperation(
  snap: GameSnapshot,
  action: DefenseActionType
): ActionFeedback {
  const configs: Record<DefenseActionType, { money: number; label: string }> = {
    IRON_DOME_DEPLOY: { money: 16, label: 'עיבוי כיפת ברזל וקלע דוד' },
    ARROW_LASER_GRID: { money: 28, label: 'פריסת מערכות חץ ומגן אור' },
    BORDER_FORTIFY: { money: 15, label: 'ביצור גבולות יהודה, שומרון, צפון ודרום' },
    CYBER_SHIELD: { money: 14, label: 'שדרוג חומת הגנת סייבר לאומית' },
    RESERVE_MOBILIZATION: { money: 14, label: 'גיוס מילואים וכוננות עליונה (צו 8)' },
  };

  const cfg = configs[action];
  if (snap.israel.treasury < cfg.money) {
    return {
      snapshot: snap,
      ok: false,
      messageHe: `תקציב חסר (נדרש ${cfg.money} מיל׳ ₪).`,
      soundType: 'error',
    };
  }

  const nextIsrael = {
    ...snap.israel,
    treasury: snap.israel.treasury - cfg.money,
  };
  let detailHe = '';

  if (action === 'IRON_DOME_DEPLOY') {
    if (nextIsrael.airDefenseLevel >= 10) {
      return {
        snapshot: snap,
        ok: false,
        messageHe: 'מערך ההגנה האווירית כבר ברמה המרבית (10/10).',
        soundType: 'error',
      };
    }
    nextIsrael.airDefenseLevel = Math.min(10, nextIsrael.airDefenseLevel + 1);
    nextIsrael.stability = Math.min(100, nextIsrael.stability + 2);
    detailHe = `מערך כיפת ברזל וקלע דוד שודרג לרמה ${nextIsrael.airDefenseLevel}/10.`;
  } else if (action === 'ARROW_LASER_GRID') {
    if (nextIsrael.airDefenseLevel >= 10 && nextIsrael.stability >= 98) {
      return {
        snapshot: snap,
        ok: false,
        messageHe: 'מערכת החץ ומגן האור פועלות במלואן.',
        soundType: 'error',
      };
    }
    nextIsrael.airDefenseLevel = Math.min(10, nextIsrael.airDefenseLevel + 2);
    nextIsrael.stability = Math.min(100, nextIsrael.stability + 4);
    detailHe = `מערכת חץ + מגן אור נפרסו (הגנה אווירית כעת ${nextIsrael.airDefenseLevel}/10, +4 יציבות).`;
  } else if (action === 'BORDER_FORTIFY') {
    if (nextIsrael.borderDefenseLevel >= 10) {
      return {
        snapshot: snap,
        ok: false,
        messageHe: 'ביצורי הגבול כבר ברמה המרבית (10/10).',
        soundType: 'error',
      };
    }
    nextIsrael.borderDefenseLevel = Math.min(10, nextIsrael.borderDefenseLevel + 1);
    detailHe = `בוצרו קווי ההגנה בכל היישובים ביהודה, שומרון, הגולן והעוטף (רמה ${nextIsrael.borderDefenseLevel}/10).`;
  } else if (action === 'CYBER_SHIELD') {
    if (nextIsrael.cyberDefenseLevel >= 10) {
      return {
        snapshot: snap,
        ok: false,
        messageHe: 'הגנת הסייבר כבר ברמה המרבית (10/10).',
        soundType: 'error',
      };
    }
    nextIsrael.cyberDefenseLevel = Math.min(10, nextIsrael.cyberDefenseLevel + 1);
    detailHe = `חומת הסייבר הלאומית שודרגה לרמה ${nextIsrael.cyberDefenseLevel}/10.`;
  } else {
    nextIsrael.reserveMobilizedTurns = 2;
    detailHe =
      'צו 8 הופעל ל-2 חודשים (+25% תקיפה, +30% הגנה; המשכת צו 8 מעבר לחודשיים גוררת שחיקה משקית).';
  }

  const ev: TurnEventEntry = {
    id: `ev-${Date.now()}-${Math.random()}`,
    category: 'DEFENSE',
    titleHe: cfg.label,
    detailHe,
    impactTone: 'positive',
  };

  return {
    snapshot: {
      ...snap,
      israel: nextIsrael,
      pendingTurnEvents: [ev, ...snap.pendingTurnEvents],
    },
    ok: true,
    messageHe: detailHe,
    soundType: 'defense',
  };
}

export function recruitMilitaryUnit(
  snap: GameSnapshot,
  unitType: 'ARMOR' | 'AIR' | 'MISSILE' | 'STABILITY'
): ActionFeedback {
  const costs = {
    ARMOR: { money: 14, title: 'גיוס 2 חטיבות שריון וחי״ר' },
    AIR: { money: 18, title: 'קליטת 2 טייסות קרב ומל״טים' },
    MISSILE: { money: 15, title: 'הצבת 2 סוללות טילים מדויקים' },
    STABILITY: { money: 12, title: 'תוכנית חוסן עורף וחיזוק יציבות' },
  };
  const cfg = costs[unitType];
  if (snap.israel.treasury < cfg.money) {
    return {
      snapshot: snap,
      ok: false,
      messageHe: `תקציב חסר (נדרש ${cfg.money} מיל׳ ₪).`,
      soundType: 'error',
    };
  }

  const nextIsrael = {
    ...snap.israel,
    treasury: snap.israel.treasury - cfg.money,
  };

  let detailHe = '';
  if (unitType === 'ARMOR') {
    nextIsrael.armorBrigades += 2;
    detailHe = `גויסו 2 חטיבות שריון וחי״ר (סה״כ ${nextIsrael.armorBrigades} חטיבות — משמשות גם כחיל־מצב).`;
  } else if (unitType === 'AIR') {
    nextIsrael.airSquadrons += 2;
    detailHe = `נקלטו 2 טייסות תקיפה וסיור (סה״כ ${nextIsrael.airSquadrons} טייסות).`;
  } else if (unitType === 'MISSILE') {
    nextIsrael.missileBatteries += 2;
    detailHe = `נפרסו 2 סוללות טילים בליסטיים (סה״כ ${nextIsrael.missileBatteries} סוללות).`;
  } else {
    nextIsrael.stability = Math.min(100, nextIsrael.stability + 10);
    detailHe = `חוסן העורף ויציבות המדינה עלו ל-${nextIsrael.stability}%.`;
  }

  const ev: TurnEventEntry = {
    id: `ev-${Date.now()}-${Math.random()}`,
    category: 'MILITARY',
    titleHe: cfg.title,
    detailHe,
    impactTone: 'positive',
  };

  return {
    snapshot: {
      ...snap,
      israel: nextIsrael,
      pendingTurnEvents: [ev, ...snap.pendingTurnEvents],
    },
    ok: true,
    messageHe: detailHe,
    soundType: 'click',
  };
}

export function executeDiplomacyOperation(
  snap: GameSnapshot,
  targetNationId: string,
  action: DiplomacyActionType
): ActionFeedback {
  const target = snap.nations.find((n) => n.id === targetNationId);
  if (!target || target.id === 'israel' || target.relation === 'CONQUERED') {
    return {
      snapshot: snap,
      ok: false,
      messageHe: 'לא ניתן לבצע פעולה דיפלומטית מול יעד זה.',
      soundType: 'error',
    };
  }

  const costs: Record<DiplomacyActionType, { money: number }> = {
    PEACE_TREATY: { money: 18 },
    NON_AGGRESSION: { money: 10 },
    TRADE_CORRIDOR: { money: 15 },
    INTEL_PARTNERSHIP: { money: 12 },
    ARMS_EMBARGO_COALITION: { money: 14 },
    COVERT_BRIBE_INFLUENCE: { money: 16 },
    DECLARE_WAR: { money: 0 },
  };

  const cfg = costs[action];
  if (snap.israel.treasury < cfg.money) {
    return {
      snapshot: snap,
      ok: false,
      messageHe: `תקציב חסר (נדרש ${cfg.money} מיל׳ ₪).`,
      soundType: 'error',
    };
  }

  const nextIsrael = {
    ...snap.israel,
    treasury: snap.israel.treasury - cfg.money,
    diplomacyOrIntelUsedThisTurn: action !== 'DECLARE_WAR' ? true : snap.israel.diplomacyOrIntelUsedThisTurn,
    regionalThreat: snap.israel.regionalThreat ?? 25,
  };
  const updatedTarget = { ...target };
  let detailHe = '';
  let titleHe = '';
  let tone: TurnEventEntry['impactTone'] = 'neutral';

  if (action === 'PEACE_TREATY') {
    if (target.relation === 'WAR' && target.relationScore < -60) {
      updatedTarget.relation = 'NEUTRAL';
      updatedTarget.relationScore = -5;
      updatedTarget.nonAggressionTurnsLeft = 2;
      updatedTarget.intelClarityPct = Math.min(100, updatedTarget.intelClarityPct + 20);
      nextIsrael.regionalThreat = Math.max(0, nextIsrael.regionalThreat - 5);
      titleHe = `הפסקת אש ונורמליזציה ראשונית — ${target.nameHe}`;
      detailHe = `מגעים דיפלומטיים הובילו להפסקת אש עם ${target.nameHe} והורידו מתיחות אזורית (-5).`;
      tone = 'positive';
    } else {
      updatedTarget.relation = target.relation === 'PEACE' ? 'ALLIED' : 'PEACE';
      updatedTarget.relationScore = Math.min(100, target.relationScore + 35);
      updatedTarget.nonAggressionTurnsLeft = Math.max(updatedTarget.nonAggressionTurnsLeft, 4);
      updatedTarget.intelClarityPct = Math.max(updatedTarget.intelClarityPct, 90);
      nextIsrael.regionalThreat = Math.max(0, nextIsrael.regionalThreat - 7);
      titleHe =
        updatedTarget.relation === 'ALLIED'
          ? `ברית אסטרטגית והגנה משותפת — ${target.nameHe}`
          : `הסכם שלום וסחר — ${target.nameHe}`;
      detailHe = `נחתם הסכם מדיני-כלכלי עם ${target.nameHe} המניב סחר חודשי, מוריד מתיחות אזורית ומחזק יירוט קדמי.`;
      tone = 'positive';
    }
  } else if (action === 'NON_AGGRESSION') {
    updatedTarget.nonAggressionTurnsLeft = 4;
    updatedTarget.relationScore = Math.min(100, updatedTarget.relationScore + 15);
    if (updatedTarget.relation === 'WAR') updatedTarget.relation = 'HOSTILE';
    nextIsrael.regionalThreat = Math.max(0, nextIsrael.regionalThreat - 4);
    titleHe = `הסכם אי-התקפה ל-4 חודשים — ${target.nameHe}`;
    detailHe = `${target.nameHe} התחייבה לא לתקוף את ישראל ב-4 החודשים הקרובים.`;
    tone = 'positive';
  } else if (action === 'TRADE_CORRIDOR') {
    if (target.relation === 'WAR') {
      return {
        snapshot: snap,
        ok: false,
        messageHe: 'לא ניתן לפתוח מסדרון מסחר מול מדינה במצב מלחמה.',
        soundType: 'error',
      };
    }
    updatedTarget.tradeCorridorActive = true;
    updatedTarget.relationScore = Math.min(100, updatedTarget.relationScore + 20);
    if (updatedTarget.relation === 'HOSTILE' || updatedTarget.relation === 'NEUTRAL') {
      updatedTarget.relation = 'PEACE';
    }
    updatedTarget.intelClarityPct = Math.max(updatedTarget.intelClarityPct, 85);
    nextIsrael.regionalThreat = Math.max(0, nextIsrael.regionalThreat - 5);
    titleHe = `הסכם מסחר ומסדרון כלכלי — ${target.nameHe}`;
    detailHe = `נפתח מסדרון סחר רציף עם ${target.nameHe} המגדיל את ההכנסה החודשית ומרחיב הגנה אזורית משותפת.`;
    tone = 'positive';
  } else if (action === 'ARMS_EMBARGO_COALITION') {
    updatedTarget.sanctionedTurnsLeft = 4;
    updatedTarget.relationScore = Math.max(-100, updatedTarget.relationScore - 25);
    updatedTarget.stability = Math.max(12, updatedTarget.stability - 10);
    if (target.id === 'iran') {
      nextIsrael.endgameCounters = {
        ...nextIsrael.endgameCounters,
        strategicThreatClock: Math.max(0, nextIsrael.endgameCounters.strategicThreatClock - 8),
      };
    }
    titleHe = `קואליציית אמברגו נשק וסנקציות — ${target.nameHe}`;
    detailHe = `גויסה חזית בינלאומית להטלת אמברגו נשק על ${target.nameHe} ל-4 חודשים${target.id === 'iran' ? ' (-8% שעון איום)' : ''}.`;
    tone = 'positive';
  } else if (action === 'COVERT_BRIBE_INFLUENCE') {
    updatedTarget.relationScore = Math.min(100, updatedTarget.relationScore + 32);
    if (updatedTarget.relation === 'WAR') updatedTarget.relation = 'HOSTILE';
    else if (updatedTarget.relation === 'HOSTILE') updatedTarget.relation = 'NEUTRAL';
    else if (updatedTarget.relation === 'NEUTRAL') updatedTarget.relation = 'PEACE';
    updatedTarget.intelClarityPct = Math.min(100, updatedTarget.intelClarityPct + 20);
    nextIsrael.regionalThreat = Math.max(0, nextIsrael.regionalThreat - 4);
    titleHe = `שדלנות מדינית והשפעה כלכלית — ${target.nameHe}`;
    detailHe = `יוזמת שדלנות והשקעה שקטה שיפרה משמעותית את היחסים עם ${target.nameHe} (+32 נק׳ יחסים).`;
    tone = 'positive';
  } else if (action === 'INTEL_PARTNERSHIP') {
    updatedTarget.relationScore = Math.min(100, updatedTarget.relationScore + 18);
    if (updatedTarget.relation === 'NEUTRAL' && updatedTarget.relationScore >= 20) {
      updatedTarget.relation = 'PEACE';
    }
    updatedTarget.intelClarityPct = Math.max(updatedTarget.intelClarityPct, 90);
    nextIsrael.researchPoints += 12;
    titleHe = `שיתוף מודיעיני וטכנולוגי — ${target.nameHe}`;
    detailHe = `הידוק הקשר הביטחוני עם ${target.nameHe} העניק +12 נק׳ מחקר ושיפר בהירות מודיעינית.`;
    tone = 'positive';
  } else {
    if (target.relation === 'PEACE' || target.relation === 'ALLIED') {
      nextIsrael.stability = Math.max(0, nextIsrael.stability - 6);
    }
    updatedTarget.relation = 'WAR';
    updatedTarget.relationScore = -95;
    updatedTarget.nonAggressionTurnsLeft = 0;
    updatedTarget.tradeCorridorActive = false;
    nextIsrael.regionalThreat = Math.min(100, nextIsrael.regionalThreat + 8);
    titleHe = `הכרזת מלחמה — ${target.nameHe}`;
    detailHe = `ישראל הכריזה מלחמה על ${target.nameHe} ופתחה חזית צבאית פעילה לכיבוש.`;
    tone = 'negative';
  }

  const nextNations = snap.nations.map((n) => (n.id === targetNationId ? updatedTarget : n));
  const endgameCheck = evaluateEndgame(
    nationsToTerritories(nextNations),
    nextIsrael.stability,
    nextIsrael.treasury,
    nextIsrael.endgameCounters,
    0,
    toBalanceDifficulty(snap.difficulty)
  );

  const ev: TurnEventEntry = {
    id: `ev-${Date.now()}-${Math.random()}`,
    category: 'DIPLOMACY',
    titleHe,
    detailHe,
    impactTone: tone,
  };

  return {
    snapshot: {
      ...snap,
      gameState: endgameCheck.outcome.status === 'victory' ? 'VICTORY' : snap.gameState,
      victoryReasonHe:
        endgameCheck.outcome.status === 'victory'
          ? endgameCheck.outcome.reasonHe
          : snap.victoryReasonHe,
      israel: nextIsrael,
      nations: nextNations,
      pendingTurnEvents: [ev, ...snap.pendingTurnEvents],
    },
    ok: true,
    messageHe: detailHe,
    soundType: endgameCheck.outcome.status === 'victory' ? 'victory' : 'click',
  };
}

export function upgradeEconomyProject(snap: GameSnapshot, projectId: string): ActionFeedback {
  const proj = ECONOMY_PROJECTS.find((p) => p.id === projectId);
  if (!proj) {
    return { snapshot: snap, ok: false, messageHe: 'פרויקט לא נמצא.', soundType: 'error' };
  }
  const currentLevel = snap.israel.economyLevels[projectId] || 0;
  if (currentLevel >= proj.maxLevel) {
    return {
      snapshot: snap,
      ok: false,
      messageHe: 'פרויקט זה כבר ברמה המרבית.',
      soundType: 'error',
    };
  }
  const upgradeCost = proj.baseCost + currentLevel * 8;
  if (snap.israel.treasury < upgradeCost) {
    return {
      snapshot: snap,
      ok: false,
      messageHe: `תקציב חסר (נדרש ${upgradeCost} מיל׳ ₪).`,
      soundType: 'error',
    };
  }

  const newLevel = currentLevel + 1;
  const isDefenseIndustry = projectId === 'eco-defense-industry';
  const nextIsrael: IsraelState = {
    ...snap.israel,
    treasury: snap.israel.treasury - upgradeCost,
    munitionsMaxCapacity:
      snap.israel.munitionsMaxCapacity + (isDefenseIndustry ? 3 : 0),
    monthlyMunitionsProduction:
      snap.israel.monthlyMunitionsProduction + (isDefenseIndustry ? 2 : 0),
    munitionsStock:
      snap.israel.munitionsStock + (isDefenseIndustry ? 2 : 0),
    economyLevels: {
      ...snap.israel.economyLevels,
      [projectId]: newLevel,
    },
  };

  const detailHe = `${proj.nameHe} שודרג לרמה ${newLevel}/${proj.maxLevel} (+${proj.incomeGainPerLevel} הכנסה חודשית, +12 תקרת תוצר${isDefenseIndustry ? ', +2 ייצור חימוש/חודש' : ''}).`;
  const ev: TurnEventEntry = {
    id: `ev-${Date.now()}-${Math.random()}`,
    category: 'ECONOMY',
    titleHe: `פיתוח תשתית — ${proj.nameHe}`,
    detailHe,
    impactTone: 'positive',
  };

  return {
    snapshot: {
      ...snap,
      israel: nextIsrael,
      pendingTurnEvents: [ev, ...snap.pendingTurnEvents],
    },
    ok: true,
    messageHe: detailHe,
    soundType: 'click',
  };
}

export function selectActiveResearch(snap: GameSnapshot, techId: string): ActionFeedback {
  const tech = INITIAL_TECH_TREE.find((t) => t.id === techId);
  if (!tech) {
    return { snapshot: snap, ok: false, messageHe: 'טכנולוגיה לא נמצאה.', soundType: 'error' };
  }
  if (snap.israel.unlockedTechIds.includes(techId)) {
    return { snapshot: snap, ok: false, messageHe: 'טכנולוגיה זו כבר פותחה.', soundType: 'error' };
  }
  if (tech.prerequisiteId && !snap.israel.unlockedTechIds.includes(tech.prerequisiteId)) {
    const req = INITIAL_TECH_TREE.find((t) => t.id === tech.prerequisiteId);
    return {
      snapshot: snap,
      ok: false,
      messageHe: `יש להשלים תחילה את: ${req?.nameHe || 'דרישת קדם'}.`,
      soundType: 'error',
    };
  }

  return {
    snapshot: {
      ...snap,
      israel: {
        ...snap.israel,
        activeResearchId: techId,
        rdBranchUsedThisTurn: tech.branch,
      },
    },
    ok: true,
    messageHe: `צוותי המו״פ עברו לפיתוח: ${tech.nameHe} (ענף ${tech.branch}).`,
    soundType: 'click',
  };
}

export function boostActiveResearch(snap: GameSnapshot): ActionFeedback {
  if (!snap.israel.activeResearchId) {
    return {
      snapshot: snap,
      ok: false,
      messageHe: 'בחר טכנולוגיה פעילה להאצה.',
      soundType: 'error',
    };
  }
  if (snap.israel.treasury < 16) {
    return {
      snapshot: snap,
      ok: false,
      messageHe: 'נדרש 16 מיל׳ ₪ להאצת המחקר.',
      soundType: 'error',
    };
  }

  const tech = INITIAL_TECH_TREE.find((t) => t.id === snap.israel.activeResearchId);
  if (!tech) {
    return { snapshot: snap, ok: false, messageHe: 'לא נמצא מחקר פעיל.', soundType: 'error' };
  }

  let nextProgress = snap.israel.activeResearchProgress + 28;
  const nextUnlocked = [...snap.israel.unlockedTechIds];
  let nextActiveId: string | null = snap.israel.activeResearchId;
  let msg = `תקציב חירום הוזרם למו״פ: +28 נק׳ התקדמות ל"${tech.nameHe}".`;

  if (nextProgress >= tech.costRp) {
    nextUnlocked.push(tech.id);
    nextProgress = 0;
    const nextCandidate = INITIAL_TECH_TREE.find(
      (t) =>
        !nextUnlocked.includes(t.id) &&
        (!t.prerequisiteId || nextUnlocked.includes(t.prerequisiteId))
    );
    nextActiveId = nextCandidate ? nextCandidate.id : null;
    msg = `פריצת דרך מיידית! פותחה הטכנולוגיה "${tech.nameHe}".`;
  }

  const ev: TurnEventEntry = {
    id: `ev-${Date.now()}-${Math.random()}`,
    category: 'RESEARCH',
    titleHe: 'מענק האצת מחקר ופיתוח',
    detailHe: msg,
    impactTone: 'positive',
  };

  return {
    snapshot: {
      ...snap,
      israel: {
        ...snap.israel,
        treasury: snap.israel.treasury - 16,
        unlockedTechIds: nextUnlocked,
        activeResearchId: nextActiveId,
        activeResearchProgress: nextProgress,
        rdBranchUsedThisTurn: tech.branch,
      },
      pendingTurnEvents: [ev, ...snap.pendingTurnEvents],
    },
    ok: true,
    messageHe: msg,
    soundType: 'defense',
  };
}

export function resolveCrisisDecision(snap: GameSnapshot, optionId: string): ActionFeedback {
  const card = snap.activeCrisisCard;
  if (!card) {
    return { snapshot: snap, ok: false, messageHe: 'אין אירוע משבר פעיל.', soundType: 'error' };
  }
  const chosen: CrisisOption | undefined = card.options.find((o) => o.id === optionId);
  if (!chosen) {
    return { snapshot: snap, ok: false, messageHe: 'בחירה לא חוקית.', soundType: 'error' };
  }

  const fx = chosen.effects;
  const nextMaxMunitions = Math.max(
    4,
    snap.israel.munitionsMaxCapacity + (fx.munitionsCapacityDelta ?? 0)
  );
  const nextMonthlyProd =
    snap.israel.monthlyMunitionsProduction +
    Math.max(0, Math.floor((fx.munitionsCapacityDelta ?? 0) / 2));

  const updatedIsrael: IsraelState = {
    ...snap.israel,
    treasury: snap.israel.treasury + (fx.treasuryDelta ?? 0),
    stability: Math.min(100, Math.max(0, snap.israel.stability + (fx.resilienceDelta ?? 0))),
    regionalThreat: Math.min(
      100,
      Math.max(0, (snap.israel.regionalThreat ?? 25) + (fx.regionalThreatDelta ?? 0))
    ),
    munitionsMaxCapacity: nextMaxMunitions,
    monthlyMunitionsProduction: nextMonthlyProd,
    munitionsStock: Math.min(
      nextMaxMunitions,
      Math.max(0, snap.israel.munitionsStock + (fx.munitionsStockDelta ?? 0))
    ),
    researchPoints: Math.max(0, snap.israel.researchPoints + (fx.researchPointsDelta ?? 0)),
    endgameCounters: {
      ...snap.israel.endgameCounters,
      strategicThreatClock: Math.min(
        100,
        Math.max(
          0,
          snap.israel.endgameCounters.strategicThreatClock + (fx.strategicThreatClockDelta ?? 0)
        )
      ),
    },
  };

  const ev: TurnEventEntry = {
    id: `crisis-${card.id}-${snap.turnNumber}`,
    category: 'WORLD',
    titleHe: `הכרעת משבר: ${card.titleHe}`,
    detailHe: `נבחרה החלופה: ${chosen.labelHe} — ${chosen.descriptionHe}`,
    impactTone: 'neutral',
  };

  return {
    snapshot: {
      ...snap,
      israel: updatedIsrael,
      activeCrisisCard: null,
      pendingTurnEvents: [ev, ...snap.pendingTurnEvents],
    },
    ok: true,
    messageHe: `הכרעת המשבר בוצעה: ${chosen.labelHe}.`,
    soundType: 'click',
  };
}

export function processEndTurn(snap: GameSnapshot): GameSnapshot {
  const stats = computeDerivedStats(snap.israel, snap.nations, snap.turnNumber, snap.difficulty);
  const policyCfg = ECONOMIC_POLICY_CONFIG[snap.israel.economicPolicy || 'BALANCED'];
  const treasuryBefore = snap.turnStartTreasury;
  const stabilityBefore = snap.turnStartStability;
  const scoreBefore = snap.turnStartScore ?? stats.score.totalScore;
  const unlockedSet = new Set(snap.israel.unlockedTechIds);

  const events: TurnEventEntry[] = [...snap.pendingTurnEvents];
  let blockedCount = snap.pendingBlockedCount;

  // Step 1: Track policy ramp BEFORE incrementing turnNumber
  const turnsSincePolicyChange = Math.max(
    0,
    snap.turnNumber - (snap.israel.lastPolicyChangeTurn ?? -10)
  );
  const nextReserveMonths =
    snap.israel.reserveMobilizedTurns > 0
      ? (snap.israel.reserveCallupConsecutiveMonths || 0) + 1
      : 0;

  const activeTechNode = snap.israel.activeResearchId
    ? INITIAL_TECH_TREE.find((t) => t.id === snap.israel.activeResearchId)
    : null;
  const rdBranchUsed = snap.israel.rdBranchUsedThisTurn || activeTechNode?.branch || '';
  const nextRdBranchStreak =
    rdBranchUsed && rdBranchUsed === snap.israel.rdBranchStreak?.branch
      ? { branch: rdBranchUsed, months: (snap.israel.rdBranchStreak?.months || 0) + 1 }
      : { branch: rdBranchUsed || 'none', months: rdBranchUsed ? 1 : 0 };

  const nextDipWindow = [
    ...(snap.israel.diplomacyOrIntelWindow || []).slice(-2),
    snap.israel.diplomacyOrIntelUsedThisTurn ? 1 : 0,
  ];
  const diplomacyOrIntelLast3Months = nextDipWindow.reduce((a, b) => a + b, 0);
  const conquestsLast3Months = (snap.israel.conquestHistoryCounts || [0])
    .slice(-3)
    .reduce((a, b) => a + b, 0);

  // Step 2: Consecutive ability streaks & Combined Arms combos
  const { nextStreaks, combosDetected } = advanceTurnStreaks(
    snap.israel.previousAbilityStreaks || {},
    new Set(snap.israel.abilitiesUsedThisTurn || [])
  );

  // Step 3: Territory integration & Garrison insurgency check
  const integrationResult = updateTerritoryIntegration(nationsToTerritories(snap.nations));

  // Step 4: Parallel balance rules
  const balanceAdjustments = evaluateMonthlyBalance(
    {
      conquestsLast3Months,
      heavyStrikesThisMonth: snap.israel.heavyStrikesThisMonth || 0,
      turnsSincePolicyChange,
      currentTurn: snap.turnNumber,
      repeatedAbilityCounts: nextStreaks,
      reserveCallupConsecutiveMonths: nextReserveMonths,
      rdBranchStreak: nextRdBranchStreak,
      diplomacyOrIntelLast3Months,
      homeFrontResilience: snap.israel.stability,
      activeCombosThisMonth: combosDetected,
      munitionsUsedThisMonth: snap.israel.munitionsUsedThisMonth || 0,
      munitionsMaxCapacity: snap.israel.munitionsMaxCapacity || 16,
      territories: integrationResult.updated,
    },
    toBalanceDifficulty(snap.difficulty)
  );

  if (integrationResult.underGarrisonedTerritories.length > 0) {
    balanceAdjustments.reportNotices.unshift({
      type: 'warning',
      messageHe: `התנגדות מקומית עקב חוסר בחיל־מצב (${integrationResult.underGarrisonedTerritories.join(', ')}): האינטגרציה נעצרה, מתיחות +${integrationResult.insurgencyThreatDelta}, חוסן -${integrationResult.resiliencePenalty}%.`,
    });
  }

  // Step 5: Monthly economy (S-Curve + +70% cap + overdraft surcharge)
  let totalEconLevels = 0;
  for (const proj of ECONOMY_PROJECTS) {
    totalEconLevels += snap.israel.economyLevels[proj.id] || 0;
  }
  const militaryUpkeepBase =
    snap.israel.armorBrigades * 0.52 +
    snap.israel.airSquadrons * 0.72 +
    snap.israel.missileBatteries * 0.58 +
    (snap.israel.airDefenseLevel + snap.israel.borderDefenseLevel + snap.israel.cyberDefenseLevel) *
      0.42 +
    (snap.israel.reserveMobilizedTurns > 0 ? 7 : 0);

  let techIncomePctBonus = 0;
  let techUpkeepDiscountPct = 0;
  for (const tech of INITIAL_TECH_TREE) {
    if (!unlockedSet.has(tech.id)) continue;
    techIncomePctBonus += tech.incomeBonusPct || 0;
    techUpkeepDiscountPct += tech.upkeepReductionPct || 0;
  }

  const economyResult = calculateMonthlyEconomy(
    {
      baseIsraelGdp: snap.israel.baseIncome,
      infrastructureTotalLevel: totalEconLevels,
      policy: toBudgetPolicy(snap.israel.economicPolicy || 'BALANCED'),
      turnsSincePolicyChange,
      techIncomeFlatBonus: stats.econIncome + stats.techFlatIncome,
      techIncomePctBonus: techIncomePctBonus / 100,
      tradeAndPeaceIncome: stats.tradeIncome,
      militaryUpkeepBase,
      techUpkeepDiscountPct: techUpkeepDiscountPct / 100,
      homeFrontResilience: snap.israel.stability,
      munitionsUsedThisMonth: snap.israel.munitionsUsedThisMonth || 0,
      munitionsMaxCapacity: snap.israel.munitionsMaxCapacity || 16,
      emergencyOverdraftCostBase: snap.israel.emergencyOverdraftCostBase || 8,
      territories: integrationResult.updated,
    },
    balanceAdjustments
  );

  // Treasury can go negative (debt) for insolvency tracking
  let nextTreasury = snap.israel.treasury + economyResult.netCashFlow;

  // Step 6: Research progression (scaled by rdEfficiencyMultiplier)
  const unlockedTechIds = [...snap.israel.unlockedTechIds];
  let activeResearchId = snap.israel.activeResearchId;
  let activeProgress = snap.israel.activeResearchProgress;
  let completedTechNameHe: string | null = null;
  const totalRpEarned = stats.researchPerTurn;

  if (activeResearchId) {
    const activeNode = INITIAL_TECH_TREE.find((t) => t.id === activeResearchId);
    if (activeNode) {
      activeProgress += totalRpEarned;
      if (activeProgress >= activeNode.costRp) {
        unlockedTechIds.push(activeNode.id);
        completedTechNameHe = activeNode.nameHe;
        activeProgress -= activeNode.costRp;
        const nextCandidate = INITIAL_TECH_TREE.find(
          (t) =>
            !unlockedTechIds.includes(t.id) &&
            (!t.prerequisiteId || unlockedTechIds.includes(t.prerequisiteId))
        );
        activeResearchId = nextCandidate ? nextCandidate.id : null;
        if (!activeResearchId) activeProgress = 0;

        events.unshift({
          id: `tech-done-${snap.turnNumber}`,
          category: 'RESEARCH',
          titleHe: `פריצת דרך טכנולוגית: ${activeNode.nameHe}`,
          detailHe: activeNode.effectSummaryHe,
          impactTone: 'positive',
        });
      }
    }
  }

  // Munitions replenishment
  const remainingMunitions = Math.max(0, snap.israel.munitionsStock);
  const nextMunitionsStock = Math.min(
    snap.israel.munitionsMaxCapacity,
    remainingMunitions + snap.israel.monthlyMunitionsProduction
  );

  // Step 7: Enemy AI Turn & Home-front resilience updates
  const difficultyAggro =
    snap.difficulty === 'IRON' ? 1.25 : snap.difficulty === 'CHALLENGE' ? 1.12 : 1;

  let enemyResilienceDamage = 0;
  let nextArmor = snap.israel.armorBrigades;
  const nextAir = snap.israel.airSquadrons;

  const techClarityBoost =
    (unlockedSet.has('tech-sat-intel') ? 22 : 0) + (unlockedSet.has('tech-mossad-ai') ? 25 : 0);

  const integrationById = new Map(integrationResult.updated.map((t) => [t.id, t]));

  const nextNations = snap.nations.map((n) => {
    if (n.id === 'israel') return n;
    const syncedTerritory = integrationById.get(n.id);

    if (n.relation === 'CONQUERED') {
      return {
        ...n,
        monthsSinceConquest: syncedTerritory?.monthsSinceConquest ?? n.monthsSinceConquest + 1,
        pacificationProgress: syncedTerritory?.pacificationProgress ?? n.pacificationProgress,
        stabilizationInvested: false,
        intelClarityPct: 100,
      };
    }

    const updated = {
      ...n,
      nonAggressionTurnsLeft: Math.max(0, n.nonAggressionTurnsLeft - 1),
      cyberDisruptedTurnsLeft: Math.max(0, n.cyberDisruptedTurnsLeft - 1),
      electronicJammedTurnsLeft: Math.max(0, (n.electronicJammedTurnsLeft || 0) - 1),
      blockadedTurnsLeft: Math.max(0, (n.blockadedTurnsLeft || 0) - 1),
      sanctionedTurnsLeft: Math.max(0, n.sanctionedTurnsLeft - 1),
      intelClarityPct: Math.min(
        100,
        Math.max(n.intelClarityPct ?? 40, (n.spyNetworkPlanted ? 100 : 35) + techClarityBoost)
      ),
    };

    const growthFactor =
      (updated.sanctionedTurnsLeft > 0 ? 0.45 : 1) *
      (updated.cyberDisruptedTurnsLeft > 0 ? 0.5 : 1) *
      (updated.blockadedTurnsLeft > 0 ? 0.4 : 1) *
      difficultyAggro;

    if (updated.relation === 'WAR' || updated.relation === 'HOSTILE') {
      const milGrowth = Math.max(1, Math.round((updated.gdpPerTurn * 0.28 + 2) * growthFactor));
      updated.militaryPower = Math.min(260, updated.militaryPower + milGrowth);
      updated.defenseRating = Math.min(180, updated.defenseRating + Math.round(milGrowth * 0.4));
    } else if (updated.relation === 'NEUTRAL') {
      updated.militaryPower = Math.min(220, updated.militaryPower + Math.round(2 * growthFactor));
    }

    const canStrike =
      (updated.relation === 'WAR' ||
        (updated.relation === 'HOSTILE' && updated.threatTendency === 'HIGH')) &&
      updated.nonAggressionTurnsLeft === 0 &&
      updated.cyberDisruptedTurnsLeft === 0 &&
      updated.electronicJammedTurnsLeft === 0;

    if (canStrike) {
      const strikeRoll = ((snap.turnNumber * 17 + updated.nameHe.length * 13) % 100) / 100;
      const shouldStrike = updated.relation === 'WAR' ? strikeRoll < 0.78 : strikeRoll < 0.48;

      if (shouldStrike) {
        const interceptRoll = (snap.turnNumber * 31 + updated.militaryPower) % 100;
        const attackStrength = updated.militaryPower * 0.22 * difficultyAggro;

        if (
          interceptRoll < stats.airInterceptChance ||
          stats.defensePower > attackStrength * 3.8
        ) {
          blockedCount += 1;
          events.push({
            id: `def-block-${n.id}-${snap.turnNumber}`,
            category: 'DEFENSE',
            titleHe: `יירוט מוצלח מול ${updated.nameHe}`,
            detailHe: `מערכות ההגנה האווירית${stats.jointDefensePartnersCount > 0 ? ' וההגנה האזורית המשותפת' : ''} בלמו תקיפה מ${updated.nameHe}.`,
            impactTone: 'positive',
          });
        } else {
          const stabLoss = Math.max(
            3,
            Math.min(10, Math.round((attackStrength - stats.defensePower * 0.08) * 0.28))
          );
          const treasLoss = Math.max(3, Math.round(stabLoss * 1.1));
          enemyResilienceDamage += stabLoss;
          nextTreasury -= treasLoss;

          if (updated.militaryPower > 95 && nextArmor > 3 && snap.turnNumber % 2 === 0) {
            nextArmor = Math.max(2, nextArmor - 1);
          }

          events.push({
            id: `enemy-hit-${n.id}-${snap.turnNumber}`,
            category: 'WORLD',
            titleHe: `חדירת תקיפה מ${updated.nameHe}`,
            detailHe: `שיגור/פשיטה מ${updated.nameHe} גרמה לנזק לעורף (-${stabLoss}% יציבות, -${treasLoss} מיל׳ ₪).`,
            impactTone: 'negative',
          });
        }
      }
    }

    return updated;
  });

  const stabilityRecovery = nextTreasury > 10 && snap.israel.stability < 95 ? 2 : 0;
  const nextStability = Math.min(
    100,
    Math.max(
      0,
      snap.israel.stability +
        policyCfg.stabilityDeltaPerTurn +
        balanceAdjustments.resilienceDelta -
        integrationResult.resiliencePenalty -
        enemyResilienceDamage +
        stabilityRecovery
    )
  );

  const nextRegionalThreat = Math.min(
    100,
    Math.max(
      0,
      (snap.israel.regionalThreat ?? 25) +
        balanceAdjustments.regionalThreatDelta +
        integrationResult.insurgencyThreatDelta
    )
  );

  // Strategic Threat Clock step (slower if Iran is conquered/peace/sanctioned/disrupted)
  const iran = nextNations.find((n) => n.id === 'iran');
  let clockStep = 4;
  if (!iran || iran.relation === 'CONQUERED' || iran.relation === 'PEACE' || iran.relation === 'ALLIED') {
    clockStep = 0;
  } else {
    if (iran.sanctionedTurnsLeft > 0) clockStep -= 2;
    if (iran.cyberDisruptedTurnsLeft > 0 || iran.blockadedTurnsLeft > 0) clockStep -= 1;
    clockStep = Math.max(1, clockStep);
  }

  // Step 8: Endgame 3-defeat + victory evaluation & Crisis Card
  const endgame = evaluateEndgame(
    nationsToTerritories(nextNations),
    nextStability,
    nextTreasury,
    snap.israel.endgameCounters,
    clockStep,
    toBalanceDifficulty(snap.difficulty)
  );

  const crisisCard =
    endgame.outcome.status === 'ongoing'
      ? maybePickCrisisCard(snap.turnNumber, snap.israel.recentCrisisIds || [])
      : null;

  const amanAdvisory = generateAmanAdvisory({
    regionalThreat: nextRegionalThreat,
    strategicThreatClock: endgame.nextCounters.strategicThreatClock,
    underGarrisonedTerritories: integrationResult.underGarrisonedTerritories,
    munitionsStock: nextMunitionsStock,
    munitionsMaxCapacity: snap.israel.munitionsMaxCapacity,
    homeFrontResilience: nextStability,
  });

  events.push({
    id: `eco-tick-${snap.turnNumber}`,
    category: 'ECONOMY',
    titleHe: `מאזן תקציב חודשי (${policyCfg.labelHe})`,
    detailHe: `הכנסה גולמית: +${economyResult.grossIncome} מיל׳ ₪ (תקרת תוצר ${economyResult.gdpCeiling}, בונוס +${economyResult.effectiveBonusPct}%) · תחזוקה: -${economyResult.totalUpkeep} מיל׳ ₪${economyResult.overdraftSurcharge > 0 ? ` · היטל חריגת חימוש: -${economyResult.overdraftSurcharge} מיל׳ ₪` : ''} · נטו: ${economyResult.netCashFlow >= 0 ? '+' : ''}${economyResult.netCashFlow} מיל׳ ₪.`,
    impactTone: economyResult.netCashFlow >= 0 ? 'positive' : 'negative',
  });

  let nextGameState = snap.gameState;
  let defeatReasonCode: GameSnapshot['defeatReasonCode'] = snap.defeatReasonCode;
  let defeatReasonHe: string | undefined = snap.defeatReasonHe;
  let victoryReasonHe: string | undefined = snap.victoryReasonHe;

  if (endgame.outcome.status === 'defeat') {
    nextGameState = 'GAME_OVER';
    defeatReasonCode = endgame.outcome.code;
    defeatReasonHe = endgame.outcome.reasonHe;
  } else if (endgame.outcome.status === 'victory') {
    nextGameState = 'VICTORY';
    victoryReasonHe = endgame.outcome.reasonHe;
  } else {
    nextGameState = 'ROUND_SUMMARY';
  }

  // Step 9: Advance turn counter ONLY at the very end
  const nextIsrael: IsraelState = {
    ...snap.israel,
    treasury: nextTreasury,
    baseIncome: economyResult.nextBaseIsraelGdp,
    researchPoints: snap.israel.researchPoints + totalRpEarned,
    stability: nextStability,
    armorBrigades: nextArmor,
    airSquadrons: nextAir,
    reserveMobilizedTurns: Math.max(0, snap.israel.reserveMobilizedTurns - 1),
    reserveCallupConsecutiveMonths: nextReserveMonths,
    unlockedTechIds,
    activeResearchId,
    activeResearchProgress: activeProgress,
    actionPoints: snap.israel.maxActionPoints,
    munitionsStock: nextMunitionsStock,
    munitionsUsedThisMonth: 0,
    abilityCostMultipliers: balanceAdjustments.abilityCostMultipliers,
    abilitiesUsedThisTurn: [],
    previousAbilityStreaks: nextStreaks,
    conquestHistoryCounts: [...(snap.israel.conquestHistoryCounts || [0]).slice(-2), 0],
    heavyStrikesThisMonth: 0,
    rdBranchUsedThisTurn: '',
    rdBranchStreak: nextRdBranchStreak,
    diplomacyOrIntelUsedThisTurn: false,
    diplomacyOrIntelWindow: nextDipWindow,
    regionalThreat: nextRegionalThreat,
    endgameCounters: endgame.nextCounters,
    recentCrisisIds: crisisCard
      ? [...(snap.israel.recentCrisisIds || []), crisisCard.id].slice(-5)
      : snap.israel.recentCrisisIds || [],
  };

  const nextStats = computeDerivedStats(
    nextIsrael,
    nextNations,
    snap.turnNumber + 1,
    snap.difficulty
  );

  const report: TurnSummaryReport = {
    turnNumber: snap.turnNumber,
    dateLabelHe: formatTurnDateHe(snap.turnNumber),
    treasuryBefore,
    treasuryAfter: nextTreasury,
    incomeEarned: economyResult.grossIncome,
    upkeepPaid: economyResult.totalUpkeep,
    overdraftSurcharge: economyResult.overdraftSurcharge,
    effectiveBonusPct: economyResult.effectiveBonusPct,
    monthlyIncomeBefore: stats.totalIncomePerTurn,
    monthlyIncomeAfter: nextStats.totalIncomePerTurn,
    researchGained: totalRpEarned,
    completedTechNameHe,
    stabilityBefore,
    stabilityAfter: nextStability,
    scoreAfter: nextStats.score.totalScore,
    scoreDelta: nextStats.score.totalScore - scoreBefore,
    territoriesConqueredThisTurn: snap.pendingConquests,
    attacksBlockedByDefense: blockedCount,
    underGarrisonedTerritories: integrationResult.underGarrisonedTerritories,
    balanceNotices: balanceAdjustments.reportNotices,
    activeSynergies: balanceAdjustments.activeSynergyBonuses,
    amanAdvisory,
    regionalControlPct: endgame.regionalControlPct,
    strategicThreatClock: endgame.nextCounters.strategicThreatClock,
    regionalThreat: nextRegionalThreat,
    events,
  };

  return {
    ...snap,
    gameState: nextGameState,
    turnNumber: snap.turnNumber + 1,
    israel: nextIsrael,
    nations: nextNations,
    pendingTurnEvents: [],
    pendingConquests: [],
    pendingBlockedCount: 0,
    turnStartTreasury: nextTreasury,
    turnStartStability: nextStability,
    turnStartScore: nextStats.score.totalScore,
    latestTurnSummary: report,
    activeCrisisCard: crisisCard,
    defeatReasonCode,
    defeatReasonHe,
    victoryReasonHe,
    turnHistory: [report, ...snap.turnHistory].slice(0, 30),
  };
}
