import type { DifficultyLevel } from '../types/game';

/**
 * Standard Mulberry32 deterministic PRNG advancing by Weyl sequence constant 0x6d2b79f5.
 * Must only be advanced during turn/AI/combat resolution (never on UI interactions).
 */
export function nextMulberry32(seed: number): { value: number; nextSeed: number } {
  const nextSeed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(nextSeed ^ (nextSeed >>> 15), 1 | nextSeed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  const value = ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  return { value, nextSeed };
}

export function createSeedFromDifficulty(difficulty: DifficultyLevel, salt = 0): number {
  const base =
    difficulty === 'IRON' ? 0x51a9c37f : difficulty === 'CHALLENGE' ? 0x3b72e19d : 0x1f84a62b;
  return (base ^ Math.imul((salt | 0) + 1, 0x9e3779b1)) | 0;
}

export function rollWeightedMulberry32<T>(
  weightedItems: { item: T; weight: number }[],
  seed: number
): { picked: T; nextSeed: number } {
  if (weightedItems.length === 0) {
    throw new Error('rollWeightedMulberry32 requires at least one item');
  }

  const positiveItems = weightedItems.filter((w) => w.weight > 0);
  const pool = positiveItems.length > 0 ? positiveItems : weightedItems.map((w) => ({ item: w.item, weight: 1 }));
  const totalWeight = pool.reduce((sum, entry) => sum + entry.weight, 0);

  const { value, nextSeed } = nextMulberry32(seed);
  let cursor = value * totalWeight;

  for (const entry of pool) {
    cursor -= entry.weight;
    if (cursor <= 0) {
      return { picked: entry.item, nextSeed };
    }
  }

  return { picked: pool[pool.length - 1].item, nextSeed };
}
