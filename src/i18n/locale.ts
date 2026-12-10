import {
  AdvisorId,
  AiIntentType,
  DiplomaticRelation,
  EconomicPolicy,
  TechNode,
} from '../types/game';

export type AppLanguage = 'he' | 'en';

export const LANGUAGE_STORAGE_KEY = 'israel_me_lang';

export function loadSavedLanguage(): AppLanguage {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const saved = window.localStorage.getItem(LANGUAGE_STORAGE_KEY);
      if (saved === 'en' || saved === 'he') return saved;
    }
  } catch {
    // Ignore storage read errors
  }
  return 'he';
}

export function saveLanguage(lang: AppLanguage): void {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(LANGUAGE_STORAGE_KEY, lang);
    }
  } catch {
    // Ignore storage write errors
  }
}

export const APP_PAGE_TITLE: Record<AppLanguage, string> = {
  he: 'מבצע מזרח התיכון — משחק ניהול מדינה ואסטרטגיה | ישראל',
  en: 'Operation Middle East — Israel Strategic Leadership Simulation',
};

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

const ENGLISH_MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

export function formatTurnDate(turn: number, lang: AppLanguage): string {
  const startYear = 2026;
  const zeroBased = Math.max(0, turn - 1);
  const year = startYear + Math.floor(zeroBased / 12);
  const monthName =
    lang === 'en' ? ENGLISH_MONTHS[zeroBased % 12] : HEBREW_MONTHS[zeroBased % 12];
  return `${monthName} ${year}`;
}

export const NATION_EN: Record<
  string,
  { name: string; capital: string; desc: string }
> = {
  israel: {
    name: 'State of Israel',
    capital: 'Jerusalem',
    desc: 'Sovereign State of Israel — spanning Jerusalem, the Galilee and Golan Heights, central hubs, Judea & Samaria, and the Negev to Eilat.',
  },
  gaza: {
    name: 'Gaza',
    capital: 'Gaza City',
    desc: 'Southwestern security front featuring tunnel networks and short-range missile threats.',
  },
  lebanon: {
    name: 'Lebanon',
    capital: 'Beirut',
    desc: 'Northern front with entrenched underground networks and ongoing rocket pressure on northern communities.',
  },
  syria: {
    name: 'Syria',
    capital: 'Damascus',
    desc: 'Strategic northeastern corridor connecting air-defense systems and regional supply lines.',
  },
  jordan: {
    name: 'Jordan',
    capital: 'Amman',
    desc: 'Eastern neighboring kingdom with an established peace treaty and shared security interests.',
  },
  egypt: {
    name: 'Egypt',
    capital: 'Cairo',
    desc: 'Major southwestern regional power overseeing the Suez Canal corridor and the Sinai Peninsula.',
  },
  iraq: {
    name: 'Iraq',
    capital: 'Baghdad',
    desc: 'Resource-rich state situated along the eastern corridor between Iran and the Levant.',
  },
  saudi: {
    name: 'Saudi Arabia',
    capital: 'Riyadh',
    desc: 'Gulf economic and energy powerhouse offering opportunities for regional diplomacy or strategic friction.',
  },
  uae: {
    name: 'The Gulf (UAE)',
    capital: 'Abu Dhabi',
    desc: 'Abraham Accords strategic partner sharing technology trade, capital, and air-defense coordination.',
  },
  turkey: {
    name: 'Turkey',
    capital: 'Ankara',
    desc: 'Northern power with a developed defense industry, large air fleet, and broad regional influence.',
  },
  iran: {
    name: 'Iran',
    capital: 'Tehran',
    desc: 'Primary eastern strategic rival driving ballistic, UAV, cyber, and regional proxy programs.',
  },
  yemen: {
    name: 'Yemen',
    capital: 'Sanaa',
    desc: 'Southern maritime front threatening Red Sea shipping corridors toward Eilat and Suez.',
  },
};

export function getNationName(nationId: string, fallbackHe: string, lang: AppLanguage): string {
  if (lang === 'he') return fallbackHe;
  return NATION_EN[nationId]?.name ?? fallbackHe;
}

export function getNationCapital(nationId: string, fallbackHe: string, lang: AppLanguage): string {
  if (lang === 'he') return fallbackHe;
  return NATION_EN[nationId]?.capital ?? fallbackHe;
}

export const SETTLEMENT_EN: Record<string, { name: string; region: string }> = {
  katzrin: { name: 'Katzrin (Golan)', region: 'Golan Heights' },
  tzfat: { name: 'Safed & Kiryat Shmona', region: 'Upper Galilee' },
  haifa: { name: 'Haifa & Krayot', region: 'Northern Coast' },
  'beit-shean': { name: 'Jordan Valley', region: 'Jordan Valley' },
  ariel: { name: 'Ariel', region: 'Samaria' },
  tapuach: { name: 'Kfar Tapuach', region: 'Samaria' },
  'tel-aviv': { name: 'Tel Aviv — Gush Dan', region: 'Central District' },
  'beit-el': { name: 'Beit El & Ofra', region: 'Binyamin' },
  jerusalem: { name: 'Jerusalem & Ma’ale Adumim', region: 'Jerusalem' },
  'gush-etzion': { name: 'Gush Etzion', region: 'Judea' },
  hebron: { name: 'Hebron & Kiryat Arba', region: 'Judea' },
  sderot: { name: 'Ashdod & Sderot', region: 'Southern Coast' },
  'beer-sheva': { name: 'Be’er Sheva', region: 'The Negev' },
  eilat: { name: 'Eilat', region: 'Arava & Red Sea' },
};

export const SEA_LABEL_EN: Record<string, string> = {
  mediterranean: 'Mediterranean Sea',
  'red-sea': 'Red Sea',
  'persian-gulf': 'Persian Gulf',
  'arabian-sea': 'Arabian Sea',
  'black-sea': 'Black Sea',
  'caspian-sea': 'Caspian Sea',
};

export const RELATION_LABELS: Record<AppLanguage, Record<DiplomaticRelation, string>> = {
  he: {
    SOVEREIGN: 'ריבונות ישראלית מלאה',
    CONQUERED: 'שליטה ישראלית',
    ALLIED: 'ברית אסטרטגית',
    PEACE: 'הסכם שלום',
    NEUTRAL: 'ניטרלי',
    HOSTILE: 'עוינות פעילה',
    WAR: 'מצב מלחמה',
  },
  en: {
    SOVEREIGN: 'Full Israeli Sovereignty',
    CONQUERED: 'Israeli Control',
    ALLIED: 'Strategic Alliance',
    PEACE: 'Peace Treaty',
    NEUTRAL: 'Neutral',
    HOSTILE: 'Active Hostility',
    WAR: 'State of War',
  },
};

export const TECH_EN: Record<string, { name: string; summary: string }> = {
  'tech-iron-laser': {
    name: 'Laser Air Defense (Iron Beam)',
    summary: '+25% missile & UAV interception efficiency and stronger home-front protection',
  },
  'tech-hightech-ai': {
    name: 'High-Tech, Chips & AI Economy',
    summary: '+6M monthly base income, +30% tax & export bonus, +8 RP/month',
  },
  'tech-cyber-quantum': {
    name: 'Quantum Cyber Capabilities',
    summary: 'Upgrades cyber operations, +20% intelligence success, +14 RP/month',
  },
  'tech-electronic-warfare': {
    name: 'Electronic Warfare & Spectrum Jamming (EW)',
    summary: 'Upgrades EW & EMP missions and adds +14% air strike strength',
  },
  'tech-stealth-air': {
    name: 'Stealth Air Superiority (Advanced F-35I)',
    summary: '+30% power for air operations and deep-strike missions',
  },
  'tech-autonomous-uav': {
    name: 'Autonomous UAV & Recon Swarms',
    summary: 'Reduces ground casualty rates by 30% and adds +15% offense power',
  },
  'tech-merkava-5': {
    name: 'Next-Gen Armor (Merkava V & Trophy)',
    summary: '+35% ground maneuver strength for territorial operations',
  },
  'tech-energy-desal': {
    name: 'Clean Energy & National Desalination',
    summary: '+8M monthly income, +20% revenue bonus, -20% military upkeep',
  },
  'tech-sat-intel': {
    name: 'Satellite Network & Strategic Intel',
    summary: '+18% overall attack, defense & intel bonus + 12 RP/month',
  },
  'tech-mossad-ai': {
    name: 'Predictive Intelligence & National Supercomputing',
    summary: '+10M monthly income, +35% cyber/intel bonus, +16 RP, +15% revenue',
  },
};

export function getTechBranchLabel(branch: TechNode['branch'], lang: AppLanguage): string {
  if (lang === 'he') {
    return branch === 'MILITARY'
      ? 'ענף צבאי'
      : branch === 'DEFENSE'
        ? 'ענף הגנה'
        : branch === 'ECONOMY'
          ? 'ענף כלכלה'
          : 'ענף סייבר ומודיעין';
  }
  return branch === 'MILITARY'
    ? 'Military Branch'
    : branch === 'DEFENSE'
      ? 'Defense Branch'
      : branch === 'ECONOMY'
        ? 'Economy Branch'
        : 'Cyber & Intel Branch';
}

export const ECON_PROJECT_EN: Record<
  string,
  { name: string; region: string; desc: string }
> = {
  'eco-silicon-wadi': {
    name: 'High-Tech & Innovation Parks (Tel Aviv, Haifa & Be’er Sheva)',
    region: 'Center, North & South',
    desc: 'Expands software, semiconductor, and R&D hubs generating sustained taxes and research.',
  },
  'eco-yosh-settlements': {
    name: 'Industrial & Community Infrastructure (Judea, Samaria & Golan)',
    region: 'Ariel · Tapuach · Hebron · Golan',
    desc: 'Strengthens communities and industrial zones in Judea, Samaria, and the Golan for income and perimeter resilience.',
  },
  'eco-med-gas': {
    name: 'Mediterranean Natural Gas & Energy Exports',
    region: 'Offshore Gas Fields',
    desc: 'Increases steady monthly energy revenues and regional export flows.',
  },
  'eco-ports-trade': {
    name: 'Maritime Ports & Global Trade Expansion (Haifa & Ashdod)',
    region: 'Maritime Trade Gateways',
    desc: 'Streamlines raw material imports and industrial exports for stable national cashflow.',
  },
  'eco-defense-industry': {
    name: 'Defense Industries & Defensive Systems Exports',
    region: 'Nationwide Network',
    desc: 'Generates defense export revenues and expands domestic munitions capacity and production.',
  },
  'eco-rail-corridor': {
    name: 'High-Speed Rail & Land Trade Corridor',
    region: 'Eilat · Center · Haifa · Eastern Borders',
    desc: 'Connects Mediterranean ports to Eilat and Jordan, boosting trade revenue and economic score.',
  },
};

export const POLICY_EN: Record<EconomicPolicy, { label: string; desc: string }> = {
  GROWTH: {
    label: 'High-Tech Growth Economy',
    desc: '+18% monthly income, +3M base GDP growth/month, +5 research, but +10% military upkeep.',
  },
  BALANCED: {
    label: 'Balanced National Budget',
    desc: 'Steady monthly base growth (+2M/month) balancing civic development, R&D, and security upkeep.',
  },
  WAR_ECONOMY: {
    label: 'Emergency Readiness Economy',
    desc: 'Reduces military upkeep by 25% and grants +1M base growth, at -10% civilian revenue and -1% resilience.',
  },
};

export const ADVISOR_EN: Record<AdvisorId, { name: string; role: string }> = {
  IDF_CHIEF: { name: 'IDF Chief of Staff', role: 'IDF High Command' },
  MOSSAD_HEAD: { name: 'Mossad Director', role: 'Intelligence Community' },
  FINANCE_MINISTER: { name: 'Finance Minister', role: 'Ministry of Finance' },
  FOREIGN_MINISTER: { name: 'Foreign Minister', role: 'Foreign Affairs' },
};

export const RANK_TITLE_EN: Record<string, string> = {
  'מדינה אזורית': 'Regional State',
  'כוח אזורי מוביל': 'Leading Regional Power',
  'מעצמה אזורית': 'Regional Power',
  'מעצמת-על מזרח תיכונית': 'Middle East Superpower',
  'מעצמה עולמית בהתהוות': 'Emerging Global Power',
};

export function getRankTitle(titleHe: string, lang: AppLanguage): string {
  if (lang === 'he') return titleHe;
  return RANK_TITLE_EN[titleHe] ?? 'Regional Power';
}

export const CREDIT_OUTLOOK_EN: Record<string, string> = {
  'AA+': 'Stable outlook · Prime sovereign credit',
  AA: 'Stable outlook · High market confidence',
  'A+': 'Solid · Favorable credit access',
  A: 'Moderate · Balanced fiscal monitoring',
  BBB: 'Mild caution · Narrow deficit recommended',
  BB: 'Fiscal pressure · Sustained negative cashflow',
  'B-': 'Severe market warning · Insolvency risk',
};

export const INTENT_LABEL_EN: Record<AiIntentType, string> = {
  STRIKE_ISRAEL: 'Preparing direct strike / launch',
  FUND_PROXIES: 'Channeling funding & arms to proxies',
  DISRUPT_TRADE: 'Disrupting Red Sea shipping corridors',
  BUILD_UP: 'Military buildup & rearmament',
  CYBER_OP: 'Infrastructure cyber operation',
  DIPLOMATIC_COOLING: 'Diplomatic cooling & distancing',
  SEEK_TRUCE: 'Signaling truce / de-escalation',
};

export const CRISIS_AND_STORYLET_EN: Record<
  string,
  {
    title: string;
    summary: string;
    options: Record<string, { label: string; desc: string }>;
  }
> = {
  arms_parts_embargo: {
    title: 'Partial Western Embargo on Defense Components',
    summary:
      'Delays in precision munitions and component deliveries place domestic readiness and diplomacy at a crossroads.',
    options: {
      domestic_line: {
        label: 'Launch Accelerated Domestic Production Line',
        desc: 'Major industrial investment permanently expanding monthly munitions capacity and output.',
      },
      diplomatic_lobbying: {
        label: 'Diplomatic Outreach & Quiet Advocacy',
        desc: 'Allocate diplomatic budget to ease restrictions, boost international legitimacy, and lower tension.',
      },
      absorb_delay: {
        label: 'Absorb Delay & Preserve Treasury',
        desc: 'Immediate budget savings at the cost of a temporary dip in munitions stock.',
      },
    },
  },
  north_cyber_water_attack: {
    title: 'Cyber Intrusion Targeting Northern Water & Power Grids',
    summary:
      'Hostile cyber activity detected targeting civilian water and power control systems in the Galilee and Golan.',
    options: {
      emergency_cyber_patch: {
        label: 'Emergency Cyber Mobilization & Grid Hardening',
        desc: 'Immediate threat containment, +12 R&D points, and strengthened resilience.',
      },
      absorb_disruption: {
        label: 'Local Mitigation Without Emergency Spending',
        desc: 'Preserves treasury reserves at the expense of a temporary drop in public resilience.',
      },
    },
  },
  med_gas_discovery: {
    title: 'Major Eastern Mediterranean Energy Discovery',
    summary:
      'Geological surveys confirm a significant offshore gas reserve within Israel’s exclusive economic zone.',
    options: {
      fast_extraction: {
        label: 'Fast-Track National Reservoir Development',
        desc: 'Initial capital outlay delivering +15 R&D progress and +3% domestic resilience.',
      },
      export_deal: {
        label: 'Immediate Regional Export Agreement',
        desc: 'Rapid +45M treasury inflow, +6% international legitimacy, and unlocks future gas dividends.',
      },
    },
  },
  iran_enrichment_spike: {
    title: 'Intelligence Alert: Accelerated Iranian Threshold Program',
    summary:
      'Intelligence agencies warn of an accelerated leap in strategic weapons development unless countered promptly.',
    options: {
      covert_sabotage_funding: {
        label: 'Fund Covert Disruption & Cyber Penetration',
        desc: 'Significantly sets back the strategic threat clock (-18%) through direct operational funding.',
      },
      international_sanctions_push: {
        label: 'Coordinate International Sanctions Coalition',
        desc: 'Moderately slows the threat clock (-8%) while reinforcing global legitimacy and lowering tension.',
      },
    },
  },
  gas_export_dividend: {
    title: 'Mediterranean Energy Export Dividend',
    summary:
      'Offshore gas exports are generating surplus revenues and opportunities to expand regional energy cooperation.',
    options: {
      reinvest_energy_grid: {
        label: 'Reinvest in Energy Grid & Diplomatic Credibility',
        desc: 'Preserve surplus to reduce tension and strengthen global standing (+30M, +6% legitimacy).',
      },
      cash_dividend_sovereign: {
        label: 'Direct Treasury Surplus Transfer',
        desc: 'Immediate liquidity boost for the national budget (+52M).',
      },
    },
  },
  sovereign_credit_squeeze: {
    title: 'Financial Market Pressure From Prolonged Deficit',
    summary:
      'Sustained sovereign treasury deficit calls for a fiscal stabilization plan or temporary procurement restraint.',
    options: {
      bond_issuance_stability: {
        label: 'Issue Special Sovereign Stabilization Bonds',
        desc: 'Immediate capital injection (+65M) with mild friction on resilience and credibility (-4% resilience, -3% legitimacy).',
      },
      fiscal_restraint: {
        label: 'Targeted Budget Discipline & Prioritization',
        desc: 'Moderate stabilization reassuring markets and cabinet trust (+28M, +4% legitimacy, +3 cabinet trust).',
      },
    },
  },
  red_sea_coalition_window: {
    title: 'Red Sea Freedom of Navigation Coalition',
    summary:
      'Maritime disruptions from Yemen prompt a multinational initiative to secure the Bab el-Mandeb corridor.',
    options: {
      join_naval_taskforce: {
        label: 'Co-Fund Multinational Maritime Taskforce',
        desc: 'Modest contribution restoring trade flow and strengthening alliances (-14M, +7% legitimacy, +12 RP).',
      },
      independent_deterrence: {
        label: 'Maintain Independent Deterrence Posture',
        desc: 'Retain full operational autonomy and reinforce munitions stock (+3 munitions, -2% legitimacy).',
      },
    },
  },
  diplomatic_legitimacy_summit: {
    title: 'International Diplomatic Pressure & Regional Summit',
    summary:
      'Declining international legitimacy makes it harder for moderate neighbors to sustain trade and security ties.',
    options: {
      humanitarian_corridor_initiative: {
        label: 'Coordinated Humanitarian & Diplomatic Initiative',
        desc: 'Arrests diplomatic erosion (+14% legitimacy, -18M treasury, -6 regional tension).',
      },
      defiant_sovereignty_stance: {
        label: 'Firm Sovereignty & Readiness Stance',
        desc: 'Bolsters domestic cohesion and readiness (+5% resilience, +2 munitions, -5% legitimacy).',
      },
    },
  },
};

const HE_NATION_TO_EN: [string, string][] = [
  ['מדינת ישראל', 'State of Israel'],
  ['ישראל', 'Israel'],
  ['ערב הסעודית', 'Saudi Arabia'],
  ['המפרץ', 'UAE'],
  ['עזה', 'Gaza'],
  ['לבנון', 'Lebanon'],
  ['סוריה', 'Syria'],
  ['ירדן', 'Jordan'],
  ['מצרים', 'Egypt'],
  ['עיראק', 'Iraq'],
  ['טורקיה', 'Turkey'],
  ['איראן', 'Iran'],
  ['תימן', 'Yemen'],
];

function translateNationList(heList: string): string {
  return heList
    .split(',')
    .map((part) => {
      const trimmed = part.trim();
      for (const [he, en] of HE_NATION_TO_EN) {
        if (trimmed === he || trimmed.includes(he)) return en;
      }
      return trimmed;
    })
    .join(', ');
}

function translateSingleNation(heName: string): string {
  const cleaned = heName.trim();
  for (const [he, en] of HE_NATION_TO_EN) {
    if (cleaned === he) return en;
  }
  return cleaned;
}

function translateSynergyText(heText: string): string {
  return heText
    .replace('ל״א + תקיפה אווירית (-65% אבדות, +35% נזק)', 'EW + Air Strike (-65% losses, +35% damage)')
    .replace('סייבר + טילים (עקיפת 50% ביצורים)', 'Cyber + Missiles (50% fort bypass)')
    .replace('קומנדו + אוויר (x1.5 שלל מחקר וכסף)', 'Commando + Air (1.5x RP & loot)')
    .replace('סגר + תודעה (-25% התנגדות לכיבוש)', 'Blockade + Info Op (-25% resistance)');
}

/**
 * Translates dynamic Hebrew engine strings (balance notices, AMAN advisories,
 * turn history events, AI telegraphing, War Cabinet recommendations, and action toasts)
 * into clean English when `lang === 'en'`.
 */
export function localizeEngineText(heText: string, lang: AppLanguage): string {
  if (lang === 'he' || !heText) return heText;

  // Quick exact dictionary hits (Synergies, AMAN static lines, Rank titles, Policies)
  if (heText.includes(' · ') && heText.includes('אבדות')) {
    return heText.split(' · ').map((s) => translateSynergyText(s)).join(' · ');
  }
  if (
    heText === 'ל״א + תקיפה אווירית (-65% אבדות, +35% נזק)' ||
    heText === 'סייבר + טילים (עקיפת 50% ביצורים)' ||
    heText === 'קומנדו + אוויר (x1.5 שלל מחקר וכסף)' ||
    heText === 'סגר + תודעה (-25% התנגדות לכיבוש)'
  ) {
    return translateSynergyText(heText);
  }

  // Exact static notices & AMAN lines
  const exactMap: Record<string, string> = {
    'הסתגלות משקית: יתרונות המדיניות החדשה פועלים החודש ב־50% ויבשילו ל־100% בחודש הבא.':
      'Policy transition: positive benefits operate at 50% this month and mature to 100% next month.',
    'חריגה ממלאי החימוש החודשי: פתיחת מאגרי חירום גררה היטל עלות מבצעית.':
      'Monthly munitions capacity exceeded: opening emergency reserves incurred an operational surcharge.',
    'שחיקת צו 8 ממושך: שחרור חלקי של המילואים ישיב תפוקה אזרחית וחוסן עורף.':
      'Prolonged reserve mobilization strain: standing down reserves will restore civilian output and resilience.',
    'חוסן עורף נמוך פוגע בתפוקת המשק — חזק הגנה אווירית וביצור יישובים.':
      'Low home-front resilience is weighing on GDP output — reinforce air defense and border fortifications.',
    'היעדר ביון ודיפלומטיה מגביר מתיחות אזורית ומשאיר את ערפל המודיעין גבוה.':
      'Neglecting diplomacy and intelligence raises regional tension and keeps fog of war high.',
    'סינרגיה מבצעית: שיבוש מכ״מים במקביל לגיחות הפחית דרמטית את סיכוני הטייסות.':
      'Combined Arms Synergy: radar jamming paired with air sorties sharply cut squadron losses.',
    'סינרגיה מבצעית: חדירת הסייבר חשפה מטרות איכות למטח הטילים המדויקים.':
      'Combined Arms Synergy: cyber penetration exposed high-value targets for precision missiles.',
    'מוקד מודיעיני: רמת המתיחות האזורית בשליטה; הזדמנות לשדרוג תשתיות ואיסוף לווייני.':
      'Intel Brief: Regional tension is manageable; good window to upgrade infrastructure and satellite intel.',
    'עדיפות לעורף: חוסן האוכלוסייה נמוך — חזק את מערכי כיפת ברזל, חץ 3 ומגן אור.':
      'Home Front Priority: Population resilience is low — reinforce Iron Dome, Arrow 3, and Iron Beam.',
    'יציבות פנים: מערך העורף והאבטחה האזורית מאפשרים גמישות מבצעית.':
      'Domestic Stability: Home-front readiness and border security allow strategic flexibility.',
    'מצב חימוש: מלאי החימוש נמוך — שקול חודש התאוששות או הרחבת התעשיות הביטחוניות.':
      'Munitions Alert: Stockpile is low — consider a recovery month or expanding defense industries.',
    'טיפ טקטי: שילוב ל״א עם תקיפה אווירית או סייבר עם טילים מעניק מכפיל יעילות ללא קנס עלות.':
      'Tactical Tip: Pairing EW + Air Strike or Cyber + Missiles grants major synergy with zero surcharge.',
    'שיבוש סחר ים סוף': 'Red Sea trade disruption',
    'מדיניות כלכלית זו כבר פעילה.': 'This economic policy is already active.',
    'אין אירוע משבר פעיל.': 'No active crisis event.',
    'בחירה לא חוקית.': 'Invalid selection.',
    'חיל־מצב מוקצה רק לטריטוריות שנכבשו.': 'Garrisons can only be assigned to controlled territories.',
    'לא ניתן להקצות עוד חטיבות — יש לשמור לפחות חטיבה אחת בעתודה הניידת או לגייס כוחות.':
      'Cannot assign more brigades — keep at least 1 mobile reserve brigade or recruit more forces.',
    'אין כוחות מוצבים בטריטוריה זו.': 'No garrison units currently stationed in this territory.',
    'טריטוריה אינה כבושה.': 'Territory is not under Israeli control.',
    'פרויקט לא נמצא.': 'Project not found.',
    'פרויקט זה כבר ברמה המרבית.': 'This project is already at maximum level.',
    'טכנולוגיה לא נמצאה.': 'Technology not found.',
    'טכנולוגיה זו כבר פותחה.': 'This technology is already researched.',
    'בחר טכנולוגיה פעילה להאצה.': 'Select an active technology to boost.',
    'לא נמצא מחקר פעיל.': 'No active research project found.',
    'נדרש 16 מיל׳ ₪ להאצת המחקר.': '16M ILS required to accelerate R&D.',
    'לא ניתן לתקוף יעד זה.': 'Cannot target this territory.',
    'לא ניתן לבצע פעולה דיפלומטית מול יעד זה.': 'Cannot perform diplomatic action with this target.',
    'לא ניתן לפתוח מסדרון מסחר מול מדינה במצב מלחמה.': 'Cannot open a trade corridor while at war.',
    'המערך ההגנה האווירית כבר ברמה המרבית (10/10).': 'Air defense is already at maximum level (10/10).',
    'מערך ההגנה האווירית כבר ברמה המרבית (10/10).': 'Air defense is already at maximum level (10/10).',
    'מערכת החץ ומגן האור פועלות במלואן.': 'Arrow & Laser defense systems are already fully deployed.',
    'ביצורי הגבול כבר ברמה המרבית (10/10).': 'Border fortifications are already at maximum level (10/10).',
    'הגנת הסייבר כבר ברמה המרבית (10/10).': 'Cyber defense is already at maximum level (10/10).',
    'צו 8 הופעל ל-2 חודשים (+25% תקיפה, +30% הגנה; המשכת צו 8 מעבר לחודשיים גוררת שחיקה משקית).':
      'Emergency reserves mobilized for 2 months (+25% offense, +30% defense; extending past 2 months strains GDP).',
    'גיוס מילואים וכוננות עליונה (צו 8)': 'Reserve Mobilization (2 Months)',
    'עיבוי כיפת ברזל וקלע דוד': 'Iron Dome & David’s Sling Expansion',
    'פריסת מערכות חץ ומגן אור': 'Arrow 3 & Laser Beam Deployment',
    'ביצור גבולות יהודה, שומרון, צפון ודרום': 'National Border Fortification',
    'שדרוג חומת הגנת סייבר לאומית': 'National Cyber Shield Upgrade',
    'סיכול ריגול והקשחת מערך הסייבר': 'Counter-Intelligence & Cyber Hardening',
    'מענק האצת מחקר ופיתוח': 'Emergency R&D Acceleration Grant',
    'גיוס 2 חטיבות שריון וחי״ר': 'Recruit 2 Armor & Infantry Brigades',
    'קליטת 2 טייסות קרב ומל״טים': 'Procure 2 Air & UAV Squadrons',
    'הצבת 2 סוללות טילים מדויקים': 'Deploy 2 Precision Missile Batteries',
    'תוכנית חוסן עורף וחיזוק יציבות': 'Home-Front Resilience Program',
    'הושגה שליטה אסטרטגית מלאה בזירת המזרח התיכון! השלב הגלובלי נפתח.':
      'Full strategic stability achieved across the Middle East theater! Phase 2 global campaign unlocked.',
    'חוסן העורף ירד מתחת ל־15% במשך חודשיים רצופים והמדינה איבדה יכולת תפקוד.':
      'Home-front resilience fell below 15% for two consecutive months.',
    'גירעון כבד מתחת ל־150- מיל׳ ₪ במשך 3 חודשים רצופים הוביל לחדלות פירעון.':
      'Severe treasury deficit below -150M ILS for three consecutive months led to insolvency.',
    'שעון האיום האסטרטגי האזורי הגיע ל־100% מבלי שסוכל בזמן.':
      'The regional strategic threat clock reached 100% before it could be contained.',
    'ניתן לאמץ עד 2 הנחיות קבינט מדי חודש.': 'You can adopt up to 2 Cabinet directives per month.',
    'המלצת יועץ לא נמצאה.': 'Advisor directive not found.',
    'בחר מדינת יעד זרה למבצע הביון והסייבר.': 'Select a foreign nation for intelligence & cyber operations.',
  };

  if (exactMap[heText]) return exactMap[heText];

  // Dynamic patterns (regex)
  let m: RegExpMatchArray | null;

  // 1. Telegraphed intent summary: "<nation>: <intentHe> (סבירות <score>%)"
  m = heText.match(/^(.+?):\s+(.+?)\s+\(סבירות\s+(\d+)%\)$/);
  if (m) {
    const nat = translateSingleNation(m[1]);
    const intentMap: Record<string, string> = {
      'היערכות לתקיפה ישירה / ירי': 'Preparing direct strike / launch',
      'הזרמת תקציב ואמל״ח לשלוחים': 'Funding & arming regional proxies',
      'שיבוש נתיבי סחר ושיט בים סוף': 'Disrupting Red Sea shipping',
      'התעצמות והצטיידות צבאית': 'Military buildup',
      'מתקפת סייבר על תשתיות': 'Cyber infrastructure op',
      'צינון יחסים והתרחקות מדינית': 'Diplomatic cooling',
      'איתות להפוגה / הפחתת מתיחות': 'Signaling truce',
    };
    return `${nat}: ${intentMap[m[2]] ?? m[2]} (${m[3]}% likelihood)`;
  }

  // 2. Balance notices
  m = heText.match(/^עומס שליטה והתרחבות \((\d+) טריטוריות בייצוב\)/);
  if (m) {
    return `Overextension load (${m[1]} territories stabilizing): military upkeep and regional tension increased.`;
  }
  m = heText.match(/^הסתגלות אויב מול (.+?) \(רצף (\d+)\): עלות השימוש בתור הבא עלתה ל־x([\d.]+)\.$/);
  if (m) {
    return `Adversary adaptation to ${m[1]} (streak ${m[2]}): next-turn cost rose to x${m[3]}.`;
  }
  m = heText.match(/^תשואה שולית פוחתת בענף (.+?): גיוון לענף מו״פ נוסף ישפר יעילות\.$/);
  if (m) {
    return `R&D diminishing returns in ${m[1]}: switching research branches will restore 100% efficiency.`;
  }
  m = heText.match(
    /^התנגדות מקומית עקב חוסר בחיל־מצב \((.+?)\): האינטגרציה נעצרה, מתיחות \+(\d+), חוסן -(\d+)%\.$/
  );
  if (m) {
    return `Under-garrisoned friction (${translateNationList(m[1])}): integration paused, tension +${m[2]}, resilience -${m[3]}%.`;
  }
  m = heText.match(/^שיבוש ספנות בים סוף מקצץ החודש (\d+)% מהכנסות הסחר הבינלאומי\.$/);
  if (m) {
    return `Red Sea maritime disruption cut international trade corridor income by ${m[1]}% this month.`;
  }

  // 3. AMAN advisories
  m = heText.match(/^התרעת אמ״ן דחופה: שעון האיום האסטרטגי עומד על (\d+)%/);
  if (m) {
    return `Urgent Intel Alert: Strategic threat clock at ${m[1]}% — prioritize cyber, commando, or deep-strike containment.`;
  }
  m = heText.match(/^שיבוש סחר ימי פעיל \(-(\d+)% הכנסות מסחר\)/);
  if (m) {
    return `Active Maritime Disruption (-${m[1]}% trade income): impose a blockade or cyber strike on Yemen to lift it.`;
  }
  m = heText.match(/^מתיחות אזורית גבוהה \((\d+)\/100\)/);
  if (m) {
    return `Elevated Regional Tension (${m[1]}/100): rival networks are coordinating reinforcements.`;
  }
  m = heText.match(/^אבטחת גבולות: נדרש תגבור חיל־מצב ב־(.+?) למניעת/);
  if (m) {
    return `Garrison Alert: assign brigades to ${translateNationList(m[1])} to stabilize integration.`;
  }
  m = heText.match(/^אזהרת לגיטימציה \((\d+)%\)/);
  if (m) {
    return `Legitimacy Warning (${m[1]}%): moderate neighbors may cool ties below 45% — pursue diplomacy.`;
  }

  // 4. Monthly Balance Economy tick
  m = heText.match(/^מאזן תקציב חודשי \((.+?)\)$/);
  if (m) {
    return `Monthly Fiscal Ledger`;
  }
  m = heText.match(
    /^הכנסה גולמית: \+(-?\d+) מיל׳ ₪ \(תקרת תוצר (\d+), בונוס \+(\d+)%\) · תחזוקה: -(\d+) מיל׳ ₪(.*) · נטו: ([+-]?\d+) מיל׳ ₪\.$/
  );
  if (m) {
    const overdraft = m[5].match(/(\d+)/);
    return `Gross Income: +${m[1]}M (GDP ceiling ${m[2]}, +${m[3]}% bonus) · Upkeep: -${m[4]}M${
      overdraft ? ` · Munitions Overdraft: -${overdraft[1]}M` : ''
    } · Net: ${m[6]}M ILS.`;
  }

  // 5. Generic entity & phrase replacement fallback for Turn Events, Toasts & AI Summaries
  let translated = heText;

  // Replace tech names, project names, policy names, and nation names before word-level tokens
  const extraEntities: [string, string][] = [
    ['הגנת לייזר (מגן אור)', TECH_EN['tech-iron-laser'].name],
    ['כלכלת הייטק, שבבים ו־AI', TECH_EN['tech-hightech-ai'].name],
    ['יכולות סייבר קוונטי', TECH_EN['tech-cyber-quantum'].name],
    ['לוחמה אלקטרונית ושיבוש תדרים (ל״א)', TECH_EN['tech-electronic-warfare'].name],
    ['עליונות אווירית חמקנית (F-35I מתקדם)', TECH_EN['tech-stealth-air'].name],
    ['כטב״מים אוטונומיים ומערכי סיור', TECH_EN['tech-autonomous-uav'].name],
    ['דור שריון מתקדם (מרכבה 5 ומעיל רוח)', TECH_EN['tech-merkava-5'].name],
    ['אנרגיה נקייה והתפלת מים לאומית', TECH_EN['tech-energy-desal'].name],
    ['רשת לוויינים ומודיעין אסטרטגי', TECH_EN['tech-sat-intel'].name],
    ['מודיעין חיזוי ומחשוב-על לאומי', TECH_EN['tech-mossad-ai'].name],
    ['קריית הייטק וחדשנות (תל־אביב, חיפה ובאר־שבע)', ECON_PROJECT_EN['eco-silicon-wadi'].name],
    ['תשתיות תעשייה והתיישבות ביו״ש והגולן', ECON_PROJECT_EN['eco-yosh-settlements'].name],
    ['מאגרי הגז הטבעי וייצוא אנרגיה בים התיכון', ECON_PROJECT_EN['eco-med-gas'].name],
    ['הרחבת נמלי הים וסחר עולמי (חיפה ואשדוד)', ECON_PROJECT_EN['eco-ports-trade'].name],
    ['תעשיות ביטחוניות וייצוא מערכות הגנה', ECON_PROJECT_EN['eco-defense-industry'].name],
    ['רכבת מהירה ומסדרון סחר יבשתי', ECON_PROJECT_EN['eco-rail-corridor'].name],
    ['כלכלת צמיחה והייטק', POLICY_EN.GROWTH.label],
    ['תקציב לאומי מאוזן', POLICY_EN.BALANCED.label],
    ['משק חירום וכוננות', POLICY_EN.WAR_ECONOMY.label],
    ['מעבר לכלכלת צמיחה והייטק', `Switched to ${POLICY_EN.GROWTH.label}`],
    ['מעבר לתקציב לאומי מאוזן', `Switched to ${POLICY_EN.BALANCED.label}`],
    ['מעבר למשק חירום וכוננות', `Switched to ${POLICY_EN.WAR_ECONOMY.label}`],
  ];
  for (const [he, en] of extraEntities) {
    translated = translated.split(he).join(en);
  }
  for (const [he, en] of HE_NATION_TO_EN) {
    translated = translated.split(he).join(en);
  }

  const phrasePairs: [string, string][] = [
    ['מיל׳ ₪', 'M ILS'],
    ['נק׳ מחקר', 'RP'],
    ['נק׳ מו״פ', 'RP'],
    ['חטיבות', 'brigades'],
    ['טייסות', 'squadrons'],
    ['יירוט מוצלח מול', 'Successful Interception vs.'],
    ['חדירת תקיפה מ', 'Incoming Strike Impact from '],
    ['ציר איראני: תגבור שלוחים באזור', 'Iranian Axis: Proxy Reinforcement'],
    ['איום על נתיבי השיט בים סוף', 'Red Sea Shipping Threat'],
    ['בלימת תקיפת סייבר מ', 'Cyber Intrusion Blocked from '],
    ['מתקפת סייבר מאזור', 'Cyber Attack from '],
    ['צינון מדיני מ', 'Diplomatic Cooling from '],
    ['איתותי הפוגה מ', 'Truce Signals from '],
    ['הכרעת משבר:', 'Crisis Decision:'],
    ['פריצת דרך טכנולוגית:', 'Technology Unlocked:'],
    ['תקיפה אווירית מדויקת —', 'Precision Air Strike —'],
    ['יירוט כבד בתקיפה אווירית —', 'Heavy AA Interception —'],
    ['לוחמה אלקטרונית —', 'Electronic Warfare —'],
    ['סגר ימי ואווירי —', 'Naval & Air Blockade —'],
    ['תקיפת EMP —', 'EMP Strike —'],
    ['חדירת סייבר קרבית —', 'Combat Cyber Strike —'],
    ['מתקפת סייבר חלקית —', 'Partial Cyber Strike —'],
    ['מטח טילים וארטילריה —', 'Precision Missile Barrage —'],
    ['פשיטת קומנדו תחת אש —', 'Contested Commando Raid —'],
    ['מבצע קומנדו וסיכול ממוקד —', 'Commando Raid —'],
    ['כיבוש מלא —', 'Territory Secured —'],
    ['קרב הבקעה ב', 'Breakthrough Battle in '],
    ['הפסקת אש ונורמליזציה ראשונית —', 'Ceasefire & Normalization —'],
    ['ברית אסטרטגית והגנה משותפת —', 'Strategic Defense Alliance —'],
    ['הסכם שלום וסחר —', 'Peace & Trade Agreement —'],
    ['הסכם אי-התקפה ל-4 חודשים —', '4-Month Non-Aggression Pact —'],
    ['הסכם מסחר ומסדרון כלכלי —', 'Trade Corridor Agreement —'],
    ['קואליציית אמברגו נשק וסנקציות —', 'Arms Embargo Coalition —'],
    ['שדלנות מדינית והשפעה כלכלית —', 'Diplomatic Outreach —'],
    ['שיתוף מודיעיני וטכנולוגי —', 'Intel & Tech Partnership —'],
    ['הכרזת מלחמה —', 'Formal War Declaration —'],
    ['פיתוח תשתית —', 'Infrastructure Upgrade —'],
    ['הנחיית קבינט', 'Cabinet Directive'],
    ['ייצוב אזרחי —', 'Civil Stabilization —'],
    ['הקמת רשת ריגול —', 'Spy Network Established —'],
    ['שיתוק תשתיות סייבר —', 'Infrastructure Cyber Hit —'],
    ['גניבת טכנולוגיות ומסמכים —', 'Tech Blueprints Acquired —'],
    ['חבלה חשאית במחסני נשק —', 'Covert Depot Sabotage —'],
    ['מבצע תודעה ופיצול פנימי —', 'Information & Stability Op —'],
    ['הצלחה חלקית', 'Partial success'],
    ['הצלחה מלאה', 'Full success'],
    ['תקיפה יורטה', 'Strike intercepted'],
    ['תקיפה שגרמה לנזק בעורף', 'Strike caused home-front damage'],
    ['מתקפת סייבר נבלמה', 'Cyber attack blocked'],
    ['גישוש להפוגה', 'Signaling truce'],
  ];

  for (const [he, en] of phrasePairs) {
    translated = translated.split(he).join(en);
  }

  return translated;
}
