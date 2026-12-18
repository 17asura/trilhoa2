import {
  CompanionId,
  HatId,
  HazardTag,
  OutfitId,
  ProtagonistId,
  TrailObstacle,
} from '../types/game';

export interface TopDownPlayerSpriteOptions {
  ctx: CanvasRenderingContext2D;
  who: ProtagonistId;
  x: number;
  y: number;
  walkPhase: number;
  isMoving: boolean;
  facingAngle: number;
  label: string;
  hatId?: HatId;
  outfitId?: OutfitId;
  isActiveTurn?: boolean;
  roleBadge?: 'ESCOLHE' | 'ADIVINHA' | null;
}

function getTopDownOutfit(who: ProtagonistId, outfitId: OutfitId) {
  if (outfitId === 'royal_blue') return { cloak: '#2563EB', trim: '#FACC15' };
  if (outfitId === 'sunset_amber') return { cloak: '#EA580C', trim: '#FDE047' };
  if (outfitId === 'emerald_knight') return { cloak: '#059669', trim: '#FBBF24' };
  return who === 'boy'
    ? { cloak: '#1E8242', trim: '#FFB71B' }
    : { cloak: '#E44636', trim: '#5BB82E' };
}

function drawTopDownHat(ctx: CanvasRenderingContext2D, hatId: HatId) {
  if (hatId === 'none') return;
  ctx.save();
  if (hatId === 'mushroom_hat') {
    ctx.fillStyle = '#E82E26';
    ctx.strokeStyle = '#3B2313';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, -11, 13.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(-5, -14, 2.5, 0, Math.PI * 2);
    ctx.arc(5, -12, 2.3, 0, Math.PI * 2);
    ctx.arc(0, -6, 2.1, 0, Math.PI * 2);
    ctx.fill();
  } else if (hatId === 'flower_crown') {
    const spots = [
      { x: -8, y: -14, c: '#FF5EA8' },
      { x: 0, y: -18, c: '#FFE033' },
      { x: 8, y: -14, c: '#FFFFFF' },
      { x: -5, y: -7, c: '#FFE033' },
      { x: 5, y: -7, c: '#FF5EA8' },
    ];
    for (const s of spots) {
      ctx.fillStyle = s.c;
      ctx.strokeStyle = '#26531B';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.arc(s.x, s.y, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  } else if (hatId === 'explorer_cap') {
    ctx.fillStyle = '#8B5125';
    ctx.strokeStyle = '#3B2313';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, -10.5, 15.5, 12.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FACC15';
    ctx.beginPath();
    ctx.ellipse(0, -11, 10, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#9E5E2B';
    ctx.beginPath();
    ctx.ellipse(0, -11.5, 8.2, 6.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (hatId === 'golden_crown') {
    ctx.fillStyle = '#FBBF24';
    ctx.strokeStyle = '#3B2313';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(0, -11, 11.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#E82E26';
    ctx.beginPath();
    ctx.arc(0, -18, 2.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawTopDownProtagonist({
  ctx,
  who,
  x,
  y,
  walkPhase,
  isMoving,
  facingAngle,
  label,
  hatId = 'none',
  outfitId = 'classic',
  isActiveTurn = false,
  roleBadge = null,
}: TopDownPlayerSpriteOptions) {
  const bob = isMoving ? Math.sin(walkPhase * 2) * 2.2 : Math.sin(walkPhase * 0.4) * 0.6;
  const stride = isMoving ? Math.sin(walkPhase) * 6.5 : 0;
  const outfit = getTopDownOutfit(who, outfitId);

  ctx.save();
  ctx.translate(x, y);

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

  ctx.beginPath();
  ctx.ellipse(0, 13, 15, 7.5, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(24, 34, 15, 0.34)';
  ctx.fill();

  ctx.save();
  ctx.translate(0, -35 + bob * 0.4);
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

  ctx.save();
  ctx.translate(0, bob);

  ctx.fillStyle = '#4B2B14';
  ctx.strokeStyle = '#2B180B';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(-6.5, 9 + stride * 0.55, 4.5, 3.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(6.5, 9 - stride * 0.55, 4.5, 3.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  if (who === 'boy') {
    ctx.fillStyle = '#8B5125';
    ctx.strokeStyle = '#3B2313';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.roundRect(-11, -3, 22, 13, 5);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#FAD2AE';
    ctx.beginPath();
    ctx.arc(-14, 1 - stride * 0.45, 3.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(14, 1 + stride * 0.45, 3.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = outfit.cloak;
    ctx.beginPath();
    ctx.ellipse(0, 1, 14, 9.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = outfit.trim;
    ctx.beginPath();
    ctx.ellipse(0, -3.5, 10, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    const lookDx = Math.cos(facingAngle) * 2.5;
    const lookDy = Math.sin(facingAngle) * 2.2;
    ctx.fillStyle = '#FAD2AE';
    ctx.beginPath();
    ctx.arc(lookDx * 0.6, -9 + lookDy * 0.6, 11.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#5C361B';
    ctx.beginPath();
    ctx.arc(0, -10.5, 11.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(-4, -19);
    ctx.quadraticCurveTo(0, -24, 5, -18);
    ctx.fillStyle = '#5C361B';
    ctx.fill();
    ctx.stroke();

    if (Math.sin(facingAngle) > -0.35) {
      ctx.fillStyle = '#FAD2AE';
      ctx.beginPath();
      ctx.ellipse(lookDx * 1.4, -4 + lookDy * 1.2, 7.5, 4.5, 0, 0, Math.PI);
      ctx.fill();
    }
  } else {
    ctx.fillStyle = outfit.cloak;
    ctx.strokeStyle = '#3B2313';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(0, 3, 14.5, 10.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#FFE0C2';
    ctx.beginPath();
    ctx.arc(-14.5, 1 - stride * 0.45, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(14.5, 1 + stride * 0.45, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = outfit.trim;
    ctx.beginPath();
    ctx.ellipse(0, -1.5, 12, 7.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    const braidSway = Math.sin(walkPhase) * 2.5;
    ctx.fillStyle = '#8E3B22';
    ctx.beginPath();
    ctx.ellipse(braidSway * 0.6, 5, 5.2, 8.5, braidSway * 0.04, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    const lookDx = Math.cos(facingAngle) * 2.4;
    const lookDy = Math.sin(facingAngle) * 2.0;
    ctx.fillStyle = '#FFE0C2';
    ctx.beginPath();
    ctx.arc(lookDx * 0.5, -9 + lookDy * 0.5, 10.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#9F4529';
    ctx.beginPath();
    ctx.arc(0, -10.5, 11.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (hatId === 'none') {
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
    }

    if (Math.sin(facingAngle) > -0.35) {
      ctx.fillStyle = '#FFE0C2';
      ctx.beginPath();
      ctx.ellipse(lookDx * 1.4, -4 + lookDy * 1.2, 7.2, 4.2, 0, 0, Math.PI);
      ctx.fill();
    }
  }

  drawTopDownHat(ctx, hatId);

  ctx.restore();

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
    ctx.fillStyle = roleBadge === 'ESCOLHE' ? '#E5A024' : '#3E7A26';
    ctx.beginPath();
    ctx.roundRect(-bW / 2, -58, bW, 17, 8);
    ctx.fill();
    ctx.strokeStyle = '#3B2313';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.fillStyle = roleBadge === 'ESCOLHE' ? '#3B2313' : '#FFFBEF';
    ctx.fillText(roleBadge, 0, -49);
  }

  ctx.restore();
}

export function drawTopDownCompanion(
  ctx: CanvasRenderingContext2D,
  companionId: CompanionId,
  x: number,
  y: number,
  time: number
) {
  if (companionId === 'none') return;
  ctx.save();
  const hover = Math.sin(time * 4) * 3.5;
  ctx.translate(x, y + hover);

  if (companionId === 'butterfly_pet') {
    const flap = 3 + Math.abs(Math.sin(time * 12)) * 5;
    ctx.fillStyle = '#FF4D9D';
    ctx.strokeStyle = '#3B2313';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(-flap * 0.65, 0, flap, 5.5, -0.3, 0, Math.PI * 2);
    ctx.ellipse(flap * 0.65, 0, flap, 5.5, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFE033';
    ctx.beginPath();
    ctx.arc(0, 0, 2.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (companionId === 'firefly_lantern') {
    const grad = ctx.createRadialGradient(0, 0, 2, 0, 0, 18);
    grad.addColorStop(0, 'rgba(254, 240, 138, 0.95)');
    grad.addColorStop(1, 'rgba(250, 204, 21, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FEF08A';
    ctx.strokeStyle = '#854D0E';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(0, 0, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (companionId === 'mini_fox') {
    // Ground shadow
    ctx.fillStyle = 'rgba(24, 34, 15, 0.28)';
    ctx.beginPath();
    ctx.ellipse(0, 8 - hover, 10, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Tail
    const wag = Math.sin(time * 7) * 3;
    ctx.fillStyle = '#F97316';
    ctx.strokeStyle = '#3B2313';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(wag * 0.5, 10, 4.5, 7, wag * 0.05, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFF7ED';
    ctx.beginPath();
    ctx.arc(wag * 0.5, 14, 2.5, 0, Math.PI * 2);
    ctx.fill();

    // Body + Ears
    ctx.fillStyle = '#F97316';
    ctx.beginPath();
    ctx.ellipse(0, 1, 8, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Pointed fox ears
    ctx.beginPath();
    ctx.moveTo(-6, -4);
    ctx.lineTo(-9, -12);
    ctx.lineTo(-2, -7);
    ctx.closePath();
    ctx.moveTo(6, -4);
    ctx.lineTo(9, -12);
    ctx.lineTo(2, -7);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
}

export function drawTrailObstacle(
  ctx: CanvasRenderingContext2D,
  obstacle: TrailObstacle,
  hp: number,
  x: number,
  y: number,
  time: number,
  accent: string,
  isNear: boolean
) {
  ctx.save();
  ctx.translate(x, y);

  // Interactive proximity aura
  if (isNear) {
    const pulse = 36 + Math.sin(time * 7) * 4;
    ctx.beginPath();
    ctx.arc(0, 0, pulse, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(250, 204, 21, 0.25)';
    ctx.fill();
    ctx.strokeStyle = '#FFE033';
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }

  // Shadow
  ctx.beginPath();
  ctx.ellipse(0, 14, 30, 12, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(20, 30, 12, 0.36)';
  ctx.fill();

  // Obstacle body (enchanted crystal / chest / log barrier)
  const wobble = isNear ? Math.sin(time * 9) * 1.5 : 0;
  ctx.translate(wobble, 0);

  ctx.fillStyle = '#7C4A21';
  ctx.strokeStyle = '#3B2313';
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.roundRect(-28, -14, 56, 26, 10);
  ctx.fill();
  ctx.stroke();

  // Glowing bonus crystal core embedded in obstacle
  const bonusColors: Record<string, string> = {
    points: '#FACC15',
    heart: '#FB7185',
    shield: '#60A5FA',
    power: '#FB923C',
  };
  const gemColor = bonusColors[obstacle.bonusType] || accent;
  ctx.fillStyle = gemColor;
  ctx.beginPath();
  ctx.moveTo(0, -22);
  ctx.lineTo(12, -6);
  ctx.lineTo(0, 6);
  ctx.lineTo(-12, -6);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // HP Pips
  for (let i = 0; i < obstacle.maxHp; i++) {
    ctx.beginPath();
    ctx.arc(-10 + i * 10, 17, 3.8, 0, Math.PI * 2);
    ctx.fillStyle = i < hp ? '#FACC15' : '#4B5563';
    ctx.fill();
    ctx.strokeStyle = '#3B2313';
    ctx.lineWidth = 1.4;
    ctx.stroke();
  }

  // Label pill above
  const text = isNear ? `⚡ ${obstacle.bonusLabel}` : obstacle.name;
  ctx.font = '800 11px "Nunito", sans-serif';
  const tw = ctx.measureText(text).width + 16;
  ctx.fillStyle = isNear ? '#FEF08A' : '#F6F0D8';
  ctx.strokeStyle = '#3B2313';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.roundRect(-tw / 2, -44, tw, 20, 10);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#3B2313';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 0, -34);

  ctx.restore();
}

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

  ctx.beginPath();
  ctx.ellipse(0, 26, 48 * pulse, 22 * pulse, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(20, 14, 18, 0.45)';
  ctx.fill();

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

  ctx.lineWidth = 3.5;
  ctx.strokeStyle = hurtFlash > 0 ? '#FFFFFF' : '#261414';

  const bodyFill = hurtFlash > 0 ? '#FCA5A5' : '#3E2438';
  const cloakFill = hurtFlash > 0 ? '#FECACA' : '#632B45';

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

  ctx.beginPath();
  ctx.ellipse(0, 0, 34, 28, 0, 0, Math.PI * 2);
  ctx.fillStyle = bodyFill;
  ctx.fill();
  ctx.stroke();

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
