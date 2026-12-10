import { z } from 'zod';
import { createInitialIsraelState, createInitialNations } from '../data/middleEastData';
import { DifficultyLevel, GameSnapshot, Nation } from '../types/game';

const LatLngSchema = z.object({
  lat: z.number().finite(),
  lng: z.number().finite(),
});

const EndgameCountersSchema = z.object({
  lowResilienceStreak: z.number().int().min(0).default(0),
  insolvencyStreak: z.number().int().min(0).default(0),
  strategicThreatClock: z.number().min(0).max(100).default(10),
});

const StoryletStateSchema = z.object({
  tags: z.array(z.string()).default([]),
  cooldowns: z.record(z.string(), z.number()).default({}),
  triggerCounts: z.record(z.string(), z.number()).default({}),
});

const CabinetTrustSchema = z.object({
  IDF_CHIEF: z.number().min(0).max(100).default(70),
  MOSSAD_HEAD: z.number().min(0).max(100).default(70),
  FINANCE_MINISTER: z.number().min(0).max(100).default(68),
  FOREIGN_MINISTER: z.number().min(0).max(100).default(68),
});

const AdvisorRecommendationSchema = z.object({
  advisorId: z.enum(['IDF_CHIEF', 'MOSSAD_HEAD', 'FINANCE_MINISTER', 'FOREIGN_MINISTER']),
  advisorNameHe: z.string(),
  roleHe: z.string(),
  titleHe: z.string(),
  detailHe: z.string(),
  bonusSummaryHe: z.string(),
  adopted: z.boolean().default(false),
});

const NationPartialSchema = z
  .object({
    id: z.string(),
    nameHe: z.string().optional(),
    capitalHe: z.string().optional(),
    centerLatLng: LatLngSchema.optional(),
    territoryPolygons: z.array(z.array(LatLngSchema)).optional(),
    gdpPerTurn: z.number().optional(),
    researchBonus: z.number().optional(),
    militaryPower: z.number().optional(),
    defenseRating: z.number().optional(),
    airDefense: z.number().optional(),
    cyberDefense: z.number().optional(),
    fortificationLevel: z.number().optional(),
    stability: z.number().optional(),
    relation: z
      .enum(['SOVEREIGN', 'ALLIED', 'PEACE', 'NEUTRAL', 'HOSTILE', 'WAR', 'CONQUERED'])
      .optional(),
    relationScore: z.number().optional(),
    nonAggressionTurnsLeft: z.number().optional(),
    cyberDisruptedTurnsLeft: z.number().optional(),
    electronicJammedTurnsLeft: z.number().optional(),
    blockadedTurnsLeft: z.number().optional(),
    sanctionedTurnsLeft: z.number().optional(),
    tradeCorridorActive: z.boolean().optional(),
    spyNetworkPlanted: z.boolean().optional(),
    monthsSinceConquest: z.number().optional(),
    pacificationProgress: z.number().optional(),
    assignedGarrisonUnits: z.number().optional(),
    requiredGarrisonUnits: z.number().optional(),
    stabilizationInvested: z.boolean().optional(),
    intelClarityPct: z.number().optional(),
    terrainType: z.enum(['CONVENTIONAL', 'UNDERGROUND', 'DEEP_BUNKERS']).optional(),
    aiPersonality: z
      .enum([
        'STRATEGIC_PATRON',
        'PROXY_CELL',
        'REGIONAL_RIVAL',
        'MODERATE_NEIGHBOR',
        'DEFENSIVE_PARTNER',
      ])
      .optional(),
    lastAiIntent: z
      .enum([
        'STRIKE_ISRAEL',
        'FUND_PROXIES',
        'DISRUPT_TRADE',
        'BUILD_UP',
        'CYBER_OP',
        'DIPLOMATIC_COOLING',
        'SEEK_TRUCE',
      ])
      .optional(),
  })
  .passthrough();

const IsraelPartialSchema = z
  .object({
    treasury: z.number(),
    baseIncome: z.number(),
    researchPoints: z.number(),
    baseResearchPerTurn: z.number(),
    stability: z.number(),
    legitimacy: z.number().min(0).max(100).optional(),
    rngSeed: z.number().int().optional(),
    tradeDisruptionTurnsLeft: z.number().int().min(0).optional(),
    tradeDisruptionPct: z.number().min(0).max(100).optional(),
    economicPolicy: z.enum(['GROWTH', 'BALANCED', 'WAR_ECONOMY']).optional(),
    lastPolicyChangeTurn: z.number().optional(),
    armorBrigades: z.number(),
    airSquadrons: z.number(),
    missileBatteries: z.number(),
    airDefenseLevel: z.number(),
    borderDefenseLevel: z.number(),
    cyberDefenseLevel: z.number(),
    intelNetworkLevel: z.number().optional(),
    reserveMobilizedTurns: z.number().optional(),
    reserveCallupConsecutiveMonths: z.number().optional(),
    economyLevels: z.record(z.string(), z.number()).optional(),
    unlockedTechIds: z.array(z.string()).optional(),
    activeResearchId: z.string().nullable().optional(),
    activeResearchProgress: z.number().optional(),
    actionPoints: z.number().optional(),
    maxActionPoints: z.number().optional(),
    combatWinsCount: z.number().optional(),
    covertOpsCount: z.number().optional(),
    munitionsStock: z.number().optional(),
    munitionsMaxCapacity: z.number().optional(),
    monthlyMunitionsProduction: z.number().optional(),
    munitionsUsedThisMonth: z.number().optional(),
    emergencyOverdraftCostBase: z.number().optional(),
    abilityCostMultipliers: z.record(z.string(), z.number()).optional(),
    abilitiesUsedThisTurn: z.array(z.string()).optional(),
    previousAbilityStreaks: z.record(z.string(), z.number()).optional(),
    conquestHistoryCounts: z.array(z.number()).optional(),
    heavyStrikesThisMonth: z.number().optional(),
    rdBranchUsedThisTurn: z.string().optional(),
    rdBranchStreak: z.object({ branch: z.string(), months: z.number() }).optional(),
    diplomacyOrIntelUsedThisTurn: z.boolean().optional(),
    diplomacyOrIntelWindow: z.array(z.number()).optional(),
    regionalThreat: z.number().optional(),
    endgameCounters: EndgameCountersSchema.optional(),
    recentCrisisIds: z.array(z.string()).optional(),
    cabinetTrust: CabinetTrustSchema.optional(),
    storyletState: StoryletStateSchema.optional(),
    activeCabinetRecommendations: z.array(AdvisorRecommendationSchema).optional(),
    adoptedAdvisorIdsThisTurn: z
      .array(z.enum(['IDF_CHIEF', 'MOSSAD_HEAD', 'FINANCE_MINISTER', 'FOREIGN_MINISTER']))
      .optional(),
  })
  .passthrough();

const GameSnapshotInputSchema = z
  .object({
    schemaVersion: z.number().optional(),
    gameState: z.enum(['TITLE_MENU', 'PLAYING', 'ROUND_SUMMARY', 'VICTORY', 'GAME_OVER']),
    difficulty: z.enum(['BALANCED', 'CHALLENGE', 'IRON']).default('BALANCED'),
    turnNumber: z.number().int().min(1).default(1),
    israel: IsraelPartialSchema,
    nations: z.array(NationPartialSchema).min(1),
    selectedNationId: z.string().default('israel'),
    pendingTurnEvents: z.array(z.any()).default([]),
    pendingConquests: z.array(z.string()).default([]),
    pendingBlockedCount: z.number().default(0),
    turnStartTreasury: z.number().optional(),
    turnStartStability: z.number().optional(),
    turnStartLegitimacy: z.number().optional(),
    turnStartScore: z.number().optional(),
    turnHistory: z.array(z.any()).default([]),
    latestTurnSummary: z.any().nullable().default(null),
    activeCrisisCard: z.any().nullable().default(null),
    telegraphedIntents: z.array(z.any()).default([]),
    mapArcFlows: z.array(z.any()).default([]),
    defeatReasonCode: z
      .enum(['home_front_collapse', 'sovereign_bankruptcy', 'adversary_strategic_breakout'])
      .optional(),
    defeatReasonHe: z.string().optional(),
    victoryReasonHe: z.string().optional(),
    soundEnabled: z.boolean().default(true),
  })
  .passthrough();

export function parseAndMigrateSave(rawData: unknown): GameSnapshot | null {
  const parsed = GameSnapshotInputSchema.safeParse(rawData);
  if (!parsed.success) {
    return null;
  }

  const data = parsed.data;
  const difficulty: DifficultyLevel = data.difficulty;
  const templateIsrael = createInitialIsraelState(difficulty);
  const templateNations = createInitialNations(difficulty);

  const hydratedNations: Nation[] = data.nations.map((savedNation) => {
    const tpl = templateNations.find((t) => t.id === savedNation.id) || templateNations[0];
    const rel = savedNation.relation ?? tpl.relation;
    return {
      ...tpl,
      ...savedNation,
      relation: rel,
      monthsSinceConquest: savedNation.monthsSinceConquest ?? 0,
      pacificationProgress:
        savedNation.pacificationProgress ??
        (rel === 'CONQUERED' ? 0.55 : tpl.pacificationProgress),
      assignedGarrisonUnits: savedNation.assignedGarrisonUnits ?? 0,
      requiredGarrisonUnits: savedNation.requiredGarrisonUnits ?? tpl.requiredGarrisonUnits,
      stabilizationInvested: savedNation.stabilizationInvested ?? false,
      intelClarityPct:
        savedNation.intelClarityPct ??
        (savedNation.spyNetworkPlanted || rel === 'CONQUERED' ? 100 : tpl.intelClarityPct),
      centerLatLng: savedNation.centerLatLng || tpl.centerLatLng,
      territoryPolygons:
        Array.isArray(savedNation.territoryPolygons) && savedNation.territoryPolygons.length > 0
          ? savedNation.territoryPolygons
          : tpl.territoryPolygons,
      terrainType: savedNation.terrainType ?? tpl.terrainType,
      aiPersonality: savedNation.aiPersonality ?? tpl.aiPersonality,
    };
  });

  // Ensure any newly introduced nations not present in older saves are included safely
  for (const tplNation of templateNations) {
    if (!hydratedNations.some((n) => n.id === tplNation.id)) {
      hydratedNations.push(tplNation);
    }
  }

  const hydratedIsrael = {
    ...templateIsrael,
    ...data.israel,
    legitimacy: data.israel.legitimacy ?? templateIsrael.legitimacy,
    rngSeed: data.israel.rngSeed ?? templateIsrael.rngSeed,
    tradeDisruptionTurnsLeft: data.israel.tradeDisruptionTurnsLeft ?? 0,
    tradeDisruptionPct: data.israel.tradeDisruptionPct ?? 0,
    economyLevels: {
      ...templateIsrael.economyLevels,
      ...(data.israel.economyLevels || {}),
    },
    endgameCounters: {
      ...templateIsrael.endgameCounters,
      ...(data.israel.endgameCounters || {}),
    },
    rdBranchStreak: data.israel.rdBranchStreak || templateIsrael.rdBranchStreak,
    cabinetTrust: {
      ...templateIsrael.cabinetTrust,
      ...(data.israel.cabinetTrust || {}),
    },
    storyletState: {
      ...templateIsrael.storyletState,
      ...(data.israel.storyletState || {}),
    },
    activeCabinetRecommendations: data.israel.activeCabinetRecommendations || [],
    adoptedAdvisorIdsThisTurn: data.israel.adoptedAdvisorIdsThisTurn || [],
  };

  return {
    schemaVersion: 3,
    gameState: data.gameState,
    difficulty,
    turnNumber: data.turnNumber,
    israel: hydratedIsrael,
    nations: hydratedNations,
    selectedNationId: data.selectedNationId || 'israel',
    pendingTurnEvents: data.pendingTurnEvents || [],
    pendingConquests: data.pendingConquests || [],
    pendingBlockedCount: data.pendingBlockedCount || 0,
    turnStartTreasury: data.turnStartTreasury ?? hydratedIsrael.treasury,
    turnStartStability: data.turnStartStability ?? hydratedIsrael.stability,
    turnStartLegitimacy: data.turnStartLegitimacy ?? hydratedIsrael.legitimacy,
    turnStartScore: data.turnStartScore ?? 0,
    turnHistory: data.turnHistory || [],
    latestTurnSummary: data.latestTurnSummary ?? null,
    activeCrisisCard: data.activeCrisisCard ?? null,
    telegraphedIntents: data.telegraphedIntents || [],
    mapArcFlows: data.mapArcFlows || [],
    defeatReasonCode: data.defeatReasonCode,
    defeatReasonHe: data.defeatReasonHe,
    victoryReasonHe: data.victoryReasonHe,
    soundEnabled: data.soundEnabled ?? true,
  };
}

export function serializeSnapshotForExport(snapshot: GameSnapshot): string {
  return JSON.stringify(
    {
      schemaVersion: 3,
      exportedAt: new Date().toISOString(),
      snapshot,
    },
    null,
    2
  );
}

export function parseImportedSnapshotJson(jsonText: string): GameSnapshot | null {
  try {
    const raw = JSON.parse(jsonText) as { snapshot?: unknown } | unknown;
    const candidate =
      raw && typeof raw === 'object' && 'snapshot' in raw
        ? (raw as { snapshot: unknown }).snapshot
        : raw;
    return parseAndMigrateSave(candidate);
  } catch {
    return null;
  }
}
