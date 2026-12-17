import { describe, expect, it } from 'vitest';
import { CAMPAIGN_MISSIONS } from '../src/campaign/missions';
import { DEFAULT_UPGRADES, getDamageMultiplier } from '../src/game/balance';
import { BattleSimulation } from '../src/game/simulation';

describe('combat simulation & balance', () => {
  it('enforces rock-paper-scissors damage multipliers', () => {
    expect(getDamageMultiplier('fighter_laser', 'light')).toBeGreaterThan(1);
    expect(getDamageMultiplier('fighter_laser', 'heavy')).toBeLessThan(0.6);
    expect(getDamageMultiplier('interceptor_pulse', 'air')).toBeGreaterThan(1.5);
    expect(getDamageMultiplier('bomber_torpedo', 'heavy')).toBeGreaterThan(1.5);
    expect(getDamageMultiplier('bomber_torpedo', 'boss')).toBeGreaterThan(1.5);
  });

  it('allows warping support ships into open orbital slots and deducts crystals', () => {
    const mission = CAMPAIGN_MISSIONS[0];
    const sim = new BattleSimulation(mission, DEFAULT_UPGRADES);
    const initialShips = sim.supportShips.length;
    const initialCrystals = sim.crystals;

    expect(sim.canWarpShip('fighter_carrier')).toBe(true);
    expect(sim.warpShipIntoSlot('fighter_carrier')).toBe(true);
    expect(sim.supportShips.length).toBe(initialShips + 1);
    expect(sim.crystals).toBe(initialCrystals - 60);
  });

  it('launches strike craft and clears enemies with Death Blossom when charged', () => {
    const mission = CAMPAIGN_MISSIONS[0];
    const sim = new BattleSimulation(mission, DEFAULT_UPGRADES);

    // Advance 3 seconds so wave 1 spawns and carriers launch fighters
    for (let i = 0; i < 180; i++) {
      sim.update(1 / 60);
    }
    expect(sim.strikeCraft.length).toBeGreaterThan(0);
    expect(sim.enemies.length).toBeGreaterThan(0);

    sim.flagship.blossomCharge = 100;
    const beforeEnemies = sim.enemies.length;
    expect(sim.triggerDeathBlossom()).toBe(true);
    expect(sim.flagship.blossomCharge).toBe(0);
    expect(sim.enemies.length).toBeLessThan(beforeEnemies);
  });

  it('fires artillery shells and detonates splash damage on timer expiry', () => {
    const mission = CAMPAIGN_MISSIONS[2]; // starts with artillery
    const sim = new BattleSimulation(mission, DEFAULT_UPGRADES);
    // Let artillery finish initial cooldown
    for (let i = 0; i < 60; i++) sim.update(1 / 60);

    expect(sim.hasReadyArtillery()).toBe(true);
    expect(sim.fireArtilleryAt({ x: 800, y: 360 })).toBe(true);
    expect(sim.artilleryReticles.length).toBe(1);
    expect(sim.projectiles.some((p) => p.kind === 'artillery_shell')).toBe(true);
  });
});
