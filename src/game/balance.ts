import {
  ArmorClass,
  EnemyType,
  SupportShipType,
  UpgradeLevels,
  UpgradeableShipType,
  WeaponKind,
} from './types';

export interface ShipMeta {
  type: UpgradeableShipType;
  name: string;
  shortName: string;
  roleTag: string;
  role: string;
  controlHint: string;
  crystalCost: number;
  accentColor: string;
  maxTier: number;
  baseUpgradeCost: number;
  strongAgainst: string;
}

export const SHIP_CATALOG: Record<UpgradeableShipType, ShipMeta> = {
  flagship: {
    type: 'flagship',
    name: 'OMEGA Flagship',
    shortName: 'Flagship',
    roleTag: 'Command',
    role: 'Command Hub & Death Blossom',
    controlHint: 'Tap Death Blossom when charged to vaporize incoming waves',
    crystalCost: 0,
    accentColor: '#f0a500',
    maxTier: 5,
    baseUpgradeCost: 140,
    strongAgainst: 'Screen-wide swarm & projectile clearing',
  },
  fighter_carrier: {
    type: 'fighter_carrier',
    name: 'Starfighter Carrier',
    shortName: 'Fighters',
    roleTag: 'vs Swarm',
    role: 'Swarm Intercept & Frontline',
    controlHint: 'Drag from carrier to draw fighter patrol paths',
    crystalCost: 60,
    accentColor: '#38d9f5',
    maxTier: 5,
    baseUpgradeCost: 110,
    strongAgainst: 'Swarmers & Hive Fighters',
  },
  mining_carrier: {
    type: 'mining_carrier',
    name: 'Mining Ops Carrier',
    shortName: 'Miners',
    roleTag: 'Economy',
    role: 'Crystal Harvesting Economy',
    controlHint: 'Auto-mines asteroids or drag to prioritize rich nodes',
    crystalCost: 50,
    accentColor: '#c084fc',
    maxTier: 5,
    baseUpgradeCost: 100,
    strongAgainst: 'Funding orbital fleet reinforcements',
  },
  artillery: {
    type: 'artillery',
    name: 'Artillery Gunship',
    shortName: 'Artillery',
    roleTag: 'Tap AoE',
    role: 'Long-Range AoE Plasma Mortar',
    controlHint: 'Tap anywhere on the battlefield to launch an explosive salvo',
    crystalCost: 90,
    accentColor: '#fb923c',
    maxTier: 5,
    baseUpgradeCost: 130,
    strongAgainst: 'Dense swarms & slow armored clusters',
  },
  interceptor_carrier: {
    type: 'interceptor_carrier',
    name: 'Interceptor Carrier',
    shortName: 'Interceptors',
    roleTag: 'vs Air',
    role: 'High-Speed Air Superiority',
    controlHint: 'Drag path to intercept Acid Bombers & Stalkers',
    crystalCost: 85,
    accentColor: '#34d399',
    maxTier: 5,
    baseUpgradeCost: 135,
    strongAgainst: 'Acid Bombers & Stalker Destroyers',
  },
  bomber_carrier: {
    type: 'bomber_carrier',
    name: 'Heavy Bomber Carrier',
    shortName: 'Bombers',
    roleTag: 'vs Heavy',
    role: 'Anti-Capital Armor Piercing',
    controlHint: 'Drag path straight onto Brood Carriers, Dreadnoughts & Bosses',
    crystalCost: 110,
    accentColor: '#facc15',
    maxTier: 5,
    baseUpgradeCost: 150,
    strongAgainst: 'Brood Carriers, Dreadnoughts & Bosses',
  },
  tesla: {
    type: 'tesla',
    name: 'Tesla Defense Cruiser',
    shortName: 'Tesla',
    roleTag: 'Point-Def',
    role: 'Point-Defense Chain Lightning',
    controlHint: 'Auto-zaps enemy fire & close swarmers; tap ship for EMP burst',
    crystalCost: 120,
    accentColor: '#60a5fa',
    maxTier: 5,
    baseUpgradeCost: 165,
    strongAgainst: 'Enemy projectiles, Acid Bombers & swarms',
  },
};

export const SUPPORT_SHIP_ORDER: SupportShipType[] = [
  'fighter_carrier',
  'mining_carrier',
  'artillery',
  'interceptor_carrier',
  'bomber_carrier',
  'tesla',
];

export function getUpgradeCost(type: UpgradeableShipType, currentTier: number): number {
  const meta = SHIP_CATALOG[type];
  return Math.round(meta.baseUpgradeCost * Math.pow(1.65, currentTier - 1));
}

/**
 * Rock-Paper-Scissors damage multiplier matrix:
 * WeaponKind vs Enemy ArmorClass
 */
const DAMAGE_MATRIX: Record<WeaponKind, Record<ArmorClass, number>> = {
  fighter_laser: { light: 1.4, air: 0.65, heavy: 0.3, boss: 0.3 },
  interceptor_pulse: { light: 0.85, air: 1.95, heavy: 0.4, boss: 0.4 },
  bomber_torpedo: { light: 0.55, air: 0.55, heavy: 2.2, boss: 2.15 },
  artillery_shell: { light: 1.5, air: 0.9, heavy: 0.85, boss: 0.8 },
  tesla_arc: { light: 1.5, air: 1.35, heavy: 0.45, boss: 0.4 },
  death_blossom: { light: 2.2, air: 1.9, heavy: 1.2, boss: 0.9 },
  enemy_spit: { light: 1, air: 1, heavy: 1, boss: 1 },
  enemy_acid: { light: 1, air: 1, heavy: 1, boss: 1 },
  enemy_plasma: { light: 1, air: 1, heavy: 1, boss: 1 },
  boss_beam: { light: 1, air: 1, heavy: 1, boss: 1 },
};

export function getDamageMultiplier(weapon: WeaponKind, armor: ArmorClass): number {
  return DAMAGE_MATRIX[weapon][armor];
}

export interface ComputedShipStats {
  hp: number;
  cooldown: number;
  maxCraft: number;
  craftDamage: number;
  craftHp: number;
  craftSpeed: number;
  splashRadius: number;
  range: number;
  harvestAmount: number;
  warpSlots: number;
  blossomDamage: number;
}

export function getShipStats(
  type: UpgradeableShipType,
  upgrades: UpgradeLevels,
): ComputedShipStats {
  const tier = Math.max(1, Math.min(5, upgrades[type] ?? 1));
  const bonus = tier - 1;

  switch (type) {
    case 'flagship':
      return {
        hp: 650 + bonus * 180,
        cooldown: 1,
        maxCraft: 0,
        craftDamage: 0,
        craftHp: 0,
        craftSpeed: 0,
        splashRadius: 0,
        range: 0,
        harvestAmount: 0,
        warpSlots: Math.min(6, 3 + Math.floor((tier + 1) / 2)), // T1:4, T2:4, T3:5, T4:5, T5:6
        blossomDamage: 140 + bonus * 45,
      };
    case 'fighter_carrier':
      return {
        hp: 210 + bonus * 45,
        cooldown: Math.max(1.8, 3.5 - bonus * 0.35),
        maxCraft: 4 + bonus,
        craftDamage: 10 + bonus * 3.5,
        craftHp: 26 + bonus * 8,
        craftSpeed: 185 + bonus * 12,
        splashRadius: 0,
        range: 135,
        harvestAmount: 0,
        warpSlots: 0,
        blossomDamage: 0,
      };
    case 'interceptor_carrier':
      return {
        hp: 200 + bonus * 45,
        cooldown: Math.max(1.7, 3.0 - bonus * 0.3),
        maxCraft: 4 + bonus,
        craftDamage: 16 + bonus * 5,
        craftHp: 32 + bonus * 9,
        craftSpeed: 235 + bonus * 14,
        splashRadius: 0,
        range: 160,
        harvestAmount: 0,
        warpSlots: 0,
        blossomDamage: 0,
      };
    case 'bomber_carrier':
      return {
        hp: 240 + bonus * 55,
        cooldown: Math.max(2.4, 4.1 - bonus * 0.38),
        maxCraft: 3 + Math.floor(bonus * 0.8),
        craftDamage: 38 + bonus * 12,
        craftHp: 56 + bonus * 15,
        craftSpeed: 122 + bonus * 8,
        splashRadius: 28,
        range: 145,
        harvestAmount: 0,
        warpSlots: 0,
        blossomDamage: 0,
      };
    case 'mining_carrier':
      return {
        hp: 190 + bonus * 40,
        cooldown: Math.max(2.5, 4.2 - bonus * 0.35),
        maxCraft: 2 + Math.floor((bonus + 1) / 2),
        craftDamage: 0,
        craftHp: 36 + bonus * 10,
        craftSpeed: 112 + bonus * 12,
        splashRadius: 0,
        range: 42,
        harvestAmount: 18 + bonus * 7,
        warpSlots: 0,
        blossomDamage: 0,
      };
    case 'artillery':
      return {
        hp: 220 + bonus * 45,
        cooldown: Math.max(2.4, 4.4 - bonus * 0.45),
        maxCraft: 0,
        craftDamage: 68 + bonus * 22,
        craftHp: 0,
        craftSpeed: 0,
        splashRadius: 88 + bonus * 14,
        range: 1400,
        harvestAmount: 0,
        warpSlots: 0,
        blossomDamage: 0,
      };
    case 'tesla':
      return {
        hp: 250 + bonus * 55,
        cooldown: Math.max(0.32, 0.62 - bonus * 0.07),
        maxCraft: 2 + bonus, // chain jump count
        craftDamage: 20 + bonus * 6,
        craftHp: 0,
        craftSpeed: 0,
        splashRadius: 0,
        range: 250 + bonus * 28,
        harvestAmount: 0,
        warpSlots: 0,
        blossomDamage: 0,
      };
  }
}

export interface EnemySpec {
  type: EnemyType;
  name: string;
  armor: ArmorClass;
  hp: number;
  radius: number;
  speed: number;
  damage: number;
  fireRange: number;
  fireRate: number;
  crystalReward: number;
  scoreReward: number;
  isBoss?: boolean;
}

export const ENEMY_SPECS: Record<EnemyType, EnemySpec> = {
  swarmer: {
    type: 'swarmer',
    name: 'Hive Swarmer',
    armor: 'light',
    hp: 32,
    radius: 10,
    speed: 102,
    damage: 9,
    fireRange: 95,
    fireRate: 1.15,
    crystalReward: 0,
    scoreReward: 25,
  },
  hive_fighter: {
    type: 'hive_fighter',
    name: 'Hive Striker',
    armor: 'air',
    hp: 62,
    radius: 13,
    speed: 126,
    damage: 13,
    fireRange: 135,
    fireRate: 0.95,
    crystalReward: 0,
    scoreReward: 45,
  },
  acid_bomber: {
    type: 'acid_bomber',
    name: 'Acid Bomber',
    armor: 'air',
    hp: 115,
    radius: 16,
    speed: 82,
    damage: 28,
    fireRange: 180,
    fireRate: 1.75,
    crystalReward: 5,
    scoreReward: 80,
  },
  stalker: {
    type: 'stalker',
    name: 'Stalker Destroyer',
    armor: 'air',
    hp: 135,
    radius: 18,
    speed: 142,
    damage: 21,
    fireRange: 165,
    fireRate: 1.1,
    crystalReward: 6,
    scoreReward: 110,
  },
  brood_carrier: {
    type: 'brood_carrier',
    name: 'Brood Carrier',
    armor: 'heavy',
    hp: 420,
    radius: 28,
    speed: 36,
    damage: 20,
    fireRange: 215,
    fireRate: 2.0,
    crystalReward: 18,
    scoreReward: 240,
  },
  dreadnought: {
    type: 'dreadnought',
    name: 'Crimson Dreadnought',
    armor: 'heavy',
    hp: 760,
    radius: 34,
    speed: 28,
    damage: 38,
    fireRange: 265,
    fireRate: 1.9,
    crystalReward: 28,
    scoreReward: 400,
  },
  obsidian_dreadnought: {
    type: 'obsidian_dreadnought',
    name: 'Obsidian Big Bertha',
    armor: 'heavy',
    hp: 1150,
    radius: 38,
    speed: 24,
    damage: 50,
    fireRange: 295,
    fireRate: 1.8,
    crystalReward: 40,
    scoreReward: 650,
  },
  boss_overlord: {
    type: 'boss_overlord',
    name: 'Hive Overlord',
    armor: 'boss',
    hp: 1850,
    radius: 52,
    speed: 24,
    damage: 38,
    fireRange: 380,
    fireRate: 1.55,
    crystalReward: 80,
    scoreReward: 1500,
    isBoss: true,
  },
  boss_leviathan: {
    type: 'boss_leviathan',
    name: 'Leviathan Dreadnought',
    armor: 'boss',
    hp: 2900,
    radius: 58,
    speed: 20,
    damage: 46,
    fireRange: 440,
    fireRate: 1.4,
    crystalReward: 110,
    scoreReward: 2500,
    isBoss: true,
  },
  boss_queen: {
    type: 'boss_queen',
    name: 'The Hive Queen',
    armor: 'boss',
    hp: 4400,
    radius: 66,
    speed: 18,
    damage: 54,
    fireRange: 500,
    fireRate: 1.2,
    crystalReward: 160,
    scoreReward: 5000,
    isBoss: true,
  },
};

export const DEFAULT_UPGRADES: UpgradeLevels = {
  flagship: 1,
  fighter_carrier: 1,
  interceptor_carrier: 1,
  bomber_carrier: 1,
  mining_carrier: 1,
  artillery: 1,
  tesla: 1,
};
