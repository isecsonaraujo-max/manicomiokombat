import { GROUND_Y } from './arena';
import { computeSpriteMotion } from './spriteMotion';
import { Fighter, Projectile } from './types';

export interface McRataoFrame {
  canvas: HTMLCanvasElement;
  sx: number;
  sy: number;
  sw: number;
  sh: number;
  anchorX: number; // relative to sx (horizontal center of MC Ratao's core body)
  anchorY: number; // relative to sy (feet / sole baseline)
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

const TARGET_STANDING_HEIGHT = 200;

const SHEET_SPECS: SheetSpec[] = [
  // Movimentação
  {
    key: 'idle',
    url: '/assets/mc_ratao/sheets/idle.png',
    frameCount: 3,
    cellW: 104,
    cellH: 105,
    anchorX: 57,
    anchorY: 105,
    refHeight: 105,
  },
  {
    key: 'walkFwd',
    url: '/assets/mc_ratao/sheets/walk_fwd.png',
    frameCount: 4,
    cellW: 104,
    cellH: 107,
    anchorX: 57,
    anchorY: 107,
    refHeight: 105,
  },
  {
    key: 'walkBack',
    url: '/assets/mc_ratao/sheets/walk_back.png',
    frameCount: 3,
    cellW: 108,
    cellH: 110,
    anchorX: 51,
    anchorY: 110,
    refHeight: 105,
  },
  {
    key: 'run',
    url: '/assets/mc_ratao/sheets/run.png',
    frameCount: 4,
    cellW: 134,
    cellH: 111,
    anchorX: 62,
    anchorY: 111,
    refHeight: 105,
  },
  {
    key: 'jump',
    url: '/assets/mc_ratao/sheets/jump.png',
    frameCount: 2,
    cellW: 102,
    cellH: 107,
    anchorX: 50,
    anchorY: 107,
    refHeight: 105,
  },
  {
    key: 'fall',
    url: '/assets/mc_ratao/sheets/fall.png',
    frameCount: 2,
    cellW: 115,
    cellH: 99,
    anchorX: 59,
    anchorY: 99,
    refHeight: 105,
  },
  {
    key: 'crouch',
    url: '/assets/mc_ratao/sheets/crouch.png',
    frameCount: 2,
    cellW: 115,
    cellH: 99,
    anchorX: 59,
    anchorY: 99,
    refHeight: 105,
  },
  {
    key: 'dodgeFwd',
    url: '/assets/mc_ratao/sheets/dodge_fwd.png',
    frameCount: 2,
    cellW: 128,
    cellH: 103,
    anchorX: 69,
    anchorY: 103,
    refHeight: 105,
  },
  {
    key: 'dodgeBack',
    url: '/assets/mc_ratao/sheets/dodge_back.png',
    frameCount: 2,
    cellW: 114,
    cellH: 109,
    anchorX: 66,
    anchorY: 109,
    refHeight: 105,
  },

  // Ataques básicos
  {
    key: 'punch',
    url: '/assets/mc_ratao/sheets/punch.png',
    frameCount: 3,
    cellW: 136,
    cellH: 111,
    anchorX: 58,
    anchorY: 111,
    refHeight: 105,
  },
  {
    key: 'kick',
    url: '/assets/mc_ratao/sheets/kick.png',
    frameCount: 2,
    cellW: 129,
    cellH: 111,
    anchorX: 57,
    anchorY: 111,
    refHeight: 105,
  },
  {
    key: 'heavyKick',
    url: '/assets/mc_ratao/sheets/heavy_kick.png',
    frameCount: 2,
    cellW: 153,
    cellH: 110,
    anchorX: 61,
    anchorY: 110,
    refHeight: 105,
  },
  {
    key: 'uppercut',
    url: '/assets/mc_ratao/sheets/uppercut.png',
    frameCount: 2,
    cellW: 122,
    cellH: 122,
    anchorX: 66,
    anchorY: 122,
    refHeight: 105,
  },
  {
    key: 'sweep',
    url: '/assets/mc_ratao/sheets/sweep.png',
    frameCount: 2,
    cellW: 153,
    cellH: 110,
    anchorX: 61,
    anchorY: 110,
    refHeight: 105,
  },
  {
    key: 'airPunch',
    url: '/assets/mc_ratao/sheets/air_punch.png',
    frameCount: 2,
    cellW: 125,
    cellH: 103,
    anchorX: 69,
    anchorY: 103,
    refHeight: 105,
  },
  {
    key: 'airKick',
    url: '/assets/mc_ratao/sheets/air_kick.png',
    frameCount: 1,
    cellW: 119,
    cellH: 122,
    anchorX: 59,
    anchorY: 122,
    refHeight: 105,
  },

  // Reações, Bloqueio e Quedas
  {
    key: 'blockBarrier',
    url: '/assets/mc_ratao/sheets/block_barrier.png',
    frameCount: 2,
    cellW: 170,
    cellH: 163,
    anchorX: 87,
    anchorY: 162,
    refHeight: 105,
  },
  {
    key: 'hitReact',
    url: '/assets/mc_ratao/sheets/hit_react.png',
    frameCount: 2,
    cellW: 114,
    cellH: 109,
    anchorX: 66,
    anchorY: 109,
    refHeight: 105,
  },
  {
    key: 'death',
    url: '/assets/mc_ratao/sheets/death.png',
    frameCount: 2,
    cellW: 149,
    cellH: 102,
    anchorX: 70,
    anchorY: 102,
    refHeight: 105,
  },
  {
    key: 'getUp',
    url: '/assets/mc_ratao/sheets/get_up.png',
    frameCount: 2,
    cellW: 115,
    cellH: 111,
    anchorX: 59,
    anchorY: 111,
    refHeight: 105,
  },

  // Poderes Especiais (10 poderes)
  {
    key: 'kameCast',
    url: '/assets/mc_ratao/sheets/kame_cast.png',
    frameCount: 3,
    cellW: 191,
    cellH: 165,
    anchorX: 67,
    anchorY: 157,
    refHeight: 105,
  },
  {
    key: 'kameBeam',
    url: '/assets/mc_ratao/sheets/kame_beam.png',
    frameCount: 1,
    cellW: 311,
    cellH: 165,
    anchorX: 156,
    anchorY: 83,
    refHeight: 105,
  },
  {
    key: 'kameHead',
    url: '/assets/mc_ratao/sheets/kame_head.png',
    frameCount: 1,
    cellW: 156,
    cellH: 157,
    anchorX: 78,
    anchorY: 79,
    refHeight: 105,
  },
  {
    key: 'furacaoSpin',
    url: '/assets/mc_ratao/sheets/furacao_spin.png',
    frameCount: 2,
    cellW: 220,
    cellH: 171,
    anchorX: 110,
    anchorY: 164,
    refHeight: 105,
  },
  {
    key: 'furacaoVortex',
    url: '/assets/mc_ratao/sheets/furacao_vortex.png',
    frameCount: 1,
    cellW: 159,
    cellH: 132,
    anchorX: 80,
    anchorY: 66,
    refHeight: 105,
  },
  {
    key: 'teleporte',
    url: '/assets/mc_ratao/sheets/teleporte.png',
    frameCount: 6,
    cellW: 195,
    cellH: 149,
    anchorX: 118,
    anchorY: 129,
    refHeight: 105,
  },
  {
    key: 'bolaCast',
    url: '/assets/mc_ratao/sheets/bola_cast.png',
    frameCount: 3,
    cellW: 112,
    cellH: 116,
    anchorX: 43,
    anchorY: 115,
    refHeight: 105,
  },
  {
    key: 'bolaOrb',
    url: '/assets/mc_ratao/sheets/bola_orb.png',
    frameCount: 1,
    cellW: 110,
    cellH: 133,
    anchorX: 55,
    anchorY: 67,
    refHeight: 105,
  },
  {
    key: 'chuteRelampago',
    url: '/assets/mc_ratao/sheets/chute_relampago.png',
    frameCount: 3,
    cellW: 163,
    cellH: 142,
    anchorX: 61,
    anchorY: 131,
    refHeight: 105,
  },
  {
    key: 'aura',
    url: '/assets/mc_ratao/sheets/aura.png',
    frameCount: 4,
    cellW: 145,
    cellH: 177,
    anchorX: 73,
    anchorY: 174,
    refHeight: 105,
  },
  {
    key: 'comboSupremo',
    url: '/assets/mc_ratao/sheets/combo_supremo.png',
    frameCount: 6,
    cellW: 162,
    cellH: 155,
    anchorX: 67,
    anchorY: 148,
    refHeight: 105,
  },
  {
    key: 'ratoFantasma',
    url: '/assets/mc_ratao/sheets/rato_fantasma.png',
    frameCount: 2,
    cellW: 156,
    cellH: 149,
    anchorX: 79,
    anchorY: 118,
    refHeight: 105,
  },
  {
    key: 'explosao',
    url: '/assets/mc_ratao/sheets/explosao.png',
    frameCount: 2,
    cellW: 483,
    cellH: 184,
    anchorX: 238,
    anchorY: 182,
    refHeight: 105,
  },
  {
    key: 'chuvaCast',
    url: '/assets/mc_ratao/sheets/chuva_cast.png',
    frameCount: 2,
    cellW: 316,
    cellH: 186,
    anchorX: 150,
    anchorY: 185,
    refHeight: 105,
  },
  {
    key: 'chuvaHeads',
    url: '/assets/mc_ratao/sheets/chuva_heads.png',
    frameCount: 4,
    cellW: 65,
    cellH: 53,
    anchorX: 33,
    anchorY: 27,
    refHeight: 105,
  },
];

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = src;
  });
}

function sampleSequence(
  frames: McRataoFrame[],
  progress: number,
  ticksPerFrame: number,
  pingPong = false
): { frameA: McRataoFrame | null; frameB?: McRataoFrame; blend?: number } {
  if (frames.length === 0) return { frameA: null };
  if (frames.length === 1) return { frameA: frames[0] };

  const seq =
    pingPong && frames.length > 2
      ? [...frames, ...frames.slice(1, -1).reverse()]
      : frames;
  const total = seq.length;
  const raw = Math.max(0, progress) / ticksPerFrame;
  const idx = Math.floor(raw) % total;
  const nextIdx = (idx + 1) % total;
  const frac = raw - Math.floor(raw);
  const blend = frac > 0.72 ? (frac - 0.72) / 0.28 : 0;

  return {
    frameA: seq[idx],
    frameB: seq[nextIdx],
    blend,
  };
}

export class McRataoSpriteBank {
  private sheets: Record<string, McRataoFrame[]> = {};
  private ready = false;
  private loading = false;

  public isReady(): boolean {
    return this.ready;
  }

  public async loadAll(): Promise<void> {
    if (this.ready || this.loading) return;
    this.loading = true;

    try {
      const results = await Promise.all(
        SHEET_SPECS.map(async (spec) => {
          const img = await loadImage(spec.url);
          const canvas = document.createElement('canvas');
          canvas.width = img.width;
          canvas.height = img.height;
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.drawImage(img, 0, 0);
          }

          const scale = TARGET_STANDING_HEIGHT / spec.refHeight;
          const frames: McRataoFrame[] = [];
          for (let i = 0; i < spec.frameCount; i++) {
            frames.push({
              canvas,
              sx: i * spec.cellW,
              sy: 0,
              sw: spec.cellW,
              sh: spec.cellH,
              anchorX: spec.anchorX,
              anchorY: spec.anchorY,
              scale,
            });
          }
          return [spec.key, frames] as const;
        })
      );

      for (const [key, frames] of results) {
        this.sheets[key] = frames;
      }
      this.ready = true;
    } catch (err) {
      console.error('Failed to load MC Ratão spritesheets:', err);
    } finally {
      this.loading = false;
    }
  }

  private getFrames(key: string): McRataoFrame[] {
    return this.sheets[key] ?? [];
  }

  private resolveAnimation(
    fighter: Fighter,
    tick: number
  ): {
    frameA: McRataoFrame | null;
    frameB?: McRataoFrame;
    blend?: number;
    yOffset: number;
    anchorCenterY: boolean;
  } {
    const f = fighter.stateFrame;
    const idle = this.getFrames('idle');
    const walkFwd = this.getFrames('walkFwd');
    const walkBack = this.getFrames('walkBack');
    const run = this.getFrames('run');
    const jump = this.getFrames('jump');
    const fall = this.getFrames('fall');
    const crouch = this.getFrames('crouch');
    const dodgeFwd = this.getFrames('dodgeFwd');
    const dodgeBack = this.getFrames('dodgeBack');
    const punch = this.getFrames('punch');
    const kick = this.getFrames('kick');
    const heavyKick = this.getFrames('heavyKick');
    const uppercut = this.getFrames('uppercut');
    const sweep = this.getFrames('sweep');
    const airPunch = this.getFrames('airPunch');
    const airKick = this.getFrames('airKick');
    const blockBarrier = this.getFrames('blockBarrier');
    const hitReact = this.getFrames('hitReact');
    const death = this.getFrames('death');
    const getUp = this.getFrames('getUp');
    const kameCast = this.getFrames('kameCast');
    const furacaoSpin = this.getFrames('furacaoSpin');
    const teleporte = this.getFrames('teleporte');
    const bolaCast = this.getFrames('bolaCast');
    const chuteRelampago = this.getFrames('chuteRelampago');
    const aura = this.getFrames('aura');
    const comboSupremo = this.getFrames('comboSupremo');
    const explosao = this.getFrames('explosao');
    const chuvaCast = this.getFrames('chuvaCast');

    if (fighter.landingTimer > 0 && fighter.state === 'IDLE') {
      return {
        frameA: crouch[0] ?? idle[0] ?? null,
        yOffset: 0,
        anchorCenterY: false,
      };
    }

    switch (fighter.state) {
      case 'IDLE': {
        const s = sampleSequence(idle, tick, 11, true);
        return { ...s, yOffset: 0, anchorCenterY: false };
      }

      case 'WALK_FWD': {
        const s = sampleSequence(walkFwd, f, 7, false);
        return { ...s, yOffset: 0, anchorCenterY: false };
      }

      case 'WALK_BACK': {
        const s = sampleSequence(walkBack, f, 8, true);
        return { ...s, yOffset: 0, anchorCenterY: false };
      }

      case 'DASH_FWD': {
        const s = sampleSequence(run, f, 4, false);
        return { ...s, yOffset: 0, anchorCenterY: false };
      }

      case 'DASH_BACK': {
        return {
          frameA: dodgeBack[f < 4 ? 0 : 1] ?? walkBack[0] ?? idle[0] ?? null,
          yOffset: 0,
          anchorCenterY: false,
        };
      }

      case 'DODGE_FWD': {
        return {
          frameA: dodgeFwd[f < 4 ? 0 : 1] ?? run[0] ?? idle[0] ?? null,
          yOffset: 0,
          anchorCenterY: false,
        };
      }

      case 'DODGE_BACK': {
        return {
          frameA: dodgeBack[f < 4 ? 0 : 1] ?? walkBack[0] ?? idle[0] ?? null,
          yOffset: 0,
          anchorCenterY: false,
        };
      }

      case 'CROUCH': {
        return {
          frameA: crouch[f < 4 ? 0 : 1] ?? crouch[0] ?? idle[0] ?? null,
          yOffset: 0,
          anchorCenterY: false,
        };
      }

      case 'JUMP': {
        if (fighter.vy > 2) {
          return {
            frameA: fall[fighter.vy > 8 ? 1 : 0] ?? fall[0] ?? jump[1] ?? null,
            yOffset: 0,
            anchorCenterY: false,
          };
        }
        return {
          frameA: jump[f < 5 ? 0 : 1] ?? jump[0] ?? idle[0] ?? null,
          yOffset: 0,
          anchorCenterY: false,
        };
      }

      case 'BLOCK_STAND':
      case 'BLOCK_CROUCH': {
        const s = sampleSequence(blockBarrier, tick, 8, false);
        return { ...s, yOffset: 0, anchorCenterY: false };
      }

      case 'PUNCH': {
        const idx = f < 4 ? 0 : f < 10 ? 2 : 1;
        return {
          frameA: punch[idx] ?? punch[0] ?? idle[0] ?? null,
          yOffset: 0,
          anchorCenterY: false,
        };
      }

      case 'HEAVY_PUNCH': {
        const idx = f < 6 ? 0 : f < 14 ? 2 : 1;
        return {
          frameA: punch[idx] ?? punch[0] ?? idle[0] ?? null,
          yOffset: 0,
          anchorCenterY: false,
        };
      }

      case 'LOW_SLASH': {
        const frameA =
          f < 4 ? crouch[0] : f < 11 ? punch[2] : crouch[1] ?? crouch[0];
        return {
          frameA: frameA ?? punch[2] ?? idle[0] ?? null,
          yOffset: 0,
          anchorCenterY: false,
        };
      }

      case 'KICK': {
        const idx = f < 5 ? 0 : f < 14 ? 1 : 0;
        return {
          frameA: kick[idx] ?? kick[0] ?? idle[0] ?? null,
          yOffset: 0,
          anchorCenterY: false,
        };
      }

      case 'LOW_KICK': {
        const idx = f < 4 ? 0 : f < 11 ? 1 : 0;
        return {
          frameA: sweep[idx] ?? kick[idx] ?? idle[0] ?? null,
          yOffset: 0,
          anchorCenterY: false,
        };
      }

      case 'HEAVY_KICK': {
        const idx = f < 6 ? 0 : f < 16 ? 1 : 0;
        return {
          frameA: heavyKick[idx] ?? kick[1] ?? idle[0] ?? null,
          yOffset: 0,
          anchorCenterY: false,
        };
      }

      case 'COMBO_STRIKE': {
        const frameA =
          f < 4
            ? punch[0]
            : f < 9
              ? punch[2]
              : f < 14
                ? kick[1]
                : f < 20
                  ? heavyKick[1]
                  : punch[1];
        return {
          frameA: frameA ?? punch[2] ?? idle[0] ?? null,
          yOffset: 0,
          anchorCenterY: false,
        };
      }

      case 'UPPERCUT': {
        const idx = f < 6 ? 0 : f < 17 ? 1 : 0;
        return {
          frameA: uppercut[idx] ?? uppercut[0] ?? idle[0] ?? null,
          yOffset: 0,
          anchorCenterY: false,
        };
      }

      case 'SWEEP': {
        const idx = f < 6 ? 0 : f < 15 ? 1 : 0;
        return {
          frameA: sweep[idx] ?? sweep[0] ?? idle[0] ?? null,
          yOffset: 0,
          anchorCenterY: false,
        };
      }

      case 'AIR_PUNCH': {
        const idx = f < 4 ? 0 : f < 13 ? 1 : 0;
        return {
          frameA: airPunch[idx] ?? airPunch[0] ?? jump[0] ?? null,
          yOffset: 0,
          anchorCenterY: false,
        };
      }

      case 'AIR_KICK': {
        const frameA = f < 4 ? jump[0] : airKick[0];
        return {
          frameA: frameA ?? airKick[0] ?? jump[0] ?? null,
          yOffset: 0,
          anchorCenterY: false,
        };
      }

      // === 10 PODERES ESPECIAIS ===
      case 'RATAO_KAMEHAMEHA': {
        const idx = f < 7 ? 0 : f < 16 ? 1 : f < 30 ? 2 : 1;
        return {
          frameA: kameCast[idx] ?? kameCast[0] ?? idle[0] ?? null,
          yOffset: 0,
          anchorCenterY: false,
        };
      }

      case 'RATAO_FURACAO': {
        if (f < 4) {
          return {
            frameA: idle[2] ?? idle[0] ?? null,
            yOffset: 0,
            anchorCenterY: false,
          };
        }
        const idx = Math.floor((f - 4) / 4) % Math.max(1, furacaoSpin.length);
        return {
          frameA: furacaoSpin[idx] ?? furacaoSpin[0] ?? idle[0] ?? null,
          yOffset: 0,
          anchorCenterY: false,
        };
      }

      case 'RATAO_TELEPORTE': {
        const idx =
          f < 3 ? 0 : f < 6 ? 1 : f < 9 ? 2 : f < 12 ? 3 : f < 16 ? 4 : 5;
        return {
          frameA: teleporte[idx] ?? teleporte[0] ?? idle[0] ?? null,
          yOffset: 0,
          anchorCenterY: false,
        };
      }

      case 'RATAO_BOLA_ENERGIA': {
        const idx = f < 5 ? 0 : f < 9 ? 1 : f < 20 ? 2 : 0;
        return {
          frameA: bolaCast[idx] ?? bolaCast[0] ?? idle[0] ?? null,
          yOffset: 0,
          anchorCenterY: false,
        };
      }

      case 'RATAO_CHUTE_RELAMPAGO': {
        const idx = f < 5 ? 0 : f < 10 ? 1 : f < 17 ? 2 : 0;
        return {
          frameA: chuteRelampago[idx] ?? chuteRelampago[0] ?? idle[0] ?? null,
          yOffset: 0,
          anchorCenterY: false,
        };
      }

      case 'RATAO_AURA': {
        const idx = f < 4 ? 0 : f < 9 ? 1 : f < 16 ? 2 : 3;
        return {
          frameA: aura[idx] ?? aura[0] ?? idle[0] ?? null,
          yOffset: 0,
          anchorCenterY: false,
        };
      }

      case 'RATAO_COMBO_SUPREMO': {
        const idx =
          f < 4 ? 0 : f < 8 ? 1 : f < 12 ? 2 : f < 16 ? 3 : f < 22 ? 4 : 5;
        return {
          frameA: comboSupremo[idx] ?? comboSupremo[0] ?? idle[0] ?? null,
          yOffset: 0,
          anchorCenterY: false,
        };
      }

      case 'RATAO_FANTASMA': {
        const frameA =
          f < 6 ? teleporte[0] : f < 17 ? bolaCast[2] : idle[1];
        return {
          frameA: frameA ?? bolaCast[2] ?? idle[0] ?? null,
          yOffset: 0,
          anchorCenterY: false,
        };
      }

      case 'RATAO_EXPLOSAO': {
        const idx = f < 10 ? 0 : f < 26 ? 1 : 0;
        return {
          frameA: explosao[idx] ?? explosao[0] ?? idle[0] ?? null,
          yOffset: 0,
          anchorCenterY: false,
        };
      }

      case 'RATAO_CHUVA': {
        const idx = f < 9 ? 0 : f < 21 ? 1 : 0;
        return {
          frameA: chuvaCast[idx] ?? chuvaCast[0] ?? idle[0] ?? null,
          yOffset: 0,
          anchorCenterY: false,
        };
      }

      // === REAÇÕES, QUEDAS & VITÓRIA ===
      case 'HITSTUN':
      case 'STUN_PULLED': {
        const idx = f < 7 ? 0 : 1;
        return {
          frameA: hitReact[idx] ?? hitReact[0] ?? idle[0] ?? null,
          yOffset: 0,
          anchorCenterY: false,
        };
      }

      case 'FROZEN': {
        return {
          frameA: hitReact[0] ?? idle[0] ?? null,
          yOffset: 0,
          anchorCenterY: false,
        };
      }

      case 'LAUNCHED': {
        return {
          frameA: hitReact[1] ?? hitReact[0] ?? idle[0] ?? null,
          yOffset: -52,
          anchorCenterY: true,
        };
      }

      case 'KNOCKDOWN': {
        const frameA =
          f < 5 ? hitReact[1] : f < 11 ? death[0] : death[1] ?? death[0];
        return {
          frameA: frameA ?? death[0] ?? idle[0] ?? null,
          yOffset: 0,
          anchorCenterY: false,
        };
      }

      case 'GROUNDED':
      case 'DEFEATED': {
        return {
          frameA: death[1] ?? death[0] ?? idle[0] ?? null,
          yOffset: 0,
          anchorCenterY: false,
        };
      }

      case 'WAKEUP': {
        const idx = f < 7 ? 0 : 1;
        return {
          frameA: getUp[idx] ?? getUp[0] ?? idle[0] ?? null,
          yOffset: 0,
          anchorCenterY: false,
        };
      }

      case 'DIZZY': {
        const seq = [hitReact[0], hitReact[1], hitReact[0], idle[1]].filter(
          (fr): fr is McRataoFrame => Boolean(fr)
        );
        const s = sampleSequence(seq, tick, 12, false);
        return { ...s, yOffset: 0, anchorCenterY: false };
      }

      case 'VICTORY': {
        const seq = [aura[1], aura[2], aura[3], aura[2]].filter(
          (fr): fr is McRataoFrame => Boolean(fr)
        );
        const s = sampleSequence(seq, tick, 10, false);
        return { ...s, yOffset: 0, anchorCenterY: false };
      }

      case 'FATALITY_EXEC': {
        const p = fighter.fatalityPhase;
        if (p < 22) {
          return { frameA: aura[0] ?? idle[0] ?? null, yOffset: 0, anchorCenterY: false };
        }
        if (p < 50) {
          return { frameA: chuvaCast[0] ?? explosao[0] ?? null, yOffset: 0, anchorCenterY: false };
        }
        if (p < 88) {
          return { frameA: explosao[1] ?? comboSupremo[4] ?? null, yOffset: 0, anchorCenterY: false };
        }
        return { frameA: aura[2] ?? aura[1] ?? idle[0] ?? null, yOffset: 0, anchorCenterY: false };
      }

      case 'FATALITY_VICTIM': {
        return {
          frameA: hitReact[0] ?? idle[0] ?? null,
          yOffset: 0,
          anchorCenterY: false,
        };
      }

      default: {
        const s = sampleSequence(idle, tick, 11, true);
        return { ...s, yOffset: 0, anchorCenterY: false };
      }
    }
  }

  private drawSingleFrame(
    ctx: CanvasRenderingContext2D,
    frame: McRataoFrame,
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

  public drawMcRatao(
    ctx: CanvasRenderingContext2D,
    fighter: Fighter,
    tick: number
  ): boolean {
    if (!this.ready || fighter.shattered) return false;

    const resolved = this.resolveAnimation(fighter, tick);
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
    ctx.ellipse(fighter.x, GROUND_Y + 6, 46 * shadowScale, 10 * shadowScale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 2. Golden Aura buff glow or energy aura during specials
    const isBuffed = fighter.auraBuffTimer > 0;
    const isPowerState =
      isBuffed ||
      fighter.state === 'RATAO_AURA' ||
      fighter.state === 'RATAO_KAMEHAMEHA' ||
      fighter.state === 'RATAO_CHUTE_RELAMPAGO' ||
      fighter.state === 'RATAO_COMBO_SUPREMO' ||
      fighter.state === 'RATAO_EXPLOSAO' ||
      fighter.state === 'RATAO_CHUVA' ||
      fighter.state === 'RATAO_FURACAO';

    if (isPowerState) {
      const isGold = isBuffed || fighter.state === 'RATAO_AURA' || fighter.state === 'RATAO_EXPLOSAO';
      const auraR = 96 + Math.sin(tick * 0.34) * 10;
      const auraGrad = ctx.createRadialGradient(
        fighter.x,
        fighter.y - 98,
        14,
        fighter.x,
        fighter.y - 98,
        auraR
      );
      auraGrad.addColorStop(
        0,
        isGold
          ? 'rgba(250, 204, 21, 0.36)'
          : fighter.state === 'RATAO_CHUVA' || fighter.state === 'RATAO_TELEPORTE'
            ? 'rgba(168, 85, 247, 0.4)'
            : 'rgba(56, 189, 248, 0.36)'
      );
      auraGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.save();
      ctx.fillStyle = auraGrad;
      ctx.beginPath();
      ctx.arc(fighter.x, fighter.y - 98, auraR, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 3. Afterimages during Dash / Dodge / Combo Supremo / Teleporte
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

    // 4. Main sprite frame (smooth opacity, no blinking/disappearing bug)
    let spriteAlpha = 1;
    if ((fighter.state === 'DODGE_FWD' || fighter.state === 'DODGE_BACK') && fighter.invulnTimer > 0) {
      spriteAlpha = 0.78;
    } else if (fighter.state === 'RATAO_TELEPORTE' && fighter.stateFrame >= 6 && fighter.stateFrame <= 9) {
      spriteAlpha = 0.68;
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

  public drawProjectile(
    ctx: CanvasRenderingContext2D,
    p: Projectile,
    tick: number
  ): boolean {
    if (!this.ready) return false;

    if (p.type === 'ratao_beam') {
      const beam = this.getFrames('kameBeam')[0];
      const head = this.getFrames('kameHead')[0];
      if (!beam || !head) return false;

      const fade = p.life > 18 ? Math.max(0, 1 - (p.life - 18) / 6) : 1;
      const dist = Math.max(36, Math.abs(p.x - p.originX));
      const beamH = beam.sh * beam.scale * 0.95;
      const headW = head.sw * head.scale * 0.92;
      const headH = head.sh * head.scale * 0.92;
      const bodyLen = Math.max(24, dist - headW * 0.35);

      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.globalAlpha *= fade;
      ctx.translate(p.originX, p.y);
      ctx.scale(p.dir, 1);

      // Beam core shaft from origin toward tip
      ctx.drawImage(
        beam.canvas,
        beam.sx,
        beam.sy,
        beam.sw,
        beam.sh,
        0,
        -beamH / 2,
        bodyLen,
        beamH
      );

      // Leading energy burst head
      ctx.drawImage(
        head.canvas,
        head.sx,
        head.sy,
        head.sw,
        head.sh,
        dist - headW * 0.55,
        -headH / 2,
        headW,
        headH
      );
      ctx.restore();
      return true;
    }

    if (p.type === 'ratao_orb') {
      const orb = this.getFrames('bolaOrb')[0];
      if (!orb) return false;
      const dw = orb.sw * orb.scale * 0.85;
      const dh = orb.sh * orb.scale * 0.85;
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.translate(p.x, p.y);
      ctx.scale(p.dir, 1);
      ctx.rotate(Math.sin(p.life * 0.35) * 0.14);
      ctx.drawImage(orb.canvas, orb.sx, orb.sy, orb.sw, orb.sh, -dw / 2, -dh / 2, dw, dh);
      ctx.restore();
      return true;
    }

    if (p.type === 'ratao_tornado') {
      const tor = this.getFrames('furacaoVortex')[0];
      if (!tor) return false;
      const dw = tor.sw * tor.scale * 1.15;
      const dh = tor.sh * tor.scale * 1.25;
      const flip = Math.floor(tick / 4) % 2 === 0 ? 1 : -1;
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.translate(p.x, p.y);
      ctx.scale(flip, 1);
      ctx.drawImage(tor.canvas, tor.sx, tor.sy, tor.sw, tor.sh, -dw / 2, -dh, dw, dh);
      ctx.restore();
      return true;
    }

    if (p.type === 'ratao_ghost') {
      const ghosts = this.getFrames('ratoFantasma');
      const ghost = ghosts[Math.floor(tick / 5) % Math.max(1, ghosts.length)];
      if (!ghost) return false;
      const dw = ghost.sw * ghost.scale;
      const dh = ghost.sh * ghost.scale;
      const dx = -ghost.anchorX * ghost.scale;
      const dy = -ghost.anchorY * ghost.scale;
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.globalAlpha = 0.92;
      ctx.translate(p.x, p.y);
      ctx.scale(p.dir, 1);
      ctx.drawImage(ghost.canvas, ghost.sx, ghost.sy, ghost.sw, ghost.sh, dx, dy, dw, dh);
      ctx.restore();
      return true;
    }

    if (p.type === 'ratao_rain_head') {
      const heads = this.getFrames('chuvaHeads');
      const head = heads[p.id % Math.max(1, heads.length)];
      if (!head) return false;
      const dw = head.sw * head.scale * 0.9;
      const dh = head.sh * head.scale * 0.9;
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.translate(p.x, p.y);
      ctx.scale(p.dir, 1);
      ctx.rotate(Math.sin(p.life * 0.28 + p.id) * 0.16);
      ctx.drawImage(head.canvas, head.sx, head.sy, head.sw, head.sh, -dw / 2, -dh / 2, dw, dh);
      ctx.restore();
      return true;
    }

    return false;
  }

  public getIdlePreviewFrame(): McRataoFrame | null {
    if (!this.ready) return null;
    const idle = this.getFrames('idle');
    return idle[0] ?? null;
  }
}
