import { Vec2, WORLD_HEIGHT, WORLD_WIDTH, clamp } from './math';

export interface ViewportTransform {
  scale: number;
  offsetX: number;
  offsetY: number;
  viewWidth: number;
  viewHeight: number;
}

export function computeViewportTransform(
  viewWidth: number,
  viewHeight: number,
): ViewportTransform {
  const scaleX = viewWidth / WORLD_WIDTH;
  const scaleY = viewHeight / WORLD_HEIGHT;
  const scale = Math.min(scaleX, scaleY);
  const offsetX = (viewWidth - WORLD_WIDTH * scale) * 0.5;
  const offsetY = (viewHeight - WORLD_HEIGHT * scale) * 0.5;
  return { scale, offsetX, offsetY, viewWidth, viewHeight };
}

export function clientToWorld(
  clientX: number,
  clientY: number,
  rect: DOMRect,
  transform: ViewportTransform,
): Vec2 {
  const localX = clientX - rect.left;
  const localY = clientY - rect.top;
  return {
    x: clamp((localX - transform.offsetX) / transform.scale, 0, WORLD_WIDTH),
    y: clamp((localY - transform.offsetY) / transform.scale, 0, WORLD_HEIGHT),
  };
}

export interface PointerGestureHandlers {
  onPointerDown: (pointerId: number, worldPos: Vec2) => void;
  onPointerMove: (pointerId: number, worldPos: Vec2) => void;
  onPointerUp: (pointerId: number, worldPos: Vec2) => void;
}

/**
 * Unified multi-touch + mouse pointer manager bound to the battlefield canvas.
 * Supports simultaneous path-drawing and tap gestures on tablets.
 */
export class PointerManager {
  private activePointers = new Set<number>();
  private transform: ViewportTransform = computeViewportTransform(
    WORLD_WIDTH,
    WORLD_HEIGHT,
  );

  constructor(
    private readonly element: HTMLElement,
    private readonly handlers: PointerGestureHandlers,
  ) {
    this.element.addEventListener('pointerdown', this.handleDown);
    this.element.addEventListener('pointermove', this.handleMove);
    this.element.addEventListener('pointerup', this.handleUp);
    this.element.addEventListener('pointercancel', this.handleUp);
  }

  setTransform(transform: ViewportTransform): void {
    this.transform = transform;
  }

  private toWorld(e: PointerEvent): Vec2 {
    const rect = this.element.getBoundingClientRect();
    return clientToWorld(e.clientX, e.clientY, rect, this.transform);
  }

  private handleDown = (e: PointerEvent): void => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    e.preventDefault();
    this.activePointers.add(e.pointerId);
    try {
      this.element.setPointerCapture(e.pointerId);
    } catch {
      // Ignore synthetic events without capture support
    }
    this.handlers.onPointerDown(e.pointerId, this.toWorld(e));
  };

  private handleMove = (e: PointerEvent): void => {
    if (!this.activePointers.has(e.pointerId)) return;
    e.preventDefault();
    this.handlers.onPointerMove(e.pointerId, this.toWorld(e));
  };

  private handleUp = (e: PointerEvent): void => {
    if (!this.activePointers.has(e.pointerId)) return;
    e.preventDefault();
    this.activePointers.delete(e.pointerId);
    this.handlers.onPointerUp(e.pointerId, this.toWorld(e));
  };

  destroy(): void {
    this.element.removeEventListener('pointerdown', this.handleDown);
    this.element.removeEventListener('pointermove', this.handleMove);
    this.element.removeEventListener('pointerup', this.handleUp);
    this.element.removeEventListener('pointercancel', this.handleUp);
  }
}
