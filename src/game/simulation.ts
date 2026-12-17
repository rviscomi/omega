import {
  Vec2,
  WORLD_HEIGHT,
  WORLD_WIDTH,
  angleBetween,
  clamp,
  dist,
  distSq,
  pointToSegmentDistSq,
  randRange,
  rotateToward,
} from '../core/math';
import { resamplePath } from '../core/spline';
import {
  ENEMY_SPECS,
  SHIP_CATALOG,
  getDamageMultiplier,
  getShipStats,
} from './balance';
import { updateBossBehavior } from './bosses';
import {
  ActiveDraftPath,
  AlliedRelay,
  Asteroid,
  BattleResult,
  BattleStats,
  BeamEffect,
  EnemyShip,
  EnemyType,
  Flagship,
  FloatingText,
  HiveSpire,
  IonFront,
  MissionDef,
  OrbitalSlot,
  Particle,
  Projectile,
  RogueMeteor,
  ShockwaveEvent,
  SoundKind,
  StrikeCraft,
  StrikeCraftType,
  SupportShip,
  SupportShipType,
  UpgradeLevels,
  WaveDef,
  WeaponKind,
} from './types';

interface PendingSpawn {
  timeRemaining: number;
  type: EnemyType;
  edge: 'right' | 'top_right' | 'bottom_right' | 'pincer';
}

export class BattleSimulation {
  public mission: MissionDef;
  public upgrades: UpgradeLevels;
  public flagship: Flagship;
  public slots: OrbitalSlot[] = [];
  public supportShips: SupportShip[] = [];
  public strikeCraft: StrikeCraft[] = [];
  public enemies: EnemyShip[] = [];
  public asteroids: Asteroid[] = [];
  public relay: AlliedRelay | null = null;
  public meteors: RogueMeteor[] = [];
  public ionFront: IonFront | null = null;
  public spires: HiveSpire[] = [];
  public projectiles: Projectile[] = [];
  public beams: BeamEffect[] = [];
  public particles: Particle[] = [];
  public floatingTexts: FloatingText[] = [];
  public draftPaths: Map<number, ActiveDraftPath> = new Map();

  public crystals: number;
  public time = 0;
  public currentWaveIndex = 0;
  public totalWaves: number;
  public waveRestTimer = 1.6;
  public waveBannerText = '';
  public waveBannerTimer = 0;
  public bossBannerText = '';
  public bossBannerTimer = 0;

  public selectedWarpShip: SupportShipType | null = null;
  public selectedShipId: number | null = null;
  public artilleryTargetingMode = false;
  public artilleryReticles: Array<{ x: number; y: number; life: number; maxLife: number; radius: number }> = [];
  private lastCalloutTime = -1;

  public screenShake = 0;
  public chromaticPulse = 0;
  public pendingShockwaves: ShockwaveEvent[] = [];
  public pendingSounds: SoundKind[] = [];

  public stats: BattleStats = {
    enemiesDestroyed: 0,
    shipsLost: 0,
    crystalsHarvested: 0,
    score: 0,
  };

  public finished = false;
  public result: BattleResult | null = null;
  public isDemoMode: boolean;

  private nextId = 1;
  private pendingSpawns: PendingSpawn[] = [];
  private endlessWaveNumber = 0;
  private demoTimer = 0;
  private meteorSpawnTimer = 2.5;

  constructor(
    mission: MissionDef,
    upgrades: UpgradeLevels,
    isDemoMode = false,
  ) {
    this.mission = mission;
    this.upgrades = upgrades;
    this.isDemoMode = isDemoMode;
    this.crystals = mission.startingCrystals;
    this.totalWaves = mission.isEndless ? 999 : mission.waves.length;

    const flagStats = getShipStats('flagship', upgrades);
    this.flagship = {
      x: 138,
      y: WORLD_HEIGHT * 0.5,
      hp: flagStats.hp,
      maxHp: flagStats.hp,
      radius: 44,
      blossomCharge: isDemoMode ? 55 : 0,
      blossomActiveTimer: 0,
      hitFlash: 0,
    };

    this.initOrbitalSlots(flagStats.warpSlots);
    this.initAsteroids(mission.asteroidCount, mission.asteroidRichness);
    this.initScenarioEntities();

    // Spawn starting fleet ships (already warped in)
    for (let i = 0; i < mission.startingShips.length && i < this.slots.length; i++) {
      this.spawnSupportShipInSlot(mission.startingShips[i], i, true);
    }

    if (mission.isEndless) {
      this.queueEndlessWave(1);
    } else if (mission.waves.length > 0) {
      this.queueWave(0);
    }
  }

  private initOrbitalSlots(count: number): void {
    // Semi-arc orbital positions around the Flagship
    const slotCoords: Vec2[] = [
      { x: 245, y: 240 },
      { x: 245, y: 480 },
      { x: 185, y: 145 },
      { x: 185, y: 575 },
      { x: 295, y: 360 },
      { x: 112, y: 230 },
    ];
    this.slots = [];
    for (let i = 0; i < count; i++) {
      const pos = slotCoords[i] ?? { x: 240, y: 160 + i * 75 };
      this.slots.push({ index: i, x: pos.x, y: pos.y, shipId: null });
    }
  }

  private initScenarioEntities(): void {
    const sys = this.mission.systemIndex;
    if (this.mission.scenario === 'relay_defense') {
      const hp = 420 + sys * 130;
      this.relay = {
        x: 540,
        y: WORLD_HEIGHT * 0.5,
        hp,
        maxHp: hp,
        radius: 30,
        incomeTimer: 5.0,
        hitFlash: 0,
        alive: true,
      };
    } else if (this.mission.scenario === 'ion_storm') {
      this.ionFront = {
        x: WORLD_WIDTH + 120,
        width: 190,
        speed: 78,
        active: false,
        cooldown: 3.5,
      };
    } else if (this.mission.scenario === 'hive_spires') {
      const count = sys === 0 ? 1 : 2;
      const ys = count === 1 ? [WORLD_HEIGHT * 0.5] : [215, WORLD_HEIGHT - 215];
      const hp = 520 + sys * 240;
      for (const y of ys) {
        this.spires.push({
          id: this.nextId++,
          x: 1030,
          y,
          hp,
          maxHp: hp,
          radius: 34,
          spawnTimer: 4.5,
          spawnType: sys >= 2 ? 'acid_bomber' : 'swarmer',
          hitFlash: 0,
        });
      }
    }
  }

  private initAsteroids(count: number, richness: number): void {
    this.asteroids = [];
    const sys = this.mission.systemIndex;
    for (let i = 0; i < count; i++) {
      let x = randRange(410, 880);
      let y = randRange(110, WORLD_HEIGHT - 110);
      for (let attempt = 0; attempt < 24; attempt++) {
        let cx: number;
        let cy: number;
        if (sys === 1) {
          // Proxima Drift: structured upper & lower mining belt lanes
          cx = randRange(430, 860);
          cy = i % 2 === 0 ? randRange(95, 225) : randRange(WORLD_HEIGHT - 225, WORLD_HEIGHT - 95);
        } else if (sys === 2) {
          // Obsidian Maw: crescent arc away from right singularity
          cx = randRange(420, 740);
          cy = randRange(125, WORLD_HEIGHT - 125);
        } else {
          cx = randRange(410, 880);
          cy = randRange(110, WORLD_HEIGHT - 110);
        }
        if (this.asteroids.every((a) => dist(a, { x: cx, y: cy }) >= 105)) {
          x = cx;
          y = cy;
          break;
        }
      }
      const radius = randRange(22, 34);
      const vertices: Vec2[] = [];
      const sides = 8;
      for (let s = 0; s < sides; s++) {
        const a = (s / sides) * Math.PI * 2;
        const r = radius * randRange(0.76, 1.15);
        vertices.push({ x: Math.cos(a) * r, y: Math.sin(a) * r });
      }
      this.asteroids.push({
        id: this.nextId++,
        x,
        y,
        radius,
        crystals: richness,
        maxCrystals: richness,
        rotation: randRange(0, Math.PI * 2),
        rotSpeed: randRange(-0.25, 0.25),
        vertices,
      });
    }
  }

  private spawnSupportShipInSlot(
    type: SupportShipType,
    slotIndex: number,
    instant = false,
  ): SupportShip | null {
    const slot = this.slots[slotIndex];
    if (!slot || slot.shipId !== null) return null;

    const stats = getShipStats(type, this.upgrades);
    const id = this.nextId++;
    const defaultPath = this.createDefaultPath(type, slot.x, slot.y);

    const ship: SupportShip = {
      id,
      type,
      slotIndex,
      x: slot.x,
      y: slot.y,
      hp: stats.hp,
      maxHp: stats.hp,
      radius: 26,
      warpProgress: instant ? 1 : 0,
      cooldown: instant ? 0.6 : 1.2,
      maxCooldown: stats.cooldown,
      flightPath: defaultPath,
      activeCraftCount: 0,
      hitFlash: 0,
      specialCooldown: 0,
    };

    slot.shipId = id;
    this.supportShips.push(ship);

    if (!instant) {
      this.emitSound('warp_in');
      this.emitShockwave(ship.x, ship.y, 0.025, 0.22);
      this.spawnRing(ship.x, ship.y, '#38d9f5', 14);
      this.spawnBurst(ship.x, ship.y, '#38d9f5', 18, 120);
    }

    return ship;
  }

  private createDefaultPath(type: SupportShipType, sx: number, sy: number): Vec2[] {
    if (type === 'artillery' || type === 'tesla') return [];
    if (type === 'mining_carrier') {
      const target = this.findNearestAsteroid(sx, sy);
      if (target) {
        return resamplePath([
          { x: sx, y: sy },
          { x: target.x, y: target.y },
        ]);
      }
      return [];
    }
    const targetX = sx + 135;
    const midY = clamp(sy + (sy < WORLD_HEIGHT * 0.5 ? 24 : -24), 120, WORLD_HEIGHT - 120);
    return resamplePath([
      { x: sx, y: sy },
      { x: (sx + targetX) * 0.5, y: midY },
      { x: targetX, y: midY },
    ]);
  }

  public canWarpShip(type: SupportShipType): boolean {
    const cost = SHIP_CATALOG[type].crystalCost;
    const hasOpenSlot = this.slots.some((s) => s.shipId === null);
    return this.crystals >= cost && hasOpenSlot;
  }

  public warpShipIntoSlot(type: SupportShipType, slotIndex?: number): boolean {
    const cost = SHIP_CATALOG[type].crystalCost;
    if (this.crystals < cost) return false;

    const targetSlot =
      slotIndex !== undefined
        ? this.slots[slotIndex]
        : this.slots.find((s) => s.shipId === null);

    if (!targetSlot || targetSlot.shipId !== null) return false;

    this.crystals -= cost;
    this.spawnSupportShipInSlot(type, targetSlot.index, false);
    this.selectedWarpShip = null;
    this.selectedShipId = null;
    return true;
  }

  public scuttleSupportShip(shipId: number): number {
    const idx = this.supportShips.findIndex((s) => s.id === shipId);
    if (idx === -1) return 0;
    const ship = this.supportShips[idx];
    const refund = Math.round(SHIP_CATALOG[ship.type].crystalCost * 0.5);
    this.supportShips.splice(idx, 1);

    const slot = this.slots[ship.slotIndex];
    if (slot) slot.shipId = null;

    // Recall strike craft belonging to this carrier
    this.strikeCraft = this.strikeCraft.filter((c) => c.carrierId !== ship.id);
    if (this.selectedShipId === shipId) this.selectedShipId = null;

    this.crystals += refund;
    this.emitSound('crystal');
    this.spawnRing(ship.x, ship.y, '#c084fc', 34);
    this.floatingTexts.push({
      x: ship.x,
      y: ship.y - 22,
      text: `+${refund}`,
      color: '#d8b4fe',
      life: 1.0,
      maxLife: 1.0,
    });
    return refund;
  }

  public getSelectedSupportShip(): SupportShip | null {
    if (this.selectedShipId === null) return null;
    return this.supportShips.find((s) => s.id === this.selectedShipId) ?? null;
  }

  public getUsedSlotCount(): number {
    return this.slots.filter((s) => s.shipId !== null).length;
  }

  public getReadyArtilleryCount(): number {
    return this.supportShips.filter(
      (s) => s.type === 'artillery' && s.warpProgress >= 1 && s.cooldown <= 0,
    ).length;
  }

  public getTotalArtilleryCount(): number {
    return this.supportShips.filter((s) => s.type === 'artillery').length;
  }

  public triggerDeathBlossom(): boolean {
    if (this.flagship.blossomCharge < 100 || this.finished) return false;

    const flagStats = getShipStats('flagship', this.upgrades);
    this.flagship.blossomCharge = 0;
    this.flagship.blossomActiveTimer = 1.1;
    this.emitSound('blossom');
    this.emitShockwave(this.flagship.x, this.flagship.y, 0.055, 0.65);
    this.screenShake = Math.max(this.screenShake, 14);

    // Vaporize all interceptable enemy projectiles
    this.projectiles = this.projectiles.filter((p) => {
      if (p.team === 'enemy') {
        this.spawnBurst(p.x, p.y, '#f0a500', 4, 80);
        return false;
      }
      return true;
    });

    // Fire glowing beams to every active enemy + radial cosmetic beams
    const enemiesSnapshot = [...this.enemies];
    for (const enemy of enemiesSnapshot) {
      this.beams.push({
        x1: this.flagship.x,
        y1: this.flagship.y,
        x2: enemy.x,
        y2: enemy.y,
        color: '#facc15',
        width: 4.5,
        life: 0.55,
        maxLife: 0.55,
      });
      this.damageEnemy(enemy, flagStats.blossomDamage, 'death_blossom');
    }

    // Radial golden rays for cinematic punch
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      this.beams.push({
        x1: this.flagship.x,
        y1: this.flagship.y,
        x2: this.flagship.x + Math.cos(a) * 900,
        y2: this.flagship.y + Math.sin(a) * 900,
        color: '#f0a500',
        width: 2.2,
        life: 0.42,
        maxLife: 0.42,
      });
    }

    this.spawnRing(this.flagship.x, this.flagship.y, '#facc15', 38);
    return true;
  }

  public fireArtilleryAt(worldPos: Vec2): boolean {
    const readyShip = this.supportShips.find(
      (s) => s.type === 'artillery' && s.warpProgress >= 1 && s.cooldown <= 0,
    );
    if (!readyShip) return false;

    const stats = getShipStats('artillery', this.upgrades);
    readyShip.cooldown = stats.cooldown;
    const travelTime = clamp(dist(readyShip, worldPos) / 560, 0.45, 1.35);
    const vx = (worldPos.x - readyShip.x) / travelTime;
    const vy = (worldPos.y - readyShip.y) / travelTime;

    this.projectiles.push({
      id: this.nextId++,
      team: 'player',
      kind: 'artillery_shell',
      x: readyShip.x,
      y: readyShip.y,
      vx,
      vy,
      damage: stats.craftDamage,
      radius: 7,
      life: travelTime,
      maxLife: travelTime,
      targetX: worldPos.x,
      targetY: worldPos.y,
      splashRadius: stats.splashRadius,
      color: '#fb923c',
    });

    this.artilleryReticles.push({
      x: worldPos.x,
      y: worldPos.y,
      life: travelTime,
      maxLife: travelTime,
      radius: stats.splashRadius,
    });

    this.emitSound('artillery_fire');
    this.spawnBurst(readyShip.x + 14, readyShip.y, '#fb923c', 8, 90);
    return true;
  }

  public triggerTeslaBurst(ship: SupportShip): boolean {
    if (ship.type !== 'tesla' || ship.warpProgress < 1 || ship.specialCooldown > 0) {
      return false;
    }
    const stats = getShipStats('tesla', this.upgrades);
    ship.specialCooldown = 8.0;
    this.emitSound('tesla');
    this.emitShockwave(ship.x, ship.y, 0.03, 0.3);
    this.spawnRing(ship.x, ship.y, '#60a5fa', 24);

    // Zap all enemy projectiles within 1.4x range and damage nearby enemies
    const empRange = stats.range * 1.45;
    this.projectiles = this.projectiles.filter((p) => {
      if (p.team === 'enemy' && dist(ship, p) <= empRange) {
        this.beams.push({
          x1: ship.x,
          y1: ship.y,
          x2: p.x,
          y2: p.y,
          color: '#93c5fd',
          width: 2,
          life: 0.25,
          maxLife: 0.25,
          jagged: true,
        });
        return false;
      }
      return true;
    });

    for (const enemy of [...this.enemies]) {
      if (dist(ship, enemy) <= empRange) {
        this.beams.push({
          x1: ship.x,
          y1: ship.y,
          x2: enemy.x,
          y2: enemy.y,
          color: '#60a5fa',
          width: 3,
          life: 0.3,
          maxLife: 0.3,
          jagged: true,
        });
        this.damageEnemy(enemy, stats.craftDamage * 2.2, 'tesla_arc');
      }
    }
    return true;
  }

  // --- Pointer Interactions ---

  public handlePointerDown(pointerId: number, worldPos: Vec2): void {
    if (this.finished || this.isDemoMode) return;

    // 1. If a warp ship is selected, tapping near an empty orbital slot warps it in
    if (this.selectedWarpShip) {
      const slot = this.slots.find(
        (s) => s.shipId === null && dist(s, worldPos) <= 46,
      );
      if (slot) {
        this.warpShipIntoSlot(this.selectedWarpShip, slot.index);
        return;
      }
    }

    // 2. Tap Flagship to fire Death Blossom when charged
    if (
      this.flagship.blossomCharge >= 100 &&
      dist(this.flagship, worldPos) <= this.flagship.radius + 16
    ) {
      this.triggerDeathBlossom();
      return;
    }

    // 3. Check if pointer grabbed a Carrier (or its flight path endpoint)
    const carrier = this.findDraggableCarrierNear(worldPos);
    if (carrier) {
      this.selectedShipId = carrier.id;
      this.draftPaths.set(pointerId, {
        pointerId,
        carrierId: carrier.id,
        shipType: carrier.type,
        points: [{ x: carrier.x, y: carrier.y }, { ...worldPos }],
      });
      return;
    }

    // 4. Tap Tesla Cruiser for EMP Burst (or select it)
    const tesla = this.supportShips.find(
      (s) =>
        s.type === 'tesla' &&
        s.warpProgress >= 1 &&
        dist(s, worldPos) <= s.radius + 18,
    );
    if (tesla) {
      this.selectedShipId = tesla.id;
      if (tesla.specialCooldown <= 0) {
        this.triggerTeslaBurst(tesla);
      }
      return;
    }

    // 4b. Tap Artillery Gunship directly to select it (for Scuttle/inspection)
    const tappedArtillery = this.supportShips.find(
      (s) =>
        s.type === 'artillery' &&
        s.warpProgress >= 1 &&
        dist(s, worldPos) <= s.radius + 16,
    );
    if (tappedArtillery) {
      this.selectedShipId = tappedArtillery.id;
      return;
    }

    this.selectedShipId = null;

    // 5. Tap anywhere else to fire ready Artillery Gunship
    if (this.hasReadyArtillery()) {
      this.fireArtilleryAt(worldPos);
    }
  }

  public handlePointerMove(pointerId: number, worldPos: Vec2): void {
    const draft = this.draftPaths.get(pointerId);
    if (!draft) return;
    const last = draft.points[draft.points.length - 1];
    if (dist(last, worldPos) >= 10) {
      draft.points.push({ ...worldPos });
    }
  }

  public handlePointerUp(pointerId: number, worldPos: Vec2): void {
    const draft = this.draftPaths.get(pointerId);
    if (!draft) return;
    this.draftPaths.delete(pointerId);

    const carrier = this.supportShips.find((s) => s.id === draft.carrierId);
    if (!carrier) return;

    if (draft.points.length >= 2) {
      draft.points.push({ ...worldPos });
      const resampled = resamplePath(draft.points, 22, 56);
      if (resampled.length >= 2) {
        carrier.flightPath = resampled;
        // Redirect existing craft onto the nearest forward waypoint of the new path
        // so downrange fighters cut directly toward the new destination instead of
        // backtracking to the carrier.
        for (const craft of this.strikeCraft) {
          if (craft.carrierId === carrier.id && craft.state !== 'return') {
            craft.path = resampled;
            let bestIdx = resampled.length - 1;
            let bestD2 = Infinity;
            for (let i = 1; i < resampled.length; i++) {
              const d2 = distSq(craft, resampled[i]);
              if (d2 < bestD2) {
                bestD2 = d2;
                bestIdx = i;
              }
            }
            craft.pathIndex = Math.min(bestIdx + 1, resampled.length - 1);
            craft.pathDir = 1;
            if (craft.type === 'miner') {
              craft.state = 'mine_to';
            } else {
              craft.state = 'follow';
            }
          }
        }
      }
    }
  }

  private findDraggableCarrierNear(worldPos: Vec2): SupportShip | null {
    // Direct touch on carrier (generous 44px+ hit target)
    let best: SupportShip | null = null;
    let bestDist = 48;
    for (const ship of this.supportShips) {
      if (ship.type === 'artillery' || ship.type === 'tesla') continue;
      if (ship.warpProgress < 1) continue;
      const d = dist(ship, worldPos);
      if (d < bestDist) {
        bestDist = d;
        best = ship;
      }
    }
    if (best) return best;

    // Also allow grabbing the glowing endpoint beacon of a carrier's path
    for (const ship of this.supportShips) {
      if (ship.type === 'artillery' || ship.type === 'tesla') continue;
      if (ship.warpProgress < 1 || ship.flightPath.length < 2) continue;
      const end = ship.flightPath[ship.flightPath.length - 1];
      if (dist(end, worldPos) <= 34) {
        return ship;
      }
    }
    return null;
  }

  public hasReadyArtillery(): boolean {
    return this.supportShips.some(
      (s) => s.type === 'artillery' && s.warpProgress >= 1 && s.cooldown <= 0,
    );
  }

  public getActiveBoss(): EnemyShip | null {
    return this.enemies.find((e) => e.isBoss) ?? null;
  }

  // --- Wave Director ---

  private queueWave(index: number): void {
    const wave: WaveDef | undefined = this.mission.waves[index];
    if (!wave) return;
    this.currentWaveIndex = index;
    this.waveBannerText =
      wave.label ?? `WAVE ${index + 1} / ${this.mission.waves.length}`;
    this.waveBannerTimer = 2.6;
    this.emitSound('wave');

    for (const g of wave.groups) {
      for (let i = 0; i < g.count; i++) {
        this.pendingSpawns.push({
          timeRemaining: g.delay + i * g.interval,
          type: g.type,
          edge: g.edge,
        });
      }
    }
  }

  private queueEndlessWave(waveNum: number): void {
    this.endlessWaveNumber = waveNum;
    this.currentWaveIndex = waveNum - 1;
    this.waveBannerText = `ENDLESS WAVE ${waveNum}`;
    this.waveBannerTimer = 2.6;
    this.emitSound('wave');

    const sys = this.mission.systemIndex;
    const swarmerCount = 5 + waveNum * 2 + sys * 2;
    for (let i = 0; i < swarmerCount; i++) {
      this.pendingSpawns.push({
        timeRemaining: 0.4 + i * 0.42,
        type: 'swarmer',
        edge: i % 3 === 0 ? 'pincer' : 'right',
      });
    }

    if (waveNum >= 2) {
      const fighterCount = Math.min(12, 2 + waveNum);
      for (let i = 0; i < fighterCount; i++) {
        this.pendingSpawns.push({
          timeRemaining: 1.5 + i * 0.7,
          type: 'hive_fighter',
          edge: 'right',
        });
      }
    }

    if (waveNum >= 3) {
      const bomberCount = Math.min(8, Math.floor(waveNum * 0.8));
      for (let i = 0; i < bomberCount; i++) {
        this.pendingSpawns.push({
          timeRemaining: 2.2 + i * 1.1,
          type: 'acid_bomber',
          edge: i % 2 === 0 ? 'top_right' : 'bottom_right',
        });
      }
    }

    if (waveNum >= 4) {
      const stalkers = Math.min(6, Math.floor((waveNum - 2) * 0.7));
      for (let i = 0; i < stalkers; i++) {
        this.pendingSpawns.push({
          timeRemaining: 3.0 + i * 1.0,
          type: 'stalker',
          edge: 'pincer',
        });
      }
    }

    if (waveNum >= 5 && waveNum % 2 === 1) {
      this.pendingSpawns.push({
        timeRemaining: 3.5,
        type: waveNum >= 9 ? 'obsidian_dreadnought' : 'dreadnought',
        edge: 'right',
      });
    }

    if (waveNum % 3 === 0) {
      this.pendingSpawns.push({
        timeRemaining: 4.0,
        type: 'brood_carrier',
        edge: 'right',
      });
    }

    if (waveNum % 6 === 0) {
      const bossType: EnemyType =
        sys === 0 ? 'boss_overlord' : sys === 1 ? 'boss_leviathan' : 'boss_queen';
      this.pendingSpawns.push({
        timeRemaining: 5.0,
        type: bossType,
        edge: 'right',
      });
    }
  }

  private spawnEnemy(
    type: EnemyType,
    edge: 'right' | 'top_right' | 'bottom_right' | 'pincer',
    overridePos?: Vec2,
  ): EnemyShip {
    const spec = ENEMY_SPECS[type];
    let x = WORLD_WIDTH + spec.radius + 16;
    let y = randRange(90, WORLD_HEIGHT - 90);

    if (overridePos) {
      x = overridePos.x;
      y = overridePos.y;
    } else if (edge === 'top_right') {
      x = randRange(WORLD_WIDTH * 0.72, WORLD_WIDTH + 20);
      y = -spec.radius - 10;
    } else if (edge === 'bottom_right') {
      x = randRange(WORLD_WIDTH * 0.72, WORLD_WIDTH + 20);
      y = WORLD_HEIGHT + spec.radius + 10;
    } else if (edge === 'pincer') {
      const top = Math.random() < 0.5;
      x = randRange(WORLD_WIDTH * 0.65, WORLD_WIDTH + 20);
      y = top ? -spec.radius - 10 : WORLD_HEIGHT + spec.radius + 10;
    }

    // Scale HP slightly in Endless mode
    const endlessMult = this.mission.isEndless
      ? 1 + Math.max(0, this.endlessWaveNumber - 1) * 0.14
      : 1;

    const enemy: EnemyShip = {
      id: this.nextId++,
      type,
      armor: spec.armor,
      x,
      y,
      vx: -spec.speed,
      vy: 0,
      angle: Math.PI,
      hp: Math.round(spec.hp * endlessMult),
      maxHp: Math.round(spec.hp * endlessMult),
      radius: spec.radius,
      speed: spec.speed,
      damage: spec.damage,
      fireRange: spec.fireRange,
      fireCooldown: randRange(0.4, spec.fireRate),
      fireRate: spec.fireRate,
      crystalReward: spec.crystalReward,
      scoreReward: spec.scoreReward,
      hitFlash: 0,
      spawnTimer: 5.5,
      phase: 1,
      beamTelegraphTimer: 0,
      beamFireTimer: 0,
      beamAngle: Math.PI,
      targetY: randRange(120, WORLD_HEIGHT - 120),
      wobbleSeed: randRange(0, Math.PI * 2),
      isBoss: Boolean(spec.isBoss),
    };

    this.enemies.push(enemy);

    if (enemy.isBoss) {
      this.bossBannerText = `WARNING: ${spec.name.toUpperCase()} DETECTED`;
      this.bossBannerTimer = 3.5;
      this.screenShake = Math.max(this.screenShake, 8);
    }

    return enemy;
  }

  // --- Main Fixed-Timestep Update ---

  public update(dt: number): void {
    if (this.finished) {
      this.updateEffects(dt);
      return;
    }

    this.time += dt;
    if (this.waveBannerTimer > 0) this.waveBannerTimer = Math.max(0, this.waveBannerTimer - dt);
    if (this.bossBannerTimer > 0) this.bossBannerTimer = Math.max(0, this.bossBannerTimer - dt);
    if (this.flagship.hitFlash > 0) this.flagship.hitFlash = Math.max(0, this.flagship.hitFlash - dt);
    if (this.flagship.blossomActiveTimer > 0) {
      this.flagship.blossomActiveTimer = Math.max(0, this.flagship.blossomActiveTimer - dt);
    }

    // Very light passive Death Blossom trickle; doubled during active Ion Storm fronts
    const ionBonus = this.ionFront?.active ? 2.5 : 1;
    this.flagship.blossomCharge = Math.min(
      100,
      this.flagship.blossomCharge + dt * 0.35 * ionBonus,
    );

    // Demo AI for live title-screen skirmish
    if (this.isDemoMode) {
      this.updateDemoAi(dt);
    }

    this.updateSpawns(dt);
    this.updateAsteroids(dt);
    this.updateScenarioHazards(dt);
    this.updateSupportShips(dt);
    this.updateStrikeCraft(dt);
    this.updateEnemies(dt);
    this.updateProjectiles(dt);
    this.updateEffects(dt);
    this.checkEndConditions();
  }

  private updateDemoAi(dt: number): void {
    this.demoTimer += dt;
    // Keep flagship healthy in background attract mode
    if (this.flagship.hp < this.flagship.maxHp * 0.5) {
      this.flagship.hp = this.flagship.maxHp;
    }
    if (this.demoTimer > 2.4 && this.hasReadyArtillery() && this.enemies.length > 0) {
      const target = this.enemies[Math.floor(Math.random() * this.enemies.length)];
      this.fireArtilleryAt({ x: target.x, y: target.y });
      this.demoTimer = 0;
    }
    if (this.flagship.blossomCharge >= 100 && this.enemies.length >= 6) {
      this.triggerDeathBlossom();
    }
  }

  private updateSpawns(dt: number): void {
    for (let i = this.pendingSpawns.length - 1; i >= 0; i--) {
      this.pendingSpawns[i].timeRemaining -= dt;
      if (this.pendingSpawns[i].timeRemaining <= 0) {
        const s = this.pendingSpawns[i];
        this.pendingSpawns.splice(i, 1);
        this.spawnEnemy(s.type, s.edge);
      }
    }

    // Advance to next wave when current wave is cleared
    if (this.pendingSpawns.length === 0 && this.enemies.length === 0) {
      if (this.mission.isEndless) {
        this.waveRestTimer -= dt;
        if (this.waveRestTimer <= 0) {
          this.waveRestTimer = 2.6;
          this.queueEndlessWave(this.endlessWaveNumber + 1);
        }
      } else if (this.currentWaveIndex + 1 < this.mission.waves.length) {
        this.waveRestTimer -= dt;
        if (this.waveRestTimer <= 0) {
          this.waveRestTimer = this.mission.waves[this.currentWaveIndex].restAfter ?? 2.4;
          this.queueWave(this.currentWaveIndex + 1);
        }
      }
    }
  }

  private updateAsteroids(dt: number): void {
    for (const ast of this.asteroids) {
      ast.rotation += ast.rotSpeed * dt;
    }
    // Replenish a fresh asteroid if all are depleted during longer missions
    if (this.asteroids.every((a) => a.crystals <= 0) && this.asteroids.length > 0) {
      const target = this.asteroids[Math.floor(Math.random() * this.asteroids.length)];
      target.crystals = Math.round(this.mission.asteroidRichness * 0.7);
      target.maxCrystals = target.crystals;
      this.spawnRing(target.x, target.y, '#c084fc', 16);
    }
  }

  private updateScenarioHazards(dt: number): void {
    // 1. Allied Relay income
    if (this.relay && this.relay.alive) {
      if (this.relay.hitFlash > 0) this.relay.hitFlash = Math.max(0, this.relay.hitFlash - dt);
      this.relay.incomeTimer -= dt;
      if (this.relay.incomeTimer <= 0) {
        this.relay.incomeTimer = 5.0;
        this.crystals += 6;
        this.stats.crystalsHarvested += 6;
        this.floatingTexts.push({
          x: this.relay.x,
          y: this.relay.y - 34,
          text: '+6 RELAY',
          color: '#38d9f5',
          life: 1.0,
          maxLife: 1.0,
        });
      }
    }

    // 2. Meteor Storm spawning & collisions
    if (this.mission.scenario === 'meteor_storm') {
      this.meteorSpawnTimer -= dt;
      if (this.meteorSpawnTimer <= 0 && this.meteors.length < 4) {
        this.meteorSpawnTimer = randRange(3.6, 5.4);
        const fromTop = Math.random() < 0.5;
        const radius = randRange(18, 25);
        const vertices: Vec2[] = [];
        for (let s = 0; s < 7; s++) {
          const a = (s / 7) * Math.PI * 2;
          const r = radius * randRange(0.74, 1.18);
          vertices.push({ x: Math.cos(a) * r, y: Math.sin(a) * r });
        }
        this.meteors.push({
          id: this.nextId++,
          x: randRange(460, WORLD_WIDTH - 80),
          y: fromTop ? -radius - 10 : WORLD_HEIGHT + radius + 10,
          vx: randRange(-85, -35),
          vy: fromTop ? randRange(72, 115) : randRange(-115, -72),
          radius,
          hp: 80,
          maxHp: 80,
          rotation: randRange(0, Math.PI * 2),
          rotSpeed: randRange(-1.4, 1.4),
          vertices,
        });
      }

      for (let i = this.meteors.length - 1; i >= 0; i--) {
        const m = this.meteors[i];
        m.x += m.vx * dt;
        m.y += m.vy * dt;
        m.rotation += m.rotSpeed * dt;

        if (m.x < -60 || m.y < -80 || m.y > WORLD_HEIGHT + 80) {
          this.meteors.splice(i, 1);
          continue;
        }

        // Collide with strike craft
        for (let ci = this.strikeCraft.length - 1; ci >= 0; ci--) {
          const c = this.strikeCraft[ci];
          if (distSq(m, c) <= (m.radius + c.radius) ** 2) {
            c.hp -= 20;
            this.spawnBurst(c.x, c.y, '#fb923c', 6, 90);
            if (c.hp <= 0) this.strikeCraft.splice(ci, 1);
            m.hp -= 20;
          }
        }
        // Collide with enemies
        for (const e of [...this.enemies]) {
          if (!e.isBoss && distSq(m, e) <= (m.radius + e.radius) ** 2) {
            this.damageEnemy(e, 28, 'artillery_shell');
            m.hp -= 24;
          }
        }
        if (m.hp <= 0) {
          this.shatterMeteor(m, i);
        }
      }
    }

    // 3. Ion Storm sweeping front
    if (this.ionFront) {
      if (this.ionFront.active) {
        this.ionFront.x -= this.ionFront.speed * dt;
        if (this.ionFront.x + this.ionFront.width < -40) {
          this.ionFront.active = false;
          this.ionFront.cooldown = 7.0;
        }
      } else {
        this.ionFront.cooldown -= dt;
        if (this.ionFront.cooldown <= 0) {
          this.ionFront.active = true;
          this.ionFront.x = WORLD_WIDTH + 40;
          this.waveBannerText = 'ION FRONT — BLOSSOM CHARGE 2.5x';
          this.waveBannerTimer = 2.2;
        }
      }
    }

    // 4. Destructible Hive Bio-Spires
    for (const spire of this.spires) {
      if (spire.hitFlash > 0) spire.hitFlash = Math.max(0, spire.hitFlash - dt);
      spire.spawnTimer -= dt;
      if (spire.spawnTimer <= 0 && this.enemies.length < 40) {
        spire.spawnTimer = 7.8;
        this.spawnEnemy(spire.spawnType, 'right', { x: spire.x - 24, y: spire.y - 16 });
        this.spawnEnemy('swarmer', 'right', { x: spire.x - 24, y: spire.y + 16 });
      }
    }
  }

  private shatterMeteor(m: RogueMeteor, index: number): void {
    this.meteors.splice(index, 1);
    this.crystals += 12;
    this.stats.crystalsHarvested += 12;
    this.emitSound('explosion_small');
    this.spawnBurst(m.x, m.y, '#c084fc', 12, 120);
    this.floatingTexts.push({
      x: m.x,
      y: m.y - 10,
      text: '+12',
      color: '#d8b4fe',
      life: 0.9,
      maxLife: 0.9,
    });
  }

  public damageSpire(spire: HiveSpire, rawDamage: number, weapon: WeaponKind): void {
    const mult = getDamageMultiplier(weapon, 'heavy');
    spire.hp -= rawDamage * mult;
    spire.hitFlash = 0.12;
    if (spire.hp <= 0) {
      const idx = this.spires.findIndex((s) => s.id === spire.id);
      if (idx === -1) return;
      this.spires.splice(idx, 1);
      this.crystals += 25;
      this.stats.score += 350;
      this.emitSound('explosion_large');
      this.emitShockwave(spire.x, spire.y, 0.04, 0.4);
      this.screenShake = Math.max(this.screenShake, 10);
      this.spawnBurst(spire.x, spire.y, '#fb7185', 28, 190);
      this.spawnRing(spire.x, spire.y, '#fb7185', 52);
    }
  }

  private isInsideIonFront(x: number): boolean {
    if (!this.ionFront || !this.ionFront.active) return false;
    return x >= this.ionFront.x && x <= this.ionFront.x + this.ionFront.width;
  }

  private updateSupportShips(dt: number): void {
    for (const ship of this.supportShips) {
      if (ship.hitFlash > 0) ship.hitFlash = Math.max(0, ship.hitFlash - dt);
      if (ship.specialCooldown > 0) {
        ship.specialCooldown = Math.max(0, ship.specialCooldown - dt);
      }

      if (ship.warpProgress < 1) {
        ship.warpProgress = Math.min(1, ship.warpProgress + dt * 1.45);
        continue;
      }

      const stats = getShipStats(ship.type, this.upgrades);
      ship.maxCooldown = stats.cooldown;
      ship.cooldown = Math.max(0, ship.cooldown - dt);

      if (ship.type === 'tesla') {
        if (ship.cooldown <= 0) {
          this.fireTeslaAuto(ship, stats.range, stats.craftDamage, stats.maxCraft);
          ship.cooldown = stats.cooldown;
        }
        continue;
      }

      if (ship.type === 'artillery') continue;

      // Carrier launch logic
      const currentCount = this.strikeCraft.filter((c) => c.carrierId === ship.id).length;
      ship.activeCraftCount = currentCount;
      if (currentCount < stats.maxCraft && ship.cooldown <= 0) {
        this.launchStrikeCraft(ship);
        ship.cooldown = stats.cooldown;
      }
    }
  }

  private fireTeslaAuto(
    ship: SupportShip,
    range: number,
    damage: number,
    maxChains: number,
  ): void {
    // Priority 1: intercept incoming enemy projectiles
    const threatProj = this.projectiles.find(
      (p) => p.team === 'enemy' && p.interceptable !== false && dist(ship, p) <= range,
    );
    if (threatProj) {
      this.beams.push({
        x1: ship.x,
        y1: ship.y,
        x2: threatProj.x,
        y2: threatProj.y,
        color: '#93c5fd',
        width: 2.2,
        life: 0.18,
        maxLife: 0.18,
        jagged: true,
      });
      this.spawnBurst(threatProj.x, threatProj.y, '#93c5fd', 4, 70);
      this.projectiles = this.projectiles.filter((p) => p.id !== threatProj.id);
      this.emitSound('tesla');
      return;
    }

    // Priority 2: chain lightning into nearby enemies
    const nearby = this.enemies
      .filter((e) => dist(ship, e) <= range)
      .sort((a, b) => distSq(ship, a) - distSq(ship, b));

    if (nearby.length === 0) return;

    let prevX = ship.x;
    let prevY = ship.y;
    const hitIds = new Set<number>();
    let currentTarget: EnemyShip | undefined = nearby[0];

    for (let hop = 0; hop < maxChains && currentTarget; hop++) {
      hitIds.add(currentTarget.id);
      this.beams.push({
        x1: prevX,
        y1: prevY,
        x2: currentTarget.x,
        y2: currentTarget.y,
        color: '#60a5fa',
        width: 2.6 - hop * 0.3,
        life: 0.22,
        maxLife: 0.22,
        jagged: true,
      });
      prevX = currentTarget.x;
      prevY = currentTarget.y;
      const targetRef: EnemyShip = currentTarget;
      this.damageEnemy(targetRef, damage * Math.pow(0.82, hop), 'tesla_arc');

      currentTarget = this.enemies
        .filter((e) => !hitIds.has(e.id) && dist(targetRef, e) <= 135)
        .sort((a, b) => distSq(targetRef, a) - distSq(targetRef, b))[0];
    }

    this.emitSound('tesla');
  }

  private launchStrikeCraft(carrier: SupportShip): void {
    const stats = getShipStats(carrier.type, this.upgrades);
    const craftType: StrikeCraftType =
      carrier.type === 'fighter_carrier'
        ? 'fighter'
        : carrier.type === 'interceptor_carrier'
          ? 'interceptor'
          : carrier.type === 'bomber_carrier'
            ? 'bomber'
            : 'miner';

    const path =
      carrier.flightPath.length >= 2
        ? carrier.flightPath
        : this.createDefaultPath(carrier.type, carrier.x, carrier.y);

    const craft: StrikeCraft = {
      id: this.nextId++,
      type: craftType,
      carrierId: carrier.id,
      x: carrier.x + randRange(-8, 12),
      y: carrier.y + randRange(-10, 10),
      vx: stats.craftSpeed * 0.6,
      vy: 0,
      angle: 0,
      hp: stats.craftHp,
      maxHp: stats.craftHp,
      radius: craftType === 'bomber' ? 11 : 8,
      speed: stats.craftSpeed,
      damage: stats.craftDamage,
      fireRange: stats.range,
      fireCooldown: 0.2,
      fireRate: craftType === 'interceptor' ? 0.38 : craftType === 'bomber' ? 1.25 : 0.52,
      path,
      pathIndex: Math.min(1, path.length - 1),
      pathDir: 1,
      state: craftType === 'miner' ? 'mine_to' : 'follow',
      targetId: null,
      cargo: 0,
      maxCargo: stats.harvestAmount,
      mineTimer: 0,
      patrolAngle: randRange(0, Math.PI * 2),
      lifeTimer: 0,
      trail: [],
    };

    this.strikeCraft.push(craft);
  }

  private updateStrikeCraft(dt: number): void {
    for (let i = this.strikeCraft.length - 1; i >= 0; i--) {
      const c = this.strikeCraft[i];
      c.lifeTimer += dt;
      c.fireCooldown = Math.max(0, c.fireCooldown - dt);

      // Update motion ribbon trail
      if (Math.floor(c.lifeTimer * 60) % 2 === 0) {
        c.trail.push({ x: c.x, y: c.y });
        if (c.trail.length > 9) c.trail.shift();
      }

      if (c.type === 'miner') {
        this.updateMiner(c, dt);
        continue;
      }

      // Combat craft steering & targeting
      const target = this.pickStrikeCraftTarget(c);
      const spireTarget = !target ? this.pickSpireTarget(c) : null;
      let desiredAngle = c.angle;

      if (target && dist(c, target) <= c.fireRange * 1.65) {
        c.state = 'engage';
        c.targetId = target.id;
        const d = dist(c, target);
        const aimAngle = angleBetween(c, target);
        // Orbit slightly if too close so craft don't stack on top of targets
        desiredAngle = d < c.fireRange * 0.55 ? aimAngle + 1.15 : aimAngle;

        if (d <= c.fireRange && c.fireCooldown <= 0) {
          this.fireStrikeCraftWeapon(c, target);
          c.fireCooldown = c.fireRate;
        }
      } else if (spireTarget && dist(c, spireTarget) <= c.fireRange * 1.8) {
        c.state = 'engage';
        const d = dist(c, spireTarget);
        const aimAngle = angleBetween(c, spireTarget);
        desiredAngle = d < c.fireRange * 0.65 ? aimAngle + 1.1 : aimAngle;
        if (d <= c.fireRange + spireTarget.radius && c.fireCooldown <= 0) {
          this.fireStrikeCraftAtPoint(c, spireTarget.x, spireTarget.y);
          c.fireCooldown = c.fireRate;
        }
      } else if (c.path.length >= 2) {
        c.state = 'follow';
        const wp = c.path[c.pathIndex] ?? c.path[c.path.length - 1];
        if (dist(c, wp) < 28) {
          const isClosedLoop =
            c.path.length >= 6 &&
            dist(c.path[0], c.path[c.path.length - 1]) <= 64;

          if (isClosedLoop) {
            c.pathIndex = (c.pathIndex + 1) % c.path.length;
          } else {
            const nextIdx = c.pathIndex + c.pathDir;
            if (nextIdx >= c.path.length) {
              c.pathDir = -1;
              c.pathIndex = Math.max(0, c.path.length - 2);
            } else if (nextIdx < 0) {
              c.pathDir = 1;
              c.pathIndex = Math.min(1, c.path.length - 1);
            } else {
              c.pathIndex = nextIdx;
            }
          }
        }
        const activeWp = c.path[c.pathIndex] ?? c.path[c.path.length - 1];
        desiredAngle = angleBetween(c, activeWp);
      } else {
        c.patrolAngle += dt * 1.8;
        desiredAngle = c.patrolAngle;
      }

      // Subtle boids separation from sibling craft
      let sepX = 0;
      let sepY = 0;
      for (const other of this.strikeCraft) {
        if (other.id === c.id) continue;
        const dx = c.x - other.x;
        const dy = c.y - other.y;
        const d2 = dx * dx + dy * dy;
        if (d2 > 0.1 && d2 < 22 * 22) {
          const inv = 1 / Math.sqrt(d2);
          sepX += dx * inv;
          sepY += dy * inv;
        }
      }

      const turnRate = c.type === 'bomber' ? 3.8 : 6.4;
      const ionSlow = this.isInsideIonFront(c.x) ? 0.78 : 1;
      c.angle = rotateToward(c.angle, desiredAngle, turnRate * dt);
      c.vx = Math.cos(c.angle) * c.speed * ionSlow + sepX * 42;
      c.vy = Math.sin(c.angle) * c.speed * ionSlow + sepY * 42;
      c.x = clamp(c.x + c.vx * dt, 24, WORLD_WIDTH - 24);
      c.y = clamp(c.y + c.vy * dt, 24, WORLD_HEIGHT - 24);
    }
  }

  private updateMiner(c: StrikeCraft, dt: number): void {
    const carrier = this.supportShips.find((s) => s.id === c.carrierId);
    const homeX = carrier ? carrier.x : this.flagship.x;
    const homeY = carrier ? carrier.y : this.flagship.y;

    if (c.state === 'return') {
      const aim = angleBetween(c, { x: homeX, y: homeY });
      c.angle = rotateToward(c.angle, aim, 5.2 * dt);
      c.x += Math.cos(c.angle) * c.speed * dt;
      c.y += Math.sin(c.angle) * c.speed * dt;

      if (dist(c, { x: homeX, y: homeY }) <= 36) {
        if (c.cargo > 0) {
          this.crystals += c.cargo;
          this.stats.crystalsHarvested += c.cargo;
          this.floatingTexts.push({
            x: homeX,
            y: homeY - 24,
            text: `+${c.cargo}`,
            color: '#d8b4fe',
            life: 1.0,
            maxLife: 1.0,
          });
          this.emitSound('crystal');
          c.cargo = 0;
        }
        c.state = 'mine_to';
      }
      return;
    }

    // Pick asteroid closest to end of miner's drawn path (or closest to miner)
    const anchor =
      c.path.length >= 2 ? c.path[c.path.length - 1] : { x: c.x, y: c.y };
    const asteroid = this.findNearestAsteroid(anchor.x, anchor.y);
    if (!asteroid) {
      c.state = 'return';
      return;
    }

    const d = dist(c, asteroid);
    if (d <= asteroid.radius + 22) {
      c.state = 'mining';
      c.angle = angleBetween(c, asteroid);
      c.mineTimer += dt;
      // Visual mining beam
      if (Math.floor(this.time * 15) % 3 === 0) {
        this.beams.push({
          x1: c.x,
          y1: c.y,
          x2: asteroid.x,
          y2: asteroid.y,
          color: '#c084fc',
          width: 2.2,
          life: 0.14,
          maxLife: 0.14,
        });
      }
      if (c.mineTimer >= 1.55) {
        c.mineTimer = 0;
        const extracted = Math.min(c.maxCargo, asteroid.crystals);
        asteroid.crystals -= extracted;
        c.cargo = extracted;
        this.spawnBurst(asteroid.x, asteroid.y, '#c084fc', 6, 65);
        c.state = 'return';
      }
    } else {
      c.state = 'mine_to';
      const aim = angleBetween(c, asteroid);
      c.angle = rotateToward(c.angle, aim, 5.0 * dt);
      c.x += Math.cos(c.angle) * c.speed * dt;
      c.y += Math.sin(c.angle) * c.speed * dt;
    }
  }

  private findNearestAsteroid(x: number, y: number): Asteroid | null {
    let best: Asteroid | null = null;
    let bestD = Infinity;
    for (const a of this.asteroids) {
      if (a.crystals <= 0) continue;
      const d = dist({ x, y }, a);
      if (d < bestD) {
        bestD = d;
        best = a;
      }
    }
    return best;
  }

  private pickStrikeCraftTarget(c: StrikeCraft): EnemyShip | null {
    let best: EnemyShip | null = null;
    let bestScore = Infinity;

    for (const e of this.enemies) {
      const d = dist(c, e);
      if (d > c.fireRange * 2.1) continue;

      // Tactical preference by craft class
      let weight = 1;
      if (c.type === 'interceptor' && e.armor === 'air') weight = 0.45;
      else if (c.type === 'bomber' && (e.armor === 'heavy' || e.armor === 'boss')) weight = 0.35;
      else if (c.type === 'fighter' && e.armor === 'light') weight = 0.65;

      const score = d * weight;
      if (score < bestScore) {
        bestScore = score;
        best = e;
      }
    }
    return best;
  }

  private pickSpireTarget(c: StrikeCraft): HiveSpire | null {
    let best: HiveSpire | null = null;
    let bestD = c.fireRange * 1.9;
    for (const s of this.spires) {
      const d = dist(c, s);
      if (d < bestD) {
        bestD = d;
        best = s;
      }
    }
    return best;
  }

  private fireStrikeCraftAtPoint(c: StrikeCraft, tx: number, ty: number): void {
    const angle = angleBetween(c, { x: tx, y: ty });
    const kind: WeaponKind =
      c.type === 'fighter'
        ? 'fighter_laser'
        : c.type === 'interceptor'
          ? 'interceptor_pulse'
          : 'bomber_torpedo';
    const speed = c.type === 'bomber' ? 310 : c.type === 'interceptor' ? 540 : 480;
    const color =
      c.type === 'fighter'
        ? '#38d9f5'
        : c.type === 'interceptor'
          ? '#34d399'
          : '#facc15';
    this.projectiles.push({
      id: this.nextId++,
      team: 'player',
      kind,
      x: c.x + Math.cos(angle) * 10,
      y: c.y + Math.sin(angle) * 10,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      damage: c.damage,
      radius: c.type === 'bomber' ? 5.5 : 3.2,
      life: 1.4,
      maxLife: 1.4,
      splashRadius: c.type === 'bomber' ? 28 : 0,
      color,
    });
    this.emitSound(c.type === 'bomber' ? 'torpedo' : 'laser');
  }

  private fireStrikeCraftWeapon(c: StrikeCraft, target: EnemyShip): void {
    const angle = angleBetween(c, target);
    const kind: WeaponKind =
      c.type === 'fighter'
        ? 'fighter_laser'
        : c.type === 'interceptor'
          ? 'interceptor_pulse'
          : 'bomber_torpedo';

    const speed = c.type === 'bomber' ? 310 : c.type === 'interceptor' ? 540 : 480;
    const color =
      c.type === 'fighter'
        ? '#38d9f5'
        : c.type === 'interceptor'
          ? '#34d399'
          : '#facc15';

    this.projectiles.push({
      id: this.nextId++,
      team: 'player',
      kind,
      x: c.x + Math.cos(angle) * 10,
      y: c.y + Math.sin(angle) * 10,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      damage: c.damage,
      radius: c.type === 'bomber' ? 5.5 : 3.2,
      life: 1.4,
      maxLife: 1.4,
      targetId: c.type === 'bomber' ? target.id : null,
      splashRadius: c.type === 'bomber' ? 28 : 0,
      color,
    });

    this.emitSound(
      c.type === 'fighter'
        ? 'laser'
        : c.type === 'interceptor'
          ? 'interceptor'
          : 'torpedo',
    );
  }

  private updateEnemies(dt: number): void {
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      if (e.hitFlash > 0) e.hitFlash = Math.max(0, e.hitFlash - dt);

      if (e.isBoss) {
        updateBossBehavior(e, dt, this.flagship.x, this.flagship.y, {
          spawnAdd: (type, x, y) => this.spawnEnemy(type, 'right', { x, y }),
          fireSpread: (x, y, baseAngle, count, spread, speed, dmg, color) => {
            for (let k = 0; k < count; k++) {
              const offset =
                count === 1 ? 0 : ((k / (count - 1)) - 0.5) * spread;
              const a = baseAngle + offset;
              this.projectiles.push({
                id: this.nextId++,
                team: 'enemy',
                kind: 'enemy_plasma',
                x,
                y,
                vx: Math.cos(a) * speed,
                vy: Math.sin(a) * speed,
                damage: dmg,
                radius: 5,
                life: 4.5,
                maxLife: 4.5,
                interceptable: true,
                color,
              });
            }
          },
          fireThermalBeam: (x, y, angle, dmg) => {
            const endX = x + Math.cos(angle) * 1150;
            const endY = y + Math.sin(angle) * 1150;
            this.beams.push({
              x1: x,
              y1: y,
              x2: endX,
              y2: endY,
              color: '#f43f5e',
              width: 16,
              life: 0.75,
              maxLife: 0.75,
            });
            this.screenShake = Math.max(this.screenShake, 10);
            this.emitSound('explosion_large');

            // Check beam collision against Flagship and Support Ships
            if (
              pointToSegmentDistSq(this.flagship, { x, y }, { x: endX, y: endY }) <=
              (this.flagship.radius + 12) ** 2
            ) {
              this.damageFlagship(dmg);
            }
            for (const s of [...this.supportShips]) {
              if (
                pointToSegmentDistSq(s, { x, y }, { x: endX, y: endY }) <=
                (s.radius + 10) ** 2
              ) {
                this.damageSupportShip(s, dmg * 0.9);
              }
            }
          },
          announcePhase: (label) => {
            this.bossBannerText = label;
            this.bossBannerTimer = 3.0;
          },
        });
        continue;
      }

      // Brood Carrier spawns swarmers periodically
      if (e.type === 'brood_carrier') {
        e.spawnTimer -= dt;
        if (e.spawnTimer <= 0 && this.enemies.length < 45) {
          e.spawnTimer = 6.2;
          this.spawnEnemy('swarmer', 'right', { x: e.x - 16, y: e.y - 18 });
          this.spawnEnemy('swarmer', 'right', { x: e.x - 16, y: e.y + 18 });
        }
      }

      // Pick target: Acid Bombers & Dreadnoughts target support ships/flagship;
      // Swarmers/Hive Fighters engage nearby strike craft or press toward flagship.
      const target = this.pickEnemyTarget(e);
      const d = dist(e, target.pos);
      const aimAngle = angleBetween(e, target.pos);

      e.wobbleSeed += dt * 3.1;
      const weave =
        e.type === 'stalker'
          ? Math.sin(e.wobbleSeed * 1.4) * 0.55
          : e.type === 'swarmer'
            ? Math.sin(e.wobbleSeed) * 0.25
            : 0;

      if (d > e.fireRange * 0.88) {
        e.angle = rotateToward(e.angle, aimAngle + weave, 4.2 * dt);
        e.vx = Math.cos(e.angle) * e.speed;
        e.vy = Math.sin(e.angle) * e.speed;
        e.x += e.vx * dt;
        e.y = clamp(e.y + e.vy * dt, 30, WORLD_HEIGHT - 30);
      } else {
        // Hold range and strafe gently
        e.angle = rotateToward(e.angle, aimAngle, 4.5 * dt);
        e.y = clamp(e.y + Math.sin(e.wobbleSeed) * 18 * dt, 35, WORLD_HEIGHT - 35);
      }

      e.fireCooldown -= dt;
      if (d <= e.fireRange && e.fireCooldown <= 0) {
        e.fireCooldown = e.fireRate;
        const projKind: WeaponKind =
          e.type === 'acid_bomber'
            ? 'enemy_acid'
            : e.armor === 'heavy'
              ? 'enemy_plasma'
              : 'enemy_spit';
        const projSpeed = e.type === 'acid_bomber' ? 210 : e.armor === 'heavy' ? 240 : 300;
        const projColor =
          e.type === 'acid_bomber'
            ? '#a3e635'
            : e.armor === 'heavy'
              ? '#fb7185'
              : '#f43f5e';

        this.projectiles.push({
          id: this.nextId++,
          team: 'enemy',
          kind: projKind,
          x: e.x + Math.cos(aimAngle) * e.radius,
          y: e.y + Math.sin(aimAngle) * e.radius,
          vx: Math.cos(aimAngle) * projSpeed,
          vy: Math.sin(aimAngle) * projSpeed,
          damage: e.damage,
          radius: e.armor === 'heavy' ? 5.5 : 3.5,
          life: 2.6,
          maxLife: 2.6,
          interceptable: true,
          color: projColor,
        });
      }
    }
  }

  private pickEnemyTarget(e: EnemyShip): { pos: Vec2; kind: 'craft' | 'ship' | 'relay' | 'flagship' } {
    // Acid bombers and heavies prioritize support carriers, relay, or flagship
    if (e.type !== 'acid_bomber' && e.armor !== 'heavy') {
      let nearestCraft: StrikeCraft | null = null;
      let bestD = 175;
      for (const c of this.strikeCraft) {
        const d = dist(e, c);
        if (d < bestD) {
          bestD = d;
          nearestCraft = c;
        }
      }
      if (nearestCraft) return { pos: nearestCraft, kind: 'craft' };
    }

    // Prioritize forward Allied Relay when closer than carriers
    if (this.relay && this.relay.alive && dist(e, this.relay) < 340) {
      return { pos: this.relay, kind: 'relay' };
    }

    // Nearest support ship if closer than flagship
    let nearestShip: SupportShip | null = null;
    let bestShipD = dist(e, this.flagship);
    for (const s of this.supportShips) {
      const d = dist(e, s);
      if (d < bestShipD * 0.92) {
        bestShipD = d;
        nearestShip = s;
      }
    }
    if (nearestShip) return { pos: nearestShip, kind: 'ship' };

    return { pos: this.flagship, kind: 'flagship' };
  }

  private updateProjectiles(dt: number): void {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.life -= dt;

      // Gentle homing for bomber torpedoes
      if (p.kind === 'bomber_torpedo' && p.targetId) {
        const t = this.enemies.find((e) => e.id === p.targetId);
        if (t) {
          const desired = angleBetween(p, t);
          const speed = Math.hypot(p.vx, p.vy);
          const cur = Math.atan2(p.vy, p.vx);
          const next = rotateToward(cur, desired, 3.8 * dt);
          p.vx = Math.cos(next) * speed;
          p.vy = Math.sin(next) * speed;
        }
      }

      p.x += p.vx * dt;
      p.y += p.vy * dt;

      // Artillery shells detonate when timer expires
      if (p.kind === 'artillery_shell') {
        if (p.life <= 0) {
          const splash = p.splashRadius ?? 90;
          this.detonateArtillery(p.targetX ?? p.x, p.targetY ?? p.y, splash, p.damage);
          this.projectiles.splice(i, 1);
        }
        continue;
      }

      if (
        p.life <= 0 ||
        p.x < -40 ||
        p.x > WORLD_WIDTH + 40 ||
        p.y < -40 ||
        p.y > WORLD_HEIGHT + 40
      ) {
        this.projectiles.splice(i, 1);
        continue;
      }

      if (p.team === 'player') {
        let hit = false;
        for (const e of [...this.enemies]) {
          if (distSq(p, e) <= (p.radius + e.radius) ** 2) {
            this.damageEnemy(e, p.damage, p.kind);
            if (p.splashRadius && p.splashRadius > 0) {
              for (const other of [...this.enemies]) {
                if (other.id !== e.id && dist(p, other) <= p.splashRadius) {
                  this.damageEnemy(other, p.damage * 0.45, p.kind);
                }
              }
              this.spawnRing(p.x, p.y, p.color, p.splashRadius * 0.5);
            } else {
              this.spawnBurst(p.x, p.y, p.color, 4, 80);
            }
            hit = true;
            break;
          }
        }
        // Player projectiles vs Hive Spires
        if (!hit) {
          for (const spire of [...this.spires]) {
            if (distSq(p, spire) <= (p.radius + spire.radius) ** 2) {
              this.damageSpire(spire, p.damage, p.kind);
              this.spawnBurst(p.x, p.y, p.color, 5, 85);
              hit = true;
              break;
            }
          }
        }
        // Player projectiles vs Rogue Meteors
        if (!hit) {
          for (let mi = this.meteors.length - 1; mi >= 0; mi--) {
            const m = this.meteors[mi];
            if (distSq(p, m) <= (p.radius + m.radius) ** 2) {
              m.hp -= p.damage;
              this.spawnBurst(p.x, p.y, '#c084fc', 4, 70);
              if (m.hp <= 0) this.shatterMeteor(m, mi);
              hit = true;
              break;
            }
          }
        }
        if (hit) this.projectiles.splice(i, 1);
      } else {
        // Enemy projectile vs player units
        let hit = false;

        // Check strike craft first
        for (let ci = this.strikeCraft.length - 1; ci >= 0; ci--) {
          const c = this.strikeCraft[ci];
          if (distSq(p, c) <= (p.radius + c.radius) ** 2) {
            c.hp -= p.damage;
            this.spawnBurst(p.x, p.y, p.color, 3, 60);
            if (c.hp <= 0) {
              this.spawnBurst(c.x, c.y, '#38d9f5', 10, 110);
              this.strikeCraft.splice(ci, 1);
            }
            hit = true;
            break;
          }
        }

        // Check Allied Relay
        if (
          !hit &&
          this.relay &&
          this.relay.alive &&
          distSq(p, this.relay) <= (p.radius + this.relay.radius) ** 2
        ) {
          this.relay.hp = Math.max(0, this.relay.hp - p.damage);
          this.relay.hitFlash = 0.16;
          this.spawnBurst(p.x, p.y, '#38d9f5', 5, 80);
          if (this.relay.hp <= 0) {
            this.relay.alive = false;
            this.emitSound('explosion_large');
            this.emitShockwave(this.relay.x, this.relay.y, 0.035, 0.32);
            this.spawnBurst(this.relay.x, this.relay.y, '#38d9f5', 24, 170);
            this.waveBannerText = 'ORBITAL RELAY LOST';
            this.waveBannerTimer = 2.4;
          }
          hit = true;
        }

        // Check support ships
        if (!hit) {
          for (const s of [...this.supportShips]) {
            if (distSq(p, s) <= (p.radius + s.radius) ** 2) {
              this.damageSupportShip(s, p.damage);
              hit = true;
              break;
            }
          }
        }

        // Check flagship
        if (!hit && distSq(p, this.flagship) <= (p.radius + this.flagship.radius) ** 2) {
          this.damageFlagship(p.damage);
          hit = true;
        }

        if (hit) this.projectiles.splice(i, 1);
      }
    }
  }

  private detonateArtillery(x: number, y: number, radius: number, damage: number): void {
    this.emitSound('artillery_hit');
    this.emitShockwave(x, y, 0.032, 0.28);
    this.screenShake = Math.max(this.screenShake, 7);
    this.spawnRing(x, y, '#fb923c', radius * 0.9);
    this.spawnBurst(x, y, '#fb923c', 22, 185);
    this.spawnBurst(x, y, '#fef08a', 10, 110);

    for (const e of [...this.enemies]) {
      const d = dist({ x, y }, e);
      if (d <= radius + e.radius) {
        const falloff = clamp(1 - (d / (radius + e.radius)) * 0.45, 0.55, 1);
        this.damageEnemy(e, damage * falloff, 'artillery_shell');
      }
    }
    for (const spire of [...this.spires]) {
      const d = dist({ x, y }, spire);
      if (d <= radius + spire.radius) {
        this.damageSpire(spire, damage, 'artillery_shell');
      }
    }
    for (let mi = this.meteors.length - 1; mi >= 0; mi--) {
      const m = this.meteors[mi];
      if (dist({ x, y }, m) <= radius + m.radius) {
        m.hp -= damage;
        if (m.hp <= 0) this.shatterMeteor(m, mi);
      }
    }
  }

  public damageEnemy(enemy: EnemyShip, rawDamage: number, weapon: WeaponKind): void {
    const mult = getDamageMultiplier(weapon, enemy.armor);
    enemy.hp -= rawDamage * mult;
    enemy.hitFlash = 0.1;

    // Throttled armor-resistance / counter-crit micro-callouts so rock-paper-scissors is self-teaching
    if (
      weapon !== 'death_blossom' &&
      this.time - this.lastCalloutTime >= 0.38 &&
      this.floatingTexts.length < 12
    ) {
      if (mult <= 0.45) {
        this.lastCalloutTime = this.time;
        this.floatingTexts.push({
          x: enemy.x,
          y: enemy.y - enemy.radius - 10,
          text: 'RESIST',
          color: '#94a3b8',
          life: 0.65,
          maxLife: 0.65,
        });
      } else if (mult >= 1.8) {
        this.lastCalloutTime = this.time;
        this.floatingTexts.push({
          x: enemy.x,
          y: enemy.y - enemy.radius - 10,
          text: 'CRIT',
          color: '#facc15',
          life: 0.65,
          maxLife: 0.65,
        });
      }
    }

    if (enemy.hp <= 0) {
      const idx = this.enemies.findIndex((e) => e.id === enemy.id);
      if (idx === -1) return;
      this.enemies.splice(idx, 1);

      this.stats.enemiesDestroyed++;
      this.stats.score += enemy.scoreReward;
      this.crystals += enemy.crystalReward;
      if (weapon !== 'death_blossom') {
        this.flagship.blossomCharge = Math.min(
          100,
          this.flagship.blossomCharge + (enemy.isBoss ? 22 : enemy.armor === 'heavy' ? 6 : 2.2),
        );
      }

      const large = enemy.armor === 'heavy' || enemy.isBoss;
      this.emitSound(large ? 'explosion_large' : 'explosion_small');
      this.spawnBurst(
        enemy.x,
        enemy.y,
        enemy.isBoss ? '#f43f5e' : '#fb7185',
        large ? 32 : 12,
        large ? 220 : 120,
      );
      this.spawnRing(enemy.x, enemy.y, '#fb7185', enemy.radius * 1.8);
      if (large) {
        this.emitShockwave(enemy.x, enemy.y, enemy.isBoss ? 0.05 : 0.03, enemy.isBoss ? 0.55 : 0.3);
        this.screenShake = Math.max(this.screenShake, enemy.isBoss ? 15 : 8);
      }
    }
  }

  private damageSupportShip(ship: SupportShip, damage: number): void {
    ship.hp -= damage;
    ship.hitFlash = 0.14;
    this.spawnBurst(ship.x, ship.y, '#fb923c', 5, 80);

    if (ship.hp <= 0) {
      const idx = this.supportShips.findIndex((s) => s.id === ship.id);
      if (idx !== -1) this.supportShips.splice(idx, 1);
      const slot = this.slots[ship.slotIndex];
      if (slot) slot.shipId = null;
      this.stats.shipsLost++;
      this.emitSound('explosion_large');
      this.emitShockwave(ship.x, ship.y, 0.03, 0.28);
      this.screenShake = Math.max(this.screenShake, 8);
      this.spawnBurst(ship.x, ship.y, '#f0a500', 26, 170);
      this.spawnRing(ship.x, ship.y, '#f0a500', 44);
    }
  }

  private damageFlagship(damage: number): void {
    this.flagship.hp = Math.max(0, this.flagship.hp - damage);
    this.flagship.hitFlash = 0.2;
    this.chromaticPulse = Math.max(this.chromaticPulse, 0.85);
    this.screenShake = Math.max(this.screenShake, 6);
    this.emitSound('hit_flagship');
    this.spawnBurst(this.flagship.x + 18, this.flagship.y, '#f43f5e', 8, 100);
  }

  private updateEffects(dt: number): void {
    this.screenShake = Math.max(0, this.screenShake - dt * 28);
    this.chromaticPulse = Math.max(0, this.chromaticPulse - dt * 2.4);

    for (let i = this.beams.length - 1; i >= 0; i--) {
      this.beams[i].life -= dt;
      if (this.beams[i].life <= 0) this.beams.splice(i, 1);
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.96;
      p.vy *= 0.96;
    }

    for (let i = this.artilleryReticles.length - 1; i >= 0; i--) {
      this.artilleryReticles[i].life -= dt;
      if (this.artilleryReticles[i].life <= 0) this.artilleryReticles.splice(i, 1);
    }

    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const f = this.floatingTexts[i];
      f.life -= dt;
      f.y -= 28 * dt;
      if (f.life <= 0) this.floatingTexts.splice(i, 1);
    }
  }

  private checkEndConditions(): void {
    if (this.isDemoMode || this.finished) return;

    if (this.flagship.hp <= 0) {
      this.finished = true;
      this.emitSound('defeat');
      this.emitShockwave(this.flagship.x, this.flagship.y, 0.06, 0.7);
      this.spawnBurst(this.flagship.x, this.flagship.y, '#f43f5e', 48, 260);
      this.result = {
        missionId: this.mission.id,
        victory: false,
        stars: 0,
        creditsEarned: this.mission.isEndless
          ? Math.round(this.endlessWaveNumber * 35 + this.stats.enemiesDestroyed * 2)
          : Math.round(this.mission.creditReward * 0.25),
        enemiesDestroyed: this.stats.enemiesDestroyed,
        wavesCleared: this.mission.isEndless
          ? Math.max(0, this.endlessWaveNumber - 1)
          : this.currentWaveIndex,
        flagshipHpPct: 0,
        shipsLost: this.stats.shipsLost,
        isEndless: Boolean(this.mission.isEndless),
        score: this.stats.score,
      };
      return;
    }

    if (
      !this.mission.isEndless &&
      this.currentWaveIndex === this.mission.waves.length - 1 &&
      this.pendingSpawns.length === 0 &&
      this.enemies.length === 0 &&
      this.spires.length === 0
    ) {
      this.finished = true;
      this.emitSound('victory');
      const hpPct = Math.round((this.flagship.hp / this.flagship.maxHp) * 100);
      const stars: 1 | 2 | 3 =
        hpPct >= 80 && this.stats.shipsLost === 0
          ? 3
          : hpPct >= 50
            ? 2
            : 1;
      const starBonus = stars === 3 ? 1.35 : stars === 2 ? 1.15 : 1.0;

      this.result = {
        missionId: this.mission.id,
        victory: true,
        stars,
        creditsEarned: Math.round(this.mission.creditReward * starBonus),
        enemiesDestroyed: this.stats.enemiesDestroyed,
        wavesCleared: this.mission.waves.length,
        flagshipHpPct: hpPct,
        shipsLost: this.stats.shipsLost,
        unlockedShip: this.mission.unlocksShip,
        isEndless: false,
        score: this.stats.score,
      };
    }
  }

  private spawnBurst(x: number, y: number, color: string, count: number, maxSpeed: number): void {
    if (this.particles.length > 420) return;
    for (let i = 0; i < count; i++) {
      const a = randRange(0, Math.PI * 2);
      const spd = randRange(maxSpeed * 0.25, maxSpeed);
      const life = randRange(0.22, 0.62);
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        size: randRange(1.8, 4.4),
        color,
        life,
        maxLife: life,
        kind: 'spark',
      });
    }
  }

  private spawnRing(x: number, y: number, color: string, radius: number): void {
    this.particles.push({
      x,
      y,
      vx: 0,
      vy: 0,
      size: radius,
      color,
      life: 0.42,
      maxLife: 0.42,
      kind: 'ring',
    });
  }

  private emitShockwave(worldX: number, worldY: number, strength: number, radius: number): void {
    this.pendingShockwaves.push({
      x: worldX / WORLD_WIDTH,
      y: worldY / WORLD_HEIGHT,
      strength,
      radius,
    });
  }

  private emitSound(kind: SoundKind): void {
    if (this.pendingSounds.length < 12) {
      this.pendingSounds.push(kind);
    }
  }
}
