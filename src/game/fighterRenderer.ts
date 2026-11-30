import { GROUND_Y } from './arena';
import { Fighter, FighterState } from './types';

export interface Vec2 {
  x: number;
  y: number;
}

export interface FighterPose {
  hip: Vec2;
  shoulder: Vec2;
  head: Vec2;
  torsoAngle: number;
  headAngle: number;
  leadShoulder: Vec2;
  leadElbow: Vec2;
  leadHand: Vec2;
  backShoulder: Vec2;
  backElbow: Vec2;
  backHand: Vec2;
  leadKnee: Vec2;
  leadFoot: Vec2;
  backKnee: Vec2;
  backFoot: Vec2;
  bodyRotation: number; // whole-body rotation around hip/feet for knockdown/launched
  bodyOffsetY: number;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * Math.max(0, Math.min(1, t));
}

function twoBone(
  root: Vec2,
  len1: number,
  len2: number,
  ang1: number,
  ang2: number
): { mid: Vec2; end: Vec2 } {
  const mid = {
    x: root.x + Math.cos(ang1) * len1,
    y: root.y + Math.sin(ang1) * len1,
  };
  const end = {
    x: mid.x + Math.cos(ang1 + ang2) * len2,
    y: mid.y + Math.sin(ang1 + ang2) * len2,
  };
  return { mid, end };
}

export function computePose(
  state: FighterState,
  frame: number,
  vy: number,
  fatalityPhase: number
): FighterPose {
  // Local coordinates: (0, 0) is on ground directly below center of fighter.
  // Facing right (+1): +x is forward, -y is up.
  let hipX = 0;
  let hipY = -88;
  let torsoLen = 54;
  let torsoAngle = -Math.PI / 2 + 0.14; // leaning slightly forward
  let headAngle = 0.05;
  let bodyRotation = 0;
  let bodyOffsetY = 0;

  // Arm angles (radians, 0 = right, -PI/2 = up, PI/2 = down)
  let leadUpperArm = 0.72;
  let leadForearm = -1.45;
  let backUpperArm = 1.05;
  let backForearm = -1.75;

  // Leg angles
  let leadThigh = 1.25;
  let leadShin = 0.35;
  let backThigh = 1.95;
  let backShin = 0.28;

  const breath = Math.sin(frame * 0.12);

  switch (state) {
    case 'IDLE': {
      hipY = -88 + breath * 2.5;
      torsoAngle = -Math.PI / 2 + 0.15 + breath * 0.02;
      leadUpperArm = 0.65 + breath * 0.05;
      leadForearm = -1.55;
      backUpperArm = 1.08 - breath * 0.04;
      backForearm = -1.85;
      leadThigh = 1.2;
      leadShin = 0.38;
      backThigh = 1.96;
      backShin = 0.25;
      break;
    }

    case 'WALK_FWD': {
      const s = Math.sin(frame * 0.26);
      const c = Math.cos(frame * 0.26);
      hipY = -88 + Math.abs(c) * 4;
      torsoAngle = -Math.PI / 2 + 0.24;
      leadThigh = 1.55 - s * 0.45;
      leadShin = 0.25 + Math.max(0, s) * 0.45;
      backThigh = 1.55 + s * 0.45;
      backShin = 0.25 + Math.max(0, -s) * 0.45;
      leadUpperArm = 0.75 + s * 0.22;
      leadForearm = -1.48;
      backUpperArm = 1.15 - s * 0.22;
      backForearm = -1.75;
      break;
    }

    case 'WALK_BACK': {
      const s = Math.sin(frame * 0.24);
      const c = Math.cos(frame * 0.24);
      hipY = -88 + Math.abs(c) * 3.5;
      torsoAngle = -Math.PI / 2 + 0.05;
      leadThigh = 1.55 + s * 0.4;
      leadShin = 0.25 + Math.max(0, -s) * 0.4;
      backThigh = 1.55 - s * 0.4;
      backShin = 0.25 + Math.max(0, s) * 0.4;
      leadUpperArm = 0.55 - s * 0.15;
      leadForearm = -1.65;
      backUpperArm = 1.05 + s * 0.15;
      backForearm = -1.85;
      break;
    }

    case 'DASH_FWD': {
      hipY = -80;
      hipX = 10;
      torsoAngle = -Math.PI / 2 + 0.44;
      headAngle = -0.15;
      leadThigh = 0.85;
      leadShin = 0.95;
      backThigh = 2.28;
      backShin = 0.18;
      leadUpperArm = 1.1;
      leadForearm = -1.75;
      backUpperArm = 2.05;
      backForearm = -1.2;
      break;
    }

    case 'DASH_BACK': {
      hipY = -82;
      hipX = -8;
      torsoAngle = -Math.PI / 2 - 0.18;
      headAngle = 0.12;
      leadThigh = 1.15;
      leadShin = 0.65;
      backThigh = 1.92;
      backShin = 0.45;
      leadUpperArm = 0.35;
      leadForearm = -1.65;
      backUpperArm = 1.45;
      backForearm = -1.8;
      break;
    }

    case 'CROUCH': {
      hipY = -56;
      torsoAngle = -Math.PI / 2 + 0.28;
      leadThigh = 0.52;
      leadShin = 1.55;
      backThigh = 1.1;
      backShin = 1.35;
      leadUpperArm = 0.85;
      leadForearm = -1.65;
      backUpperArm = 1.2;
      backForearm = -1.8;
      break;
    }

    case 'JUMP': {
      const rising = vy < 0;
      hipY = -94;
      torsoAngle = -Math.PI / 2 + (rising ? 0.22 : 0.12);
      leadThigh = rising ? 0.55 : 0.95;
      leadShin = rising ? 1.45 : 0.75;
      backThigh = rising ? 1.4 : 1.65;
      backShin = rising ? 1.1 : 0.55;
      leadUpperArm = rising ? -0.55 : 0.35;
      leadForearm = -1.1;
      backUpperArm = rising ? 2.1 : 1.3;
      backForearm = -1.5;
      break;
    }

    case 'BLOCK_STAND': {
      hipY = -86;
      torsoAngle = -Math.PI / 2 - 0.08;
      headAngle = -0.05;
      leadUpperArm = -0.35;
      leadForearm = -1.55;
      backUpperArm = -0.1;
      backForearm = -1.75;
      leadThigh = 1.28;
      leadShin = 0.35;
      backThigh = 1.98;
      backShin = 0.28;
      break;
    }

    case 'BLOCK_CROUCH': {
      hipY = -55;
      torsoAngle = -Math.PI / 2 + 0.1;
      leadUpperArm = -0.2;
      leadForearm = -1.65;
      backUpperArm = 0.05;
      backForearm = -1.85;
      leadThigh = 0.5;
      leadShin = 1.58;
      backThigh = 1.12;
      backShin = 1.35;
      break;
    }

    case 'PUNCH': {
      // Startup 0-3, Active 4-8, Recovery 9-16
      let ext = 0;
      if (frame < 4) ext = lerp(0, -0.25, frame / 4);
      else if (frame < 9) ext = lerp(-0.25, 1.0, (frame - 4) / 2);
      else ext = lerp(1.0, 0, (frame - 9) / 8);

      hipY = -87;
      hipX = ext * 8;
      torsoAngle = -Math.PI / 2 + 0.24 + ext * 0.14;
      leadUpperArm = lerp(0.75, -0.08, ext);
      leadForearm = lerp(-1.5, 0.04, ext);
      backUpperArm = lerp(1.1, 1.85, ext);
      backForearm = -1.95;
      leadThigh = 1.15;
      leadShin = 0.42;
      backThigh = 2.02;
      backShin = 0.24;
      break;
    }

    case 'AIR_PUNCH': {
      const ext = frame < 4 ? frame / 4 : frame < 11 ? 1 : Math.max(0, 1 - (frame - 11) / 6);
      hipY = -92;
      torsoAngle = -Math.PI / 2 + 0.35;
      leadUpperArm = lerp(0.6, 0.35, ext);
      leadForearm = lerp(-1.2, 0.08, ext);
      backUpperArm = 2.1;
      backForearm = -1.4;
      leadThigh = 0.7;
      leadShin = 1.3;
      backThigh = 1.55;
      backShin = 0.85;
      break;
    }

    case 'KICK': {
      // Startup 0-5, Active 6-11, Recovery 12-22
      let ext = 0;
      if (frame < 6) ext = lerp(0, 0.25, frame / 6);
      else if (frame < 12) ext = lerp(0.25, 1.0, Math.min(1, (frame - 6) / 2.5));
      else ext = lerp(1.0, 0, (frame - 12) / 11);

      hipY = -88 - ext * 4;
      torsoAngle = -Math.PI / 2 - ext * 0.38;
      headAngle = ext * 0.22;
      leadThigh = lerp(1.25, -0.45, ext); // high kick up toward head!
      leadShin = lerp(0.45, 0.06, ext);
      backThigh = lerp(1.9, 1.58, ext);
      backShin = lerp(0.25, 0.08, ext);
      leadUpperArm = 1.3;
      leadForearm = -1.6;
      backUpperArm = 2.2;
      backForearm = -1.2;
      break;
    }

    case 'AIR_KICK': {
      const ext = frame < 4 ? frame / 4 : frame < 14 ? 1 : Math.max(0, 1 - (frame - 14) / 6);
      hipY = -92;
      torsoAngle = -Math.PI / 2 - 0.35 * ext;
      leadThigh = lerp(0.8, 0.38, ext);
      leadShin = lerp(1.3, 0.05, ext);
      backThigh = 0.9;
      backShin = 1.5;
      leadUpperArm = 2.0;
      leadForearm = -1.2;
      backUpperArm = -0.8;
      backForearm = -0.9;
      break;
    }

    case 'UPPERCUT': {
      // Startup 0-5 (coiled), Active 6-12 (explosive rise), Recovery 13-28
      if (frame < 6) {
        const t = frame / 6;
        hipY = lerp(-56, -50, t);
        torsoAngle = -Math.PI / 2 + 0.45;
        leadUpperArm = 1.35;
        leadForearm = -1.2;
        leadThigh = 0.55;
        leadShin = 1.55;
        backThigh = 1.25;
        backShin = 1.3;
      } else if (frame < 13) {
        const t = Math.min(1, (frame - 6) / 3);
        hipY = lerp(-55, -104, t);
        hipX = t * 14;
        torsoAngle = lerp(-Math.PI / 2 + 0.4, -Math.PI / 2 - 0.12, t);
        leadUpperArm = lerp(1.2, -1.32, t); // punch straight upward!
        leadForearm = lerp(-1.2, -0.15, t);
        backUpperArm = 1.75;
        backForearm = -1.6;
        leadThigh = lerp(0.65, 1.35, t);
        leadShin = lerp(1.35, 0.18, t);
        backThigh = lerp(1.3, 2.05, t);
        backShin = 0.25;
      } else {
        const t = (frame - 13) / 16;
        hipY = lerp(-102, -88, t);
        torsoAngle = -Math.PI / 2 + 0.1;
        leadUpperArm = lerp(-1.25, 0.65, t);
        leadForearm = lerp(-0.2, -1.55, t);
        leadThigh = lerp(1.35, 1.2, t);
        leadShin = 0.35;
        backThigh = 1.95;
        backShin = 0.28;
      }
      break;
    }

    case 'SWEEP': {
      // Low spinning leg sweep: Startup 0-5, Active 6-12, Recovery 13-26
      let ext = 0;
      if (frame < 6) ext = lerp(0, 0.2, frame / 6);
      else if (frame < 13) ext = lerp(0.2, 1.0, Math.min(1, (frame - 6) / 2.5));
      else ext = lerp(1.0, 0, (frame - 13) / 14);

      hipY = lerp(-56, -34, ext);
      hipX = ext * 10;
      torsoAngle = lerp(-Math.PI / 2 + 0.2, -Math.PI / 2 - 0.65, ext);
      leadThigh = lerp(0.6, 0.08, ext); // stretched horizontally near ground
      leadShin = lerp(1.4, 0.05, ext);
      backThigh = lerp(1.1, 1.55, ext);
      backShin = lerp(1.35, 1.45, ext);
      backUpperArm = lerp(1.2, 2.15, ext); // bracing hand near floor
      backForearm = -0.3;
      leadUpperArm = 0.7;
      leadForearm = -1.4;
      break;
    }

    case 'SPECIAL': {
      // Thrust palm(s) forward energetically
      const ext = frame < 7 ? frame / 7 : frame < 16 ? 1 : Math.max(0, 1 - (frame - 16) / 10);
      hipY = -84;
      hipX = ext * 10;
      torsoAngle = -Math.PI / 2 + 0.32 * ext;
      leadUpperArm = lerp(0.8, 0.02, ext);
      leadForearm = lerp(-1.5, 0.02, ext);
      backUpperArm = lerp(1.1, 0.22, ext);
      backForearm = lerp(-1.7, -0.05, ext);
      leadThigh = 1.05;
      leadShin = 0.55;
      backThigh = 2.08;
      backShin = 0.2;
      break;
    }

    case 'HITSTUN': {
      const recoil = Math.sin(Math.min(1, frame / 8) * Math.PI * 0.5);
      hipY = -85;
      hipX = -6 * recoil;
      torsoAngle = -Math.PI / 2 - 0.32 * recoil;
      headAngle = -0.35 * recoil;
      leadUpperArm = 0.2 - 0.3 * recoil;
      leadForearm = -0.9;
      backUpperArm = 1.65;
      backForearm = -0.95;
      leadThigh = 1.35;
      leadShin = 0.3;
      backThigh = 2.0;
      backShin = 0.3;
      break;
    }

    case 'STUN_PULLED': {
      hipY = -82;
      torsoAngle = -Math.PI / 2 + 0.38;
      headAngle = -0.2;
      leadUpperArm = 0.25;
      leadForearm = -0.4;
      backUpperArm = 2.3;
      backForearm = -0.6;
      leadThigh = 1.25;
      leadShin = 0.45;
      backThigh = 2.05;
      backShin = 0.2;
      break;
    }

    case 'FROZEN': {
      hipY = -86;
      torsoAngle = -Math.PI / 2 - 0.14;
      headAngle = -0.15;
      leadUpperArm = 0.3;
      leadForearm = -1.1;
      backUpperArm = 1.4;
      backForearm = -1.2;
      break;
    }

    case 'LAUNCHED': {
      hipY = -90;
      bodyRotation = -0.65 - frame * 0.08;
      torsoAngle = -Math.PI / 2 - 0.25;
      leadUpperArm = -0.9;
      leadForearm = -0.5;
      backUpperArm = 2.4;
      backForearm = -0.5;
      leadThigh = 0.85;
      leadShin = 0.9;
      backThigh = 1.75;
      backShin = 0.7;
      break;
    }

    case 'KNOCKDOWN': {
      const t = Math.min(1, frame / 14);
      hipY = -88;
      bodyRotation = lerp(-0.3, -Math.PI / 2, t);
      bodyOffsetY = lerp(0, 68, t);
      torsoAngle = -Math.PI / 2;
      leadUpperArm = 0.4;
      leadForearm = -0.5;
      backUpperArm = 1.9;
      backForearm = -0.5;
      leadThigh = 1.4;
      leadShin = 0.3;
      backThigh = 1.7;
      backShin = 0.2;
      break;
    }

    case 'GROUNDED':
    case 'DEFEATED': {
      hipY = -88;
      bodyRotation = -Math.PI / 2;
      bodyOffsetY = 72;
      torsoAngle = -Math.PI / 2;
      leadUpperArm = 0.5;
      leadForearm = -0.35;
      backUpperArm = 2.1;
      backForearm = -0.4;
      leadThigh = 1.48;
      leadShin = 0.2;
      backThigh = 1.65;
      backShin = 0.18;
      break;
    }

    case 'WAKEUP': {
      const t = Math.min(1, frame / 16);
      hipY = lerp(-52, -88, t);
      bodyRotation = lerp(-Math.PI / 2, 0, t);
      bodyOffsetY = lerp(65, 0, t);
      torsoAngle = -Math.PI / 2 + 0.2;
      leadThigh = lerp(0.8, 1.2, t);
      leadShin = lerp(1.3, 0.38, t);
      break;
    }

    case 'DIZZY': {
      const sway = Math.sin(frame * 0.14);
      hipY = -84 + Math.abs(sway) * 4;
      hipX = sway * 10;
      torsoAngle = -Math.PI / 2 + sway * 0.24;
      headAngle = 0.28 + Math.cos(frame * 0.22) * 0.14;
      leadUpperArm = 1.3 + sway * 0.2;
      leadForearm = 0.25;
      backUpperArm = 1.75 - sway * 0.2;
      backForearm = 0.2;
      leadThigh = 1.3;
      leadShin = 0.35;
      backThigh = 1.88;
      backShin = 0.3;
      break;
    }

    case 'VICTORY': {
      const t = Math.min(1, frame / 20);
      hipY = -90;
      torsoAngle = -Math.PI / 2;
      leadUpperArm = lerp(0.65, -1.45, t);
      leadForearm = lerp(-1.55, -0.15, t);
      backUpperArm = 1.35;
      backForearm = -1.6;
      leadThigh = 1.32;
      leadShin = 0.18;
      backThigh = 1.84;
      backShin = 0.18;
      break;
    }

    case 'FATALITY_EXEC': {
      const t = Math.min(1, fatalityPhase / 25);
      hipY = -90;
      torsoAngle = -Math.PI / 2 + (fatalityPhase > 55 ? 0.25 : -0.08);
      leadUpperArm = fatalityPhase < 45 ? lerp(0.6, -1.35, t) : -0.05;
      leadForearm = fatalityPhase < 45 ? -0.35 : 0.05;
      backUpperArm = fatalityPhase < 45 ? lerp(1.0, -1.65, t) : 0.25;
      backForearm = fatalityPhase < 45 ? -0.35 : 0.1;
      break;
    }

    case 'FATALITY_VICTIM': {
      const tremble = Math.sin(frame * 0.9) * 3;
      hipY = -86;
      hipX = tremble;
      torsoAngle = -Math.PI / 2 - 0.18;
      headAngle = -0.25;
      leadUpperArm = 0.4;
      leadForearm = -0.8;
      backUpperArm = 1.8;
      backForearm = -0.7;
      break;
    }
  }

  const hip: Vec2 = { x: hipX, y: hipY };
  const shoulder: Vec2 = {
    x: hip.x + Math.cos(torsoAngle) * torsoLen,
    y: hip.y + Math.sin(torsoAngle) * torsoLen,
  };
  const head: Vec2 = {
    x: shoulder.x + Math.cos(torsoAngle + headAngle) * 24,
    y: shoulder.y + Math.sin(torsoAngle + headAngle) * 24,
  };

  const leadShoulder: Vec2 = { x: shoulder.x + 7, y: shoulder.y + 4 };
  const backShoulder: Vec2 = { x: shoulder.x - 8, y: shoulder.y + 5 };

  const leadArm = twoBone(leadShoulder, 31, 29, leadUpperArm, leadForearm);
  const backArm = twoBone(backShoulder, 30, 28, backUpperArm, backForearm);

  const leadHip: Vec2 = { x: hip.x + 6, y: hip.y + 2 };
  const backHip: Vec2 = { x: hip.x - 6, y: hip.y + 2 };

  const leadLeg = twoBone(leadHip, 42, 42, leadThigh, leadShin);
  const backLeg = twoBone(backHip, 42, 42, backThigh, backShin);

  return {
    hip,
    shoulder,
    head,
    torsoAngle,
    headAngle,
    leadShoulder,
    leadElbow: leadArm.mid,
    leadHand: leadArm.end,
    backShoulder,
    backElbow: backArm.mid,
    backHand: backArm.end,
    leadKnee: leadLeg.mid,
    leadFoot: leadLeg.end,
    backKnee: backLeg.mid,
    backFoot: backLeg.end,
    bodyRotation,
    bodyOffsetY,
  };
}

function drawLimb(
  ctx: CanvasRenderingContext2D,
  a: Vec2,
  b: Vec2,
  w1: number,
  w2: number,
  fill: string,
  outline = '#05070d'
): void {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;

  ctx.beginPath();
  ctx.moveTo(a.x + nx * (w1 / 2), a.y + ny * (w1 / 2));
  ctx.lineTo(b.x + nx * (w2 / 2), b.y + ny * (w2 / 2));
  ctx.lineTo(b.x - nx * (w2 / 2), b.y - ny * (w2 / 2));
  ctx.lineTo(a.x - nx * (w1 / 2), a.y - ny * (w1 / 2));
  ctx.closePath();

  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = outline;
  ctx.lineWidth = 1.8;
  ctx.stroke();
}

function renderBodyGeometry(
  ctx: CanvasRenderingContext2D,
  fighter: Fighter,
  pose: FighterPose,
  tick: number,
  silhouetteAlpha = 1,
  overrideColor?: string
): void {
  const isKazan = fighter.id === 'kazan';
  const primary = overrideColor ?? (isKazan ? '#eab308' : '#0ea5e9');
  const primaryDark = overrideColor ?? (isKazan ? '#a16207' : '#0369a1');
  const primaryBright = overrideColor ?? (isKazan ? '#fde047' : '#7dd3fc');
  const underSuit = overrideColor ?? '#111622';
  const skin = overrideColor ?? '#d6a37a';
  const eyeColor = isKazan ? '#fef08a' : '#bae6fd';
  const glowColor = isKazan ? 'rgba(249, 115, 22, 0.85)' : 'rgba(56, 189, 248, 0.85)';

  ctx.save();
  ctx.globalAlpha = silhouetteAlpha;

  // Apply whole-body transform around feet/hip
  ctx.translate(0, pose.bodyOffsetY);
  if (pose.bodyRotation !== 0) {
    ctx.translate(pose.hip.x, pose.hip.y);
    ctx.rotate(pose.bodyRotation);
    ctx.translate(-pose.hip.x, -pose.hip.y);
  }

  // --- BACK LEG ---
  drawLimb(ctx, pose.hip, pose.backKnee, 18, 14, underSuit);
  drawLimb(ctx, pose.backKnee, pose.backFoot, 14, 11, primaryDark);
  // Boot
  ctx.fillStyle = '#090b10';
  ctx.beginPath();
  ctx.ellipse(pose.backFoot.x + 5, pose.backFoot.y + 2, 11, 5.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // --- BACK ARM ---
  drawLimb(ctx, pose.backShoulder, pose.backElbow, 13, 10, skin);
  drawLimb(ctx, pose.backElbow, pose.backHand, 11, 9, primaryDark);
  ctx.fillStyle = underSuit;
  ctx.beginPath();
  ctx.arc(pose.backHand.x, pose.backHand.y, 6, 0, Math.PI * 2);
  ctx.fill();

  // --- FLOWING HEADBAND TAILS (cloth physics) ---
  if (!overrideColor) {
    ctx.save();
    ctx.strokeStyle = primaryDark;
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(pose.head.x - 8, pose.head.y - 6);
    for (let i = 0; i < 3; i++) {
      const wave = Math.sin(tick * 0.16 + i * 1.1) * (3 + i * 2);
      ctx.lineTo(pose.head.x - 18 - i * 11, pose.head.y - 2 + i * 5 + wave);
    }
    ctx.stroke();
    ctx.restore();
  }

  // --- TORSO & NINJA VEST ---
  const perpX = -Math.sin(pose.torsoAngle);
  const perpY = Math.cos(pose.torsoAngle);
  ctx.beginPath();
  ctx.moveTo(pose.shoulder.x - perpX * 18, pose.shoulder.y - perpY * 18);
  ctx.lineTo(pose.shoulder.x + perpX * 18, pose.shoulder.y + perpY * 18);
  ctx.lineTo(pose.hip.x + perpX * 13, pose.hip.y + perpY * 13);
  ctx.lineTo(pose.hip.x - perpX * 13, pose.hip.y - perpY * 13);
  ctx.closePath();
  ctx.fillStyle = underSuit;
  ctx.fill();
  ctx.strokeStyle = '#05070d';
  ctx.lineWidth = 2;
  ctx.stroke();

  // MK-style V-vest armor plates
  if (!overrideColor) {
    ctx.beginPath();
    ctx.moveTo(pose.shoulder.x - perpX * 17, pose.shoulder.y - perpY * 17);
    ctx.lineTo(pose.shoulder.x + perpX * 17, pose.shoulder.y + perpY * 17);
    ctx.lineTo(pose.hip.x + perpX * 8, pose.hip.y + perpY * 8);
    ctx.lineTo(pose.hip.x - perpX * 8, pose.hip.y - perpY * 8);
    ctx.closePath();
    ctx.fillStyle = primary;
    ctx.fill();

    // Inner V-chest highlight
    ctx.beginPath();
    ctx.moveTo(pose.shoulder.x - perpX * 7, pose.shoulder.y - perpY * 7);
    ctx.lineTo(pose.shoulder.x + perpX * 7, pose.shoulder.y + perpY * 7);
    ctx.lineTo(
      (pose.shoulder.x + pose.hip.x) / 2,
      (pose.shoulder.y + pose.hip.y) / 2 + 4
    );
    ctx.closePath();
    ctx.fillStyle = underSuit;
    ctx.fill();

    // Sash / Belt at waist
    ctx.fillStyle = primaryDark;
    ctx.fillRect(pose.hip.x - 14, pose.hip.y - 6, 28, 7);
    ctx.fillStyle = primaryBright;
    ctx.fillRect(pose.hip.x - 4, pose.hip.y - 7, 8, 9);
  }

  // --- LEAD LEG ---
  drawLimb(ctx, pose.hip, pose.leadKnee, 19, 15, underSuit);
  drawLimb(ctx, pose.leadKnee, pose.leadFoot, 15, 11, primary);
  // Knee pad
  ctx.fillStyle = primaryDark;
  ctx.beginPath();
  ctx.arc(pose.leadKnee.x, pose.leadKnee.y, 7.5, 0, Math.PI * 2);
  ctx.fill();
  // Boot
  ctx.fillStyle = '#090b10';
  ctx.beginPath();
  ctx.ellipse(pose.leadFoot.x + 6, pose.leadFoot.y + 2, 12, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  // --- HEAD / NINJA HOOD & MASK ---
  ctx.save();
  ctx.translate(pose.head.x, pose.head.y);
  ctx.rotate(pose.headAngle);

  // Hood
  ctx.fillStyle = underSuit;
  ctx.beginPath();
  ctx.ellipse(0, 0, 14, 16, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#05070d';
  ctx.lineWidth = 2;
  ctx.stroke();

  if (!overrideColor) {
    // Upper face skin slit
    ctx.fillStyle = skin;
    ctx.fillRect(1, -6, 11, 7);

    // Ninja Face Mask (lower half)
    ctx.fillStyle = primary;
    ctx.beginPath();
    ctx.moveTo(-2, 0);
    ctx.lineTo(14, 0);
    ctx.lineTo(12, 13);
    ctx.lineTo(-4, 12);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = primaryDark;
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Glowing Ninja Eyes
    ctx.shadowColor = glowColor;
    ctx.shadowBlur = 9;
    ctx.fillStyle = eyeColor;
    ctx.beginPath();
    ctx.moveTo(4, -4);
    ctx.lineTo(11, -5.5);
    ctx.lineTo(10, -2);
    ctx.lineTo(4, -2);
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;

    // Brow trim on hood
    ctx.fillStyle = primaryDark;
    ctx.fillRect(-13, -11, 25, 4);
  }
  ctx.restore();

  // --- LEAD ARM ---
  drawLimb(ctx, pose.leadShoulder, pose.leadElbow, 14, 11, skin);
  drawLimb(ctx, pose.leadElbow, pose.leadHand, 12, 10, primary);
  // Shoulder pad
  ctx.fillStyle = primary;
  ctx.beginPath();
  ctx.arc(pose.leadShoulder.x, pose.leadShoulder.y, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#05070d';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Fist (with elemental glow on attacks!)
  const attacking =
    fighter.state === 'PUNCH' ||
    fighter.state === 'UPPERCUT' ||
    fighter.state === 'SPECIAL' ||
    fighter.state === 'AIR_PUNCH' ||
    fighter.state === 'FATALITY_EXEC';

  if (attacking && !overrideColor) {
    ctx.shadowColor = glowColor;
    ctx.shadowBlur = 16;
    ctx.fillStyle = primaryBright;
  } else {
    ctx.fillStyle = underSuit;
  }
  ctx.beginPath();
  ctx.arc(pose.leadHand.x, pose.leadHand.y, attacking ? 8.5 : 6.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;

  ctx.restore();
}

export function drawFighter(
  ctx: CanvasRenderingContext2D,
  fighter: Fighter,
  tick: number
): void {
  if (fighter.shattered) return;

  // 1. Dynamic Ground Shadow (shrinks & fades when jumping high)
  const heightAboveGround = Math.max(0, GROUND_Y - fighter.y);
  const shadowScale = Math.max(0.38, 1 - heightAboveGround / 280);
  const shadowAlpha = Math.max(0.18, 0.58 - heightAboveGround / 320);

  ctx.save();
  ctx.fillStyle = `rgba(2, 4, 10, ${shadowAlpha})`;
  ctx.beginPath();
  ctx.ellipse(fighter.x, GROUND_Y + 4, 42 * shadowScale, 11 * shadowScale, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 2. Elemental Afterimages during fast attacks/dashes
  for (const ghost of fighter.afterimages) {
    const ghostPose = computePose(ghost.state, ghost.stateFrame, 0, 0);
    ctx.save();
    ctx.translate(ghost.x, ghost.y);
    ctx.scale(ghost.facing, 1);
    renderBodyGeometry(ctx, fighter, ghostPose, tick, ghost.alpha, ghost.color);
    ctx.restore();
  }

  // 3. Subtle Sub-Zerox cold aura
  if (fighter.id === 'subzerox' && fighter.state !== 'DEFEATED') {
    const auraR = 72 + Math.sin(tick * 0.1) * 6;
    const aura = ctx.createRadialGradient(fighter.x, fighter.y - 82, 10, fighter.x, fighter.y - 82, auraR);
    aura.addColorStop(0, 'rgba(56, 189, 248, 0.14)');
    aura.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(fighter.x, fighter.y - 82, auraR, 0, Math.PI * 2);
    ctx.fill();
  }

  // 4. Main Fighter Pose
  const pose = computePose(fighter.state, fighter.stateFrame, fighter.vy, fighter.fatalityPhase);

  ctx.save();
  ctx.translate(fighter.x, fighter.y);
  ctx.scale(fighter.facing, 1);

  // Brief flicker on wakeup invulnerability
  if (fighter.invulnTimer > 0 && Math.floor(tick / 3) % 2 === 0) {
    ctx.globalAlpha = 0.65;
  }

  // Hit flash white/crimson tint
  const flashColor =
    fighter.hitFlashTimer > 0 ? 'rgba(254, 226, 226, 0.92)' : undefined;

  renderBodyGeometry(ctx, fighter, pose, tick, 1, flashColor);

  // Block energy shield arc
  if (fighter.state === 'BLOCK_STAND' || fighter.state === 'BLOCK_CROUCH') {
    const shieldY = fighter.state === 'BLOCK_CROUCH' ? -60 : -95;
    ctx.strokeStyle =
      fighter.id === 'kazan'
        ? 'rgba(250, 204, 21, 0.55)'
        : 'rgba(125, 211, 252, 0.55)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(16, shieldY, 34, -Math.PI * 0.42, Math.PI * 0.42);
    ctx.stroke();
  }

  // Frozen Ice Block Encasement
  if (fighter.state === 'FROZEN' || (fighter.state === 'FATALITY_VICTIM' && fighter.frozenTimer > 0)) {
    ctx.save();
    const iceGrad = ctx.createLinearGradient(-38, -172, 38, 0);
    iceGrad.addColorStop(0, 'rgba(186, 230, 253, 0.68)');
    iceGrad.addColorStop(0.5, 'rgba(56, 189, 248, 0.48)');
    iceGrad.addColorStop(1, 'rgba(14, 165, 233, 0.62)');

    ctx.fillStyle = iceGrad;
    ctx.strokeStyle = 'rgba(224, 242, 254, 0.9)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-36, 2);
    ctx.lineTo(-42, -95);
    ctx.lineTo(-22, -168);
    ctx.lineTo(14, -176);
    ctx.lineTo(40, -108);
    ctx.lineTo(36, 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Faceted frost lines
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-22, -168);
    ctx.lineTo(4, -92);
    ctx.lineTo(-32, -32);
    ctx.moveTo(4, -92);
    ctx.lineTo(36, -64);
    ctx.stroke();
    ctx.restore();
  }

  // Dizzy stars ("FINISH HIM!" indicator above head)
  if (fighter.state === 'DIZZY') {
    for (let i = 0; i < 3; i++) {
      const ang = tick * 0.11 + (i * Math.PI * 2) / 3;
      const sx = pose.head.x + Math.cos(ang) * 26;
      const sy = pose.head.y - 26 + Math.sin(ang) * 7;
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(sx, sy, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();
}
