import { DifficultyLevel, TerritoryState } from './balanceEngine';

export type EndGameOutcome =
  | { status: 'ongoing' }
  | { status: 'victory'; reasonHe: string; regionalControlPct: number }
  | {
      status: 'defeat';
      code: 'home_front_collapse' | 'sovereign_bankruptcy' | 'adversary_strategic_breakout';
      reasonHe: string;
    };

export interface EndgameCounters {
  lowResilienceStreak: number; // Consecutive months < 15%
  insolvencyStreak: number; // Consecutive months < -150M
  strategicThreatClock: number; // 0..100
}

export interface CrisisEffects {
  treasuryDelta?: number;
  resilienceDelta?: number;
  legitimacyDelta?: number;
  regionalThreatDelta?: number;
  munitionsCapacityDelta?: number;
  munitionsStockDelta?: number;
  researchPointsDelta?: number;
  strategicThreatClockDelta?: number;
  grantTags?: string[];
  removeTags?: string[];
  cabinetTrustDelta?: number;
}

export interface CrisisOption {
  id: string;
  labelHe: string;
  descriptionHe: string;
  effects: CrisisEffects;
}

export interface CrisisCard {
  id: string;
  titleHe: string;
  summaryHe: string;
  options: CrisisOption[];
}

export const CRISIS_CARDS: CrisisCard[] = [
  {
    id: 'arms_parts_embargo',
    titleHe: 'אמברגו חלקי על רכיבי חימוש מהמערב',
    summaryHe: 'עיכוב במשלוחי חלקי חילוף וחימוש מדויק מעמיד את מערך התקיפה והייצור בצומת החלטה.',
    options: [
      {
        id: 'domestic_line',
        labelHe: 'פתיחת קו ייצור עצמי מואץ',
        descriptionHe: 'השקעה כבדה בתעשייה מקומית שמגדילה לצמיתות את תפוקת החימוש החודשית.',
        effects: {
          treasuryDelta: -40,
          munitionsCapacityDelta: 4,
          munitionsStockDelta: 4,
          grantTags: ['domestic_arms_line'],
        },
      },
      {
        id: 'diplomatic_lobbying',
        labelHe: 'לחץ מדיני ושדלנות שקטה',
        descriptionHe: 'הקצאת תקציב לשדלנות להסרת החסמים, שיפור הלגיטימציה והורדת מתיחות.',
        effects: { treasuryDelta: -18, regionalThreatDelta: -6, legitimacyDelta: 5 },
      },
      {
        id: 'absorb_delay',
        labelHe: 'ספיגת העיכוב ושמירת קופה',
        descriptionHe: 'חיסכון כספי מיידי במחיר ירידה זמנית במלאי החימוש.',
        effects: { munitionsStockDelta: -3, resilienceDelta: -2 },
      },
    ],
  },
  {
    id: 'north_cyber_water_attack',
    titleHe: 'מתקפת סייבר על תשתיות מים וחשמל בצפון',
    summaryHe: 'זוהתה חדירה עוינת למערכות בקרה אזרחיות של מים וחשמל בגליל ובגולן.',
    options: [
      {
        id: 'emergency_cyber_patch',
        labelHe: 'גיוס סייבר חירום והקשחת רשתות',
        descriptionHe: 'בלימה מיידית של התקיפה ושיפור יכולות המחקר.',
        effects: {
          treasuryDelta: -25,
          researchPointsDelta: 12,
          resilienceDelta: 2,
          grantTags: ['cyber_grid_hardened'],
        },
      },
      {
        id: 'absorb_disruption',
        labelHe: 'תיקון מקומי ללא תקציב חירום',
        descriptionHe: 'שמירה על התקציב אך פגיעה זמנית בחוסן העורף.',
        effects: { resilienceDelta: -6 },
      },
    ],
  },
  {
    id: 'med_gas_discovery',
    titleHe: 'תגלית גז וטכנולוגיית אנרגיה בים התיכון',
    summaryHe: 'הערכה גאולוגית מאשרת מרבץ משמעותי באזור הכלכלי הבלעדי של ישראל.',
    options: [
      {
        id: 'fast_extraction',
        labelHe: 'פיתוח מואץ למאגר לאומי',
        descriptionHe: 'השקעה ראשונית המניבה הכנסה ומחקר טכנולוגי.',
        effects: { treasuryDelta: -20, researchPointsDelta: 15, resilienceDelta: 3 },
      },
      {
        id: 'export_deal',
        labelHe: 'מימוש מיידי בחוזה ייצוא אזורי',
        descriptionHe: 'הזרמת מזומן מהירה לקופה, שיפור לגיטימציה ופתיחת עסקת גז אזורית.',
        effects: {
          treasuryDelta: 45,
          regionalThreatDelta: -5,
          legitimacyDelta: 6,
          grantTags: ['gas_export_deal'],
        },
      },
    ],
  },
  {
    id: 'iran_enrichment_spike',
    titleHe: 'אינדיקציה להאצת פרויקט הסף האסטרטגי באיראן',
    summaryHe: 'מקורות מודיעין מתריעים על קפיצה בתוכנית האסטרטגית אם לא תיעצר בזמן.',
    options: [
      {
        id: 'covert_sabotage_funding',
        labelHe: 'מימון מבצע סיכול והחדרת סייבר',
        descriptionHe: 'האטת השעון האסטרטגי תוך השקעה תקציבית ישירה.',
        effects: { treasuryDelta: -35, strategicThreatClockDelta: -18, regionalThreatDelta: 6 },
      },
      {
        id: 'international_sanctions_push',
        labelHe: 'מהלך סנקציות וקואליציה מדינית',
        descriptionHe: 'בלימה מתונה יותר של השעון תוך חיזוק הלגיטימציה הבינלאומית.',
        effects: {
          treasuryDelta: -15,
          strategicThreatClockDelta: -8,
          regionalThreatDelta: -4,
          legitimacyDelta: 4,
        },
      },
    ],
  },
];

export function computeRegionalControlPct(territories: TerritoryState[]): number {
  if (territories.length === 0) return 0;
  const controlled = territories.filter(
    (t) => t.id === 'israel' || t.isConquered || t.hasPeaceTreaty
  ).length;
  return Math.round((controlled / territories.length) * 100);
}

export function evaluateEndgame(
  territories: TerritoryState[],
  homeFrontResilience: number,
  treasuryAfterTurn: number,
  prevCounters: EndgameCounters,
  strategicClockIncrementThisTurn: number,
  difficulty: DifficultyLevel
): {
  regionalControlPct: number;
  nextCounters: EndgameCounters;
  outcome: EndGameOutcome;
} {
  const lowResilienceStreak = homeFrontResilience < 15 ? prevCounters.lowResilienceStreak + 1 : 0;
  const insolvencyStreak = treasuryAfterTurn < -150 ? prevCounters.insolvencyStreak + 1 : 0;

  const clockScale = difficulty === 'iron' ? 1.25 : difficulty === 'strategic' ? 1.1 : 1.0;
  const strategicThreatClock = Math.min(
    100,
    Math.max(
      0,
      Math.round(prevCounters.strategicThreatClock + strategicClockIncrementThisTurn * clockScale)
    )
  );

  const nextCounters: EndgameCounters = {
    lowResilienceStreak,
    insolvencyStreak,
    strategicThreatClock,
  };

  const regionalControlPct = computeRegionalControlPct(territories);

  if (lowResilienceStreak >= 2) {
    return {
      regionalControlPct,
      nextCounters,
      outcome: {
        status: 'defeat',
        code: 'home_front_collapse',
        reasonHe: 'חוסן העורף ירד מתחת ל־15% במשך חודשיים רצופים והמדינה איבדה יכולת תפקוד.',
      },
    };
  }

  if (insolvencyStreak >= 3) {
    return {
      regionalControlPct,
      nextCounters,
      outcome: {
        status: 'defeat',
        code: 'sovereign_bankruptcy',
        reasonHe: 'גירעון כבד מתחת ל־150- מיל׳ ₪ במשך 3 חודשים רצופים הוביל לחדלות פירעון.',
      },
    };
  }

  if (strategicThreatClock >= 100) {
    return {
      regionalControlPct,
      nextCounters,
      outcome: {
        status: 'defeat',
        code: 'adversary_strategic_breakout',
        reasonHe: 'שעון האיום האסטרטגי האזורי הגיע ל־100% מבלי שסוכל בזמן.',
      },
    };
  }

  const allControlled = territories.every(
    (t) => t.id === 'israel' || t.isConquered || t.hasPeaceTreaty
  );
  const criticalUnpacified = territories.some(
    (t) => t.isConquered && t.pacificationProgress < 0.4
  );

  if (allControlled && !criticalUnpacified) {
    return {
      regionalControlPct: 100,
      nextCounters,
      outcome: {
        status: 'victory',
        regionalControlPct: 100,
        reasonHe: 'הושגה שליטה אסטרטגית מלאה בזירת המזרח התיכון! השלב הגלובלי נפתח.',
      },
    };
  }

  return {
    regionalControlPct,
    nextCounters,
    outcome: { status: 'ongoing' },
  };
}

export function maybePickCrisisCard(
  currentTurn: number,
  recentCrisisIds: string[]
): CrisisCard | null {
  if (currentTurn < 3 || currentTurn % 3 !== 0) return null;
  const eligible = CRISIS_CARDS.filter((c) => !recentCrisisIds.slice(-2).includes(c.id));
  const pool = eligible.length > 0 ? eligible : CRISIS_CARDS;
  return pool[currentTurn % pool.length];
}

export function generateAmanAdvisory(params: {
  regionalThreat: number;
  strategicThreatClock: number;
  underGarrisonedTerritories: string[];
  munitionsStock: number;
  munitionsMaxCapacity: number;
  homeFrontResilience: number;
  legitimacy?: number;
  tradeDisruptionPct?: number;
}): string[] {
  const lines: string[] = [];

  if (params.strategicThreatClock >= 65) {
    lines.push(
      `התרעת אמ״ן דחופה: שעון האיום האסטרטגי עומד על ${params.strategicThreatClock}% — מומלץ לשלב סייבר, קומנדו או תקיפת עומק.`
    );
  } else if ((params.tradeDisruptionPct ?? 0) > 0) {
    lines.push(
      `שיבוש סחר ימי פעיל (-${params.tradeDisruptionPct}% הכנסות מסחר): הטלת סגר ימי או סייבר על תימן תפסיק את החנק הימי.`
    );
  } else if (params.regionalThreat >= 60) {
    lines.push(
      `מתיחות אזורית גבוהה (${params.regionalThreat}/100): ציר היריב מתאם תגבורות ונתיבי הברחה.`
    );
  } else {
    lines.push('מוקד מודיעיני: רמת המתיחות האזורית בשליטה; הזדמנות לשדרוג תשתיות ואיסוף לווייני.');
  }

  if (params.underGarrisonedTerritories.length > 0) {
    lines.push(
      `אבטחת גבולות: נדרש תגבור חיל־מצב ב־${params.underGarrisonedTerritories.join(', ')} למניעת חיכוך וירידת חוסן.`
    );
  } else if ((params.legitimacy ?? 78) < 45) {
    lines.push(
      `אזהרת לגיטימציה (${params.legitimacy}%): שכנות מתונות שוקלות צינון יחסים — שלב מהלכים מדיניים או הפחת עוצמת אש.`
    );
  } else if (params.homeFrontResilience < 55) {
    lines.push('עדיפות לעורף: חוסן האוכלוסייה נמוך — חזק את מערכי כיפת ברזל, חץ 3 ומגן אור.');
  } else {
    lines.push('יציבות פנים: מערך העורף והאבטחה האזורית מאפשרים גמישות מבצעית.');
  }

  if (params.munitionsStock < Math.ceil(params.munitionsMaxCapacity * 0.4)) {
    lines.push('מצב חימוש: מלאי החימוש נמוך — שקול חודש התאוששות או הרחבת התעשיות הביטחוניות.');
  } else {
    lines.push('טיפ טקטי: שילוב ל״א עם תקיפה אווירית או סייבר עם טילים מעניק מכפיל יעילות ללא קנס עלות.');
  }

  return lines.slice(0, 3);
}
