import { WORLD_HEIGHT, angleBetween, clamp } from '../core/math';
import { EnemyShip, EnemyType } from './types';

export interface BossCallbacks {
  spawnAdd: (type: EnemyType, x: number, y: number) => void;
  fireSpread: (
    x: number,
    y: number,
    baseAngle: number,
    count: number,
    spreadRad: number,
    speed: number,
    damage: number,
    color: string,
  ) => void;
  fireThermalBeam: (x: number, y: number, angle: number, damage: number) => void;
  announcePhase: (label: string) => void;
}

/**
 * Multi-phase boss AI for:
 * - Hive Overlord (Sector 1 Boss): 2 phases, wing plasma salvos + swarmer surges.
 * - Leviathan Dreadnought (Sector 2 Boss): 3 phases, telegraphed thermal lance + acid bomber escorts.
 * - The Hive Queen (Sector 3 Boss): 3 phases, brood waves, radial plasma barrages, and enraged core beam.
 */
export function updateBossBehavior(
  boss: EnemyShip,
  dt: number,
  flagshipX: number,
  flagshipY: number,
  cb: BossCallbacks,
): void {
  const hpRatio = boss.hp / boss.maxHp;

  // Hold station in right third of arena and drift vertically in a figure-8 weave
  const anchorX = boss.type === 'boss_queen' ? 1055 : 1020;
  if (boss.x > anchorX) {
    boss.x -= boss.speed * 1.6 * dt;
  } else {
    boss.x += (anchorX - boss.x) * Math.min(1, dt * 1.5);
  }
  boss.wobbleSeed += dt * (0.55 + boss.phase * 0.22);
  const desiredY = clamp(
    WORLD_HEIGHT * 0.5 + Math.sin(boss.wobbleSeed) * 185,
    130,
    WORLD_HEIGHT - 130,
  );
  boss.y += (desiredY - boss.y) * Math.min(1, dt * 1.4);
  boss.angle = Math.PI;

  // Phase transitions
  if (boss.type === 'boss_overlord') {
    if (boss.phase === 1 && hpRatio <= 0.5) {
      boss.phase = 2;
      cb.announcePhase('HIVE OVERLORD — BROOD SURGE');
      for (let i = 0; i < 6; i++) {
        cb.spawnAdd('swarmer', boss.x - 20, boss.y + (i - 2.5) * 26);
      }
    }
  } else if (boss.type === 'boss_leviathan') {
    if (boss.phase === 1 && hpRatio <= 0.66) {
      boss.phase = 2;
      cb.announcePhase('LEVIATHAN — THERMAL LANCE ONLINE');
      cb.spawnAdd('acid_bomber', boss.x, boss.y - 60);
      cb.spawnAdd('acid_bomber', boss.x, boss.y + 60);
    } else if (boss.phase === 2 && hpRatio <= 0.33) {
      boss.phase = 3;
      cb.announcePhase('LEVIATHAN — CRITICAL OVERLOAD');
      cb.spawnAdd('stalker', boss.x, boss.y - 70);
      cb.spawnAdd('stalker', boss.x, boss.y + 70);
    }
  } else if (boss.type === 'boss_queen') {
    if (boss.phase === 1 && hpRatio <= 0.68) {
      boss.phase = 2;
      cb.announcePhase('HIVE QUEEN — BROOD MATRIARCH');
      for (let i = 0; i < 5; i++) {
        cb.spawnAdd('hive_fighter', boss.x - 24, boss.y + (i - 2) * 32);
      }
    } else if (boss.phase === 2 && hpRatio <= 0.35) {
      boss.phase = 3;
      cb.announcePhase('HIVE QUEEN — APEX FURY');
      cb.spawnAdd('acid_bomber', boss.x - 10, boss.y - 80);
      cb.spawnAdd('acid_bomber', boss.x - 10, boss.y + 80);
      cb.spawnAdd('stalker', boss.x - 20, boss.y);
    }
  }

  // Periodic add spawns
  boss.spawnTimer -= dt;
  if (boss.spawnTimer <= 0) {
    if (boss.type === 'boss_overlord') {
      boss.spawnTimer = boss.phase === 2 ? 6.5 : 8.5;
      const count = boss.phase === 2 ? 4 : 3;
      for (let i = 0; i < count; i++) {
        cb.spawnAdd('swarmer', boss.x - 28, boss.y + (i - (count - 1) / 2) * 24);
      }
    } else if (boss.type === 'boss_leviathan') {
      boss.spawnTimer = boss.phase >= 2 ? 7.5 : 9.5;
      cb.spawnAdd('hive_fighter', boss.x - 28, boss.y - 45);
      cb.spawnAdd('hive_fighter', boss.x - 28, boss.y + 45);
      if (boss.phase === 3) {
        cb.spawnAdd('swarmer', boss.x - 28, boss.y);
      }
    } else if (boss.type === 'boss_queen') {
      boss.spawnTimer = boss.phase === 3 ? 5.8 : 7.5;
      cb.spawnAdd('swarmer', boss.x - 32, boss.y - 50);
      cb.spawnAdd('swarmer', boss.x - 32, boss.y + 50);
      cb.spawnAdd(boss.phase >= 2 ? 'acid_bomber' : 'hive_fighter', boss.x - 34, boss.y);
    }
  }

  // Telegraphed beam handling (Leviathan Phase 2+ and Hive Queen Phase 2+)
  if (boss.beamTelegraphTimer > 0) {
    boss.beamTelegraphTimer -= dt;
    if (boss.beamTelegraphTimer <= 0) {
      boss.beamFireTimer = 0.85;
      cb.fireThermalBeam(boss.x - boss.radius * 0.7, boss.y, boss.beamAngle, boss.damage * 1.45);
    }
    return;
  }
  if (boss.beamFireTimer > 0) {
    boss.beamFireTimer -= dt;
    return;
  }

  // Weapon salvos
  boss.fireCooldown -= dt;
  if (boss.fireCooldown <= 0) {
    const aim = angleBetween(boss, { x: flagshipX, y: flagshipY });
    if (boss.type === 'boss_overlord') {
      boss.fireCooldown = boss.phase === 2 ? 1.7 : 2.2;
      cb.fireSpread(
        boss.x - 34,
        boss.y,
        aim,
        boss.phase === 2 ? 5 : 3,
        0.48,
        245,
        boss.damage * 0.6,
        '#fb7185',
      );
    } else if (boss.type === 'boss_leviathan') {
      if (boss.phase >= 2 && Math.random() < 0.42) {
        boss.beamAngle = aim;
        boss.beamTelegraphTimer = 1.35;
        boss.fireCooldown = 3.2;
      } else {
        boss.fireCooldown = boss.phase === 3 ? 1.55 : 2.0;
        cb.fireSpread(
          boss.x - 40,
          boss.y,
          aim,
          boss.phase === 3 ? 5 : 3,
          0.52,
          260,
          boss.damage * 0.65,
          '#f43f5e',
        );
      }
    } else if (boss.type === 'boss_queen') {
      if (boss.phase >= 2 && Math.random() < 0.38) {
        boss.beamAngle = aim;
        boss.beamTelegraphTimer = 1.25;
        boss.fireCooldown = 2.8;
      } else {
        boss.fireCooldown = boss.phase === 3 ? 1.25 : 1.7;
        cb.fireSpread(
          boss.x - 42,
          boss.y,
          aim,
          boss.phase === 3 ? 7 : 5,
          0.72,
          265,
          boss.damage * 0.58,
          '#e879f9',
        );
      }
    }
  }
}
