import { GROUND_Y } from './arena';
import { computeSpriteMotion } from './spriteMotion';
import { Fighter, FighterState } from './types';

export interface GokuFrame {
  canvas: HTMLCanvasElement;
  sx: number;
  sy: number;
  sw: number;
  sh: number;
  anchorX: number; // horizontal center of Goku's torso/boots relative to sx
  anchorY: number; // feet / baseline relative to sy
  scale: number;
}

interface ResolvedAnimation {
  frameA: GokuFrame | null;
  frameB?: GokuFrame | null;
  blend?: number; // 0..1 cross-fade toward frameB
  yOffset: number;
  anchorCenterY: boolean;
}

const GOKU_SHEET_URL =
  '/assets/aistudio/Atlas_de_Sprites_Pixelados_do_Goku_d9d892f0.png';

const BASE_SHEET_W = 1536;
const BASE_SHEET_H = 1024;
const TARGET_STANDING_HEIGHT = 198;

interface FrameBox {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
  labelMask?: { maxX: number; maxY: number };
  bodyAnchored?: boolean;
  anchorMaxX?: number; // sheet X cap for body anchor when wide golden dragon extends right
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = src;
  });
}

function isNavyBgPixel(r: number, g: number, b: number): boolean {
  // Matches the dark navy atlas backdrop (~12,14,40 to ~24,25,54) while leaving
  // Goku's darker black hair/ink outlines (~8,8,20..29) completely untouched.
  return r <= 28 && g <= 29 && b >= 30 && b <= 62 && b - Math.max(r, g) >= 13;
}

function isPocketNavyPixel(r: number, g: number, b: number): boolean {
  return r <= 25 && g <= 26 && b >= 34 && b <= 58 && b - Math.max(r, g) >= 15;
}

function cleanNavyBox(
  srcImg: HTMLImageElement,
  box: FrameBox
): HTMLCanvasElement {
  const sxScale = srcImg.naturalWidth / BASE_SHEET_W;
  const syScale = srcImg.naturalHeight / BASE_SHEET_H;

  const rx0 = Math.max(0, Math.floor(box.x0 * sxScale));
  const rx1 = Math.min(srcImg.naturalWidth - 1, Math.ceil(box.x1 * sxScale));
  const ry0 = Math.max(0, Math.floor(box.y0 * syScale));
  const ry1 = Math.min(srcImg.naturalHeight - 1, Math.ceil(box.y1 * syScale));

  const cw = Math.max(1, rx1 - rx0 + 1);
  const ch = Math.max(1, ry1 - ry0 + 1);

  const cellCanvas = document.createElement('canvas');
  cellCanvas.width = cw;
  cellCanvas.height = ch;
  const ctx = cellCanvas.getContext('2d')!;
  ctx.drawImage(srcImg, rx0, ry0, cw, ch, 0, 0, cw, ch);

  const imgData = ctx.getImageData(0, 0, cw, ch);
  const d = imgData.data;
  const total = cw * ch;

  // 0. Strip any overlapping top-left label pill inside the frame box
  if (box.labelMask) {
    const maskMaxLocalX = Math.min(cw - 1, Math.ceil(box.labelMask.maxX * sxScale) - rx0);
    const maskMaxLocalY = Math.min(ch - 1, Math.ceil(box.labelMask.maxY * syScale) - ry0);
    for (let y = 0; y <= maskMaxLocalY; y++) {
      for (let x = 0; x <= maskMaxLocalX; x++) {
        d[(y * cw + x) * 4 + 3] = 0;
      }
    }
  }

  // 1. Edge-seeded BFS flood fill removing exterior dark navy background
  const visited = new Uint8Array(total);
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;

  const tryEnqueue = (idx: number) => {
    if (visited[idx]) return;
    const p = idx * 4;
    if (d[p + 3] === 0 || isNavyBgPixel(d[p], d[p + 1], d[p + 2])) {
      visited[idx] = 1;
      queue[tail++] = idx;
    }
  };

  for (let x = 0; x < cw; x++) {
    tryEnqueue(x);
    tryEnqueue((ch - 1) * cw + x);
  }
  for (let y = 0; y < ch; y++) {
    tryEnqueue(y * cw);
    tryEnqueue(y * cw + (cw - 1));
  }

  while (head < tail) {
    const idx = queue[head++];
    d[idx * 4 + 3] = 0;
    const x = idx % cw;
    const y = (idx - x) / cw;
    if (x > 0) tryEnqueue(idx - 1);
    if (x < cw - 1) tryEnqueue(idx + 1);
    if (y > 0) tryEnqueue(idx - cw);
    if (y < ch - 1) tryEnqueue(idx + cw);
  }

  // 2. Clear enclosed dark navy pockets (between boots, under arms, inside aura loops)
  const pocketVisited = new Uint8Array(total);
  const compQueue = new Int32Array(total);
  const compPixels: number[] = [];

  for (let i = 0; i < total; i++) {
    if (visited[i] || pocketVisited[i] || d[i * 4 + 3] === 0) continue;
    const p0 = i * 4;
    if (!isPocketNavyPixel(d[p0], d[p0 + 1], d[p0 + 2])) continue;

    let cHead = 0;
    let cTail = 0;
    compPixels.length = 0;
    pocketVisited[i] = 1;
    compQueue[cTail++] = i;

    while (cHead < cTail) {
      const cur = compQueue[cHead++];
      compPixels.push(cur);
      const cx = cur % cw;
      const cy = (cur - cx) / cw;
      const neighbors = [
        cx > 0 ? cur - 1 : -1,
        cx < cw - 1 ? cur + 1 : -1,
        cy > 0 ? cur - cw : -1,
        cy < ch - 1 ? cur + cw : -1,
      ];
      for (const nb of neighbors) {
        if (nb < 0 || visited[nb] || pocketVisited[nb] || d[nb * 4 + 3] === 0) continue;
        const np = nb * 4;
        if (isPocketNavyPixel(d[np], d[np + 1], d[np + 2])) {
          pocketVisited[nb] = 1;
          compQueue[cTail++] = nb;
        }
      }
    }

    if (compPixels.length >= 12) {
      for (const idx of compPixels) {
        d[idx * 4 + 3] = 0;
      }
    }
  }

  // 3. 2-pass dark-navy border decontamination (~13, 15, 41)
  const decontaminated = new Uint8Array(total);
  for (let pass = 0; pass < 2; pass++) {
    const border: number[] = [];
    for (let y = 1; y < ch - 1; y++) {
      for (let x = 1; x < cw - 1; x++) {
        const idx = y * cw + x;
        if (d[idx * 4 + 3] === 0 || decontaminated[idx]) continue;
        if (
          d[(idx - 1) * 4 + 3] === 0 ||
          d[(idx + 1) * 4 + 3] === 0 ||
          d[(idx - cw) * 4 + 3] === 0 ||
          d[(idx + cw) * 4 + 3] === 0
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
      const maxRg = Math.max(r, g);

      if (r <= 40 && g <= 42 && b >= 40 && b <= 78 && b - maxRg >= 14) {
        if (b <= 58 && maxRg <= 30) {
          d[p + 3] = 0;
        } else {
          const a = Math.max(0.25, Math.min(1, (b - 38) / 56));
          d[p] = Math.max(0, Math.min(255, Math.round((r - (1 - a) * 13) / a)));
          d[p + 1] = Math.max(0, Math.min(255, Math.round((g - (1 - a) * 15) / a)));
          d[p + 2] = Math.max(0, Math.min(255, Math.round((b - (1 - a) * 41) / a)));
          d[p + 3] = Math.round(d[p + 3] * a);
          decontaminated[idx] = 1;
        }
      }
    }
  }

  ctx.putImageData(imgData, 0, 0);
  return cellCanvas;
}

const FRAME_PAD = 3;

function bakeIsolatedFrame(
  srcCanvas: HTMLCanvasElement,
  sx: number,
  sy: number,
  sw: number,
  sh: number,
  anchorX: number,
  scale: number
): GokuFrame {
  const out = document.createElement('canvas');
  out.width = sw + FRAME_PAD * 2;
  out.height = sh + FRAME_PAD * 2;
  const octx = out.getContext('2d')!;
  octx.drawImage(srcCanvas, sx, sy, sw, sh, FRAME_PAD, FRAME_PAD, sw, sh);
  return {
    canvas: out,
    sx: FRAME_PAD,
    sy: FRAME_PAD,
    sw,
    sh,
    anchorX,
    anchorY: sh,
    scale,
  };
}

function buildFrameFromBox(
  canvas: HTMLCanvasElement,
  bodyAnchored: boolean,
  scale: number,
  anchorCapLocalX?: number
): GokuFrame | null {
  const cw = canvas.width;
  const ch = canvas.height;
  const ctx = canvas.getContext('2d')!;
  const d = ctx.getImageData(0, 0, cw, ch).data;

  let minX = cw;
  let maxX = -1;
  let minY = ch;
  let maxY = -1;

  for (let y = 0; y < ch; y++) {
    for (let x = 0; x < cw; x++) {
      if (d[(y * cw + x) * 4 + 3] > 28) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (maxX < minX || maxY < minY) return null;

  const sx = minX;
  const sy = minY;
  const sw = maxX - minX + 1;
  const sh = maxY - minY + 1;

  let anchorX = sw / 2;
  if (bodyAnchored) {
    const bandTop = Math.floor(sy + sh * 0.36);
    const bandBot = Math.min(maxY, Math.ceil(sy + sh * 0.94));
    const anchorEndX =
      anchorCapLocalX !== undefined ? Math.min(maxX, anchorCapLocalX) : maxX;
    let giWeightedX = 0;
    let giWeight = 0;
    let fallbackWeightedX = 0;
    let fallbackWeight = 0;

    for (let x = sx; x <= anchorEndX; x++) {
      let giCols = 0;
      let allCols = 0;
      for (let y = bandTop; y <= bandBot; y++) {
        const p = (y * cw + x) * 4;
        if (d[p + 3] <= 45) continue;
        allCols++;
        const r = d[p];
        const g = d[p + 1];
        const b = d[p + 2];
        const isGiOrSkin = r > 140 && g > 50 && g < 175 && b < 110;
        if (isGiOrSkin) {
          giCols++;
        }
      }
      const gw = giCols * giCols;
      giWeightedX += (x - sx) * gw;
      giWeight += gw;

      const fw = allCols * allCols;
      fallbackWeightedX += (x - sx) * fw;
      fallbackWeight += fw;
    }

    if (giWeight > 25) {
      anchorX = giWeightedX / giWeight;
    } else if (fallbackWeight > 0) {
      anchorX = fallbackWeightedX / fallbackWeight;
    }
  }

  return bakeIsolatedFrame(canvas, sx, sy, sw, sh, anchorX, scale);
}

function sampleSequence(
  frames: GokuFrame[],
  f: number,
  ticksPerFrame: number,
  pingPong = false
): { frameA: GokuFrame | null; frameB: GokuFrame | null; blend: number } {
  if (frames.length === 0) return { frameA: null, frameB: null, blend: 0 };
  if (frames.length === 1) return { frameA: frames[0], frameB: null, blend: 0 };

  const seq =
    pingPong && frames.length >= 3
      ? [...frames, ...frames.slice(1, -1).reverse()]
      : frames;
  const raw = f / ticksPerFrame;
  const idx = Math.floor(raw) % seq.length;
  const nextIdx = (idx + 1) % seq.length;
  const frac = raw - Math.floor(raw);
  // Smooth cross-fade in the final 42% of each frame step
  const blend = frac > 0.58 ? (frac - 0.58) / 0.42 : 0;
  return {
    frameA: seq[idx],
    frameB: seq[nextIdx],
    blend,
  };
}

export class GokuSpriteBank {
  public ready = false;
  private loadingStarted = false;

  public portrait: GokuFrame | null = null;
  public idle: GokuFrame[] = [];
  public walk: GokuFrame[] = [];
  public run: GokuFrame[] = [];
  public jump: GokuFrame[] = [];
  public fall: GokuFrame[] = [];
  public dodge: GokuFrame[] = [];

  public basicAttack: GokuFrame[] = [];
  public heavyAttack: GokuFrame[] = [];
  public kiCharge: GokuFrame[] = [];
  public kiBlastOrb: GokuFrame | null = null;
  public kiBlastOrbGold: GokuFrame | null = null;

  public kamePrep: GokuFrame[] = [];
  public kameFire: GokuFrame[] = [];
  public teleport: GokuFrame[] = [];
  public dragonFist: GokuFrame[] = [];

  public hitReaction: GokuFrame[] = [];
  public dizzy: GokuFrame[] = [];
  public knockdown: GokuFrame | null = null;
  public victory: GokuFrame[] = [];

  // Atlas pixel-art FX sprites (EFFECTS EXTRAS row)
  public fxBlueAura: GokuFrame | null = null;
  public fxGoldAura: GokuFrame | null = null;
  public fxBlueBurst: GokuFrame | null = null;
  public fxShockRing: GokuFrame | null = null;
  public fxDust: GokuFrame | null = null;
  public fxGoldBurst: GokuFrame | null = null;

  public async loadAll(): Promise<void> {
    if (this.loadingStarted) return;
    this.loadingStarted = true;

    try {
      const img = await loadImage(GOKU_SHEET_URL);
      const sxScale = img.naturalWidth / BASE_SHEET_W;

      // Calibrate scale directly from IDLE frame 0 standing height
      const idle0Box: FrameBox = { x0: 298, x1: 382, y0: 40, y1: 165 };
      const idle0Clean = cleanNavyBox(img, idle0Box);
      const rawIdle = buildFrameFromBox(idle0Clean, true, 1);
      const calibratedScale =
        rawIdle && rawIdle.sh > 0 ? TARGET_STANDING_HEIGHT / rawIdle.sh : 1.72;

      const extract = (box: FrameBox, customScale = calibratedScale): GokuFrame | null => {
        const cleaned = cleanNavyBox(img, box);
        const capLocalX =
          box.anchorMaxX !== undefined
            ? Math.floor((box.anchorMaxX - box.x0) * sxScale)
            : undefined;
        return buildFrameFromBox(cleaned, box.bodyAnchored ?? true, customScale, capLocalX);
      };

      const extractList = (boxes: FrameBox[]): GokuFrame[] =>
        boxes.map((b) => extract(b)).filter((f): f is GokuFrame => f !== null);

      // Dedicated Character Select Portrait (top-left showcase card)
      this.portrait = extract({ x0: 15, x1: 283, y0: 14, y1: 324, bodyAnchored: false });

      // Row 1: IDLE (4 frames), ANDAR (5 frames), CORRER (3 frames)
      this.idle = [
        buildFrameFromBox(idle0Clean, true, calibratedScale),
        extract({ x0: 398, x1: 484, y0: 40, y1: 165 }),
        extract({ x0: 496, x1: 582, y0: 40, y1: 165 }),
        extract({ x0: 594, x1: 675, y0: 40, y1: 165 }),
      ].filter((f): f is GokuFrame => f !== null);

      this.walk = extractList([
        { x0: 706, x1: 778, y0: 40, y1: 165 },
        { x0: 794, x1: 866, y0: 40, y1: 165 },
        { x0: 880, x1: 944, y0: 40, y1: 165 },
        { x0: 964, x1: 1036, y0: 40, y1: 165 },
        { x0: 1050, x1: 1120, y0: 40, y1: 165 },
      ]);

      this.run = extractList([
        { x0: 1175, x1: 1285, y0: 40, y1: 165 },
        { x0: 1288, x1: 1381, y0: 40, y1: 165 },
        { x0: 1386, x1: 1502, y0: 40, y1: 165 },
      ]);

      // Row 2: PULO (4 frames), QUEDA (4 frames), ESQUIVA (4 frames)
      this.jump = extractList([
        { x0: 294, x1: 368, y0: 190, y1: 324, labelMask: { maxX: 368, maxY: 210 } },
        { x0: 380, x1: 458, y0: 190, y1: 324 },
        { x0: 472, x1: 552, y0: 185, y1: 324, labelMask: { maxX: 368, maxY: 210 } },
        { x0: 572, x1: 652, y0: 188, y1: 324 },
      ]);

      this.fall = extractList([
        { x0: 716, x1: 800, y0: 205, y1: 324 },
        { x0: 806, x1: 890, y0: 205, y1: 324 },
        { x0: 892, x1: 976, y0: 205, y1: 324 },
        { x0: 980, x1: 1066, y0: 205, y1: 324 },
      ]);

      this.dodge = extractList([
        { x0: 1112, x1: 1188, y0: 205, y1: 324 },
        { x0: 1196, x1: 1296, y0: 205, y1: 324 },
        { x0: 1300, x1: 1406, y0: 205, y1: 324 },
        { x0: 1412, x1: 1505, y0: 205, y1: 324 },
      ]);

      // Row 3: ATAQUE BÁSICO (5 frames), ATAQUE PESADO (4 frames), ENERGIA KI (3 frames)
      this.basicAttack = extractList([
        { x0: 20, x1: 110, y0: 366, y1: 492 },
        { x0: 116, x1: 202, y0: 366, y1: 492 },
        { x0: 206, x1: 290, y0: 366, y1: 492 },
        { x0: 291, x1: 384, y0: 366, y1: 492 },
        { x0: 386, x1: 552, y0: 366, y1: 492 },
      ]);

      this.heavyAttack = extractList([
        { x0: 586, x1: 668, y0: 366, y1: 492 },
        { x0: 678, x1: 754, y0: 355, y1: 492, labelMask: { maxX: 730, maxY: 368 } },
        { x0: 756, x1: 886, y0: 364, y1: 492 },
        { x0: 890, x1: 1020, y0: 366, y1: 492 },
      ]);

      this.kiCharge = extractList([
        { x0: 1046, x1: 1165, y0: 366, y1: 492 },
        { x0: 1168, x1: 1296, y0: 366, y1: 492 },
        { x0: 1298, x1: 1516, y0: 366, y1: 492 },
      ]);

      // Glowing cyan & gold Ki spheres from UI ELEMENTS
      this.kiBlastOrb = extract({
        x0: 1255,
        x1: 1303,
        y0: 880,
        y1: 950,
        bodyAnchored: false,
      });
      this.kiBlastOrbGold = extract({
        x0: 1308,
        x1: 1350,
        y0: 880,
        y1: 950,
        bodyAnchored: false,
      });

      // Row 4: KAMEHAMEHA PREP (3), KAMEHAMEHA FIRE (3), TELEPORT (4)
      this.kamePrep = extractList([
        { x0: 22, x1: 179, y0: 528, y1: 649 },
        { x0: 181, x1: 301, y0: 528, y1: 649 },
        { x0: 303, x1: 423, y0: 528, y1: 649 },
      ]);

      this.kameFire = extractList([
        { x0: 448, x1: 545, y0: 528, y1: 649 },
        { x0: 562, x1: 718, y0: 528, y1: 649 },
        { x0: 716, x1: 1028, y0: 528, y1: 649 },
      ]);

      this.teleport = extractList([
        { x0: 1046, x1: 1175, y0: 528, y1: 649 },
        { x0: 1177, x1: 1298, y0: 528, y1: 649 },
        { x0: 1300, x1: 1409, y0: 528, y1: 649 },
        { x0: 1411, x1: 1502, y0: 528, y1: 649 },
      ]);

      // Row 5: DRAGON FIST (4) with anchorMaxX keeping Goku's planted boots anchored
      this.dragonFist = extractList([
        { x0: 44, x1: 146, y0: 686, y1: 803 },
        { x0: 172, x1: 312, y0: 686, y1: 803 },
        { x0: 310, x1: 520, y0: 678, y1: 803, anchorMaxX: 435 },
        { x0: 492, x1: 752, y0: 678, y1: 803, anchorMaxX: 608 },
      ]);

      this.hitReaction = extractList([
        { x0: 798, x1: 886, y0: 686, y1: 803 },
        { x0: 904, x1: 992, y0: 686, y1: 803 },
        { x0: 1002, x1: 1142, y0: 686, y1: 803 },
      ]);

      this.dizzy = extractList([
        { x0: 1180, x1: 1252, y0: 686, y1: 803 },
        { x0: 1272, x1: 1344, y0: 686, y1: 803 },
      ]);

      this.knockdown = extract({
        x0: 1358,
        x1: 1504,
        y0: 718,
        y1: 803,
        bodyAnchored: false,
      });

      // Row 6: VICTORY (3) + WINNING POSE (2) + EFFECTS EXTRAS (6 FX sprites)
      this.victory = extractList([
        { x0: 20, x1: 102, y0: 846, y1: 990 },
        { x0: 108, x1: 196, y0: 846, y1: 990 },
        { x0: 202, x1: 349, y0: 846, y1: 990 },
        { x0: 374, x1: 467, y0: 846, y1: 990 },
        { x0: 471, x1: 598, y0: 836, y1: 990, labelMask: { maxX: 520, maxY: 850 } },
      ]);

      this.fxBlueAura = extract({ x0: 618, x1: 722, y0: 854, y1: 990, bodyAnchored: false });
      this.fxGoldAura = extract({ x0: 726, x1: 836, y0: 854, y1: 990, bodyAnchored: false });
      this.fxBlueBurst = extract({ x0: 838, x1: 958, y0: 854, y1: 990, bodyAnchored: false });
      this.fxShockRing = extract({ x0: 964, x1: 1082, y0: 854, y1: 990, bodyAnchored: false });
      this.fxDust = extract({ x0: 1084, x1: 1156, y0: 854, y1: 990, bodyAnchored: false });
      this.fxGoldBurst = extract({ x0: 1158, x1: 1232, y0: 854, y1: 990, bodyAnchored: false });

      this.ready = this.idle.length > 0;
    } catch (err) {
      console.error('Failed to load Goku sprite sheet:', err);
    }
  }

  private resolveAnimation(fighter: Fighter): ResolvedAnimation {
    const state: FighterState = fighter.state;
    const f = fighter.stateFrame;
    const baseIdle = this.idle[0] ?? null;

    switch (state) {
      case 'IDLE': {
        const s = sampleSequence(this.idle, f, 8, true);
        return { ...s, yOffset: 0, anchorCenterY: false };
      }

      case 'WALK_FWD': {
        const s = sampleSequence(this.walk, f, 5.5, false);
        return { ...s, yOffset: 0, anchorCenterY: false };
      }

      case 'WALK_BACK': {
        const rev = [...this.walk].reverse();
        const s = sampleSequence(rev, f, 6, false);
        return { ...s, yOffset: 0, anchorCenterY: false };
      }

      case 'DASH_FWD': {
        if (f < 2 && this.teleport[2]) {
          return {
            frameA: this.teleport[2],
            frameB: this.run[0] ?? null,
            blend: f * 0.45,
            yOffset: 0,
            anchorCenterY: false,
          };
        }
        const s = sampleSequence(this.run, Math.max(0, f - 2), 3.5, false);
        return { ...s, yOffset: 0, anchorCenterY: false };
      }

      case 'DASH_BACK': {
        const s = sampleSequence(this.dodge, f, 3.2, false);
        return { ...s, yOffset: 0, anchorCenterY: false };
      }

      case 'CROUCH':
        return { frameA: this.jump[0] ?? this.fall[1] ?? baseIdle, yOffset: 0, anchorCenterY: false };

      case 'JUMP': {
        if (fighter.vy < -8) {
          return {
            frameA: this.jump[1] ?? this.jump[0] ?? baseIdle,
            frameB: this.jump[2] ?? null,
            blend: Math.max(0, Math.min(1, (fighter.vy + 14) / 6)),
            yOffset: 0,
            anchorCenterY: false,
          };
        }
        if (fighter.vy < 3) {
          return {
            frameA: this.jump[2] ?? this.jump[1] ?? baseIdle,
            frameB: this.jump[3] ?? null,
            blend: Math.max(0, Math.min(1, (fighter.vy + 3) / 6)),
            yOffset: 0,
            anchorCenterY: false,
          };
        }
        return {
          frameA: this.jump[3] ?? this.fall[0] ?? baseIdle,
          frameB: this.fall[1] ?? null,
          blend: Math.max(0, Math.min(0.65, (fighter.vy - 3) / 10)),
          yOffset: 0,
          anchorCenterY: false,
        };
      }

      case 'BLOCK_STAND':
        return { frameA: this.heavyAttack[0] ?? this.hitReaction[1] ?? baseIdle, yOffset: 0, anchorCenterY: false };

      case 'BLOCK_CROUCH':
        return { frameA: this.jump[0] ?? this.heavyAttack[0] ?? baseIdle, yOffset: 0, anchorCenterY: false };

      case 'PUNCH': {
        const seq = this.basicAttack.slice(0, 3);
        const s = sampleSequence(seq, f, 3.2, false);
        return { ...s, yOffset: 0, anchorCenterY: false };
      }

      case 'LOW_SLASH': {
        const idx = f < 4 ? 3 : 4;
        return {
          frameA: this.basicAttack[idx] ?? this.basicAttack[2] ?? baseIdle,
          frameB: f === 3 ? this.basicAttack[4] ?? null : null,
          blend: f === 3 ? 0.45 : 0,
          yOffset: 0,
          anchorCenterY: false,
        };
      }

      case 'KICK': {
        const idx = f < 4 ? 0 : 2;
        return {
          frameA: this.heavyAttack[idx] ?? this.basicAttack[4] ?? baseIdle,
          frameB: f === 3 ? this.heavyAttack[2] ?? null : null,
          blend: f === 3 ? 0.5 : 0,
          yOffset: 0,
          anchorCenterY: false,
        };
      }

      case 'UPPERCUT': {
        const idx = f < 4 ? 0 : 1;
        return {
          frameA: this.heavyAttack[idx] ?? baseIdle,
          frameB: f === 3 ? this.heavyAttack[1] ?? null : null,
          blend: f === 3 ? 0.5 : 0,
          yOffset: 0,
          anchorCenterY: false,
        };
      }

      case 'SWEEP': {
        const idx = f < 4 ? 0 : 3;
        return {
          frameA: this.heavyAttack[idx] ?? baseIdle,
          frameB: f === 3 ? this.heavyAttack[3] ?? null : null,
          blend: f === 3 ? 0.5 : 0,
          yOffset: 0,
          anchorCenterY: false,
        };
      }

      case 'AIR_PUNCH':
      case 'AIR_KICK':
        return {
          frameA: (f < 3 ? this.basicAttack[3] : this.heavyAttack[2]) ?? this.jump[2] ?? baseIdle,
          frameB: f === 2 ? this.heavyAttack[2] ?? null : null,
          blend: f === 2 ? 0.5 : 0,
          yOffset: 0,
          anchorCenterY: false,
        };

      case 'SPECIAL': {
        const idx = f < 4 ? 0 : f < 8 ? 1 : 2;
        return {
          frameA: this.kiCharge[idx] ?? this.basicAttack[4] ?? baseIdle,
          frameB: idx < 2 ? this.kiCharge[idx + 1] ?? null : null,
          blend: f === 3 || f === 7 ? 0.45 : 0,
          yOffset: 0,
          anchorCenterY: false,
        };
      }

      case 'KAMEHAMEHA': {
        if (f < 16) {
          const s = sampleSequence(this.kamePrep, f, 5.2, false);
          return { ...s, yOffset: 0, anchorCenterY: false };
        }
        const idx = f < 19 ? 0 : f < 23 ? 1 : 2;
        return {
          frameA: this.kameFire[idx] ?? this.kiCharge[2] ?? baseIdle,
          frameB: idx < 2 ? this.kameFire[idx + 1] ?? null : null,
          blend: f === 18 || f === 22 ? 0.45 : 0,
          yOffset: 0,
          anchorCenterY: false,
        };
      }

      case 'DRAGON_FIST':
      case 'CHARGE_SLASH': {
        const idx = f < 3 ? 0 : f < 6 ? 1 : f < 11 ? 2 : 3;
        return {
          frameA: this.dragonFist[idx] ?? this.run[1] ?? baseIdle,
          frameB: idx < 3 ? this.dragonFist[idx + 1] ?? null : null,
          blend: f === 2 || f === 5 || f === 10 ? 0.45 : 0,
          yOffset: 0,
          anchorCenterY: false,
        };
      }

      case 'SPIN_SLASH':
        return { frameA: this.basicAttack[4] ?? this.heavyAttack[2] ?? baseIdle, yOffset: 0, anchorCenterY: false };

      case 'HITSTUN':
      case 'STUN_PULLED': {
        const frameA =
          fighter.lastHitHeight === 'low'
            ? this.hitReaction[1] ?? this.hitReaction[0]
            : f < 6
              ? this.hitReaction[0]
              : this.hitReaction[2] ?? this.hitReaction[0];
        return { frameA: frameA ?? baseIdle, yOffset: 0, anchorCenterY: false };
      }

      case 'FROZEN':
        return { frameA: this.hitReaction[1] ?? baseIdle, yOffset: 0, anchorCenterY: false };

      case 'LAUNCHED':
        return { frameA: this.hitReaction[2] ?? this.knockdown ?? baseIdle, yOffset: -60, anchorCenterY: true };

      case 'KNOCKDOWN':
      case 'GROUNDED':
      case 'DEFEATED':
        return { frameA: this.knockdown ?? this.hitReaction[2] ?? baseIdle, yOffset: 0, anchorCenterY: false };

      case 'WAKEUP': {
        const s = sampleSequence(this.fall, f, 4, false);
        return { ...s, yOffset: 0, anchorCenterY: false };
      }

      case 'DIZZY': {
        const s = sampleSequence(this.dizzy, f, 12, false);
        return { ...s, yOffset: 0, anchorCenterY: false };
      }

      case 'VICTORY': {
        const s = sampleSequence(this.victory, f, 16, true);
        return { ...s, yOffset: 0, anchorCenterY: false };
      }

      case 'FATALITY_EXEC': {
        const p = fighter.fatalityPhase;
        if (p < 22) {
          const s = sampleSequence(this.teleport, p, 5.5, false);
          return { ...s, yOffset: 0, anchorCenterY: false };
        }
        if (p < 46) {
          const s = sampleSequence(this.kamePrep, p - 22, 8, false);
          return { ...s, yOffset: 0, anchorCenterY: false };
        }
        if (p < 96) {
          const idx = p < 50 ? 0 : p < 54 ? 1 : 2;
          return { frameA: this.kameFire[idx] ?? baseIdle, yOffset: 0, anchorCenterY: false };
        }
        return {
          frameA: this.victory[this.victory.length - 1] ?? baseIdle,
          yOffset: 0,
          anchorCenterY: false,
        };
      }

      case 'FATALITY_VICTIM':
        return { frameA: this.dizzy[0] ?? this.hitReaction[0] ?? baseIdle, yOffset: 0, anchorCenterY: false };

      default:
        return { frameA: baseIdle, yOffset: 0, anchorCenterY: false };
    }
  }

  private drawSingleFrame(
    ctx: CanvasRenderingContext2D,
    frame: GokuFrame,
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
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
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

  private drawEffectOverlay(
    ctx: CanvasRenderingContext2D,
    fx: GokuFrame | null,
    x: number,
    y: number,
    facing: 1 | -1,
    scaleMult: number,
    alpha: number,
    anchorBottom = true,
    lighter = true,
    rotRad = 0
  ): void {
    if (!fx || alpha <= 0.01) return;
    const dw = fx.sw * fx.scale * scaleMult;
    const dh = fx.sh * fx.scale * scaleMult;
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    if (lighter) ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
    ctx.translate(x, y);
    ctx.scale(facing, 1);
    if (rotRad !== 0) ctx.rotate(rotRad);
    ctx.drawImage(
      fx.canvas,
      fx.sx,
      fx.sy,
      fx.sw,
      fx.sh,
      -dw / 2,
      anchorBottom ? -dh : -dh / 2,
      dw,
      dh
    );
    ctx.restore();
  }

  public drawGoku(
    ctx: CanvasRenderingContext2D,
    fighter: Fighter,
    tick: number
  ): boolean {
    if (!this.ready || fighter.shattered) return false;

    const resolved = this.resolveAnimation(fighter);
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

    // 1. Ground contact shadow + subtle Ki floor reflection when powered up
    const distFromGround = Math.max(0, GROUND_Y - fighter.y);
    const shadowScale = Math.max(0.35, 1 - distFromGround / 300);
    ctx.save();
    ctx.fillStyle = 'rgba(0, 0, 0, 0.56)';
    ctx.beginPath();
    ctx.ellipse(fighter.x, GROUND_Y + 6, 48 * shadowScale, 11 * shadowScale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 2. Pixel-art & radial Saiyan Ki Aura behind Goku during energy moves, dashes, and Victory
    const isGoldDragon = fighter.state === 'DRAGON_FIST' || fighter.state === 'CHARGE_SLASH';
    const isBlueEnergy =
      fighter.state === 'KAMEHAMEHA' ||
      fighter.state === 'SPECIAL' ||
      fighter.state === 'VICTORY' ||
      fighter.state === 'FATALITY_EXEC' ||
      fighter.wavedashChain > 0;

    if (isGoldDragon || isBlueEnergy) {
      const auraR = (isGoldDragon ? 114 : 98) + Math.sin(tick * 0.32) * 11;
      const aura = ctx.createRadialGradient(
        fighter.x,
        fighter.y - 98,
        14,
        fighter.x,
        fighter.y - 98,
        auraR
      );
      aura.addColorStop(
        0,
        isGoldDragon ? 'rgba(250, 204, 21, 0.42)' : 'rgba(56, 189, 248, 0.38)'
      );
      aura.addColorStop(
        0.55,
        isGoldDragon ? 'rgba(249, 115, 22, 0.2)' : 'rgba(14, 165, 233, 0.16)'
      );
      aura.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.save();
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(fighter.x, fighter.y - 98, auraR, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      const auraSprite = isGoldDragon ? this.fxGoldAura : this.fxBlueAura;
      const pulseScale = 1.08 + Math.sin(tick * 0.45) * 0.06;
      this.drawEffectOverlay(
        ctx,
        auraSprite,
        drawX,
        drawY + 4,
        fighter.facing,
        pulseScale,
        isGoldDragon ? 0.72 : 0.62,
        true,
        true
      );
    }

    // 3. Expanding cyan shockwave ring on Kamehameha release / Ki Blast / Dash
    if (
      (fighter.state === 'KAMEHAMEHA' && fighter.stateFrame >= 16 && fighter.stateFrame < 26) ||
      (fighter.state === 'SPECIAL' && fighter.stateFrame >= 8 && fighter.stateFrame < 17)
    ) {
      const rel = fighter.state === 'KAMEHAMEHA' ? fighter.stateFrame - 16 : fighter.stateFrame - 8;
      const t = rel / 9;
      this.drawEffectOverlay(
        ctx,
        this.fxShockRing,
        drawX + fighter.facing * 44,
        drawY - 102,
        fighter.facing,
        0.65 + t * 0.65,
        (1 - t) * 0.85,
        false,
        true
      );
    }

    // 4. Pixel-art dust puff at heels on dashes, sweeps, and hard landings
    if (
      ((fighter.state === 'DASH_FWD' || fighter.state === 'DASH_BACK') && fighter.stateFrame < 7) ||
      fighter.landingSquash > 0.35
    ) {
      const t = fighter.landingSquash > 0.35 ? 1 - fighter.landingSquash : fighter.stateFrame / 7;
      this.drawEffectOverlay(
        ctx,
        this.fxDust,
        drawX - fighter.facing * (18 + t * 24),
        GROUND_Y + 4,
        fighter.facing,
        0.7 + t * 0.35,
        (1 - t) * 0.78,
        true,
        false
      );
    }

    // 5. Instant Transmission / Dragon Fist afterimages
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
        ghost.alpha * 0.55,
        true
      );
    }

    const invulnAlpha =
      fighter.invulnTimer > 0 && Math.floor(tick / 3) % 2 === 0 ? 0.62 : 1;

    // 6. Main Goku sprite with smooth sub-frame cross-fade interpolation
    const blend = resolved.blend ?? 0;
    const primaryAlpha = resolved.frameB && blend > 0 ? invulnAlpha * (1 - blend * 0.65) : invulnAlpha;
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
        invulnAlpha * blend,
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
        0.65,
        true
      );
    }

    // 7. Golden Fist burst flare on Dragon Fist startup & cyan burst on Kamehameha fire
    if (fighter.state === 'DRAGON_FIST' && fighter.stateFrame < 6) {
      const pulse = 0.8 + Math.sin(tick * 0.8) * 0.15;
      this.drawEffectOverlay(
        ctx,
        this.fxGoldBurst,
        drawX + fighter.facing * 26,
        drawY - 96,
        fighter.facing,
        pulse * 0.72,
        0.82,
        false,
        true
      );
    } else if (
      (fighter.state === 'KAMEHAMEHA' && fighter.stateFrame >= 16 && fighter.stateFrame < 24) ||
      (fighter.state === 'FATALITY_EXEC' && fighter.fatalityPhase >= 46 && fighter.fatalityPhase < 82)
    ) {
      this.drawEffectOverlay(
        ctx,
        this.fxBlueBurst,
        drawX + fighter.facing * 56,
        drawY - 104,
        fighter.facing,
        0.92 + Math.sin(tick * 0.7) * 0.08,
        0.72,
        false,
        true
      );
    }

    // 8. Charging cyan Ki sphere in cupped hands during Kamehameha prep
    if (
      (fighter.state === 'KAMEHAMEHA' && fighter.stateFrame < 16) ||
      (fighter.state === 'FATALITY_EXEC' &&
        fighter.fatalityPhase >= 22 &&
        fighter.fatalityPhase < 46)
    ) {
      const chargeT =
        fighter.state === 'KAMEHAMEHA'
          ? fighter.stateFrame / 16
          : (fighter.fatalityPhase - 22) / 24;
      const orbX = drawX + fighter.facing * 6;
      const orbY = drawY - 100;
      const r = 10 + chargeT * 18 + Math.sin(tick * 0.9) * 2.5;
      ctx.save();
      const grad = ctx.createRadialGradient(orbX, orbY, 2, orbX, orbY, r);
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.45, '#bae6fd');
      grad.addColorStop(0.8, 'rgba(56, 189, 248, 0.72)');
      grad.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(orbX, orbY, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 9. Ki Guard barrier arc on Block
    if (fighter.state === 'BLOCK_STAND' || fighter.state === 'BLOCK_CROUCH') {
      const shieldY = fighter.state === 'BLOCK_CROUCH' ? -60 : -96;
      ctx.save();
      ctx.translate(drawX, drawY);
      ctx.scale(fighter.facing, 1);
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.62)';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(20, shieldY, 36, -Math.PI * 0.42, Math.PI * 0.42);
      ctx.stroke();
      ctx.restore();
    }

    // 10. Frozen Ice Prism overlay when hit by Sub-Zero Ice Orb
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

  public drawKiBlastProjectile(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    dir: 1 | -1,
    life: number
  ): boolean {
    if (!this.ready || !this.kiBlastOrb) return false;
    const frame = this.kiBlastOrb;
    const dw = frame.sw * frame.scale;
    const dh = frame.sh * frame.scale;

    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.translate(x, y);
    ctx.scale(dir, 1);
    const pulse = 1 + Math.sin(life * 0.45) * 0.1;
    ctx.scale(pulse, pulse);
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
    if (this.kiBlastOrbGold) {
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.28 + Math.sin(life * 0.6) * 0.12;
      ctx.drawImage(
        this.kiBlastOrbGold.canvas,
        this.kiBlastOrbGold.sx,
        this.kiBlastOrbGold.sy,
        this.kiBlastOrbGold.sw,
        this.kiBlastOrbGold.sh,
        -dw * 0.36,
        -dh * 0.36,
        dw * 0.72,
        dh * 0.72
      );
    }
    ctx.restore();
    return true;
  }

  public getIdlePreviewFrame(): GokuFrame | null {
    if (!this.ready) return null;
    return this.portrait ?? this.victory[this.victory.length - 1] ?? this.idle[0] ?? null;
  }
}
