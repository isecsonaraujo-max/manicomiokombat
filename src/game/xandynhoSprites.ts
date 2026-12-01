import { GROUND_Y } from './arena';
import { computeSpriteMotion } from './spriteMotion';
import { Fighter, FighterState } from './types';

export interface XandynhoFrame {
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
  frameA: XandynhoFrame | null;
  frameB?: XandynhoFrame | null;
  blend?: number;
  yOffset: number;
  anchorCenterY: boolean;
}

const TARGET_STANDING_HEIGHT = 196;
const REF_HEIGHT = 260;

const SHEET_SPECS: SheetSpec[] = [
  {
    key: 'portrait',
    url: '/assets/xandynho/sheets/portrait.png',
    frameCount: 1,
    cellW: 119,
    cellH: 268,
    anchorX: 59,
    anchorY: 264,
    refHeight: REF_HEIGHT,
  },
  {
    key: 'idle',
    url: '/assets/xandynho/sheets/idle.png',
    frameCount: 1,
    cellW: 98,
    cellH: 268,
    anchorX: 47,
    anchorY: 263,
    refHeight: REF_HEIGHT,
  },
  {
    key: 'showcaseIdle',
    url: '/assets/xandynho/sheets/showcase_idle.png',
    frameCount: 4,
    cellW: 338,
    cellH: 297,
    anchorX: 151,
    anchorY: 276,
    refHeight: REF_HEIGHT,
  },
  {
    key: 'walkFwd',
    url: '/assets/xandynho/sheets/walk_fwd.png',
    frameCount: 4,
    cellW: 148,
    cellH: 268,
    anchorX: 70,
    anchorY: 263,
    refHeight: REF_HEIGHT,
  },
  {
    key: 'walkBack',
    url: '/assets/xandynho/sheets/walk_back.png',
    frameCount: 4,
    cellW: 148,
    cellH: 268,
    anchorX: 70,
    anchorY: 263,
    refHeight: REF_HEIGHT,
  },
  {
    key: 'run',
    url: '/assets/xandynho/sheets/run.png',
    frameCount: 1,
    cellW: 219,
    cellH: 268,
    anchorX: 122,
    anchorY: 263,
    refHeight: REF_HEIGHT,
  },
  {
    key: 'jump',
    url: '/assets/xandynho/sheets/jump.png',
    frameCount: 2,
    cellW: 228,
    cellH: 268,
    anchorX: 122,
    anchorY: 263,
    refHeight: REF_HEIGHT,
  },
  {
    key: 'fall',
    url: '/assets/xandynho/sheets/fall.png',
    frameCount: 3,
    cellW: 368,
    cellH: 268,
    anchorX: 156,
    anchorY: 263,
    refHeight: REF_HEIGHT,
  },
  {
    key: 'crouch',
    url: '/assets/xandynho/sheets/crouch.png',
    frameCount: 1,
    cellW: 150,
    cellH: 231,
    anchorX: 72,
    anchorY: 226,
    refHeight: REF_HEIGHT,
  },
  {
    key: 'block',
    url: '/assets/xandynho/sheets/block.png',
    frameCount: 2,
    cellW: 224,
    cellH: 273,
    anchorX: 114,
    anchorY: 263,
    refHeight: REF_HEIGHT,
  },
  {
    key: 'dodge',
    url: '/assets/xandynho/sheets/dodge.png',
    frameCount: 3,
    cellW: 228,
    cellH: 268,
    anchorX: 122,
    anchorY: 263,
    refHeight: REF_HEIGHT,
  },
  {
    key: 'intro',
    url: '/assets/xandynho/sheets/intro.png',
    frameCount: 3,
    cellW: 197,
    cellH: 269,
    anchorX: 101,
    anchorY: 263,
    refHeight: REF_HEIGHT,
  },
  {
    key: 'winPose',
    url: '/assets/xandynho/sheets/win_pose.png',
    frameCount: 3,
    cellW: 307,
    cellH: 297,
    anchorX: 151,
    anchorY: 276,
    refHeight: REF_HEIGHT,
  },
  {
    key: 'winExtra',
    url: '/assets/xandynho/sheets/win_extra.png',
    frameCount: 1,
    cellW: 150,
    cellH: 231,
    anchorX: 72,
    anchorY: 226,
    refHeight: REF_HEIGHT,
  },
  {
    key: 'lightNote',
    url: '/assets/xandynho/sheets/light_note.png',
    frameCount: 2,
    cellW: 302,
    cellH: 269,
    anchorX: 115,
    anchorY: 263,
    refHeight: REF_HEIGHT,
  },
  {
    key: 'mediumChord',
    url: '/assets/xandynho/sheets/medium_chord.png',
    frameCount: 2,
    cellW: 338,
    cellH: 297,
    anchorX: 151,
    anchorY: 276,
    refHeight: REF_HEIGHT,
  },
  {
    key: 'heavyWave',
    url: '/assets/xandynho/sheets/heavy_wave.png',
    frameCount: 2,
    cellW: 480,
    cellH: 305,
    anchorX: 131,
    anchorY: 295,
    refHeight: REF_HEIGHT,
  },
  {
    key: 'pillarUp',
    url: '/assets/xandynho/sheets/pillar_up.png',
    frameCount: 3,
    cellW: 360,
    cellH: 323,
    anchorX: 171,
    anchorY: 300,
    refHeight: REF_HEIGHT,
  },
  {
    key: 'sonicSpikes',
    url: '/assets/xandynho/sheets/sonic_spikes.png',
    frameCount: 2,
    cellW: 411,
    cellH: 283,
    anchorX: 200,
    anchorY: 261,
    refHeight: REF_HEIGHT,
  },
  {
    key: 'bassDrop',
    url: '/assets/xandynho/sheets/bass_drop.png',
    frameCount: 2,
    cellW: 411,
    cellH: 298,
    anchorX: 189,
    anchorY: 284,
    refHeight: REF_HEIGHT,
  },
  {
    key: 'airDash',
    url: '/assets/xandynho/sheets/air_dash.png',
    frameCount: 2,
    cellW: 385,
    cellH: 325,
    anchorX: 211,
    anchorY: 300,
    refHeight: REF_HEIGHT,
  },
  {
    key: 'specialCast',
    url: '/assets/xandynho/sheets/special_cast.png',
    frameCount: 2,
    cellW: 480,
    cellH: 305,
    anchorX: 131,
    anchorY: 295,
    refHeight: REF_HEIGHT,
  },
  {
    key: 'superMove',
    url: '/assets/xandynho/sheets/super_move.png',
    frameCount: 5,
    cellW: 411,
    cellH: 323,
    anchorX: 200,
    anchorY: 300,
    refHeight: REF_HEIGHT,
  },
  {
    key: 'fatality',
    url: '/assets/xandynho/sheets/fatality.png',
    frameCount: 4,
    cellW: 411,
    cellH: 323,
    anchorX: 189,
    anchorY: 300,
    refHeight: REF_HEIGHT,
  },
  {
    key: 'noteProjectile',
    url: '/assets/xandynho/sheets/note_projectile.png',
    frameCount: 1,
    cellW: 238,
    cellH: 301,
    anchorX: 154,
    anchorY: 165,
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

function sliceSheet(img: HTMLImageElement, spec: SheetSpec): XandynhoFrame[] {
  const frames: XandynhoFrame[] = [];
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
  frames: XandynhoFrame[],
  progressOrTick: number,
  ticksPerFrame: number,
  pingPong = false
): { frameA: XandynhoFrame | null; frameB: XandynhoFrame | null; blend: number } {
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

function mapProgress(frames: XandynhoFrame[], stateFrame: number, totalFrames: number): XandynhoFrame | null {
  if (!frames.length) return null;
  const t = Math.max(0, Math.min(0.999, stateFrame / Math.max(1, totalFrames)));
  return frames[Math.min(frames.length - 1, Math.floor(t * frames.length))] ?? frames[0];
}

export class XandynhoSpriteBank {
  private banks: Record<string, XandynhoFrame[]> = {};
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

  private getFrames(key: string): XandynhoFrame[] {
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
    const crouch = this.getFrames('crouch');
    const block = this.getFrames('block');
    const dodge = this.getFrames('dodge');
    const intro = this.getFrames('intro');
    const winPose = this.getFrames('winPose');
    const winExtra = this.getFrames('winExtra');

    // Keyboard-only musical attacks (NO physical punches or kicks!)
    const lightNote = this.getFrames('lightNote');
    const mediumChord = this.getFrames('mediumChord');
    const heavyWave = this.getFrames('heavyWave');
    const pillarUp = this.getFrames('pillarUp');
    const sonicSpikes = this.getFrames('sonicSpikes');
    const bassDrop = this.getFrames('bassDrop');
    const airDash = this.getFrames('airDash');
    const specialCast = this.getFrames('specialCast');
    const superMove = this.getFrames('superMove');
    const fatality = this.getFrames('fatality');

    if (isRoundIntro && state === 'IDLE' && intro.length > 0) {
      if (f < 72) {
        const idx = Math.min(intro.length - 1, Math.floor(f / 24));
        return { frameA: intro[idx] ?? intro[0], yOffset: 0, anchorCenterY: false };
      }
      return {
        frameA: intro[2] ?? idle[0] ?? null,
        yOffset: 0,
        anchorCenterY: false,
      };
    }

    switch (state) {
      case 'IDLE': {
        if (fighter.landingTimer > 2 && (jump[0] || idle[0])) {
          return { frameA: jump[0] ?? idle[0], yOffset: 0, anchorCenterY: false };
        }
        return { frameA: idle[0] ?? null, yOffset: 0, anchorCenterY: false };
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
        return { frameA: run[0] ?? idle[0] ?? null, yOffset: 0, anchorCenterY: false };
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
          frameA: crouch[0] ?? fall[0] ?? idle[0] ?? null,
          yOffset: 0,
          anchorCenterY: false,
        };
      }

      case 'JUMP': {
        const frameA = fighter.vy <= 2.5 ? jump[0] : (jump[1] ?? jump[0]);
        return { frameA: frameA ?? idle[0] ?? null, yOffset: 0, anchorCenterY: false };
      }

      case 'BLOCK_STAND': {
        const frameA = f < 5 ? block[0] : (block[1] ?? block[0]);
        return { frameA: frameA ?? idle[0] ?? null, yOffset: 0, anchorCenterY: false };
      }

      case 'BLOCK_CROUCH': {
        return {
          frameA: block[1] ?? crouch[0] ?? block[0] ?? idle[0] ?? null,
          yOffset: 0,
          anchorCenterY: false,
        };
      }

      // === ATAQUES EXCLUSIVAMENTE COM MÚSICA DO TECLADO ===
      case 'PUNCH': {
        const frameA = mapProgress(lightNote, f, 16);
        return { frameA: frameA ?? lightNote[0] ?? idle[0] ?? null, yOffset: 0, anchorCenterY: false };
      }

      case 'LOW_SLASH': {
        const frameA = mapProgress(mediumChord, f, 18);
        return { frameA: frameA ?? mediumChord[0] ?? idle[0] ?? null, yOffset: 0, anchorCenterY: false };
      }

      case 'COMBO_STRIKE':
      case 'HEAVY_PUNCH': {
        const frameA = mapProgress(heavyWave, f, state === 'COMBO_STRIKE' ? 25 : 23);
        return { frameA: frameA ?? heavyWave[1] ?? idle[0] ?? null, yOffset: 0, anchorCenterY: false };
      }

      case 'UPPERCUT': {
        const frameA = mapProgress(pillarUp, f, 28);
        return { frameA: frameA ?? pillarUp[1] ?? idle[0] ?? null, yOffset: 0, anchorCenterY: false };
      }

      case 'KICK': {
        const seq = [pillarUp[1], pillarUp[2]].filter((fr): fr is XandynhoFrame => Boolean(fr));
        const frameA = mapProgress(seq, f, 22);
        return { frameA: frameA ?? mediumChord[1] ?? idle[0] ?? null, yOffset: 0, anchorCenterY: false };
      }

      case 'LOW_KICK': {
        const frameA = mapProgress(sonicSpikes, f, 18);
        return { frameA: frameA ?? sonicSpikes[1] ?? idle[0] ?? null, yOffset: 0, anchorCenterY: false };
      }

      case 'HEAVY_KICK': {
        const frameA = mapProgress(sonicSpikes, f, 25);
        return { frameA: frameA ?? sonicSpikes[1] ?? idle[0] ?? null, yOffset: 0, anchorCenterY: false };
      }

      case 'SWEEP': {
        const frameA = mapProgress(bassDrop, f, 26);
        return { frameA: frameA ?? bassDrop[1] ?? idle[0] ?? null, yOffset: 0, anchorCenterY: false };
      }

      case 'AIR_PUNCH': {
        const frameA = mapProgress(airDash, f, 17);
        return { frameA: frameA ?? airDash[0] ?? idle[0] ?? null, yOffset: 0, anchorCenterY: false };
      }

      case 'AIR_KICK': {
        const frameA = mapProgress(pillarUp, f, 19);
        return { frameA: frameA ?? pillarUp[1] ?? idle[0] ?? null, yOffset: 0, anchorCenterY: false };
      }

      // === PODERES MUSICAIS ESPECIAIS ===
      case 'SPECIAL': {
        const idx = f < 8 ? 0 : 1;
        return {
          frameA: specialCast[idx] ?? specialCast[1] ?? idle[0] ?? null,
          yOffset: 0,
          anchorCenterY: false,
        };
      }

      case 'XANDYNHO_KEYTAR_RUSH': {
        const frameA = mapProgress(airDash, f, 24);
        return {
          frameA: frameA ?? airDash[0] ?? idle[0] ?? null,
          yOffset: 0,
          anchorCenterY: false,
        };
      }

      case 'XANDYNHO_BASS_DROP': {
        const frameA = mapProgress(bassDrop, f, 26);
        return {
          frameA: frameA ?? bassDrop[1] ?? idle[0] ?? null,
          yOffset: 0,
          anchorCenterY: false,
        };
      }

      case 'XANDYNHO_SUPER': {
        const frameA = mapProgress(superMove, f, 34);
        return {
          frameA: frameA ?? superMove[2] ?? idle[0] ?? null,
          yOffset: 0,
          anchorCenterY: false,
        };
      }

      // === REAÇÕES, QUEDAS & VITÓRIA ===
      case 'HITSTUN':
      case 'STUN_PULLED': {
        return {
          frameA: fall[0] ?? idle[0] ?? null,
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
          frameA: fall[0] ?? idle[0] ?? null,
          yOffset: -52,
          anchorCenterY: true,
        };
      }

      case 'KNOCKDOWN': {
        const idx = f < 7 ? 0 : 2;
        return {
          frameA: fall[idx] ?? fall[2] ?? idle[0] ?? null,
          yOffset: 0,
          anchorCenterY: false,
        };
      }

      case 'GROUNDED':
      case 'DEFEATED': {
        return {
          frameA: fall[2] ?? fall[0] ?? idle[0] ?? null,
          yOffset: 0,
          anchorCenterY: false,
        };
      }

      case 'WAKEUP': {
        const idx = f < 6 ? 2 : 0;
        return {
          frameA: fall[idx] ?? fall[0] ?? idle[0] ?? null,
          yOffset: 0,
          anchorCenterY: false,
        };
      }

      case 'DIZZY': {
        const seq = [fall[0], fall[1]].filter((fr): fr is XandynhoFrame => Boolean(fr));
        const s = sampleSequence(seq, tick, 12, false);
        return { ...s, yOffset: 0, anchorCenterY: false };
      }

      case 'VICTORY': {
        if (f < 52 && winPose.length > 0) {
          const idx = Math.min(winPose.length - 1, Math.floor(f / 17));
          return {
            frameA: winPose[idx] ?? winPose[2] ?? idle[0] ?? null,
            yOffset: 0,
            anchorCenterY: false,
          };
        }
        return {
          frameA: winPose[2] ?? winExtra[0] ?? idle[0] ?? null,
          yOffset: 0,
          anchorCenterY: false,
        };
      }

      case 'FATALITY_EXEC': {
        const p = fighter.fatalityPhase;
        if (p < 18) {
          return { frameA: fatality[0] ?? idle[0] ?? null, yOffset: 0, anchorCenterY: false };
        }
        if (p < 42) {
          return { frameA: fatality[1] ?? fatality[0] ?? null, yOffset: 0, anchorCenterY: false };
        }
        if (p < 72) {
          return { frameA: fatality[2] ?? superMove[2] ?? null, yOffset: 0, anchorCenterY: false };
        }
        if (p < 104) {
          return { frameA: fatality[3] ?? bassDrop[1] ?? null, yOffset: 0, anchorCenterY: false };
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
        return { frameA: idle[0] ?? null, yOffset: 0, anchorCenterY: false };
      }
    }
  }

  private drawSingleFrame(
    ctx: CanvasRenderingContext2D,
    frame: XandynhoFrame,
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

  public drawXandynho(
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

    // 2. Electric cyan / synth violet aura during musical specials, super, or round intro
    const isAuraState =
      isRoundIntro ||
      fighter.state === 'SPECIAL' ||
      fighter.state === 'XANDYNHO_KEYTAR_RUSH' ||
      fighter.state === 'XANDYNHO_BASS_DROP' ||
      fighter.state === 'XANDYNHO_SUPER' ||
      fighter.state === 'FATALITY_EXEC' ||
      fighter.state === 'HEAVY_PUNCH' ||
      fighter.state === 'UPPERCUT' ||
      fighter.state === 'SWEEP';

    if (isAuraState) {
      const auraR = fighter.state === 'XANDYNHO_SUPER' ? 128 : 94 + Math.sin(tick * 0.35) * 8;
      const isPurple =
        fighter.state === 'XANDYNHO_BASS_DROP' ||
        fighter.state === 'SWEEP' ||
        (fighter.state === 'XANDYNHO_SUPER' && fighter.stateFrame >= 16);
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
        isPurple ? 'rgba(192, 132, 252, 0.36)' : 'rgba(56, 189, 248, 0.36)'
      );
      auraGrad.addColorStop(
        0.55,
        isPurple ? 'rgba(124, 58, 237, 0.22)' : 'rgba(37, 99, 235, 0.22)'
      );
      auraGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.save();
      ctx.fillStyle = auraGrad;
      ctx.beginPath();
      ctx.arc(fighter.x, fighter.y - 96, auraR, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 3. Afterimages during Dash / Dodge / Keytar Rush / Super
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

  public drawNoteWaveProjectile(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    dir: 1 | -1,
    life: number
  ): boolean {
    if (!this.ready) return false;
    const wave = this.getFrames('noteProjectile')[0];
    if (!wave) return false;
    const scalePulse = 0.72 + Math.sin(life * 0.42) * 0.05;
    const dw = wave.sw * wave.scale * scalePulse;
    const dh = wave.sh * wave.scale * scalePulse;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.translate(x, y);
    ctx.scale(dir, 1);
    ctx.drawImage(wave.canvas, wave.sx, wave.sy, wave.sw, wave.sh, -dw * 0.65, -dh * 0.52, dw, dh);
    ctx.restore();
    return true;
  }

  public getIdlePreviewFrame(animTick = 0): XandynhoFrame | null {
    if (!this.ready) return null;
    if (animTick <= 0) {
      return this.getFrames('portrait')[0] ?? this.getFrames('showcaseIdle')[0] ?? this.getFrames('idle')[0] ?? null;
    }
    const showcase = this.getFrames('showcaseIdle');
    if (showcase.length > 0) {
      return showcase[Math.floor(animTick / 16) % showcase.length] ?? showcase[0];
    }
    return this.getFrames('portrait')[0] ?? this.getFrames('idle')[0] ?? null;
  }
}
