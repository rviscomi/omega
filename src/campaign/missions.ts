import { MissionDef, MissionScenario, SupportShipType, WaveDef } from '../game/types';

export const SCENARIO_META: Record<MissionScenario, { label: string; short: string; tip: string }> = {
  standard: {
    label: 'Perimeter Defense',
    short: 'DEFENSE',
    tip: 'Hold the orbital perimeter against incoming Hive waves.',
  },
  relay_defense: {
    label: 'Relay Defense',
    short: 'RELAY',
    tip: 'Protect the forward Orbital Relay for +6 bonus crystals every 5s.',
  },
  meteor_storm: {
    label: 'Meteor Storm',
    short: 'METEORS',
    tip: 'Rogue meteors damage craft on impact—shatter them with Artillery or Bombers for crystals.',
  },
  ion_storm: {
    label: 'Ion Storm',
    short: 'ION STORM',
    tip: 'Sweeping ion fronts slow craft inside while doubling Death Blossom charge.',
  },
  hive_spires: {
    label: 'Hive Spires',
    short: 'SPIRES',
    tip: 'Destroy the armored Hive Bio-Spires on the right flank to stop endless reinforcements.',
  },
};

export interface StarSystemInfo {
  index: 0 | 1 | 2;
  name: string;
  subtitle: string;
  hue: number;
}

export const STAR_SYSTEMS: StarSystemInfo[] = [
  {
    index: 0,
    name: 'Sol Remnant',
    subtitle: 'Outer Oort Defense Perimeter',
    hue: 205,
  },
  {
    index: 1,
    name: 'Proxima Drift',
    subtitle: 'Shattered Mining Colonies',
    hue: 268,
  },
  {
    index: 2,
    name: 'Obsidian Maw',
    subtitle: 'The Hive Queen Core Nebula',
    hue: 344,
  },
];

function w(groups: WaveDef['groups'], label?: string, restAfter = 2.4): WaveDef {
  return { groups, label, restAfter };
}

export const CAMPAIGN_MISSIONS: MissionDef[] = [
  // ================= SYSTEM 1: SOL REMNANT (Missions 1–6) =================
  {
    id: 1,
    systemIndex: 0,
    missionInSystem: 1,
    code: 'SOL-01',
    name: 'First Contact',
    scenario: 'standard',
    briefing:
      'Earth is gone. Drag from your Starfighter Carrier to draw intercept paths and protect the Flagship from Hive scout swarms.',
    startingCrystals: 45,
    startingShips: ['fighter_carrier', 'mining_carrier'],
    asteroidCount: 3,
    asteroidRichness: 110,
    creditReward: 120,
    nebulaHue: 205,
    waves: [
      w([{ type: 'swarmer', count: 7, delay: 0.5, interval: 0.55, edge: 'right' }], 'WAVE 1 — SCOUT SWARM'),
      w([{ type: 'swarmer', count: 10, delay: 0.4, interval: 0.46, edge: 'pincer' }], 'WAVE 2 — FLANKING SCREEN'),
      w(
        [
          { type: 'swarmer', count: 9, delay: 0.3, interval: 0.42, edge: 'top_right' },
          { type: 'hive_fighter', count: 4, delay: 1.5, interval: 0.8, edge: 'bottom_right' },
        ],
        'FINAL WAVE — STRIKER FLIGHT',
      ),
    ],
  },
  {
    id: 2,
    systemIndex: 0,
    missionInSystem: 2,
    code: 'SOL-02',
    name: 'Crystal Relay',
    scenario: 'relay_defense',
    briefing:
      'RELAY DEFENSE: Defend the forward Orbital Relay to stream bonus crystals while mining asteroids. Unlock the Artillery Gunship.',
    startingCrystals: 60,
    startingShips: ['fighter_carrier', 'mining_carrier'],
    asteroidCount: 4,
    asteroidRichness: 110,
    creditReward: 150,
    unlocksShip: 'artillery',
    nebulaHue: 210,
    waves: [
      w([{ type: 'swarmer', count: 8, delay: 0.5, interval: 0.48, edge: 'right' }]),
      w([
        { type: 'swarmer', count: 10, delay: 0.4, interval: 0.38, edge: 'pincer' },
        { type: 'hive_fighter', count: 3, delay: 1.8, interval: 0.85, edge: 'right' },
      ]),
      w([
        { type: 'swarmer', count: 12, delay: 0.4, interval: 0.35, edge: 'right' },
        { type: 'hive_fighter', count: 4, delay: 1.4, interval: 0.8, edge: 'top_right' },
      ]),
    ],
  },
  {
    id: 3,
    systemIndex: 0,
    missionInSystem: 3,
    code: 'SOL-03',
    name: 'Meteor Gauntlet',
    scenario: 'meteor_storm',
    briefing:
      'METEOR STORM: Rogue meteors streak across Sol while Acid Bombers dive on your carriers. Shatter meteors with Artillery for bonus crystals.',
    startingCrystals: 65,
    startingShips: ['fighter_carrier', 'artillery'],
    asteroidCount: 4,
    asteroidRichness: 115,
    creditReward: 175,
    unlocksShip: 'interceptor_carrier',
    nebulaHue: 198,
    waves: [
      w([
        { type: 'swarmer', count: 8, delay: 0.4, interval: 0.45, edge: 'right' },
        { type: 'acid_bomber', count: 2, delay: 2.0, interval: 1.4, edge: 'top_right' },
      ]),
      w([
        { type: 'hive_fighter', count: 5, delay: 0.4, interval: 0.7, edge: 'right' },
        { type: 'acid_bomber', count: 3, delay: 1.8, interval: 1.2, edge: 'bottom_right' },
      ]),
      w([
        { type: 'swarmer', count: 12, delay: 0.3, interval: 0.35, edge: 'pincer' },
        { type: 'acid_bomber', count: 4, delay: 1.6, interval: 1.1, edge: 'right' },
      ]),
    ],
  },
  {
    id: 4,
    systemIndex: 0,
    missionInSystem: 4,
    code: 'SOL-04',
    name: 'Ion Corridor',
    scenario: 'ion_storm',
    briefing:
      'ION STORM: Sweeping ion fronts slow craft in mid-space while doubling Death Blossom charge. Use Interceptors to shred Acid Bombers.',
    startingCrystals: 70,
    startingShips: ['interceptor_carrier', 'mining_carrier'],
    asteroidCount: 4,
    asteroidRichness: 120,
    creditReward: 200,
    nebulaHue: 215,
    waves: [
      w([
        { type: 'hive_fighter', count: 6, delay: 0.4, interval: 0.65, edge: 'right' },
        { type: 'acid_bomber', count: 3, delay: 1.6, interval: 1.1, edge: 'top_right' },
      ]),
      w([
        { type: 'stalker', count: 3, delay: 0.5, interval: 1.0, edge: 'pincer' },
        { type: 'swarmer', count: 10, delay: 1.2, interval: 0.38, edge: 'right' },
      ]),
      w([
        { type: 'acid_bomber', count: 5, delay: 0.4, interval: 0.95, edge: 'pincer' },
        { type: 'hive_fighter', count: 6, delay: 1.2, interval: 0.65, edge: 'right' },
      ]),
    ],
  },
  {
    id: 5,
    systemIndex: 0,
    missionInSystem: 5,
    code: 'SOL-05',
    name: 'Spire Vanguard',
    scenario: 'hive_spires',
    briefing:
      'HIVE SPIRES: An armored Hive Bio-Spire has anchored on the right flank and keeps spawning swarmers. Destroy it and unlock Heavy Bombers.',
    startingCrystals: 80,
    startingShips: ['fighter_carrier', 'interceptor_carrier'],
    asteroidCount: 4,
    asteroidRichness: 130,
    creditReward: 230,
    unlocksShip: 'bomber_carrier',
    nebulaHue: 222,
    waves: [
      w([
        { type: 'swarmer', count: 10, delay: 0.4, interval: 0.4, edge: 'right' },
        { type: 'brood_carrier', count: 1, delay: 2.0, interval: 1.0, edge: 'right' },
      ]),
      w([
        { type: 'acid_bomber', count: 4, delay: 0.5, interval: 1.0, edge: 'top_right' },
        { type: 'stalker', count: 3, delay: 1.4, interval: 0.95, edge: 'bottom_right' },
      ]),
      w([
        { type: 'brood_carrier', count: 2, delay: 0.6, interval: 2.2, edge: 'right' },
        { type: 'hive_fighter', count: 6, delay: 1.6, interval: 0.65, edge: 'pincer' },
      ]),
    ],
  },
  {
    id: 6,
    systemIndex: 0,
    missionInSystem: 6,
    code: 'SOL-06',
    name: 'Hive Overlord',
    scenario: 'standard',
    briefing:
      'BOSS ENCOUNTER: The Sol Sector Hive Overlord is advancing. Focus Heavy Bombers on its hull and clear brood surges with Death Blossom.',
    startingCrystals: 100,
    startingShips: ['fighter_carrier', 'bomber_carrier'],
    asteroidCount: 4,
    asteroidRichness: 140,
    creditReward: 320,
    isBossMission: true,
    nebulaHue: 192,
    waves: [
      w([
        { type: 'swarmer', count: 10, delay: 0.4, interval: 0.4, edge: 'right' },
        { type: 'hive_fighter', count: 4, delay: 1.4, interval: 0.7, edge: 'pincer' },
      ], 'WAVE 1 — ESCORT SCREEN'),
      w([
        { type: 'acid_bomber', count: 4, delay: 0.5, interval: 1.0, edge: 'top_right' },
        { type: 'brood_carrier', count: 1, delay: 1.6, interval: 1.0, edge: 'right' },
      ], 'WAVE 2 — ASSAULT WING'),
      w([
        { type: 'boss_overlord', count: 1, delay: 0.8, interval: 1.0, edge: 'right' },
        { type: 'swarmer', count: 6, delay: 2.2, interval: 0.5, edge: 'pincer' },
      ], 'BOSS — HIVE OVERLORD'),
    ],
  },

  // ================= SYSTEM 2: PROXIMA DRIFT (Missions 7–12) =================
  {
    id: 7,
    systemIndex: 1,
    missionInSystem: 1,
    code: 'PRX-01',
    name: 'Broken Belt',
    scenario: 'meteor_storm',
    briefing:
      'METEOR STORM: Proxima’s shattered mining belt rains rogue debris while Stalker Destroyers flank from the edges.',
    startingCrystals: 80,
    startingShips: ['mining_carrier', 'interceptor_carrier'],
    asteroidCount: 5,
    asteroidRichness: 150,
    creditReward: 250,
    nebulaHue: 265,
    waves: [
      w([
        { type: 'stalker', count: 4, delay: 0.5, interval: 0.85, edge: 'pincer' },
        { type: 'swarmer', count: 10, delay: 1.2, interval: 0.35, edge: 'right' },
      ]),
      w([
        { type: 'brood_carrier', count: 2, delay: 0.5, interval: 2.2, edge: 'right' },
        { type: 'acid_bomber', count: 4, delay: 1.5, interval: 1.0, edge: 'top_right' },
      ]),
      w([
        { type: 'stalker', count: 5, delay: 0.4, interval: 0.75, edge: 'pincer' },
        { type: 'hive_fighter', count: 8, delay: 1.2, interval: 0.55, edge: 'right' },
      ]),
    ],
  },
  {
    id: 8,
    systemIndex: 1,
    missionInSystem: 2,
    code: 'PRX-02',
    name: 'Crimson Spires',
    scenario: 'hive_spires',
    briefing:
      'HIVE SPIRES: Twin Hive Bio-Spires and Crimson Dreadnoughts lock down Proxima. Route Heavy Bombers directly onto the spires.',
    startingCrystals: 95,
    startingShips: ['bomber_carrier', 'interceptor_carrier'],
    asteroidCount: 4,
    asteroidRichness: 145,
    creditReward: 280,
    nebulaHue: 274,
    waves: [
      w([
        { type: 'hive_fighter', count: 6, delay: 0.4, interval: 0.6, edge: 'right' },
        { type: 'dreadnought', count: 1, delay: 2.0, interval: 1.0, edge: 'right' },
      ]),
      w([
        { type: 'acid_bomber', count: 5, delay: 0.5, interval: 0.9, edge: 'pincer' },
        { type: 'swarmer', count: 14, delay: 1.0, interval: 0.32, edge: 'right' },
      ]),
      w([
        { type: 'dreadnought', count: 2, delay: 0.5, interval: 3.0, edge: 'right' },
        { type: 'stalker', count: 4, delay: 1.8, interval: 0.85, edge: 'top_right' },
      ]),
    ],
  },
  {
    id: 9,
    systemIndex: 1,
    missionInSystem: 3,
    code: 'PRX-03',
    name: 'Relay Siege',
    scenario: 'relay_defense',
    briefing:
      'RELAY DEFENSE: Hold the Proxima mining relay under relentless Acid Bomber waves to unlock the Tesla Defense Cruiser.',
    startingCrystals: 100,
    startingShips: ['fighter_carrier', 'artillery'],
    asteroidCount: 4,
    asteroidRichness: 150,
    creditReward: 310,
    unlocksShip: 'tesla',
    nebulaHue: 256,
    waves: [
      w([
        { type: 'acid_bomber', count: 6, delay: 0.4, interval: 0.85, edge: 'pincer' },
        { type: 'swarmer', count: 14, delay: 1.0, interval: 0.3, edge: 'right' },
      ]),
      w([
        { type: 'brood_carrier', count: 2, delay: 0.5, interval: 2.0, edge: 'right' },
        { type: 'stalker', count: 5, delay: 1.5, interval: 0.8, edge: 'bottom_right' },
      ]),
      w([
        { type: 'dreadnought', count: 1, delay: 0.5, interval: 1.0, edge: 'right' },
        { type: 'acid_bomber', count: 6, delay: 1.2, interval: 0.85, edge: 'pincer' },
      ]),
    ],
  },
  {
    id: 10,
    systemIndex: 1,
    missionInSystem: 4,
    code: 'PRX-04',
    name: 'Ion Tempest',
    scenario: 'ion_storm',
    briefing:
      'ION STORM: High-energy ion fronts supercharge your Flagship’s Death Blossom while your new Tesla Cruiser zaps incoming fire.',
    startingCrystals: 105,
    startingShips: ['tesla', 'bomber_carrier'],
    asteroidCount: 4,
    asteroidRichness: 155,
    creditReward: 340,
    nebulaHue: 262,
    waves: [
      w([
        { type: 'swarmer', count: 18, delay: 0.3, interval: 0.25, edge: 'pincer' },
        { type: 'acid_bomber', count: 5, delay: 1.5, interval: 0.9, edge: 'right' },
      ]),
      w([
        { type: 'stalker', count: 6, delay: 0.4, interval: 0.75, edge: 'pincer' },
        { type: 'brood_carrier', count: 2, delay: 1.6, interval: 2.2, edge: 'right' },
      ]),
      w([
        { type: 'dreadnought', count: 2, delay: 0.5, interval: 2.5, edge: 'right' },
        { type: 'acid_bomber', count: 6, delay: 1.4, interval: 0.8, edge: 'top_right' },
      ]),
    ],
  },
  {
    id: 11,
    systemIndex: 1,
    missionInSystem: 5,
    code: 'PRX-05',
    name: 'Brood Spires',
    scenario: 'hive_spires',
    briefing:
      'HIVE SPIRES: Brood Carriers and twin Bio-Spires flood the belt. Push forward with Bombers and Artillery to crush the nests.',
    startingCrystals: 115,
    startingShips: ['bomber_carrier', 'artillery', 'mining_carrier'],
    asteroidCount: 5,
    asteroidRichness: 165,
    creditReward: 380,
    nebulaHue: 280,
    waves: [
      w([
        { type: 'brood_carrier', count: 2, delay: 0.4, interval: 1.8, edge: 'right' },
        { type: 'hive_fighter', count: 8, delay: 1.2, interval: 0.55, edge: 'pincer' },
      ]),
      w([
        { type: 'dreadnought', count: 2, delay: 0.5, interval: 2.4, edge: 'right' },
        { type: 'stalker', count: 6, delay: 1.6, interval: 0.7, edge: 'pincer' },
      ]),
      w([
        { type: 'brood_carrier', count: 3, delay: 0.4, interval: 2.0, edge: 'right' },
        { type: 'acid_bomber', count: 6, delay: 1.5, interval: 0.85, edge: 'pincer' },
      ]),
    ],
  },
  {
    id: 12,
    systemIndex: 1,
    missionInSystem: 6,
    code: 'PRX-06',
    name: 'Leviathan Dreadnought',
    scenario: 'standard',
    briefing:
      'BOSS ENCOUNTER: The Leviathan Dreadnought carries a sweeping thermal lance. Deploy Bombers, Tesla defense, and Death Blossom.',
    startingCrystals: 130,
    startingShips: ['bomber_carrier', 'tesla', 'interceptor_carrier'],
    asteroidCount: 4,
    asteroidRichness: 170,
    creditReward: 500,
    isBossMission: true,
    nebulaHue: 270,
    waves: [
      w([
        { type: 'stalker', count: 5, delay: 0.4, interval: 0.75, edge: 'pincer' },
        { type: 'acid_bomber', count: 5, delay: 1.2, interval: 0.85, edge: 'right' },
      ], 'WAVE 1 — VANGUARD'),
      w([
        { type: 'dreadnought', count: 1, delay: 0.5, interval: 1.0, edge: 'right' },
        { type: 'brood_carrier', count: 1, delay: 1.8, interval: 1.0, edge: 'bottom_right' },
      ], 'WAVE 2 — HEAVY GUARD'),
      w([
        { type: 'boss_leviathan', count: 1, delay: 0.8, interval: 1.0, edge: 'right' },
        { type: 'hive_fighter', count: 5, delay: 2.0, interval: 0.65, edge: 'pincer' },
      ], 'BOSS — LEVIATHAN DREADNOUGHT'),
    ],
  },

  // ================= SYSTEM 3: OBSIDIAN MAW (Missions 13–18) =================
  {
    id: 13,
    systemIndex: 2,
    missionInSystem: 1,
    code: 'OBS-01',
    name: 'Event Horizon',
    scenario: 'ion_storm',
    briefing:
      'ION STORM: Entering the Obsidian Maw’s accretion belt. Ion fronts sweep the arena as Obsidian Big Berthas advance.',
    startingCrystals: 120,
    startingShips: ['bomber_carrier', 'tesla', 'mining_carrier'],
    asteroidCount: 5,
    asteroidRichness: 185,
    creditReward: 420,
    nebulaHue: 344,
    waves: [
      w([
        { type: 'swarmer', count: 18, delay: 0.3, interval: 0.25, edge: 'pincer' },
        { type: 'obsidian_dreadnought', count: 1, delay: 1.8, interval: 1.0, edge: 'right' },
      ]),
      w([
        { type: 'acid_bomber', count: 7, delay: 0.4, interval: 0.75, edge: 'pincer' },
        { type: 'stalker', count: 6, delay: 1.4, interval: 0.7, edge: 'right' },
      ]),
      w([
        { type: 'obsidian_dreadnought', count: 2, delay: 0.6, interval: 3.0, edge: 'right' },
        { type: 'hive_fighter', count: 8, delay: 1.4, interval: 0.5, edge: 'pincer' },
      ]),
    ],
  },
  {
    id: 14,
    systemIndex: 2,
    missionInSystem: 2,
    code: 'OBS-02',
    name: 'Debris Vortex',
    scenario: 'meteor_storm',
    briefing:
      'METEOR STORM: Singularity debris tears across the Maw alongside multi-angle Stalker and Acid Bomber pincers.',
    startingCrystals: 125,
    startingShips: ['interceptor_carrier', 'tesla', 'artillery'],
    asteroidCount: 4,
    asteroidRichness: 180,
    creditReward: 460,
    nebulaHue: 350,
    waves: [
      w([
        { type: 'stalker', count: 7, delay: 0.3, interval: 0.65, edge: 'pincer' },
        { type: 'acid_bomber', count: 6, delay: 1.0, interval: 0.75, edge: 'top_right' },
      ]),
      w([
        { type: 'brood_carrier', count: 2, delay: 0.5, interval: 1.8, edge: 'right' },
        { type: 'dreadnought', count: 2, delay: 1.8, interval: 2.2, edge: 'bottom_right' },
      ]),
      w([
        { type: 'stalker', count: 8, delay: 0.4, interval: 0.6, edge: 'pincer' },
        { type: 'obsidian_dreadnought', count: 1, delay: 1.4, interval: 1.0, edge: 'right' },
      ]),
    ],
  },
  {
    id: 15,
    systemIndex: 2,
    missionInSystem: 3,
    code: 'OBS-03',
    name: 'Obsidian Relay',
    scenario: 'relay_defense',
    briefing:
      'RELAY DEFENSE: Protect our forward listening relay deep inside the Maw while capital waves close in.',
    startingCrystals: 130,
    startingShips: ['bomber_carrier', 'mining_carrier', 'tesla'],
    asteroidCount: 5,
    asteroidRichness: 200,
    creditReward: 500,
    nebulaHue: 336,
    waves: [
      w([
        { type: 'dreadnought', count: 2, delay: 0.5, interval: 2.2, edge: 'right' },
        { type: 'swarmer', count: 16, delay: 1.0, interval: 0.28, edge: 'pincer' },
      ]),
      w([
        { type: 'obsidian_dreadnought', count: 2, delay: 0.6, interval: 2.8, edge: 'right' },
        { type: 'acid_bomber', count: 6, delay: 1.5, interval: 0.8, edge: 'pincer' },
      ]),
      w([
        { type: 'brood_carrier', count: 3, delay: 0.4, interval: 1.8, edge: 'right' },
        { type: 'obsidian_dreadnought', count: 2, delay: 2.2, interval: 2.8, edge: 'right' },
      ]),
    ],
  },
  {
    id: 16,
    systemIndex: 2,
    missionInSystem: 4,
    code: 'OBS-04',
    name: 'Queen’s Spires',
    scenario: 'hive_spires',
    briefing:
      'HIVE SPIRES: Twin armored Spires guard the approach to the Hive Queen’s nest. Shatter them with upgraded Bombers.',
    startingCrystals: 140,
    startingShips: ['fighter_carrier', 'bomber_carrier', 'tesla'],
    asteroidCount: 4,
    asteroidRichness: 195,
    creditReward: 540,
    nebulaHue: 342,
    waves: [
      w([
        { type: 'hive_fighter', count: 10, delay: 0.4, interval: 0.45, edge: 'pincer' },
        { type: 'acid_bomber', count: 7, delay: 1.2, interval: 0.75, edge: 'right' },
      ]),
      w([
        { type: 'obsidian_dreadnought', count: 2, delay: 0.5, interval: 2.5, edge: 'right' },
        { type: 'stalker', count: 7, delay: 1.4, interval: 0.65, edge: 'pincer' },
      ]),
      w([
        { type: 'brood_carrier', count: 2, delay: 0.4, interval: 1.8, edge: 'top_right' },
        { type: 'obsidian_dreadnought', count: 2, delay: 1.4, interval: 2.6, edge: 'bottom_right' },
        { type: 'acid_bomber', count: 6, delay: 2.4, interval: 0.75, edge: 'right' },
      ]),
    ],
  },
  {
    id: 17,
    systemIndex: 2,
    missionInSystem: 5,
    code: 'OBS-05',
    name: 'Maw Tempest',
    scenario: 'ion_storm',
    briefing:
      'ION STORM: Violent singularity ion fronts rage across four escalating waves of Obsidian Dreadnoughts and elite brood swarms.',
    startingCrystals: 145,
    startingShips: ['bomber_carrier', 'interceptor_carrier', 'tesla'],
    asteroidCount: 5,
    asteroidRichness: 210,
    creditReward: 600,
    nebulaHue: 332,
    waves: [
      w([
        { type: 'swarmer', count: 20, delay: 0.3, interval: 0.22, edge: 'pincer' },
        { type: 'dreadnought', count: 2, delay: 1.2, interval: 2.0, edge: 'right' },
      ]),
      w([
        { type: 'acid_bomber', count: 8, delay: 0.4, interval: 0.7, edge: 'pincer' },
        { type: 'stalker', count: 7, delay: 1.2, interval: 0.65, edge: 'right' },
      ]),
      w([
        { type: 'obsidian_dreadnought', count: 2, delay: 0.5, interval: 2.4, edge: 'right' },
        { type: 'brood_carrier', count: 2, delay: 1.6, interval: 2.0, edge: 'pincer' },
      ]),
      w([
        { type: 'obsidian_dreadnought', count: 3, delay: 0.5, interval: 2.5, edge: 'right' },
        { type: 'hive_fighter', count: 10, delay: 1.4, interval: 0.45, edge: 'pincer' },
      ]),
    ],
  },
  {
    id: 18,
    systemIndex: 2,
    missionInSystem: 6,
    code: 'OBS-06',
    name: 'The Hive Queen',
    scenario: 'standard',
    briefing:
      'FINAL BOSS: Destroy the Hive Queen to avenge Earth. Intercept her plasma barrages with Tesla cruisers, hammer her core with Bombers, and unleash Death Blossom.',
    startingCrystals: 165,
    startingShips: ['bomber_carrier', 'interceptor_carrier', 'tesla'],
    asteroidCount: 5,
    asteroidRichness: 220,
    creditReward: 1000,
    isBossMission: true,
    nebulaHue: 346,
    waves: [
      w([
        { type: 'stalker', count: 6, delay: 0.4, interval: 0.65, edge: 'pincer' },
        { type: 'acid_bomber', count: 6, delay: 1.0, interval: 0.75, edge: 'right' },
      ], 'WAVE 1 — ROYAL GUARD'),
      w([
        { type: 'obsidian_dreadnought', count: 2, delay: 0.5, interval: 2.4, edge: 'right' },
        { type: 'brood_carrier', count: 1, delay: 1.8, interval: 1.0, edge: 'pincer' },
      ], 'WAVE 2 — OBSIDIAN WALL'),
      w([
        { type: 'boss_queen', count: 1, delay: 0.8, interval: 1.0, edge: 'right' },
        { type: 'hive_fighter', count: 6, delay: 2.0, interval: 0.6, edge: 'pincer' },
      ], 'FINAL BOSS — THE HIVE QUEEN'),
    ],
  },
];

export function createEndlessMission(systemIndex: 0 | 1 | 2): MissionDef {
  const sys = STAR_SYSTEMS[systemIndex];
  const startingShips: SupportShipType[] =
    systemIndex === 0
      ? ['fighter_carrier', 'mining_carrier']
      : systemIndex === 1
        ? ['fighter_carrier', 'bomber_carrier', 'mining_carrier']
        : ['bomber_carrier', 'tesla', 'mining_carrier'];

  return {
    id: 100 + systemIndex,
    systemIndex,
    missionInSystem: 7,
    code: `END-${systemIndex + 1}`,
    name: `${sys.name} — Endless Survival`,
    scenario: systemIndex === 0 ? 'standard' : systemIndex === 1 ? 'meteor_storm' : 'ion_storm',
    briefing: `Hold the orbital line in ${sys.name} against infinite escalating Hive waves. Bosses arrive every 6th wave.`,
    startingCrystals: 150 + systemIndex * 45,
    startingShips,
    asteroidCount: 5,
    asteroidRichness: 160 + systemIndex * 30,
    waves: [],
    creditReward: 0,
    isEndless: true,
    nebulaHue: sys.hue,
  };
}

export function createTitleDemoMission(): MissionDef {
  return {
    id: 0,
    systemIndex: 0,
    missionInSystem: 0,
    code: 'DEMO',
    name: 'Orbital Skirmish',
    scenario: 'standard',
    briefing: '',
    startingCrystals: 200,
    startingShips: ['fighter_carrier', 'interceptor_carrier', 'bomber_carrier', 'artillery'],
    asteroidCount: 4,
    asteroidRichness: 140,
    waves: [],
    creditReward: 0,
    isEndless: true,
    nebulaHue: 210,
  };
}
