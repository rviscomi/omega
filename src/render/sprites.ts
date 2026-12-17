import { EnemyType, StrikeCraftType, UpgradeableShipType } from '../game/types';

/**
 * Procedural sci-fi vector drawing helpers for crisp, scalable ships,
 * strike craft, and insectoid Hive bio-vessels.
 * Uses geometric naval silhouettes for the Human Fleet (titanium + cyan/amber)
 * and segmented organic chitin silhouettes for the Hive (crimson/violet/acid).
 */
export function drawFlagship(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  blossomCharge: number,
  hitFlash: number,
  time: number,
): void {
  ctx.save();
  ctx.translate(x, y);

  // Subtle engine plume
  const flicker = 0.85 + Math.sin(time * 24) * 0.15;
  const engGrad = ctx.createRadialGradient(-44, 0, 2, -48, 0, 32 * flicker);
  engGrad.addColorStop(0, 'rgba(56, 217, 245, 0.95)');
  engGrad.addColorStop(0.5, 'rgba(56, 217, 245, 0.35)');
  engGrad.addColorStop(1, 'rgba(56, 217, 245, 0)');
  ctx.fillStyle = engGrad;
  ctx.beginPath();
  ctx.ellipse(-48, 0, 28 * flicker, 16, 0, 0, Math.PI * 2);
  ctx.fill();

  // Outer wing pylons
  ctx.fillStyle = hitFlash > 0 ? '#ffffff' : '#1e293b';
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(46, 0);
  ctx.lineTo(14, -22);
  ctx.lineTo(-20, -34);
  ctx.lineTo(-42, -26);
  ctx.lineTo(-34, -10);
  ctx.lineTo(-42, 0);
  ctx.lineTo(-34, 10);
  ctx.lineTo(-42, 26);
  ctx.lineTo(-20, 34);
  ctx.lineTo(14, 22);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Inner armored spine
  ctx.fillStyle = hitFlash > 0 ? '#fef08a' : '#334155';
  ctx.beginPath();
  ctx.moveTo(44, 0);
  ctx.lineTo(10, -13);
  ctx.lineTo(-28, -12);
  ctx.lineTo(-36, 0);
  ctx.lineTo(-28, 12);
  ctx.lineTo(10, 13);
  ctx.closePath();
  ctx.fill();

  // Naval brass command stripes
  ctx.strokeStyle = '#f0a500';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(22, -10);
  ctx.lineTo(-14, -22);
  ctx.moveTo(22, 10);
  ctx.lineTo(-14, 22);
  ctx.stroke();

  // Central Death Blossom Reactor Core
  const chargeRatio = blossomCharge / 100;
  const coreRadius = 8 + chargeRatio * 4;
  const pulse = chargeRatio >= 1 ? 0.75 + Math.sin(time * 10) * 0.25 : 0.6;
  ctx.fillStyle = chargeRatio >= 1 ? `rgba(250, 204, 21, ${pulse})` : 'rgba(56, 217, 245, 0.8)';
  ctx.beginPath();
  ctx.arc(4, 0, coreRadius, 0, Math.PI * 2);
  ctx.fill();

  if (chargeRatio >= 1) {
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.75)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(4, 0, 18 + Math.sin(time * 6) * 4, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.restore();
}

export function drawSupportShip(
  ctx: CanvasRenderingContext2D,
  type: UpgradeableShipType,
  x: number,
  y: number,
  warpProgress: number,
  hitFlash: number,
  time: number,
): void {
  if (type === 'flagship') {
    drawFlagship(ctx, x, y, 50, hitFlash, time);
    return;
  }

  ctx.save();
  ctx.translate(x, y);

  if (warpProgress < 1) {
    const scaleX = 0.2 + warpProgress * 0.8;
    const scaleY = 1.6 - warpProgress * 0.6;
    ctx.scale(scaleX, scaleY);
    ctx.globalAlpha = Math.max(0.25, warpProgress);
  }

  const hullColor = hitFlash > 0 ? '#ffffff' : '#243247';
  const trimColor =
    type === 'fighter_carrier'
      ? '#38d9f5'
      : type === 'interceptor_carrier'
        ? '#34d399'
        : type === 'bomber_carrier'
          ? '#facc15'
          : type === 'mining_carrier'
            ? '#c084fc'
            : type === 'artillery'
              ? '#fb923c'
              : '#60a5fa';

  // Engine glow
  ctx.fillStyle = trimColor;
  ctx.globalAlpha *= 0.65;
  ctx.beginPath();
  ctx.ellipse(-22, 0, 10, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = warpProgress < 1 ? Math.max(0.25, warpProgress) : 1;

  ctx.fillStyle = hullColor;
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 1.4;

  if (type === 'artillery') {
    // Heavy twin-barrel mortar hull
    ctx.beginPath();
    ctx.moveTo(24, -7);
    ctx.lineTo(24, -2);
    ctx.lineTo(10, -2);
    ctx.lineTo(10, 2);
    ctx.lineTo(24, 2);
    ctx.lineTo(24, 7);
    ctx.lineTo(-14, 15);
    ctx.lineTo(-22, 9);
    ctx.lineTo(-22, -9);
    ctx.lineTo(-14, -15);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (type === 'tesla') {
    // Octagonal capacitor ring cruiser
    ctx.beginPath();
    ctx.moveTo(20, 0);
    ctx.lineTo(10, -16);
    ctx.lineTo(-12, -16);
    ctx.lineTo(-20, 0);
    ctx.lineTo(-12, 16);
    ctx.lineTo(10, 16);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Pulsing coil core
    ctx.strokeStyle = trimColor;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 7 + Math.sin(time * 9) * 1.5, 0, Math.PI * 2);
    ctx.stroke();
  } else if (type === 'mining_carrier') {
    // Industrial catamaran barge
    ctx.beginPath();
    ctx.moveTo(20, -12);
    ctx.lineTo(20, -5);
    ctx.lineTo(4, -5);
    ctx.lineTo(4, 5);
    ctx.lineTo(20, 5);
    ctx.lineTo(20, 12);
    ctx.lineTo(-18, 14);
    ctx.lineTo(-22, 0);
    ctx.lineTo(-18, -14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else {
    // Carrier flight-deck silhouette
    ctx.beginPath();
    ctx.moveTo(24, 0);
    ctx.lineTo(12, -14);
    ctx.lineTo(-16, -16);
    ctx.lineTo(-22, -8);
    ctx.lineTo(-18, 0);
    ctx.lineTo(-22, 8);
    ctx.lineTo(-16, 16);
    ctx.lineTo(12, 14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Launch runway strip
    ctx.strokeStyle = trimColor;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-12, 0);
    ctx.lineTo(18, 0);
    ctx.stroke();
  }

  // Class accent beacon
  ctx.fillStyle = trimColor;
  ctx.beginPath();
  ctx.arc(4, 0, 3.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

export function drawStrikeCraft(
  ctx: CanvasRenderingContext2D,
  type: StrikeCraftType,
  x: number,
  y: number,
  angle: number,
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);

  if (type === 'fighter') {
    ctx.fillStyle = '#e2e8f0';
    ctx.strokeStyle = '#38d9f5';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(9, 0);
    ctx.lineTo(-6, -6);
    ctx.lineTo(-3, 0);
    ctx.lineTo(-6, 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (type === 'interceptor') {
    ctx.fillStyle = '#d1fae5';
    ctx.strokeStyle = '#34d399';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(11, 0);
    ctx.lineTo(-3, -7);
    ctx.lineTo(-7, -3);
    ctx.lineTo(-4, 0);
    ctx.lineTo(-7, 3);
    ctx.lineTo(-3, 7);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (type === 'bomber') {
    ctx.fillStyle = '#fef3c7';
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(10, -3);
    ctx.lineTo(10, 3);
    ctx.lineTo(2, 9);
    ctx.lineTo(-8, 7);
    ctx.lineTo(-10, 0);
    ctx.lineTo(-8, -7);
    ctx.lineTo(2, -9);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else {
    // Miner pod
    ctx.fillStyle = '#ede9fe';
    ctx.strokeStyle = '#c084fc';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(8, -4);
    ctx.lineTo(8, 4);
    ctx.lineTo(-6, 6);
    ctx.lineTo(-8, 0);
    ctx.lineTo(-6, -6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
}

export function drawEnemyShip(
  ctx: CanvasRenderingContext2D,
  type: EnemyType,
  x: number,
  y: number,
  angle: number,
  radius: number,
  hitFlash: number,
  time: number,
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);

  const pulse = 0.75 + Math.sin(time * 8 + x * 0.03) * 0.25;
  const baseFill =
    hitFlash > 0
      ? '#ffffff'
      : type === 'acid_bomber'
        ? '#365314'
        : type === 'obsidian_dreadnought'
          ? '#1e1b4b'
          : type === 'boss_queen'
            ? '#4a044e'
            : '#4c0519';

  const edgeColor =
    type === 'acid_bomber'
      ? '#a3e635'
      : type === 'obsidian_dreadnought'
        ? '#c084fc'
        : type === 'boss_queen'
          ? '#e879f9'
          : '#fb7185';

  ctx.fillStyle = baseFill;
  ctx.strokeStyle = edgeColor;
  ctx.lineWidth = radius > 25 ? 2.2 : 1.4;

  if (type === 'swarmer') {
    // Insectoid dart
    ctx.beginPath();
    ctx.moveTo(radius, 0);
    ctx.lineTo(-radius * 0.4, -radius * 0.85);
    ctx.lineTo(-radius, -radius * 0.3);
    ctx.lineTo(-radius * 0.5, 0);
    ctx.lineTo(-radius, radius * 0.3);
    ctx.lineTo(-radius * 0.4, radius * 0.85);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (type === 'acid_bomber') {
    // Bulbous corrosive abdomen
    ctx.beginPath();
    ctx.ellipse(0, 0, radius, radius * 0.72, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = `rgba(163, 230, 53, ${pulse})`;
    ctx.beginPath();
    ctx.arc(-radius * 0.2, 0, radius * 0.36, 0, Math.PI * 2);
    ctx.fill();
  } else if (type === 'brood_carrier' || type === 'dreadnought' || type === 'obsidian_dreadnought') {
    // Heavy segmented carapace
    ctx.beginPath();
    ctx.moveTo(radius, 0);
    ctx.lineTo(radius * 0.45, -radius * 0.72);
    ctx.lineTo(-radius * 0.5, -radius * 0.88);
    ctx.lineTo(-radius, -radius * 0.42);
    ctx.lineTo(-radius * 0.72, 0);
    ctx.lineTo(-radius, radius * 0.42);
    ctx.lineTo(-radius * 0.5, radius * 0.88);
    ctx.lineTo(radius * 0.45, radius * 0.72);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Glowing bio-spine segments
    ctx.fillStyle = edgeColor;
    ctx.globalAlpha = pulse;
    for (let s = -1; s <= 1; s++) {
      ctx.beginPath();
      ctx.arc(s * radius * 0.35, 0, radius * 0.14, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  } else if (type.startsWith('boss_')) {
    // Colossal multi-mandible Hive Boss
    ctx.beginPath();
    ctx.moveTo(radius * 1.05, -radius * 0.25);
    ctx.lineTo(radius * 0.6, -radius * 0.08);
    ctx.lineTo(radius * 0.6, radius * 0.08);
    ctx.lineTo(radius * 1.05, radius * 0.25);
    ctx.lineTo(radius * 0.4, radius * 0.82);
    ctx.lineTo(-radius * 0.4, radius * 0.95);
    ctx.lineTo(-radius, radius * 0.5);
    ctx.lineTo(-radius * 0.85, 0);
    ctx.lineTo(-radius, -radius * 0.5);
    ctx.lineTo(-radius * 0.4, -radius * 0.95);
    ctx.lineTo(radius * 0.4, -radius * 0.82);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Pulsing bio-core
    ctx.fillStyle = edgeColor;
    ctx.globalAlpha = pulse;
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.26, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  } else {
    // Hive Fighter / Stalker
    ctx.beginPath();
    ctx.moveTo(radius, 0);
    ctx.lineTo(0, -radius * 0.8);
    ctx.lineTo(-radius, -radius * 0.55);
    ctx.lineTo(-radius * 0.55, 0);
    ctx.lineTo(-radius, radius * 0.55);
    ctx.lineTo(0, radius * 0.8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
}
