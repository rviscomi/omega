import { DEFAULT_UPGRADES, SHIP_CATALOG, getUpgradeCost } from '../game/balance';
import {
  BattleResult,
  SupportShipType,
  UpgradeLevels,
  UpgradeableShipType,
} from '../game/types';

export interface SaveSettings {
  sfxEnabled: boolean;
  ambientEnabled: boolean;
  webglFxEnabled: boolean;
  reducedMotionOverride: boolean;
}

export interface SaveState {
  version: 1;
  credits: number;
  highestUnlockedMission: number; // 1..18
  missionStars: Record<number, 1 | 2 | 3>;
  unlockedShips: SupportShipType[];
  upgrades: UpgradeLevels;
  endlessBestWave: Record<number, number>; // keyed by systemIndex 0..2
  endlessBestScore: Record<number, number>;
  settings: SaveSettings;
}

const STORAGE_KEY = 'omega_save_v1';

export function createDefaultSave(): SaveState {
  return {
    version: 1,
    credits: 80,
    highestUnlockedMission: 1,
    missionStars: {},
    unlockedShips: ['fighter_carrier', 'mining_carrier'],
    upgrades: { ...DEFAULT_UPGRADES },
    endlessBestWave: { 0: 0, 1: 0, 2: 0 },
    endlessBestScore: { 0: 0, 1: 0, 2: 0 },
    settings: {
      sfxEnabled: true,
      ambientEnabled: false,
      webglFxEnabled: true,
      reducedMotionOverride: false,
    },
  };
}

export class SaveStore {
  private state: SaveState;

  constructor(private readonly storage?: Pick<Storage, 'getItem' | 'setItem'>) {
    this.state = this.load();
  }

  private getStorage(): Pick<Storage, 'getItem' | 'setItem'> | null {
    if (this.storage) return this.storage;
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
    return null;
  }

  public getState(): SaveState {
    return this.state;
  }

  private load(): SaveState {
    const store = this.getStorage();
    if (!store) return createDefaultSave();
    try {
      const raw = store.getItem(STORAGE_KEY);
      if (!raw) return createDefaultSave();
      return this.validateAndMigrate(JSON.parse(raw));
    } catch {
      return createDefaultSave();
    }
  }

  public save(): void {
    const store = this.getStorage();
    if (!store) return;
    try {
      store.setItem(STORAGE_KEY, JSON.stringify(this.state));
    } catch {
      // Ignore quota errors in private browsing
    }
  }

  private validateAndMigrate(parsed: unknown): SaveState {
    const base = createDefaultSave();
    if (!parsed || typeof parsed !== 'object') return base;
    const obj = parsed as Partial<SaveState>;

    return {
      version: 1,
      credits: typeof obj.credits === 'number' && obj.credits >= 0 ? Math.floor(obj.credits) : base.credits,
      highestUnlockedMission:
        typeof obj.highestUnlockedMission === 'number'
          ? Math.max(1, Math.min(18, Math.floor(obj.highestUnlockedMission)))
          : base.highestUnlockedMission,
      missionStars:
        obj.missionStars && typeof obj.missionStars === 'object'
          ? { ...obj.missionStars }
          : {},
      unlockedShips:
        Array.isArray(obj.unlockedShips) && obj.unlockedShips.length > 0
          ? Array.from(new Set(['fighter_carrier', 'mining_carrier', ...obj.unlockedShips])) as SupportShipType[]
          : base.unlockedShips,
      upgrades: {
        ...base.upgrades,
        ...(obj.upgrades ?? {}),
      },
      endlessBestWave: {
        ...base.endlessBestWave,
        ...(obj.endlessBestWave ?? {}),
      },
      endlessBestScore: {
        ...base.endlessBestScore,
        ...(obj.endlessBestScore ?? {}),
      },
      settings: {
        ...base.settings,
        ...(obj.settings ?? {}),
      },
    };
  }

  public recordBattleResult(result: BattleResult, systemIndex: 0 | 1 | 2): number {
    let awarded = Math.max(0, result.creditsEarned);

    if (result.isEndless) {
      this.state.endlessBestWave[systemIndex] = Math.max(
        this.state.endlessBestWave[systemIndex] ?? 0,
        result.wavesCleared,
      );
      this.state.endlessBestScore[systemIndex] = Math.max(
        this.state.endlessBestScore[systemIndex] ?? 0,
        result.score,
      );
    } else if (result.victory) {
      const prevStars = this.state.missionStars[result.missionId] ?? 0;
      if (prevStars > 0) {
        // Replay diminishing returns: 40% base payout, or 75% if improving star rating
        awarded = Math.round(awarded * (result.stars > prevStars ? 0.75 : 0.4));
      }
      if (result.stars > prevStars) {
        this.state.missionStars[result.missionId] = result.stars as 1 | 2 | 3;
      }
      if (result.missionId >= this.state.highestUnlockedMission && result.missionId < 18) {
        this.state.highestUnlockedMission = result.missionId + 1;
      }
      if (
        result.unlockedShip &&
        !this.state.unlockedShips.includes(result.unlockedShip)
      ) {
        this.state.unlockedShips.push(result.unlockedShip);
      }
    }

    this.state.credits += awarded;
    this.save();
    return awarded;
  }

  public purchaseUpgrade(type: UpgradeableShipType): boolean {
    const currentTier = this.state.upgrades[type] ?? 1;
    const maxTier = SHIP_CATALOG[type].maxTier;
    if (currentTier >= maxTier) return false;
    const cost = getUpgradeCost(type, currentTier);
    if (this.state.credits < cost) return false;

    this.state.credits -= cost;
    this.state.upgrades[type] = currentTier + 1;
    this.save();
    return true;
  }

  public updateSettings(patch: Partial<SaveSettings>): void {
    this.state.settings = { ...this.state.settings, ...patch };
    this.save();
  }

  public exportJson(): string {
    return JSON.stringify(this.state, null, 2);
  }

  public importJson(raw: string): boolean {
    try {
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return false;
      this.state = this.validateAndMigrate(parsed);
      this.save();
      return true;
    } catch {
      return false;
    }
  }

  public reset(): void {
    this.state = createDefaultSave();
    this.save();
  }

  public isEndlessUnlocked(systemIndex: 0 | 1 | 2): boolean {
    const bossMissionId = (systemIndex + 1) * 6;
    return Boolean(this.state.missionStars[bossMissionId]);
  }

  public getTotalStars(): number {
    return Object.values(this.state.missionStars).reduce((a, b) => a + b, 0);
  }
}
