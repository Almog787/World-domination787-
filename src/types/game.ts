import type { BalanceAdjustments } from '../engine/balanceEngine';
import type { CrisisCard, EndgameCounters } from '../engine/endgameAndCrisis';

export type GameState =
  | 'TITLE_MENU'
  | 'PLAYING'
  | 'ROUND_SUMMARY'
  | 'VICTORY'
  | 'GAME_OVER';

export type DifficultyLevel = 'BALANCED' | 'CHALLENGE' | 'IRON';

export type EconomicPolicy = 'GROWTH' | 'BALANCED' | 'WAR_ECONOMY';

export type DiplomaticRelation =
  | 'SOVEREIGN'
  | 'ALLIED'
  | 'PEACE'
  | 'NEUTRAL'
  | 'HOSTILE'
  | 'WAR'
  | 'CONQUERED';

export type CommandTab =
  | 'MILITARY'
  | 'DEFENSE'
  | 'INTEL_CYBER'
  | 'DIPLOMACY'
  | 'ECONOMY'
  | 'RESEARCH';

export type AttackType =
  | 'AIR_STRIKE'
  | 'ELECTRONIC_WARFARE'
  | 'NAVAL_BLOCKADE'
  | 'MISSILE_BARRAGE'
  | 'EMP_STRIKE'
  | 'COMMANDO_RAID'
  | 'CYBER_ATTACK'
  | 'GROUND_INVASION';

export type DefenseActionType =
  | 'IRON_DOME_DEPLOY'
  | 'ARROW_LASER_GRID'
  | 'BORDER_FORTIFY'
  | 'CYBER_SHIELD'
  | 'RESERVE_MOBILIZATION';

export type EspionageActionType =
  | 'PLANT_SPY_NETWORK'
  | 'CYBER_INFRASTRUCTURE_HIT'
  | 'STEAL_TECH_BLUEPRINTS'
  | 'SABOTAGE_WEAPONS_DEPOT'
  | 'FALSE_FLAG_DISINFO'
  | 'COUNTER_INTELLIGENCE';

export type DiplomacyActionType =
  | 'PEACE_TREATY'
  | 'NON_AGGRESSION'
  | 'TRADE_CORRIDOR'
  | 'INTEL_PARTNERSHIP'
  | 'ARMS_EMBARGO_COALITION'
  | 'COVERT_BRIBE_INFLUENCE'
  | 'DECLARE_WAR';

export interface LatLngPoint {
  lat: number;
  lng: number;
}

export interface HomelandSettlement {
  id: string;
  nameHe: string;
  regionHe: string;
  lat: number;
  lng: number;
  isMajor?: boolean;
}

export interface Nation {
  id: string;
  nameHe: string;
  capitalHe: string;
  centerLatLng: LatLngPoint;
  territoryPolygons: LatLngPoint[][];
  gdpPerTurn: number;
  researchBonus: number;
  militaryPower: number;
  defenseRating: number;
  airDefense: number;
  cyberDefense: number;
  fortificationLevel: number;
  stability: number; // 0-100
  relation: DiplomaticRelation;
  relationScore: number; // -100 to +100
  nonAggressionTurnsLeft: number;
  cyberDisruptedTurnsLeft: number;
  electronicJammedTurnsLeft: number;
  blockadedTurnsLeft: number;
  sanctionedTurnsLeft: number;
  tradeCorridorActive: boolean;
  spyNetworkPlanted: boolean;
  neighbors: string[];
  descriptionHe: string;
  threatTendency: 'HIGH' | 'MEDIUM' | 'LOW';
  // Pacification & Fog-of-War fields
  monthsSinceConquest: number;
  pacificationProgress: number; // 0.15 -> 0.85
  assignedGarrisonUnits: number;
  requiredGarrisonUnits: number;
  stabilizationInvested: boolean;
  intelClarityPct: number; // 30..100
}

export interface TechNode {
  id: string;
  nameHe: string;
  branch: 'MILITARY' | 'DEFENSE' | 'ECONOMY' | 'CYBER';
  costRp: number;
  prerequisiteId?: string;
  effectSummaryHe: string;
  attackBonusPct?: number;
  airStrikeBonusPct?: number;
  groundInvasionBonusPct?: number;
  casualtyReductionPct?: number;
  defenseBonusPct?: number;
  incomeBonusPct?: number;
  flatIncomeBonus?: number;
  upkeepReductionPct?: number;
  rpPerTurnBonus?: number;
  spyBonusPct?: number;
  unlocksCyberStrike?: boolean;
}

export interface EconomyProject {
  id: string;
  nameHe: string;
  regionNoteHe: string;
  descriptionHe: string;
  baseCost: number;
  incomeGainPerLevel: number;
  rpGainPerLevel: number;
  defenseGainPerLevel: number;
  maxLevel: number;
}

export interface NationalScoreBreakdown {
  economyScore: number;
  militaryScore: number;
  techIntelScore: number;
  diplomacyStabilityScore: number;
  totalScore: number;
  rankTitleHe: string;
}

export interface IsraelState {
  treasury: number;
  baseIncome: number;
  researchPoints: number;
  baseResearchPerTurn: number;
  stability: number; // 0-100 homeland stability
  economicPolicy: EconomicPolicy;
  lastPolicyChangeTurn: number;
  armorBrigades: number;
  airSquadrons: number;
  missileBatteries: number;
  airDefenseLevel: number; // 1-10
  borderDefenseLevel: number; // 1-10
  cyberDefenseLevel: number; // 1-10
  intelNetworkLevel: number; // 1-10
  reserveMobilizedTurns: number;
  reserveCallupConsecutiveMonths: number;
  economyLevels: Record<string, number>;
  unlockedTechIds: string[];
  activeResearchId: string | null;
  activeResearchProgress: number;
  actionPoints: number;
  maxActionPoints: number;
  combatWinsCount: number;
  covertOpsCount: number;
  // Munitions & Sorties
  munitionsStock: number;
  munitionsMaxCapacity: number;
  monthlyMunitionsProduction: number;
  munitionsUsedThisMonth: number;
  emergencyOverdraftCostBase: number;
  // Dynamic Balance Tracking
  abilityCostMultipliers: Record<string, number>;
  abilitiesUsedThisTurn: string[];
  previousAbilityStreaks: Record<string, number>;
  conquestHistoryCounts: number[];
  heavyStrikesThisMonth: number;
  rdBranchUsedThisTurn: string;
  rdBranchStreak: { branch: string; months: number };
  diplomacyOrIntelUsedThisTurn: boolean;
  diplomacyOrIntelWindow: number[];
  regionalThreat: number;
  endgameCounters: EndgameCounters;
  recentCrisisIds: string[];
}

export interface TurnEventEntry {
  id: string;
  category: 'MILITARY' | 'DEFENSE' | 'INTEL' | 'ECONOMY' | 'RESEARCH' | 'DIPLOMACY' | 'WORLD';
  titleHe: string;
  detailHe: string;
  impactTone: 'positive' | 'negative' | 'neutral';
}

export interface TurnSummaryReport {
  turnNumber: number;
  dateLabelHe: string;
  treasuryBefore: number;
  treasuryAfter: number;
  incomeEarned: number;
  upkeepPaid: number;
  overdraftSurcharge?: number;
  effectiveBonusPct?: number;
  monthlyIncomeBefore?: number;
  monthlyIncomeAfter?: number;
  researchGained: number;
  completedTechNameHe: string | null;
  stabilityBefore: number;
  stabilityAfter: number;
  scoreAfter: number;
  scoreDelta: number;
  territoriesConqueredThisTurn: string[];
  attacksBlockedByDefense: number;
  underGarrisonedTerritories?: string[];
  balanceNotices?: BalanceAdjustments['reportNotices'];
  activeSynergies?: string[];
  amanAdvisory?: string[];
  regionalControlPct?: number;
  strategicThreatClock?: number;
  regionalThreat?: number;
  events: TurnEventEntry[];
}

export interface GameSnapshot {
  gameState: GameState;
  difficulty: DifficultyLevel;
  turnNumber: number;
  israel: IsraelState;
  nations: Nation[];
  selectedNationId: string;
  pendingTurnEvents: TurnEventEntry[];
  pendingConquests: string[];
  pendingBlockedCount: number;
  turnStartTreasury: number;
  turnStartStability: number;
  turnStartScore: number;
  turnHistory: TurnSummaryReport[];
  latestTurnSummary: TurnSummaryReport | null;
  activeCrisisCard: CrisisCard | null;
  defeatReasonCode?: 'home_front_collapse' | 'sovereign_bankruptcy' | 'adversary_strategic_breakout';
  defeatReasonHe?: string;
  victoryReasonHe?: string;
  soundEnabled: boolean;
}
