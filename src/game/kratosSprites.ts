import { GROUND_Y } from './arena';
import { computeSpriteMotion } from './spriteMotion';
import { Fighter, FighterState } from './types';

export interface KratosFrame {
  canvas: HTMLCanvasElement;
  sx: number;
  sy: number;
  sw: number;
  sh: number;
  anchorX: number; // horizontal center of Kratos's torso/boots relative to sx
  anchorY: number; // feet / baseline relative to sy
  scale: number;
}

interface ResolvedKratosAnim {
  frameA: KratosFrame | null;
  frameB?: KratosFrame | null;
  blend?: number;
  yOffset: number;
  anchorCenterY: boolean;
  flipOverride?: 1 | -1;
}

const KRATOS_SHEET_URL = '/assets/aistudio/Sem_t_tulo_8b565830.webp';

const BASE_SHEET_W = 1376;
const BASE_SHEET_H = 768;
const TARGET_STANDING_HEIGHT = 204;
const FRAME_PAD = 4;

interface FrameBox {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
  labelMask?: { maxX: number; maxY: number };
  excludeRects?: Array<{ minX: number; maxX: number; minY: number; maxY: number }>;
  bodyAnchored?: boolean;
  anchorMaxX?: number;
  isPortrait?: boolean;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = src;
  });
}

function isCheckerBgPixel(r: number, g: number, b: number): boolean {
  const maxC = Math.max(r, g, b);
  const minC = Math.min(r, g, b);
  // Checkerboard tiles are neutral dark/mid gray (~84,84,84 and ~115,115,115).
  // Kratos's ash-white skin is >= 145 and dark ink outlines are <= 62.
  return maxC - minC <= 14 && r >= 70 && r <= 130 && g >= 70 && g <= 130 && b >= 70 && b <= 132;
}

function isPocketCheckerPixel(r: number, g: number, b: number): boolean {
  const maxC = Math.max(r, g, b);
  const minC = Math.min(r, g, b);
  return maxC - minC <= 11 && r >= 74 && r <= 125 && g >= 74 && g <= 125 && b >= 74 && b <= 126;
}

function isPortraitCardBg(r: number, g: number, b: number): boolean {
  return r <= 78 && g <= 78 && b <= 118 && b - Math.max(r, g) >= 8;
}

function cleanSpriteBox(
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

  // 0. Strip any overlapping top-left header label pill or neighbor overhang inside the frame box
  if (box.labelMask) {
    const maskMaxLocalX = Math.min(cw - 1, Math.ceil(box.labelMask.maxX * sxScale) - rx0);
    const maskMaxLocalY = Math.min(ch - 1, Math.ceil(box.labelMask.maxY * syScale) - ry0);
    for (let y = 0; y <= maskMaxLocalY; y++) {
      for (let x = 0; x <= maskMaxLocalX; x++) {
        d[(y * cw + x) * 4 + 3] = 0;
      }
    }
  }
  if (box.excludeRects) {
    for (const rect of box.excludeRects) {
      const ex0 = Math.max(0, Math.floor(rect.minX * sxScale) - rx0);
      const ex1 = Math.min(cw - 1, Math.ceil(rect.maxX * sxScale) - rx0);
      const ey0 = Math.max(0, Math.floor(rect.minY * syScale) - ry0);
      const ey1 = Math.min(ch - 1, Math.ceil(rect.maxY * syScale) - ry0);
      for (let y = ey0; y <= ey1; y++) {
        for (let x = ex0; x <= ex1; x++) {
          d[(y * cw + x) * 4 + 3] = 0;
        }
      }
    }
  }

  // 1. Edge-seeded BFS flood fill removing exterior checkerboard (or portrait navy card bg)
  const visited = new Uint8Array(total);
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;

  const matchesExteriorBg = (r: number, g: number, b: number) =>
    box.isPortrait ? isPortraitCardBg(r, g, b) : isCheckerBgPixel(r, g, b);

  const tryEnqueue = (idx: number) => {
    if (visited[idx]) return;
    const p = idx * 4;
    if (d[p + 3] === 0 || matchesExteriorBg(d[p], d[p + 1], d[p + 2])) {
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

  // 2. Clear enclosed checkerboard pockets (between legs, under arms, inside chain loops)
  if (!box.isPortrait) {
    const pocketVisited = new Uint8Array(total);
    const compQueue = new Int32Array(total);
    const compPixels: number[] = [];

    for (let i = 0; i < total; i++) {
      if (visited[i] || pocketVisited[i] || d[i * 4 + 3] === 0) continue;
      const p0 = i * 4;
      if (!isPocketCheckerPixel(d[p0], d[p0 + 1], d[p0 + 2])) continue;

      let cHead = 0;
      let cTail = 0;
      compPixels.length = 0;
      pocketVisited[i] = 1;
      compQueue[cTail++] = i;
      let hasDarkTile = false;
      let hasLightTile = false;

      while (cHead < cTail) {
        const cur = compQueue[cHead++];
        compPixels.push(cur);
        const cp = cur * 4;
        if (d[cp] < 98) hasDarkTile = true;
        else hasLightTile = true;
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
          if (isPocketCheckerPixel(d[np], d[np + 1], d[np + 2])) {
            pocketVisited[nb] = 1;
            compQueue[cTail++] = nb;
          }
        }
      }

      if (compPixels.length >= 25 || (compPixels.length >= 10 && hasDarkTile && hasLightTile)) {
        for (const idx of compPixels) {
          d[idx * 4 + 3] = 0;
        }
      }
    }
  }

  // 3. 2-pass border anti-aliasing & gray halo decontamination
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
      const maxC = Math.max(r, g, b);
      const minC = Math.min(r, g, b);

      if (box.isPortrait) {
        if (r <= 90 && g <= 90 && b <= 135 && b - Math.max(r, g) >= 8) {
          d[p + 3] = 0;
          decontaminated[idx] = 1;
        }
      } else if (maxC - minC <= 13 && r >= 68 && r <= 134) {
        d[p + 3] = Math.round(d[p + 3] * 0.32);
        decontaminated[idx] = 1;
      }
    }
  }

  ctx.putImageData(imgData, 0, 0);
  return cellCanvas;
}

function bakeIsolatedFrame(
  srcCanvas: HTMLCanvasElement,
  sx: number,
  sy: number,
  sw: number,
  sh: number,
  anchorX: number,
  scale: number
): KratosFrame {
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
  anchorCapLocalX?: number,
  colStart = 0,
  colEnd?: number
): KratosFrame | null {
  const cw = canvas.width;
  const ch = canvas.height;
  const ctx = canvas.getContext('2d')!;
  const d = ctx.getImageData(0, 0, cw, ch).data;

  const c0 = Math.max(0, colStart);
  const c1 = Math.min(cw - 1, colEnd ?? cw - 1);

  let minX = cw;
  let maxX = -1;
  let minY = ch;
  let maxY = -1;

  for (let y = 0; y < ch; y++) {
    for (let x = c0; x <= c1; x++) {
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
    let bodyWeightedX = 0;
    let bodyWeight = 0;
    let fallbackWeightedX = 0;
    let fallbackWeight = 0;

    for (let x = sx; x <= anchorEndX; x++) {
      let bodyCols = 0;
      let allCols = 0;
      for (let y = bandTop; y <= bandBot; y++) {
        const p = (y * cw + x) * 4;
        if (d[p + 3] <= 45) continue;
        allCols++;
        const r = d[p];
        const g = d[p + 1];
        const b = d[p + 2];
        // Ignore bright fiery slash trails when centering Kratos's torso & legs
        const isFieryArc = r > 205 && r - b > 65 && g > 85;
        if (!isFieryArc) {
          bodyCols++;
        }
      }
      const bw = bodyCols * bodyCols;
      bodyWeightedX += (x - sx) * bw;
      bodyWeight += bw;

      const fw = allCols * allCols;
      fallbackWeightedX += (x - sx) * fw;
      fallbackWeight += fw;
    }

    if (bodyWeight > 20) {
      anchorX = bodyWeightedX / bodyWeight;
    } else if (fallbackWeight > 0) {
      anchorX = fallbackWeightedX / fallbackWeight;
    }
  }

  return bakeIsolatedFrame(canvas, sx, sy, sw, sh, anchorX, scale);
}

function sampleSequence(
  frames: KratosFrame[],
  f: number,
  ticksPerFrame: number,
  pingPong = false
): { frameA: KratosFrame | null; frameB: KratosFrame | null; blend: number } {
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
  const blend = frac > 0.58 ? (frac - 0.58) / 0.42 : 0;
  return {
    frameA: seq[idx],
    frameB: seq[nextIdx],
    blend,
  };
}

export class KratosSpriteBank {
  public ready = false;
  private loadingStarted = false;

  public portrait: KratosFrame | null = null;
  public idle: KratosFrame[] = [];
  public walk: KratosFrame[] = [];
  public run: KratosFrame[] = [];
  public jump: KratosFrame[] = [];
  public fall: KratosFrame[] = [];
  public dodge: KratosFrame[] = [];

  public basicAttack: KratosFrame[] = [];
  public heavyAttack: KratosFrame[] = [];
  public chainSpearThrow: KratosFrame | null = null;
  public chainSpearCast: KratosFrame | null = null;
  public chainSpearBlade: KratosFrame | null = null;

  public spartanRush: KratosFrame[] = [];
  public groundSlam: KratosFrame[] = [];
  public spinningBlades: KratosFrame[] = [];
  public counterModes: KratosFrame[] = [];

  public hitReaction: KratosFrame[] = [];
  public knockdown: KratosFrame[] = [];
  public dizzy: KratosFrame[] = [];
  public defeated: KratosFrame | null = null;
  public victory: KratosFrame[] = [];

  // Atlas pixel-art FX sprites (EFFECTS EXTRAS row)
  public fxSlashArc: KratosFrame | null = null;
  public fxSpark: KratosFrame | null = null;
  public fxFireRing: KratosFrame | null = null;
  public fxFireWave: KratosFrame | null = null;
  public fxDust: KratosFrame | null = null;
  public fxGroundBurst: KratosFrame | null = null;
  public fxHitBurst: KratosFrame | null = null;

  public async loadAll(): Promise<void> {
    if (this.loadingStarted) return;
    this.loadingStarted = true;

    try {
      const img = await loadImage(KRATOS_SHEET_URL);
      const sxScale = img.naturalWidth / BASE_SHEET_W;

      // Calibrate scale directly from IDLE frame 0 standing height (strictly below y=35 header pill)
      const idle0Box: FrameBox = { x0: 274, x1: 356, y0: 36, y1: 138 };
      const idle0Clean = cleanSpriteBox(img, idle0Box);
      const rawIdle = buildFrameFromBox(idle0Clean, true, 1);
      const calibratedScale =
        rawIdle && rawIdle.sh > 0 ? TARGET_STANDING_HEIGHT / rawIdle.sh : 2.26;

      const extract = (box: FrameBox, customScale = calibratedScale): KratosFrame | null => {
        const cleaned = cleanSpriteBox(img, box);
        const capLocalX =
          box.anchorMaxX !== undefined
            ? Math.floor((box.anchorMaxX - box.x0) * sxScale)
            : undefined;
        return buildFrameFromBox(cleaned, box.bodyAnchored ?? true, customScale, capLocalX);
      };

      const extractList = (boxes: FrameBox[]): KratosFrame[] =>
        boxes.map((b) => extract(b)).filter((f): f is KratosFrame => f !== null);

      // Dedicated Character Select Portrait (top-left showcase card, strictly above y=234 divider)
      this.portrait = extract({
        x0: 14,
        x1: 246,
        y0: 12,
        y1: 232,
        bodyAnchored: false,
        isPortrait: true,
      });

      // Row 1: IDLE (4), ANDAR (5), CORRER (5)
      this.idle = [
        buildFrameFromBox(idle0Clean, true, calibratedScale),
        extract({ x0: 360, x1: 440, y0: 36, y1: 138 }),
        extract({ x0: 444, x1: 523, y0: 36, y1: 138 }),
        extract({ x0: 527, x1: 605, y0: 36, y1: 138 }),
      ].filter((f): f is KratosFrame => f !== null);

      this.walk = extractList([
        { x0: 634, x1: 693, y0: 36, y1: 138 },
        { x0: 707, x1: 757, y0: 36, y1: 138 },
        { x0: 774, x1: 822, y0: 36, y1: 138 },
        { x0: 836, x1: 894, y0: 36, y1: 138 },
        { x0: 906, x1: 963, y0: 36, y1: 138 },
      ]);

      this.run = extractList([
        {
          x0: 996,
          x1: 1076,
          y0: 36,
          y1: 138,
          excludeRects: [{ minX: 1070, maxX: 1076, minY: 97, maxY: 114 }],
        },
        {
          x0: 1072,
          x1: 1146,
          y0: 36,
          y1: 138,
          excludeRects: [
            { minX: 1072, maxX: 1076, minY: 60, maxY: 96 },
            { minX: 1137, maxX: 1146, minY: 115, maxY: 138 },
          ],
        },
        {
          x0: 1139,
          x1: 1218,
          y0: 36,
          y1: 138,
          excludeRects: [
            { minX: 1139, maxX: 1146, minY: 60, maxY: 114 },
            { minX: 1213, maxX: 1218, minY: 97, maxY: 114 },
            { minX: 1206, maxX: 1218, minY: 115, maxY: 138 },
          ],
        },
        {
          x0: 1206,
          x1: 1281,
          y0: 36,
          y1: 138,
          excludeRects: [
            { minX: 1206, maxX: 1218, minY: 60, maxY: 96 },
            { minX: 1277, maxX: 1281, minY: 97, maxY: 114 },
            { minX: 1270, maxX: 1281, minY: 115, maxY: 138 },
          ],
        },
        {
          x0: 1270,
          x1: 1353,
          y0: 36,
          y1: 138,
          excludeRects: [{ minX: 1270, maxX: 1281, minY: 60, maxY: 96 }],
        },
      ]);

      // Row 2: PULO (4), QUEDA (4), ESQUIVA (4) — header pills end at y=180
      this.jump = extractList([
        { x0: 270, x1: 334, y0: 181, y1: 277 },
        { x0: 343, x1: 410, y0: 162, y1: 277, labelMask: { maxX: 344, maxY: 181 } },
        { x0: 413, x1: 500, y0: 162, y1: 277 },
        { x0: 503, x1: 590, y0: 162, y1: 277 },
      ]);

      this.fall = extractList([
        { x0: 640, x1: 706, y0: 181, y1: 277 },
        { x0: 716, x1: 794, y0: 181, y1: 277 },
        { x0: 806, x1: 876, y0: 181, y1: 277 },
        { x0: 884, x1: 956, y0: 181, y1: 277 },
      ]);

      this.dodge = extractList([
        { x0: 992, x1: 1082, y0: 181, y1: 277 },
        { x0: 1084, x1: 1188, y0: 181, y1: 277 },
        { x0: 1190, x1: 1263, y0: 181, y1: 277 },
        { x0: 1264, x1: 1346, y0: 181, y1: 277 },
      ]);

      // Row 3: ATAQUE BÁSICO (4), ATAQUE PESADO (4), CHAIN SPEAR
      this.basicAttack = extractList([
        {
          x0: 27,
          x1: 137,
          y0: 318,
          y1: 409,
          excludeRects: [{ minX: 132, maxX: 137, minY: 370, maxY: 409 }],
        },
        {
          x0: 131,
          x1: 214,
          y0: 318,
          y1: 409,
          excludeRects: [{ minX: 131, maxX: 138, minY: 318, maxY: 360 }],
        },
        { x0: 215, x1: 323, y0: 318, y1: 409 },
        { x0: 324, x1: 490, y0: 318, y1: 409, anchorMaxX: 418 },
      ]);

      this.heavyAttack = extractList([
        { x0: 526, x1: 594, y0: 318, y1: 410 },
        { x0: 606, x1: 695, y0: 308, y1: 410, labelMask: { maxX: 648, maxY: 318 } },
        { x0: 696, x1: 807, y0: 310, y1: 410 },
        { x0: 808, x1: 909, y0: 318, y1: 410 },
      ]);

      // Chain Spear throw startup & outstretched cast + flaming blade tip
      this.chainSpearThrow = extract({
        x0: 932,
        x1: 1020,
        y0: 318,
        y1: 409,
      });
      const spearCastBox: FrameBox = { x0: 1200, x1: 1356, y0: 318, y1: 409 };
      const spearClean = cleanSpriteBox(img, spearCastBox);
      const castEndLocal = Math.floor((1286 - spearCastBox.x0) * sxScale);
      const bladeStartLocal = Math.floor((1288 - spearCastBox.x0) * sxScale);
      this.chainSpearCast = buildFrameFromBox(
        spearClean,
        true,
        calibratedScale,
        undefined,
        0,
        castEndLocal
      );
      this.chainSpearBlade = buildFrameFromBox(
        spearClean,
        false,
        calibratedScale,
        undefined,
        bladeStartLocal,
        spearClean.width - 1
      );

      // Row 4: SPARTAN RUSH (3), GROUND SLAM (3), SPINNING BLADES (3), TELEPORT/DASH/COUNTER (4)
      this.spartanRush = extractList([
        { x0: 20, x1: 91, y0: 451, y1: 536 },
        { x0: 92, x1: 228, y0: 451, y1: 536, anchorMaxX: 192 },
        { x0: 232, x1: 317, y0: 436, y1: 536, labelMask: { maxX: 317, maxY: 451 } },
      ]);

      this.groundSlam = extractList([
        { x0: 339, x1: 392, y0: 451, y1: 536 },
        { x0: 394, x1: 478, y0: 451, y1: 536 },
        { x0: 479, x1: 566, y0: 451, y1: 536 },
      ]);

      this.spinningBlades = extractList([
        { x0: 568, x1: 674, y0: 451, y1: 536 },
        { x0: 675, x1: 774, y0: 451, y1: 536 },
        { x0: 775, x1: 880, y0: 451, y1: 536 },
      ]);

      this.counterModes = extractList([
        { x0: 1008, x1: 1084, y0: 451, y1: 536 },
        { x0: 1085, x1: 1172, y0: 451, y1: 536 },
        { x0: 1174, x1: 1249, y0: 451, y1: 536 },
        { x0: 1251, x1: 1357, y0: 451, y1: 536 },
      ]);

      // Row 5: HIT REACTION (5), KNOCKDOWN (4), STUNNED / DIZZY (2) + DEFEATED (1)
      this.hitReaction = extractList([
        { x0: 41, x1: 107, y0: 575, y1: 639 },
        { x0: 149, x1: 210, y0: 575, y1: 639 },
        { x0: 259, x1: 323, y0: 575, y1: 639 },
        { x0: 352, x1: 415, y0: 575, y1: 639 },
        { x0: 442, x1: 566, y0: 575, y1: 639, anchorMaxX: 505 },
      ]);

      this.knockdown = extractList([
        { x0: 702, x1: 783, y0: 575, y1: 639, bodyAnchored: false },
        {
          x0: 798,
          x1: 906,
          y0: 558,
          y1: 639,
          labelMask: { maxX: 810, maxY: 576 },
          excludeRects: [{ minX: 886, maxX: 906, minY: 604, maxY: 639 }],
          bodyAnchored: false,
        },
        { x0: 894, x1: 980, y0: 604, y1: 639, bodyAnchored: false },
        { x0: 991, x1: 1052, y0: 575, y1: 639 },
      ]);

      this.dizzy = extractList([
        { x0: 1101, x1: 1176, y0: 575, y1: 639 },
        { x0: 1177, x1: 1249, y0: 575, y1: 639 },
      ]);

      this.defeated = extract({
        x0: 1252,
        x1: 1353,
        y0: 575,
        y1: 639,
        bodyAnchored: false,
      });

      // Row 6: VICTORY (3) + WINNING POSE (2) + EFFECTS EXTRAS (7)
      this.victory = extractList([
        { x0: 33, x1: 93, y0: 679, y1: 755 },
        { x0: 128, x1: 195, y0: 655, y1: 755 },
        { x0: 207, x1: 310, y0: 655, y1: 755 },
        { x0: 353, x1: 422, y0: 679, y1: 755 },
        { x0: 429, x1: 526, y0: 656, y1: 755, labelMask: { maxX: 465, maxY: 679 } },
      ]);

      this.fxSlashArc = extract({ x0: 555, x1: 636, y0: 679, y1: 755, bodyAnchored: false });
      this.fxSpark = extract({ x0: 690, x1: 750, y0: 679, y1: 755, bodyAnchored: false });
      this.fxFireRing = extract({ x0: 753, x1: 825, y0: 679, y1: 755, bodyAnchored: false });
      this.fxFireWave = extract({ x0: 830, x1: 896, y0: 679, y1: 755, bodyAnchored: false });
      this.fxDust = extract({ x0: 906, x1: 962, y0: 679, y1: 755, bodyAnchored: false });
      this.fxGroundBurst = extract({ x0: 972, x1: 1028, y0: 679, y1: 755, bodyAnchored: false });
      this.fxHitBurst = extract({ x0: 1032, x1: 1093, y0: 679, y1: 755, bodyAnchored: false });

      this.ready = this.idle.length > 0;
    } catch (err) {
      console.error('Failed to load Kratos sprite sheet:', err);
    }
  }

  private resolveAnimation(fighter: Fighter): ResolvedKratosAnim {
    const state: FighterState = fighter.state;
    const f = fighter.stateFrame;
    const baseIdle = this.idle[0] ?? null;

    switch (state) {
      case 'IDLE': {
        const s = sampleSequence(this.idle, f, 7.5, true);
        return { ...s, yOffset: 0, anchorCenterY: false };
      }

      case 'WALK_FWD': {
        const s = sampleSequence(this.walk, f, 5.2, false);
        return { ...s, yOffset: 0, anchorCenterY: false };
      }

      case 'WALK_BACK': {
        const rev = [...this.walk].reverse();
        const s = sampleSequence(rev, f, 5.6, false);
        return { ...s, yOffset: 0, anchorCenterY: false };
      }

      case 'DASH_FWD': {
        const s = sampleSequence(this.run, f, 3.2, false);
        return { ...s, yOffset: 0, anchorCenterY: false };
      }

      case 'DASH_BACK':
      case 'DODGE_FWD':
      case 'DODGE_BACK': {
        const s = sampleSequence(this.dodge, f, 3.2, false);
        return { ...s, yOffset: 0, anchorCenterY: false };
      }

      case 'CROUCH':
        return {
          frameA: this.fall[1] ?? this.fall[2] ?? baseIdle,
          yOffset: 0,
          anchorCenterY: false,
        };

      case 'JUMP': {
        if (fighter.vy < -8) {
          return {
            frameA: this.jump[0] ?? baseIdle,
            frameB: this.jump[1] ?? null,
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
          frameA: this.fall[0] ?? this.jump[3] ?? baseIdle,
          frameB: this.fall[1] ?? null,
          blend: Math.max(0, Math.min(0.65, (fighter.vy - 3) / 10)),
          yOffset: 0,
          anchorCenterY: false,
        };
      }

      case 'BLOCK_STAND':
        return {
          frameA: this.counterModes[2] ?? this.heavyAttack[0] ?? baseIdle,
          yOffset: 0,
          anchorCenterY: false,
        };

      case 'BLOCK_CROUCH':
        return {
          frameA: this.fall[2] ?? this.counterModes[2] ?? baseIdle,
          yOffset: 0,
          anchorCenterY: false,
        };

      case 'PUNCH': {
        const idx = f < 3 ? 0 : f < 6 ? 1 : f < 13 ? 3 : 2;
        const nextIdx = f < 3 ? 1 : f < 6 ? 3 : null;
        return {
          frameA: this.basicAttack[idx] ?? baseIdle,
          frameB: nextIdx !== null ? this.basicAttack[nextIdx] ?? null : null,
          blend: f === 2 || f === 5 ? 0.45 : 0,
          yOffset: 0,
          anchorCenterY: false,
        };
      }

      case 'LOW_SLASH': {
        const idx = f < 3 ? 2 : f < 12 ? 1 : 2;
        return {
          frameA: this.basicAttack[idx] ?? baseIdle,
          frameB: f === 2 ? this.basicAttack[1] ?? null : null,
          blend: f === 2 ? 0.45 : 0,
          yOffset: 0,
          anchorCenterY: false,
        };
      }

      case 'KICK':
      case 'HEAVY_PUNCH': {
        const idx = f < 3 ? 0 : f < 7 ? 1 : 2;
        return {
          frameA: this.heavyAttack[idx] ?? baseIdle,
          frameB: f === 2 || f === 6 ? this.heavyAttack[idx + 1] ?? null : null,
          blend: f === 2 || f === 6 ? 0.45 : 0,
          yOffset: 0,
          anchorCenterY: false,
        };
      }

      case 'UPPERCUT': {
        const idx = f < 3 ? 0 : f < 6 ? 1 : 2;
        return {
          frameA: this.heavyAttack[idx] ?? this.spartanRush[2] ?? baseIdle,
          frameB: f === 5 ? this.spartanRush[2] ?? null : null,
          blend: f === 5 ? 0.45 : 0,
          yOffset: 0,
          anchorCenterY: false,
        };
      }

      case 'SWEEP':
      case 'LOW_KICK':
      case 'HEAVY_KICK': {
        const idx = f < 3 ? 2 : 3;
        return {
          frameA: this.heavyAttack[idx] ?? this.basicAttack[1] ?? baseIdle,
          frameB: f === 2 ? this.heavyAttack[3] ?? null : null,
          blend: f === 2 ? 0.45 : 0,
          yOffset: 0,
          anchorCenterY: false,
        };
      }

      case 'AIR_PUNCH':
      case 'AIR_KICK': {
        const idx = f < 3 ? 1 : f < 7 ? 2 : 3;
        return {
          frameA: this.jump[idx] ?? this.heavyAttack[2] ?? baseIdle,
          frameB: f === 2 ? this.jump[2] ?? null : null,
          blend: f === 2 ? 0.45 : 0,
          yOffset: 0,
          anchorCenterY: false,
        };
      }

      case 'SPECIAL':
        if (f < 4) {
          return {
            frameA: this.chainSpearThrow ?? this.basicAttack[0] ?? baseIdle,
            frameB: f === 3 ? this.chainSpearCast ?? null : null,
            blend: f === 3 ? 0.45 : 0,
            yOffset: 0,
            anchorCenterY: false,
          };
        }
        return {
          frameA: this.chainSpearCast ?? this.chainSpearThrow ?? baseIdle,
          yOffset: 0,
          anchorCenterY: false,
        };

      case 'SPARTAN_RUSH':
      case 'CHARGE_SLASH':
      case 'DRAGON_FIST': {
        const idx = f < 4 ? 0 : f < 13 ? 1 : 2;
        return {
          frameA: this.spartanRush[idx] ?? this.run[2] ?? baseIdle,
          frameB: idx < 2 ? this.spartanRush[idx + 1] ?? null : null,
          blend: f === 3 || f === 12 ? 0.45 : 0,
          yOffset: 0,
          anchorCenterY: false,
        };
      }

      case 'GROUND_SLAM': {
        if (f < 5) {
          return {
            frameA: this.groundSlam[0] ?? this.jump[2] ?? baseIdle,
            frameB: f === 4 ? this.groundSlam[1] ?? null : null,
            blend: f === 4 ? 0.45 : 0,
            yOffset: -Math.sin((f / 5) * Math.PI) * 18,
            anchorCenterY: false,
          };
        }
        if (f < 16) {
          return {
            frameA: this.groundSlam[1] ?? this.groundSlam[2] ?? baseIdle,
            yOffset: 0,
            anchorCenterY: false,
          };
        }
        return {
          frameA: this.groundSlam[2] ?? this.groundSlam[1] ?? baseIdle,
          yOffset: 0,
          anchorCenterY: false,
        };
      }

      case 'SPIN_SLASH': {
        if (f < 2) return { frameA: this.fall[1] ?? baseIdle, yOffset: 0, anchorCenterY: false };
        const s = sampleSequence(this.spinningBlades, f - 2, 3.2, false);
        return {
          ...s,
          yOffset: 0,
          anchorCenterY: false,
          flipOverride: Math.floor((f - 2) / 5) % 2 === 1 ? -1 : 1,
        };
      }

      case 'SPARTAN_ROAR': {
        const idx = f < 4 ? 2 : 3;
        return {
          frameA: this.counterModes[idx] ?? this.victory[2] ?? baseIdle,
          frameB: f === 3 ? this.counterModes[3] ?? null : null,
          blend: f === 3 ? 0.5 : 0,
          yOffset: 0,
          anchorCenterY: false,
        };
      }

      case 'HITSTUN':
      case 'STUN_PULLED': {
        const idx =
          fighter.lastHitHeight === 'low'
            ? 1
            : f < 5
              ? 0
              : f < 10
                ? 2
                : 3;
        return {
          frameA: this.hitReaction[idx] ?? this.hitReaction[0] ?? baseIdle,
          yOffset: 0,
          anchorCenterY: false,
        };
      }

      case 'FROZEN':
        return { frameA: this.hitReaction[0] ?? baseIdle, yOffset: 0, anchorCenterY: false };

      case 'LAUNCHED':
        return {
          frameA: this.hitReaction[4] ?? this.knockdown[0] ?? baseIdle,
          yOffset: -60,
          anchorCenterY: true,
        };

      case 'KNOCKDOWN':
        return {
          frameA: this.knockdown[f < 8 ? 1 : 2] ?? this.knockdown[0] ?? baseIdle,
          yOffset: 0,
          anchorCenterY: false,
        };

      case 'GROUNDED':
        return {
          frameA: this.knockdown[2] ?? this.knockdown[0] ?? baseIdle,
          yOffset: 0,
          anchorCenterY: false,
        };

      case 'DEFEATED':
        return {
          frameA: this.defeated ?? this.knockdown[2] ?? baseIdle,
          yOffset: 0,
          anchorCenterY: false,
        };

      case 'WAKEUP': {
        const frameA =
          f < 6
            ? this.knockdown[3] ?? this.fall[2]
            : f < 12
              ? this.fall[3] ?? this.fall[2]
              : baseIdle;
        return {
          frameA: frameA ?? baseIdle,
          yOffset: 0,
          anchorCenterY: false,
        };
      }

      case 'DIZZY': {
        const s = sampleSequence(this.dizzy, f, 12, false);
        return { ...s, yOffset: 0, anchorCenterY: false };
      }

      case 'VICTORY': {
        const s = sampleSequence(this.victory, f, 15, true);
        return { ...s, yOffset: 0, anchorCenterY: false };
      }

      case 'FATALITY_EXEC': {
        const p = fighter.fatalityPhase;
        if (p < 26) {
          return { frameA: this.chainSpearCast ?? baseIdle, yOffset: 0, anchorCenterY: false };
        }
        if (p < 48) {
          const s = sampleSequence(this.spartanRush, p - 26, 5, false);
          return { ...s, yOffset: 0, anchorCenterY: false };
        }
        if (p < 86) {
          const idx = p < 62 ? 1 : 2;
          return { frameA: this.groundSlam[idx] ?? this.spinningBlades[0] ?? baseIdle, yOffset: 0, anchorCenterY: false };
        }
        if (p < 120) {
          return { frameA: this.counterModes[3] ?? this.victory[2] ?? baseIdle, yOffset: 0, anchorCenterY: false };
        }
        return {
          frameA: this.victory[2] ?? this.victory[this.victory.length - 1] ?? baseIdle,
          yOffset: 0,
          anchorCenterY: false,
        };
      }

      case 'FATALITY_VICTIM':
        return {
          frameA: this.dizzy[0] ?? this.hitReaction[0] ?? baseIdle,
          yOffset: 0,
          anchorCenterY: false,
        };

      default:
        return { frameA: baseIdle, yOffset: 0, anchorCenterY: false };
    }
  }

  private drawSingleFrame(
    ctx: CanvasRenderingContext2D,
    frame: KratosFrame,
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
    fx: KratosFrame | null,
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

  private drawBladeTrailArc(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    facing: 1 | -1,
    state: FighterState,
    frame: number
  ): void {
    const isSlash =
      (state === 'PUNCH' && frame >= 3 && frame <= 11) ||
      (state === 'LOW_SLASH' && frame >= 2 && frame <= 11) ||
      (state === 'UPPERCUT' && frame >= 3 && frame <= 13) ||
      (state === 'AIR_PUNCH' && frame >= 2 && frame <= 11) ||
      (state === 'AIR_KICK' && frame >= 2 && frame <= 11) ||
      (state === 'SPIN_SLASH' && frame >= 2 && frame <= 19) ||
      (state === 'SPARTAN_RUSH' && frame >= 13 && frame <= 20);

    if (!isSlash) return;

    if (state === 'SPIN_SLASH') {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(facing, 1);
      ctx.globalCompositeOperation = 'lighter';
      const rot = frame * 0.62;
      for (let i = 0; i < 2; i++) {
        const a0 = rot + i * Math.PI;
        ctx.strokeStyle = 'rgba(239, 68, 68, 0.45)';
        ctx.lineWidth = 14;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.ellipse(0, -104, 122, 30, 0, a0, a0 + Math.PI * 0.78);
        ctx.stroke();

        ctx.strokeStyle = 'rgba(249, 115, 22, 0.72)';
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.ellipse(0, -104, 122, 30, 0, a0 + 0.08, a0 + Math.PI * 0.7);
        ctx.stroke();

        ctx.strokeStyle = 'rgba(254, 240, 138, 0.85)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(0, -104, 122, 30, 0, a0 + 0.16, a0 + Math.PI * 0.62);
        ctx.stroke();
      }
      ctx.restore();
      return;
    }

    const alpha =
      state === 'UPPERCUT'
        ? Math.max(0, 1 - (frame - 3) / 10)
        : state === 'SPARTAN_RUSH'
          ? Math.max(0, 1 - (frame - 13) / 7)
          : Math.max(0, 1 - (frame - 2) / 9);

    if (this.fxSlashArc) {
      this.drawEffectOverlay(
        ctx,
        this.fxSlashArc,
        x + facing * 54,
        y - (state === 'LOW_SLASH' ? 76 : state === 'UPPERCUT' ? 124 : 102),
        facing,
        1.15,
        alpha * 0.62,
        false,
        true,
        state === 'UPPERCUT' ? -0.45 : state === 'LOW_SLASH' ? 0.25 : 0
      );
    }

    ctx.save();
    ctx.translate(x, y);
    ctx.scale(facing, 1);
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';
    ctx.beginPath();

    if (state === 'UPPERCUT') {
      ctx.arc(28, -114, 78, -Math.PI * 0.58, Math.PI * 0.25);
    } else if (state === 'LOW_SLASH') {
      ctx.arc(38, -76, 76, -Math.PI * 0.14, Math.PI * 0.28);
    } else if (state === 'AIR_PUNCH' || state === 'AIR_KICK') {
      ctx.arc(24, -84, 76, -Math.PI * 0.44, Math.PI * 0.34);
    } else {
      ctx.arc(34, -108, 82, -Math.PI * 0.28, Math.PI * 0.26);
    }

    ctx.globalAlpha = alpha * 0.38;
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 14;
    ctx.stroke();

    ctx.globalAlpha = alpha * 0.72;
    ctx.strokeStyle = '#f97316';
    ctx.lineWidth = 7;
    ctx.stroke();

    ctx.globalAlpha = alpha * 0.85;
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();
  }

  private drawFloatingEmbers(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    tick: number,
    count: number,
    spreadX: number,
    minY: number,
    maxY: number,
    speed = 1.4
  ): void {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < count; i++) {
      const seed = i * 47.3;
      const life = ((tick * speed + seed) % 36) / 36;
      const ex = x + Math.sin(seed + life * 4.5) * spreadX;
      const ey = y - minY - life * (maxY - minY);
      const alpha = Math.sin(life * Math.PI) * 0.85;
      const r = 1.6 + (1 - life) * 2.2;
      ctx.fillStyle =
        i % 3 === 0
          ? `rgba(254, 240, 138, ${alpha})`
          : i % 3 === 1
            ? `rgba(249, 115, 22, ${alpha})`
            : `rgba(239, 68, 68, ${alpha * 0.9})`;
      ctx.beginPath();
      ctx.arc(ex, ey, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  public drawKratos(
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

    const effectiveFacing: 1 | -1 =
      resolved.flipOverride === -1
        ? fighter.facing === 1
          ? -1
          : 1
        : fighter.facing;

    const drawX = fighter.x + motion.offsetX * fighter.facing;
    const drawY = fighter.y + resolved.yOffset + motion.offsetY;

    // 1. Ground contact shadow
    const distFromGround = Math.max(0, GROUND_Y - fighter.y);
    const shadowScale = Math.max(0.35, 1 - distFromGround / 300);
    ctx.save();
    ctx.fillStyle = 'rgba(0, 0, 0, 0.58)';
    ctx.beginPath();
    ctx.ellipse(fighter.x, GROUND_Y + 6, 48 * shadowScale, 11 * shadowScale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 2. Spartan Rage fiery aura, speed streaks, & magma impact shockwave
    const isFieryState =
      fighter.state === 'SPARTAN_ROAR' ||
      fighter.state === 'GROUND_SLAM' ||
      fighter.state === 'SPARTAN_RUSH' ||
      fighter.state === 'SPIN_SLASH' ||
      fighter.state === 'VICTORY' ||
      fighter.state === 'FATALITY_EXEC' ||
      fighter.wavedashChain > 0;

    if (isFieryState) {
      const auraR =
        fighter.state === 'SPARTAN_ROAR'
          ? 128 + Math.sin(tick * 0.38) * 14
          : 102 + Math.sin(tick * 0.28) * 10;
      const aura = ctx.createRadialGradient(
        fighter.x,
        fighter.y - 100,
        12,
        fighter.x,
        fighter.y - 100,
        auraR
      );
      aura.addColorStop(0, 'rgba(249, 115, 22, 0.44)');
      aura.addColorStop(0.45, 'rgba(220, 38, 38, 0.24)');
      aura.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.save();
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(fighter.x, fighter.y - 100, auraR, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      if (fighter.state === 'SPARTAN_ROAR' && fighter.stateFrame >= 2 && fighter.stateFrame <= 18) {
        const roarT = (fighter.stateFrame - 2) / 16;
        if (this.fxFireRing) {
          this.drawEffectOverlay(
            ctx,
            this.fxFireRing,
            fighter.x,
            fighter.y - 102,
            fighter.facing,
            0.85 + roarT * 1.4,
            (1 - roarT) * 0.85,
            false,
            true
          );
        }
      }

      if (fighter.state === 'SPARTAN_RUSH' || fighter.state === 'DASH_FWD') {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        for (let i = 0; i < 4; i++) {
          const ly = fighter.y - 46 - i * 36;
          const lx = fighter.x - fighter.facing * (28 + (i % 2) * 18);
          const len = 62 + (i % 3) * 26;
          ctx.strokeStyle = i % 2 === 0 ? 'rgba(251, 146, 60, 0.65)' : 'rgba(239, 68, 68, 0.55)';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(lx, ly);
          ctx.lineTo(lx - fighter.facing * len, ly);
          ctx.stroke();
        }
        ctx.restore();
      }

      if (fighter.state === 'GROUND_SLAM' && fighter.stateFrame >= 6 && fighter.stateFrame <= 24) {
        const slamT = (fighter.stateFrame - 6) / 18;
        if (this.fxGroundBurst) {
          this.drawEffectOverlay(
            ctx,
            this.fxGroundBurst,
            fighter.x,
            GROUND_Y + 4,
            fighter.facing,
            1.15 + slamT * 0.45,
            (1 - slamT) * 0.85,
            true,
            true
          );
        }
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = `rgba(251, 146, 60, ${(1 - slamT) * 0.9})`;
        ctx.lineWidth = 6 * (1 - slamT) + 1;
        ctx.beginPath();
        ctx.ellipse(fighter.x, GROUND_Y + 2, 46 + slamT * 124, 14 + slamT * 24, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }

    // Dust puff on dashes / dodges / hard landing
    if (
      ((fighter.state === 'DASH_FWD' ||
        fighter.state === 'DASH_BACK' ||
        fighter.state === 'DODGE_FWD' ||
        fighter.state === 'DODGE_BACK') &&
        fighter.stateFrame < 7) ||
      fighter.landingSquash > 0.35
    ) {
      const t = fighter.landingSquash > 0.35 ? 1 - fighter.landingSquash : fighter.stateFrame / 7;
      this.drawEffectOverlay(
        ctx,
        this.fxDust,
        drawX - fighter.facing * (18 + t * 24),
        GROUND_Y + 4,
        fighter.facing,
        0.75 + t * 0.35,
        (1 - t) * 0.78,
        true,
        false
      );
    }

    // 3. Afterimages during Spartan Rush / Dash / Dodge / Attacks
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

    const invulnAlpha =
      fighter.invulnTimer > 0 && Math.floor(tick / 3) % 2 === 0 ? 0.62 : 1;

    // 4. Main Kratos sprite with smooth sub-frame cross-fade interpolation
    const blend = resolved.blend ?? 0;
    const primaryAlpha =
      resolved.frameB && blend > 0 ? invulnAlpha * (1 - blend * 0.65) : invulnAlpha;
    this.drawSingleFrame(
      ctx,
      frame,
      drawX,
      drawY,
      effectiveFacing,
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
        effectiveFacing,
        resolved.anchorCenterY,
        motion.scaleX,
        motion.scaleY,
        motion.tiltRad,
        invulnAlpha * blend,
        false
      );
    }

    if (fighter.state === 'SPARTAN_ROAR' || fighter.state === 'VICTORY') {
      const pulseAlpha =
        fighter.state === 'SPARTAN_ROAR'
          ? 0.22 + Math.sin(tick * 0.35) * 0.1
          : 0.1 + Math.sin(tick * 0.14) * 0.05;
      this.drawSingleFrame(
        ctx,
        frame,
        drawX,
        drawY,
        effectiveFacing,
        resolved.anchorCenterY,
        motion.scaleX,
        motion.scaleY,
        motion.tiltRad,
        pulseAlpha,
        true
      );
    }

    if (fighter.hitFlashTimer > 0) {
      this.drawSingleFrame(
        ctx,
        frame,
        drawX,
        drawY,
        effectiveFacing,
        resolved.anchorCenterY,
        motion.scaleX,
        motion.scaleY,
        motion.tiltRad,
        0.65,
        true
      );
    }

    // 5. Molten Blades of Chaos crescent slash trails
    this.drawBladeTrailArc(ctx, drawX, drawY, fighter.facing, fighter.state, fighter.stateFrame);

    // 6. Floating embers
    if (isFieryState) {
      this.drawFloatingEmbers(ctx, drawX, drawY, tick, 9, 46, 36, 210, 1.8);
    } else if (fighter.state === 'IDLE') {
      this.drawFloatingEmbers(ctx, drawX, drawY, tick, 3, 22, 118, 195, 0.9);
    }

    // 7. Spartan Guard fire shield arc on Block
    if (fighter.state === 'BLOCK_STAND' || fighter.state === 'BLOCK_CROUCH') {
      const shieldY = fighter.state === 'BLOCK_CROUCH' ? -60 : -100;
      ctx.save();
      ctx.translate(drawX, drawY);
      ctx.scale(fighter.facing, 1);
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = 'rgba(249, 115, 22, 0.72)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(22, shieldY, 38, -Math.PI * 0.42, Math.PI * 0.42);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(254, 240, 138, 0.6)';
      ctx.lineWidth = 1.8;
      ctx.stroke();
      ctx.restore();
    }

    // 8. Dizzy orbiting stars in Finish Him
    if (fighter.state === 'DIZZY') {
      ctx.save();
      ctx.translate(drawX, drawY);
      for (let i = 0; i < 3; i++) {
        const ang = tick * 0.11 + (i * Math.PI * 2) / 3;
        const sx = Math.cos(ang) * 26;
        const sy = -208 + Math.sin(ang) * 7;
        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        ctx.arc(sx, sy, 4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // 9. Frozen Ice Prism overlay when hit by Sub-Zero Ice Orb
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

  public drawChainSpearProjectile(
    ctx: CanvasRenderingContext2D,
    originX: number,
    originY: number,
    tipX: number,
    tipY: number,
    dir: 1 | -1
  ): boolean {
    if (!this.ready || !this.chainSpearBlade) return false;
    const blade = this.chainSpearBlade;

    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    const dx = tipX - originX;
    const dy = tipY - originY;
    const dist = Math.hypot(dx, dy);
    const waveAmp = Math.min(10, dist * 0.04) * Math.sin(dist * 0.045);

    const drawChainPath = () => {
      ctx.beginPath();
      ctx.moveTo(originX, originY);
      const steps = 12;
      for (let i = 1; i <= steps; i++) {
        const t = i / steps;
        const px = originX + dx * t;
        const py = originY + dy * t + Math.sin(t * Math.PI) * waveAmp;
        ctx.lineTo(px, py);
      }
    };

    ctx.strokeStyle = 'rgba(249, 115, 22, 0.62)';
    ctx.lineWidth = 8.5;
    drawChainPath();
    ctx.stroke();

    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 5;
    drawChainPath();
    ctx.stroke();

    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([7, 5]);
    drawChainPath();
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const blaze = ctx.createRadialGradient(tipX, tipY, 4, tipX, tipY, 44);
    blaze.addColorStop(0, 'rgba(254, 240, 138, 0.55)');
    blaze.addColorStop(0.5, 'rgba(249, 115, 22, 0.3)');
    blaze.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = blaze;
    ctx.beginPath();
    ctx.arc(tipX, tipY, 44, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    const dw = blade.sw * blade.scale;
    const dh = blade.sh * blade.scale;
    ctx.translate(tipX, tipY);
    ctx.scale(dir, 1);
    ctx.drawImage(
      blade.canvas,
      blade.sx,
      blade.sy,
      blade.sw,
      blade.sh,
      -dw * 0.55,
      -dh / 2,
      dw,
      dh
    );

    ctx.restore();
    return true;
  }

  public getIdlePreviewFrame(): KratosFrame | null {
    if (!this.ready) return null;
    return this.portrait ?? this.victory[2] ?? this.idle[0] ?? null;
  }
}
