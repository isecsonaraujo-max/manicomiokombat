import { GROUND_Y } from './arena';
import { computeSpriteMotion } from './spriteMotion';
import { Fighter, FighterState } from './types';

export interface ScorpionFrame {
  canvas: HTMLCanvasElement;
  sx: number;
  sy: number;
  sw: number;
  sh: number;
  anchorX: number; // relative to sx (horizontal center of Scorpion's body)
  anchorY: number; // relative to sy (feet / baseline)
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

const TARGET_STANDING_HEIGHT = 196;

const SHEET_SPECS: SheetSpec[] = [
  // Movimentação
  {
    key: 'idle',
    url: '/assets/scorpion/sheets/idle.png',
    frameCount: 2,
    cellW: 108,
    cellH: 114,
    anchorX: 53,
    anchorY: 114,
    refHeight: 114,
  },
  {
    key: 'walkFwd',
    url: '/assets/scorpion/sheets/walk_fwd.png',
    frameCount: 2,
    cellW: 91,
    cellH: 114,
    anchorX: 43,
    anchorY: 114,
    refHeight: 114,
  },
  {
    key: 'walkBack',
    url: '/assets/scorpion/sheets/backward_walk.png',
    frameCount: 3,
    cellW: 73,
    cellH: 85,
    anchorX: 37,
    anchorY: 85,
    refHeight: 85,
  },
  {
    key: 'run',
    url: '/assets/scorpion/sheets/run.png',
    frameCount: 3,
    cellW: 81,
    cellH: 82,
    anchorX: 37,
    anchorY: 82,
    refHeight: 82,
  },
  {
    key: 'crouch',
    url: '/assets/scorpion/sheets/crouch.png',
    frameCount: 1,
    cellW: 84,
    cellH: 81,
    anchorX: 43,
    anchorY: 81,
    refHeight: 114,
  },
  {
    key: 'jumpUp',
    url: '/assets/scorpion/sheets/jump.png',
    frameCount: 1,
    cellW: 141,
    cellH: 122,
    anchorX: 69,
    anchorY: 122,
    refHeight: 114,
  },
  {
    key: 'fastDash',
    url: '/assets/scorpion/sheets/fast_dash.png',
    frameCount: 2,
    cellW: 98,
    cellH: 89,
    anchorX: 39,
    anchorY: 89,
    refHeight: 86,
  },

  // Ataques básicos
  {
    key: 'punch',
    url: '/assets/scorpion/sheets/punch.png',
    frameCount: 1,
    cellW: 130,
    cellH: 99,
    anchorX: 53,
    anchorY: 99,
    refHeight: 99,
  },
  {
    key: 'uppercut',
    url: '/assets/scorpion/sheets/uppercut.png',
    frameCount: 1,
    cellW: 97,
    cellH: 117,
    anchorX: 49,
    anchorY: 117,
    refHeight: 99,
  },
  {
    key: 'lowPunch',
    url: '/assets/scorpion/sheets/low_punch.png',
    frameCount: 1,
    cellW: 114,
    cellH: 91,
    anchorX: 46,
    anchorY: 91,
    refHeight: 99,
  },
  {
    key: 'highKick',
    url: '/assets/scorpion/sheets/high_kick.png',
    frameCount: 1,
    cellW: 111,
    cellH: 108,
    anchorX: 51,
    anchorY: 108,
    refHeight: 99,
  },
  {
    key: 'sweep',
    url: '/assets/scorpion/sheets/sweep_kick.png',
    frameCount: 1,
    cellW: 161,
    cellH: 84,
    anchorX: 57,
    anchorY: 84,
    refHeight: 99,
  },
  {
    key: 'airPunch',
    url: '/assets/scorpion/sheets/air_punch.png',
    frameCount: 1,
    cellW: 109,
    cellH: 87,
    anchorX: 42,
    anchorY: 87,
    refHeight: 85,
  },
  {
    key: 'airKick',
    url: '/assets/scorpion/sheets/air_kick.png',
    frameCount: 2,
    cellW: 88,
    cellH: 85,
    anchorX: 37,
    anchorY: 85,
    refHeight: 85,
  },
  {
    key: 'spinningKick',
    url: '/assets/scorpion/sheets/spinning_kick.png',
    frameCount: 3,
    cellW: 144,
    cellH: 81,
    anchorX: 51,
    anchorY: 81,
    refHeight: 80,
  },
  {
    key: 'heavyOverhead',
    url: '/assets/scorpion/sheets/heavy_overhead.png',
    frameCount: 2,
    cellW: 86,
    cellH: 84,
    anchorX: 37,
    anchorY: 84,
    refHeight: 80,
  },
  {
    key: 'swordSlashCombo',
    url: '/assets/scorpion/sheets/sword_slash_combo.png',
    frameCount: 2,
    cellW: 76,
    cellH: 80,
    anchorX: 35,
    anchorY: 80,
    refHeight: 80,
  },

  // Habilidades especiais
  {
    key: 'spearPrep',
    url: '/assets/scorpion/sheets/spear_prep.png',
    frameCount: 1,
    cellW: 119,
    cellH: 94,
    anchorX: 58,
    anchorY: 94,
    refHeight: 95,
  },
  {
    key: 'spearThrowBody',
    url: '/assets/scorpion/sheets/spear_throw_body.png',
    frameCount: 1,
    cellW: 132,
    cellH: 95,
    anchorX: 60,
    anchorY: 95,
    refHeight: 95,
  },
  {
    key: 'extendedSpearBody',
    url: '/assets/scorpion/sheets/extended_spear_body.png',
    frameCount: 1,
    cellW: 139,
    cellH: 94,
    anchorX: 61,
    anchorY: 94,
    refHeight: 95,
  },
  {
    key: 'spearProjectile',
    url: '/assets/scorpion/sheets/extended_spear_projectile.png',
    frameCount: 1,
    cellW: 145,
    cellH: 17,
    anchorX: 80,
    anchorY: 17,
    refHeight: 95,
  },
  {
    key: 'getOverHereBody',
    url: '/assets/scorpion/sheets/get_over_here_body.png',
    frameCount: 1,
    cellW: 118,
    cellH: 96,
    anchorX: 45,
    anchorY: 96,
    refHeight: 95,
  },
  {
    key: 'spearPull',
    url: '/assets/scorpion/sheets/spear_pull.png',
    frameCount: 3,
    cellW: 84,
    cellH: 96,
    anchorX: 37,
    anchorY: 96,
    refHeight: 95,
  },
  {
    key: 'chainSpearAttack',
    url: '/assets/scorpion/sheets/chain_spear_attack.png',
    frameCount: 1,
    cellW: 230,
    cellH: 65,
    anchorX: 41,
    anchorY: 65,
    refHeight: 80,
  },
  {
    key: 'teleportPunch',
    url: '/assets/scorpion/sheets/teleport_punch.png',
    frameCount: 1,
    cellW: 130,
    cellH: 82,
    anchorX: 38,
    anchorY: 82,
    refHeight: 95,
  },
  {
    key: 'teleportDodge',
    url: '/assets/scorpion/sheets/teleport_dodge.png',
    frameCount: 4,
    cellW: 66,
    cellH: 76,
    anchorX: 32,
    anchorY: 76,
    refHeight: 80,
  },
  {
    key: 'fireBreath',
    url: '/assets/scorpion/sheets/fire_breath.png',
    frameCount: 1,
    cellW: 194,
    cellH: 80,
    anchorX: 43,
    anchorY: 80,
    refHeight: 80,
  },
  {
    key: 'groundFlameCaster',
    url: '/assets/scorpion/sheets/ground_flame_caster.png',
    frameCount: 1,
    cellW: 71,
    cellH: 81,
    anchorX: 31,
    anchorY: 81,
    refHeight: 80,
  },

  // Defesa e reações
  {
    key: 'blocking',
    url: '/assets/scorpion/sheets/block.png',
    frameCount: 1,
    cellW: 83,
    cellH: 98,
    anchorX: 41,
    anchorY: 98,
    refHeight: 95,
  },
  {
    key: 'parryCounter',
    url: '/assets/scorpion/sheets/parry_counter.png',
    frameCount: 2,
    cellW: 76,
    cellH: 70,
    anchorX: 33,
    anchorY: 70,
    refHeight: 71,
  },
  {
    key: 'guardBreak',
    url: '/assets/scorpion/sheets/guard_break.png',
    frameCount: 3,
    cellW: 81,
    cellH: 70,
    anchorX: 38,
    anchorY: 70,
    refHeight: 71,
  },
  {
    key: 'gettingUp',
    url: '/assets/scorpion/sheets/getting_up.png',
    frameCount: 3,
    cellW: 76,
    cellH: 71,
    anchorX: 37,
    anchorY: 71,
    refHeight: 71,
  },
  {
    key: 'dizzy',
    url: '/assets/scorpion/sheets/dizzy_stun.png',
    frameCount: 2,
    cellW: 96,
    cellH: 79,
    anchorX: 51,
    anchorY: 79,
    refHeight: 73,
  },
  {
    key: 'victory',
    url: '/assets/scorpion/sheets/victory_taunt.png',
    frameCount: 2,
    cellW: 76,
    cellH: 75,
    anchorX: 37,
    anchorY: 75,
    refHeight: 71,
  },

  // Efeitos visuais
  {
    key: 'fxChains',
    url: '/assets/scorpion/sheets/fx_chains.png',
    frameCount: 4,
    cellW: 121,
    cellH: 62,
    anchorX: 67,
    anchorY: 62,
    refHeight: 82,
  },
  {
    key: 'fxFlameBurst',
    url: '/assets/scorpion/sheets/fx_flame_burst.png',
    frameCount: 3,
    cellW: 86,
    cellH: 86,
    anchorX: 43,
    anchorY: 86,
    refHeight: 82,
  },
  {
    key: 'fxGroundFlamePillars',
    url: '/assets/scorpion/sheets/fx_ground_flame_pillars.png',
    frameCount: 4,
    cellW: 63,
    cellH: 92,
    anchorX: 30,
    anchorY: 92,
    refHeight: 80,
  },
  {
    key: 'fxDust',
    url: '/assets/scorpion/sheets/fx_dust.png',
    frameCount: 3,
    cellW: 79,
    cellH: 64,
    anchorX: 40,
    anchorY: 64,
    refHeight: 82,
  },
  {
    key: 'fxImpact',
    url: '/assets/scorpion/sheets/fx_impact.png',
    frameCount: 3,
    cellW: 82,
    cellH: 81,
    anchorX: 41,
    anchorY: 81,
    refHeight: 82,
  },
  {
    key: 'fxSlash',
    url: '/assets/scorpion/sheets/fx_slash.png',
    frameCount: 3,
    cellW: 76,
    cellH: 73,
    anchorX: 30,
    anchorY: 73,
    refHeight: 82,
  },
  {
    key: 'fxTeleportSmoke',
    url: '/assets/scorpion/sheets/fx_teleport_smoke.png',
    frameCount: 1,
    cellW: 85,
    cellH: 79,
    anchorX: 43,
    anchorY: 79,
    refHeight: 82,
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

function sheetImageToFrames(img: HTMLImageElement, spec: SheetSpec): ScorpionFrame[] {
  const canvas = document.createElement('canvas');
  canvas.width = img.naturalWidth || spec.cellW * spec.frameCount;
  canvas.height = img.naturalHeight || spec.cellH;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(img, 0, 0);

  const scale = TARGET_STANDING_HEIGHT / spec.refHeight;
  const frames: ScorpionFrame[] = [];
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
  return frames;
}

export class ScorpionSpriteBank {
  public ready = false;
  public scale = TARGET_STANDING_HEIGHT / 113;

  // Movimentação
  public idle: ScorpionFrame[] = [];
  public walkFwd: ScorpionFrame[] = [];
  public walkBack: ScorpionFrame[] = [];
  public run: ScorpionFrame[] = [];
  public crouch: ScorpionFrame[] = [];
  public jumpUp: ScorpionFrame[] = [];
  public fastDash: ScorpionFrame[] = [];

  // Ataques básicos
  public punch: ScorpionFrame[] = [];
  public uppercut: ScorpionFrame[] = [];
  public lowPunch: ScorpionFrame[] = [];
  public highKick: ScorpionFrame[] = [];
  public sweep: ScorpionFrame[] = [];
  public airPunch: ScorpionFrame[] = [];
  public airKick: ScorpionFrame[] = [];
  public spinningKick: ScorpionFrame[] = [];
  public heavyOverhead: ScorpionFrame[] = [];
  public swordSlashCombo: ScorpionFrame[] = [];

  // Habilidades especiais
  public spearPrep: ScorpionFrame[] = [];
  public spearThrowBody: ScorpionFrame[] = [];
  public extendedSpearBody: ScorpionFrame[] = [];
  public spearProjectile: ScorpionFrame | null = null;
  public getOverHereBody: ScorpionFrame[] = [];
  public spearPull: ScorpionFrame[] = [];
  public chainSpearAttack: ScorpionFrame[] = [];
  public teleportPunch: ScorpionFrame[] = [];
  public teleportDodge: ScorpionFrame[] = [];
  public fireBreath: ScorpionFrame[] = [];
  public groundFlameCaster: ScorpionFrame[] = [];

  // Defesa e reações
  public blocking: ScorpionFrame[] = [];
  public parryCounter: ScorpionFrame[] = [];
  public guardBreak: ScorpionFrame[] = [];
  public gettingUp: ScorpionFrame[] = [];
  public dizzy: ScorpionFrame[] = [];
  public victory: ScorpionFrame[] = [];

  // Efeitos visuais
  public fxChains: ScorpionFrame[] = [];
  public fxFlameBurst: ScorpionFrame[] = [];
  public fxGroundFlamePillars: ScorpionFrame[] = [];
  public fxDust: ScorpionFrame[] = [];
  public fxImpact: ScorpionFrame[] = [];
  public fxSlash: ScorpionFrame[] = [];
  public fxTeleportSmoke: ScorpionFrame[] = [];

  private loadingStarted = false;
  private blendState = new Map<
    1 | 2,
    { last: ScorpionFrame | null; prev: ScorpionFrame | null; alpha: number }
  >();

  public loadAll(): void {
    if (this.loadingStarted) return;
    this.loadingStarted = true;

    void Promise.all(
      SHEET_SPECS.map(async (spec) => {
        const img = await loadImage(spec.url);
        return [spec.key, sheetImageToFrames(img, spec)] as const;
      })
    )
      .then((entries) => {
        const map: Record<string, ScorpionFrame[]> = Object.fromEntries(entries);

        this.idle = map.idle ?? [];
        this.walkFwd = map.walkFwd ?? [];
        this.walkBack = map.walkBack ?? [];
        this.run = map.run ?? [];
        this.crouch = map.crouch ?? [];
        this.jumpUp = map.jumpUp ?? [];
        this.fastDash = map.fastDash ?? [];

        this.punch = map.punch ?? [];
        this.uppercut = map.uppercut ?? [];
        this.lowPunch = map.lowPunch ?? [];
        this.highKick = map.highKick ?? [];
        this.sweep = map.sweep ?? [];
        this.airPunch = map.airPunch ?? [];
        this.airKick = map.airKick ?? [];
        this.spinningKick = map.spinningKick ?? [];
        this.heavyOverhead = map.heavyOverhead ?? [];
        this.swordSlashCombo = map.swordSlashCombo ?? [];

        this.spearPrep = map.spearPrep ?? [];
        this.spearThrowBody = map.spearThrowBody ?? [];
        this.extendedSpearBody = map.extendedSpearBody ?? [];
        this.spearProjectile = map.spearProjectile?.[0] ?? null;
        this.getOverHereBody = map.getOverHereBody ?? [];
        this.spearPull = map.spearPull ?? [];
        this.chainSpearAttack = map.chainSpearAttack ?? [];
        this.teleportPunch = map.teleportPunch ?? [];
        this.teleportDodge = map.teleportDodge ?? [];
        this.fireBreath = map.fireBreath ?? [];
        this.groundFlameCaster = map.groundFlameCaster ?? [];

        this.blocking = map.blocking ?? [];
        this.parryCounter = map.parryCounter ?? [];
        this.guardBreak = map.guardBreak ?? [];
        this.gettingUp = map.gettingUp ?? [];
        this.dizzy = map.dizzy ?? [];
        this.victory = map.victory ?? [];

        this.fxChains = map.fxChains ?? [];
        this.fxFlameBurst = map.fxFlameBurst ?? [];
        this.fxGroundFlamePillars = map.fxGroundFlamePillars ?? [];
        this.fxDust = map.fxDust ?? [];
        this.fxImpact = map.fxImpact ?? [];
        this.fxSlash = map.fxSlash ?? [];
        this.fxTeleportSmoke = map.fxTeleportSmoke ?? [];

        this.ready = true;
      })
      .catch((err) => {
        console.error('Failed to load Scorpion sprite sheets:', err);
      });
  }

  public getFrameForState(
    state: FighterState,
    stateFrame: number,
    vx: number,
    fatalityPhase: number
  ): {
    frame: ScorpionFrame | null;
    yOffset: number;
    anchorCenterY: boolean;
  } {
    if (!this.ready) return { frame: null, yOffset: 0, anchorCenterY: false };

    const f = stateFrame;
    const pickLoop = (arr: ScorpionFrame[], ticks: number): ScorpionFrame | null => {
      if (!arr.length) return null;
      return arr[Math.floor(f / ticks) % arr.length] ?? arr[0];
    };

    switch (state) {
      case 'IDLE':
        return {
          frame: pickLoop(this.idle, 14) ?? this.idle[0] ?? null,
          yOffset: 0,
          anchorCenterY: false,
        };

      case 'WALK_FWD':
        return {
          frame: pickLoop(this.walkFwd, 7) ?? this.idle[0] ?? null,
          yOffset: 0,
          anchorCenterY: false,
        };

      case 'WALK_BACK':
        return {
          frame: pickLoop(this.walkBack, 6) ?? this.idle[0] ?? null,
          yOffset: 0,
          anchorCenterY: false,
        };

      case 'DASH_FWD': {
        if (f < 4) {
          return {
            frame: this.fastDash[0] ?? this.run[0] ?? null,
            yOffset: 0,
            anchorCenterY: false,
          };
        }
        if (f < 8) {
          return {
            frame: this.fastDash[1] ?? this.run[1] ?? null,
            yOffset: 0,
            anchorCenterY: false,
          };
        }
        return {
          frame: pickLoop(this.run, 3) ?? this.fastDash[1] ?? null,
          yOffset: 0,
          anchorCenterY: false,
        };
      }

      case 'DASH_BACK':
        return {
          frame: pickLoop(this.walkBack, 4) ?? this.idle[0] ?? null,
          yOffset: -2,
          anchorCenterY: false,
        };

      case 'DODGE_FWD':
      case 'DODGE_BACK': {
        const idx = Math.min(this.teleportDodge.length - 1, Math.floor(f / 4));
        return {
          frame: this.teleportDodge[idx] ?? this.fastDash[0] ?? null,
          yOffset: 0,
          anchorCenterY: false,
        };
      }

      case 'CROUCH':
        return { frame: this.crouch[0] ?? this.idle[0] ?? null, yOffset: 0, anchorCenterY: false };

      case 'JUMP': {
        if (Math.abs(vx) > 4.2 && this.run.length) {
          return { frame: this.jumpUp[0] ?? this.run[0] ?? null, yOffset: -6, anchorCenterY: false };
        }
        return { frame: this.jumpUp[0] ?? this.idle[0] ?? null, yOffset: -6, anchorCenterY: false };
      }

      case 'BLOCK_STAND':
        return {
          frame: this.blocking[0] ?? this.parryCounter[0] ?? null,
          yOffset: 0,
          anchorCenterY: false,
        };

      case 'BLOCK_CROUCH':
        return {
          frame: this.parryCounter[0] ?? this.blocking[0] ?? this.crouch[0] ?? null,
          yOffset: 0,
          anchorCenterY: false,
        };

      case 'PUNCH': {
        if (f < 2) {
          return { frame: this.idle[1] ?? this.punch[0] ?? null, yOffset: 0, anchorCenterY: false };
        }
        return { frame: this.punch[0] ?? this.idle[0] ?? null, yOffset: 0, anchorCenterY: false };
      }

      case 'HEAVY_PUNCH': {
        const idx = f < 6 ? 0 : 1;
        return {
          frame: this.heavyOverhead[idx] ?? this.punch[0] ?? null,
          yOffset: 0,
          anchorCenterY: false,
        };
      }

      case 'LOW_SLASH': {
        const idx = f < 5 ? 0 : 1;
        return {
          frame: this.swordSlashCombo[idx] ?? this.lowPunch[0] ?? null,
          yOffset: 0,
          anchorCenterY: false,
        };
      }

      case 'COMBO_STRIKE':
        return {
          frame: this.teleportPunch[0] ?? this.punch[0] ?? null,
          yOffset: 0,
          anchorCenterY: false,
        };

      case 'KICK':
        return {
          frame:
            f < 4
              ? (this.idle[1] ?? this.highKick[0] ?? null)
              : (this.highKick[0] ?? this.idle[0] ?? null),
          yOffset: 0,
          anchorCenterY: false,
        };

      case 'LOW_KICK':
        return {
          frame: this.lowPunch[0] ?? this.sweep[0] ?? null,
          yOffset: 0,
          anchorCenterY: false,
        };

      case 'HEAVY_KICK':
      case 'SPIN_SLASH': {
        const idx = Math.min(this.spinningKick.length - 1, Math.floor(f / 5));
        return {
          frame: this.spinningKick[idx] ?? this.highKick[0] ?? null,
          yOffset: 0,
          anchorCenterY: false,
        };
      }

      case 'UPPERCUT': {
        if (f < 4) {
          return { frame: this.crouch[0] ?? this.uppercut[0] ?? null, yOffset: 0, anchorCenterY: false };
        }
        if (f < 20) {
          return { frame: this.uppercut[0] ?? this.punch[0] ?? null, yOffset: 0, anchorCenterY: false };
        }
        return { frame: this.idle[1] ?? this.idle[0] ?? null, yOffset: 0, anchorCenterY: false };
      }

      case 'SWEEP': {
        if (f < 4 || f >= 21) {
          return { frame: this.crouch[0] ?? this.sweep[0] ?? null, yOffset: 0, anchorCenterY: false };
        }
        return { frame: this.sweep[0] ?? this.crouch[0] ?? null, yOffset: 0, anchorCenterY: false };
      }

      case 'AIR_PUNCH':
        return {
          frame: this.airPunch[0] ?? this.jumpUp[0] ?? null,
          yOffset: -6,
          anchorCenterY: false,
        };

      case 'AIR_KICK': {
        const idx = f < 5 ? 0 : 1;
        return {
          frame: this.airKick[idx] ?? this.airKick[0] ?? null,
          yOffset: -6,
          anchorCenterY: false,
        };
      }

      case 'SPECIAL': {
        if (f < 7) {
          return {
            frame: this.spearPrep[0] ?? this.spearThrowBody[0] ?? null,
            yOffset: 0,
            anchorCenterY: false,
          };
        }
        if (f < 13) {
          return {
            frame: this.spearThrowBody[0] ?? this.extendedSpearBody[0] ?? null,
            yOffset: 0,
            anchorCenterY: false,
          };
        }
        if (f < 19) {
          return {
            frame: this.extendedSpearBody[0] ?? this.spearThrowBody[0] ?? null,
            yOffset: 0,
            anchorCenterY: false,
          };
        }
        const pullIdx = Math.min(this.spearPull.length - 1, Math.floor((f - 19) / 3));
        return {
          frame: this.spearPull[pullIdx] ?? this.getOverHereBody[0] ?? null,
          yOffset: 0,
          anchorCenterY: false,
        };
      }

      case 'HITSTUN': {
        const idx = f < 5 ? 0 : f < 11 ? 1 : 2;
        return {
          frame: this.guardBreak[idx] ?? this.guardBreak[0] ?? null,
          yOffset: 0,
          anchorCenterY: false,
        };
      }

      case 'STUN_PULLED':
        return {
          frame: this.guardBreak[1] ?? this.guardBreak[0] ?? null,
          yOffset: 0,
          anchorCenterY: false,
        };

      case 'FROZEN':
        return {
          frame: this.guardBreak[1] ?? this.idle[0] ?? null,
          yOffset: 0,
          anchorCenterY: false,
        };

      case 'LAUNCHED':
        return {
          frame: this.guardBreak[2] ?? this.gettingUp[0] ?? null,
          yOffset: -55,
          anchorCenterY: true,
        };

      case 'KNOCKDOWN': {
        const frame = f < 9 ? (this.guardBreak[2] ?? this.gettingUp[0]) : (this.gettingUp[0] ?? null);
        return { frame: frame ?? null, yOffset: 0, anchorCenterY: false };
      }

      case 'GROUNDED':
      case 'DEFEATED':
        return {
          frame: this.gettingUp[0] ?? this.guardBreak[2] ?? null,
          yOffset: 0,
          anchorCenterY: false,
        };

      case 'WAKEUP': {
        const idx = Math.min(this.gettingUp.length - 1, Math.floor(f / 5));
        return {
          frame: this.gettingUp[idx] ?? this.idle[0] ?? null,
          yOffset: 0,
          anchorCenterY: false,
        };
      }

      case 'DIZZY':
        return {
          frame: pickLoop(this.dizzy, 10) ?? this.dizzy[0] ?? null,
          yOffset: 0,
          anchorCenterY: false,
        };

      case 'VICTORY': {
        const idx = Math.floor(f / 18) % Math.max(1, this.victory.length);
        return {
          frame: this.victory[idx] ?? this.victory[0] ?? null,
          yOffset: 0,
          anchorCenterY: false,
        };
      }

      case 'FATALITY_EXEC': {
        if (fatalityPhase < 44) {
          return {
            frame: this.groundFlameCaster[0] ?? this.victory[0] ?? null,
            yOffset: 0,
            anchorCenterY: false,
          };
        }
        return {
          frame: this.fireBreath[0] ?? this.victory[1] ?? null,
          yOffset: 0,
          anchorCenterY: false,
        };
      }

      case 'FATALITY_VICTIM':
        return {
          frame: this.guardBreak[2] ?? this.dizzy[1] ?? null,
          yOffset: 0,
          anchorCenterY: false,
        };

      default:
        return { frame: this.idle[0] ?? null, yOffset: 0, anchorCenterY: false };
    }
  }

  public getFrameForFighter(fighter: Fighter): {
    frame: ScorpionFrame | null;
    yOffset: number;
    anchorCenterY: boolean;
  } {
    return this.getFrameForState(
      fighter.state,
      fighter.stateFrame,
      fighter.vx,
      fighter.fatalityPhase
    );
  }

  private drawFxCentered(
    ctx: CanvasRenderingContext2D,
    fxFrame: ScorpionFrame | undefined,
    cx: number,
    cy: number,
    alpha = 1,
    rotation = 0,
    anchorBottom = false
  ): void {
    if (!fxFrame || alpha <= 0.01) return;
    const dw = fxFrame.sw * fxFrame.scale;
    const dh = fxFrame.sh * fxFrame.scale;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.globalAlpha *= alpha;
    ctx.translate(cx, cy);
    if (rotation !== 0) ctx.rotate(rotation);
    ctx.drawImage(
      fxFrame.canvas,
      fxFrame.sx,
      fxFrame.sy,
      fxFrame.sw,
      fxFrame.sh,
      -fxFrame.anchorX * fxFrame.scale,
      anchorBottom ? -dh : -dh * 0.5,
      dw,
      dh
    );
    ctx.restore();
  }

  public drawScorpion(
    ctx: CanvasRenderingContext2D,
    fighter: Fighter,
    tick: number
  ): boolean {
    if (!this.ready) return false;
    if (fighter.shattered) return true;

    const { frame, yOffset, anchorCenterY } = this.getFrameForFighter(fighter);
    if (!frame) return false;

    const b = this.blendState.get(fighter.playerIndex) ?? {
      last: null,
      prev: null,
      alpha: 0,
    };
    if (b.last && b.last !== frame) {
      b.prev = b.last;
      b.alpha = 0.2;
    } else {
      b.alpha = Math.max(0, b.alpha - 0.1);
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

    const drawW = frame.sw * s;
    const drawH = frame.sh * s;
    const offX = -frame.anchorX * s;
    const offY = anchorCenterY
      ? -drawH * 0.5 + yOffset
      : -frame.anchorY * s + yOffset;

    // 2. Afterimages during dashes, dodges & special bursts
    for (const ghost of fighter.afterimages) {
      const ghostPose = this.getFrameForState(ghost.state, ghost.stateFrame, 0, 0);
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
      ctx.imageSmoothingEnabled = false;
      ctx.globalAlpha = ghost.alpha * 0.52;
      ctx.translate(ghost.x, ghost.y);
      ctx.scale(ghost.facing, 1);
      ctx.translate(gMotion.offsetX, gMotion.offsetY);
      ctx.rotate(gMotion.tiltRad);
      ctx.scale(gMotion.scaleX, gMotion.scaleY);
      ctx.drawImage(gf.canvas, gf.sx, gf.sy, gf.sw, gf.sh, gox, goy, gw, gh);
      ctx.restore();
    }

    // 3. Main kinetic transform + pixel-crisp sprite draw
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
    const hasTilt = Math.abs(motion.tiltRad) > 0.005;

    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.translate(fighter.x, fighter.y);
    ctx.scale(fighter.facing, 1);
    ctx.translate(motion.offsetX, motion.offsetY);
    if (hasTilt) ctx.rotate(motion.tiltRad);
    ctx.scale(motion.scaleX, motion.scaleY);

    if (fighter.invulnTimer > 0 && Math.floor(tick / 3) % 2 === 0) {
      ctx.globalAlpha = 0.65;
    }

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

    if (fighter.hitFlashTimer > 0) {
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.6;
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
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 1;
    }

    // 4. Synchronized pixel-art FX from the sprite sheet
    const sf = fighter.stateFrame;

    // Slash arcs on active melee strikes
    if (
      (fighter.state === 'PUNCH' || fighter.state === 'LOW_SLASH' || fighter.state === 'HEAVY_PUNCH') &&
      sf >= 4 &&
      sf <= 10 &&
      this.fxSlash.length > 0
    ) {
      const slashIdx = Math.min(this.fxSlash.length - 1, Math.floor((sf - 4) / 2));
      this.drawFxCentered(ctx, this.fxSlash[slashIdx], 52, -104, 0.85, 0);
    } else if (fighter.state === 'UPPERCUT' && sf >= 6 && sf <= 12 && this.fxSlash.length > 0) {
      const slashIdx = Math.min(this.fxSlash.length - 1, Math.floor((sf - 6) / 2));
      this.drawFxCentered(ctx, this.fxSlash[slashIdx], 30, -135, 0.9, -Math.PI * 0.45);
    }

    // Dust puffs on dashes, dodges, sweeps, and hard landings
    if (
      (fighter.state === 'DASH_FWD' || fighter.state === 'DASH_BACK') &&
      sf < 10 &&
      this.fxDust.length > 0
    ) {
      const dustIdx = Math.min(this.fxDust.length - 1, Math.floor(sf / 3));
      this.drawFxCentered(ctx, this.fxDust[dustIdx], -26, 4, 0.78 * (1 - sf / 11), 0, true);
    } else if (
      (fighter.state === 'DODGE_FWD' || fighter.state === 'DODGE_BACK') &&
      sf < 9 &&
      this.fxDust.length > 0
    ) {
      const dustIdx = Math.min(this.fxDust.length - 1, Math.floor(sf / 3));
      this.drawFxCentered(ctx, this.fxDust[dustIdx], -16, 4, 0.72 * (1 - sf / 10), 0, true);
    } else if (fighter.state === 'SWEEP' && sf >= 6 && sf <= 14 && this.fxDust.length > 0) {
      const dustIdx = Math.min(this.fxDust.length - 1, Math.floor((sf - 6) / 3));
      this.drawFxCentered(ctx, this.fxDust[dustIdx], 42, 4, 0.78, 0, true);
    } else if (fighter.landingTimer > 0 && this.fxDust.length > 0) {
      const dustIdx = Math.min(this.fxDust.length - 1, Math.floor((8 - fighter.landingTimer) / 3));
      this.drawFxCentered(ctx, this.fxDust[Math.max(0, dustIdx)], 0, 4, 0.65, 0, true);
    }

    // Teleport smoke on dodge start
    if (
      (fighter.state === 'DODGE_FWD' || fighter.state === 'DODGE_BACK') &&
      sf < 7 &&
      this.fxTeleportSmoke[0]
    ) {
      this.drawFxCentered(
        ctx,
        this.fxTeleportSmoke[0],
        0,
        4,
        0.75 * (1 - sf / 7),
        0,
        true
      );
    }

    // Hit impact burst
    if (fighter.state === 'HITSTUN' && sf < 7 && this.fxImpact.length > 0) {
      const impIdx = Math.min(this.fxImpact.length - 1, Math.floor(sf / 2));
      this.drawFxCentered(ctx, this.fxImpact[impIdx], 8, -108, 0.85 * (1 - sf / 8), 0);
    }

    // Fatality ground flame pillars & flame bursts
    if (fighter.state === 'FATALITY_EXEC') {
      if (fighter.fatalityPhase < 44 && this.fxGroundFlamePillars.length > 0) {
        const pIdx = Math.floor(tick / 4) % this.fxGroundFlamePillars.length;
        const p2Idx = (pIdx + 2) % this.fxGroundFlamePillars.length;
        this.drawFxCentered(ctx, this.fxGroundFlamePillars[pIdx], -88, 2, 0.92, 0, true);
        this.drawFxCentered(ctx, this.fxGroundFlamePillars[p2Idx], 92, 2, 0.92, 0, true);
      } else if (fighter.fatalityPhase >= 44 && this.fxFlameBurst.length > 0) {
        const fbIdx = Math.floor(tick / 4) % this.fxFlameBurst.length;
        this.drawFxCentered(ctx, this.fxFlameBurst[fbIdx], 195, -52, 0.88, 0, true);
      }
    }

    // Block shield shimmer
    if (fighter.state === 'BLOCK_STAND' || fighter.state === 'BLOCK_CROUCH') {
      const shieldY = fighter.state === 'BLOCK_CROUCH' ? -60 : -95;
      ctx.globalCompositeOperation = 'source-over';
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.55)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(18, shieldY, 34, -Math.PI * 0.42, Math.PI * 0.42);
      ctx.stroke();
    }

    // Frozen ice block if hit by Sub-Zero's Ice Orb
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

  public drawSpearProjectile(
    ctx: CanvasRenderingContext2D,
    originX: number,
    originY: number,
    tipX: number,
    tipY: number,
    dir: 1 | -1
  ): boolean {
    if (!this.ready || !this.spearProjectile) return false;
    const f = this.spearProjectile;
    const dist = Math.abs(tipX - originX);
    if (dist < 10) return false;

    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.translate(originX, originY);
    ctx.scale(dir, 1);
    const h = f.sh * f.scale;
    const yOff = -h / 2 + (tipY - originY) * 0.1;
    const maxUnstretched = f.sw * f.scale;

    if (dist <= maxUnstretched) {
      const srcPortion = dist / maxUnstretched;
      const sx = f.sx + f.sw * (1 - srcPortion);
      const sw = Math.max(4, f.sw * srcPortion);
      ctx.drawImage(f.canvas, sx, f.sy, sw, f.sh, 0, yOff, dist, h);
    } else {
      const headSrcW = 40;
      const headDrawW = headSrcW * f.scale;
      const chainSrcW = f.sw - headSrcW;
      const chainTileDrawW = chainSrcW * f.scale;
      const chainDrawW = Math.max(0, dist - headDrawW);

      let drawn = 0;
      while (drawn < chainDrawW) {
        const segW = Math.min(chainTileDrawW, chainDrawW - drawn);
        const srcSegW = Math.max(2, (segW / chainTileDrawW) * chainSrcW);
        ctx.drawImage(f.canvas, f.sx, f.sy, srcSegW, f.sh, drawn, yOff, segW, h);
        drawn += segW;
      }

      ctx.drawImage(
        f.canvas,
        f.sx + f.sw - headSrcW,
        f.sy,
        headSrcW,
        f.sh,
        chainDrawW,
        yOff,
        headDrawW,
        h
      );
    }
    ctx.restore();
    return true;
  }

  public getIdlePreviewFrame(): ScorpionFrame | null {
    if (!this.ready) return null;
    return this.idle[0] ?? this.victory[0] ?? null;
  }
}
