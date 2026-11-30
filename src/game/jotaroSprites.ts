import { GROUND_Y } from './arena';
import { computeSpriteMotion } from './spriteMotion';
import { Fighter, FighterState } from './types';

export interface JotaroFrame {
  canvas: HTMLCanvasElement;
  sx: number;
  sy: number;
  sw: number;
  sh: number;
  anchorX: number; // horizontal center of Jotaro's coat/stance relative to sx
  anchorY: number; // boots / baseline relative to sy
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
  frameA: JotaroFrame | null;
  frameB?: JotaroFrame | null;
  blend?: number;
  yOffset: number;
  anchorCenterY: boolean;
}

const TARGET_STANDING_HEIGHT = 200;
const REF_HEIGHT = 158;

const SHEET_SPECS: SheetSpec[] = [
  { key: 'idle', url: '/assets/jotaro/sheets/idle.png', frameCount: 3, cellW: 119, cellH: 168, anchorX: 61, anchorY: 163, refHeight: REF_HEIGHT },
  { key: 'walkFwd', url: '/assets/jotaro/sheets/walk_fwd.png', frameCount: 4, cellW: 124, cellH: 169, anchorX: 61, anchorY: 164, refHeight: REF_HEIGHT },
  { key: 'walkBack', url: '/assets/jotaro/sheets/walk_back.png', frameCount: 3, cellW: 138, cellH: 172, anchorX: 67, anchorY: 167, refHeight: REF_HEIGHT },
  { key: 'block', url: '/assets/jotaro/sheets/block.png', frameCount: 2, cellW: 127, cellH: 176, anchorX: 65, anchorY: 171, refHeight: REF_HEIGHT },
  { key: 'crouch', url: '/assets/jotaro/sheets/crouch.png', frameCount: 3, cellW: 92, cellH: 104, anchorX: 47, anchorY: 99, refHeight: REF_HEIGHT },
  { key: 'jump', url: '/assets/jotaro/sheets/jump.png', frameCount: 3, cellW: 136, cellH: 155, anchorX: 60, anchorY: 150, refHeight: REF_HEIGHT },
  { key: 'run', url: '/assets/jotaro/sheets/run.png', frameCount: 3, cellW: 165, cellH: 149, anchorX: 77, anchorY: 144, refHeight: REF_HEIGHT },
  { key: 'dodge', url: '/assets/jotaro/sheets/dodge.png', frameCount: 2, cellW: 144, cellH: 136, anchorX: 50, anchorY: 131, refHeight: REF_HEIGHT },
  { key: 'lightPunch', url: '/assets/jotaro/sheets/light_punch.png', frameCount: 2, cellW: 167, cellH: 151, anchorX: 86, anchorY: 146, refHeight: REF_HEIGHT },
  { key: 'lightKick', url: '/assets/jotaro/sheets/light_kick.png', frameCount: 3, cellW: 155, cellH: 168, anchorX: 85, anchorY: 161, refHeight: REF_HEIGHT },
  { key: 'heavyKick', url: '/assets/jotaro/sheets/heavy_kick.png', frameCount: 1, cellW: 235, cellH: 162, anchorX: 129, anchorY: 157, refHeight: REF_HEIGHT },
  { key: 'airKick', url: '/assets/jotaro/sheets/air_kick.png', frameCount: 1, cellW: 157, cellH: 157, anchorX: 82, anchorY: 152, refHeight: REF_HEIGHT },
  { key: 'sweep', url: '/assets/jotaro/sheets/sweep.png', frameCount: 2, cellW: 152, cellH: 168, anchorX: 77, anchorY: 163, refHeight: REF_HEIGHT },
  { key: 'standPunch', url: '/assets/jotaro/sheets/stand_punch.png', frameCount: 4, cellW: 162, cellH: 151, anchorX: 86, anchorY: 146, refHeight: REF_HEIGHT },
  { key: 'oraBarrage', url: '/assets/jotaro/sheets/ora_barrage.png', frameCount: 2, cellW: 207, cellH: 181, anchorX: 93, anchorY: 153, refHeight: REF_HEIGHT },
  { key: 'standRush', url: '/assets/jotaro/sheets/stand_rush.png', frameCount: 1, cellW: 204, cellH: 165, anchorX: 137, anchorY: 160, refHeight: REF_HEIGHT },
  { key: 'starFinger', url: '/assets/jotaro/sheets/star_finger.png', frameCount: 1, cellW: 204, cellH: 165, anchorX: 96, anchorY: 160, refHeight: REF_HEIGHT },
  { key: 'oraBeam', url: '/assets/jotaro/sheets/ora_beam.png', frameCount: 1, cellW: 255, cellH: 132, anchorX: 126, anchorY: 66, refHeight: REF_HEIGHT },
  { key: 'heavyPunch', url: '/assets/jotaro/sheets/heavy_punch.png', frameCount: 2, cellW: 181, cellH: 178, anchorX: 77, anchorY: 173, refHeight: REF_HEIGHT },
  { key: 'uppercut', url: '/assets/jotaro/sheets/uppercut.png', frameCount: 2, cellW: 193, cellH: 183, anchorX: 119, anchorY: 178, refHeight: REF_HEIGHT },
  { key: 'standSlam', url: '/assets/jotaro/sheets/stand_slam.png', frameCount: 1, cellW: 125, cellH: 175, anchorX: 66, anchorY: 170, refHeight: REF_HEIGHT },
  { key: 'fatality', url: '/assets/jotaro/sheets/fatality.png', frameCount: 1, cellW: 359, cellH: 170, anchorX: 133, anchorY: 165, refHeight: REF_HEIGHT },
  { key: 'taunt', url: '/assets/jotaro/sheets/taunt.png', frameCount: 1, cellW: 129, cellH: 184, anchorX: 61, anchorY: 179, refHeight: REF_HEIGHT },
  { key: 'timeStop', url: '/assets/jotaro/sheets/time_stop.png', frameCount: 1, cellW: 247, cellH: 188, anchorX: 116, anchorY: 183, refHeight: REF_HEIGHT },
  { key: 'victory', url: '/assets/jotaro/sheets/victory.png', frameCount: 3, cellW: 175, cellH: 184, anchorX: 107, anchorY: 179, refHeight: REF_HEIGHT },
  { key: 'intro', url: '/assets/jotaro/sheets/intro.png', frameCount: 3, cellW: 138, cellH: 184, anchorX: 70, anchorY: 179, refHeight: REF_HEIGHT },
  { key: 'hitstun', url: '/assets/jotaro/sheets/hitstun.png', frameCount: 2, cellW: 132, cellH: 140, anchorX: 67, anchorY: 135, refHeight: REF_HEIGHT },
  { key: 'launched', url: '/assets/jotaro/sheets/launched.png', frameCount: 1, cellW: 148, cellH: 175, anchorX: 79, anchorY: 171, refHeight: REF_HEIGHT },
  { key: 'knockdown', url: '/assets/jotaro/sheets/knockdown.png', frameCount: 1, cellW: 181, cellH: 98, anchorX: 85, anchorY: 93, refHeight: REF_HEIGHT },
  { key: 'wakeup', url: '/assets/jotaro/sheets/wakeup.png', frameCount: 1, cellW: 133, cellH: 138, anchorX: 69, anchorY: 133, refHeight: REF_HEIGHT },
];

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = src;
  });
}

function sliceSheet(img: HTMLImageElement, spec: SheetSpec): JotaroFrame[] {
  const frames: JotaroFrame[] = [];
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
  frames: JotaroFrame[],
  progressOrTick: number,
  ticksPerFrame: number,
  pingPong = false
): { frameA: JotaroFrame | null; frameB: JotaroFrame | null; blend: number } {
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

function mapProgress(frames: JotaroFrame[], stateFrame: number, totalFrames: number): JotaroFrame | null {
  if (!frames.length) return null;
  const t = Math.max(0, Math.min(0.999, stateFrame / Math.max(1, totalFrames)));
  return frames[Math.min(frames.length - 1, Math.floor(t * frames.length))] ?? frames[0];
}

export class JotaroSpriteBank {
  private banks: Record<string, JotaroFrame[]> = {};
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

  private getFrames(key: string): JotaroFrame[] {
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
    const block = this.getFrames('block');
    const crouch = this.getFrames('crouch');
    const jump = this.getFrames('jump');
    const run = this.getFrames('run');
    const dodge = this.getFrames('dodge');
    const lightPunch = this.getFrames('lightPunch');
    const lightKick = this.getFrames('lightKick');
    const heavyKick = this.getFrames('heavyKick');
    const airKick = this.getFrames('airKick');
    const sweep = this.getFrames('sweep');
    const standPunch = this.getFrames('standPunch');
    const oraBarrage = this.getFrames('oraBarrage');
    const starFinger = this.getFrames('starFinger');
    const heavyPunch = this.getFrames('heavyPunch');
    const uppercut = this.getFrames('uppercut');
    const standSlam = this.getFrames('standSlam');
    const fatality = this.getFrames('fatality');
    const taunt = this.getFrames('taunt');
    const timeStop = this.getFrames('timeStop');
    const victory = this.getFrames('victory');
    const intro = this.getFrames('intro');
    const hitstun = this.getFrames('hitstun');
    const launched = this.getFrames('launched');
    const knockdown = this.getFrames('knockdown');
    const wakeup = this.getFrames('wakeup');

    if (isRoundIntro && state === 'IDLE' && intro.length > 0) {
      if (f < 54) {
        const idx = Math.min(intro.length - 1, Math.floor(f / 18));
        return { frameA: intro[idx] ?? intro[0], yOffset: 0, anchorCenterY: false };
      }
      return {
        frameA: taunt[0] ?? idle[0] ?? null,
        yOffset: 0,
        anchorCenterY: false,
      };
    }

    switch (state) {
      case 'IDLE': {
        if (fighter.landingTimer > 2 && crouch[0]) {
          return { frameA: crouch[0], yOffset: 0, anchorCenterY: false };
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
        const idx = state === 'DODGE_BACK' || state === 'DASH_BACK' ? (f < 7 ? 1 : 0) : f < 7 ? 0 : 1;
        return {
          frameA: dodge[idx] ?? dodge[0] ?? idle[0] ?? null,
          yOffset: 0,
          anchorCenterY: false,
        };
      }

      case 'CROUCH': {
        const idx = f < 4 ? 0 : f < 9 ? 1 : 2;
        return {
          frameA: crouch[idx] ?? crouch[2] ?? crouch[0] ?? idle[0] ?? null,
          yOffset: 0,
          anchorCenterY: false,
        };
      }

      case 'JUMP': {
        let frameA = jump[1] ?? jump[0];
        if (fighter.vy < -4.5) frameA = jump[0];
        else if (fighter.vy <= 4.5) frameA = jump[1] ?? jump[0];
        else frameA = jump[2] ?? jump[1] ?? jump[0];
        return { frameA: frameA ?? idle[0] ?? null, yOffset: 0, anchorCenterY: false };
      }

      case 'BLOCK_STAND': {
        const idx = f < 6 ? 0 : 1;
        return {
          frameA: block[idx] ?? block[0] ?? idle[0] ?? null,
          yOffset: 0,
          anchorCenterY: false,
        };
      }

      case 'BLOCK_CROUCH': {
        return {
          frameA: crouch[1] ?? crouch[0] ?? block[0] ?? idle[0] ?? null,
          yOffset: 0,
          anchorCenterY: false,
        };
      }

      // === ATAQUES BÁSICOS ===
      case 'PUNCH': {
        const frameA = mapProgress(lightPunch, f, 17);
        return { frameA: frameA ?? lightPunch[0] ?? idle[0] ?? null, yOffset: 0, anchorCenterY: false };
      }

      case 'LOW_SLASH': {
        const seq = [standPunch[0], standPunch[1], standPunch[2]].filter(
          (fr): fr is JotaroFrame => Boolean(fr)
        );
        const frameA = mapProgress(seq, f, 19);
        return { frameA: frameA ?? standPunch[1] ?? idle[0] ?? null, yOffset: 0, anchorCenterY: false };
      }

      case 'COMBO_STRIKE': {
        const frameA = mapProgress(standPunch, f, 25);
        return { frameA: frameA ?? standPunch[2] ?? idle[0] ?? null, yOffset: 0, anchorCenterY: false };
      }

      case 'HEAVY_PUNCH': {
        const frameA = mapProgress(heavyPunch, f, 24);
        return { frameA: frameA ?? heavyPunch[1] ?? idle[0] ?? null, yOffset: 0, anchorCenterY: false };
      }

      case 'UPPERCUT': {
        const frameA = mapProgress(uppercut, f, 29);
        return { frameA: frameA ?? uppercut[1] ?? idle[0] ?? null, yOffset: 0, anchorCenterY: false };
      }

      case 'KICK': {
        const frameA = mapProgress(lightKick, f, 23);
        return { frameA: frameA ?? lightKick[1] ?? idle[0] ?? null, yOffset: 0, anchorCenterY: false };
      }

      case 'LOW_KICK': {
        return {
          frameA: sweep[0] ?? lightKick[0] ?? idle[0] ?? null,
          yOffset: 0,
          anchorCenterY: false,
        };
      }

      case 'HEAVY_KICK': {
        const frameA = f < 5 ? lightKick[1] : heavyKick[0];
        return {
          frameA: frameA ?? heavyKick[0] ?? idle[0] ?? null,
          yOffset: 0,
          anchorCenterY: false,
        };
      }

      case 'SWEEP': {
        const frameA = mapProgress(sweep, f, 27);
        return { frameA: frameA ?? sweep[1] ?? idle[0] ?? null, yOffset: 0, anchorCenterY: false };
      }

      case 'AIR_PUNCH': {
        const frameA = f < 4 ? lightPunch[0] : standPunch[1] ?? lightPunch[1];
        return { frameA: frameA ?? lightPunch[1] ?? idle[0] ?? null, yOffset: 0, anchorCenterY: false };
      }

      case 'AIR_KICK': {
        return {
          frameA: airKick[0] ?? lightKick[2] ?? idle[0] ?? null,
          yOffset: 0,
          anchorCenterY: false,
        };
      }

      // === PODERES DE STAND (STAR PLATINUM) ===
      case 'SPECIAL': {
        const frameA = f < 5 ? taunt[0] ?? standPunch[0] : f < 8 ? standPunch[1] : starFinger[0];
        return {
          frameA: frameA ?? starFinger[0] ?? idle[0] ?? null,
          yOffset: 0,
          anchorCenterY: false,
        };
      }

      case 'JOTARO_ORA_RUSH': {
        const idx = Math.floor(f / 3) % Math.max(1, oraBarrage.length);
        return {
          frameA: oraBarrage[idx] ?? oraBarrage[0] ?? idle[0] ?? null,
          yOffset: 0,
          anchorCenterY: false,
        };
      }

      case 'JOTARO_STAR_SLAM': {
        const frameA = f < 7 ? standSlam[0] : heavyPunch[1] ?? standSlam[0];
        return {
          frameA: frameA ?? standSlam[0] ?? idle[0] ?? null,
          yOffset: 0,
          anchorCenterY: false,
        };
      }

      case 'JOTARO_TIME_STOP': {
        const frameA = f < 6 ? taunt[0] ?? timeStop[0] : timeStop[0];
        return {
          frameA: frameA ?? timeStop[0] ?? idle[0] ?? null,
          yOffset: 0,
          anchorCenterY: false,
        };
      }

      // === REAÇÕES, QUEDAS & VITÓRIA ===
      case 'HITSTUN':
      case 'STUN_PULLED': {
        const idx = f < 7 ? 0 : 1;
        return {
          frameA: hitstun[idx] ?? hitstun[0] ?? idle[0] ?? null,
          yOffset: 0,
          anchorCenterY: false,
        };
      }

      case 'FROZEN': {
        return {
          frameA: hitstun[0] ?? block[0] ?? idle[0] ?? null,
          yOffset: 0,
          anchorCenterY: false,
        };
      }

      case 'LAUNCHED': {
        return {
          frameA: launched[0] ?? hitstun[1] ?? idle[0] ?? null,
          yOffset: -48,
          anchorCenterY: true,
        };
      }

      case 'KNOCKDOWN': {
        const frameA = f < 6 ? launched[0] : knockdown[0];
        return {
          frameA: frameA ?? knockdown[0] ?? idle[0] ?? null,
          yOffset: 0,
          anchorCenterY: false,
        };
      }

      case 'GROUNDED':
      case 'DEFEATED': {
        return {
          frameA: knockdown[0] ?? hitstun[1] ?? idle[0] ?? null,
          yOffset: 0,
          anchorCenterY: false,
        };
      }

      case 'WAKEUP': {
        return {
          frameA: wakeup[0] ?? crouch[0] ?? idle[0] ?? null,
          yOffset: 0,
          anchorCenterY: false,
        };
      }

      case 'DIZZY': {
        const seq = [hitstun[0], hitstun[1], block[0], hitstun[1]].filter(
          (fr): fr is JotaroFrame => Boolean(fr)
        );
        const s = sampleSequence(seq, tick, 11, false);
        return { ...s, yOffset: 0, anchorCenterY: false };
      }

      case 'VICTORY': {
        const poseIdx = f < 22 ? 0 : f < 46 ? 1 : 2;
        return {
          frameA: victory[poseIdx] ?? victory[2] ?? taunt[0] ?? idle[0] ?? null,
          yOffset: 0,
          anchorCenterY: false,
        };
      }

      case 'FATALITY_EXEC': {
        const p = fighter.fatalityPhase;
        if (p < 20) {
          return { frameA: timeStop[0] ?? taunt[0] ?? idle[0] ?? null, yOffset: 0, anchorCenterY: false };
        }
        if (p < 58) {
          const idx = Math.floor(p / 3) % Math.max(1, oraBarrage.length);
          return { frameA: oraBarrage[idx] ?? oraBarrage[0] ?? null, yOffset: 0, anchorCenterY: false };
        }
        if (p < 96) {
          return { frameA: fatality[0] ?? oraBarrage[0] ?? null, yOffset: 0, anchorCenterY: false };
        }
        return { frameA: victory[2] ?? taunt[0] ?? idle[0] ?? null, yOffset: 0, anchorCenterY: false };
      }

      case 'FATALITY_VICTIM': {
        return {
          frameA: hitstun[0] ?? idle[0] ?? null,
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
    frame: JotaroFrame,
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

  public drawJotaro(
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
    ctx.fillStyle = 'rgba(0, 0, 0, 0.58)';
    ctx.beginPath();
    ctx.ellipse(fighter.x, GROUND_Y + 6, 46 * shadowScale, 10 * shadowScale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 2. Star Platinum Purple / Za Warudo Gold Aura during Stand attacks & specials
    const isTimeStop = fighter.state === 'JOTARO_TIME_STOP';
    const isStandState =
      isRoundIntro ||
      isTimeStop ||
      fighter.state === 'SPECIAL' ||
      fighter.state === 'JOTARO_ORA_RUSH' ||
      fighter.state === 'JOTARO_STAR_SLAM' ||
      fighter.state === 'UPPERCUT' ||
      fighter.state === 'HEAVY_KICK' ||
      fighter.state === 'COMBO_STRIKE';

    if (isStandState) {
      const auraR = isTimeStop ? 132 + Math.sin(tick * 0.45) * 10 : 94 + Math.sin(tick * 0.35) * 9;
      const auraGrad = ctx.createRadialGradient(
        fighter.x,
        fighter.y - 98,
        12,
        fighter.x,
        fighter.y - 98,
        auraR
      );
      if (isTimeStop) {
        auraGrad.addColorStop(0, 'rgba(250, 204, 21, 0.42)');
        auraGrad.addColorStop(0.5, 'rgba(168, 85, 247, 0.28)');
        auraGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      } else {
        auraGrad.addColorStop(0, 'rgba(168, 85, 247, 0.36)');
        auraGrad.addColorStop(0.55, 'rgba(109, 40, 217, 0.18)');
        auraGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      }
      ctx.save();
      ctx.fillStyle = auraGrad;
      ctx.beginPath();
      ctx.arc(fighter.x, fighter.y - 98, auraR, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 3. Afterimages during Dash / Dodge / Ora Rush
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
        ghost.alpha * 0.5,
        true
      );
    }

    // Star Platinum spectral Stand Rush overlay on Ora Rush
    if (fighter.state === 'JOTARO_ORA_RUSH') {
      const standRush = this.getFrames('standRush')[0];
      if (standRush) {
        const pulseX = Math.sin(fighter.stateFrame * 0.9) * 8;
        this.drawSingleFrame(
          ctx,
          standRush,
          drawX + fighter.facing * (34 + pulseX),
          drawY - 6,
          fighter.facing,
          false,
          1.05,
          1.05,
          0.05,
          0.42,
          true
        );
      }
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

    // Muzzle flash right when firing Ora Blast
    if (fighter.state === 'SPECIAL' && fighter.stateFrame >= 8 && fighter.stateFrame <= 15) {
      const beam = this.getFrames('oraBeam')[0];
      if (beam) {
        const fade = Math.max(0, 1 - (fighter.stateFrame - 8) / 8);
        const dw = beam.sw * beam.scale * 0.58;
        const dh = beam.sh * beam.scale * 0.58;
        ctx.save();
        ctx.imageSmoothingEnabled = false;
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = 0.85 * fade;
        ctx.translate(drawX + fighter.facing * 64, drawY - 110);
        ctx.scale(fighter.facing, 1);
        ctx.drawImage(beam.canvas, beam.sx, beam.sy, beam.sw, beam.sh, -dw * 0.25, -dh / 2, dw, dh);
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

    // 5. Frozen Ice Prism / Time-Stop Stasis overlay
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

  public drawOraBlastProjectile(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    dir: 1 | -1,
    life: number
  ): boolean {
    if (!this.ready) return false;
    const beam = this.getFrames('oraBeam')[0];
    if (!beam) return false;
    const pulse = 1 + Math.sin(life * 0.45) * 0.08;
    const dw = beam.sw * beam.scale * 0.66 * pulse;
    const dh = beam.sh * beam.scale * 0.66 * pulse;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.translate(x, y);
    ctx.scale(dir, 1);
    ctx.drawImage(beam.canvas, beam.sx, beam.sy, beam.sw, beam.sh, -dw * 0.72, -dh / 2, dw, dh);
    ctx.restore();
    return true;
  }

  public getIdlePreviewFrame(): JotaroFrame | null {
    if (!this.ready) return null;
    const taunt = this.getFrames('taunt');
    const victory = this.getFrames('victory');
    const idle = this.getFrames('idle');
    return taunt[0] ?? victory[2] ?? idle[0] ?? null;
  }
}
