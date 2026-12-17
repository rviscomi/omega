# Aegis Omega

A tablet-first, line-drawing orbital space RTS and tower-defense web game.

**[Play Live on GitHub Pages →](https://rviscomi.github.io/omega/)**

## Features

- **Tactile Line-Drawing Combat**: Drag from any Carrier (or its active patrol beacon) with touch or mouse to trace glowing spline flight paths for your squadrons.
- **Orbital Warp-In Fleet & Mining Economy**: Harvest crystal asteroids with Mining Ops Carriers and warp in specialized support vessels into orbital slots around your Flagship.
- **7 Fleet Classes & Rock-Paper-Scissors Tactics**:
  - **OMEGA Flagship**: Command hub equipped with the screen-clearing **Death Blossom** ultimate.
  - **Starfighter Carrier**: Fast frontline swarm interception.
  - **Interceptor Carrier**: High-speed air superiority against Acid Bombers & Stalkers.
  - **Heavy Bomber Carrier**: Armor-piercing torpedoes for Brood Carriers, Dreadnoughts & Bosses.
  - **Mining Ops Carrier**: Automated or path-directed crystal harvesting.
  - **Artillery Gunship**: Tap anywhere on the battlefield for delayed AoE plasma salvos.
  - **Tesla Defense Cruiser**: Automated point-defense chain lightning + tap EMP shockwave.
- **18-Mission Multi-System Campaign + Endless Survival**: Battle across *Sol Remnant*, *Proxima Drift*, and *Obsidian Maw*, culminating in 3 multi-phase boss fights (*Hive Overlord*, *Leviathan Dreadnought*, and *The Hive Queen*), with a persistent Hangar & Tech Tree (`localStorage` + JSON export/import).
- **Procedural Vector Art, WebGL2 Post-FX & Web Audio**: Zero external raster or audio assets—crisp procedural Canvas2D vector hulls piped through a lightweight WebGL2 bloom, radial shockwave, and chromatic pulse shader (with classic 2D & reduced-motion toggles) plus synthesized Web Audio SFX.

## Controls

| Action | Touch / Mouse | Keyboard |
| :--- | :--- | :--- |
| Draw squadron path | Drag from Carrier or path beacon | — |
| Fire Artillery | Tap anywhere on battlefield when ready | — |
| Warp reinforcement | Tap ship in Warp Dock → tap open orbital slot (or double-tap ship) | — |
| Trigger Death Blossom | Tap **Death Blossom** button or Flagship at 100% | `B` |
| Tesla EMP Burst | Tap Tesla Cruiser when charged | — |
| Pause / Speed | Top HUD controls | `Space` / `1` / `2` |

## Local Development

```sh
npm install
npm run dev
```

### Scripts

- `npm run dev` — Start the Vite dev server
- `npm test` — Run the Vitest unit test suite
- `npm run build` — Typecheck (`tsc --noEmit`) and build production bundle to `dist/`
