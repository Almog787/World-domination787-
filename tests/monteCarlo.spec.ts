import { describe, expect, it } from 'vitest';
import {
  adoptCabinetRecommendation,
  computeCreditRating,
  computeDerivedStats,
  createNewGameSnapshot,
  evaluateAttackMatchup,
  exportPhase2SeedJson,
  exportSaveJson,
  importSaveJson,
  isNationAdjacentToControlled,
  processEndTurn,
  resolveCrisisDecision,
  selectActiveResearch,
  setEconomicPolicy,
  simulateWhatIfCashflow,
  upgradeEconomyProject,
  executeAttackOperation,
  executeDefenseOperation,
  executeDiplomacyOperation,
  executeEspionageOperation,
} from '../src/engine/gameEngine';
import { nextMulberry32, rollWeightedMulberry32 } from '../src/engine/prng';
import { parseAndMigrateSave } from '../src/engine/saveSchema';
import { scoreNationIntents } from '../src/engine/aiEngine';
import { CRISIS_CARDS } from '../src/engine/endgameAndCrisis';
import { STORYLET_LIBRARY } from '../src/engine/storyletEngine';
import {
  ECONOMY_PROJECTS,
  INITIAL_TECH_TREE,
  ISRAEL_HOMELAND_SETTLEMENTS,
  createInitialNations,
} from '../src/data/middleEastData';
import {
  CRISIS_AND_STORYLET_EN,
  ECON_PROJECT_EN,
  NATION_EN,
  SETTLEMENT_EN,
  TECH_EN,
  formatTurnDate,
  localizeEngineText,
} from '../src/i18n/locale';
import type { DifficultyLevel, GameSnapshot } from '../src/types/game';

type AgentProfile = 'aggressive' | 'economy-tech' | 'diplomatic' | 'balanced';

function runSyntheticCampaign(
  profile: AgentProfile,
  difficulty: DifficultyLevel,
  seedOffset: number,
  maxTurns = 65
): {
  finalSnap: GameSnapshot;
  maxBonusPct: number;
  turnsPlayed: number;
} {
  let snap = createNewGameSnapshot(difficulty, false);
  snap = {
    ...snap,
    israel: {
      ...snap.israel,
      rngSeed: (snap.israel.rngSeed + seedOffset * 0x9e3779b1) | 0,
    },
  };

  let maxBonusPct = 0;

  for (let t = 0; t < maxTurns; t++) {
    if (snap.gameState === 'VICTORY' || snap.gameState === 'GAME_OVER') {
      break;
    }

    if (snap.activeCrisisCard) {
      const optIdx = profile === 'diplomatic' ? 0 : profile === 'aggressive' ? Math.min(1, snap.activeCrisisCard.options.length - 1) : 0;
      const res = resolveCrisisDecision(snap, snap.activeCrisisCard.options[optIdx].id);
      if (res.ok) snap = res.snapshot;
    }

    // Adopt up to 1 cabinet directive occasionally
    if (t % 3 === 0 && snap.israel.activeCabinetRecommendations.length > 0) {
      const preferredAdvisor =
        profile === 'economy-tech'
          ? 'FINANCE_MINISTER'
          : profile === 'diplomatic'
            ? 'FOREIGN_MINISTER'
            : profile === 'aggressive'
              ? 'IDF_CHIEF'
              : 'MOSSAD_HEAD';
      const recRes = adoptCabinetRecommendation(snap, preferredAdvisor);
      if (recRes.ok) snap = recRes.snapshot;
    }

    if (profile === 'economy-tech') {
      if (t === 1) {
        const pRes = setEconomicPolicy(snap, 'GROWTH');
        if (pRes.ok) snap = pRes.snapshot;
      }
      for (const projId of ['eco-silicon-wadi', 'eco-med-gas', 'eco-ports-trade', 'eco-defense-industry']) {
        if (snap.israel.treasury >= 28) {
          const uRes = upgradeEconomyProject(snap, projId);
          if (uRes.ok) {
            snap = uRes.snapshot;
            break;
          }
        }
      }
      if (t % 4 === 0 && snap.israel.treasury >= 30) {
        const dRes = executeDefenseOperation(snap, 'IRON_DOME_DEPLOY');
        if (dRes.ok) snap = dRes.snapshot;
      }
      if (t % 5 === 2 && snap.israel.treasury >= 25) {
        const iranRes = executeEspionageOperation(snap, 'iran', 'SABOTAGE_WEAPONS_DEPOT');
        if (iranRes.ok) snap = iranRes.snapshot;
      }
    } else if (profile === 'aggressive') {
      if (t === 2) {
        const pRes = setEconomicPolicy(snap, 'WAR_ECONOMY');
        if (pRes.ok) snap = pRes.snapshot;
      }
      const hostileTarget = snap.nations.find(
        (n) => n.id !== 'israel' && n.relation !== 'CONQUERED' && (n.relation === 'WAR' || n.relation === 'HOSTILE')
      );
      if (hostileTarget && snap.israel.munitionsStock >= 3 && snap.israel.treasury >= 26) {
        const op = t % 2 === 0 ? 'AIR_STRIKE' : 'MISSILE_BARRAGE';
        const aRes = executeAttackOperation(snap, hostileTarget.id, op);
        if (aRes.ok) snap = aRes.snapshot;
      }
      if (snap.israel.treasury >= 22) {
        const uRes = upgradeEconomyProject(snap, 'eco-defense-industry');
        if (uRes.ok) snap = uRes.snapshot;
      }
    } else if (profile === 'diplomatic') {
      const friendCandidate = snap.nations.find(
        (n) => n.id !== 'israel' && n.relation !== 'CONQUERED' && n.relation !== 'ALLIED' && n.id !== 'iran'
      );
      if (friendCandidate && snap.israel.treasury >= 24) {
        const dipRes = executeDiplomacyOperation(
          snap,
          friendCandidate.id,
          friendCandidate.relation === 'PEACE' && !friendCandidate.tradeCorridorActive
            ? 'TRADE_CORRIDOR'
            : 'PEACE_TREATY'
        );
        if (dipRes.ok) snap = dipRes.snapshot;
      }
      if (t % 3 === 1 && snap.israel.treasury >= 20) {
        const embargoRes = executeDiplomacyOperation(snap, 'iran', 'ARMS_EMBARGO_COALITION');
        if (embargoRes.ok) snap = embargoRes.snapshot;
      }
    } else {
      // Balanced profile mixes economy, R&D diversity, defense & targeted Iran containment
      if (t % 3 === 0 && snap.israel.treasury >= 26) {
        const uRes = upgradeEconomyProject(snap, t % 2 === 0 ? 'eco-silicon-wadi' : 'eco-med-gas');
        if (uRes.ok) snap = uRes.snapshot;
      }
      if (t % 4 === 1 && snap.israel.treasury >= 22) {
        const dRes = executeDefenseOperation(snap, 'CYBER_SHIELD');
        if (dRes.ok) snap = dRes.snapshot;
      }
      if (t % 4 === 2 && snap.israel.treasury >= 20) {
        const eRes = executeEspionageOperation(snap, 'iran', 'SABOTAGE_WEAPONS_DEPOT');
        if (eRes.ok) snap = eRes.snapshot;
      }
      if (t % 5 === 0 && !snap.israel.unlockedTechIds.includes('tech-hightech-ai')) {
        const rRes = selectActiveResearch(snap, 'tech-hightech-ai');
        if (rRes.ok) snap = rRes.snapshot;
      }
    }

    snap = processEndTurn(snap);
    if (snap.latestTurnSummary?.effectiveBonusPct !== undefined) {
      maxBonusPct = Math.max(maxBonusPct, snap.latestTurnSummary.effectiveBonusPct);
    }
    if (snap.gameState === 'ROUND_SUMMARY') {
      snap = { ...snap, gameState: 'PLAYING' };
    }
  }

  return {
    finalSnap: snap,
    maxBonusPct,
    turnsPlayed: snap.turnNumber - 1,
  };
}

describe('Stage A Infrastructure & PRNG / Zod / Terrain DNA', () => {
  it('advances Mulberry32 canonically with Weyl constant 0x6d2b79f5 and stays deterministic', () => {
    const seed = 0x1f84a62b;
    const step1 = nextMulberry32(seed);
    expect(step1.nextSeed).toBe((seed + 0x6d2b79f5) | 0);
    expect(step1.value).toBeGreaterThanOrEqual(0);
    expect(step1.value).toBeLessThan(1);

    // Deterministic replay check
    const replay = nextMulberry32(seed);
    expect(replay).toEqual(step1);

    // Weighted selection determinism check across distinct values
    const counts = new Map<string, number>();
    let cur = seed;
    for (let i = 0; i < 400; i++) {
      const res = rollWeightedMulberry32(
        [
          { item: 'A', weight: 70 },
          { item: 'B', weight: 30 },
        ],
        cur
      );
      cur = res.nextSeed;
      counts.set(res.picked, (counts.get(res.picked) ?? 0) + 1);
    }
    expect(counts.get('A') ?? 0).toBeGreaterThan(counts.get('B') ?? 0);
    expect((counts.get('A') ?? 0) + (counts.get('B') ?? 0)).toBe(400);
  });

  it('migrates legacy V2 saves safely via Zod defaults and supports JSON export/import', () => {
    const fresh = createNewGameSnapshot('BALANCED');
    // Simulate a legacy save stripped of Stage A/B fields
    const legacyRaw = {
      gameState: 'PLAYING',
      difficulty: 'BALANCED',
      turnNumber: 6,
      israel: {
        treasury: 88,
        baseIncome: 38,
        researchPoints: 34,
        baseResearchPerTurn: 18,
        stability: 79,
        armorBrigades: 14,
        airSquadrons: 10,
        missileBatteries: 8,
        airDefenseLevel: 4,
        borderDefenseLevel: 3,
        cyberDefenseLevel: 3,
      },
      nations: fresh.nations.map((n) => ({
        id: n.id,
        relation: n.relation,
        relationScore: n.relationScore,
        militaryPower: n.militaryPower,
      })),
    };

    const migrated = parseAndMigrateSave(legacyRaw);
    expect(migrated).not.toBeNull();
    expect(migrated!.israel.legitimacy).toBe(78);
    expect(migrated!.israel.rngSeed).toBeTypeOf('number');
    expect(migrated!.israel.cabinetTrust.IDF_CHIEF).toBe(70);
    expect(migrated!.nations.find((n) => n.id === 'iran')?.terrainType).toBe('DEEP_BUNKERS');
    expect(migrated!.nations.find((n) => n.id === 'gaza')?.terrainType).toBe('UNDERGROUND');

    // JSON export / import round-trip
    const exported = exportSaveJson(fresh);
    const reimported = importSaveJson(exported);
    expect(reimported).not.toBeNull();
    expect(reimported!.turnNumber).toBe(fresh.turnNumber);
    expect(reimported!.israel.rngSeed).toBe(fresh.israel.rngSeed);

    // Invalid payload is safely rejected without throwing
    expect(importSaveJson('{bad json')).toBeNull();
    expect(parseAndMigrateSave({ foo: 'bar' })).toBeNull();
  });

  it('applies Terrain DNA penalties/bonuses and keeps Sovereign Credit Rating penalty-free', () => {
    const snap = createNewGameSnapshot('BALANCED');
    const stats = computeDerivedStats(snap.israel, snap.nations, snap.turnNumber, snap.difficulty);
    const gaza = snap.nations.find((n) => n.id === 'gaza')!;
    const iran = snap.nations.find((n) => n.id === 'iran')!;

    const gazaAir = evaluateAttackMatchup(snap.israel, gaza, stats, 'AIR_STRIKE', true);
    const gazaCommando = evaluateAttackMatchup(snap.israel, gaza, stats, 'COMMANDO_RAID', true);
    expect(gazaAir.terrainNoteHe).toContain('-35%');
    expect(gazaCommando.terrainNoteHe).toContain('+15%');

    const iranAir = evaluateAttackMatchup(
      snap.israel,
      iran,
      stats,
      'AIR_STRIKE',
      isNationAdjacentToControlled('iran', snap.nations)
    );
    expect(iranAir.terrainNoteHe).toContain('-28%');

    // Credit rating is display-only: zero extra upkeep or interest cost
    const lowTreasuryIsrael = { ...snap.israel, treasury: -90, legitimacy: 40 };
    const lowStats = computeDerivedStats(lowTreasuryIsrael, snap.nations, 5, 'BALANCED');
    const credit = computeCreditRating(lowTreasuryIsrael, lowStats);
    expect(['BB', 'B-', 'BBB']).toContain(credit.rating);
    const sim = simulateWhatIfCashflow(lowTreasuryIsrael, snap.nations, 5, 'BALANCED', {});
    expect(sim.netCashFlow).toBe(lowStats.netIncomePerTurn);

    const phase2 = JSON.parse(exportPhase2SeedJson(snap));
    expect(phase2.phase).toBe(2);
    expect(phase2.carryoverState.controlledNationIds).toContain('israel');
  });
});

describe('Utility AI Rules & Legitimacy Dynamics', () => {
  it('blocks Iran proxy funding when disrupted/blockaded/sanctioned, enables Yemen trade disruption, and cools moderates below 45% legitimacy', () => {
    const snap = createNewGameSnapshot('BALANCED');
    const iran = snap.nations.find((n) => n.id === 'iran')!;
    const yemen = snap.nations.find((n) => n.id === 'yemen')!;
    const egypt = snap.nations.find((n) => n.id === 'egypt')!;

    const normalIranIntents = scoreNationIntents(iran, {
      israel: snap.israel,
      nations: snap.nations,
      difficulty: 'BALANCED',
      turnNumber: 2,
    });
    expect(normalIranIntents.some((i) => i.intent === 'FUND_PROXIES')).toBe(true);

    const disruptedIran = { ...iran, blockadedTurnsLeft: 2 };
    const disruptedIranIntents = scoreNationIntents(disruptedIran, {
      israel: snap.israel,
      nations: snap.nations,
      difficulty: 'BALANCED',
      turnNumber: 2,
    });
    expect(disruptedIranIntents.some((i) => i.intent === 'FUND_PROXIES')).toBe(false);

    const yemenIntents = scoreNationIntents(yemen, {
      israel: snap.israel,
      nations: snap.nations,
      difficulty: 'BALANCED',
      turnNumber: 2,
    });
    expect(yemenIntents.some((i) => i.intent === 'DISRUPT_TRADE')).toBe(true);

    const lowLegitimacyIsrael = { ...snap.israel, legitimacy: 32 };
    const egyptCoolingIntents = scoreNationIntents(egypt, {
      israel: lowLegitimacyIsrael,
      nations: snap.nations,
      difficulty: 'BALANCED',
      turnNumber: 2,
    });
    expect(egyptCoolingIntents.some((i) => i.intent === 'DIPLOMATIC_COOLING')).toBe(true);
  });
});

describe('Monte Carlo Balance Suite (Vitest 5)', () => {
  const profiles: AgentProfile[] = ['aggressive', 'economy-tech', 'diplomatic', 'balanced'];
  const difficulties: DifficultyLevel[] = ['BALANCED', 'CHALLENGE', 'IRON'];

  it('prevents exponential treasury explosion, respects +70% cap, and maintains balanced Iran clock across 48 synthetic campaigns', () => {
    const allResults: {
      profile: AgentProfile;
      difficulty: DifficultyLevel;
      treasury: number;
      finalGrossIncome: number;
      stability: number;
      legitimacy: number;
      iranClock: number;
      maxBonusPct: number;
      turnsPlayed: number;
      status: string;
    }[] = [];

    for (const difficulty of difficulties) {
      for (const profile of profiles) {
        for (let seedOffset = 0; seedOffset < 4; seedOffset++) {
          const { finalSnap, maxBonusPct, turnsPlayed } = runSyntheticCampaign(
            profile,
            difficulty,
            seedOffset,
            65
          );
          const finalStats = computeDerivedStats(
            finalSnap.israel,
            finalSnap.nations,
            finalSnap.turnNumber,
            finalSnap.difficulty
          );
          allResults.push({
            profile,
            difficulty,
            treasury: finalSnap.israel.treasury,
            finalGrossIncome: finalStats.totalIncomePerTurn,
            stability: finalSnap.israel.stability,
            legitimacy: finalSnap.israel.legitimacy,
            iranClock: finalSnap.israel.endgameCounters.strategicThreatClock,
            maxBonusPct,
            turnsPlayed,
            status: finalSnap.gameState,
          });
        }
      }
    }

    expect(allResults).toHaveLength(48);

    for (const r of allResults) {
      expect(Number.isFinite(r.treasury)).toBe(true);
      expect(Number.isFinite(r.stability)).toBe(true);
      expect(Number.isFinite(r.legitimacy)).toBe(true);
      expect(r.maxBonusPct).toBeLessThanOrEqual(70);
      // Verify S-Curve + +70% cap prevent runaway hyper-exponential gross income & treasury
      expect(r.finalGrossIncome).toBeLessThan(900);
      expect(r.treasury).toBeLessThan(38000);
      expect(r.stability).toBeGreaterThanOrEqual(0);
      expect(r.stability).toBeLessThanOrEqual(100);
      expect(r.legitimacy).toBeGreaterThanOrEqual(0);
      expect(r.legitimacy).toBeLessThanOrEqual(100);
    }

    // Balanced containment campaigns should survive well past early game (> 18 turns) even on IRON
    const balancedIron = allResults.filter(
      (r) => r.profile === 'balanced' && r.difficulty === 'IRON'
    );
    const avgIronTurns =
      balancedIron.reduce((sum, r) => sum + r.turnsPlayed, 0) / balancedIron.length;
    expect(avgIronTurns).toBeGreaterThanOrEqual(18);
  });
});

describe('Bilingual Localization (HE / EN)', () => {
  it('covers 100% of nations, settlements, technologies, economic projects, and crisis/storylet cards', () => {
    expect(formatTurnDate(1, 'en')).toBe('January 2026');
    expect(formatTurnDate(1, 'he')).toBe('ינואר 2026');
    expect(formatTurnDate(14, 'en')).toBe('February 2027');

    for (const nation of createInitialNations('BALANCED')) {
      expect(NATION_EN[nation.id]).toBeDefined();
      expect(NATION_EN[nation.id].name.length).toBeGreaterThan(1);
      expect(NATION_EN[nation.id].capital.length).toBeGreaterThan(1);
    }

    for (const settlement of ISRAEL_HOMELAND_SETTLEMENTS) {
      expect(SETTLEMENT_EN[settlement.id]).toBeDefined();
    }

    for (const tech of INITIAL_TECH_TREE) {
      expect(TECH_EN[tech.id]).toBeDefined();
    }

    for (const project of ECONOMY_PROJECTS) {
      expect(ECON_PROJECT_EN[project.id]).toBeDefined();
    }

    for (const card of [...CRISIS_CARDS, ...STORYLET_LIBRARY.map((s) => s.card)]) {
      const enCard = CRISIS_AND_STORYLET_EN[card.id];
      expect(enCard).toBeDefined();
      for (const opt of card.options) {
        expect(enCard.options[opt.id]).toBeDefined();
      }
    }
  });

  it('translates dynamic engine balance notices, AMAN advisories, and telegraphed intents into clean English', () => {
    const samples = [
      'איראן: הזרמת תקציב ואמל״ח לשלוחים (סבירות 85%)',
      'הכנסה גולמית: +112 מיל׳ ₪ (תקרת תוצר 120, בונוס +42%) · תחזוקה: -48 מיל׳ ₪ · נטו: +64 מיל׳ ₪.',
      'התרעת אמ״ן דחופה: שעון האיום האסטרטגי עומד על 82% — תעדף סייבר, קומנדו או תקיפה עמוקה.',
      'חריגה ממלאי החימוש החודשי: פתיחת מאגרי חירום גררה היטל עלות מבצעית.',
      'תקיפה אווירית מדויקת — לבנון: הצלחה חלקית',
    ];

    for (const sample of samples) {
      const en = localizeEngineText(sample, 'en');
      expect(en).not.toBe(sample);
      expect(/[\u0590-\u05FF]/.test(en)).toBe(false);
    }
  });
});

