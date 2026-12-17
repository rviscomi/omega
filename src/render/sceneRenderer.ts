import { ViewportTransform } from '../core/input';
import { WORLD_HEIGHT, WORLD_WIDTH, clamp } from '../core/math';
import { SHIP_CATALOG } from '../game/balance';
import { BattleSimulation } from '../game/simulation';
import { SupportShipType } from '../game/types';
import {
  drawEnemyShip,
  drawFlagship,
  drawStrikeCraft,
  drawSupportShip,
} from './sprites';

interface Star {
  x: number;
  y: number;
  size: number;
  layer: number;
  alpha: number;
}

export class SceneRenderer {
  private stars: Star[] = [];

  constructor() {
    // Deterministic seeded parallax starfield
    let seed = 4219;
    const nextRand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    for (let i = 0; i < 160; i++) {
      const layer = i < 90 ? 1 : i < 135 ? 2 : 3;
      this.stars.push({
        x: nextRand() * WORLD_WIDTH,
        y: nextRand() * WORLD_HEIGHT,
        size: layer === 1 ? 1.0 : layer === 2 ? 1.5 : 2.1,
        layer,
        alpha: 0.25 + nextRand() * 0.65,
      });
    }
  }

  public render(
    ctx: CanvasRenderingContext2D,
    sim: BattleSimulation,
    transform: ViewportTransform,
    dpr: number,
    reducedMotion: boolean,
  ): void {
    const w = transform.viewWidth;
    const h = transform.viewHeight;

    ctx.save();
    ctx.scale(dpr, dpr);

    // Deep space background with system-tinted nebula glow
    const hue = sim.mission.nebulaHue;
    ctx.fillStyle = '#070b14';
    ctx.fillRect(0, 0, w, h);

    const neb1 = ctx.createRadialGradient(
      w * 0.75,
      h * 0.28,
      20,
      w * 0.75,
      h * 0.28,
      Math.max(w, h) * 0.65,
    );
    neb1.addColorStop(0, `hsla(${hue}, 65%, 24%, 0.32)`);
    neb1.addColorStop(0.55, `hsla(${(hue + 28) % 360}, 55%, 14%, 0.14)`);
    neb1.addColorStop(1, 'rgba(7, 11, 20, 0)');
    ctx.fillStyle = neb1;
    ctx.fillRect(0, 0, w, h);

    const neb2 = ctx.createRadialGradient(
      w * 0.2,
      h * 0.8,
      10,
      w * 0.2,
      h * 0.8,
      Math.max(w, h) * 0.45,
    );
    neb2.addColorStop(0, 'rgba(24, 58, 96, 0.24)');
    neb2.addColorStop(1, 'rgba(7, 11, 20, 0)');
    ctx.fillStyle = neb2;
    ctx.fillRect(0, 0, w, h);

    // Apply logical 1280x720 transform + micro screen shake
    const shakeX =
      !reducedMotion && sim.screenShake > 0.2
        ? (Math.random() - 0.5) * sim.screenShake * 1.4
        : 0;
    const shakeY =
      !reducedMotion && sim.screenShake > 0.2
        ? (Math.random() - 0.5) * sim.screenShake * 1.4
        : 0;

    ctx.translate(transform.offsetX + shakeX, transform.offsetY + shakeY);
    ctx.scale(transform.scale, transform.scale);

    this.drawStarfield(ctx, sim.time, reducedMotion);
    this.drawDefensePerimeter(ctx, sim);
    this.drawOrbitalSlots(ctx, sim);
    this.drawAsteroids(ctx, sim);
    this.drawFlightPaths(ctx, sim);
    this.drawArtilleryReticles(ctx, sim);

    // Flagship
    drawFlagship(
      ctx,
      sim.flagship.x,
      sim.flagship.y,
      sim.flagship.blossomCharge,
      sim.flagship.hitFlash,
      sim.time,
    );
    this.drawHealthArc(
      ctx,
      sim.flagship.x,
      sim.flagship.y,
      sim.flagship.radius + 9,
      sim.flagship.hp / sim.flagship.maxHp,
      '#38d9f5',
    );

    // Support ships
    for (const s of sim.supportShips) {
      if (sim.selectedShipId === s.id) {
        ctx.save();
        ctx.strokeStyle = 'rgba(240, 165, 0, 0.85)';
        ctx.lineWidth = 2;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.radius + 12, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      drawSupportShip(ctx, s.type, s.x, s.y, s.warpProgress, s.hitFlash, sim.time);
      if (s.hp < s.maxHp) {
        this.drawHealthArc(
          ctx,
          s.x,
          s.y,
          s.radius + 6,
          s.hp / s.maxHp,
          SHIP_CATALOG[s.type].accentColor,
        );
      }
      // Cooldown ring for Artillery / Tesla EMP
      if (s.type === 'artillery' && s.warpProgress >= 1) {
        const readyRatio = clamp(1 - s.cooldown / Math.max(0.1, s.maxCooldown), 0, 1);
        this.drawCooldownRing(ctx, s.x, s.y, s.radius + 10, readyRatio, '#fb923c');
      } else if (s.type === 'tesla' && s.warpProgress >= 1 && s.specialCooldown <= 0) {
        ctx.strokeStyle = 'rgba(96, 165, 250, 0.55)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.radius + 9 + Math.sin(sim.time * 6) * 2, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    // Strike craft + motion ribbons
    for (const c of sim.strikeCraft) {
      const trailColor =
        c.type === 'fighter'
          ? 'rgba(56, 217, 245, 0.4)'
          : c.type === 'interceptor'
            ? 'rgba(52, 211, 153, 0.4)'
            : c.type === 'bomber'
              ? 'rgba(250, 204, 21, 0.4)'
              : 'rgba(192, 132, 252, 0.4)';

      if (c.trail.length >= 2) {
        ctx.strokeStyle = trailColor;
        ctx.lineWidth = c.type === 'bomber' ? 2.4 : 1.6;
        ctx.beginPath();
        ctx.moveTo(c.trail[0].x, c.trail[0].y);
        for (let i = 1; i < c.trail.length; i++) {
          ctx.lineTo(c.trail[i].x, c.trail[i].y);
        }
        ctx.stroke();
      }
      drawStrikeCraft(ctx, c.type, c.x, c.y, c.angle);
    }

    // Enemies & Boss telegraphs
    for (const e of sim.enemies) {
      if (e.beamTelegraphTimer > 0) {
        const endX = e.x + Math.cos(e.beamAngle) * 1150;
        const endY = e.y + Math.sin(e.beamAngle) * 1150;
        ctx.save();
        ctx.strokeStyle = 'rgba(244, 63, 94, 0.55)';
        ctx.lineWidth = 4;
        ctx.setLineDash([12, 8]);
        ctx.beginPath();
        ctx.moveTo(e.x - e.radius * 0.7, e.y);
        ctx.lineTo(endX, endY);
        ctx.stroke();
        ctx.restore();
      }

      drawEnemyShip(ctx, e.type, e.x, e.y, e.angle, e.radius, e.hitFlash, sim.time);

      if (e.hp < e.maxHp && !e.isBoss) {
        this.drawEnemyHpBar(ctx, e.x, e.y - e.radius - 8, e.radius * 1.8, e.hp / e.maxHp);
      }
    }

    // Additive pass for beams, projectiles, and particles
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    this.drawBeams(ctx, sim);
    this.drawProjectiles(ctx, sim);
    this.drawParticles(ctx, sim);
    ctx.restore();

    // Floating crystal popups
    for (const f of sim.floatingTexts) {
      const alpha = clamp(f.life / f.maxLife, 0, 1);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = '600 14px "JetBrains Mono", monospace';
      ctx.fillStyle = f.color;
      ctx.textAlign = 'center';
      ctx.fillText(f.text, f.x, f.y);
      ctx.restore();
    }

    ctx.restore();
  }

  private drawStarfield(
    ctx: CanvasRenderingContext2D,
    time: number,
    reducedMotion: boolean,
  ): void {
    const speedMult = reducedMotion ? 0 : 1;
    for (const s of this.stars) {
      const drift = s.layer * 7 * speedMult;
      const x = ((s.x - time * drift) % WORLD_WIDTH + WORLD_WIDTH) % WORLD_WIDTH;
      ctx.fillStyle = `rgba(218, 232, 255, ${s.alpha})`;
      ctx.fillRect(x, s.y, s.size, s.size);
    }
  }

  private drawDefensePerimeter(
    ctx: CanvasRenderingContext2D,
    sim: BattleSimulation,
  ): void {
    ctx.save();
    ctx.strokeStyle = 'rgba(56, 217, 245, 0.11)';
    ctx.lineWidth = 1.2;
    ctx.setLineDash([6, 10]);
    ctx.beginPath();
    ctx.arc(sim.flagship.x, sim.flagship.y, 195, -Math.PI * 0.45, Math.PI * 0.45);
    ctx.stroke();
    ctx.restore();
  }

  private drawOrbitalSlots(ctx: CanvasRenderingContext2D, sim: BattleSimulation): void {
    const highlight = sim.selectedWarpShip !== null;
    for (const slot of sim.slots) {
      if (slot.shipId !== null) continue;
      ctx.save();
      ctx.translate(slot.x, slot.y);
      ctx.strokeStyle = highlight
        ? 'rgba(56, 217, 245, 0.85)'
        : 'rgba(148, 163, 184, 0.25)';
      ctx.lineWidth = highlight ? 2.2 : 1.2;
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.arc(0, 0, highlight ? 25 + Math.sin(sim.time * 6) * 2 : 21, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      if (highlight) {
        ctx.fillStyle = 'rgba(56, 217, 245, 0.12)';
        ctx.fill();
        ctx.fillStyle = '#38d9f5';
        ctx.font = '600 10px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText('WARP', 0, 4);
      }
      ctx.restore();
    }
  }

  private drawAsteroids(ctx: CanvasRenderingContext2D, sim: BattleSimulation): void {
    for (const a of sim.asteroids) {
      ctx.save();
      ctx.translate(a.x, a.y);
      ctx.rotate(a.rotation);

      ctx.fillStyle = '#1b2234';
      ctx.strokeStyle = a.crystals > 0 ? '#6d4c9c' : '#334155';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      a.vertices.forEach((v, idx) => {
        if (idx === 0) ctx.moveTo(v.x, v.y);
        else ctx.lineTo(v.x, v.y);
      });
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Crystal veins proportional to remaining yield
      const ratio = a.maxCrystals > 0 ? a.crystals / a.maxCrystals : 0;
      if (ratio > 0.05) {
        ctx.fillStyle = '#c084fc';
        const shards = Math.ceil(ratio * 4);
        for (let i = 0; i < shards; i++) {
          const ang = (i / 4) * Math.PI * 2 + 0.4;
          const r = a.radius * 0.42;
          ctx.beginPath();
          ctx.moveTo(Math.cos(ang) * r, Math.sin(ang) * r);
          ctx.lineTo(Math.cos(ang + 0.35) * (r * 0.4), Math.sin(ang + 0.35) * (r * 0.4));
          ctx.lineTo(Math.cos(ang - 0.35) * (r * 0.4), Math.sin(ang - 0.35) * (r * 0.4));
          ctx.closePath();
          ctx.fill();
        }
      }
      ctx.restore();

      if (a.crystals > 0) {
        ctx.fillStyle = 'rgba(216, 180, 254, 0.8)';
        ctx.font = '500 11px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(`${a.crystals}`, a.x, a.y + a.radius + 14);
      }
    }
  }

  private drawFlightPaths(ctx: CanvasRenderingContext2D, sim: BattleSimulation): void {
    // Active carrier paths
    for (const s of sim.supportShips) {
      if (s.flightPath.length < 2) continue;
      this.strokeSpline(
        ctx,
        s.flightPath,
        SHIP_CATALOG[s.type].accentColor,
        0.52,
        sim.time,
        false,
      );
    }

    // Live user-drawn draft paths
    for (const draft of sim.draftPaths.values()) {
      if (draft.points.length < 2) continue;
      this.strokeSpline(
        ctx,
        draft.points,
        SHIP_CATALOG[draft.shipType as SupportShipType].accentColor,
        0.95,
        sim.time,
        true,
      );
    }
  }

  private strokeSpline(
    ctx: CanvasRenderingContext2D,
    pts: Array<{ x: number; y: number }>,
    color: string,
    alpha: number,
    time: number,
    isDraft: boolean,
  ): void {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = color;
    ctx.lineWidth = isDraft ? 3.5 : 2.2;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.setLineDash(isDraft ? [10, 6] : [8, 10]);
    ctx.lineDashOffset = -time * 48;

    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) {
      ctx.lineTo(pts[i].x, pts[i].y);
    }
    ctx.stroke();
    ctx.setLineDash([]);

    // Endpoint patrol beacon
    const end = pts[pts.length - 1];
    ctx.beginPath();
    ctx.arc(end.x, end.y, isDraft ? 10 : 7, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(end.x, end.y, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  private drawArtilleryReticles(
    ctx: CanvasRenderingContext2D,
    sim: BattleSimulation,
  ): void {
    for (const r of sim.artilleryReticles) {
      const t = 1 - r.life / r.maxLife;
      ctx.save();
      ctx.translate(r.x, r.y);
      ctx.strokeStyle = `rgba(251, 146, 60, ${0.45 + t * 0.5})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, r.radius * (1.05 - t * 0.15), 0, Math.PI * 2);
      ctx.stroke();

      // Inner shrinking impact ring
      ctx.beginPath();
      ctx.arc(0, 0, Math.max(4, r.radius * (1 - t)), 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  private drawBeams(ctx: CanvasRenderingContext2D, sim: BattleSimulation): void {
    for (const b of sim.beams) {
      const alpha = clamp(b.life / b.maxLife, 0, 1);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = b.color;
      ctx.lineWidth = b.width * (0.6 + alpha * 0.5);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(b.x1, b.y1);
      if (b.jagged) {
        const steps = 5;
        for (let i = 1; i < steps; i++) {
          const t = i / steps;
          const mx = b.x1 + (b.x2 - b.x1) * t + (Math.random() - 0.5) * 16;
          const my = b.y1 + (b.y2 - b.y1) * t + (Math.random() - 0.5) * 16;
          ctx.lineTo(mx, my);
        }
      }
      ctx.lineTo(b.x2, b.y2);
      ctx.stroke();

      // Bright white core
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = Math.max(1, b.width * 0.35);
      ctx.stroke();
      ctx.restore();
    }
  }

  private drawProjectiles(ctx: CanvasRenderingContext2D, sim: BattleSimulation): void {
    for (const p of sim.projectiles) {
      ctx.save();
      ctx.fillStyle = p.color;
      if (p.kind === 'fighter_laser' || p.kind === 'interceptor_pulse') {
        const angle = Math.atan2(p.vy, p.vx);
        ctx.translate(p.x, p.y);
        ctx.rotate(angle);
        ctx.fillRect(-7, -1.6, 14, 3.2);
      } else {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  private drawParticles(ctx: CanvasRenderingContext2D, sim: BattleSimulation): void {
    for (const p of sim.particles) {
      const t = 1 - p.life / p.maxLife;
      const alpha = clamp(p.life / p.maxLife, 0, 1);
      ctx.save();
      ctx.globalAlpha = alpha;
      if (p.kind === 'ring') {
        ctx.strokeStyle = p.color;
        ctx.lineWidth = Math.max(1, 3.2 * (1 - t));
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (0.25 + t * 0.95), 0, Math.PI * 2);
        ctx.stroke();
      } else {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (1 - t * 0.4), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  private drawHealthArc(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    radius: number,
    ratio: number,
    color: string,
  ): void {
    const r = clamp(ratio, 0, 1);
    ctx.save();
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.7)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x, y, radius, Math.PI * 0.7, Math.PI * 1.3);
    ctx.stroke();

    ctx.strokeStyle = r < 0.3 ? '#f43f5e' : color;
    ctx.beginPath();
    ctx.arc(x, y, radius, Math.PI * 0.7, Math.PI * (0.7 + 0.6 * r));
    ctx.stroke();
    ctx.restore();
  }

  private drawCooldownRing(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    radius: number,
    ratio: number,
    color: string,
  ): void {
    ctx.save();
    ctx.strokeStyle = ratio >= 1 ? color : 'rgba(251, 146, 60, 0.35)';
    ctx.lineWidth = ratio >= 1 ? 2.2 : 1.5;
    ctx.beginPath();
    ctx.arc(x, y, radius, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * ratio);
    ctx.stroke();
    ctx.restore();
  }

  private drawEnemyHpBar(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    width: number,
    ratio: number,
  ): void {
    const w = Math.max(20, width);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.8)';
    ctx.fillRect(x - w * 0.5, y, w, 3.5);
    ctx.fillStyle = '#fb7185';
    ctx.fillRect(x - w * 0.5, y, w * clamp(ratio, 0, 1), 3.5);
  }
}
