import { GROUND_Y } from './arena';
import { computeSpriteMotion } from './spriteMotion';
import { Fighter, FighterState } from './types';

export interface SpriteFrame {
  canvas: HTMLCanvasElement;
  sx: number;
  sy: number;
  sw: number;
  sh: number;
  anchorX: number; // relative to sx (horizontal center of fighter's body)
  anchorY: number; // relative to sy (feet / baseline)
  scale: number;   // calibrated per-sheet display scale
}

interface RawBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface BandSpec {
  yStartRatio: number; // normalized against 768px height
  yEndRatio: number;
  expectedCount: number;
  bodyAnchored: boolean;
}

const SHEET_URLS = {
  reactions: '/assets/aistudio/Gemini_Generated_Image_z94pg5z94pg5z94p_012be643.jpeg',
  attacks: '/assets/aistudio/Gemini_Generated_Image_z94pg5z94pg5z94p_1__3e0b851d.jpeg',
  movement: '/assets/aistudio/Gemini_Generated_Image_z94pg5z94pg5z94p_2__1a01e5bd.jpeg',
  specials: '/assets/aistudio/Gemini_Generated_Image_z94pg5z94pg5z94p_4__bac09d94.jpeg',
} as const;

const TARGET_STANDING_HEIGHT = 196;

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = src;
  });
}

function isBackgroundCandidate(r: number, g: number, b: number): boolean {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const sat = max - min;
  return (min > 200 && sat < 45) || (r + g + b > 650 && sat < 65);
}

function stripWhiteBackground(img: HTMLImageElement): HTMLCanvasElement {
  const w = img.naturalWidth;
  const h = img.naturalHeight;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.drawImage(img, 0, 0);

  const imgData = ctx.getImageData(0, 0, w, h);
  const d = imgData.data;
  const total = w * h;
  const visited = new Uint8Array(total);
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;

  const tryEnqueue = (idx: number) => {
    if (visited[idx]) return;
    const p = idx * 4;
    if (isBackgroundCandidate(d[p], d[p + 1], d[p + 2])) {
      visited[idx] = 1;
      queue[tail++] = idx;
    }
  };

  for (let x = 0; x < w; x++) {
    tryEnqueue(x);
    tryEnqueue((h - 1) * w + x);
  }
  for (let y = 0; y < h; y++) {
    tryEnqueue(y * w);
    tryEnqueue(y * w + (w - 1));
  }

  while (head < tail) {
    const idx = queue[head++];
    d[idx * 4 + 3] = 0;

    const x = idx % w;
    const y = (idx - x) / w;
    if (x > 0) tryEnqueue(idx - 1);
    if (x < w - 1) tryEnqueue(idx + 1);
    if (y > 0) tryEnqueue(idx - w);
    if (y < h - 1) tryEnqueue(idx + w);
  }

  // Clear enclosed neutral near-white pockets (e.g. between bent limbs/torso)
  for (let i = 0; i < total; i++) {
    if (visited[i]) continue;
    const p = i * 4;
    const r = d[p];
    const g = d[p + 1];
    const b = d[p + 2];
    const min = Math.min(r, g, b);
    const max = Math.max(r, g, b);
    if (min > 224 && max - min < 22 && b - r < 18) {
      d[p + 3] = 0;
      visited[i] = 1;
    }
  }

  // 2-pass border trim + color decontamination against white (#FFFFFF)
  // Removes bright anti-aliased edge bleed & un-premultiplies gray outline fringes
  const decontaminated = new Uint8Array(total);
  for (let pass = 0; pass < 2; pass++) {
    const border: number[] = [];
    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        const idx = y * w + x;
        if (d[idx * 4 + 3] === 0 || decontaminated[idx]) continue;
        if (
          d[(idx - 1) * 4 + 3] === 0 ||
          d[(idx + 1) * 4 + 3] === 0 ||
          d[(idx - w) * 4 + 3] === 0 ||
          d[(idx + w) * 4 + 3] === 0
        ) {
          border.push(idx);
        }
      }
    }

    for (const idx of border) {
      const p = idx * 4;
      const r = d[p];
      const g = d[p + 1];
      const b = d[p + 2];
      const min = Math.min(r, g, b);
      const max = Math.max(r, g, b);
      const sat = max - min;
      const luma = (r + g + b) / 3;

      if (luma > 182 && b - r < 24) {
        d[p + 3] = 0;
      } else if (b - r >= 24 && r > 170) {
        // Decontaminate bright cyan ice edge by subtracting white component (r)
        const a = Math.max(0.12, 1 - r / 255);
        d[p] = 0;
        d[p + 1] = Math.min(255, Math.max(0, Math.round((g - r) / Math.max(0.4, a))));
        d[p + 2] = Math.min(255, Math.max(0, Math.round((b - r) / Math.max(0.4, a))));
        d[p + 3] = Math.round(d[p + 3] * a);
        decontaminated[idx] = 1;
      } else if (min > 82 && sat < 58) {
        // Un-premultiply dark/blue outline blended with white
        const a = Math.max(0.15, Math.min(1, (235 - min) / 195));
        d[p] = Math.max(0, Math.min(255, Math.round((r - (1 - a) * 255) / a)));
        d[p + 1] = Math.max(0, Math.min(255, Math.round((g - (1 - a) * 255) / a)));
        d[p + 2] = Math.max(0, Math.min(255, Math.round((b - (1 - a) * 255) / a)));
        d[p + 3] = Math.round(d[p + 3] * a);
        decontaminated[idx] = 1;
      }
    }
  }

  ctx.putImageData(imgData, 0, 0);
  return canvas;
}

function mergeRanges(ranges: Array<[number, number]>, maxGap: number): Array<[number, number]> {
  if (ranges.length === 0) return [];
  const merged: Array<[number, number]> = [[ranges[0][0], ranges[0][1]]];
  for (let i = 1; i < ranges.length; i++) {
    const prev = merged[merged.length - 1];
    const curr = ranges[i];
    if (curr[0] - prev[1] <= maxGap) {
      prev[1] = curr[1];
    } else {
      merged.push([curr[0], curr[1]]);
    }
  }
  return merged;
}

function sliceSheetWithBands(
  canvas: HTMLCanvasElement,
  bands: BandSpec[]
): SpriteFrame[][] {
  const w = canvas.width;
  const h = canvas.height;
  const ctx = canvas.getContext('2d')!;
  const d = ctx.getImageData(0, 0, w, h).data;

  const result: SpriteFrame[][] = [];

  for (const band of bands) {
    const rTop = Math.max(0, Math.floor(band.yStartRatio * h));
    const rBot = Math.min(h - 1, Math.floor(band.yEndRatio * h));

    const rawColRanges: Array<[number, number]> = [];
    let inCol = false;
    let colStart = 0;

    for (let x = 0; x < w; x++) {
      let count = 0;
      for (let y = rTop; y <= rBot; y++) {
        if (d[(y * w + x) * 4 + 3] > 28) count++;
      }
      if (count >= 2) {
        if (!inCol) {
          inCol = true;
          colStart = x;
        }
      } else if (inCol) {
        inCol = false;
        rawColRanges.push([colStart, x - 1]);
      }
    }
    if (inCol) rawColRanges.push([colStart, w - 1]);

    const colRanges = mergeRanges(rawColRanges, 24).filter(([a, b]) => b - a > 12);
    while (colRanges.length > band.expectedCount) {
      let bestIdx = 0;
      let bestGap = Infinity;
      for (let i = 0; i < colRanges.length - 1; i++) {
        const gap = colRanges[i + 1][0] - colRanges[i][1];
        if (gap < bestGap) {
          bestGap = gap;
          bestIdx = i;
        }
      }
      colRanges.splice(bestIdx, 2, [colRanges[bestIdx][0], colRanges[bestIdx + 1][1]]);
    }

    const rowFrames: SpriteFrame[] = [];
    for (const [cLeft, cRight] of colRanges) {
      let minY = rBot;
      let maxY = rTop;
      let bodySumX = 0;
      let bodyCount = 0;
      let allSumX = 0;
      let allCount = 0;

      for (let y = rTop; y <= rBot; y++) {
        for (let x = cLeft; x <= cRight; x++) {
          const p = (y * w + x) * 4;
          if (d[p + 3] <= 28) continue;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;

          allSumX += x;
          allCount++;

          const r = d[p];
          const g = d[p + 1];
          const b = d[p + 2];
          const isIceGlow = b > 175 && g > 145 && b - r > 22;
          const isDust = r > 155 && g > 145 && b > 120 && Math.abs(r - b) < 35;
          if (!isIceGlow && !isDust) {
            bodySumX += x;
            bodyCount++;
          }
        }
      }

      const box: RawBox = {
        x: cLeft,
        y: minY,
        w: Math.max(1, cRight - cLeft + 1),
        h: Math.max(1, maxY - minY + 1),
      };

      const centerX =
        band.bodyAnchored && bodyCount > 30
          ? bodySumX / bodyCount
          : allCount > 0
            ? allSumX / allCount
            : box.x + box.w / 2;

      rowFrames.push({
        canvas,
        sx: box.x,
        sy: box.y,
        sw: box.w,
        sh: box.h,
        anchorX: centerX - box.x,
        anchorY: box.h,
        scale: 1,
      });
    }
    result.push(rowFrames);
  }

  return result;
}

function applyScale(rows: SpriteFrame[][], scale: number): void {
  for (const row of rows) {
    for (const frame of row) {
      frame.scale = scale;
    }
  }
}

export class SubZeroSpriteBank {
  public ready = false;

  // Movement & defense (Sheet C)
  public idle: SpriteFrame[] = [];
  public walk: SpriteFrame[] = [];
  public crouch: SpriteFrame[] = [];
  public jump: SpriteFrame[] = [];
  public blockStand: SpriteFrame[] = [];
  public blockCrouch: SpriteFrame[] = [];

  // Attacks (Sheet B)
  public punch: SpriteFrame[] = [];
  public kick: SpriteFrame[] = [];
  public uppercut: SpriteFrame[] = [];
  public sweep: SpriteFrame[] = [];

  // Reactions & Victory (Sheet A)
  public hitstun: SpriteFrame[] = [];
  public knockdown: SpriteFrame[] = [];
  public dizzy: SpriteFrame[] = [];
  public victory: SpriteFrame[] = [];

  // Specials & Ice Orbs (Sheet D)
  public specialCast: SpriteFrame[] = [];
  public slide: SpriteFrame[] = [];
  public cryoSlam: SpriteFrame[] = [];
  public iceOrbFrames: SpriteFrame[] = [];

  private loadingStarted = false;
  private blendState = new Map<
    1 | 2,
    { last: SpriteFrame | null; prev: SpriteFrame | null; alpha: number }
  >();

  public loadAll(): void {
    if (this.loadingStarted) return;
    this.loadingStarted = true;

    void Promise.all([
      loadImage(SHEET_URLS.reactions),
      loadImage(SHEET_URLS.attacks),
      loadImage(SHEET_URLS.movement),
      loadImage(SHEET_URLS.specials),
    ])
      .then(([imgReact, imgAtk, imgMove, imgSpec]) => {
        const reactCanvas = stripWhiteBackground(imgReact);
        const atkCanvas = stripWhiteBackground(imgAtk);
        const moveCanvas = stripWhiteBackground(imgMove);
        const specCanvas = stripWhiteBackground(imgSpec);

        const reactRows = sliceSheetWithBands(reactCanvas, [
          { yStartRatio: 0 / 768, yEndRatio: 192 / 768, expectedCount: 3, bodyAnchored: true },
          { yStartRatio: 193 / 768, yEndRatio: 364 / 768, expectedCount: 3, bodyAnchored: true },
          { yStartRatio: 365 / 768, yEndRatio: 572 / 768, expectedCount: 3, bodyAnchored: true },
          { yStartRatio: 573 / 768, yEndRatio: 767 / 768, expectedCount: 3, bodyAnchored: true },
        ]);

        const atkRows = sliceSheetWithBands(atkCanvas, [
          { yStartRatio: 0 / 768, yEndRatio: 192 / 768, expectedCount: 3, bodyAnchored: true },
          { yStartRatio: 193 / 768, yEndRatio: 385 / 768, expectedCount: 3, bodyAnchored: true },
          { yStartRatio: 386 / 768, yEndRatio: 595 / 768, expectedCount: 3, bodyAnchored: true },
          { yStartRatio: 596 / 768, yEndRatio: 767 / 768, expectedCount: 3, bodyAnchored: true },
        ]);

        const moveRows = sliceSheetWithBands(moveCanvas, [
          { yStartRatio: 0 / 768, yEndRatio: 192 / 768, expectedCount: 4, bodyAnchored: true },
          { yStartRatio: 193 / 768, yEndRatio: 382 / 768, expectedCount: 4, bodyAnchored: true },
          { yStartRatio: 383 / 768, yEndRatio: 576 / 768, expectedCount: 3, bodyAnchored: true },
          { yStartRatio: 577 / 768, yEndRatio: 767 / 768, expectedCount: 3, bodyAnchored: true },
        ]);

        const specRows = sliceSheetWithBands(specCanvas, [
          { yStartRatio: 0 / 768, yEndRatio: 215 / 768, expectedCount: 4, bodyAnchored: true },
          { yStartRatio: 216 / 768, yEndRatio: 372 / 768, expectedCount: 3, bodyAnchored: true },
          { yStartRatio: 373 / 768, yEndRatio: 586 / 768, expectedCount: 3, bodyAnchored: true },
          { yStartRatio: 587 / 768, yEndRatio: 767 / 768, expectedCount: 4, bodyAnchored: false },
        ]);

        // Calibrate uniform standing character scale per sheet so every sheet matches Kazan (~186px)
        const moveScale = moveRows[0]?.[0] ? TARGET_STANDING_HEIGHT / moveRows[0][0].sh : 1.06;
        const atkScale = atkRows[0]?.[0] ? TARGET_STANDING_HEIGHT / atkRows[0][0].sh : moveScale;
        const reactScale = reactRows[0]?.[0] ? TARGET_STANDING_HEIGHT / reactRows[0][0].sh : moveScale;
        const specScale = specRows[0]?.[0] ? TARGET_STANDING_HEIGHT / specRows[0][0].sh : moveScale;

        applyScale(moveRows, moveScale);
        applyScale(atkRows, atkScale);
        applyScale(reactRows, reactScale);
        applyScale(specRows.slice(0, 3), specScale);
        applyScale(specRows.slice(3, 4), 0.62); // Ice Orb projectile frames

        // Assign Sheet C (movement)
        this.idle = moveRows[0] ?? [];
        this.walk = moveRows[1] ?? [];
        if (moveRows[2]?.length >= 3) {
          this.crouch = [moveRows[2][0], moveRows[2][2]];
          this.jump = [moveRows[2][1]];
        }
        if (moveRows[3]?.length >= 2) {
          this.blockCrouch = [moveRows[3][0]];
          this.blockStand = [moveRows[3][1]];
        }

        // Assign Sheet B (attacks)
        this.punch = atkRows[0] ?? [];
        this.kick = atkRows[1] ?? [];
        this.uppercut = atkRows[2] ?? [];
        this.sweep = atkRows[3] ?? [];

        // Assign Sheet A (reactions & victory)
        this.hitstun = reactRows[0] ?? [];
        this.knockdown = reactRows[1] ?? [];
        this.dizzy = reactRows[2] ?? [];
        this.victory = reactRows[3] ?? [];

        // Assign Sheet D (specials & projectiles)
        this.specialCast = specRows[0] ?? [];
        this.slide = specRows[1] ?? [];
        this.cryoSlam = specRows[2] ?? [];
        this.iceOrbFrames = specRows[3] ?? [];

        this.ready = true;
      })
      .catch((err) => {
        console.error('Failed to load Sub-Zero sprite sheets:', err);
      });
  }

  public getFrameForState(
    state: FighterState,
    stateFrame: number,
    fatalityPhase: number
  ): {
    frame: SpriteFrame | null;
    yOffset: number;
    anchorCenterY: boolean;
  } {
    if (!this.ready) return { frame: null, yOffset: 0, anchorCenterY: false };

    const f = stateFrame;
    const pickPingPong = (arr: SpriteFrame[], ticksPerFrame: number): SpriteFrame | null => {
      if (!arr.length) return null;
      if (arr.length === 1) return arr[0];
      const seqLen = arr.length * 2 - 2;
      const step = Math.floor(f / ticksPerFrame) % seqLen;
      const idx = step < arr.length ? step : seqLen - step;
      return arr[idx] ?? arr[0];
    };

    const pickLoop = (arr: SpriteFrame[], ticksPerFrame: number): SpriteFrame | null => {
      if (!arr.length) return null;
      return arr[Math.floor(f / ticksPerFrame) % arr.length] ?? arr[0];
    };

    switch (state) {
      case 'IDLE':
        return { frame: pickPingPong(this.idle, 7), yOffset: 0, anchorCenterY: false };

      case 'WALK_FWD':
        return { frame: pickLoop(this.walk, 4), yOffset: 0, anchorCenterY: false };

      case 'WALK_BACK': {
        if (!this.walk.length) return { frame: null, yOffset: 0, anchorCenterY: false };
        const revIdx =
          this.walk.length - 1 - (Math.floor(f / 5) % this.walk.length);
        return { frame: this.walk[revIdx] ?? this.walk[0], yOffset: 0, anchorCenterY: false };
      }

      case 'DASH_FWD': {
        const dashFrames = [
          this.walk[1] ?? this.slide[0],
          this.slide[0] ?? this.walk[2],
          this.walk[2] ?? this.slide[0],
        ].filter((fr): fr is SpriteFrame => Boolean(fr));
        const idx = Math.min(dashFrames.length - 1, Math.floor(f / 3));
        return {
          frame: dashFrames[idx] ?? this.idle[0] ?? null,
          yOffset: 0,
          anchorCenterY: false,
        };
      }

      case 'DASH_BACK': {
        const backFrames = [
          this.walk[0] ?? this.hitstun[0],
          this.hitstun[0] ?? this.walk[3],
        ].filter((fr): fr is SpriteFrame => Boolean(fr));
        return {
          frame: pickLoop(backFrames, 4) ?? this.idle[0] ?? null,
          yOffset: -3,
          anchorCenterY: false,
        };
      }

      case 'CROUCH':
        return { frame: this.crouch[0] ?? this.idle[0] ?? null, yOffset: 0, anchorCenterY: false };

      case 'JUMP':
        return { frame: this.jump[0] ?? this.idle[0] ?? null, yOffset: -12, anchorCenterY: false };

      case 'AIR_PUNCH':
        return {
          frame: this.punch[f < 3 ? 0 : f < 10 ? 2 : 1] ?? this.jump[0] ?? null,
          yOffset: -10,
          anchorCenterY: false,
        };

      case 'AIR_KICK':
        return {
          frame: this.kick[f < 3 ? 0 : 2] ?? this.jump[0] ?? null,
          yOffset: -8,
          anchorCenterY: false,
        };

      case 'BLOCK_STAND':
        return { frame: this.blockStand[0] ?? this.idle[0] ?? null, yOffset: 0, anchorCenterY: false };

      case 'BLOCK_CROUCH':
        return { frame: this.blockCrouch[0] ?? this.crouch[0] ?? null, yOffset: 0, anchorCenterY: false };

      case 'PUNCH': {
        const idx = f < 4 ? 0 : f < 6 ? 1 : f < 10 ? 2 : f < 13 ? 1 : 0;
        return { frame: this.punch[idx] ?? this.punch[0] ?? null, yOffset: 0, anchorCenterY: false };
      }

      case 'KICK': {
        const idx = f < 6 ? 0 : f < 9 ? 1 : f < 14 ? 2 : 0;
        return { frame: this.kick[idx] ?? this.kick[0] ?? null, yOffset: 0, anchorCenterY: false };
      }

      case 'UPPERCUT': {
        const idx = f < 6 ? 0 : f < 8 ? 1 : f < 16 ? 2 : 1;
        return { frame: this.uppercut[idx] ?? this.uppercut[0] ?? null, yOffset: 0, anchorCenterY: false };
      }

      case 'SWEEP': {
        const idx = f < 6 ? 0 : f < 13 ? 1 : 2;
        return { frame: this.sweep[idx] ?? this.sweep[0] ?? null, yOffset: 0, anchorCenterY: false };
      }

      case 'SPECIAL': {
        const idx = f < 4 ? 0 : f < 8 ? 1 : f < 15 ? 2 : 3;
        return {
          frame: this.specialCast[idx] ?? this.specialCast[0] ?? null,
          yOffset: 0,
          anchorCenterY: false,
        };
      }

      case 'HITSTUN':
      case 'STUN_PULLED': {
        const idx = f < 5 ? 0 : f < 11 ? 1 : 2;
        return { frame: this.hitstun[idx] ?? this.hitstun[0] ?? null, yOffset: 0, anchorCenterY: false };
      }

      case 'FROZEN':
        return { frame: this.hitstun[1] ?? this.idle[0] ?? null, yOffset: 0, anchorCenterY: false };

      case 'LAUNCHED':
        return { frame: this.knockdown[0] ?? this.hitstun[2] ?? null, yOffset: -70, anchorCenterY: true };

      case 'KNOCKDOWN': {
        const idx = f < 8 ? 0 : 1;
        return {
          frame: this.knockdown[idx] ?? this.knockdown[0] ?? null,
          yOffset: idx === 0 ? -50 : 0,
          anchorCenterY: idx === 0,
        };
      }

      case 'GROUNDED':
      case 'DEFEATED':
        return { frame: this.knockdown[2] ?? this.knockdown[1] ?? null, yOffset: 0, anchorCenterY: false };

      case 'WAKEUP':
        return { frame: this.crouch[1] ?? this.crouch[0] ?? null, yOffset: 0, anchorCenterY: false };

      case 'DIZZY':
        return { frame: pickPingPong(this.dizzy, 9), yOffset: 0, anchorCenterY: false };

      case 'VICTORY': {
        const idx = f < 14 ? 0 : f < 28 ? 1 : 2;
        return { frame: this.victory[idx] ?? this.victory[2] ?? null, yOffset: 0, anchorCenterY: false };
      }

      case 'FATALITY_EXEC': {
        const p = fatalityPhase;
        if (p < 44) {
          const idx = p < 14 ? 0 : p < 28 ? 1 : 2;
          return { frame: this.cryoSlam[idx] ?? this.specialCast[2] ?? null, yOffset: 0, anchorCenterY: false };
        }
        if (p < 86) {
          return { frame: this.slide[1] ?? this.walk[1] ?? null, yOffset: 0, anchorCenterY: false };
        }
        return { frame: this.uppercut[2] ?? this.victory[2] ?? null, yOffset: 0, anchorCenterY: false };
      }

      case 'FATALITY_VICTIM':
        return { frame: this.hitstun[2] ?? this.dizzy[0] ?? null, yOffset: 0, anchorCenterY: false };

      default:
        return { frame: this.idle[0] ?? null, yOffset: 0, anchorCenterY: false };
    }
  }

  public getFrameForFighter(fighter: Fighter): {
    frame: SpriteFrame | null;
    yOffset: number;
    anchorCenterY: boolean;
  } {
    return this.getFrameForState(fighter.state, fighter.stateFrame, fighter.fatalityPhase);
  }

  public drawSubZero(
    ctx: CanvasRenderingContext2D,
    fighter: Fighter,
    tick: number
  ): boolean {
    if (!this.ready) return false;
    if (fighter.shattered) return true;

    const { frame, yOffset, anchorCenterY } = this.getFrameForFighter(fighter);
    if (!frame) return false;

    // Track subtle crossfade blend per player when sprite frame changes
    const b = this.blendState.get(fighter.playerIndex) ?? {
      last: null,
      prev: null,
      alpha: 0,
    };
    if (b.last && b.last !== frame) {
      b.prev = b.last;
      b.alpha = 0.26;
    } else {
      b.alpha = Math.max(0, b.alpha - 0.13);
    }
    b.last = frame;
    this.blendState.set(fighter.playerIndex, b);

    const s = frame.scale;

    // 1. Dynamic ground shadow
    const heightAboveGround = Math.max(0, GROUND_Y - fighter.y);
    const shadowScale = Math.max(0.38, 1 - heightAboveGround / 280);
    const shadowAlpha = Math.max(0.18, 0.58 - heightAboveGround / 320);

    ctx.save();
    ctx.fillStyle = `rgba(2, 4, 10, ${shadowAlpha})`;
    ctx.beginPath();
    ctx.ellipse(fighter.x, GROUND_Y + 4, 44 * shadowScale, 11 * shadowScale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 2. Subtle cold aura around Sub-Zero
    if (fighter.state !== 'DEFEATED') {
      const auraR = 76 + Math.sin(tick * 0.1) * 6;
      const aura = ctx.createRadialGradient(fighter.x, fighter.y - 84, 10, fighter.x, fighter.y - 84, auraR);
      aura.addColorStop(0, 'rgba(56, 189, 248, 0.16)');
      aura.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(fighter.x, fighter.y - 84, auraR, 0, Math.PI * 2);
      ctx.fill();
    }

    const drawW = frame.sw * s;
    const drawH = frame.sh * s;
    const offX = -frame.anchorX * s;
    const offY = anchorCenterY
      ? -drawH * 0.5 + yOffset
      : -frame.anchorY * s + yOffset;

    // 3. Elemental afterimages during attacks & dashes (using ghost's true historical frame!)
    for (const ghost of fighter.afterimages) {
      const ghostPose = this.getFrameForState(ghost.state, ghost.stateFrame, 0);
      const gf = ghostPose.frame ?? frame;
      const gs = gf.scale;
      const gw = gf.sw * gs;
      const gh = gf.sh * gs;
      const gox = -gf.anchorX * gs;
      const goy = ghostPose.anchorCenterY
        ? -gh * 0.5 + ghostPose.yOffset
        : -gf.anchorY * gs + ghostPose.yOffset;
      const gMotion = computeSpriteMotion(
        ghost.state,
        ghost.stateFrame,
        fighter.vx,
        0,
        ghost.facing,
        tick,
        0,
        fighter.wavedashChain
      );

      ctx.save();
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.globalAlpha = ghost.alpha * 0.62;
      ctx.translate(ghost.x, ghost.y);
      ctx.scale(ghost.facing, 1);
      ctx.translate(gMotion.offsetX, gMotion.offsetY);
      ctx.rotate(gMotion.tiltRad);
      ctx.scale(gMotion.scaleX, gMotion.scaleY);
      ctx.drawImage(gf.canvas, gf.sx, gf.sy, gf.sw, gf.sh, gox, goy, gw, gh);
      ctx.restore();
    }

    // 4. Main sprite draw with kinetic squash/stretch/tilt & frame crossfade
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

    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.translate(fighter.x, fighter.y);
    ctx.scale(fighter.facing, 1);
    ctx.translate(motion.offsetX, motion.offsetY);
    if (Math.abs(motion.tiltRad) > 0.002) {
      ctx.rotate(motion.tiltRad);
    }
    ctx.scale(motion.scaleX, motion.scaleY);

    if (fighter.invulnTimer > 0 && Math.floor(tick / 3) % 2 === 0) {
      ctx.globalAlpha = 0.65;
    }

    // Smooth crossfade blend of previous frame
    if (b.prev && b.alpha > 0.02) {
      const pf = b.prev;
      const ps = pf.scale;
      const pw = pf.sw * ps;
      const ph = pf.sh * ps;
      const pox = -pf.anchorX * ps;
      const poy = anchorCenterY ? -ph * 0.5 + yOffset : -pf.anchorY * ps + yOffset;
      ctx.save();
      ctx.globalAlpha *= b.alpha;
      ctx.drawImage(pf.canvas, pf.sx, pf.sy, pf.sw, pf.sh, pox, poy, pw, ph);
      ctx.restore();
    }

    ctx.drawImage(
      frame.canvas,
      frame.sx,
      frame.sy,
      frame.sw,
      frame.sh,
      offX,
      offY,
      drawW,
      drawH
    );

    // Hit flash brightness overlay
    if (fighter.hitFlashTimer > 0) {
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.65;
      ctx.drawImage(
        frame.canvas,
        frame.sx,
        frame.sy,
        frame.sw,
        frame.sh,
        offX,
        offY,
        drawW,
        drawH
      );
    }

    // Block shield shimmer
    if (fighter.state === 'BLOCK_STAND' || fighter.state === 'BLOCK_CROUCH') {
      const shieldY = fighter.state === 'BLOCK_CROUCH' ? -60 : -95;
      ctx.globalCompositeOperation = 'source-over';
      ctx.strokeStyle = 'rgba(125, 211, 252, 0.55)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(18, shieldY, 34, -Math.PI * 0.42, Math.PI * 0.42);
      ctx.stroke();
    }

    // Frozen encasement (if ever frozen)
    if (fighter.state === 'FROZEN' || (fighter.state === 'FATALITY_VICTIM' && fighter.frozenTimer > 0)) {
      ctx.globalCompositeOperation = 'source-over';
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
    }

    ctx.restore();
    return true;
  }

  public drawIceOrbProjectile(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    dir: 1 | -1,
    life: number
  ): boolean {
    if (!this.ready || this.iceOrbFrames.length < 2) return false;
    const frame = life < 5 ? this.iceOrbFrames[0] : this.iceOrbFrames[1];
    const dw = frame.sw * frame.scale;
    const dh = frame.sh * frame.scale;

    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.translate(x, y);
    ctx.scale(dir, 1);
    ctx.drawImage(
      frame.canvas,
      frame.sx,
      frame.sy,
      frame.sw,
      frame.sh,
      -dw / 2,
      -dh / 2,
      dw,
      dh
    );
    ctx.restore();
    return true;
  }

  public getIdlePreviewFrame(): SpriteFrame | null {
    if (!this.ready) return null;
    return this.victory[2] ?? this.idle[0] ?? null;
  }
}
