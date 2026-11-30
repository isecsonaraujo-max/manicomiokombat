import { GROUND_Y } from './arena';
import { computeSpriteMotion } from './spriteMotion';
import { Fighter, FighterState } from './types';

export interface LucarioFrame {
  canvas: HTMLCanvasElement;
  sx: number;
  sy: number;
  sw: number;
  sh: number;
  anchorX: number; // horizontal center of Lucario's torso/stance relative to sx
  anchorY: number; // feet / baseline relative to sy
  scale: number;
}

interface SheetSpec {
  key: string;
  url: string;
  frameCount: number;
  cellW: number;
  cellH: number;
  anchorX: number;
  anchorY: number;
  refHeight: number;
}

interface ResolvedAnimation {
  frameA: LucarioFrame | null;
  frameB?: LucarioFrame | null;
  blend?: number;
  yOffset: number;
  anchorCenterY: boolean;
}

const TARGET_STANDING_HEIGHT = 200;

const SHEET_SPECS: SheetSpec[] = [
  {
    key: 'idle',
    url: '/assets/lucario/sheets/idle.png',
    frameCount: 6,
    cellW: 80,
    cellH: 120,
    anchorX: 40,
    anchorY: 120,
    refHeight: 120,
  },
  {
    key: 'walkFwd',
    url: '/assets/lucario/sheets/walk_fwd.png',
    frameCount: 5,
    cellW: 82,
    cellH: 124,
    anchorX: 43,
    anchorY: 124,
    refHeight: 120,
  },
  {
    key: 'walkBack',
    url: '/assets/lucario/sheets/walk_back.png',
    frameCount: 4,
    cellW: 82,
    cellH: 124,
    anchorX: 43,
    anchorY: 124,
    refHeight: 120,
  },
  {
    key: 'run',
    url: '/assets/lucario/sheets/run.png',
    frameCount: 5,
    cellW: 110,
    cellH: 118,
    anchorX: 53,
    anchorY: 118,
    refHeight: 120,
  },
  {
    key: 'jump',
    url: '/assets/lucario/sheets/jump.png',
    frameCount: 6,
    cellW: 102,
    cellH: 116,
    anchorX: 47,
    anchorY: 116,
    refHeight: 120,
  },
  {
    key: 'crouch',
    url: '/assets/lucario/sheets/crouch.png',
    frameCount: 1,
    cellW: 77,
    cellH: 76,
    anchorX: 43,
    anchorY: 76,
    refHeight: 120,
  },
  {
    key: 'fall',
    url: '/assets/lucario/sheets/fall.png',
    frameCount: 4,
    cellW: 74,
    cellH: 109,
    anchorX: 36,
    anchorY: 109,
    refHeight: 120,
  },
  {
    key: 'block',
    url: '/assets/lucario/sheets/block.png',
    frameCount: 3,
    cellW: 87,
    cellH: 116,
    anchorX: 44,
    anchorY: 116,
    refHeight: 120,
  },
  {
    key: 'dodge',
    url: '/assets/lucario/sheets/dodge.png',
    frameCount: 3,
    cellW: 107,
    cellH: 81,
    anchorX: 49,
    anchorY: 81,
    refHeight: 120,
  },
  {
    key: 'lightAttack',
    url: '/assets/lucario/sheets/light_attack.png',
    frameCount: 6,
    cellW: 90,
    cellH: 103,
    anchorX: 37,
    anchorY: 103,
    refHeight: 120,
  },
  {
    key: 'mediumAttack',
    url: '/assets/lucario/sheets/medium_attack.png',
    frameCount: 4,
    cellW: 138,
    cellH: 108,
    anchorX: 47,
    anchorY: 108,
    refHeight: 120,
  },
  {
    key: 'heavyAttack',
    url: '/assets/lucario/sheets/heavy_attack.png',
    frameCount: 4,
    cellW: 147,
    cellH: 105,
    anchorX: 54,
    anchorY: 105,
    refHeight: 120,
  },
  {
    key: 'lightKick',
    url: '/assets/lucario/sheets/light_kick.png',
    frameCount: 4,
    cellW: 88,
    cellH: 102,
    anchorX: 38,
    anchorY: 102,
    refHeight: 120,
  },
  {
    key: 'mediumKick',
    url: '/assets/lucario/sheets/medium_kick.png',
    frameCount: 3,
    cellW: 150,
    cellH: 103,
    anchorX: 80,
    anchorY: 103,
    refHeight: 120,
  },
  {
    key: 'heavyKick',
    url: '/assets/lucario/sheets/heavy_kick.png',
    frameCount: 3,
    cellW: 173,
    cellH: 100,
    anchorX: 66,
    anchorY: 100,
    refHeight: 120,
  },
  {
    key: 'airAttack',
    url: '/assets/lucario/sheets/air_attack.png',
    frameCount: 4,
    cellW: 79,
    cellH: 91,
    anchorX: 43,
    anchorY: 91,
    refHeight: 120,
  },
  {
    key: 'special1Cast',
    url: '/assets/lucario/sheets/special1_cast.png',
    frameCount: 3,
    cellW: 96,
    cellH: 98,
    anchorX: 45,
    anchorY: 95,
    refHeight: 120,
  },
  {
    key: 'auraBeam',
    url: '/assets/lucario/sheets/aura_beam.png',
    frameCount: 1,
    cellW: 155,
    cellH: 68,
    anchorX: 78,
    anchorY: 34,
    refHeight: 120,
  },
  {
    key: 'auraOrb',
    url: '/assets/lucario/sheets/aura_orb.png',
    frameCount: 1,
    cellW: 127,
    cellH: 55,
    anchorX: 64,
    anchorY: 28,
    refHeight: 120,
  },
  {
    key: 'special2Dash',
    url: '/assets/lucario/sheets/special2_dash.png',
    frameCount: 4,
    cellW: 201,
    cellH: 114,
    anchorX: 89,
    anchorY: 98,
    refHeight: 120,
  },
  {
    key: 'special3Pulse',
    url: '/assets/lucario/sheets/special3_pulse.png',
    frameCount: 3,
    cellW: 170,
    cellH: 104,
    anchorX: 47,
    anchorY: 102,
    refHeight: 120,
  },
  {
    key: 'superMove',
    url: '/assets/lucario/sheets/super_move.png',
    frameCount: 6,
    cellW: 112,
    cellH: 95,
    anchorX: 54,
    anchorY: 92,
    refHeight: 120,
  },
  {
    key: 'fatality',
    url: '/assets/lucario/sheets/fatality.png',
    frameCount: 4,
    cellW: 226,
    cellH: 97,
    anchorX: 66,
    anchorY: 97,
    refHeight: 120,
  },
  {
    key: 'winPose',
    url: '/assets/lucario/sheets/win_pose.png',
    frameCount: 3,
    cellW: 100,
    cellH: 111,
    anchorX: 50,
    anchorY: 111,
    refHeight: 120,
  },
  {
    key: 'intro',
    url: '/assets/lucario/sheets/intro.png',
    frameCount: 3,
    cellW: 157,
    cellH: 109,
    anchorX: 77,
    anchorY: 107,
    refHeight: 120,
  },
  {
    key: 'winExtra',
    url: '/assets/lucario/sheets/win_extra.png',
    frameCount: 4,
    cellW: 120,
    cellH: 116,
    anchorX: 62,
    anchorY: 109,
    refHeight: 120,
  },
];

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = src;
  });
}

function sliceSheet(img: HTMLImageElement, spec: SheetSpec): LucarioFrame[] {
  const frames: LucarioFrame[] = [];
  const scale = TARGET_STANDING_HEIGHT / spec.refHeight;
  for (let i = 0; i < spec.frameCount; i++) {
    const cell = document.createElement('canvas');
    cell.width = spec.cellW;
    cell.height = spec.cellH;
    const ctx = cell.getContext('2d')!;
    ctx.drawImage(
      img,
      i * spec.cellW,
      0,
      spec.cellW,
      spec.cellH,
      0,
      0,
      spec.cellW,
      spec.cellH
    );
    frames.push({
      canvas: cell,
      sx: 0,
      sy: 0,
      sw: spec.cellW,
      sh: spec.cellH,
      anchorX: spec.anchorX,
      anchorY: spec.anchorY,
      scale,
    });
  }
  return frames;
}

function sampleSequence(
  frames: LucarioFrame[],
  progressOrTick: number,
  ticksPerFrame: number,
  pingPong = false
): { frameA: LucarioFrame | null; frameB: LucarioFrame | null; blend: number } {
  if (!frames.length) return { frameA: null, frameB: null, blend: 0 };
  if (frames.length === 1) return { frameA: frames[0], frameB: null, blend: 0 };

  if (pingPong && frames.length >= 2) {
    const span = frames.length - 1;
    const cycle = span * 2;
    const phase = (progressOrTick / ticksPerFrame) % cycle;
    const idxA = Math.floor(phase);
    const frac = phase - idxA;
    const mapIdx = (idx: number) => (idx <= span ? idx : cycle - idx);
    const frameA = frames[mapIdx(idxA)] ?? frames[0];
    const frameB = frames[mapIdx((idxA + 1) % cycle)] ?? frameA;
    const blend = frac > 0.65 ? (frac - 0.65) / 0.35 : 0;
    return { frameA, frameB, blend: blend * 0.45 };
  }

  const phase = (progressOrTick / ticksPerFrame) % frames.length;
  const idxA = Math.floor(phase);
  const frac = phase - idxA;
  const frameA = frames[idxA] ?? frames[0];
  const frameB = frames[(idxA + 1) % frames.length] ?? frameA;
  const blend = frac > 0.72 ? (frac - 0.72) / 0.28 : 0;
  return { frameA, frameB, blend: blend * 0.35 };
}

function mapProgress(frames: LucarioFrame[], stateFrame: number, totalFrames: number): LucarioFrame | null {
  if (!frames.length) return null;
  const t = Math.max(0, Math.min(0.999, stateFrame / Math.max(1, totalFrames)));
  return frames[Math.min(frames.length - 1, Math.floor(t * frames.length))] ?? frames[0];
}

export class LucarioSpriteBank {
  private banks: Record<string, LucarioFrame[]> = {};
  private ready = false;
  private loading = false;

  public loadAll(): void {
    if (this.ready || this.loading) return;
    this.loading = true;
    Promise.all(
      SHEET_SPECS.map(async (spec) => {
        const img = await loadImage(spec.url);
        this.banks[spec.key] = sliceSheet(img, spec);
      })
    )
      .then(() => {
        this.ready = true;
      })
      .catch(() => {
        this.loading = false;
      });
  }

  private getFrames(key: string): LucarioFrame[] {
    return this.banks[key] ?? [];
  }

  private resolveAnimation(
    fighter: Fighter,
    tick: number,
    isRoundIntro: boolean
  ): ResolvedAnimation {
    const state: FighterState = fighter.state;
    const f = fighter.stateFrame;

    const idle = this.getFrames('idle');
    const walkFwd = this.getFrames('walkFwd');
    const walkBack = this.getFrames('walkBack');
    const run = this.getFrames('run');
    const jump = this.getFrames('jump');
    const crouch = this.getFrames('crouch');
    const fall = this.getFrames('fall');
    const block = this.getFrames('block');
    const dodge = this.getFrames('dodge');
    const lightAttack = this.getFrames('lightAttack');
    const mediumAttack = this.getFrames('mediumAttack');
    const heavyAttack = this.getFrames('heavyAttack');
    const lightKick = this.getFrames('lightKick');
    const mediumKick = this.getFrames('mediumKick');
    const heavyKick = this.getFrames('heavyKick');
    const airAttack = this.getFrames('airAttack');
    const special1Cast = this.getFrames('special1Cast');
    const special2Dash = this.getFrames('special2Dash');
    const special3Pulse = this.getFrames('special3Pulse');
    const superMove = this.getFrames('superMove');
    const fatality = this.getFrames('fatality');
    const winPose = this.getFrames('winPose');
    const intro = this.getFrames('intro');
    const winExtra = this.getFrames('winExtra');

    if (isRoundIntro && state === 'IDLE' && intro.length > 0) {
      if (f < 72) {
        const s = sampleSequence(intro, Math.max(0, f), 10, true);
        return { ...s, yOffset: 0, anchorCenterY: false };
      }
      return {
        frameA: winPose[2] ?? idle[0] ?? null,
        yOffset: 0,
        anchorCenterY: false,
      };
    }

    switch (state) {
      case 'IDLE': {
        if (fighter.landingTimer > 2 && jump[5]) {
          return { frameA: jump[5], yOffset: 0, anchorCenterY: false };
        }
        const s = sampleSequence(idle, tick, 8, false);
        return { ...s, yOffset: 0, anchorCenterY: false };
      }

      case 'WALK_FWD': {
        const s = sampleSequence(walkFwd, tick, 6, false);
        return { ...s, yOffset: 0, anchorCenterY: false };
      }

      case 'WALK_BACK': {
        const s = sampleSequence(walkBack, tick, 7, false);
        return { ...s, yOffset: 0, anchorCenterY: false };
      }

      case 'DASH_FWD': {
        const frameA = mapProgress(run, f, 13);
        return { frameA: frameA ?? run[0] ?? idle[0] ?? null, yOffset: 0, anchorCenterY: false };
      }

      case 'DASH_BACK':
      case 'DODGE_FWD':
      case 'DODGE_BACK': {
        const frameA =
          state === 'DODGE_BACK' || state === 'DASH_BACK'
            ? dodge[Math.max(0, Math.min(2, 2 - Math.floor(f / 5)))]
            : mapProgress(dodge, f, 15);
        return { frameA: frameA ?? dodge[0] ?? idle[0] ?? null, yOffset: 0, anchorCenterY: false };
      }

      case 'CROUCH': {
        return {
          frameA: crouch[0] ?? jump[5] ?? idle[0] ?? null,
          yOffset: 0,
          anchorCenterY: false,
        };
      }

      case 'JUMP': {
        let frameA = jump[2];
        if (f < 3) frameA = jump[0];
        else if (fighter.vy < -5.5) frameA = jump[1];
        else if (fighter.vy < -0.5) frameA = jump[2];
        else if (fighter.vy <= 4.5) frameA = jump[3];
        else frameA = jump[4];
        return { frameA: frameA ?? jump[0] ?? idle[0] ?? null, yOffset: 0, anchorCenterY: false };
      }

      case 'BLOCK_STAND': {
        const idx = f < 4 ? 0 : f < 10 ? 1 : 2;
        return { frameA: block[idx] ?? block[0] ?? idle[0] ?? null, yOffset: 0, anchorCenterY: false };
      }

      case 'BLOCK_CROUCH': {
        return {
          frameA: crouch[0] ?? block[2] ?? block[0] ?? idle[0] ?? null,
          yOffset: 0,
          anchorCenterY: false,
        };
      }

      // === ATAQUES BÁSICOS ===
      case 'PUNCH': {
        const frameA = mapProgress(lightAttack, f, 17);
        return { frameA: frameA ?? lightAttack[0] ?? idle[0] ?? null, yOffset: 0, anchorCenterY: false };
      }

      case 'LOW_SLASH': {
        const seq = [lightAttack[1], lightAttack[2], lightAttack[3], lightAttack[4], lightAttack[5]].filter(
          (fr): fr is LucarioFrame => Boolean(fr)
        );
        const frameA = mapProgress(seq, f, 19);
        return { frameA: frameA ?? lightAttack[3] ?? idle[0] ?? null, yOffset: 0, anchorCenterY: false };
      }

      case 'COMBO_STRIKE':
      case 'HEAVY_PUNCH': {
        const frameA = mapProgress(mediumAttack, f, state === 'COMBO_STRIKE' ? 25 : 24);
        return { frameA: frameA ?? mediumAttack[0] ?? idle[0] ?? null, yOffset: 0, anchorCenterY: false };
      }

      case 'UPPERCUT': {
        const frameA = mapProgress(heavyAttack, f, 29);
        return { frameA: frameA ?? heavyAttack[0] ?? idle[0] ?? null, yOffset: 0, anchorCenterY: false };
      }

      case 'KICK': {
        const frameA = mapProgress(lightKick, f, 23);
        return { frameA: frameA ?? lightKick[0] ?? idle[0] ?? null, yOffset: 0, anchorCenterY: false };
      }

      case 'LOW_KICK': {
        const seq = [lightKick[0], lightKick[1], lightKick[2], lightKick[3]].filter(
          (fr): fr is LucarioFrame => Boolean(fr)
        );
        const frameA = mapProgress(seq, f, 19);
        return { frameA: frameA ?? lightKick[2] ?? idle[0] ?? null, yOffset: 0, anchorCenterY: false };
      }

      case 'HEAVY_KICK': {
        const frameA = mapProgress(mediumKick, f, 27);
        return { frameA: frameA ?? mediumKick[0] ?? idle[0] ?? null, yOffset: 0, anchorCenterY: false };
      }

      case 'SWEEP': {
        const frameA = mapProgress(heavyKick, f, 27);
        return { frameA: frameA ?? heavyKick[0] ?? idle[0] ?? null, yOffset: 0, anchorCenterY: false };
      }

      case 'AIR_PUNCH':
      case 'AIR_KICK': {
        const total = state === 'AIR_PUNCH' ? 17 : 20;
        const frameA = mapProgress(airAttack, f, total);
        return { frameA: frameA ?? airAttack[0] ?? idle[0] ?? null, yOffset: 0, anchorCenterY: false };
      }

      // === PODERES ESPECIAIS ===
      case 'SPECIAL': {
        const idx = f < 5 ? 0 : f < 10 ? 1 : 2;
        return {
          frameA: special1Cast[idx] ?? special1Cast[0] ?? idle[0] ?? null,
          yOffset: 0,
          anchorCenterY: false,
        };
      }

      case 'LUCARIO_AURA_DASH': {
        const idx = f < 4 ? 0 : f < 8 ? 1 : f < 14 ? 2 : 3;
        return {
          frameA: special2Dash[idx] ?? special2Dash[0] ?? idle[0] ?? null,
          yOffset: 0,
          anchorCenterY: false,
        };
      }

      case 'LUCARIO_AURA_PULSE': {
        const idx = f < 7 ? 0 : f < 14 ? 1 : 2;
        return {
          frameA: special3Pulse[idx] ?? special3Pulse[0] ?? idle[0] ?? null,
          yOffset: 0,
          anchorCenterY: false,
        };
      }

      case 'LUCARIO_SUPER': {
        const frameA = mapProgress(superMove, f, 30);
        return {
          frameA: frameA ?? superMove[0] ?? idle[0] ?? null,
          yOffset: 0,
          anchorCenterY: false,
        };
      }

      // === REAÇÕES, QUEDAS & VITÓRIA ===
      case 'HITSTUN':
      case 'STUN_PULLED': {
        const idx = f < 7 ? 0 : 1;
        return {
          frameA: fall[idx] ?? fall[0] ?? idle[0] ?? null,
          yOffset: 0,
          anchorCenterY: false,
        };
      }

      case 'FROZEN': {
        return {
          frameA: fall[0] ?? block[0] ?? idle[0] ?? null,
          yOffset: 0,
          anchorCenterY: false,
        };
      }

      case 'LAUNCHED': {
        return {
          frameA: fall[1] ?? fall[2] ?? idle[0] ?? null,
          yOffset: -52,
          anchorCenterY: true,
        };
      }

      case 'KNOCKDOWN': {
        const idx = f < 5 ? 1 : f < 12 ? 2 : 3;
        return {
          frameA: fall[idx] ?? fall[3] ?? idle[0] ?? null,
          yOffset: 0,
          anchorCenterY: false,
        };
      }

      case 'GROUNDED':
      case 'DEFEATED': {
        return {
          frameA: fall[3] ?? fall[2] ?? idle[0] ?? null,
          yOffset: 0,
          anchorCenterY: false,
        };
      }

      case 'WAKEUP': {
        const frameA = f < 6 ? fall[2] : f < 11 ? jump[5] : jump[0];
        return {
          frameA: frameA ?? jump[5] ?? idle[0] ?? null,
          yOffset: 0,
          anchorCenterY: false,
        };
      }

      case 'DIZZY': {
        const seq = [fall[0], fall[1], block[0], fall[1]].filter(
          (fr): fr is LucarioFrame => Boolean(fr)
        );
        const s = sampleSequence(seq, tick, 11, false);
        return { ...s, yOffset: 0, anchorCenterY: false };
      }

      case 'VICTORY': {
        if (f < 48 && winExtra.length > 0) {
          const idx = Math.min(winExtra.length - 1, Math.floor(f / 12));
          return {
            frameA: winExtra[idx] ?? winPose[2] ?? idle[0] ?? null,
            yOffset: 0,
            anchorCenterY: false,
          };
        }
        const poseIdx = f < 64 ? 0 : f < 80 ? 1 : 2;
        return {
          frameA: winPose[poseIdx] ?? winPose[2] ?? idle[0] ?? null,
          yOffset: 0,
          anchorCenterY: false,
        };
      }

      case 'FATALITY_EXEC': {
        const p = fighter.fatalityPhase;
        if (p < 22) {
          return { frameA: fatality[0] ?? idle[0] ?? null, yOffset: 0, anchorCenterY: false };
        }
        if (p < 54) {
          return { frameA: fatality[1] ?? fatality[0] ?? null, yOffset: 0, anchorCenterY: false };
        }
        if (p < 90) {
          return { frameA: fatality[2] ?? superMove[5] ?? null, yOffset: 0, anchorCenterY: false };
        }
        return { frameA: winPose[2] ?? winPose[1] ?? idle[0] ?? null, yOffset: 0, anchorCenterY: false };
      }

      case 'FATALITY_VICTIM': {
        return {
          frameA: fall[0] ?? idle[0] ?? null,
          yOffset: 0,
          anchorCenterY: false,
        };
      }

      default: {
        const s = sampleSequence(idle, tick, 8, false);
        return { ...s, yOffset: 0, anchorCenterY: false };
      }
    }
  }

  private drawSingleFrame(
    ctx: CanvasRenderingContext2D,
    frame: LucarioFrame,
    x: number,
    y: number,
    facing: 1 | -1,
    anchorCenterY: boolean,
    scaleXMult = 1,
    scaleYMult = 1,
    tiltRad = 0,
    extraAlpha = 1,
    lighter = false
  ): void {
    const dw = frame.sw * frame.scale;
    const dh = frame.sh * frame.scale;
    const dx = -frame.anchorX * frame.scale;
    const dy = anchorCenterY ? -dh / 2 : -frame.anchorY * frame.scale;

    ctx.save();
    ctx.imageSmoothingEnabled = false;
    if (lighter) {
      ctx.globalCompositeOperation = 'lighter';
    }
    if (extraAlpha < 1) {
      ctx.globalAlpha *= extraAlpha;
    }
    ctx.translate(x, y);
    ctx.scale(facing * scaleXMult, scaleYMult);
    if (tiltRad !== 0) ctx.rotate(tiltRad);
    ctx.drawImage(
      frame.canvas,
      frame.sx,
      frame.sy,
      frame.sw,
      frame.sh,
      dx,
      dy,
      dw,
      dh
    );
    ctx.restore();
  }

  public drawLucario(
    ctx: CanvasRenderingContext2D,
    fighter: Fighter,
    tick: number,
    isRoundIntro = false
  ): boolean {
    if (!this.ready || fighter.shattered) return false;

    const resolved = this.resolveAnimation(fighter, tick, isRoundIntro);
    if (!resolved.frameA) return false;

    const frame = resolved.frameA;
    const motion = computeSpriteMotion(
      fighter.state,
      fighter.stateFrame,
      fighter.vx,
      fighter.vy,
      fighter.facing,
      tick,
      fighter.landingSquash,
      fighter.wavedashChain
    );

    const drawX = fighter.x + motion.offsetX * fighter.facing;
    const drawY = fighter.y + resolved.yOffset + motion.offsetY;

    // 1. Ground contact shadow
    const distFromGround = Math.max(0, GROUND_Y - fighter.y);
    const shadowScale = Math.max(0.35, 1 - distFromGround / 300);
    ctx.save();
    ctx.fillStyle = 'rgba(0, 0, 0, 0.56)';
    ctx.beginPath();
    ctx.ellipse(fighter.x, GROUND_Y + 6, 44 * shadowScale, 10 * shadowScale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 2. Blue Aura energy glow during specials, super, or round intro
    const isAuraState =
      isRoundIntro ||
      fighter.state === 'SPECIAL' ||
      fighter.state === 'LUCARIO_AURA_DASH' ||
      fighter.state === 'LUCARIO_AURA_PULSE' ||
      fighter.state === 'LUCARIO_SUPER' ||
      fighter.state === 'UPPERCUT';

    if (isAuraState) {
      const auraR = fighter.state === 'LUCARIO_SUPER' ? 115 : 88 + Math.sin(tick * 0.35) * 9;
      const auraGrad = ctx.createRadialGradient(
        fighter.x,
        fighter.y - 96,
        12,
        fighter.x,
        fighter.y - 96,
        auraR
      );
      auraGrad.addColorStop(0, 'rgba(56, 189, 248, 0.36)');
      auraGrad.addColorStop(0.55, 'rgba(37, 99, 235, 0.18)');
      auraGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.save();
      ctx.fillStyle = auraGrad;
      ctx.beginPath();
      ctx.arc(fighter.x, fighter.y - 96, auraR, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 3. Afterimages during Dash / Dodge / Aura Dash
    for (const ghost of fighter.afterimages) {
      this.drawSingleFrame(
        ctx,
        frame,
        ghost.x,
        ghost.y + resolved.yOffset,
        ghost.facing,
        resolved.anchorCenterY,
        motion.scaleX,
        motion.scaleY,
        motion.tiltRad,
        ghost.alpha * 0.52,
        true
      );
    }

    // 4. Main sprite frame (smooth opacity, no blinking invuln bug)
    let spriteAlpha = 1;
    if ((fighter.state === 'DODGE_FWD' || fighter.state === 'DODGE_BACK') && fighter.invulnTimer > 0) {
      spriteAlpha = 0.78;
    }

    const blend = resolved.blend ?? 0;
    const primaryAlpha =
      resolved.frameB && blend > 0 ? spriteAlpha * (1 - blend * 0.5) : spriteAlpha;

    this.drawSingleFrame(
      ctx,
      frame,
      drawX,
      drawY,
      fighter.facing,
      resolved.anchorCenterY,
      motion.scaleX,
      motion.scaleY,
      motion.tiltRad,
      primaryAlpha,
      false
    );

    if (resolved.frameB && blend > 0.02) {
      this.drawSingleFrame(
        ctx,
        resolved.frameB,
        drawX,
        drawY,
        fighter.facing,
        resolved.anchorCenterY,
        motion.scaleX,
        motion.scaleY,
        motion.tiltRad,
        spriteAlpha * blend,
        false
      );
    }

    // Muzzle flash beam overlay right when firing Aura Sphere
    if (fighter.state === 'SPECIAL' && fighter.stateFrame >= 8 && fighter.stateFrame <= 15) {
      const beam = this.getFrames('auraBeam')[0];
      if (beam) {
        const fade = Math.max(0, 1 - (fighter.stateFrame - 8) / 8);
        const dw = beam.sw * beam.scale * 0.65;
        const dh = beam.sh * beam.scale * 0.65;
        ctx.save();
        ctx.imageSmoothingEnabled = false;
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = 0.85 * fade;
        ctx.translate(drawX + fighter.facing * 52, drawY - 106);
        ctx.scale(fighter.facing, 1);
        ctx.drawImage(beam.canvas, beam.sx, beam.sy, beam.sw, beam.sh, -dw * 0.15, -dh / 2, dw, dh);
        ctx.restore();
      }
    }

    if (fighter.hitFlashTimer > 0) {
      this.drawSingleFrame(
        ctx,
        frame,
        drawX,
        drawY,
        fighter.facing,
        resolved.anchorCenterY,
        motion.scaleX,
        motion.scaleY,
        motion.tiltRad,
        0.6,
        true
      );
    }

    // 5. Frozen Ice Prism overlay when hit by Sub-Zero Ice Orb
    if (fighter.state === 'FROZEN' || (fighter.state === 'FATALITY_VICTIM' && fighter.frozenTimer > 0)) {
      ctx.save();
      ctx.translate(fighter.x, fighter.y);
      const iceGrad = ctx.createLinearGradient(-34, -170, 34, 0);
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
      ctx.restore();
    }

    return true;
  }

  public drawAuraSphereProjectile(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    dir: 1 | -1,
    life: number
  ): boolean {
    if (!this.ready) return false;
    const orb = this.getFrames('auraOrb')[0];
    if (!orb) return false;
    const pulse = 1 + Math.sin(life * 0.45) * 0.08;
    const dw = orb.sw * orb.scale * 0.72 * pulse;
    const dh = orb.sh * orb.scale * 0.72 * pulse;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.translate(x, y);
    ctx.scale(dir, 1);
    ctx.drawImage(orb.canvas, orb.sx, orb.sy, orb.sw, orb.sh, -dw * 0.72, -dh / 2, dw, dh);
    ctx.restore();
    return true;
  }

  public getFatalitySlashOverlayFrame(): LucarioFrame | null {
    if (!this.ready) return null;
    const fatality = this.getFrames('fatality');
    return fatality[3] ?? null;
  }

  public getIdlePreviewFrame(): LucarioFrame | null {
    if (!this.ready) return null;
    const winPose = this.getFrames('winPose');
    const idle = this.getFrames('idle');
    return winPose[2] ?? idle[0] ?? null;
  }
}
