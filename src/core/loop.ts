export const FIXED_DT = 1 / 60;
const MAX_FRAME_DT = 0.1;

export interface LoopCallbacks {
  update: (dt: number) => void;
  render: (alpha: number) => void;
}

export class GameLoop {
  private rafId: number | null = null;
  private lastTime = 0;
  private accumulator = 0;
  private paused = false;
  private speedMultiplier = 1;
  private fpsSamples: number[] = [];
  public fps = 60;

  constructor(private readonly callbacks: LoopCallbacks) {}

  start(): void {
    if (this.rafId !== null) return;
    this.lastTime = performance.now();
    this.accumulator = 0;
    const tick = (now: number) => {
      this.rafId = requestAnimationFrame(tick);
      const rawDt = Math.min((now - this.lastTime) / 1000, MAX_FRAME_DT);
      this.lastTime = now;

      if (rawDt > 0) {
        this.fpsSamples.push(1 / rawDt);
        if (this.fpsSamples.length > 30) this.fpsSamples.shift();
        this.fps =
          this.fpsSamples.reduce((sum, v) => sum + v, 0) / this.fpsSamples.length;
      }

      if (!this.paused) {
        this.accumulator += rawDt * this.speedMultiplier;
        let steps = 0;
        while (this.accumulator >= FIXED_DT && steps < 6) {
          this.callbacks.update(FIXED_DT);
          this.accumulator -= FIXED_DT;
          steps++;
        }
      }

      this.callbacks.render(this.accumulator / FIXED_DT);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  stop(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  setPaused(paused: boolean): void {
    this.paused = paused;
  }

  isPaused(): boolean {
    return this.paused;
  }

  setSpeed(multiplier: 1 | 2): void {
    this.speedMultiplier = multiplier;
  }

  getSpeed(): number {
    return this.speedMultiplier;
  }
}
