import { LatLngPoint } from '../types/game';

export interface ContextLandmass {
  id: string;
  rings: LatLngPoint[][];
}

export interface SeaLabel {
  id: string;
  nameHe: string;
  lat: number;
  lng: number;
  minZoom?: number;
}

/**
 * שכבת רקע גיאוגרפית מובנית (ללא צורך ב-API או שרת אריחים חיצוני):
 * יבשות סמוכות, ים התיכון, ים סוף, המפרץ הפרסי, נהרות מרכזיים, הכנרת וים המלח.
 */
export const SURROUNDING_LANDMASSES: ContextLandmass[] = [
  // צפון אפריקה (לוב, תוניסיה, סודן, צ'אד, אריתריאה, אתיופיה, סומליה)
  {
    id: 'africa-context',
    rings: [
      [
        { lat: 37.3, lng: 8.5 },
        { lat: 37.1, lng: 11.1 },
        { lat: 35.6, lng: 11.1 },
        { lat: 33.8, lng: 10.9 },
        { lat: 32.9, lng: 12.1 },
        { lat: 32.8, lng: 13.4 },
        { lat: 32.1, lng: 15.2 },
        { lat: 31.1, lng: 16.6 },
        { lat: 30.3, lng: 19.3 },
        { lat: 31.5, lng: 20.1 },
        { lat: 32.6, lng: 20.9 },
        { lat: 32.9, lng: 22.1 },
        { lat: 32.0, lng: 24.0 },
        { lat: 31.65, lng: 25.15 },
        { lat: 21.95, lng: 25.0 },
        { lat: 21.95, lng: 36.9 },
        { lat: 20.8, lng: 37.2 },
        { lat: 18.8, lng: 37.5 },
        { lat: 15.6, lng: 39.4 },
        { lat: 13.8, lng: 42.1 },
        { lat: 12.5, lng: 43.3 },
        { lat: 11.6, lng: 43.1 },
        { lat: 10.4, lng: 45.0 },
        { lat: 11.3, lng: 49.0 },
        { lat: 11.9, lng: 51.3 },
        { lat: 6.0, lng: 49.0 },
        { lat: 6.0, lng: 8.5 },
      ],
    ],
  },
  // קפריסין
  {
    id: 'cyprus',
    rings: [
      [
        { lat: 35.15, lng: 32.28 },
        { lat: 35.18, lng: 32.92 },
        { lat: 35.42, lng: 33.72 },
        { lat: 35.7, lng: 34.58 },
        { lat: 35.55, lng: 34.35 },
        { lat: 35.22, lng: 33.92 },
        { lat: 34.98, lng: 34.08 },
        { lat: 34.92, lng: 33.65 },
        { lat: 34.68, lng: 33.04 },
        { lat: 34.74, lng: 32.42 },
      ],
    ],
  },
  // יוון, הבלקן ומזרח אירופה (מצפון לים התיכון ולים השחור)
  {
    id: 'balkans-europe',
    rings: [
      [
        { lat: 48.0, lng: 8.5 },
        { lat: 48.0, lng: 40.5 },
        { lat: 47.2, lng: 39.2 },
        { lat: 46.6, lng: 36.6 },
        { lat: 45.4, lng: 36.4 },
        { lat: 44.4, lng: 34.1 },
        { lat: 45.3, lng: 32.5 },
        { lat: 46.5, lng: 30.8 },
        { lat: 45.1, lng: 29.6 },
        { lat: 43.8, lng: 28.6 },
        { lat: 42.4, lng: 27.7 },
        { lat: 41.2, lng: 29.0 },
        { lat: 40.8, lng: 26.2 },
        { lat: 40.9, lng: 24.4 },
        { lat: 39.8, lng: 23.8 },
        { lat: 38.4, lng: 24.1 },
        { lat: 37.6, lng: 23.1 },
        { lat: 36.4, lng: 22.5 },
        { lat: 37.9, lng: 21.1 },
        { lat: 40.2, lng: 19.5 },
        { lat: 42.3, lng: 18.5 },
        { lat: 44.5, lng: 14.8 },
        { lat: 45.5, lng: 13.7 },
        { lat: 44.0, lng: 12.6 },
        { lat: 40.2, lng: 18.4 },
        { lat: 38.0, lng: 15.6 },
        { lat: 37.1, lng: 15.1 },
        { lat: 38.1, lng: 12.5 },
        { lat: 41.8, lng: 12.2 },
        { lat: 44.4, lng: 8.5 },
      ],
    ],
  },
  // כרתים
  {
    id: 'crete',
    rings: [
      [
        { lat: 35.56, lng: 23.62 },
        { lat: 35.42, lng: 25.14 },
        { lat: 35.24, lng: 26.28 },
        { lat: 35.02, lng: 25.75 },
        { lat: 34.96, lng: 24.72 },
        { lat: 35.22, lng: 23.58 },
      ],
    ],
  },
  // הקווקז ודרום רוסיה (בין הים השחור לים הכספי)
  {
    id: 'caucasus',
    rings: [
      [
        { lat: 48.0, lng: 40.2 },
        { lat: 48.0, lng: 52.0 },
        { lat: 46.2, lng: 48.9 },
        { lat: 44.5, lng: 47.2 },
        { lat: 42.9, lng: 47.6 },
        { lat: 41.2, lng: 49.1 },
        { lat: 40.4, lng: 50.3 },
        { lat: 39.2, lng: 49.4 },
        { lat: 38.4, lng: 48.9 },
        { lat: 39.2, lng: 46.5 },
        { lat: 38.9, lng: 44.8 },
        { lat: 41.3, lng: 41.5 },
        { lat: 42.1, lng: 41.6 },
        { lat: 43.4, lng: 39.8 },
        { lat: 44.8, lng: 37.3 },
        { lat: 46.8, lng: 38.2 },
      ],
    ],
  },
  // מרכז אסיה ואפגניסטן ופקיסטן (ממזרח לים הכספי ולאיראן)
  {
    id: 'central-south-asia',
    rings: [
      [
        { lat: 48.0, lng: 51.8 },
        { lat: 48.0, lng: 74.0 },
        { lat: 23.5, lng: 74.0 },
        { lat: 24.8, lng: 67.1 },
        { lat: 25.4, lng: 64.5 },
        { lat: 25.15, lng: 61.5 },
        { lat: 30.8, lng: 60.8 },
        { lat: 35.6, lng: 61.1 },
        { lat: 37.4, lng: 59.3 },
        { lat: 37.9, lng: 56.2 },
        { lat: 37.2, lng: 53.9 },
        { lat: 39.8, lng: 53.3 },
        { lat: 41.6, lng: 52.5 },
        { lat: 43.8, lng: 51.2 },
        { lat: 45.3, lng: 52.8 },
        { lat: 46.8, lng: 53.1 },
      ],
    ],
  },
  // עומאן (משלימה את דרום-מזרח חצי האי ערב)
  {
    id: 'oman',
    rings: [
      [
        { lat: 25.65, lng: 56.29 },
        { lat: 25.0, lng: 56.37 },
        { lat: 24.3, lng: 56.85 },
        { lat: 23.62, lng: 58.6 },
        { lat: 22.55, lng: 59.82 },
        { lat: 20.65, lng: 58.95 },
        { lat: 19.05, lng: 57.82 },
        { lat: 17.85, lng: 56.2 },
        { lat: 17.0, lng: 54.1 },
        { lat: 16.65, lng: 53.1 },
        { lat: 18.95, lng: 52.0 },
        { lat: 20.0, lng: 54.98 },
        { lat: 22.0, lng: 55.64 },
        { lat: 22.7, lng: 55.18 },
        { lat: 23.95, lng: 55.5 },
        { lat: 24.8, lng: 56.1 },
      ],
    ],
  },
];

// אגמים ומקווי מים פנימיים
export const INLAND_WATER_BODIES: { id: string; nameHe: string; ring: LatLngPoint[] }[] = [
  {
    id: 'kinneret',
    nameHe: 'הכנרת',
    ring: [
      { lat: 32.89, lng: 35.55 },
      { lat: 32.88, lng: 35.64 },
      { lat: 32.78, lng: 35.65 },
      { lat: 32.71, lng: 35.59 },
      { lat: 32.75, lng: 35.54 },
      { lat: 32.83, lng: 35.53 },
    ],
  },
  {
    id: 'dead-sea',
    nameHe: 'ים המלח',
    ring: [
      { lat: 31.77, lng: 35.46 },
      { lat: 31.77, lng: 35.56 },
      { lat: 31.52, lng: 35.54 },
      { lat: 31.26, lng: 35.43 },
      { lat: 31.08, lng: 35.41 },
      { lat: 31.08, lng: 35.34 },
      { lat: 31.32, lng: 35.35 },
      { lat: 31.56, lng: 35.41 },
    ],
  },
];

// נהרות ותעלות מרכזיים
export const MAJOR_RIVERS: { id: string; points: LatLngPoint[]; weight: number }[] = [
  // נהר הירדן
  {
    id: 'jordan-river',
    weight: 1.4,
    points: [
      { lat: 33.18, lng: 35.62 },
      { lat: 32.92, lng: 35.61 },
      { lat: 32.7, lng: 35.57 },
      { lat: 32.35, lng: 35.56 },
      { lat: 32.02, lng: 35.53 },
      { lat: 31.77, lng: 35.53 },
    ],
  },
  // תעלת סואץ
  {
    id: 'suez-canal',
    weight: 1.5,
    points: [
      { lat: 31.26, lng: 32.31 },
      { lat: 30.88, lng: 32.32 },
      { lat: 30.58, lng: 32.28 },
      { lat: 30.32, lng: 32.35 },
      { lat: 29.96, lng: 32.56 },
    ],
  },
  // הנילוס
  {
    id: 'nile-river',
    weight: 2.0,
    points: [
      { lat: 22.0, lng: 31.3 },
      { lat: 24.08, lng: 32.9 },
      { lat: 25.69, lng: 32.64 },
      { lat: 27.18, lng: 31.18 },
      { lat: 29.06, lng: 31.1 },
      { lat: 30.05, lng: 31.24 },
      { lat: 31.48, lng: 31.82 },
    ],
  },
  {
    id: 'nile-rosetta',
    weight: 1.4,
    points: [
      { lat: 30.05, lng: 31.24 },
      { lat: 30.8, lng: 30.78 },
      { lat: 31.45, lng: 30.38 },
    ],
  },
  // נהר הפרת
  {
    id: 'euphrates',
    weight: 1.7,
    points: [
      { lat: 37.8, lng: 38.9 },
      { lat: 36.8, lng: 38.05 },
      { lat: 35.95, lng: 39.02 },
      { lat: 35.33, lng: 40.14 },
      { lat: 34.45, lng: 40.93 },
      { lat: 33.42, lng: 43.3 },
      { lat: 32.47, lng: 44.42 },
      { lat: 31.04, lng: 46.26 },
      { lat: 30.98, lng: 47.43 },
    ],
  },
  // נהר החידקל
  {
    id: 'tigris',
    weight: 1.7,
    points: [
      { lat: 37.9, lng: 40.25 },
      { lat: 37.1, lng: 42.36 },
      { lat: 36.34, lng: 43.13 },
      { lat: 34.6, lng: 43.68 },
      { lat: 33.31, lng: 44.37 },
      { lat: 32.5, lng: 45.82 },
      { lat: 31.84, lng: 47.14 },
      { lat: 30.98, lng: 47.43 },
      { lat: 30.5, lng: 47.82 },
      { lat: 29.96, lng: 48.46 },
    ],
  },
];

export const SEA_LABELS: SeaLabel[] = [
  { id: 'mediterranean', nameHe: 'הים התיכון', lat: 33.8, lng: 29.0 },
  { id: 'red-sea', nameHe: 'הים האדום', lat: 22.0, lng: 38.0 },
  { id: 'persian-gulf', nameHe: 'המפרץ הפרסי', lat: 26.8, lng: 51.6 },
  { id: 'arabian-sea', nameHe: 'הים הערבי', lat: 16.5, lng: 58.0 },
  { id: 'black-sea', nameHe: 'הים השחור', lat: 43.3, lng: 34.0 },
  { id: 'caspian-sea', nameHe: 'הים הכספי', lat: 40.5, lng: 51.0 },
];
