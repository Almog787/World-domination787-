import {
  AdvisorId,
  AdvisorRecommendation,
  IsraelState,
  Nation,
  StoryletState,
} from '../types/game';
import { CrisisCard, CRISIS_CARDS } from './endgameAndCrisis';

export interface StoryletContext {
  turnNumber: number;
  israel: IsraelState;
  nations: Nation[];
  storyletState: StoryletState;
}

export interface StoryletDefinition {
  id: string;
  priority: number;
  cooldownTurns: number;
  maxTriggers: number;
  precondition: (ctx: StoryletContext) => boolean;
  card: CrisisCard;
}

export const STORYLET_LIBRARY: StoryletDefinition[] = [
  {
    id: 'gas_export_dividend',
    priority: 95,
    cooldownTurns: 8,
    maxTriggers: 2,
    precondition: (ctx) =>
      ctx.storyletState.tags.includes('gas_export_deal') && ctx.turnNumber >= 4,
    card: {
      id: 'gas_export_dividend',
      titleHe: 'דיבידנד אנרגיה מעסקת הגז הים־תיכונית',
      summaryHe: 'ייצוא הגז מניב עודפי הכנסות ומציע הזדמנות להרחבת רשת שיתופי הפעולה האזורית.',
      options: [
        {
          id: 'reinvest_energy_grid',
          labelHe: 'השקעה בתשתיות האנרגיה והגברת אמינות',
          descriptionHe: 'שמירת עודפים להורדת איומים ושיפור לגיטימציה בינלאומית (+30 מיל׳ ₪, +6% לגיטימציה).',
          effects: { treasuryDelta: 30, legitimacyDelta: 6, regionalThreatDelta: -4 },
        },
        {
          id: 'cash_dividend_sovereign',
          labelHe: 'הזרמה ישירה לקופת המדינה',
          descriptionHe: 'חיזוק נזילות מיידי של קופת האוצר (+52 מיל׳ ₪).',
          effects: { treasuryDelta: 52 },
        },
      ],
    },
  },
  {
    id: 'sovereign_credit_squeeze',
    priority: 92,
    cooldownTurns: 5,
    maxTriggers: 2,
    precondition: (ctx) => ctx.israel.treasury < -55,
    card: {
      id: 'sovereign_credit_squeeze',
      titleHe: 'לחץ בשווקים הפיננסיים בעקבות הגירעון',
      summaryHe: 'גירעון מצטבר בקופת המדינה מחייב תוכנית ייצוב תקציבית או קיצוץ זמני ברכש.',
      options: [
        {
          id: 'bond_issuance_stability',
          labelHe: 'הנפקת אג״ח מיוחדת והסדרת חוב',
          descriptionHe: 'גיוס הון מיידי (+65 מיל׳ ₪) במחיר קל של שחיקה בחוסן ובאמון (-4% חוסן, -3 לגיטימציה).',
          effects: {
            treasuryDelta: 65,
            resilienceDelta: -4,
            legitimacyDelta: -3,
            grantTags: ['overdraft_warning'],
          },
        },
        {
          id: 'fiscal_restraint',
          labelHe: 'הידוק חגורה ותיעדוף תקציבי',
          descriptionHe: 'התייעלות מתונה המאזנת חלקית את השווקים (+28 מיל׳ ₪, +4% לגיטימציה).',
          effects: { treasuryDelta: 28, legitimacyDelta: 4, cabinetTrustDelta: 3 },
        },
      ],
    },
  },
  {
    id: 'red_sea_coalition_window',
    priority: 88,
    cooldownTurns: 6,
    maxTriggers: 2,
    precondition: (ctx) =>
      ctx.israel.tradeDisruptionTurnsLeft > 0 &&
      ctx.nations.some((n) => n.id === 'yemen' && n.relation !== 'CONQUERED'),
    card: {
      id: 'red_sea_coalition_window',
      titleHe: 'קואליציית חופש השיט בים סוף',
      summaryHe: 'השיבושים מתימן מניעים יוזמה רב־לאומית לאבטחת מצרי באב אל־מנדב ומסדרונות הסחר.',
      options: [
        {
          id: 'join_naval_taskforce',
          labelHe: 'מימון כוח משימה ימי משותף',
          descriptionHe: 'השקעה צנועה להחזרת זרימת הסחר ושיפור המעמד המדיני (-14 מיל׳ ₪, +7% לגיטימציה, +12 מו״פ).',
          effects: {
            treasuryDelta: -14,
            legitimacyDelta: 7,
            researchPointsDelta: 12,
            grantTags: ['red_sea_coalition'],
          },
        },
        {
          id: 'independent_deterrence',
          labelHe: 'מדיניות תגובה עצמאית',
          descriptionHe: 'שמירת חופש פעולה מלא ותגבור חימוש (+3 מלאי חימוש, -2% לגיטימציה).',
          effects: { munitionsStockDelta: 3, legitimacyDelta: -2 },
        },
      ],
    },
  },
  {
    id: 'diplomatic_legitimacy_summit',
    priority: 85,
    cooldownTurns: 5,
    maxTriggers: 3,
    precondition: (ctx) => ctx.israel.legitimacy < 48,
    card: {
      id: 'diplomatic_legitimacy_summit',
      titleHe: 'לחץ מדיני בינלאומי ופסגת חירום אזורית',
      summaryHe: 'ירידת הלגיטימציה הבינלאומית מקשה על מדינות מתונות לשמר מסדרונות סחר ושיתוף פעולה.',
      options: [
        {
          id: 'humanitarian_corridor_initiative',
          labelHe: 'יוזמה מדינית והומניטרית מתואמת',
          descriptionHe: 'בלימת השחיקה המדינית (+14% לגיטימציה, -18 מיל׳ ₪, -6 מתיחות אזורית).',
          effects: { treasuryDelta: -18, legitimacyDelta: 14, regionalThreatDelta: -6 },
        },
        {
          id: 'defiant_sovereignty_stance',
          labelHe: 'עמידה תקיפה על חופש הפעולה',
          descriptionHe: 'חיזוק העורף והצבא (+5% חוסן, +2 חימוש, -5% לגיטימציה).',
          effects: { resilienceDelta: 5, munitionsStockDelta: 2, legitimacyDelta: -5 },
        },
      ],
    },
  },
];

export function pickStoryletOrCrisis(ctx: StoryletContext): CrisisCard | null {
  const { turnNumber, israel, storyletState } = ctx;

  // Evaluate condition-gated storylets first
  const eligibleStorylets = STORYLET_LIBRARY.filter((def) => {
    const cooldownUntil = storyletState.cooldowns[def.id] ?? 0;
    const count = storyletState.triggerCounts[def.id] ?? 0;
    if (turnNumber < cooldownUntil) return false;
    if (count >= def.maxTriggers) return false;
    return def.precondition(ctx);
  }).sort((a, b) => b.priority - a.priority);

  if (eligibleStorylets.length > 0 && (turnNumber >= 3 && (turnNumber % 3 === 0 || eligibleStorylets[0].priority >= 88))) {
    return eligibleStorylets[0].card;
  }

  // Fallback every 3 turns to classic crisis deck
  if (turnNumber < 3 || turnNumber % 3 !== 0) return null;
  const recentIds = israel.recentCrisisIds || [];
  const eligible = CRISIS_CARDS.filter((c) => !recentIds.slice(-2).includes(c.id));
  const pool = eligible.length > 0 ? eligible : CRISIS_CARDS;
  return pool[turnNumber % pool.length];
}

export function recordTriggeredStorylet(
  prev: StoryletState,
  cardId: string,
  turnNumber: number
): StoryletState {
  const def = STORYLET_LIBRARY.find((s) => s.id === cardId);
  if (!def) return prev;
  return {
    ...prev,
    cooldowns: {
      ...prev.cooldowns,
      [cardId]: turnNumber + def.cooldownTurns,
    },
    triggerCounts: {
      ...prev.triggerCounts,
      [cardId]: (prev.triggerCounts[cardId] ?? 0) + 1,
    },
  };
}

export function generateMonthlyCabinetRecommendations(
  israel: IsraelState,
  nations: Nation[],
  turnNumber: number
): AdvisorRecommendation[] {
  const activeHostiles = nations.filter(
    (n) => n.id !== 'israel' && (n.relation === 'WAR' || n.relation === 'HOSTILE')
  );
  const underGarrisoned = nations.filter(
    (n) =>
      n.relation === 'CONQUERED' &&
      (n.assignedGarrisonUnits ?? 0) < (n.requiredGarrisonUnits ?? 2)
  );
  const lowestClarityTarget = activeHostiles
    .slice()
    .sort((a, b) => (a.intelClarityPct ?? 45) - (b.intelClarityPct ?? 45))[0];
  const moderateNeighbor = nations.find(
    (n) =>
      (n.id === 'saudi' || n.id === 'jordan' || n.id === 'egypt' || n.id === 'turkey') &&
      n.relation !== 'CONQUERED' &&
      n.relation !== 'ALLIED'
  );

  const idfRec: AdvisorRecommendation =
    underGarrisoned.length > 0
      ? {
          advisorId: 'IDF_CHIEF',
          advisorNameHe: 'הרמטכ״ל',
          roleHe: 'פיקוד צה״ל',
          titleHe: `תגבור אבטחה ב־${underGarrisoned[0].nameHe}`,
          detailHe: `נדרש חיזוק מערך האבטחה והייצוב בשטחים שבאחריותנו למניעת התנגדות.`,
          bonusSummaryHe: 'אימוץ הנחיה: +2 חימוש למאגרים (+4 אמון)',
          adopted: false,
        }
      : israel.munitionsStock < Math.ceil(israel.munitionsMaxCapacity * 0.45)
        ? {
            advisorId: 'IDF_CHIEF',
            advisorNameHe: 'הרמטכ״ל',
            roleHe: 'פיקוד צה״ל',
            titleHe: 'רענון מאגרי חימוש והכנת סד״כ',
            detailHe: `מלאי החימוש נמוך — מומלץ למקד החודש הכנות והתאוששות לוגיסטית.`,
            bonusSummaryHe: 'אימוץ הנחיה: +3 חימוש מיידי (+4 אמון)',
            adopted: false,
          }
        : {
            advisorId: 'IDF_CHIEF',
            advisorNameHe: 'הרמטכ״ל',
            roleHe: 'פיקוד צה״ל',
            titleHe: 'דריכות רב־זירתית ושילוב זרועות',
            detailHe: `שילוב ל״א + תקיפה אווירית או סייבר + טילים חוסך אבדות ומגדיל הכרעה בחזית ${activeHostiles[0]?.nameHe || 'הצפון'}.`,
            bonusSummaryHe: 'אימוץ הנחיה: +2 חימוש, +1% חוסן (+4 אמון)',
            adopted: false,
          };

  const mossadRec: AdvisorRecommendation = lowestClarityTarget
    ? {
        advisorId: 'MOSSAD_HEAD',
        advisorNameHe: 'ראש המוסד',
        roleHe: 'קהילת המודיעין',
        titleHe: `חשיפת מודיעין ב${lowestClarityTarget.nameHe}`,
        detailHe: `בהירות המודיעין ב${lowestClarityTarget.nameHe} היא ${lowestClarityTarget.intelClarityPct ?? 40}% בלבד — הפעלת סייבר/ריגול תחשוף כוונות יריב.`,
        bonusSummaryHe: `אימוץ הנחיה: +15% בהירות ב${lowestClarityTarget.nameHe} ו-+8 מחקר (+4 אמון)`,
        adopted: false,
      }
    : {
        advisorId: 'MOSSAD_HEAD',
        advisorNameHe: 'ראש המוסד',
        roleHe: 'קהילת המודיעין',
        titleHe: 'הקשחת רשתות וסיכול ממוקד',
        detailHe: `המשך איסוף רציף מונע הפתעות אסטרטגיות ומחזק הגנת סייבר.`,
        bonusSummaryHe: 'אימוץ הנחיה: +10 נק׳ מחקר (+4 אמון)',
        adopted: false,
      };

  const financeRec: AdvisorRecommendation =
    israel.treasury < 30
      ? {
          advisorId: 'FINANCE_MINISTER',
          advisorNameHe: 'שר האוצר',
          roleHe: 'משרד האוצר והמשק',
          titleHe: 'הזרמת נזילות ובקרת גירעון',
          detailHe: `היתרה בקופה נמוכה (${israel.treasury} מיל׳ ₪) — עדיפות להגדלת תזרים הימנעות מחריגות חימוש.`,
          bonusSummaryHe: 'אימוץ הנחיה: +12 מיל׳ ₪ לקופה (+4 אמון)',
          adopted: false,
        }
      : {
          advisorId: 'FINANCE_MINISTER',
          advisorNameHe: 'שר האוצר',
          roleHe: 'משרד האוצר והמשק',
          titleHe: `הרחבת תקרת התוצר (חודש ${turnNumber})`,
          detailHe: `השקעה בתשתיות משק ומסחר מגדילה את תקרת ה-S-Curve החודשית ללא שחיקת עורף.`,
          bonusSummaryHe: 'אימוץ הנחיה: +10 מיל׳ ₪ ותמריץ מו״פ (+4 אמון)',
          adopted: false,
        };

  const foreignRec: AdvisorRecommendation =
    israel.legitimacy < 55
      ? {
          advisorId: 'FOREIGN_MINISTER',
          advisorNameHe: 'שר החוץ',
          roleHe: 'מדיניות חוץ והסברה',
          titleHe: 'בלימת שחיקת הלגיטימציה האזורית',
          detailHe: `מדד הלגיטימציה (${israel.legitimacy}%) מתקרב לסף הצינון — קידום יוזמה מדינית ימנע התרחקות שכנות.`,
          bonusSummaryHe: 'אימוץ הנחיה: +6% לגיטימציה, -3 מתיחות (+4 אמון)',
          adopted: false,
        }
      : {
          advisorId: 'FOREIGN_MINISTER',
          advisorNameHe: 'שר החוץ',
          roleHe: 'מדיניות חוץ והסברה',
          titleHe: moderateNeighbor
            ? `העמקת קשרים מול ${moderateNeighbor.nameHe}`
            : 'שימור קואליציית ההגנה האזורית',
          detailHe: moderateNeighbor
            ? `קידום נורמליזציה או מסדרון סחר מול ${moderateNeighbor.nameHe} יוסיף הגנה קדמית ותזרים קבוע.`
            : `שיתופי פעולה אזוריים מייצרים הכנסת סחר בטוחה והגנה אווירית משותפת.`,
          bonusSummaryHe: 'אימוץ הנחיה: +4% לגיטימציה, -2 מתיחות (+4 אמון)',
          adopted: false,
        };

  return [idfRec, mossadRec, financeRec, foreignRec];
}

export function getAdvisorLabelHe(id: AdvisorId): string {
  switch (id) {
    case 'IDF_CHIEF':
      return 'הרמטכ״ל';
    case 'MOSSAD_HEAD':
      return 'ראש המוסד';
    case 'FINANCE_MINISTER':
      return 'שר האוצר';
    case 'FOREIGN_MINISTER':
      return 'שר החוץ';
  }
}
