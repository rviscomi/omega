# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

TypeScript + Vite + HTML5 Canvas2D (procedural vector art) + lightweight WebGL2 post-processing FX (bloom, radial shockwave distortion, chromatic pulse) + procedural Web Audio API + Vitest.

## Users

Players who remember and love *Strikefleet Omega* (2012) or tactile tablet/desktop real-time space strategy games—playing on iPad/tablet touchscreens (landscape) or desktop mouse in bite-sized 3–5 minute mission sessions or extended campaign/endless runs.

## Product Purpose

Deliver a faithful, responsive, zero-asset-dependency web clone of *Strikefleet Omega*: a line-drawing real-time space strategy and tower-defense hybrid where the player commands humanity's last fleet across a multi-system campaign against an insectoid Hive invasion.

## Positioning

Combines single-finger/mouse spline flight-path drawing, orbital warp-in fleet construction fueled by asteroid mining, rock-paper-scissors squadron tactics, tap-to-fire artillery, Tesla point defense, and a dramatic Death Blossom ultimate—all rendered with crisp procedural sci-fi vector art and GPU-accelerated WebGL2 bloom and shockwaves, with zero pay-to-win grind.

## Operating Context

- Full-viewport landscape tablet browser (`1024×768`, `1180×820`) and desktop browser (`1440×900`).
- Fast-paced combat requiring simultaneous or rapid alternating gestures (drag flight paths, tap artillery targets, tap warp slots, trigger Death Blossom).
- Persistent campaign progress across sessions via `localStorage` with JSON export/import.

## Capabilities and Constraints

- **Core Combat**: Flagship (Death Blossom ultimate, orbital warp slots), 6 support ship classes (Starfighter, Interceptor, Bomber, Mining, Artillery, Tesla), 3 strike craft types, 6 standard Hive enemy classes, and 3 multi-phase bosses (*Hive Overlord*, *Leviathan Dreadnought*, *The Hive Queen*).
- **Campaign**: 3 star systems × 6 scripted missions (18 missions total), 1–3 star ratings, Endless Survival mode per system, full Hangar & Tech Tree upgrades.
- **Visuals & Audio**: Procedural sci-fi vector/canvas art (no external raster/audio assets), WebGL2 post-FX with a classic 2D fallback toggle, procedural Web Audio SFX.
- **Accessibility**: `prefers-reduced-motion` support, keyboard shortcuts alongside touch/mouse, high-contrast tactical legibility, ARIA live announcements for wave/boss events, and generous 44px+ touch targets.

## Brand Commitments

- **Aegis Omega** — original tactical space-fleet title inspired by classic line-drawing space RTS games.
- Procedural sci-fi vector aesthetic with dramatic, high-craft visual effects.

## Product Principles

1. **The battlefield is the hero**: During combat, the tactical space arena owns the viewport; HUD instruments sit cleanly on the perimeter without obstructing sightlines or drag gestures.
2. **Tactile immediacy**: Every drag, warp-in, laser hit, artillery blast, and Death Blossom feels crisp, responsive, and physically impactful via visual shockwaves and synthesized audio.
3. **Readable chaos**: Even with 60+ craft, projectiles, and explosions on screen, faction silhouettes, path colors, and threat telegraphs remain instantly legible.
4. **Fair progression**: Credits and upgrades reward tactical mastery and survival—never artificial paywalls.
