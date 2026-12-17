import { SynthAudio } from './audio/synthAudio';
import { createTitleDemoMission } from './campaign/missions';
import { SaveStore } from './campaign/saveStore';
import {
  PointerManager,
  ViewportTransform,
  computeViewportTransform,
} from './core/input';
import { FIXED_DT, GameLoop } from './core/loop';
import { BattleSimulation } from './game/simulation';
import { MissionDef } from './game/types';
import { SceneRenderer } from './render/sceneRenderer';
import { WebGLPostFx } from './render/webglPostFx';
import { OmegaApp } from './ui/app';
import './ui/styles.css';

const glCanvas = document.getElementById('gl-canvas') as HTMLCanvasElement;
const sceneCanvas = document.getElementById('scene-canvas') as HTMLCanvasElement;
const uiRoot = document.getElementById('ui-root') as HTMLElement;
const announcer = document.getElementById('live-announcer') as HTMLElement;

const sceneCtx = sceneCanvas.getContext('2d', { alpha: false })!;
const saveStore = new SaveStore();
const audio = new SynthAudio();
const renderer = new SceneRenderer();
const postFx = new WebGLPostFx(glCanvas);

const reducedMotionMedia = window.matchMedia('(prefers-reduced-motion: reduce)');

function isReducedMotion(): boolean {
  return reducedMotionMedia.matches || saveStore.getState().settings.reducedMotionOverride;
}

function applySettings(): void {
  const s = saveStore.getState().settings;
  audio.sfxEnabled = s.sfxEnabled;
  audio.setAmbient(s.ambientEnabled);
  postFx.enabled = s.webglFxEnabled;
  const useGl = postFx.supported && postFx.enabled;
  glCanvas.classList.toggle('stage-canvas--hidden', !useGl);
  sceneCanvas.classList.toggle('stage-canvas--hidden', useGl);
}

// Unlock Web Audio on first user interaction
window.addEventListener('pointerdown', () => audio.unlock(), { once: true });
window.addEventListener('keydown', () => audio.unlock(), { once: true });

let sim = new BattleSimulation(
  createTitleDemoMission(),
  saveStore.getState().upgrades,
  true,
);

let transform: ViewportTransform = computeViewportTransform(
  window.innerWidth,
  window.innerHeight,
);
let dpr = Math.min(window.devicePixelRatio || 1, 2);

const stageLayer = document.querySelector('.stage-layer') as HTMLElement;
const pointerManager = new PointerManager(stageLayer, {
  onPointerDown: (id, pos) => sim.handlePointerDown(id, pos),
  onPointerMove: (id, pos) => sim.handlePointerMove(id, pos),
  onPointerUp: (id, pos) => sim.handlePointerUp(id, pos),
});

function handleResize(): void {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  dpr = Math.min(window.devicePixelRatio || 1, 2);
  const pw = Math.max(1, Math.floor(vw * dpr));
  const ph = Math.max(1, Math.floor(vh * dpr));

  sceneCanvas.width = pw;
  sceneCanvas.height = ph;
  postFx.resize(pw, ph);

  transform = computeViewportTransform(vw, vh);
  pointerManager.setTransform(transform);
}

window.addEventListener('resize', handleResize);
handleResize();
applySettings();

let loop: GameLoop;

const app = new OmegaApp(uiRoot, announcer, saveStore, audio, {
  onStartMission: (mission: MissionDef) => {
    sim = new BattleSimulation(mission, saveStore.getState().upgrades, false);
    loop.setPaused(false);
    loop.setSpeed(1);
  },
  onExitToTitle: () => {
    sim = new BattleSimulation(
      createTitleDemoMission(),
      saveStore.getState().upgrades,
      true,
    );
    loop.setPaused(false);
    loop.setSpeed(1);
  },
  onTogglePause: () => {
    const next = !loop.isPaused();
    loop.setPaused(next);
    return next;
  },
  onSetPaused: (paused: boolean) => {
    loop.setPaused(paused);
  },
  onToggleSpeed: () => {
    const next = loop.getSpeed() === 1 ? 2 : 1;
    loop.setSpeed(next);
    return next;
  },
  onSettingsChanged: () => applySettings(),
  getSimulation: () => sim,
  isPaused: () => loop.isPaused(),
  getSpeed: () => loop.getSpeed(),
});

// Keyboard shortcuts during battle for desktop accessibility
window.addEventListener('keydown', (e) => {
  if (app.screen !== 'battle') return;
  if (e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLInputElement) return;
  if (e.code === 'Space') {
    e.preventDefault();
    loop.setPaused(!loop.isPaused());
  } else if (e.key === 'b' || e.key === 'B') {
    sim.triggerDeathBlossom();
  } else if (e.key === '1') {
    loop.setSpeed(1);
  } else if (e.key === '2') {
    loop.setSpeed(2);
  }
});

loop = new GameLoop({
  update: (dt) => {
    sim.update(dt);
    // Drain audio & shockwave queues
    while (sim.pendingSounds.length > 0) {
      const snd = sim.pendingSounds.shift();
      if (snd && !sim.isDemoMode) audio.play(snd);
    }
    while (sim.pendingShockwaves.length > 0) {
      const sw = sim.pendingShockwaves.shift();
      if (sw) postFx.addShockwave(sw);
    }
  },
  render: () => {
    const reduced = isReducedMotion();
    renderer.render(sceneCtx, sim, transform, dpr, reduced);
    const usedGl = postFx.render(sceneCanvas, FIXED_DT, sim.chromaticPulse, reduced);
    if (!usedGl && !sceneCanvas.classList.contains('stage-canvas--hidden')) {
      // Pure Canvas2D already visible
    }
    app.syncBattleHud(sim);
  },
});

loop.start();
