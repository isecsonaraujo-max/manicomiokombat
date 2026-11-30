import { BloodDecal, StageId } from './types';

export const CANVAS_WIDTH = 1280;
export const CANVAS_HEIGHT = 720;
export const GROUND_Y = 590;
export const ARENA_LEFT = 85;
export const ARENA_RIGHT = 1195;

export interface StageMeta {
  id: StageId;
  label: string;
  subtitle: string;
  imageUrl: string;
  drawW: number;
  drawH: number;
  dy: number;
  maxPan: number;
}

export const STAGES: Record<StageId, StageMeta> = {
  dragon_temple: {
    id: 'dragon_temple',
    label: 'Templo do Dragão',
    subtitle: 'Stage 1',
    imageUrl: '/assets/aistudio/Gemini_Generated_Image_ux3a67ux3a67ux3a_b8bde9e5.jpeg',
    drawW: 1408,
    drawH: 786,
    dy: -46,
    maxPan: 58,
  },
  cairo_sanctuary: {
    id: 'cairo_sanctuary',
    label: 'Santuário do Cairo',
    subtitle: 'Stage 2',
    imageUrl: '/assets/aistudio/Gemini_Generated_Image_6d6yav6d6yav6d6y_207862ed.jpeg',
    drawW: 1368,
    drawH: 770,
    dy: -38,
    maxPan: 40,
  },
  tenkaichi_arena: {
    id: 'tenkaichi_arena',
    label: 'Torneio de Artes Marciais',
    subtitle: 'Stage 3',
    imageUrl: '/assets/aistudio/Gemini_Generated_Image_dr9m2dr9m2dr9m2d_fd4d74f0.jpeg',
    drawW: 1380,
    drawH: 776,
    dy: -20,
    maxPan: 46,
  },
};

interface FogLayer {
  x: number;
  y: number;
  w: number;
  h: number;
  speed: number;
  alpha: number;
}

interface AmbientParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  hue: 'orange' | 'gold' | 'violet' | 'sky';
}

export class TempleArena {
  private fogLayers: FogLayer[] = [];
  private ambientParticles: AmbientParticle[] = [];
  private stageImages: Record<StageId, HTMLImageElement | null> = {
    dragon_temple: null,
    cairo_sanctuary: null,
    tenkaichi_arena: null,
  };
  private cameraPanX = 0;

  constructor() {
    (Object.keys(STAGES) as StageId[]).forEach((id) => {
      const img = new Image();
      img.onload = () => {
        this.stageImages[id] = img;
      };
      img.src = STAGES[id].imageUrl;
    });

    for (let i = 0; i < 8; i++) {
      this.fogLayers.push({
        x: i * 240 - 120,
        y: GROUND_Y - 18 + (i % 3) * 14,
        w: 340 + (i % 4) * 80,
        h: 40 + (i % 3) * 10,
        speed: (i % 2 === 0 ? 1 : -1) * (0.24 + (i % 3) * 0.12),
        alpha: 0.06 + (i % 3) * 0.025,
      });
    }
  }

  public update(tick: number, stageId: StageId, focusX: number): void {
    const meta = STAGES[stageId];
    const normFocus = Math.max(-1, Math.min(1, (focusX - CANVAS_WIDTH / 2) / 480));
    const targetPan = normFocus * meta.maxPan;
    this.cameraPanX += (targetPan - this.cameraPanX) * 0.08;

    for (const fog of this.fogLayers) {
      fog.x += fog.speed;
      if (fog.speed > 0 && fog.x > CANVAS_WIDTH + 100) {
        fog.x = -fog.w - 60;
      } else if (fog.speed < 0 && fog.x + fog.w < -100) {
        fog.x = CANVAS_WIDTH + 60;
      }
    }

    if (tick % 4 === 0) {
      if (stageId === 'dragon_temple') {
        const braziers = [235, 595, 1135];
        const bx = braziers[Math.floor(Math.random() * braziers.length)];
        this.ambientParticles.push({
          x: bx - this.cameraPanX + (Math.random() - 0.5) * 32,
          y: GROUND_Y - 135 - Math.random() * 25,
          vx: (Math.random() - 0.5) * 0.8,
          vy: -1.1 - Math.random() * 1.4,
          life: 0,
          maxLife: 42 + Math.random() * 28,
          size: 1.6 + Math.random() * 2.2,
          hue: 'orange',
        });
      } else if (stageId === 'cairo_sanctuary') {
        this.ambientParticles.push({
          x: Math.random() * CANVAS_WIDTH,
          y: GROUND_Y - 25 - Math.random() * 240,
          vx: (Math.random() - 0.5) * 0.55,
          vy: -0.45 - Math.random() * 0.75,
          life: 0,
          maxLife: 50 + Math.random() * 30,
          size: 1.4 + Math.random() * 1.8,
          hue: Math.random() < 0.72 ? 'gold' : 'violet',
        });
      } else {
        this.ambientParticles.push({
          x: Math.random() * CANVAS_WIDTH,
          y: 120 + Math.random() * (GROUND_Y - 140),
          vx: 0.25 + Math.random() * 0.45,
          vy: (Math.random() - 0.5) * 0.3,
          life: 0,
          maxLife: 55 + Math.random() * 35,
          size: 1.2 + Math.random() * 1.6,
          hue: 'sky',
        });
      }
    }

    for (let i = this.ambientParticles.length - 1; i >= 0; i--) {
      const p = this.ambientParticles[i];
      p.x += p.vx + Math.sin((tick + i) * 0.12) * 0.25;
      p.y += p.vy;
      p.life++;
      if (p.life >= p.maxLife) {
        this.ambientParticles.splice(i, 1);
      }
    }
  }

  public drawBackground(
    ctx: CanvasRenderingContext2D,
    tick: number,
    fatalityDarkness: number,
    stageId: StageId
  ): void {
    const meta = STAGES[stageId];
    const img = this.stageImages[stageId];

    // Fallback backdrop while image loads
    ctx.fillStyle =
      stageId === 'tenkaichi_arena'
        ? '#38bdf8'
        : stageId === 'cairo_sanctuary'
          ? '#1e1b2e'
          : '#0d090c';
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    if (img && img.complete && img.naturalWidth > 0) {
      const clampedPan = Math.max(-meta.maxPan, Math.min(meta.maxPan, this.cameraPanX));
      const dx = Math.min(0, Math.max(CANVAS_WIDTH - meta.drawW, (CANVAS_WIDTH - meta.drawW) / 2 - clampedPan));
      const dy = meta.dy;

      ctx.save();
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, dx, dy, meta.drawW, meta.drawH);
      ctx.restore();

      const pulse = 0.5 + 0.5 * Math.sin(tick * 0.08);
      if (stageId === 'dragon_temple') {
        const emberGlow = ctx.createLinearGradient(0, GROUND_Y - 120, 0, CANVAS_HEIGHT);
        emberGlow.addColorStop(0, 'rgba(249, 115, 22, 0)');
        emberGlow.addColorStop(1, `rgba(234, 88, 12, ${0.08 + pulse * 0.06})`);
        ctx.fillStyle = emberGlow;
        ctx.fillRect(0, GROUND_Y - 120, CANVAS_WIDTH, CANVAS_HEIGHT - (GROUND_Y - 120));
      } else if (stageId === 'cairo_sanctuary') {
        const twilightGlow = ctx.createRadialGradient(
          CANVAS_WIDTH * 0.5,
          GROUND_Y - 220,
          40,
          CANVAS_WIDTH * 0.5,
          GROUND_Y - 220,
          520
        );
        twilightGlow.addColorStop(0, `rgba(251, 191, 36, ${0.05 + pulse * 0.04})`);
        twilightGlow.addColorStop(1, 'rgba(88, 28, 135, 0)');
        ctx.fillStyle = twilightGlow;
        ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
      }
    }

    // Subtle stage-specific ambient particles
    for (const p of this.ambientParticles) {
      const a = (1 - p.life / p.maxLife) * (1 - fatalityDarkness * 0.4);
      ctx.fillStyle =
        p.hue === 'orange'
          ? `rgba(251, 146, 60, ${a * 0.9})`
          : p.hue === 'gold'
            ? `rgba(253, 224, 71, ${a * 0.55})`
            : p.hue === 'violet'
              ? `rgba(192, 132, 252, ${a * 0.6})`
              : `rgba(255, 255, 255, ${a * 0.45})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }

    // Fatality Darkness Dimmer (dims arena behind fighters)
    if (fatalityDarkness > 0.01) {
      ctx.fillStyle = `rgba(3, 4, 10, ${0.72 * fatalityDarkness})`;
      ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    }
  }

  public drawDecals(ctx: CanvasRenderingContext2D, decals: BloodDecal[]): void {
    for (const d of decals) {
      ctx.fillStyle = `rgba(153, 27, 27, ${d.alpha})`;
      ctx.beginPath();
      ctx.ellipse(d.x, d.y, d.rx, d.ry, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  public drawForegroundFog(ctx: CanvasRenderingContext2D, stageId: StageId): void {
    if (stageId === 'tenkaichi_arena') return;

    const rgb =
      stageId === 'dragon_temple'
        ? '148, 120, 110'
        : '192, 160, 120';

    for (const fog of this.fogLayers) {
      const grad = ctx.createRadialGradient(
        fog.x + fog.w / 2,
        fog.y + fog.h / 2,
        10,
        fog.x + fog.w / 2,
        fog.y + fog.h / 2,
        fog.w / 2
      );
      grad.addColorStop(0, `rgba(${rgb}, ${fog.alpha})`);
      grad.addColorStop(1, `rgba(${rgb}, 0)`);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(fog.x + fog.w / 2, fog.y + fog.h / 2, fog.w / 2, fog.h / 2, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  public drawVignette(ctx: CanvasRenderingContext2D): void {
    const vig = ctx.createRadialGradient(
      CANVAS_WIDTH / 2,
      CANVAS_HEIGHT / 2,
      CANVAS_WIDTH * 0.4,
      CANVAS_WIDTH / 2,
      CANVAS_HEIGHT / 2,
      CANVAS_WIDTH * 0.76
    );
    vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
    vig.addColorStop(1, 'rgba(2, 4, 10, 0.42)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  }
}
