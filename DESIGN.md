# Design System — Strikefleet Omega

## Aesthetic Direction: Orbital Command Table

- **Surface Modes**:
  - **Experience Mode** on the **Title Screen** and **Live Battlefield**: full-bleed `100dvw × 100dvh` procedural space canvas leads from the first frame; UI chrome recedes into crisp perimeter instruments.
  - **Operate Mode** on the **Galactic Star Map**, **Fleet Hangar & Tech Tree**, and **Command Settings**: structured two-pane layouts with high-contrast legibility and 44px+ touch targets for tablet ergonomics.

## Color System (`color-scheme: dark`)

- **Surfaces**:
  - `--bg-void`: `#070b14` (deep void-indigo space canvas)
  - `--bg-panel`: `#0d1424` (bridge console surface)
  - `--bg-panel-elevated`: `#121c31` (interactive control / active panel)
  - `--bg-panel-scrim`: `rgba(9, 14, 26, 0.84)` (battle HUD overlay bars)
  - `--border-hairline`: `rgba(148, 163, 184, 0.22)` / `--border-strong`: `rgba(148, 163, 184, 0.42)`
- **Typography Ink**:
  - `--text-primary`: `#eef4ff`
  - `--text-secondary`: `#a5b8d4`
  - `--text-muted`: `#7b90b0`
- **Tactical Signal Roles (paired with distinct geometric silhouettes & SVG icons)**:
  - Naval Brass (`--accent-brass`: `#f0a500`): Flagship, Death Blossom, Credits, Primary CTAs
  - Tactical Cyan (`--accent-cyan`: `#38d9f5`): Starfighters, Orbital Warp Slots, Focus Rings
  - Signal Emerald (`--accent-emerald`: `#34d399`): Interceptors
  - Solar Amber (`#facc15`): Heavy Bombers
  - Crystal Violet (`--accent-violet`: `#c084fc`): Mining Ops & Crystal Economy
  - Mortar Orange (`--accent-orange`: `#fb923c`): Artillery Gunships
  - Arc Blue (`#60a5fa`): Tesla Defense Cruisers
  - Hive Crimson (`--accent-crimson`: `#f43f5e`): Insectoid Bio-Fleet, Bosses, Low-Hull Alerts

## Typography

- **Display**: `Barlow Condensed` (700/800, uppercase, tight tracking `-0.02em` on hero masthead, `clamp()` fluid sizing with `max <= 2.5x min`).
- **UI Body**: `Barlow` (400/500/600, `16px` base, `1.45` line-height).
- **Telemetry & Numerals**: `JetBrains Mono` with `font-variant-numeric: tabular-nums` exclusively for credits, crystals, waves, timers, and stat readouts.

## Motion, Post-FX & Platform Primitives

- **GPU Post-FX**: Lightweight WebGL2 pass (`src/render/webglPostFx.ts`) adds 9-tap luminance bloom, up to 4 simultaneous radial warp/explosion shockwaves, and flagship-hit chromatic aberration, with automatic Canvas2D fallback and a Settings toggle.
- **Native Web Platform**:
  - Native `<dialog>` (`showModal()`, `closedby="any"` + pointer fallback, `overscroll-behavior: contain`, `<h1>` dialog titles).
  - Feature-detected `document.startViewTransition()` with snappy non-overlapping fade timing and mandatory programmatic focus routing (`tabindex="-1"`).
  - GPU-composited `transform: scaleX()` health bars and `@media (prefers-reduced-motion: no-preference)` opt-in motion.
  - `@media (forced-colors: active)` high-contrast fallbacks.
