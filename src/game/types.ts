import { Vec2 } from '../core/math';

export type SupportShipType =
  | 'fighter_carrier'
  | 'interceptor_carrier'
  | 'bomber_carrier'
  | 'mining_carrier'
  | 'artillery'
  | 'tesla';

export type UpgradeableShipType = 'flagship' | SupportShipType;

export type StrikeCraftType = 'fighter' | 'interceptor' | 'bomber' | 'miner';

export type EnemyType =
  | 'swarmer'
  | 'hive_fighter'
  | 'acid_bomber'
  | 'stalker'
  | 'brood_carrier'
  | 'dreadnought'
  | 'obsidian_dreadnought'
  | 'boss_overlord'
  | 'boss_leviathan'
  | 'boss_queen';

export type ArmorClass = 'light' | 'air' | 'heavy' | 'boss';

export type WeaponKind =
  | 'fighter_laser'
  | 'interceptor_pulse'
  | 'bomber_torpedo'
  | 'artillery_shell'
  | 'tesla_arc'
  | 'death_blossom'
  | 'enemy_spit'
  | 'enemy_acid'
  | 'enemy_plasma'
  | 'boss_beam';

export interface UpgradeLevels {
  flagship: number;
  fighter_carrier: number;
  interceptor_carrier: number;
  bomber_carrier: number;
  mining_carrier: number;
  artillery: number;
  tesla: number;
}

export interface OrbitalSlot {
  index: number;
  x: number;
  y: number;
  shipId: number | null;
}

export interface Flagship {
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  radius: number;
  blossomCharge: number; // 0..100
  blossomActiveTimer: number;
  hitFlash: number;
}

export interface SupportShip {
  id: number;
  type: SupportShipType;
  slotIndex: number;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  radius: number;
  warpProgress: number; // 0..1 (warping in while < 1)
  cooldown: number;
  maxCooldown: number;
  flightPath: Vec2[];
  activeCraftCount: number;
  hitFlash: number;
  specialCooldown: number; // Tesla EMP burst cooldown
}

export interface StrikeCraft {
  id: number;
  type: StrikeCraftType;
  carrierId: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  hp: number;
  maxHp: number;
  radius: number;
  speed: number;
  damage: number;
  fireRange: number;
  fireCooldown: number;
  fireRate: number;
  path: Vec2[];
  pathIndex: number;
  pathDir: 1 | -1;
  state: 'follow' | 'engage' | 'patrol' | 'mine_to' | 'mining' | 'return';
  targetId: number | null;
  cargo: number;
  maxCargo: number;
  mineTimer: number;
  patrolAngle: number;
  lifeTimer: number;
  trail: Vec2[];
}

export interface EnemyShip {
  id: number;
  type: EnemyType;
  armor: ArmorClass;
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  hp: number;
  maxHp: number;
  radius: number;
  speed: number;
  damage: number;
  fireRange: number;
  fireCooldown: number;
  fireRate: number;
  crystalReward: number;
  scoreReward: number;
  hitFlash: number;
  spawnTimer: number; // For Brood Carrier / Boss spawns
  phase: number; // For multi-phase bosses
  beamTelegraphTimer: number;
  beamFireTimer: number;
  beamAngle: number;
  targetY: number;
  wobbleSeed: number;
  isBoss: boolean;
}

export interface Asteroid {
  id: number;
  x: number;
  y: number;
  radius: number;
  crystals: number;
  maxCrystals: number;
  rotation: number;
  rotSpeed: number;
  vertices: Vec2[];
}

export interface Projectile {
  id: number;
  team: 'player' | 'enemy';
  kind: WeaponKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  damage: number;
  radius: number;
  life: number;
  maxLife: number;
  targetX?: number;
  targetY?: number;
  targetId?: number | null;
  splashRadius?: number;
  interceptable?: boolean;
  color: string;
}

export interface BeamEffect {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  color: string;
  width: number;
  life: number;
  maxLife: number;
  jagged?: boolean;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
  kind: 'spark' | 'ring' | 'debris' | 'smoke' | 'crystal';
}

export interface FloatingText {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

export interface ShockwaveEvent {
  x: number; // normalized 0..1 screen space or world space
  y: number;
  strength: number;
  radius: number;
}

export type SoundKind =
  | 'laser'
  | 'interceptor'
  | 'torpedo'
  | 'artillery_fire'
  | 'artillery_hit'
  | 'tesla'
  | 'warp_in'
  | 'explosion_small'
  | 'explosion_large'
  | 'crystal'
  | 'blossom'
  | 'hit_flagship'
  | 'wave'
  | 'victory'
  | 'defeat'
  | 'ui_click';

export type MissionScenario =
  | 'standard'
  | 'relay_defense'
  | 'meteor_storm'
  | 'ion_storm'
  | 'hive_spires';

export interface AlliedRelay {
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  radius: number;
  incomeTimer: number;
  hitFlash: number;
  alive: boolean;
}

export interface RogueMeteor {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  hp: number;
  maxHp: number;
  rotation: number;
  rotSpeed: number;
  vertices: Vec2[];
}

export interface IonFront {
  x: number;
  width: number;
  speed: number;
  active: boolean;
  cooldown: number;
}

export interface HiveSpire {
  id: number;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  radius: number;
  spawnTimer: number;
  spawnType: EnemyType;
  hitFlash: number;
}
export interface WaveGroup {
  type: EnemyType;
  count: number;
  delay: number; // seconds after wave start
  interval: number; // seconds between spawns
  edge: 'right' | 'top_right' | 'bottom_right' | 'pincer';
}

export interface WaveDef {
  label?: string;
  groups: WaveGroup[];
  restAfter?: number;
}

export interface MissionDef {
  id: number;
  systemIndex: 0 | 1 | 2;
  missionInSystem: number; // 1..6
  code: string; // e.g. "SOL-01"
  name: string;
  scenario: MissionScenario;
  briefing: string;
  startingCrystals: number;
  startingShips: SupportShipType[];
  asteroidCount: number;
  asteroidRichness: number;
  waves: WaveDef[];
  creditReward: number;
  unlocksShip?: SupportShipType;
  isBossMission?: boolean;
  isEndless?: boolean;
  nebulaHue: number;
}

export interface BattleResult {
  missionId: number;
  victory: boolean;
  stars: 0 | 1 | 2 | 3;
  creditsEarned: number;
  enemiesDestroyed: number;
  wavesCleared: number;
  flagshipHpPct: number;
  shipsLost: number;
  unlockedShip?: SupportShipType;
  isEndless: boolean;
  score: number;
}

export interface ActiveDraftPath {
  pointerId: number;
  carrierId: number;
  shipType: SupportShipType;
  points: Vec2[];
}

export interface BattleStats {
  enemiesDestroyed: number;
  shipsLost: number;
  crystalsHarvested: number;
  score: number;
}
