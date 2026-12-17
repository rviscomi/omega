import { describe, expect, it } from 'vitest';
import { CAMPAIGN_MISSIONS, createEndlessMission } from '../src/campaign/missions';
import { SaveStore } from '../src/campaign/saveStore';
import { ENEMY_SPECS } from '../src/game/balance';

function createMemoryStorage() {
  const map = new Map<string, string>();
  return {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => {
      map.set(k, v);
    },
  };
}

describe('campaign & persistence', () => {
  it('defines 18 valid campaign missions across 3 star systems with 3 bosses', () => {
    expect(CAMPAIGN_MISSIONS.length).toBe(18);
    const bosses = CAMPAIGN_MISSIONS.filter((m) => m.isBossMission);
    expect(bosses.length).toBe(3);

    for (const m of CAMPAIGN_MISSIONS) {
      expect(m.waves.length).toBeGreaterThanOrEqual(3);
      for (const wave of m.waves) {
        expect(wave.groups.length).toBeGreaterThan(0);
        for (const g of wave.groups) {
          expect(ENEMY_SPECS[g.type]).toBeDefined();
          expect(g.count).toBeGreaterThan(0);
        }
      }
    }
  });

  it('creates valid endless survival missions for each system', () => {
    for (const sys of [0, 1, 2] as const) {
      const m = createEndlessMission(sys);
      expect(m.isEndless).toBe(true);
      expect(m.systemIndex).toBe(sys);
    }
  });

  it('persists mission victories, unlocks, upgrades, and JSON round-trips', () => {
    const storage = createMemoryStorage();
    const store = new SaveStore(storage);
    expect(store.getState().highestUnlockedMission).toBe(1);

    const firstPayout = store.recordBattleResult(
      {
        missionId: 1,
        victory: true,
        stars: 3,
        creditsEarned: 200,
        enemiesDestroyed: 18,
        wavesCleared: 3,
        flagshipHpPct: 95,
        shipsLost: 0,
        unlockedShip: 'artillery',
        isEndless: false,
        score: 800,
      },
      0,
    );
    expect(firstPayout).toBe(200);

    // Replaying an already-cleared 3-star mission pays 40% to prevent farm-breaking the economy
    const replayPayout = store.recordBattleResult(
      {
        missionId: 1,
        victory: true,
        stars: 3,
        creditsEarned: 200,
        enemiesDestroyed: 18,
        wavesCleared: 3,
        flagshipHpPct: 95,
        shipsLost: 0,
        isEndless: false,
        score: 800,
      },
      0,
    );
    expect(replayPayout).toBe(80);

    expect(store.getState().highestUnlockedMission).toBe(2);
    expect(store.getState().missionStars[1]).toBe(3);
    expect(store.getState().unlockedShips).toContain('artillery');
    expect(store.purchaseUpgrade('fighter_carrier')).toBe(true);
    expect(store.getState().upgrades.fighter_carrier).toBe(2);

    const exported = store.exportJson();
    const store2 = new SaveStore(createMemoryStorage());
    expect(store2.importJson(exported)).toBe(true);
    expect(store2.getState().highestUnlockedMission).toBe(2);
    expect(store2.getState().upgrades.fighter_carrier).toBe(2);
  });
});
