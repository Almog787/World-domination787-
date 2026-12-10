import {
  AiIntentType,
  DifficultyLevel,
  IsraelState,
  MapArcFlow,
  Nation,
  TelegraphedIntent,
  TurnEventEntry,
} from '../types/game';
import { nextMulberry32, rollWeightedMulberry32 } from './prng';

export interface AiScoringContext {
  israel: IsraelState;
  nations: Nation[];
  difficulty: DifficultyLevel;
  turnNumber: number;
}

export interface ScoredIntent {
  intent: AiIntentType;
  score: number;
}

const PROXY_IDS = new Set(['gaza', 'lebanon', 'yemen']);
const MODERATE_NEIGHBOR_IDS = new Set(['egypt', 'jordan', 'saudi', 'turkey', 'uae']);

const INTENT_LABELS_HE: Record<AiIntentType, string> = {
  STRIKE_ISRAEL: 'היערכות לתקיפה ישירה / ירי',
  FUND_PROXIES: 'הזרמת תקציב ואמל״ח לשלוחים',
  DISRUPT_TRADE: 'שיבוש נתיבי סחר ושיט בים סוף',
  BUILD_UP: 'התעצמות והצטיידות צבאית',
  CYBER_OP: 'מתקפת סייבר על תשתיות',
  DIPLOMATIC_COOLING: 'צינון יחסים והתרחקות מדינית',
  SEEK_TRUCE: 'איתות להפוגה / הפחתת מתיחות',
};

export function scoreNationIntents(nation: Nation, ctx: AiScoringContext): ScoredIntent[] {
  if (nation.id === 'israel' || nation.relation === 'CONQUERED') {
    return [];
  }

  const isHostileOrWar = nation.relation === 'WAR' || nation.relation === 'HOSTILE';
  const isPeaceOrAllied = nation.relation === 'PEACE' || nation.relation === 'ALLIED';
  const isDisrupted =
    nation.cyberDisruptedTurnsLeft > 0 ||
    (nation.electronicJammedTurnsLeft || 0) > 0 ||
    (nation.blockadedTurnsLeft || 0) > 0;
  const activeProxies = ctx.nations.filter(
    (n) => PROXY_IDS.has(n.id) && (n.relation === 'WAR' || n.relation === 'HOSTILE')
  );

  const scores: Record<AiIntentType, number> = {
    STRIKE_ISRAEL: 0,
    FUND_PROXIES: 0,
    DISRUPT_TRADE: 0,
    BUILD_UP: 0,
    CYBER_OP: 0,
    DIPLOMATIC_COOLING: 0,
    SEEK_TRUCE: 0,
  };

  // 1. STRIKE_ISRAEL
  const canStrike =
    (nation.relation === 'WAR' ||
      (nation.relation === 'HOSTILE' && nation.threatTendency === 'HIGH')) &&
    nation.nonAggressionTurnsLeft === 0 &&
    nation.cyberDisruptedTurnsLeft === 0 &&
    (nation.electronicJammedTurnsLeft || 0) === 0;

  if (canStrike) {
    let strikeScore = nation.relation === 'WAR' ? 66 : 44;
    if (nation.militaryPower > 85) strikeScore += 10;
    if (ctx.israel.stability < 60) strikeScore += 8;
    if ((nation.blockadedTurnsLeft || 0) > 0) strikeScore -= 22;
    if (nation.sanctionedTurnsLeft > 0) strikeScore -= 12;
    scores.STRIKE_ISRAEL = Math.max(8, Math.min(95, strikeScore));
  }

  // 2. FUND_PROXIES (Iran STRATEGIC_PATRON only, blocked when disrupted/blockaded/sanctioned or 0 active proxies)
  if (
    nation.aiPersonality === 'STRATEGIC_PATRON' &&
    !isDisrupted &&
    nation.sanctionedTurnsLeft === 0 &&
    activeProxies.length > 0 &&
    (nation.relation === 'WAR' || nation.relation === 'HOSTILE' || nation.relation === 'NEUTRAL')
  ) {
    scores.FUND_PROXIES = Math.min(90, 58 + activeProxies.length * 9);
  }

  // 3. DISRUPT_TRADE (Yemen maritime/shipping disruption when hostile/war & un-blockaded)
  if (
    nation.id === 'yemen' &&
    isHostileOrWar &&
    (nation.blockadedTurnsLeft || 0) === 0 &&
    nation.cyberDisruptedTurnsLeft === 0
  ) {
    scores.DISRUPT_TRADE = ctx.israel.tradeDisruptionTurnsLeft > 0 ? 52 : 76;
  }

  // 4. BUILD_UP
  if (isHostileOrWar || nation.relation === 'NEUTRAL') {
    let buildScore = nation.relation === 'NEUTRAL' ? 48 : 38;
    if (nation.militaryPower < 70) buildScore += 18;
    if ((nation.blockadedTurnsLeft || 0) > 0) buildScore -= 18;
    if (nation.sanctionedTurnsLeft > 0) buildScore -= 10;
    scores.BUILD_UP = Math.max(10, Math.min(85, buildScore));
  }

  // 5. CYBER_OP
  if (
    isHostileOrWar &&
    nation.cyberDisruptedTurnsLeft === 0 &&
    nation.cyberDefense >= 24 &&
    nation.nonAggressionTurnsLeft === 0
  ) {
    scores.CYBER_OP = Math.min(
      82,
      32 + (nation.id === 'iran' ? 20 : 6) + Math.round(nation.cyberDefense * 0.25)
    );
  }

  // 6. DIPLOMATIC_COOLING (Moderate neighbors react when Israel legitimacy < 45)
  if (MODERATE_NEIGHBOR_IDS.has(nation.id) && ctx.israel.legitimacy < 45) {
    const gap = 45 - ctx.israel.legitimacy;
    scores.DIPLOMATIC_COOLING = Math.min(92, 48 + Math.round(gap * 1.1));
  } else if (isPeaceOrAllied) {
    // Low baseline maintenance intent so peaceful allies aren't silent
    scores.BUILD_UP = 22;
  }

  // 7. SEEK_TRUCE
  if (
    isHostileOrWar &&
    (nation.stability < 30 || nation.militaryPower < 26) &&
    ctx.israel.legitimacy >= 45
  ) {
    scores.SEEK_TRUCE = 46;
  }

  return (Object.keys(scores) as AiIntentType[])
    .map((intent) => ({ intent, score: scores[intent] }))
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score);
}

export function computeTelegraphedIntents(ctx: AiScoringContext): TelegraphedIntent[] {
  const telegraphed: TelegraphedIntent[] = [];

  for (const nation of ctx.nations) {
    if (nation.id === 'israel' || nation.relation === 'CONQUERED') continue;
    const clarity = nation.intelClarityPct ?? 45;
    if (clarity < 65 && !nation.spyNetworkPlanted) continue;

    const ranked = scoreNationIntents(nation, ctx);
    if (ranked.length === 0) continue;

    const top = ranked[0];
    // Skip benign buildup unless hostile/war
    if (
      top.intent === 'BUILD_UP' &&
      (nation.relation === 'PEACE' || nation.relation === 'ALLIED')
    ) {
      continue;
    }

    const severity: TelegraphedIntent['severity'] =
      top.intent === 'STRIKE_ISRAEL' ||
      top.intent === 'FUND_PROXIES' ||
      top.intent === 'DISRUPT_TRADE'
        ? 'high'
        : top.intent === 'CYBER_OP' || top.intent === 'DIPLOMATIC_COOLING'
          ? 'medium'
          : 'low';

    telegraphed.push({
      nationId: nation.id,
      nationNameHe: nation.nameHe,
      intent: top.intent,
      score: top.score,
      summaryHe: `${nation.nameHe}: ${INTENT_LABELS_HE[top.intent]} (סבירות ${top.score}%)`,
      severity,
    });
  }

  return telegraphed.sort((a, b) => b.score - a.score);
}

export interface AiTurnResolution {
  nextNations: Nation[];
  nextRngSeed: number;
  nextTreasuryDelta: number;
  enemyResilienceDamage: number;
  armorLoss: number;
  blockedCount: number;
  nextTradeDisruptionTurnsLeft: number;
  nextTradeDisruptionPct: number;
  legitimacyDelta: number;
  events: TurnEventEntry[];
  mapArcFlows: MapArcFlow[];
  aiIntentSummaryHe: string[];
}

export function resolveRegionalAiTurn(params: {
  israel: IsraelState;
  nations: Nation[];
  turnNumber: number;
  difficulty: DifficultyLevel;
  airInterceptChance: number;
  defensePower: number;
  jointDefensePartnersCount: number;
  techClarityBoost: number;
  integrationById: Map<
    string,
    { monthsSinceConquest: number; pacificationProgress: number }
  >;
}): AiTurnResolution {
  const difficultyAggro =
    params.difficulty === 'IRON' ? 1.25 : params.difficulty === 'CHALLENGE' ? 1.12 : 1;

  let rngSeed = params.israel.rngSeed;
  let nextTreasuryDelta = 0;
  let enemyResilienceDamage = 0;
  let armorLoss = 0;
  let blockedCount = 0;
  let legitimacyDelta = 0;

  let nextTradeDisruptionTurnsLeft = Math.max(
    0,
    (params.israel.tradeDisruptionTurnsLeft ?? 0) - 1
  );
  let nextTradeDisruptionPct =
    nextTradeDisruptionTurnsLeft > 0 ? (params.israel.tradeDisruptionPct ?? 0) : 0;

  const events: TurnEventEntry[] = [];
  const mapArcFlows: MapArcFlow[] = [];
  const aiIntentSummaryHe: string[] = [];
  const proxyPowerBoosts = new Map<string, number>();

  // Step 1: Tick passive nation timers, clarity & evaluate AI intents
  const intermediateNations = params.nations.map((n) => {
    if (n.id === 'israel') return n;
    const synced = params.integrationById.get(n.id);

    if (n.relation === 'CONQUERED') {
      return {
        ...n,
        monthsSinceConquest: synced?.monthsSinceConquest ?? n.monthsSinceConquest + 1,
        pacificationProgress: synced?.pacificationProgress ?? n.pacificationProgress,
        stabilizationInvested: false,
        intelClarityPct: 100,
      };
    }

    return {
      ...n,
      nonAggressionTurnsLeft: Math.max(0, n.nonAggressionTurnsLeft - 1),
      cyberDisruptedTurnsLeft: Math.max(0, n.cyberDisruptedTurnsLeft - 1),
      electronicJammedTurnsLeft: Math.max(0, (n.electronicJammedTurnsLeft || 0) - 1),
      blockadedTurnsLeft: Math.max(0, (n.blockadedTurnsLeft || 0) - 1),
      sanctionedTurnsLeft: Math.max(0, n.sanctionedTurnsLeft - 1),
      intelClarityPct: Math.min(
        100,
        Math.max(n.intelClarityPct ?? 40, (n.spyNetworkPlanted ? 100 : 35) + params.techClarityBoost)
      ),
    };
  });

  const nextNations = intermediateNations.map((updated) => {
    if (updated.id === 'israel' || updated.relation === 'CONQUERED') return updated;

    const growthFactor =
      (updated.sanctionedTurnsLeft > 0 ? 0.45 : 1) *
      (updated.cyberDisruptedTurnsLeft > 0 ? 0.5 : 1) *
      ((updated.blockadedTurnsLeft || 0) > 0 ? 0.4 : 1) *
      difficultyAggro;

    if (updated.relation === 'WAR' || updated.relation === 'HOSTILE') {
      const milGrowth = Math.max(1, Math.round((updated.gdpPerTurn * 0.25 + 2) * growthFactor));
      updated.militaryPower = Math.min(260, updated.militaryPower + milGrowth);
      updated.defenseRating = Math.min(180, updated.defenseRating + Math.round(milGrowth * 0.38));
    } else if (updated.relation === 'NEUTRAL') {
      updated.militaryPower = Math.min(220, updated.militaryPower + Math.round(2 * growthFactor));
    }

    // Score intents and pick among top 2-3 using Mulberry32
    const ranked = scoreNationIntents(updated, {
      israel: params.israel,
      nations: intermediateNations,
      difficulty: params.difficulty,
      turnNumber: params.turnNumber,
    });

    if (ranked.length === 0) return updated;

    const topCandidates = ranked.slice(0, 3).map((r) => ({ item: r.intent, weight: r.score }));
    const rolled = rollWeightedMulberry32(topCandidates, rngSeed);
    rngSeed = rolled.nextSeed;
    const chosenIntent = rolled.picked;
    updated.lastAiIntent = chosenIntent;

    if (chosenIntent === 'STRIKE_ISRAEL') {
      const interceptRoll = nextMulberry32(rngSeed);
      rngSeed = interceptRoll.nextSeed;
      const rollPct = interceptRoll.value * 100;
      const attackStrength = updated.militaryPower * 0.22 * difficultyAggro;

      mapArcFlows.push({
        id: `arc-atk-${updated.id}-${params.turnNumber}`,
        fromNationId: updated.id,
        toNationId: 'israel',
        kind: 'ATTACK',
        labelHe: `שיגור מ${updated.nameHe}`,
      });

      if (rollPct < params.airInterceptChance || params.defensePower > attackStrength * 3.8) {
        blockedCount += 1;
        aiIntentSummaryHe.push(`${updated.nameHe}: תקיפה יורטה`);
        events.push({
          id: `def-block-${updated.id}-${params.turnNumber}`,
          category: 'DEFENSE',
          titleHe: `יירוט מוצלח מול ${updated.nameHe}`,
          detailHe: `מערכות ההגנה האווירית${params.jointDefensePartnersCount > 0 ? ' וההגנה האזורית המשותפת' : ''} בלמו תקיפה מ${updated.nameHe}.`,
          impactTone: 'positive',
        });
      } else {
        const stabLoss = Math.max(
          3,
          Math.min(10, Math.round((attackStrength - params.defensePower * 0.08) * 0.28))
        );
        const treasLoss = Math.max(3, Math.round(stabLoss * 1.1));
        enemyResilienceDamage += stabLoss;
        nextTreasuryDelta -= treasLoss;

        if (
          updated.militaryPower > 95 &&
          params.israel.armorBrigades - armorLoss > 3 &&
          params.turnNumber % 2 === 0
        ) {
          armorLoss += 1;
        }

        aiIntentSummaryHe.push(`${updated.nameHe}: תקיפה שגרמה לנזק בעורף`);
        events.push({
          id: `enemy-hit-${updated.id}-${params.turnNumber}`,
          category: 'WORLD',
          titleHe: `חדירת תקיפה מ${updated.nameHe}`,
          detailHe: `שיגור/פשיטה מ${updated.nameHe} גרמה לנזק לעורף (-${stabLoss}% יציבות, -${treasLoss} מיל׳ ₪).`,
          impactTone: 'negative',
        });
      }
    } else if (chosenIntent === 'FUND_PROXIES') {
      const activeProxies = intermediateNations.filter(
        (p) => PROXY_IDS.has(p.id) && (p.relation === 'WAR' || p.relation === 'HOSTILE')
      );
      if (activeProxies.length > 0) {
        for (const p of activeProxies) {
          proxyPowerBoosts.set(p.id, (proxyPowerBoosts.get(p.id) ?? 0) + 7);
          mapArcFlows.push({
            id: `arc-proxy-${updated.id}-${p.id}-${params.turnNumber}`,
            fromNationId: updated.id,
            toNationId: p.id,
            kind: 'PROXY_FUND',
            labelHe: `מימון שלוח (${p.nameHe})`,
          });
        }
        aiIntentSummaryHe.push(
          `${updated.nameHe}: הזרמת סיוע ל-${activeProxies.map((p) => p.nameHe).join(', ')}`
        );
        events.push({
          id: `ai-proxy-${updated.id}-${params.turnNumber}`,
          category: 'WORLD',
          titleHe: `ציר איראני: תגבור שלוחים באזור`,
          detailHe: `${updated.nameHe} הזרימה אמל״ח ומזומנים לחזיתות פעילות (${activeProxies.map((p) => p.nameHe).join(', ')}) — +7 כוח לכל שלוח.`,
          impactTone: 'negative',
        });
      }
    } else if (chosenIntent === 'DISRUPT_TRADE') {
      const cutPct = Math.min(
        45,
        Math.max(25, Math.round(24 + updated.militaryPower * 0.24 * difficultyAggro))
      );
      nextTradeDisruptionTurnsLeft = Math.max(nextTradeDisruptionTurnsLeft, 2);
      nextTradeDisruptionPct = Math.max(nextTradeDisruptionPct, cutPct);

      mapArcFlows.push({
        id: `arc-trade-${updated.id}-${params.turnNumber}`,
        fromNationId: updated.id,
        toNationId: 'israel',
        kind: 'TRADE_DISRUPT',
        labelHe: 'שיבוש סחר ים סוף',
      });
      aiIntentSummaryHe.push(`${updated.nameHe}: חסימת סחר ימי (-${cutPct}%)`);
      events.push({
        id: `ai-trade-${updated.id}-${params.turnNumber}`,
        category: 'WORLD',
        titleHe: `איום על נתיבי השיט בים סוף (${updated.nameHe})`,
        detailHe: `${updated.nameHe} משבשת ספנות ומקצצת ${cutPct}% מהכנסות מסדרונות הסחר למשך חודשיים (הטלת סגר ימי או סייבר תסיר את האיום).`,
        impactTone: 'negative',
      });
    } else if (chosenIntent === 'CYBER_OP') {
      const cyberRoll = nextMulberry32(rngSeed);
      rngSeed = cyberRoll.nextSeed;
      const israelCyberDefenseScore = params.israel.cyberDefenseLevel * 12 + 28;
      const enemyCyberAttackScore = updated.cyberDefense * 0.95 * difficultyAggro;

      if (cyberRoll.value * israelCyberDefenseScore >= enemyCyberAttackScore * 0.55) {
        blockedCount += 1;
        aiIntentSummaryHe.push(`${updated.nameHe}: מתקפת סייבר נבלמה`);
        events.push({
          id: `ai-cyber-blk-${updated.id}-${params.turnNumber}`,
          category: 'DEFENSE',
          titleHe: `בלימת תקיפת סייבר מ${updated.nameHe}`,
          detailHe: `מערך הסייבר הלאומי בלם ניסיון חדירה לתשתיות מ${updated.nameHe}.`,
          impactTone: 'positive',
        });
      } else {
        const loss = 6;
        nextTreasuryDelta -= loss;
        enemyResilienceDamage += 2;
        aiIntentSummaryHe.push(`${updated.nameHe}: שיבוש סייבר קל (-${loss} מיל׳ ₪)`);
        events.push({
          id: `ai-cyber-hit-${updated.id}-${params.turnNumber}`,
          category: 'WORLD',
          titleHe: `מתקפת סייבר מאזור ${updated.nameHe}`,
          detailHe: `ניסיון סייבר שיבש פעילות נקודתית (-${loss} מיל׳ ₪, -2% חוסן).`,
          impactTone: 'negative',
        });
      }
    } else if (chosenIntent === 'DIPLOMATIC_COOLING') {
      const drop = Math.max(5, Math.round((45 - params.israel.legitimacy) * 0.35));
      updated.relationScore = Math.max(-100, updated.relationScore - drop);
      if (updated.relation === 'PEACE' && updated.relationScore < 0) {
        updated.relation = 'NEUTRAL';
        updated.tradeCorridorActive = false;
      } else if (updated.relation === 'ALLIED' && updated.relationScore < 35) {
        updated.relation = 'PEACE';
      }
      aiIntentSummaryHe.push(`${updated.nameHe}: צינון יחסים (-${drop} נק׳)`);
      events.push({
        id: `ai-cool-${updated.id}-${params.turnNumber}`,
        category: 'DIPLOMACY',
        titleHe: `צינון מדיני מ${updated.nameHe}`,
        detailHe: `בשל שחיקת הלגיטימציה הבינלאומית (<45%), ${updated.nameHe} צמצמה קשרים מדיניים (-${drop} ליחסים).`,
        impactTone: 'negative',
      });
    } else if (chosenIntent === 'SEEK_TRUCE') {
      updated.relationScore = Math.min(100, updated.relationScore + 8);
      if (updated.relation === 'WAR' && updated.relationScore > -60) {
        updated.relation = 'HOSTILE';
      }
      legitimacyDelta += 1;
      aiIntentSummaryHe.push(`${updated.nameHe}: גישוש להפוגה`);
      events.push({
        id: `ai-truce-${updated.id}-${params.turnNumber}`,
        category: 'DIPLOMACY',
        titleHe: `איתותי הפוגה מ${updated.nameHe}`,
        detailHe: `השחיקה הפנימית ב${updated.nameHe} מובילה למתינות זמנית ולאיתותים להפסקת אש.`,
        impactTone: 'neutral',
      });
    } else {
      // BUILD_UP
      if (updated.relation === 'WAR' || updated.relation === 'HOSTILE') {
        updated.militaryPower = Math.min(260, updated.militaryPower + 4);
      }
    }

    if (
      (updated.relation === 'ALLIED' || updated.tradeCorridorActive) &&
      chosenIntent !== 'DIPLOMATIC_COOLING'
    ) {
      mapArcFlows.push({
        id: `arc-ally-${updated.id}-${params.turnNumber}`,
        fromNationId: updated.id,
        toNationId: 'israel',
        kind: 'ALLY_TRADE',
        labelHe: `שיתוף פעולה (${updated.nameHe})`,
      });
    }

    return updated;
  });

  // Apply Iran proxy funding power boosts cleanly to target proxies
  const finalNations = nextNations.map((n) => {
    const boost = proxyPowerBoosts.get(n.id);
    if (!boost || n.relation === 'CONQUERED') return n;
    return {
      ...n,
      militaryPower: Math.min(260, n.militaryPower + boost),
    };
  });

  return {
    nextNations: finalNations,
    nextRngSeed: rngSeed,
    nextTreasuryDelta,
    enemyResilienceDamage,
    armorLoss,
    blockedCount,
    nextTradeDisruptionTurnsLeft,
    nextTradeDisruptionPct,
    legitimacyDelta,
    events,
    mapArcFlows,
    aiIntentSummaryHe,
  };
}
