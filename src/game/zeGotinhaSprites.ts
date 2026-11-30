import { GROUND_Y } from './arena';
import { computeSpriteMotion } from './spriteMotion';
import { Fighter, FighterState } from './types';

export interface ZeGotinhaFrame {
  canvas: HTMLCanvasElement;
  sx: number;
  sy: number;
  sw: number;
  sh: number;
  anchorX: number;
  anchorY: number;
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
  frameA: ZeGotinhaFrame | null;
  frameB?: ZeGotinhaFrame | null;
  blend?: number;
  yOffset: number;
  anchorCenterY: boolean;
}

const TARGET_STANDING_HEIGHT = 196;

const SHEET_SPECS: SheetSpec[] = [
  {
    key: 'idle',
    url: '/assets/ze_gotinha/sheets/idle.png',
    frameCount: 6,
    cellW: 69,
    cellH: 138,
    anchorX: 30,
    anchorY: 135,
    refHeight: 122,
  },
  {
    key: 'walkFwd',
    url: '/assets/ze_gotinha/sheets/walk_fwd.png',
    frameCount: 7,
    cellW: 76,
    cellH: 117,
    anchorX: 44,
    anchorY: 114,
    refHeight: 122,
  },
  {
    key: 'walkBack',
    url: '/assets/ze_gotinha/sheets/walk_back.png',
    frameCount: 7,
    cellW: 76,
    cellH: 117,
    anchorX: 44,
    anchorY: 114,
    refHeight: 122,
  },
  {
    key: 'run',
    url: '/assets/ze_gotinha/sheets/run.png',
    frameCount: 5,
    cellW: 102,
    cellH: 119,
    anchorX: 62,
    anchorY: 116,
    refHeight: 122,
  },
  {
    key: 'jump',
    url: '/assets/ze_gotinha/sheets/jump.png',
    frameCount: 4,
    cellW: 118,
    cellH: 127,
    anchorX: 60,
    anchorY: 124,
    refHeight: 122,
  },
  {
    key: 'fall',
    url: '/assets/ze_gotinha/sheets/fall.png',
    frameCount: 6,
    cellW: 108,
    cellH: 122,
    anchorX: 63,
    anchorY: 119,
    refHeight: 122,
  },
  {
    key: 'block',
    url: '/assets/ze_gotinha/sheets/block.png',
    frameCount: 3,
    cellW: 75,
    cellH: 116,
    anchorX: 39,
    anchorY: 113,
    refHeight: 122,
  },
  {
    key: 'dodge',
    url: '/assets/ze_gotinha/sheets/dodge.png',
    frameCount: 3,
    cellW: 129,
    cellH: 104,
    anchorX: 71,
    anchorY: 101,
    refHeight: 122,
  },
  {
    key: 'lightAttack',
    url: '/assets/ze_gotinha/sheets/light_attack.png',
    frameCount: 4,
    cellW: 124,
    cellH: 115,
    anchorX: 53,
    anchorY: 112,
    refHeight: 122,
  },
  {
    key: 'mediumAttack',
    url: '/assets/ze_gotinha/sheets/medium_attack.png',
    frameCount: 5,
    cellW: 101,
    cellH: 109,
    anchorX: 55,
    anchorY: 106,
    refHeight: 122,
  },
  {
    key: 'heavyAttack',
    url: '/assets/ze_gotinha/sheets/heavy_attack.png',
    frameCount: 4,
    cellW: 117,
    cellH: 113,
    anchorX: 51,
    anchorY: 110,
    refHeight: 122,
  },
  {
    key: 'airAttack',
    url: '/assets/ze_gotinha/sheets/air_attack.png',
    frameCount: 3,
    cellW: 103,
    cellH: 106,
    anchorX: 59,
    anchorY: 103,
    refHeight: 122,
  },
  {
    key: 'lightKick',
    url: '/assets/ze_gotinha/sheets/light_kick.png',
    frameCount: 4,
    cellW: 96,
    cellH: 114,
    anchorX: 41,
    anchorY: 111,
    refHeight: 122,
  },
  {
    key: 'mediumKick',
    url: '/assets/ze_gotinha/sheets/medium_kick.png',
    frameCount: 4,
    cellW: 92,
    cellH: 109,
    anchorX: 46,
    anchorY: 106,
    refHeight: 122,
  },
  {
    key: 'heavyKick',
    url: '/assets/ze_gotinha/sheets/heavy_kick.png',
    frameCount: 3,
    cellW: 133,
    cellH: 118,
    anchorX: 53,
    anchorY: 115,
    refHeight: 122,
  },
  {
    key: 'airKick',
    url: '/assets/ze_gotinha/sheets/air_kick.png',
    frameCount: 4,
    cellW: 104,
    cellH: 96,
    anchorX: 52,
    anchorY: 93,
    refHeight: 122,
  },
  {
    key: 'special1Cast',
    url: '/assets/ze_gotinha/sheets/special1_cast.png',
    frameCount: 3,
    cellW: 118,
    cellH: 103,
    anchorX: 59,
    anchorY: 100,
    refHeight: 122,
  },
  {
    key: 'blueBeam',
    url: '/assets/ze_gotinha/sheets/blue_beam.png',
    frameCount: 1,
    cellW: 253,
    cellH: 79,
    anchorX: 172,
    anchorY: 40,
    refHeight: 122,
  },
  {
    key: 'special2Cast',
    url: '/assets/ze_gotinha/sheets/special2_cast.png',
    frameCount: 4,
    cellW: 169,
    cellH: 123,
    anchorX: 70,
    anchorY: 120,
    refHeight: 122,
  },
  {
    key: 'special3Cast',
    url: '/assets/ze_gotinha/sheets/special3_cast.png',
    frameCount: 4,
    cellW: 147,
    cellH: 136,
    anchorX: 68,
    anchorY: 133,
    refHeight: 122,
  },
  {
    key: 'superMove',
    url: '/assets/ze_gotinha/sheets/super_move.png',
    frameCount: 4,
    cellW: 128,
    cellH: 135,
    anchorX: 61,
    anchorY: 132,
    refHeight: 122,
  },
  {
    key: 'superCross',
    url: '/assets/ze_gotinha/sheets/super_cross.png',
    frameCount: 1,
    cellW: 223,
    cellH: 144,
    anchorX: 70,
    anchorY: 72,
    refHeight: 122,
  },
  {
    key: 'fatality',
    url: '/assets/ze_gotinha/sheets/fatality.png',
    frameCount: 3,
    cellW: 71,
    cellH: 123,
    anchorX: 33,
    anchorY: 120,
    refHeight: 122,
  },
  {
    key: 'winPose',
    url: '/assets/ze_gotinha/sheets/win_pose.png',
    frameCount: 4,
    cellW: 82,
    cellH: 134,
    anchorX: 40,
    anchorY: 131,
    refHeight: 122,
  },
  {
    key: 'intro',
    url: '/assets/ze_gotinha/sheets/intro.png',
    frameCount: 4,
    cellW: 149,
    cellH: 157,
    anchorX: 61,
    anchorY: 154,
    refHeight: 122,
  },
  {
    key: 'winExtra',
    url: '/assets/ze_gotinha/sheets/win_extra.png',
    frameCount: 4,
    cellW: 130,
    cellH: 176,
    anchorX: 59,
    anchorY: 173,
    refHeight: 122,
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

function sliceSheet(img: HTMLImageElement, spec: SheetSpec): ZeGotinhaFrame[] {
  const frames: ZeGotinhaFrame[] = [];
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
  frames: ZeGotinhaFrame[],
  progressOrTick: number,
  ticksPerFrame: number,
  pingPong = false
): { frameA: ZeGotinhaFrame | null; frameB: ZeGotinhaFrame | null; blend: number } {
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

function mapProgress(frames: ZeGotinhaFrame[], stateFrame: number, totalFrames: number): ZeGotinhaFrame | null {
  if (!frames.length) return null;
  const t = Math.max(0, Math.min(0.999, stateFrame / Math.max(1, totalFrames)));
  return frames[Math.min(frames.length - 1, Math.floor(t * frames.length))] ?? frames[0];
}

export class ZeGotinhaSpriteBank {
  private banks: Record<string, ZeGotinhaFrame[]> = {};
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

  private getFrames(key: string): ZeGotinhaFrame[] {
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
    const fall = this.getFrames('fall');
    const block = this.getFrames('block');
    const dodge = this.getFrames('dodge');
    const lightAttack = this.getFrames('lightAttack');
    const mediumAttack = this.getFrames('mediumAttack');
    const heavyAttack = this.getFrames('heavyAttack');
    const airAttack = this.getFrames('airAttack');
    const lightKick = this.getFrames('lightKick');
    const mediumKick = this.getFrames('mediumKick');
    const heavyKick = this.getFrames('heavyKick');
    const airKick = this.getFrames('airKick');
    const special1Cast = this.getFrames('special1Cast');
    const special2Cast = this.getFrames('special2Cast');
    const special3Cast = this.getFrames('special3Cast');
    const superMove = this.getFrames('superMove');
    const fatality = this.getFrames('fatality');
    const winPose = this.getFrames('winPose');
    const intro = this.getFrames('intro');
    const winExtra = this.getFrames('winExtra');

    if (isRoundIntro && state === 'IDLE' && intro.length > 0) {
      if (f < 72) {
        const idx = Math.min(intro.length - 1, Math.floor(f / 16));
        return { frameA: intro[idx] ?? intro[0], yOffset: 0, anchorCenterY: false };
      }
      return {
        frameA: intro[3] ?? idle[3] ?? idle[0] ?? null,
        yOffset: 0,
        anchorCenterY: false,
      };
    }

    switch (state) {
      case 'IDLE': {
        if (fighter.landingTimer > 2 && fall[1]) {
          return { frameA: fall[1], yOffset: 0, anchorCenterY: false };
        }
        const s = sampleSequence(idle, tick, 9, true);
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
          frameA: fall[1] ?? block[2] ?? idle[0] ?? null,
          yOffset: 0,
          anchorCenterY: false,
        };
      }

      case 'JUMP': {
        let frameA = jump[1];
        if (f < 3) frameA = jump[0];
        else if (fighter.vy < -3.5) frameA = jump[1];
        else if (fighter.vy <= 4.0) frameA = jump[2];
        else frameA = jump[3];
        return { frameA: frameA ?? jump[0] ?? idle[0] ?? null, yOffset: 0, anchorCenterY: false };
      }

      case 'BLOCK_STAND': {
        const idx = f < 4 ? 0 : f < 10 ? 1 : 2;
        return { frameA: block[idx] ?? block[0] ?? idle[0] ?? null, yOffset: 0, anchorCenterY: false };
      }

      case 'BLOCK_CROUCH': {
        return {
          frameA: fall[1] ?? block[2] ?? block[0] ?? idle[0] ?? null,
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
        const seq = [mediumAttack[0], mediumAttack[1], mediumAttack[2], mediumAttack[3]].filter(
          (fr): fr is ZeGotinhaFrame => Boolean(fr)
        );
        const frameA = mapProgress(seq, f, 19);
        return { frameA: frameA ?? mediumAttack[2] ?? idle[0] ?? null, yOffset: 0, anchorCenterY: false };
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
        const frameA = mapProgress(mediumKick, f, 19);
        return { frameA: frameA ?? mediumKick[1] ?? idle[0] ?? null, yOffset: 0, anchorCenterY: false };
      }

      case 'HEAVY_KICK': {
        const frameA = mapProgress(heavyKick, f, 27);
        return { frameA: frameA ?? heavyKick[0] ?? idle[0] ?? null, yOffset: 0, anchorCenterY: false };
      }

      case 'SWEEP': {
        const seq = [heavyKick[0], heavyKick[1], heavyKick[2]].filter(
          (fr): fr is ZeGotinhaFrame => Boolean(fr)
        );
        const frameA = mapProgress(seq, f, 27);
        return { frameA: frameA ?? heavyKick[1] ?? idle[0] ?? null, yOffset: 0, anchorCenterY: false };
      }

      case 'AIR_PUNCH': {
        const frameA = mapProgress(airAttack, f, 17);
        return { frameA: frameA ?? airAttack[0] ?? idle[0] ?? null, yOffset: 0, anchorCenterY: false };
      }

      case 'AIR_KICK': {
        const frameA = mapProgress(airKick, f, 20);
        return { frameA: frameA ?? airKick[0] ?? idle[0] ?? null, yOffset: 0, anchorCenterY: false };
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

      case 'ZE_GOTINHA_SHIELD_DASH': {
        const frameA = mapProgress(special2Cast, f, 25);
        return {
          frameA: frameA ?? special2Cast[0] ?? idle[0] ?? null,
          yOffset: 0,
          anchorCenterY: false,
        };
      }

      case 'ZE_GOTINHA_SUS_PULSE': {
        const frameA = mapProgress(special3Cast, f, 27);
        return {
          frameA: frameA ?? special3Cast[0] ?? idle[0] ?? null,
          yOffset: 0,
          anchorCenterY: false,
        };
      }

      case 'ZE_GOTINHA_SUPER': {
        const frameA = mapProgress(superMove, f, 33);
        return {
          frameA: frameA ?? superMove[0] ?? idle[0] ?? null,
          yOffset: 0,
          anchorCenterY: false,
        };
      }

      // === REAÇÕES, QUEDAS & VITÓRIA ===
      case 'HITSTUN':
      case 'STUN_PULLED': {
        const idx = f < 7 ? 2 : 3;
        return {
          frameA: fall[idx] ?? fall[0] ?? idle[0] ?? null,
          yOffset: 0,
          anchorCenterY: false,
        };
      }

      case 'FROZEN': {
        return {
          frameA: fall[2] ?? block[0] ?? idle[0] ?? null,
          yOffset: 0,
          anchorCenterY: false,
        };
      }

      case 'LAUNCHED': {
        return {
          frameA: fall[0] ?? fall[2] ?? idle[0] ?? null,
          yOffset: -52,
          anchorCenterY: true,
        };
      }

      case 'KNOCKDOWN': {
        const idx = f < 5 ? 0 : f < 11 ? 1 : 4;
        return {
          frameA: fall[idx] ?? fall[4] ?? idle[0] ?? null,
          yOffset: 0,
          anchorCenterY: false,
        };
      }

      case 'GROUNDED':
      case 'DEFEATED': {
        return {
          frameA: fall[5] ?? fall[4] ?? idle[0] ?? null,
          yOffset: 0,
          anchorCenterY: false,
        };
      }

      case 'WAKEUP': {
        const frameA = f < 6 ? fall[4] : f < 11 ? fall[1] : fall[2];
        return {
          frameA: frameA ?? fall[1] ?? idle[0] ?? null,
          yOffset: 0,
          anchorCenterY: false,
        };
      }

      case 'DIZZY': {
        const seq = [fall[2], fall[3], block[0], fall[3]].filter(
          (fr): fr is ZeGotinhaFrame => Boolean(fr)
        );
        const s = sampleSequence(seq, tick, 11, false);
        return { ...s, yOffset: 0, anchorCenterY: false };
      }

      case 'VICTORY': {
        if (f < 48 && winPose.length > 0) {
          const idx = Math.min(winPose.length - 1, Math.floor(f / 12));
          return {
            frameA: winPose[idx] ?? winPose[3] ?? idle[0] ?? null,
            yOffset: 0,
            anchorCenterY: false,
          };
        }
        return {
          frameA: winExtra[3] ?? winPose[3] ?? idle[0] ?? null,
          yOffset: 0,
          anchorCenterY: false,
        };
      }

      case 'FATALITY_EXEC': {
        const p = fighter.fatalityPhase;
        if (p < 18) {
          return { frameA: fatality[0] ?? idle[0] ?? null, yOffset: 0, anchorCenterY: false };
        }
        if (p < 36) {
          return { frameA: fatality[1] ?? fatality[0] ?? null, yOffset: 0, anchorCenterY: false };
        }
        if (p < 54) {
          return { frameA: fatality[2] ?? superMove[2] ?? null, yOffset: 0, anchorCenterY: false };
        }
        if (p < 105) {
          return { frameA: superMove[3] ?? special3Cast[2] ?? null, yOffset: 0, anchorCenterY: false };
        }
        return { frameA: winExtra[3] ?? winPose[3] ?? idle[0] ?? null, yOffset: 0, anchorCenterY: false };
      }

      case 'FATALITY_VICTIM': {
        return {
          frameA: fall[2] ?? fall[0] ?? idle[0] ?? null,
          yOffset: 0,
          anchorCenterY: false,
        };
      }

      default: {
        const s = sampleSequence(idle, tick, 9, true);
        return { ...s, yOffset: 0, anchorCenterY: false };
      }
    }
  }

  private drawSingleFrame(
    ctx: CanvasRenderingContext2D,
    frame: ZeGotinhaFrame,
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

  public drawZeGotinha(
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
    ctx.ellipse(fighter.x, GROUND_Y + 6, 42 * shadowScale, 10 * shadowScale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 2. SUS Blue Energy aura during specials, super, heavy finishers, or round intro
    const isAuraState =
      isRoundIntro ||
      fighter.state === 'SPECIAL' ||
      fighter.state === 'ZE_GOTINHA_SHIELD_DASH' ||
      fighter.state === 'ZE_GOTINHA_SUS_PULSE' ||
      fighter.state === 'ZE_GOTINHA_SUPER' ||
      fighter.state === 'UPPERCUT' ||
      fighter.state === 'HEAVY_PUNCH' ||
      fighter.state === 'HEAVY_KICK';

    if (isAuraState) {
      const auraR = fighter.state === 'ZE_GOTINHA_SUPER' ? 118 : 90 + Math.sin(tick * 0.35) * 9;
      const auraGrad = ctx.createRadialGradient(
        fighter.x,
        fighter.y - 94,
        12,
        fighter.x,
        fighter.y - 94,
        auraR
      );
      auraGrad.addColorStop(0, 'rgba(56, 189, 248, 0.40)');
      auraGrad.addColorStop(0.55, 'rgba(37, 99, 235, 0.22)');
      auraGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.save();
      ctx.fillStyle = auraGrad;
      ctx.beginPath();
      ctx.arc(fighter.x, fighter.y - 94, auraR, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 3. Afterimages during Dash / Dodge / Shield Dash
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

    // Blue Beam muzzle flash overlay when firing Special 1 projectile
    if (fighter.state === 'SPECIAL' && fighter.stateFrame >= 8 && fighter.stateFrame <= 16) {
      const beam = this.getFrames('blueBeam')[0];
      if (beam) {
        const fade = Math.max(0, 1 - (fighter.stateFrame - 8) / 8);
        const dw = beam.sw * beam.scale * 0.48;
        const dh = beam.sh * beam.scale * 0.48;
        ctx.save();
        ctx.imageSmoothingEnabled = false;
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = 0.88 * fade;
        ctx.translate(drawX + fighter.facing * 46, drawY - 102);
        ctx.scale(fighter.facing, 1);
        ctx.drawImage(beam.canvas, beam.sx, beam.sy, beam.sw, beam.sh, -dw * 0.10, -dh / 2, dw, dh);
        ctx.restore();
      }
    }

    // Super SUS Cross energy wave overlay during ZE_GOTINHA_SUPER active frames
    if (
      (fighter.state === 'ZE_GOTINHA_SUPER' && fighter.stateFrame >= 8 && fighter.stateFrame <= 23) ||
      (fighter.state === 'FATALITY_EXEC' && fighter.fatalityPhase >= 48 && fighter.fatalityPhase <= 76)
    ) {
      const crossWave = this.getFrames('superCross')[0];
      if (crossWave) {
        const progress =
          fighter.state === 'FATALITY_EXEC'
            ? Math.min(1, (fighter.fatalityPhase - 48) / 28)
            : Math.min(1, (fighter.stateFrame - 8) / 14);
        const fade = fighter.state === 'FATALITY_EXEC'
          ? Math.max(0, 1 - Math.max(0, fighter.fatalityPhase - 66) / 10)
          : Math.max(0, 1 - Math.max(0, fighter.stateFrame - 18) / 6);
        const dw = crossWave.sw * crossWave.scale * (0.65 + progress * 0.25);
        const dh = crossWave.sh * crossWave.scale * (0.65 + progress * 0.25);
        ctx.save();
        ctx.imageSmoothingEnabled = false;
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = 0.94 * fade;
        ctx.translate(drawX + fighter.facing * 48, drawY - 98);
        ctx.scale(fighter.facing, 1);
        ctx.drawImage(
          crossWave.canvas,
          crossWave.sx,
          crossWave.sy,
          crossWave.sw,
          crossWave.sh,
          -dw * 0.14,
          -dh / 2,
          dw,
          dh
        );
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

  public drawZeGotinhaBlastProjectile(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    dir: 1 | -1,
    life: number
  ): boolean {
    if (!this.ready) return false;
    const beam = this.getFrames('blueBeam')[0];
    if (!beam) return false;
    const pulse = 1 + Math.sin(life * 0.45) * 0.08;
    const dw = beam.sw * beam.scale * 0.42 * pulse;
    const dh = beam.sh * beam.scale * 0.42 * pulse;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.translate(x, y);
    ctx.scale(dir, 1);
    ctx.drawImage(beam.canvas, beam.sx, beam.sy, beam.sw, beam.sh, -dw * 0.78, -dh / 2, dw, dh);
    ctx.restore();
    return true;
  }

  public getIdlePreviewFrame(): ZeGotinhaFrame | null {
    if (!this.ready) return null;
    const intro = this.getFrames('intro');
    const winPose = this.getFrames('winPose');
    const idle = this.getFrames('idle');
    return intro[2] ?? winPose[3] ?? idle[3] ?? idle[0] ?? null;
  }
}
