import { SynthAudio } from '../audio/synthAudio';
import {
  CAMPAIGN_MISSIONS,
  SCENARIO_META,
  STAR_SYSTEMS,
  createEndlessMission,
} from '../campaign/missions';
import { SaveStore } from '../campaign/saveStore';
import {
  SHIP_CATALOG,
  SUPPORT_SHIP_ORDER,
  getShipStats,
  getUpgradeCost,
} from '../game/balance';
import { BattleSimulation } from '../game/simulation';
import {
  BattleResult,
  MissionDef,
  SupportShipType,
  UpgradeableShipType,
} from '../game/types';
import { drawSupportShip } from '../render/sprites';
import { ICONS, shipIcon } from './icons';

export type ScreenName = 'title' | 'starmap' | 'hangar' | 'battle';

export interface AppCallbacks {
  onStartMission: (mission: MissionDef) => void;
  onExitToTitle: () => void;
  onTogglePause: () => boolean;
  onSetPaused: (paused: boolean) => void;
  onToggleSpeed: () => 1 | 2;
  onSettingsChanged: () => void;
  getSimulation: () => BattleSimulation;
  isPaused: () => boolean;
  getSpeed: () => number;
}

export class OmegaApp {
  public screen: ScreenName = 'title';
  private selectedSystem: 0 | 1 | 2 = 0;
  private selectedMissionId = 1;
  private selectedHangarShip: UpgradeableShipType = 'flagship';
  private settingsDialog: HTMLDialogElement | null = null;
  private debriefDialog: HTMLDialogElement | null = null;
  private lastAnnouncedBanner = '';
  private debriefShownForSim: BattleSimulation | null = null;
  private pausedBySettings = false;

  // Cached HUD refs for 60fps updates without re-rendering DOM
  private hudRefs: {
    hullFill: HTMLElement | null;
    hullText: HTMLElement | null;
    crystalsText: HTMLElement | null;
    waveText: HTMLElement | null;
    slotsText: HTMLElement | null;
    artilleryPill: HTMLElement | null;
    artilleryText: HTMLElement | null;
    scuttleBtn: HTMLButtonElement | null;
    bossWrap: HTMLElement | null;
    bossName: HTMLElement | null;
    bossFill: HTMLElement | null;
    banner: HTMLElement | null;
    blossomBtn: HTMLButtonElement | null;
    blossomLabel: HTMLElement | null;
    hint: HTMLElement | null;
    warpButtons: Map<SupportShipType, HTMLButtonElement>;
  } = {
    hullFill: null,
    hullText: null,
    crystalsText: null,
    waveText: null,
    slotsText: null,
    artilleryPill: null,
    artilleryText: null,
    scuttleBtn: null,
    bossWrap: null,
    bossName: null,
    bossFill: null,
    banner: null,
    blossomBtn: null,
    blossomLabel: null,
    hint: null,
    warpButtons: new Map(),
  };

  constructor(
    private readonly root: HTMLElement,
    private readonly announcer: HTMLElement,
    private readonly saveStore: SaveStore,
    private readonly audio: SynthAudio,
    private readonly cb: AppCallbacks,
  ) {
    this.selectedMissionId = this.saveStore.getState().highestUnlockedMission;
    this.selectedSystem =
      (CAMPAIGN_MISSIONS.find((m) => m.id === this.selectedMissionId)?.systemIndex ?? 0) as
        | 0
        | 1
        | 2;

    this.createDialogs();
    this.renderCurrentScreen(false);
  }

  public navigate(next: ScreenName): void {
    this.audio.play('ui_click');
    this.screen = next;
    this.debriefShownForSim = null;

    const doRender = () => {
      this.renderCurrentScreen(true);
    };

    if (typeof document !== 'undefined' && 'startViewTransition' in document) {
      const vt = (
        document as Document & {
          startViewTransition: (cb: () => void) => { finished: Promise<void> };
        }
      ).startViewTransition(doRender);
      vt.finished.finally(() => this.focusPrimaryHeading());
    } else {
      doRender();
      this.focusPrimaryHeading();
    }
  }

  private focusPrimaryHeading(): void {
    const h = this.root.querySelector<HTMLElement>('[data-focus-heading]');
    h?.focus();
  }

  private announce(msg: string): void {
    if (!msg || msg === this.lastAnnouncedBanner) return;
    this.lastAnnouncedBanner = msg;
    this.announcer.textContent = msg;
  }

  private renderCurrentScreen(afterNav: boolean): void {
    if (this.screen === 'title') this.renderTitle();
    else if (this.screen === 'starmap') this.renderStarMap();
    else if (this.screen === 'hangar') this.renderHangar();
    else if (this.screen === 'battle') this.renderBattleHud();

    if (afterNav && !('startViewTransition' in document)) {
      this.focusPrimaryHeading();
    }
  }

  // ==================== TITLE SCREEN ====================
  private renderTitle(): void {
    const save = this.saveStore.getState();
    const totalStars = this.saveStore.getTotalStars();
    const hasProgress = save.highestUnlockedMission > 1 || totalStars > 0;

    this.root.innerHTML = `
      <section class="title-screen" aria-label="Aegis Omega">
        <div class="title-top-bar">
          <button type="button" class="btn btn--ghost btn--icon" id="btn-open-settings" aria-label="Open Settings">
            ${ICONS.settings}
          </button>
        </div>

        <div class="title-masthead">
          <h1 class="title-heading" data-focus-heading tabindex="-1">Aegis <span>Omega</span></h1>
          <p class="title-lead">
            Command humanity's last orbital fleet. Draw squadron flight paths, mine crystals to warp in carriers, call artillery strikes, and unleash Death Blossom against the Hive.
          </p>

          <div class="title-actions">
            <button type="button" class="btn btn--primary" id="btn-campaign">
              ${ICONS.play} ${hasProgress ? 'Continue Campaign' : 'Launch Campaign'}
            </button>
            <button type="button" class="btn" id="btn-hangar">
              ${ICONS.hangar} Fleet Hangar
            </button>
            <button type="button" class="btn btn--cyan" id="btn-quick-skirmish">
              ${ICONS.infinity} Endless Survival
            </button>
          </div>

          <div class="title-stats-strip">
            <span class="title-stat">${ICONS.starFilled} <span class="mono-num">${totalStars} / 54</span> Stars</span>
            <span class="title-stat">${ICONS.credits} <span class="mono-num">${save.credits}</span> Credits</span>
            <span class="title-stat">${ICONS.map} Sector <span class="mono-num">${save.highestUnlockedMission} / 18</span></span>
          </div>
        </div>
      </section>
    `;

    this.root.querySelector('#btn-campaign')?.addEventListener('click', () => {
      this.navigate('starmap');
    });
    this.root.querySelector('#btn-hangar')?.addEventListener('click', () => {
      this.navigate('hangar');
    });
    this.root.querySelector('#btn-quick-skirmish')?.addEventListener('click', () => {
      const mission = createEndlessMission(0);
      this.cb.onStartMission(mission);
      this.navigate('battle');
    });
    this.root.querySelector('#btn-open-settings')?.addEventListener('click', () => {
      this.openSettings();
    });
  }

  // ==================== GALACTIC STAR MAP ====================
  private renderStarMap(): void {
    const save = this.saveStore.getState();
    const systemMissions = CAMPAIGN_MISSIONS.filter(
      (m) => m.systemIndex === this.selectedSystem,
    );
    const activeMission =
      CAMPAIGN_MISSIONS.find((m) => m.id === this.selectedMissionId) ??
      systemMissions[0];
    const endlessUnlocked = this.saveStore.isEndlessUnlocked(this.selectedSystem);
    const bestWave = save.endlessBestWave[this.selectedSystem] ?? 0;

    const tabsHtml = STAR_SYSTEMS.map(
      (sys) => `
      <button
        type="button"
        class="system-tab"
        role="tab"
        aria-selected="${sys.index === this.selectedSystem ? 'true' : 'false'}"
        data-sys="${sys.index}"
      >
        ${sys.name}
      </button>
    `,
    ).join('');

    const nodesHtml = systemMissions
      .map((m) => {
        const unlocked = m.id <= save.highestUnlockedMission;
        const stars = save.missionStars[m.id] ?? 0;
        const selected = m.id === activeMission.id;
        const starsMarkup = [1, 2, 3]
          .map((n) => (n <= stars ? ICONS.starFilled : ICONS.starEmpty))
          .join('');
        const scenarioTag = m.isBossMission
          ? 'BOSS'
          : SCENARIO_META[m.scenario].short;
        return `
          <button
            type="button"
            class="mission-node ${selected ? 'mission-node--selected' : ''} ${m.isBossMission ? 'mission-node--boss' : ''}"
            data-mission-id="${m.id}"
            ${unlocked ? '' : 'disabled'}
          >
            <span class="mission-node__head">
              <span class="mono-num">${m.code}</span>
              <span class="scenario-chip ${m.isBossMission ? 'scenario-chip--boss' : ''}">${scenarioTag}</span>
            </span>
            <span class="mission-node__name">${m.name}</span>
            <span class="mission-node__foot">
              <span class="mission-node__stars" aria-label="${stars} of 3 stars">${starsMarkup}</span>
              ${!unlocked ? ICONS.lock : ''}
            </span>
          </button>
        `;
      })
      .join('');

    this.root.innerHTML = `
      <section class="operate-screen" aria-label="Galactic Star Map">
        <header class="operate-header">
          <div class="operate-header__left">
            <button type="button" class="btn btn--ghost" id="btn-map-back">
              ${ICONS.back} Bridge
            </button>
            <h1 class="operate-title" data-focus-heading tabindex="-1">Galactic Star Map</h1>
          </div>
          <div class="operate-header__right">
            <span class="resource-pill resource-pill--credits">
              ${ICONS.credits} <span class="mono-num">${save.credits}</span>
            </span>
            <button type="button" class="btn" id="btn-map-hangar">
              ${ICONS.hangar} Hangar
            </button>
            <button type="button" class="btn btn--ghost btn--icon" id="btn-map-settings" aria-label="Open Settings">
              ${ICONS.settings}
            </button>
          </div>
        </header>

        <div class="starmap-body">
          <div class="starmap-canvas-pane">
            <div class="system-tabs" role="tablist" aria-label="Star Systems">
              ${tabsHtml}
            </div>
            <div class="sector-route">
              ${nodesHtml}
            </div>
            <div class="endless-banner">
              <div>
                <strong>${STAR_SYSTEMS[this.selectedSystem].name} — Endless Survival</strong>
                <div style="font-size:0.86rem;color:var(--text-secondary)">
                  ${
                    endlessUnlocked
                      ? `Best Wave: <span class="mono-num">${bestWave}</span>`
                      : `Defeat the ${STAR_SYSTEMS[this.selectedSystem].name} Boss to unlock`
                  }
                </div>
              </div>
              <button
                type="button"
                class="btn btn--cyan"
                id="btn-launch-endless"
                ${endlessUnlocked ? '' : 'disabled'}
              >
                ${ICONS.infinity} Launch Endless
              </button>
            </div>
          </div>

          <aside class="starmap-briefing" aria-label="Mission Briefing">
            <h2 class="briefing-title">${activeMission.code}: ${activeMission.name}</h2>
            <p class="briefing-copy">${activeMission.briefing}</p>

            <div class="briefing-meta">
              <div class="briefing-meta__item">
                <span class="briefing-meta__label">Scenario</span>
                <span class="briefing-meta__val">${activeMission.isBossMission ? 'Boss Encounter' : SCENARIO_META[activeMission.scenario].label}</span>
              </div>
              <div class="briefing-meta__item">
                <span class="briefing-meta__label">Waves</span>
                <span class="briefing-meta__val mono-num">${activeMission.waves.length}</span>
              </div>
              <div class="briefing-meta__item">
                <span class="briefing-meta__label">Reward</span>
                <span class="briefing-meta__val mono-num">${activeMission.creditReward} CR</span>
              </div>
              <div class="briefing-meta__item">
                <span class="briefing-meta__label">Start Crystals</span>
                <span class="briefing-meta__val mono-num">${activeMission.startingCrystals}</span>
              </div>
              <div class="briefing-meta__item">
                <span class="briefing-meta__label">Unlock</span>
                <span class="briefing-meta__val">
                  ${activeMission.unlocksShip ? SHIP_CATALOG[activeMission.unlocksShip].shortName : activeMission.isBossMission ? 'Next System' : 'Credits'}
                </span>
              </div>
            </div>

            <button type="button" class="btn btn--primary" id="btn-launch-mission">
              ${ICONS.play} Deploy Fleet
            </button>
          </aside>
        </div>
      </section>
    `;

    this.root.querySelector('#btn-map-back')?.addEventListener('click', () => {
      this.cb.onExitToTitle();
      this.navigate('title');
    });
    this.root.querySelector('#btn-map-hangar')?.addEventListener('click', () => {
      this.navigate('hangar');
    });
    this.root.querySelector('#btn-map-settings')?.addEventListener('click', () => {
      this.openSettings();
    });

    this.root.querySelectorAll<HTMLButtonElement>('[data-sys]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const sys = Number(btn.dataset.sys) as 0 | 1 | 2;
        this.selectedSystem = sys;
        const firstInSys = CAMPAIGN_MISSIONS.find((m) => m.systemIndex === sys);
        if (firstInSys) this.selectedMissionId = firstInSys.id;
        this.audio.play('ui_click');
        this.renderStarMap();
      });
    });

    this.root.querySelectorAll<HTMLButtonElement>('[data-mission-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.selectedMissionId = Number(btn.dataset.missionId);
        this.audio.play('ui_click');
        this.renderStarMap();
      });
    });

    this.root.querySelector('#btn-launch-mission')?.addEventListener('click', () => {
      this.cb.onStartMission(activeMission);
      this.navigate('battle');
    });

    this.root.querySelector('#btn-launch-endless')?.addEventListener('click', () => {
      this.cb.onStartMission(createEndlessMission(this.selectedSystem));
      this.navigate('battle');
    });
  }

  // ==================== HANGAR & TECH TREE ====================
  private renderHangar(): void {
    const save = this.saveStore.getState();
    const allShips: UpgradeableShipType[] = ['flagship', ...SUPPORT_SHIP_ORDER];
    const meta = SHIP_CATALOG[this.selectedHangarShip];
    const unlocked =
      this.selectedHangarShip === 'flagship' ||
      save.unlockedShips.includes(this.selectedHangarShip);
    const tier = save.upgrades[this.selectedHangarShip] ?? 1;
    const isMax = tier >= meta.maxTier;
    const cost = getUpgradeCost(this.selectedHangarShip, tier);
    const canAfford = unlocked && !isMax && save.credits >= cost;
    const stats = getShipStats(this.selectedHangarShip, save.upgrades);

    const rosterHtml = allShips
      .map((type) => {
        const m = SHIP_CATALOG[type];
        const isUnlocked = type === 'flagship' || save.unlockedShips.includes(type);
        const t = save.upgrades[type] ?? 1;
        return `
          <button
            type="button"
            class="roster-item ${type === this.selectedHangarShip ? 'roster-item--active' : ''}"
            data-ship="${type}"
          >
            <span class="roster-item__left">
              <span style="color:${m.accentColor}">${shipIcon(type)}</span>
              <span>
                <span class="roster-item__name" style="display:block">${m.name}</span>
                <span class="roster-item__tier">${isUnlocked ? `Tier ${t} / ${m.maxTier}` : 'Locked'}</span>
              </span>
            </span>
            ${isUnlocked ? '' : ICONS.lock}
          </button>
        `;
      })
      .join('');

    const pipsHtml = Array.from({ length: meta.maxTier }, (_, i) => {
      return `<span class="tier-pip ${i < tier ? 'tier-pip--filled' : ''}"></span>`;
    }).join('');

    const nextStats =
      !isMax
        ? getShipStats(this.selectedHangarShip, {
            ...save.upgrades,
            [this.selectedHangarShip]: tier + 1,
          })
        : null;
    const statCells = this.buildStatCells(this.selectedHangarShip, stats, nextStats);

    this.root.innerHTML = `
      <section class="operate-screen" aria-label="Fleet Hangar">
        <header class="operate-header">
          <div class="operate-header__left">
            <button type="button" class="btn btn--ghost" id="btn-hangar-back">
              ${ICONS.back} Star Map
            </button>
            <h1 class="operate-title" data-focus-heading tabindex="-1">Fleet Hangar & Tech Tree</h1>
          </div>
          <div class="operate-header__right">
            <span class="resource-pill resource-pill--credits">
              ${ICONS.credits} <span class="mono-num">${save.credits}</span> Credits
            </span>
          </div>
        </header>

        <div class="hangar-body">
          <nav class="hangar-roster" aria-label="Fleet Vessels">
            ${rosterHtml}
          </nav>

          <div class="hangar-detail">
            <div class="hangar-detail__top">
              <canvas id="hangar-preview" class="ship-preview-box" width="280" height="220" aria-hidden="true"></canvas>
              <div>
                <h2 class="briefing-title">${meta.name}</h2>
                <div style="color:var(--text-secondary);margin-top:0.25rem">${meta.role}</div>
                <div class="tier-pips" aria-label="Tier ${tier} of ${meta.maxTier}">${pipsHtml}</div>
              </div>
            </div>

            <p class="briefing-copy">
              <strong>Tactical Role:</strong> ${meta.strongAgainst}. ${meta.controlHint}.
            </p>

            <div class="stat-grid">
              ${statCells}
            </div>

            <div>
              ${
                !unlocked
                  ? `<p style="color:var(--text-secondary)">Complete campaign missions to unlock this hull class.</p>`
                  : isMax
                    ? `<button type="button" class="btn" disabled>Maximum Tier Reached</button>`
                    : `<button type="button" class="btn btn--primary" id="btn-upgrade-ship" ${canAfford ? '' : 'disabled'}>
                        Upgrade to Tier ${tier + 1} (${cost} CR)
                      </button>`
              }
            </div>
          </div>
        </div>
      </section>
    `;

    // Render crisp procedural vector preview of the selected ship
    const preview = this.root.querySelector<HTMLCanvasElement>('#hangar-preview');
    if (preview) {
      const pctx = preview.getContext('2d');
      if (pctx) {
        pctx.fillStyle = '#070b14';
        pctx.fillRect(0, 0, preview.width, preview.height);
        pctx.save();
        pctx.scale(2.1, 2.1);
        drawSupportShip(pctx, this.selectedHangarShip, 66, 52, 1, 0, 1.2);
        pctx.restore();
      }
    }

    this.root.querySelector('#btn-hangar-back')?.addEventListener('click', () => {
      this.navigate('starmap');
    });

    this.root.querySelectorAll<HTMLButtonElement>('[data-ship]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.selectedHangarShip = btn.dataset.ship as UpgradeableShipType;
        this.audio.play('ui_click');
        this.renderHangar();
      });
    });

    this.root.querySelector('#btn-upgrade-ship')?.addEventListener('click', () => {
      if (this.saveStore.purchaseUpgrade(this.selectedHangarShip)) {
        this.audio.play('warp_in');
        this.renderHangar();
      }
    });
  }

  private buildStatCells(
    type: UpgradeableShipType,
    stats: ReturnType<typeof getShipStats>,
    nextStats: ReturnType<typeof getShipStats> | null,
  ): string {
    const fmt = (cur: number | string, next?: number | string, suffix = ''): string => {
      if (next === undefined || cur === next) return `${cur}${suffix}`;
      return `${cur}${suffix} <span class="stat-delta">→ ${next}${suffix}</span>`;
    };

    const cells: Array<[string, string]> = [
      ['Hull Integrity', fmt(stats.hp, nextStats?.hp)],
    ];
    if (type === 'flagship') {
      cells.push(['Orbital Warp Slots', fmt(stats.warpSlots, nextStats?.warpSlots)]);
      cells.push(['Death Blossom Dmg', fmt(stats.blossomDamage, nextStats?.blossomDamage)]);
    } else if (type === 'mining_carrier') {
      cells.push(['Active Miners', fmt(stats.maxCraft, nextStats?.maxCraft)]);
      cells.push(['Cargo / Trip', fmt(stats.harvestAmount, nextStats?.harvestAmount)]);
      cells.push(['Warp Cost', `${SHIP_CATALOG[type].crystalCost} CRY`]);
    } else if (type === 'artillery') {
      cells.push(['Shell Damage', fmt(stats.craftDamage, nextStats?.craftDamage)]);
      cells.push(['Blast Radius', fmt(stats.splashRadius, nextStats?.splashRadius, 'm')]);
      cells.push([
        'Reload',
        fmt(stats.cooldown.toFixed(1), nextStats?.cooldown.toFixed(1), 's'),
      ]);
      cells.push(['Warp Cost', `${SHIP_CATALOG[type].crystalCost} CRY`]);
    } else if (type === 'tesla') {
      cells.push(['Arc Damage', fmt(stats.craftDamage, nextStats?.craftDamage)]);
      cells.push(['Chain Targets', fmt(stats.maxCraft, nextStats?.maxCraft)]);
      cells.push(['Defense Range', fmt(stats.range, nextStats?.range, 'm')]);
      cells.push(['Warp Cost', `${SHIP_CATALOG[type].crystalCost} CRY`]);
    } else {
      cells.push(['Squadron Size', fmt(stats.maxCraft, nextStats?.maxCraft)]);
      cells.push([
        'Craft Damage',
        fmt(stats.craftDamage.toFixed(0), nextStats?.craftDamage.toFixed(0)),
      ]);
      cells.push([
        'Launch Cycle',
        fmt(stats.cooldown.toFixed(1), nextStats?.cooldown.toFixed(1), 's'),
      ]);
      cells.push(['Warp Cost', `${SHIP_CATALOG[type].crystalCost} CRY`]);
    }

    return cells
      .map(
        ([label, val]) => `
      <div class="stat-cell">
        <div class="stat-cell__label">${label}</div>
        <div class="stat-cell__value">${val}</div>
      </div>
    `,
      )
      .join('');
  }

  // ==================== BATTLE HUD ====================
  private renderBattleHud(): void {
    const save = this.saveStore.getState();
    const sim = this.cb.getSimulation();

    const warpButtonsHtml = SUPPORT_SHIP_ORDER.filter((t) =>
      save.unlockedShips.includes(t) || sim.mission.startingShips.includes(t),
    )
      .map((type) => {
        const meta = SHIP_CATALOG[type];
        return `
          <button type="button" class="warp-btn" data-warp-type="${type}">
            <span style="color:${meta.accentColor}">${shipIcon(type)}</span>
            <span class="warp-btn__name">${meta.shortName}</span>
            <span class="warp-btn__tag">${meta.roleTag}</span>
            <span class="warp-btn__cost">${meta.crystalCost}</span>
          </button>
        `;
      })
      .join('');

    this.root.innerHTML = `
      <section class="battle-hud" aria-label="Tactical Battle HUD">
        <h1 class="sr-only" data-focus-heading tabindex="-1">${sim.mission.name}</h1>

        <div class="hud-top">
          <div class="hud-cluster">
            <div class="hud-bar-box" aria-label="Flagship Hull">
              <span style="font-family:var(--font-display);font-weight:700;letter-spacing:0.04em">HULL</span>
              <div class="hull-meter"><div id="hud-hull-fill" class="hull-meter__fill" style="transform:scaleX(1)"></div></div>
              <span id="hud-hull-text" class="mono-num" style="font-size:0.85rem">100%</span>
            </div>

            <div class="hud-bar-box resource-pill--crystals" aria-label="Crystals">
              ${ICONS.crystal}
              <span id="hud-crystals" class="mono-num">${sim.crystals}</span>
            </div>

            <div class="hud-bar-box">
              <span id="hud-wave" class="mono-num" style="font-size:0.88rem">WAVE 1</span>
            </div>

            ${
              sim.mission.scenario !== 'standard'
                ? `<div class="hud-bar-box hud-scenario-pill">${SCENARIO_META[sim.mission.scenario].label}</div>`
                : ''
            }

            <div id="hud-artillery-pill" class="hud-bar-box hud-artillery-pill" hidden>
              <span style="color:var(--accent-orange)">${shipIcon('artillery')}</span>
              <span id="hud-artillery-text" class="mono-num" style="font-size:0.82rem">TAP TO FIRE</span>
            </div>
          </div>

          <div class="hud-cluster">
            <button type="button" class="btn btn--ghost btn--icon" id="btn-hud-speed" aria-label="Toggle Game Speed">
              ${ICONS.fastForward} <span id="hud-speed-label" class="mono-num" style="font-size:0.8rem">1x</span>
            </button>
            <button type="button" class="btn btn--ghost btn--icon" id="btn-hud-pause" aria-label="Pause Battle">
              ${ICONS.pause}
            </button>
            <button type="button" class="btn btn--ghost btn--icon" id="btn-hud-settings" aria-label="Open Settings">
              ${ICONS.settings}
            </button>
            <button type="button" class="btn btn--ghost" id="btn-hud-retreat">
              Retreat
            </button>
          </div>
        </div>

        <div id="hud-boss-wrap" class="boss-bar-wrap" hidden>
          <div class="boss-bar-head">
            <span id="hud-boss-name">BOSS</span>
            <span>HOSTILE CAPITAL</span>
          </div>
          <div class="boss-meter"><div id="hud-boss-fill" class="boss-meter__fill" style="transform:scaleX(1)"></div></div>
        </div>

        <div id="hud-banner" class="hud-banner" hidden></div>
        <div id="hud-hint" class="hud-hint" hidden></div>

        <div class="hud-bottom">
          <div class="hud-bottom__left">
            <div class="warp-dock" aria-label="Warp Reinforcements">
              <div class="warp-slots-badge" aria-label="Orbital Slots Used">
                <span class="warp-slots-badge__label">SLOTS</span>
                <span id="hud-slots-text" class="mono-num">2/4</span>
              </div>
              ${warpButtonsHtml}
            </div>
            <button type="button" class="btn btn--danger hud-scuttle-btn" id="btn-scuttle-ship" hidden>
              Scuttle
            </button>
          </div>

          <button type="button" class="blossom-btn" id="btn-death-blossom" disabled>
            ${ICONS.blossom}
            <span id="hud-blossom-label">Blossom 0%</span>
          </button>
        </div>
      </section>
    `;

    this.hudRefs = {
      hullFill: this.root.querySelector('#hud-hull-fill'),
      hullText: this.root.querySelector('#hud-hull-text'),
      crystalsText: this.root.querySelector('#hud-crystals'),
      waveText: this.root.querySelector('#hud-wave'),
      slotsText: this.root.querySelector('#hud-slots-text'),
      artilleryPill: this.root.querySelector('#hud-artillery-pill'),
      artilleryText: this.root.querySelector('#hud-artillery-text'),
      scuttleBtn: this.root.querySelector('#btn-scuttle-ship'),
      bossWrap: this.root.querySelector('#hud-boss-wrap'),
      bossName: this.root.querySelector('#hud-boss-name'),
      bossFill: this.root.querySelector('#hud-boss-fill'),
      banner: this.root.querySelector('#hud-banner'),
      blossomBtn: this.root.querySelector('#btn-death-blossom'),
      blossomLabel: this.root.querySelector('#hud-blossom-label'),
      hint: this.root.querySelector('#hud-hint'),
      warpButtons: new Map(),
    };

    this.root.querySelectorAll<HTMLButtonElement>('[data-warp-type]').forEach((btn) => {
      const type = btn.dataset.warpType as SupportShipType;
      this.hudRefs.warpButtons.set(type, btn);
      btn.addEventListener('click', () => {
        const s = this.cb.getSimulation();
        if (s.selectedWarpShip === type) {
          // Second tap auto-warps into first available slot for fast tablet play
          if (!s.warpShipIntoSlot(type)) {
            s.selectedWarpShip = null;
          }
        } else if (s.canWarpShip(type)) {
          s.selectedWarpShip = type;
          this.audio.play('ui_click');
        }
      });
    });

    this.hudRefs.blossomBtn?.addEventListener('click', () => {
      this.cb.getSimulation().triggerDeathBlossom();
    });

    this.hudRefs.scuttleBtn?.addEventListener('click', () => {
      const s = this.cb.getSimulation();
      if (s.selectedShipId !== null) {
        s.scuttleSupportShip(s.selectedShipId);
      }
    });

    this.root.querySelector('#btn-hud-pause')?.addEventListener('click', () => {
      const paused = this.cb.onTogglePause();
      const btn = this.root.querySelector('#btn-hud-pause');
      if (btn) {
        btn.innerHTML = paused ? ICONS.play : ICONS.pause;
        btn.setAttribute('aria-label', paused ? 'Resume Battle' : 'Pause Battle');
      }
    });

    this.root.querySelector('#btn-hud-speed')?.addEventListener('click', () => {
      const spd = this.cb.onToggleSpeed();
      const label = this.root.querySelector('#hud-speed-label');
      if (label) label.textContent = `${spd}x`;
    });

    this.root.querySelector('#btn-hud-settings')?.addEventListener('click', () => {
      this.openSettings();
    });

    this.root.querySelector('#btn-hud-retreat')?.addEventListener('click', () => {
      this.navigate('starmap');
    });
  }

  public syncBattleHud(sim: BattleSimulation): void {
    if (this.screen !== 'battle') return;

    const hpRatio = Math.max(0, Math.min(1, sim.flagship.hp / sim.flagship.maxHp));
    const hpPct = Math.round(hpRatio * 100);
    if (this.hudRefs.hullFill) {
      this.hudRefs.hullFill.style.transform = `scaleX(${hpRatio})`;
      this.hudRefs.hullFill.classList.toggle('hull-meter__fill--low', hpPct < 30);
    }
    if (this.hudRefs.hullText) this.hudRefs.hullText.textContent = `${hpPct}%`;
    if (this.hudRefs.crystalsText) this.hudRefs.crystalsText.textContent = `${sim.crystals}`;
    if (this.hudRefs.waveText) {
      this.hudRefs.waveText.textContent = sim.mission.isEndless
        ? `WAVE ${sim.currentWaveIndex + 1}`
        : `WAVE ${sim.currentWaveIndex + 1} / ${sim.totalWaves}`;
    }
    if (this.hudRefs.slotsText) {
      this.hudRefs.slotsText.textContent = `${sim.getUsedSlotCount()}/${sim.slots.length}`;
    }

    // Artillery ready status pill
    if (this.hudRefs.artilleryPill && this.hudRefs.artilleryText) {
      const totalArt = sim.getTotalArtilleryCount();
      if (totalArt > 0) {
        const readyArt = sim.getReadyArtilleryCount();
        this.hudRefs.artilleryPill.hidden = false;
        this.hudRefs.artilleryPill.classList.toggle('hud-artillery-pill--ready', readyArt > 0);
        this.hudRefs.artilleryText.textContent =
          readyArt > 0 ? `ARTILLERY READY (${readyArt})` : 'RELOADING...';
      } else {
        this.hudRefs.artilleryPill.hidden = true;
      }
    }

    // Selected support ship Scuttle / 50% refund button
    if (this.hudRefs.scuttleBtn) {
      const sel = sim.getSelectedSupportShip();
      if (sel) {
        const refund = Math.round(SHIP_CATALOG[sel.type].crystalCost * 0.5);
        this.hudRefs.scuttleBtn.hidden = false;
        this.hudRefs.scuttleBtn.textContent = `Scuttle ${SHIP_CATALOG[sel.type].shortName} (+${refund})`;
      } else {
        this.hudRefs.scuttleBtn.hidden = true;
      }
    }

    // Boss HP bar
    const boss = sim.getActiveBoss();
    if (this.hudRefs.bossWrap) {
      if (boss) {
        this.hudRefs.bossWrap.hidden = false;
        if (this.hudRefs.bossName) {
          this.hudRefs.bossName.textContent =
            boss.type === 'boss_queen'
              ? 'THE HIVE QUEEN'
              : boss.type === 'boss_leviathan'
                ? 'LEVIATHAN DREADNOUGHT'
                : 'HIVE OVERLORD';
        }
        if (this.hudRefs.bossFill) {
          this.hudRefs.bossFill.style.transform = `scaleX(${Math.max(0, Math.min(1, boss.hp / boss.maxHp))})`;
        }
      } else {
        this.hudRefs.bossWrap.hidden = true;
      }
    }

    // Wave / Boss announcement banner
    if (this.hudRefs.banner) {
      if (sim.bossBannerTimer > 0) {
        this.hudRefs.banner.hidden = false;
        this.hudRefs.banner.className = 'hud-banner hud-banner--boss';
        this.hudRefs.banner.textContent = sim.bossBannerText;
        this.announce(sim.bossBannerText);
      } else if (sim.waveBannerTimer > 0) {
        this.hudRefs.banner.hidden = false;
        this.hudRefs.banner.className = 'hud-banner';
        this.hudRefs.banner.textContent = sim.waveBannerText;
        this.announce(sim.waveBannerText);
      } else {
        this.hudRefs.banner.hidden = true;
      }
    }

    // Contextual tablet hint
    if (this.hudRefs.hint) {
      if (sim.selectedWarpShip) {
        this.hudRefs.hint.hidden = false;
        this.hudRefs.hint.textContent = `Tap an open orbital slot (or tap ${SHIP_CATALOG[sim.selectedWarpShip].shortName} again) to warp in`;
      } else if (sim.time < 9 && sim.mission.id === 1) {
        this.hudRefs.hint.hidden = false;
        this.hudRefs.hint.textContent = 'Drag from a Carrier to draw fighter flight paths';
      } else if (sim.hasReadyArtillery() && sim.time < 12) {
        this.hudRefs.hint.hidden = false;
        this.hudRefs.hint.textContent = 'Artillery ready — tap anywhere on the battlefield to shell enemies';
      } else {
        this.hudRefs.hint.hidden = true;
      }
    }

    // Warp dock affordability & selected state
    for (const [type, btn] of this.hudRefs.warpButtons.entries()) {
      const canWarp = sim.canWarpShip(type);
      btn.disabled = !canWarp;
      btn.classList.toggle('warp-btn--selected', sim.selectedWarpShip === type);
    }

    // Death Blossom button
    if (this.hudRefs.blossomBtn && this.hudRefs.blossomLabel) {
      const pct = Math.floor(sim.flagship.blossomCharge);
      const ready = pct >= 100;
      this.hudRefs.blossomBtn.disabled = !ready;
      this.hudRefs.blossomBtn.classList.toggle('blossom-btn--ready', ready);
      this.hudRefs.blossomLabel.textContent = ready
        ? 'Death Blossom!'
        : `Blossom ${pct}%`;
    }

    // Mission Debrief modal when finished
    if (sim.finished && sim.result && this.debriefShownForSim !== sim) {
      this.debriefShownForSim = sim;
      const awarded = this.saveStore.recordBattleResult(
        sim.result,
        sim.mission.systemIndex,
      );
      this.openDebrief({ ...sim.result, creditsEarned: awarded }, sim.mission);
    }
  }

  // ==================== NATIVE <DIALOG> MODALS ====================
  private createDialogs(): void {
    const settings = document.createElement('dialog');
    settings.id = 'settings-dialog';
    settings.setAttribute('closedby', 'any');
    settings.setAttribute('aria-labelledby', 'settings-title');
    document.body.appendChild(settings);
    this.settingsDialog = settings;

    const debrief = document.createElement('dialog');
    debrief.id = 'debrief-dialog';
    debrief.setAttribute('aria-labelledby', 'debrief-title');
    document.body.appendChild(debrief);
    this.debriefDialog = debrief;

    // Modern Web Guidance fallback for closedby="any" where unsupported (e.g. Safari)
    if (!('closedBy' in HTMLDialogElement.prototype)) {
      const outside = (e: PointerEvent, dlg: HTMLDialogElement) => {
        const r = dlg.getBoundingClientRect();
        return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
      };
      let pressedOutside = false;
      settings.addEventListener('pointerdown', (e) => {
        pressedOutside = outside(e, settings);
      });
      settings.addEventListener('pointerup', (e) => {
        if (pressedOutside && outside(e, settings)) settings.close();
      });
    }

    settings.addEventListener('close', () => {
      settings.returnValue = '';
      if (this.pausedBySettings) {
        this.pausedBySettings = false;
        this.cb.onSetPaused(false);
      }
    });
    debrief.addEventListener('close', () => {
      debrief.returnValue = '';
    });
  }

  public openSettings(): void {
    if (!this.settingsDialog) return;
    if (this.screen === 'battle' && !this.cb.isPaused()) {
      this.pausedBySettings = true;
      this.cb.onSetPaused(true);
    }
    const s = this.saveStore.getState().settings;

    this.settingsDialog.innerHTML = `
      <div class="dialog-inner">
        <div class="dialog-header">
          <h1 id="settings-title" class="dialog-title">Command Settings</h1>
          <button type="button" class="btn btn--ghost btn--icon" id="btn-close-settings" aria-label="Close Settings">
            ${ICONS.close}
          </button>
        </div>

        <div>
          <div class="setting-row">
            <label for="opt-sfx">Synthesized Combat Audio</label>
            <input type="checkbox" id="opt-sfx" ${s.sfxEnabled ? 'checked' : ''} />
          </div>
          <div class="setting-row">
            <label for="opt-ambient">Bridge Ambient Drone</label>
            <input type="checkbox" id="opt-ambient" ${s.ambientEnabled ? 'checked' : ''} />
          </div>
          <div class="setting-row">
            <label for="opt-webgl">WebGL2 Bloom & Shockwave FX</label>
            <input type="checkbox" id="opt-webgl" ${s.webglFxEnabled ? 'checked' : ''} />
          </div>
          <div class="setting-row">
            <label for="opt-motion">Reduced Motion</label>
            <input type="checkbox" id="opt-motion" ${s.reducedMotionOverride ? 'checked' : ''} />
          </div>
        </div>

        <div>
          <label for="save-json-box" style="display:block;margin-bottom:0.35rem;font-size:0.86rem;color:var(--text-secondary)">
            Save Data Backup (JSON Export / Import)
          </label>
          <textarea id="save-json-box" class="save-textarea" spellcheck="false">${this.saveStore.exportJson()}</textarea>
          <div id="save-import-status" style="font-size:0.82rem;color:var(--accent-emerald);min-height:1.2em;margin-top:0.25rem"></div>
        </div>

        <div class="dialog-actions">
          <button type="button" class="btn btn--danger" id="btn-reset-save">Reset Profile</button>
          <button type="button" class="btn" id="btn-import-save">Import JSON</button>
          <button type="button" class="btn btn--primary" id="btn-done-settings" autofocus>Done</button>
        </div>
      </div>
    `;

    const bindCheck = (id: string, key: keyof typeof s) => {
      const el = this.settingsDialog?.querySelector<HTMLInputElement>(`#${id}`);
      el?.addEventListener('change', () => {
        this.saveStore.updateSettings({ [key]: el.checked });
        this.cb.onSettingsChanged();
      });
    };

    bindCheck('opt-sfx', 'sfxEnabled');
    bindCheck('opt-ambient', 'ambientEnabled');
    bindCheck('opt-webgl', 'webglFxEnabled');
    bindCheck('opt-motion', 'reducedMotionOverride');

    this.settingsDialog.querySelector('#btn-close-settings')?.addEventListener('click', () => {
      this.settingsDialog?.close();
    });
    this.settingsDialog.querySelector('#btn-done-settings')?.addEventListener('click', () => {
      this.settingsDialog?.close();
    });

    this.settingsDialog.querySelector('#btn-import-save')?.addEventListener('click', () => {
      const box = this.settingsDialog?.querySelector<HTMLTextAreaElement>('#save-json-box');
      const status = this.settingsDialog?.querySelector<HTMLElement>('#save-import-status');
      if (box && this.saveStore.importJson(box.value)) {
        if (status) status.textContent = 'Save profile imported successfully.';
        this.cb.onSettingsChanged();
        this.renderCurrentScreen(false);
      } else if (status) {
        status.style.color = 'var(--accent-crimson)';
        status.textContent = 'Invalid JSON save format.';
      }
    });

    this.settingsDialog.querySelector('#btn-reset-save')?.addEventListener('click', () => {
      this.saveStore.reset();
      this.cb.onSettingsChanged();
      this.settingsDialog?.close();
      this.navigate('title');
    });

    this.settingsDialog.showModal();
  }

  private openDebrief(result: BattleResult, mission: MissionDef): void {
    if (!this.debriefDialog) return;

    const starsMarkup = [1, 2, 3]
      .map((n) => (n <= result.stars ? ICONS.starFilled : ICONS.starEmpty))
      .join('');

    const nextMission =
      !mission.isEndless && result.victory
        ? CAMPAIGN_MISSIONS.find((m) => m.id === mission.id + 1)
        : undefined;

    this.debriefDialog.innerHTML = `
      <div class="dialog-inner">
        <div class="dialog-header">
          <h1 id="debrief-title" class="dialog-title">
            ${result.victory ? 'Sector Secured' : mission.isEndless ? 'Endless Run Complete' : 'Flagship Lost'}
          </h1>
          ${!mission.isEndless && result.victory ? `<span style="font-size:1.35rem">${starsMarkup}</span>` : ''}
        </div>

        <div class="stat-grid">
          <div class="stat-cell">
            <div class="stat-cell__label">Credits Earned</div>
            <div class="stat-cell__value" style="color:var(--accent-brass)">+${result.creditsEarned}</div>
          </div>
          <div class="stat-cell">
            <div class="stat-cell__label">Hostiles Destroyed</div>
            <div class="stat-cell__value">${result.enemiesDestroyed}</div>
          </div>
          <div class="stat-cell">
            <div class="stat-cell__label">Flagship Hull</div>
            <div class="stat-cell__value">${result.flagshipHpPct}%</div>
          </div>
          <div class="stat-cell">
            <div class="stat-cell__label">Waves Cleared</div>
            <div class="stat-cell__value">${result.wavesCleared}</div>
          </div>
        </div>

        ${
          result.unlockedShip
            ? `<p style="margin:0;color:var(--accent-cyan)"><strong>New Fleet Hull Unlocked:</strong> ${SHIP_CATALOG[result.unlockedShip].name}</p>`
            : ''
        }

        <div class="dialog-actions">
          <button type="button" class="btn btn--ghost" id="btn-debrief-map">Star Map</button>
          <button type="button" class="btn" id="btn-debrief-hangar">Hangar</button>
          <button type="button" class="btn" id="btn-debrief-retry">Replay</button>
          ${
            nextMission
              ? `<button type="button" class="btn btn--primary" id="btn-debrief-next" autofocus>Next: ${nextMission.code}</button>`
              : ''
          }
        </div>
      </div>
    `;

    this.debriefDialog.querySelector('#btn-debrief-map')?.addEventListener('click', () => {
      this.debriefDialog?.close();
      this.navigate('starmap');
    });
    this.debriefDialog.querySelector('#btn-debrief-hangar')?.addEventListener('click', () => {
      this.debriefDialog?.close();
      this.navigate('hangar');
    });
    this.debriefDialog.querySelector('#btn-debrief-retry')?.addEventListener('click', () => {
      this.debriefDialog?.close();
      this.cb.onStartMission(mission);
      this.navigate('battle');
    });
    this.debriefDialog.querySelector('#btn-debrief-next')?.addEventListener('click', () => {
      this.debriefDialog?.close();
      if (nextMission) {
        this.selectedMissionId = nextMission.id;
        this.selectedSystem = nextMission.systemIndex;
        this.cb.onStartMission(nextMission);
        this.navigate('battle');
      }
    });

    this.debriefDialog.showModal();
  }
}
