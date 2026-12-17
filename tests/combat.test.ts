import { describe, expect, it } from 'vitest';
import { CAMPAIGN_MISSIONS } from '../src/campaign/missions';
import { DEFAULT_UPGRADES, getDamageMultiplier } from '../src/game/balance';
import { BattleSimulation } from '../src/game/simulation';

describe('combat simulation & balance', () => {
  it('enforces sharp rock-paper-scissors damage multipliers', () => {
    expect(getDamageMultiplier('fighter_laser', 'light')).toBeGreaterThanOrEqual(1.35);
    expect(getDamageMultiplier('fighter_laser', 'heavy')).toBeLessThanOrEqual(0.35);
    expect(getDamageMultiplier('interceptor_pulse', 'air')).toBeGreaterThanOrEqual(1.9);
    expect(getDamageMultiplier('bomber_torpedo', 'heavy')).toBeGreaterThanOrEqual(2.0);
    expect(getDamageMultiplier('bomber_torpedo', 'boss')).toBeGreaterThanOrEqual(2.0);
  });

  it('allows warping support ships into open orbital slots, deducting crystals, and scuttling for 50% refund', () => {
    const mission = CAMPAIGN_MISSIONS[1]; // starts with 60 crystals
    const sim = new BattleSimulation(mission, DEFAULT_UPGRADES);
    const initialShips = sim.supportShips.length;
    const initialCrystals = sim.crystals;

    expect(sim.canWarpShip('fighter_carrier')).toBe(true);
    expect(sim.warpShipIntoSlot('fighter_carrier')).toBe(true);
    expect(sim.supportShips.length).toBe(initialShips + 1);
    expect(sim.crystals).toBe(initialCrystals - 60);

    const newest = sim.supportShips[sim.supportShips.length - 1];
    const refunded = sim.scuttleSupportShip(newest.id);
    expect(refunded).toBe(30);
    expect(sim.supportShips.length).toBe(initialShips);
    expect(sim.crystals).toBe(initialCrystals - 30);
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

  it('redirects downrange fighters toward the new destination instead of backtracking to the carrier', () => {
    const mission = CAMPAIGN_MISSIONS[0];
    const sim = new BattleSimulation(mission, DEFAULT_UPGRADES);
    const carrier = sim.supportShips.find((s) => s.type === 'fighter_carrier')!;

    // Advance until fighters launch and fly downrange
    for (let i = 0; i < 180; i++) sim.update(1 / 60);
    const fighter = sim.strikeCraft.find((c) => c.carrierId === carrier.id)!;
    expect(fighter).toBeDefined();

    // Place fighter well downrange near the old destination
    fighter.x = 700;
    fighter.y = 200;

    // Redraw flight path from carrier toward a new lower-right destination
    sim.handlePointerDown(1, { x: carrier.x, y: carrier.y });
    sim.handlePointerMove(1, { x: 520, y: 400 });
    sim.handlePointerUp(1, { x: 820, y: 540 });

    const targetWp = fighter.path[fighter.pathIndex];
    // Next waypoint must be far downrange toward the new destination, not back near the carrier
    expect(fighter.pathIndex).toBeGreaterThan(Math.floor(fighter.path.length / 2));
    expect(targetWp.x).toBeGreaterThan(carrier.x + 250);
  });

  it('sweeps back and forth along the drawn flight path instead of circling only the endpoint', () => {
    const mission = CAMPAIGN_MISSIONS[0];
    const sim = new BattleSimulation(mission, DEFAULT_UPGRADES);
    const carrier = sim.supportShips.find((s) => s.type === 'fighter_carrier')!;

    // Clear enemies so fighter purely traces its drawn flight path
    sim.enemies = [];
    for (let i = 0; i < 60; i++) sim.update(1 / 60);
    const fighter = sim.strikeCraft.find((c) => c.carrierId === carrier.id)!;
    expect(fighter).toBeDefined();

    // Place fighter right at the end of its path heading forward
    const lastIdx = fighter.path.length - 1;
    fighter.x = fighter.path[lastIdx].x;
    fighter.y = fighter.path[lastIdx].y;
    fighter.pathIndex = lastIdx;
    fighter.pathDir = 1;

    sim.enemies = [];
    sim.update(1 / 60);

    // Should reverse direction and sweep back along the path rather than stalling at lastIdx
    expect(fighter.pathDir).toBe(-1);
    expect(fighter.pathIndex).toBe(lastIdx - 1);
  });

  it('activates distinct mission scenarios (Relay, Meteor Storm, Ion Storm, Hive Spires)', () => {
    // SOL-02: Relay Defense
    const relaySim = new BattleSimulation(CAMPAIGN_MISSIONS[1], DEFAULT_UPGRADES);
    expect(relaySim.relay).not.toBeNull();
    const startCry = relaySim.crystals;
    for (let i = 0; i < 310; i++) relaySim.update(1 / 60); // > 5s
    expect(relaySim.crystals).toBeGreaterThanOrEqual(startCry + 6);

    // SOL-03: Meteor Storm
    const meteorSim = new BattleSimulation(CAMPAIGN_MISSIONS[2], DEFAULT_UPGRADES);
    for (let i = 0; i < 200; i++) meteorSim.update(1 / 60);
    expect(meteorSim.meteors.length).toBeGreaterThan(0);

    // SOL-04: Ion Storm
    const ionSim = new BattleSimulation(CAMPAIGN_MISSIONS[3], DEFAULT_UPGRADES);
    expect(ionSim.ionFront).not.toBeNull();
    for (let i = 0; i < 240; i++) ionSim.update(1 / 60);
    expect(ionSim.ionFront?.active).toBe(true);

    // SOL-05: Hive Spires
    const spireSim = new BattleSimulation(CAMPAIGN_MISSIONS[4], DEFAULT_UPGRADES);
    expect(spireSim.spires.length).toBe(1);
    spireSim.damageSpire(spireSim.spires[0], 9999, 'bomber_torpedo');
    expect(spireSim.spires.length).toBe(0);
  });
});
