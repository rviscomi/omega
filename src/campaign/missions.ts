import { MissionDef, SupportShipType, WaveDef } from '../game/types';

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
    briefing:
      'Earth is gone. Drag from your Starfighter Carrier to draw intercept paths and protect the Flagship from Hive scout swarms.',
    startingCrystals: 80,
    startingShips: ['fighter_carrier', 'mining_carrier'],
    asteroidCount: 3,
    asteroidRichness: 90,
    creditReward: 120,
    nebulaHue: 205,
    waves: [
      w([{ type: 'swarmer', count: 5, delay: 0.5, interval: 0.65, edge: 'right' }], 'WAVE 1 — SCOUT SWARM'),
      w([{ type: 'swarmer', count: 8, delay: 0.4, interval: 0.52, edge: 'right' }], 'WAVE 2 — FORWARD SCREEN'),
      w(
        [
          { type: 'swarmer', count: 7, delay: 0.3, interval: 0.45, edge: 'top_right' },
          { type: 'hive_fighter', count: 3, delay: 1.8, interval: 0.9, edge: 'bottom_right' },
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
    name: 'Crystal Harvest',
    briefing:
      'Harvest crystal asteroids with your Mining Carrier and warp in an Artillery Gunship to shatter dense swarms.',
    startingCrystals: 110,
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
    name: 'Corrosive Skies',
    briefing:
      'Acid Bombers bypass frontlines to melt your carriers. Tap anywhere to shell clusters with Artillery and unlock Interceptors.',
    startingCrystals: 120,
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
    name: 'Air Superiority',
    briefing:
      'Deploy Interceptor Carriers to shred enemy Acid Bombers and Stalkers before they reach your orbital ring.',
    startingCrystals: 130,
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
    name: 'Heavy Vanguard',
    briefing:
      'Armored Brood Carriers have entered Sol. Hold the line and unlock Heavy Bombers to crack their chitin.',
    startingCrystals: 150,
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
    briefing:
      'BOSS ENCOUNTER: The Sol Sector Hive Overlord is advancing. Focus Heavy Bombers on its hull and clear brood surges with Death Blossom.',
    startingCrystals: 180,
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
    briefing:
      'Welcome to Proxima Drift. Rich crystal fields fuel rapid fleet expansion—watch for Stalker Destroyers flanking from the edges.',
    startingCrystals: 140,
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
    name: 'Crimson Siege',
    briefing:
      'First sighting of Crimson Dreadnoughts. Route Heavy Bombers directly onto their armored carapace while Interceptors guard your flank.',
    startingCrystals: 160,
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
    name: 'Arc Defense',
    briefing:
      'Overwhelming enemy projectile barrages ahead. Clear this sector to unlock the Tesla Defense Cruiser for automated point-defense.',
    startingCrystals: 170,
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
    name: 'Lightning Wall',
    briefing:
      'Test your new Tesla Cruiser against dense pincer assaults. Tap the Tesla Cruiser when charged to unleash an EMP shockwave.',
    startingCrystals: 180,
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
    name: 'Brood Armada',
    briefing:
      'Multiple Brood Carriers are flooding the sector. Combine Artillery barrages with Bomber strikes before swarms overwhelm the perimeter.',
    startingCrystals: 200,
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
    briefing:
      'BOSS ENCOUNTER: The Leviathan Dreadnought carries a sweeping thermal lance. Deploy Bombers, Tesla defense, and Death Blossom.',
    startingCrystals: 220,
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
    briefing:
      'Entering the Obsidian Maw. Obsidian Big Berthas carry ultra-dense carapace—upgraded Heavy Bombers are mandatory.',
    startingCrystals: 210,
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
    name: 'Pincer Storm',
    briefing:
      'Relentless multi-angle flanking from Stalkers and Acid Bombers. Keep Interceptors patrolling high and low corridors.',
    startingCrystals: 220,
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
    name: 'Iron Gauntlet',
    briefing:
      'Wave after wave of armored capital ships. Prioritize mining early so you can fill every orbital warp slot.',
    startingCrystals: 230,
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
    name: 'Queen’s Guard',
    briefing:
      'Elite Hive escorts guard the approach to the Queen’s nest. Every ship class in your fleet will be tested.',
    startingCrystals: 250,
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
    name: 'Threshold of the Maw',
    briefing:
      'The final barrier before the Hive Queen. Survive four escalating waves of Obsidian Dreadnoughts and elite brood swarms.',
    startingCrystals: 260,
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
    briefing:
      'FINAL BOSS: Destroy the Hive Queen to avenge Earth. Intercept her plasma barrages with Tesla cruisers, hammer her core with Bombers, and unleash Death Blossom.',
    startingCrystals: 300,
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
