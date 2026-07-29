import { describe, expect, it } from 'vitest';
import {
  normalizeMetaState,
  mergeMetaState,
  hasMeaningfulProgress,
  type MetaStateData,
} from '../../src/game/data/metaState';

/** A pristine, fully-defaulted save. */
const base = (): MetaStateData => normalizeMetaState({});

describe('normalizeMetaState', () => {
  it('fills every field from defaults for an empty/invalid input', () => {
    const s = normalizeMetaState(null);
    expect(s.hope).toBe(0);
    expect(s.permits).toBe(25);
    expect(s.clearedStages).toEqual([]);
    expect(s.unlockedAchievements).toEqual([]);
  });

  it('migrates a legacy save that only has highestClearedStage into clearedStages', () => {
    const s = normalizeMetaState({ highestClearedStage: 3 });
    expect(s.clearedStages).toEqual([1, 2, 3]);
  });

  it('preserves and validates provided fields, dropping bad array entries', () => {
    const s = normalizeMetaState({
      hope: 120,
      clearedStages: [1, 2, 'x' as unknown as number, 5],
      unlockedAchievements: ['first-blood'],
    });
    expect(s.hope).toBe(120);
    expect(s.clearedStages).toEqual([1, 2, 5]);
    expect(s.unlockedAchievements).toEqual(['first-blood']);
  });
});

describe('hasMeaningfulProgress', () => {
  it('is false for a pristine save', () => {
    expect(hasMeaningfulProgress(base())).toBe(false);
  });

  it('is true once the player has cleared a stage', () => {
    expect(hasMeaningfulProgress(normalizeMetaState({ highestClearedStage: 1 }))).toBe(true);
  });

  it('is true once the player has earned lifetime hope', () => {
    expect(hasMeaningfulProgress(normalizeMetaState({ lifetimeHope: 10 }))).toBe(true);
  });
});

describe('mergeMetaState', () => {
  it('takes the higher of each currency / lifetime counter', () => {
    const a = normalizeMetaState({ hope: 100, permits: 10, lifetimeHope: 500, battlesWon: 3 });
    const b = normalizeMetaState({ hope: 40, permits: 60, lifetimeHope: 200, battlesWon: 8 });
    const m = mergeMetaState(a, b);
    expect(m.hope).toBe(100);
    expect(m.permits).toBe(60);
    expect(m.lifetimeHope).toBe(500);
    expect(m.battlesWon).toBe(8);
  });

  it('unions cleared stages, achievements and encounters', () => {
    const a = normalizeMetaState({ clearedStages: [1, 2, 3], unlockedAchievements: ['x'], encounteredEnemies: ['goblin'] });
    const b = normalizeMetaState({ clearedStages: [3, 4], unlockedAchievements: ['y'], encounteredEnemies: ['orc'] });
    const m = mergeMetaState(a, b);
    expect(m.clearedStages.sort()).toEqual([1, 2, 3, 4]);
    expect(m.unlockedAchievements.sort()).toEqual(['x', 'y']);
    expect(m.encounteredEnemies.sort()).toEqual(['goblin', 'orc']);
  });

  it('takes the higher per-hero level / card count and per-stage stars', () => {
    const a = normalizeMetaState({ heroLevels: { eden: 3 }, heroCards: { eden: 10 }, stageStars: { 1: 2 } });
    const b = normalizeMetaState({ heroLevels: { eden: 5 }, heroCards: { eden: 4 }, stageStars: { 1: 3, 2: 1 } });
    const m = mergeMetaState(a, b);
    expect(m.heroLevels.eden).toBe(5);
    expect(m.heroCards.eden).toBe(10);
    expect(m.stageStars).toEqual({ 1: 3, 2: 1 });
  });

  it('keeps the more recent daily-claim day so a merge cannot re-open a claimed day', () => {
    const a = normalizeMetaState({ lastDailyClaimDate: '2026-07-29' });
    const b = normalizeMetaState({ lastDailyClaimDate: '2026-07-20' });
    expect(mergeMetaState(a, b).lastDailyClaimDate).toBe('2026-07-29');
    expect(mergeMetaState(b, a).lastDailyClaimDate).toBe('2026-07-29');
  });
});
