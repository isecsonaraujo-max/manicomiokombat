import { GROUND_Y } from './arena';
import { computeSpriteMotion } from './spriteMotion';
import { Fighter, FighterState } from './types';

export interface ArroganteFrame {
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
  frameA: ArroganteFrame | null;
  frameB?: ArroganteFrame | null;
  blend?: number;
  yOffset: number;
  anchorCenterY: boolean;
}

const TARGET_STANDING_HEIGHT = 198;
const REF_HEIGHT = 143;

const SHEET_SPECS: SheetSpec[] = [
  {
    key: 'idle',
    url: '/assets/arrogante/sheets/idle.png',
    frameCount: 6,
    cellW: 73,
    cellH: 156,
    anchorX: 36,
    anchorY: 149,
    refHeight: REF_HEIGHT,
  },
  {
    key: 'walkFwd',
    url: '/assets/arrogante/sheets/walk_fwd.png',
    frameCount: 6,
    cellW: 115,
    cellH: 152,
    anchorX: 46,
    anchorY: 145,
    refHeight: REF_HEIGHT,
  },
  {
    key: 'walkBack',
    url: '/assets/arrogante/sheets/walk_back.png',
    frameCount: 6,
    cellW: 115,
    cellH: 152,
    anchorX: 46,
    anchorY: 145,
    refHeight: REF_HEIGHT,
  },
  {
    key: 'run',
    url: '/assets/arrogante/sheets/run.png',
    frameCount: 5,
    cellW: 127,
    cellH: 142,
    anchorX: 30,
    anchorY: 135,
    refHeight: REF_HEIGHT,
  },
  {
    key: 'jump',
    url: '/assets/arrogante/sheets/jump.png',
    frameCount: 4,
    cellW: 156,
    cellH: 151,
    anchorX: 83,
    anchorY: 144,
    refHeight: REF_HEIGHT,
  },
  {
    key: 'fall',
    url: '/assets/arrogante/sheets/fall.png',
    frameCount: 6,
    cellW: 130,
    cellH: 135,
    anchorX: 49,
    anchorY: 128,
    refHeight: REF_HEIGHT,
  },
  {
    key: 'block',
    url: '/assets/arrogante/sheets/block.png',
    frameCount: 3,
    cellW: 92,
    cellH: 123,
    anchorX: 47,
    anchorY: 116,
    refHeight: REF_HEIGHT,
  },
  {
    key: 'dodge',
    url: '/assets/arrogante/sheets/dodge.png',
    frameCount: 3,
    cellW: 128,
    cellH: 93,
    anchorX: 55,
    anchorY: 86,
    refHeight: REF_HEIGHT,
  },
  {
    key: 'lightAttack',
    url: '/assets/arrogante/sheets/light_attack.png',
    frameCount: 4,
    cellW: 92,
    cellH: 127,
    anchorX: 42,
    anchorY: 120,
    refHeight: REF_HEIGHT,
  },
  {
    key: 'mediumAttack',
    url: '/assets/arrogante/sheets/medium_attack.png',
    frameCount: 5,
    cellW: 108,
    cellH: 122,
    anchorX: 50,
    anchorY: 115,
    refHeight: REF_HEIGHT,
  },
  {
    key: 'heavyAttack',
    url: '/assets/arrogante/sheets/heavy_attack.png',
    frameCount: 4,
    cellW: 142,
    cellH: 127,
    anchorX: 48,
    anchorY: 120,
    refHeight: REF_HEIGHT,
  },
  {
    key: 'airAttack',
    url: '/assets/arrogante/sheets/air_attack.png',
    frameCount: 2,
    cellW: 178,
    cellH: 119,
    anchorX: 42,
    anchorY: 112,
    refHeight: REF_HEIGHT,
  },
  {
    key: 'lightKick',
    url: '/assets/arrogante/sheets/light_kick.png',
    frameCount: 4,
    cellW: 108,
    cellH: 113,
    anchorX: 62,
    anchorY: 106,
    refHeight: REF_HEIGHT,
  },
  {
    key: 'mediumKick',
    url: '/assets/arrogante/sheets/medium_kick.png',
    frameCount: 4,
    cellW: 120,
    cellH: 116,
    anchorX: 61,
    anchorY: 109,
    refHeight: REF_HEIGHT,
  },
  {
    key: 'heavyKick',
    url: '/assets/arrogante/sheets/heavy_kick.png',
    frameCount: 3,
    cellW: 186,
    cellH: 142,
    anchorX: 122,
    anchorY: 135,
    refHeight: REF_HEIGHT,
  },
  {
    key: 'airKick',
    url: '/assets/arrogante/sheets/air_kick.png',
    frameCount: 4,
    cellW: 93,
    cellH: 116,
    anchorX: 59,
    anchorY: 109,
    refHeight: REF_HEIGHT,
  },
  {
    key: 'special1Cast',
    url: '/assets/arrogante/sheets/special1_cast.png',
    frameCount: 3,
    cellW: 123,
    cellH: 103,
    anchorX: 44,
    anchorY: 96,
    refHeight: REF_HEIGHT,
  },
  {
    key: 'blueBall',
    url: '/assets/arrogante/sheets/blue_ball.png',
    frameCount: 1,
    cellW: 279,
    cellH: 129,
    anchorX: 156,
    anchorY: 122,
    refHeight: REF_HEIGHT,
  },
  {
    key: 'special2Cast',
    url: '/assets/arrogante/sheets/special2_cast.png',
    frameCount: 3,
    cellW: 155,
    cellH: 132,
    anchorX: 86,
    anchorY: 125,
    refHeight: REF_HEIGHT,
  },
  {
    key: 'goldBall',
    url: '/assets/arrogante/sheets/gold_ball.png',
    frameCount: 1,
    cellW: 143,
    cellH: 129,
    anchorX: 55,
    anchorY: 122,
    refHeight: REF_HEIGHT,
  },
  {
    key: 'special3Cast',
    url: '/assets/arrogante/sheets/special3_cast.png',
    frameCount: 2,
    cellW: 174,
    cellH: 99,
    anchorX: 98,
    anchorY: 92,
    refHeight: REF_HEIGHT,
  },
  {
    key: 'giantBall',
    url: '/assets/arrogante/sheets/giant_ball.png',
    frameCount: 1,
    cellW: 182,
    cellH: 105,
    anchorX: 109,
    anchorY: 98,
    refHeight: REF_HEIGHT,
  },
  {
    key: 'superMove',
    url: '/assets/arrogante/sheets/super_move.png',
    frameCount: 6,
    cellW: 131,
    cellH: 117,
    anchorX: 63,
    anchorY: 110,
    refHeight: REF_HEIGHT,
  },
  {
    key: 'fatality',
    url: '/assets/arrogante/sheets/fatality.png',
    frameCount: 4,
    cellW: 71,
    cellH: 119,
    anchorX: 34,
    anchorY: 112,
    refHeight: REF_HEIGHT,
  },
  {
    key: 'winPose',
    url: '/assets/arrogante/sheets/win_pose.png',
    frameCount: 4,
    cellW: 83,
    cellH: 137,
    anchorX: 41,
    anchorY: 130,
    refHeight: REF_HEIGHT,
  },
  {
    key: 'intro',
    url: '/assets/arrogante/sheets/intro.png',
    frameCount: 5,
    cellW: 125,
    cellH: 142,
    anchorX: 68,
    anchorY: 135,
    refHeight: REF_HEIGHT,
  },
  {
    key: 'winExtra',
    url: '/assets/arrogante/sheets/win_extra.png',
    frameCount: 4,
    cellW: 177,
    cellH: 145,
    anchorX: 100,
    anchorY: 138,
    refHeight: REF_HEIGHT,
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

function sliceSheet(img: HTMLImageElement, spec: SheetSpec): ArroganteFrame[] {
  const frames: ArroganteFrame[] = [];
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
  frames: ArroganteFrame[],
  progressOrTick: number,
  ticksPerFrame: number,
  pingPong = false
): { frameA: ArroganteFrame | null; frameB: ArroganteFrame | null; blend: number } {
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

function mapProgress(frames: ArroganteFrame[], stateFrame: number, totalFrames: number): ArroganteFrame | null {
  if (!frames.length) return null;
  const t = Math.max(0, Math.min(0.999, stateFrame / Math.max(1, totalFrames)));
  return frames[Math.min(frames.length - 1, Math.floor(t * frames.length))] ?? frames[0];
}

export class ArroganteSpriteBank {
  private banks: Record<string, ArroganteFrame[]> = {};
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

  private getFrames(key: string): ArroganteFrame[] {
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
        const idx = Math.min(intro.length - 1, Math.floor(f / 14));
        return { frameA: intro[idx] ?? intro[0], yOffset: 0, anchorCenterY: false };
      }
      return {
        frameA: intro[4] ?? idle[2] ?? idle[0] ?? null,
        yOffset: 0,
        anchorCenterY: false,
      };
    }

    switch (state) {
      case 'IDLE': {
        if (fighter.landingTimer > 2 && (jump[3] || fall[0])) {
          return { frameA: jump[3] ?? fall[0], yOffset: 0, anchorCenterY: false };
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
          frameA: fall[5] ?? jump[3] ?? fall[4] ?? block[2] ?? idle[0] ?? null,
          yOffset: 0,
          anchorCenterY: false,
        };
      }

      case 'JUMP': {
        let frameA = jump[1];
        if (f < 3) frameA = jump[0];
        else if (fighter.vy < -2.5) frameA = jump[1];
        else if (fighter.vy <= 4.5) frameA = jump[2];
        else frameA = jump[3];
        return { frameA: frameA ?? jump[0] ?? idle[0] ?? null, yOffset: 0, anchorCenterY: false };
      }

      case 'BLOCK_STAND': {
        const idx = f < 4 ? 0 : f < 10 ? 1 : 2;
        return { frameA: block[idx] ?? block[0] ?? idle[0] ?? null, yOffset: 0, anchorCenterY: false };
      }

      case 'BLOCK_CROUCH': {
        return {
          frameA: fall[5] ?? jump[3] ?? block[2] ?? idle[0] ?? null,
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
          (fr): fr is ArroganteFrame => Boolean(fr)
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
          (fr): fr is ArroganteFrame => Boolean(fr)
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

      case 'ARROGANTE_CROWN_DASH': {
        const frameA = mapProgress(special2Cast, f, 25);
        return {
          frameA: frameA ?? special2Cast[0] ?? idle[0] ?? null,
          yOffset: 0,
          anchorCenterY: false,
        };
      }

      case 'ARROGANTE_SLIDE_SHOT': {
        const idx = f < 7 ? 0 : 1;
        return {
          frameA: special3Cast[idx] ?? special3Cast[0] ?? idle[0] ?? null,
          yOffset: 0,
          anchorCenterY: false,
        };
      }

      case 'ARROGANTE_SUPER': {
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
        const idx = f < 7 ? 1 : 2;
        return {
          frameA: fall[idx] ?? fall[0] ?? idle[0] ?? null,
          yOffset: 0,
          anchorCenterY: false,
        };
      }

      case 'FROZEN': {
        return {
          frameA: fall[1] ?? block[0] ?? idle[0] ?? null,
          yOffset: 0,
          anchorCenterY: false,
        };
      }

      case 'LAUNCHED': {
        return {
          frameA: fall[2] ?? fall[1] ?? idle[0] ?? null,
          yOffset: -52,
          anchorCenterY: true,
        };
      }

      case 'KNOCKDOWN': {
        const idx = f < 5 ? 1 : f < 11 ? 3 : 4;
        return {
          frameA: fall[idx] ?? fall[4] ?? idle[0] ?? null,
          yOffset: 0,
          anchorCenterY: false,
        };
      }

      case 'GROUNDED':
      case 'DEFEATED': {
        return {
          frameA: fall[4] ?? fall[5] ?? fall[0] ?? idle[0] ?? null,
          yOffset: 0,
          anchorCenterY: false,
        };
      }

      case 'WAKEUP': {
        const frameA = f < 6 ? fall[4] : f < 11 ? fall[0] : fall[1];
        return {
          frameA: frameA ?? fall[0] ?? idle[0] ?? null,
          yOffset: 0,
          anchorCenterY: false,
        };
      }

      case 'DIZZY': {
        const seq = [fall[1], fall[2], block[0], fall[2]].filter(
          (fr): fr is ArroganteFrame => Boolean(fr)
        );
        const s = sampleSequence(seq, tick, 11, false);
        return { ...s, yOffset: 0, anchorCenterY: false };
      }

      case 'VICTORY': {
        if (f < 52 && winPose.length > 0) {
          const idx = Math.min(winPose.length - 1, Math.floor(f / 13));
          return {
            frameA: winPose[idx] ?? winPose[3] ?? idle[0] ?? null,
            yOffset: 0,
            anchorCenterY: false,
          };
        }
        return {
          frameA: winExtra[0] ?? winExtra[3] ?? winPose[3] ?? idle[0] ?? null,
          yOffset: 0,
          anchorCenterY: false,
        };
      }

      case 'FATALITY_EXEC': {
        const p = fighter.fatalityPhase;
        if (p < 16) {
          return { frameA: fatality[0] ?? idle[0] ?? null, yOffset: 0, anchorCenterY: false };
        }
        if (p < 32) {
          return { frameA: fatality[1] ?? fatality[0] ?? null, yOffset: 0, anchorCenterY: false };
        }
        if (p < 48) {
          return { frameA: fatality[2] ?? special3Cast[1] ?? null, yOffset: 0, anchorCenterY: false };
        }
        if (p < 76) {
          return { frameA: superMove[5] ?? superMove[4] ?? null, yOffset: 0, anchorCenterY: false };
        }
        if (p < 104) {
          return { frameA: fatality[3] ?? winPose[2] ?? null, yOffset: 0, anchorCenterY: false };
        }
        return { frameA: winExtra[0] ?? winExtra[3] ?? winPose[3] ?? idle[0] ?? null, yOffset: 0, anchorCenterY: false };
      }

      case 'FATALITY_VICTIM': {
        return {
          frameA: fall[1] ?? fall[0] ?? idle[0] ?? null,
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
    frame: ArroganteFrame,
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

  public drawArrogante(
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

    // 2. Golden & Sky-Blue Camisa 10 aura during specials, super, heavy finishers, or round intro
    const isAuraState =
      isRoundIntro ||
      fighter.state === 'SPECIAL' ||
      fighter.state === 'ARROGANTE_CROWN_DASH' ||
      fighter.state === 'ARROGANTE_SLIDE_SHOT' ||
      fighter.state === 'ARROGANTE_SUPER' ||
      fighter.state === 'FATALITY_EXEC' ||
      fighter.state === 'UPPERCUT' ||
      fighter.state === 'HEAVY_PUNCH' ||
      fighter.state === 'HEAVY_KICK';

    if (isAuraState) {
      const auraR = fighter.state === 'ARROGANTE_SUPER' ? 122 : 90 + Math.sin(tick * 0.35) * 9;
      const isBlueAura =
        fighter.state === 'SPECIAL' ||
        fighter.state === 'ARROGANTE_SLIDE_SHOT' ||
        (fighter.state === 'ARROGANTE_SUPER' && fighter.stateFrame >= 12);
      const auraGrad = ctx.createRadialGradient(
        fighter.x,
        fighter.y - 96,
        10,
        fighter.x,
        fighter.y - 96,
        auraR
      );
      auraGrad.addColorStop(
        0,
        isBlueAura ? 'rgba(56, 189, 248, 0.36)' : 'rgba(250, 204, 21, 0.36)'
      );
      auraGrad.addColorStop(
        0.55,
        isBlueAura ? 'rgba(37, 99, 235, 0.22)' : 'rgba(234, 179, 8, 0.20)'
      );
      auraGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.save();
      ctx.fillStyle = auraGrad;
      ctx.beginPath();
      ctx.arc(fighter.x, fighter.y - 96, auraR, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 3. Afterimages during Dash / Dodge / Crown Dash / Super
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
        ghost.alpha * 0.48,
        false
      );
    }

    // 4. Main sprite frame
    let spriteAlpha = 1;
    if ((fighter.state === 'DODGE_FWD' || fighter.state === 'DODGE_BACK') && fighter.invulnTimer > 0) {
      spriteAlpha = 0.72;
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

    // 4b. Special ball overlays (Gold Ball on Crown Dash / Super, Giant Flaming Ball on Slide Shot)
    if (fighter.state === 'ARROGANTE_CROWN_DASH' && fighter.stateFrame >= 6 && fighter.stateFrame < 17) {
      const goldBall = this.getFrames('goldBall')[0];
      if (goldBall) {
        const pulse = 0.92 + Math.sin(tick * 0.45) * 0.08;
        this.drawSingleFrame(
          ctx,
          goldBall,
          drawX + fighter.facing * 56,
          drawY - 8,
          fighter.facing,
          false,
          pulse,
          pulse,
          0,
          0.95,
          false
        );
      }
    } else if (fighter.state === 'ARROGANTE_SLIDE_SHOT' && fighter.stateFrame >= 6 && fighter.stateFrame < 18) {
      const giantBall = this.getFrames('giantBall')[0];
      if (giantBall) {
        const pulse = 0.96 + Math.sin(tick * 0.5) * 0.08;
        this.drawSingleFrame(
          ctx,
          giantBall,
          drawX + fighter.facing * 68,
          drawY - 4,
          fighter.facing,
          false,
          pulse,
          pulse,
          0,
          0.98,
          false
        );
      }
    } else if (fighter.state === 'ARROGANTE_SUPER' && fighter.stateFrame >= 10 && fighter.stateFrame < 22) {
      const goldBall = this.getFrames('goldBall')[0];
      if (goldBall) {
        const pulse = 0.95 + Math.sin(tick * 0.5) * 0.1;
        this.drawSingleFrame(
          ctx,
          goldBall,
          drawX + fighter.facing * 62,
          drawY - 14,
          fighter.facing,
          false,
          pulse,
          pulse,
          0,
          0.9,
          false
        );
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
        0.55,
        true
      );
    }

    // 5. Frozen Ice Prism overlay when hit by Sub-Zero Ice Orb
    if (fighter.state === 'FROZEN' || (fighter.state === 'FATALITY_VICTIM' && fighter.frozenTimer > 0)) {
      ctx.save();
      ctx.translate(fighter.x, fighter.y);
      const iceGrad = ctx.createLinearGradient(-34, -176, 34, 0);
      iceGrad.addColorStop(0, 'rgba(186, 230, 253, 0.68)');
      iceGrad.addColorStop(0.5, 'rgba(56, 189, 248, 0.48)');
      iceGrad.addColorStop(1, 'rgba(14, 165, 233, 0.62)');
      ctx.fillStyle = iceGrad;
      ctx.strokeStyle = 'rgba(224, 242, 254, 0.9)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(-36, 2);
      ctx.lineTo(-42, -98);
      ctx.lineTo(-22, -174);
      ctx.lineTo(14, -182);
      ctx.lineTo(40, -110);
      ctx.lineTo(36, 2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    return true;
  }

  public drawArroganteBallProjectile(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    dir: 1 | -1,
    life: number
  ): boolean {
    if (!this.ready) return false;
    const ball = this.getFrames('blueBall')[0];
    if (!ball) return false;
    const scalePulse = 0.68 + Math.sin(life * 0.45) * 0.04;
    const dw = ball.sw * ball.scale * scalePulse;
    const dh = ball.sh * ball.scale * scalePulse;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.translate(x, y);
    ctx.scale(dir, 1);
    ctx.drawImage(ball.canvas, ball.sx, ball.sy, ball.sw, ball.sh, -dw * 0.68, -dh * 0.56, dw, dh);
    ctx.restore();
    return true;
  }

  public getIdlePreviewFrame(): ArroganteFrame | null {
    if (!this.ready) return null;
    const winExtra = this.getFrames('winExtra');
    const winPose = this.getFrames('winPose');
    const intro = this.getFrames('intro');
    const idle = this.getFrames('idle');
    return winExtra[0] ?? winPose[0] ?? intro[0] ?? idle[2] ?? idle[0] ?? null;
  }
}
