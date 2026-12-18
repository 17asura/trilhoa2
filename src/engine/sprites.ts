import { HazardTag, ProtagonistId } from '../types/game';

export interface TopDownPlayerSpriteOptions {
  ctx: CanvasRenderingContext2D;
  who: ProtagonistId;
  x: number;
  y: number;
  walkPhase: number;
  isMoving: boolean;
  facingAngle: number; // -Math.PI/2 is UP (progressing along trail!)
  label: string;
  isActiveTurn?: boolean;
  roleBadge?: 'RESPONDE' | 'ANALISA' | null;
}

/**
 * Draws O Menino or A Menina from a charming 2D top-down RPG perspective
 * matching the dual-lane upward progression in the sketch.
 */
export function drawTopDownProtagonist({
  ctx,
  who,
  x,
  y,
  walkPhase,
  isMoving,
  facingAngle,
  label,
  isActiveTurn = false,
  roleBadge = null,
}: TopDownPlayerSpriteOptions) {
  const bob = isMoving ? Math.sin(walkPhase * 2) * 2.2 : Math.sin(walkPhase * 0.4) * 0.6;
  const stride = isMoving ? Math.sin(walkPhase) * 6.5 : 0;

  ctx.save();
  ctx.translate(x, y);

  // Active turn glow ring on grass
  if (isActiveTurn) {
    const pulse = 24 + Math.sin(performance.now() * 0.006) * 3;
    ctx.beginPath();
    ctx.arc(0, 4, pulse, 0, Math.PI * 2);
    ctx.fillStyle = who === 'boy' ? 'rgba(91, 168, 70, 0.25)' : 'rgba(229, 130, 90, 0.25)';
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = '#FACC15';
    ctx.stroke();
  }

  // Soft ground shadow
  ctx.beginPath();
  ctx.ellipse(0, 13, 15, 7.5, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(24, 34, 15, 0.34)';
  ctx.fill();

  // Upward subtle guidance chevron like the sketch arrows when moving or idle
  ctx.save();
  ctx.translate(0, -34 + bob * 0.4);
  ctx.beginPath();
  ctx.moveTo(0, -8);
  ctx.lineTo(-5.5, 1);
  ctx.lineTo(0, -1.5);
  ctx.lineTo(5.5, 1);
  ctx.closePath();
  ctx.fillStyle = who === 'boy' ? '#E5A024' : '#FB7185';
  ctx.fill();
  ctx.lineWidth = 1.6;
  ctx.strokeStyle = '#3B2313';
  ctx.stroke();
  ctx.restore();

  // Rotate body slightly with facing direction while keeping top-down readability
  ctx.save();
  ctx.translate(0, bob);

  // Boots (top-down stepping)
  ctx.fillStyle = '#4B2B14';
  ctx.strokeStyle = '#2B180B';
  ctx.lineWidth = 2;
  // Left foot
  ctx.beginPath();
  ctx.ellipse(-6.5, 9 + stride * 0.55, 4.5, 3.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Right foot
  ctx.beginPath();
  ctx.ellipse(6.5, 9 - stride * 0.55, 4.5, 3.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  if (who === 'boy') {
    // Backpack / Satchel (visible on back when walking upward)
    ctx.fillStyle = '#8B5125';
    ctx.strokeStyle = '#3B2313';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.roundRect(-11, -3, 22, 13, 5);
    ctx.fill();
    ctx.stroke();

    // Swinging hands
    ctx.fillStyle = '#FAD2AE';
    ctx.beginPath();
    ctx.arc(-14, 1 - stride * 0.45, 3.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(14, 1 + stride * 0.45, 3.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Torso / Vivid emerald explorer cloak shoulders
    ctx.fillStyle = '#1E8242';
    ctx.beginPath();
    ctx.ellipse(0, 1, 14, 9.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Bright golden scarf rim around shoulders
    ctx.fillStyle = '#FFB71B';
    ctx.beginPath();
    ctx.ellipse(0, -3.5, 10, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Head from top-down (chestnut hair crown + slight face peek)
    const lookDx = Math.cos(facingAngle) * 2.5;
    const lookDy = Math.sin(facingAngle) * 2.2;
    ctx.fillStyle = '#FAD2AE';
    ctx.beginPath();
    ctx.arc(lookDx * 0.6, -9 + lookDy * 0.6, 11.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Chestnut hair cap
    ctx.fillStyle = '#5C361B';
    ctx.beginPath();
    ctx.arc(0, -10.5, 11.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Hair tuft
    ctx.beginPath();
    ctx.moveTo(-4, -19);
    ctx.quadraticCurveTo(0, -24, 5, -18);
    ctx.fillStyle = '#5C361B';
    ctx.fill();
    ctx.stroke();

    // Little face peek if facing sideways/down
    if (Math.sin(facingAngle) > -0.35) {
      ctx.fillStyle = '#FAD2AE';
      ctx.beginPath();
      ctx.ellipse(lookDx * 1.4, -4 + lookDy * 1.2, 7.5, 4.5, 0, 0, Math.PI);
      ctx.fill();
    }
  } else {
    // Girl: vivid coral-berry adventure cape visible from above
    ctx.fillStyle = '#E44636';
    ctx.strokeStyle = '#3B2313';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(0, 3, 14.5, 10.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Swinging hands
    ctx.fillStyle = '#FFE0C2';
    ctx.beginPath();
    ctx.arc(-14.5, 1 - stride * 0.45, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(14.5, 1 + stride * 0.45, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Vivid lime-moss adventurer shawl
    ctx.fillStyle = '#5BB82E';
    ctx.beginPath();
    ctx.ellipse(0, -1.5, 12, 7.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Flowing auburn braid swaying behind (top-down)
    const braidSway = Math.sin(walkPhase) * 2.5;
    ctx.fillStyle = '#8E3B22';
    ctx.beginPath();
    ctx.ellipse(braidSway * 0.6, 5, 5.2, 8.5, braidSway * 0.04, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Head from top-down
    const lookDx = Math.cos(facingAngle) * 2.4;
    const lookDy = Math.sin(facingAngle) * 2.0;
    ctx.fillStyle = '#FFE0C2';
    ctx.beginPath();
    ctx.arc(lookDx * 0.5, -9 + lookDy * 0.5, 10.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Auburn hair top
    ctx.fillStyle = '#9F4529';
    ctx.beginPath();
    ctx.arc(0, -10.5, 11.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Yellow flower & leaf hairclip on side
    ctx.fillStyle = '#6FA93A';
    ctx.beginPath();
    ctx.ellipse(8.5, -13, 3.5, 2, -0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#F6C445';
    ctx.beginPath();
    ctx.arc(9.5, -9.5, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (Math.sin(facingAngle) > -0.35) {
      ctx.fillStyle = '#FFE0C2';
      ctx.beginPath();
      ctx.ellipse(lookDx * 1.4, -4 + lookDy * 1.2, 7.2, 4.2, 0, 0, Math.PI);
      ctx.fill();
    }
  }

  ctx.restore();

  // Name badge pill below feet
  ctx.font = '700 12px "Nunito", sans-serif';
  const textW = ctx.measureText(label).width;
  const pillW = textW + 16;
  ctx.fillStyle = 'rgba(246, 240, 216, 0.94)';
  ctx.strokeStyle = '#3B2313';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(-pillW / 2, 20, pillW, 20, 10);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#3B2313';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, 0, 30.5);

  if (roleBadge) {
    ctx.font = '800 10px "Nunito", sans-serif';
    const bW = ctx.measureText(roleBadge).width + 14;
    ctx.fillStyle = roleBadge === 'RESPONDE' ? '#E5A024' : '#3E7A26';
    ctx.beginPath();
    ctx.roundRect(-bW / 2, -58, bW, 17, 8);
    ctx.fill();
    ctx.strokeStyle = '#3B2313';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.fillStyle = roleBadge === 'RESPONDE' ? '#3B2313' : '#FFFBEF';
    ctx.fillText(roleBadge, 0, -49);
  }

  ctx.restore();
}

/**
 * Draws an expressive top-down Boss entity in the Boss Clearing adapted to the biome hazardTag.
 */
export function drawTopDownBoss(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  time: number,
  hazardTag: HazardTag,
  accent: string,
  hpRatio: number,
  hurtFlash: number
) {
  const hover = Math.sin(time * 2.5) * 4;
  const pulse = 1 + Math.sin(time * 4) * 0.04;

  ctx.save();
  ctx.translate(x, y);

  // Dark aura under boss
  ctx.beginPath();
  ctx.ellipse(0, 26, 48 * pulse, 22 * pulse, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(20, 14, 18, 0.45)';
  ctx.fill();

  // Rotating biome runes around Boss
  ctx.save();
  ctx.rotate(time * 0.6);
  for (let i = 0; i < 6; i++) {
    const angle = (i / 6) * Math.PI * 2;
    const rx = Math.cos(angle) * 58;
    const ry = Math.sin(angle) * 34;
    ctx.beginPath();
    ctx.arc(rx, ry + 4, 4.5, 0, Math.PI * 2);
    ctx.fillStyle = accent;
    ctx.globalAlpha = 0.7;
    ctx.fill();
  }
  ctx.restore();
  ctx.globalAlpha = 1;

  ctx.translate(0, hover);

  // Boss body shape customized subtly by biome hazard
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = hurtFlash > 0 ? '#FFFFFF' : '#261414';

  const bodyFill = hurtFlash > 0 ? '#FCA5A5' : '#3E2438';
  const cloakFill = hurtFlash > 0 ? '#FECACA' : '#632B45';

  // Spikes / wings / tendrils depending on hazard
  ctx.fillStyle = cloakFill;
  for (let i = -2; i <= 2; i++) {
    const spread = i * 16;
    ctx.beginPath();
    ctx.moveTo(spread * 0.5, 0);
    if (hazardTag === 'vines' || hazardTag === 'chains' || hazardTag === 'waves') {
      ctx.quadraticCurveTo(spread * 1.4, -14, spread * 1.8, 18);
      ctx.quadraticCurveTo(spread * 1.1, 16, spread * 0.5, 10);
    } else if (hazardTag === 'gears' || hazardTag === 'coins' || hazardTag === 'chess') {
      ctx.lineTo(spread * 1.6, -12);
      ctx.lineTo(spread * 1.5, 16);
    } else {
      ctx.lineTo(spread * 1.7, -8);
      ctx.lineTo(spread * 1.2, 18);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Main Boss torso
  ctx.beginPath();
  ctx.ellipse(0, 0, 34, 28, 0, 0, Math.PI * 2);
  ctx.fillStyle = bodyFill;
  ctx.fill();
  ctx.stroke();

  // Crown / crest
  ctx.beginPath();
  ctx.moveTo(-20, -18);
  ctx.lineTo(-14, -36);
  ctx.lineTo(-4, -22);
  ctx.lineTo(0, -40);
  ctx.lineTo(4, -22);
  ctx.lineTo(14, -36);
  ctx.lineTo(20, -18);
  ctx.closePath();
  ctx.fillStyle = accent;
  ctx.fill();
  ctx.stroke();

  // Glowing Boss eyes looking downward at the two players
  const eyeGlow = hpRatio < 0.35 ? '#EF4444' : accent;
  ctx.fillStyle = eyeGlow;
  ctx.beginPath();
  ctx.ellipse(-11, 4, 6, 4.2, 0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(11, 4, 6, 4.2, -0.25, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#FFFDF5';
  ctx.beginPath();
  ctx.arc(-10, 4, 2, 0, Math.PI * 2);
  ctx.arc(10, 4, 2, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}
