import { ARENA_LEFT, ARENA_RIGHT, CANVAS_HEIGHT, CANVAS_WIDTH, GROUND_Y, TempleArena } from './arena';
import { ArcadeAudio } from './audio';
import { computePose, drawFighter } from './fighterRenderer';
import { ScorpionSpriteBank } from './scorpionSprites';
import { SubZeroSpriteBank } from './subzeroSprites';
import { GokuSpriteBank } from './gokuSprites';
import { KratosSpriteBank } from './kratosSprites';
import { McRataoSpriteBank } from './mcRataoSprites';
import { LucarioSpriteBank } from './lucarioSprites';
import { JotaroSpriteBank } from './jotaroSprites';
import { BarbieSpriteBank } from './barbieSprites';
import { ZeGotinhaSpriteBank } from './zeGotinhaSprites';
import { GhostFaceSpriteBank } from './ghostFaceSprites';
import { ArroganteSpriteBank } from './arroganteSprites';
import { XandynhoSpriteBank } from './xandynhoSprites';
import {
  AiDifficulty,
  AttackSpec,
  BloodDecal,
  Fighter,
  FighterId,
  FighterState,
  GameMode,
  GameSnapshot,
  KeyBindingsConfig,
  MatchPhase,
  Particle,
  PlayerInput,
  PlayerKeyBindings,
  Projectile,
  Rect,
  StageId,
  StageSelection,
} from './types';

export const DEFAULT_KEY_BINDINGS: KeyBindingsConfig = {
  p1: {
    left: 'KeyA',
    right: 'KeyD',
    up: 'KeyW',
    down: 'KeyS',
    punch: 'KeyF',
    kick: 'KeyG',
    block: 'KeyH',
    special: 'KeyR',
    power2: 'KeyQ',
    dodge: 'KeyE',
  },
  p2: {
    left: 'ArrowLeft',
    right: 'ArrowRight',
    up: 'ArrowUp',
    down: 'ArrowDown',
    punch: 'KeyJ',
    kick: 'KeyK',
    block: 'KeyL',
    special: 'KeyU',
    power2: 'KeyI',
    dodge: 'KeyO',
  },
};

const GRAVITY = 0.85;
const JUMP_VY = -17.5;
const HOP_PEAK_HEIGHT = 80;
const WALK_FWD_SPEED = 5.4;
const WALK_BACK_SPEED = 4.3;
const DASH_FWD_SPEED = 15.8;
const DASH_BACK_SPEED = 13.0;
const DASH_ACTIVE_FRAMES = 10;
const DASH_TOTAL_FRAMES = 13;
const DOUBLE_TAP_WINDOW = 16;
const INPUT_BUFFER_FRAMES = 7;
const ROUND_TIME_SECONDS = 99;
const FINISH_HIM_FRAMES = 300; // 5 seconds at 60fps

const ATTACK_SPECS: Record<string, AttackSpec> = {
  PUNCH: {
    startup: 4,
    active: 5,
    recovery: 8,
    damage: 8,
    chipDamage: 1,
    hitstun: 14,
    blockstun: 9,
    hitstop: 2,
    pushback: 16,
    shake: 4,
    height: 'high',
  },
  AIR_PUNCH: {
    startup: 3,
    active: 8,
    recovery: 6,
    damage: 10,
    chipDamage: 2,
    hitstun: 16,
    blockstun: 10,
    hitstop: 3,
    pushback: 18,
    shake: 5,
    height: 'overhead',
  },
  KICK: {
    startup: 6,
    active: 6,
    recovery: 11,
    damage: 12,
    chipDamage: 2,
    hitstun: 18,
    blockstun: 11,
    hitstop: 3,
    pushback: 24,
    shake: 6,
    height: 'high',
  },
  AIR_KICK: {
    startup: 4,
    active: 10,
    recovery: 6,
    damage: 13,
    chipDamage: 2,
    hitstun: 18,
    blockstun: 12,
    hitstop: 3,
    pushback: 24,
    shake: 7,
    height: 'overhead',
  },
  UPPERCUT: {
    startup: 6,
    active: 7,
    recovery: 16,
    damage: 20,
    chipDamage: 3,
    hitstun: 28,
    blockstun: 14,
    hitstop: 5,
    pushback: 32,
    shake: 15,
    height: 'mid',
    launches: true,
  },
  SWEEP: {
    startup: 6,
    active: 7,
    recovery: 14,
    damage: 13,
    chipDamage: 2,
    hitstun: 24,
    blockstun: 12,
    hitstop: 4,
    pushback: 20,
    shake: 9,
    height: 'low',
    knockdown: true,
  },
  LOW_SLASH: {
    startup: 4,
    active: 6,
    recovery: 9,
    damage: 8,
    chipDamage: 1,
    hitstun: 16,
    blockstun: 10,
    hitstop: 3,
    pushback: 18,
    shake: 5,
    height: 'low',
  },
  CHARGE_SLASH: {
    startup: 6,
    active: 10,
    recovery: 11,
    damage: 16,
    chipDamage: 3,
    hitstun: 22,
    blockstun: 14,
    hitstop: 4,
    pushback: 30,
    shake: 10,
    height: 'mid',
  },
  SPIN_SLASH: {
    startup: 5,
    active: 14,
    recovery: 12,
    damage: 13,
    chipDamage: 3,
    hitstun: 22,
    blockstun: 13,
    hitstop: 4,
    pushback: 26,
    shake: 11,
    height: 'mid',
    knockdown: true,
  },
  DRAGON_FIST: {
    startup: 5,
    active: 12,
    recovery: 11,
    damage: 14,
    chipDamage: 3,
    hitstun: 24,
    blockstun: 14,
    hitstop: 4,
    pushback: 32,
    shake: 12,
    height: 'mid',
    launches: true,
  },
  SPARTAN_RUSH: {
    startup: 4,
    active: 12,
    recovery: 10,
    damage: 13,
    chipDamage: 3,
    hitstun: 22,
    blockstun: 13,
    hitstop: 4,
    pushback: 30,
    shake: 11,
    height: 'mid',
    knockdown: true,
  },
  GROUND_SLAM: {
    startup: 9,
    active: 8,
    recovery: 13,
    damage: 15,
    chipDamage: 3,
    hitstun: 26,
    blockstun: 14,
    hitstop: 5,
    pushback: 28,
    shake: 16,
    height: 'low',
    knockdown: true,
  },
  SPARTAN_ROAR: {
    startup: 3,
    active: 14,
    recovery: 11,
    damage: 12,
    chipDamage: 3,
    hitstun: 24,
    blockstun: 12,
    hitstop: 5,
    pushback: 38,
    shake: 14,
    height: 'mid',
    launches: true,
  },
  HEAVY_PUNCH: {
    startup: 7,
    active: 6,
    recovery: 12,
    damage: 12,
    chipDamage: 2,
    hitstun: 20,
    blockstun: 12,
    hitstop: 4,
    pushback: 26,
    shake: 8,
    height: 'mid',
  },
  HEAVY_KICK: {
    startup: 8,
    active: 7,
    recovery: 14,
    damage: 13,
    chipDamage: 2,
    hitstun: 22,
    blockstun: 13,
    hitstop: 4,
    pushback: 30,
    shake: 9,
    height: 'high',
    knockdown: true,
  },
  LOW_KICK: {
    startup: 4,
    active: 6,
    recovery: 9,
    damage: 8,
    chipDamage: 1,
    hitstun: 15,
    blockstun: 9,
    hitstop: 2,
    pushback: 16,
    shake: 4,
    height: 'low',
  },
  COMBO_STRIKE: {
    startup: 5,
    active: 11,
    recovery: 10,
    damage: 11,
    chipDamage: 2,
    hitstun: 22,
    blockstun: 12,
    hitstop: 4,
    pushback: 26,
    shake: 9,
    height: 'mid',
  },
  RATAO_FURACAO: {
    startup: 4,
    active: 22,
    recovery: 10,
    damage: 12,
    chipDamage: 3,
    hitstun: 24,
    blockstun: 14,
    hitstop: 4,
    pushback: 28,
    shake: 12,
    height: 'mid',
    launches: true,
  },
  RATAO_CHUTE_RELAMPAGO: {
    startup: 5,
    active: 9,
    recovery: 11,
    damage: 13,
    chipDamage: 3,
    hitstun: 24,
    blockstun: 13,
    hitstop: 4,
    pushback: 32,
    shake: 11,
    height: 'mid',
    knockdown: true,
  },
  RATAO_COMBO_SUPREMO: {
    startup: 4,
    active: 15,
    recovery: 12,
    damage: 10,
    chipDamage: 3,
    hitstun: 28,
    blockstun: 16,
    hitstop: 5,
    pushback: 34,
    shake: 15,
    height: 'mid',
    launches: true,
  },
  RATAO_EXPLOSAO: {
    startup: 10,
    active: 10,
    recovery: 14,
    damage: 16,
    chipDamage: 4,
    hitstun: 28,
    blockstun: 15,
    hitstop: 6,
    pushback: 36,
    shake: 18,
    height: 'mid',
    knockdown: true,
  },
  LUCARIO_AURA_DASH: {
    startup: 4,
    active: 12,
    recovery: 9,
    damage: 13,
    chipDamage: 2,
    hitstun: 22,
    blockstun: 13,
    hitstop: 4,
    pushback: 30,
    shake: 11,
    height: 'mid',
    knockdown: true,
  },
  LUCARIO_AURA_PULSE: {
    startup: 6,
    active: 9,
    recovery: 11,
    damage: 14,
    chipDamage: 3,
    hitstun: 24,
    blockstun: 13,
    hitstop: 4,
    pushback: 34,
    shake: 12,
    height: 'mid',
    launches: true,
  },
  LUCARIO_SUPER: {
    startup: 9,
    active: 12,
    recovery: 12,
    damage: 18,
    chipDamage: 4,
    hitstun: 28,
    blockstun: 16,
    hitstop: 6,
    pushback: 38,
    shake: 17,
    height: 'mid',
    launches: true,
  },
  JOTARO_ORA_RUSH: {
    startup: 4,
    active: 16,
    recovery: 10,
    damage: 8,
    chipDamage: 2,
    hitstun: 24,
    blockstun: 14,
    hitstop: 3,
    pushback: 26,
    shake: 10,
    height: 'mid',
  },
  JOTARO_STAR_SLAM: {
    startup: 7,
    active: 8,
    recovery: 12,
    damage: 15,
    chipDamage: 3,
    hitstun: 26,
    blockstun: 14,
    hitstop: 5,
    pushback: 30,
    shake: 15,
    height: 'overhead',
    knockdown: true,
  },
  JOTARO_TIME_STOP: {
    startup: 9,
    active: 10,
    recovery: 13,
    damage: 12,
    chipDamage: 3,
    hitstun: 28,
    blockstun: 15,
    hitstop: 6,
    pushback: 20,
    shake: 16,
    height: 'mid',
  },
  BARBIE_STAR_DASH: {
    startup: 4,
    active: 12,
    recovery: 9,
    damage: 13,
    chipDamage: 2,
    hitstun: 22,
    blockstun: 13,
    hitstop: 4,
    pushback: 30,
    shake: 11,
    height: 'mid',
    knockdown: true,
  },
  BARBIE_HEART_PULSE: {
    startup: 6,
    active: 10,
    recovery: 11,
    damage: 14,
    chipDamage: 3,
    hitstun: 24,
    blockstun: 13,
    hitstop: 4,
    pushback: 34,
    shake: 13,
    height: 'mid',
    launches: true,
  },
  BARBIE_SUPER: {
    startup: 9,
    active: 12,
    recovery: 12,
    damage: 18,
    chipDamage: 4,
    hitstun: 28,
    blockstun: 16,
    hitstop: 6,
    pushback: 38,
    shake: 17,
    height: 'mid',
    launches: true,
  },
  ZE_GOTINHA_SHIELD_DASH: {
    startup: 4,
    active: 12,
    recovery: 9,
    damage: 13,
    chipDamage: 2,
    hitstun: 22,
    blockstun: 13,
    hitstop: 4,
    pushback: 30,
    shake: 11,
    height: 'mid',
    knockdown: true,
  },
  ZE_GOTINHA_SUS_PULSE: {
    startup: 6,
    active: 10,
    recovery: 11,
    damage: 14,
    chipDamage: 3,
    hitstun: 24,
    blockstun: 13,
    hitstop: 4,
    pushback: 34,
    shake: 13,
    height: 'mid',
    launches: true,
  },
  ZE_GOTINHA_SUPER: {
    startup: 9,
    active: 12,
    recovery: 12,
    damage: 18,
    chipDamage: 4,
    hitstun: 28,
    blockstun: 16,
    hitstop: 6,
    pushback: 38,
    shake: 17,
    height: 'mid',
    launches: true,
  },
  GHOSTFACE_SHADOW_LUNGE: {
    startup: 4,
    active: 12,
    recovery: 9,
    damage: 13,
    chipDamage: 2,
    hitstun: 22,
    blockstun: 13,
    hitstop: 4,
    pushback: 30,
    shake: 11,
    height: 'mid',
    knockdown: true,
  },
  GHOSTFACE_CRIMSON_SLASH: {
    startup: 6,
    active: 10,
    recovery: 11,
    damage: 14,
    chipDamage: 3,
    hitstun: 24,
    blockstun: 14,
    hitstop: 5,
    pushback: 34,
    shake: 13,
    height: 'mid',
    launches: true,
  },
  GHOSTFACE_SUPER: {
    startup: 8,
    active: 14,
    recovery: 11,
    damage: 18,
    chipDamage: 4,
    hitstun: 28,
    blockstun: 16,
    hitstop: 6,
    pushback: 38,
    shake: 17,
    height: 'mid',
    launches: true,
  },
  ARROGANTE_CROWN_DASH: {
    startup: 4,
    active: 12,
    recovery: 9,
    damage: 13,
    chipDamage: 2,
    hitstun: 22,
    blockstun: 13,
    hitstop: 4,
    pushback: 30,
    shake: 11,
    height: 'mid',
    knockdown: true,
  },
  ARROGANTE_SLIDE_SHOT: {
    startup: 6,
    active: 12,
    recovery: 10,
    damage: 14,
    chipDamage: 3,
    hitstun: 24,
    blockstun: 14,
    hitstop: 5,
    pushback: 34,
    shake: 13,
    height: 'low',
    launches: true,
  },
  ARROGANTE_SUPER: {
    startup: 8,
    active: 14,
    recovery: 11,
    damage: 18,
    chipDamage: 4,
    hitstun: 28,
    blockstun: 16,
    hitstop: 6,
    pushback: 38,
    shake: 17,
    height: 'mid',
    launches: true,
  },
  XANDYNHO_KEYTAR_RUSH: {
    startup: 4,
    active: 12,
    recovery: 9,
    damage: 13,
    chipDamage: 2,
    hitstun: 22,
    blockstun: 13,
    hitstop: 4,
    pushback: 30,
    shake: 11,
    height: 'mid',
    knockdown: true,
  },
  XANDYNHO_BASS_DROP: {
    startup: 6,
    active: 11,
    recovery: 11,
    damage: 15,
    chipDamage: 3,
    hitstun: 26,
    blockstun: 14,
    hitstop: 5,
    pushback: 34,
    shake: 14,
    height: 'low',
    launches: true,
  },
  XANDYNHO_SUPER: {
    startup: 8,
    active: 14,
    recovery: 12,
    damage: 18,
    chipDamage: 4,
    hitstun: 28,
    blockstun: 16,
    hitstop: 6,
    pushback: 38,
    shake: 18,
    height: 'mid',
    launches: true,
  },
};

const RATAO_ENERGY_COST: Record<string, number> = {
  RATAO_BOLA_ENERGIA: 20,
  RATAO_TELEPORTE: 25,
  RATAO_CHUTE_RELAMPAGO: 30,
  RATAO_FANTASMA: 30,
  RATAO_FURACAO: 35,
  RATAO_AURA: 35,
  RATAO_KAMEHAMEHA: 40,
  RATAO_EXPLOSAO: 45,
  RATAO_COMBO_SUPREMO: 50,
  RATAO_CHUVA: 55,
};

const SPECIAL_STATE_ENERGY_COST: Partial<Record<FighterState, number>> = {
  // Goku
  DRAGON_FIST: 25,
  KAMEHAMEHA: 40,
  // Kratos
  SPARTAN_RUSH: 25,
  SPIN_SLASH: 25,
  GROUND_SLAM: 35,
  SPARTAN_ROAR: 35,
  // Lucario
  LUCARIO_AURA_DASH: 25,
  LUCARIO_AURA_PULSE: 30,
  LUCARIO_SUPER: 50,
  // Jotaro
  JOTARO_ORA_RUSH: 25,
  JOTARO_STAR_SLAM: 30,
  JOTARO_TIME_STOP: 55,
  // Barbie
  BARBIE_STAR_DASH: 25,
  BARBIE_HEART_PULSE: 30,
  BARBIE_SUPER: 50,
  // Zé Gotinha
  ZE_GOTINHA_SHIELD_DASH: 25,
  ZE_GOTINHA_SUS_PULSE: 30,
  ZE_GOTINHA_SUPER: 50,
  // Ghost Face
  GHOSTFACE_SHADOW_LUNGE: 25,
  GHOSTFACE_CRIMSON_SLASH: 30,
  GHOSTFACE_SUPER: 50,
  // Arrogante
  ARROGANTE_CROWN_DASH: 25,
  ARROGANTE_SLIDE_SHOT: 30,
  ARROGANTE_SUPER: 50,
  // Xandynho
  XANDYNHO_KEYTAR_RUSH: 25,
  XANDYNHO_BASS_DROP: 30,
  XANDYNHO_SUPER: 50,
};

function isNormalAttackState(state: FighterState): boolean {
  return (
    state === 'PUNCH' ||
    state === 'LOW_SLASH' ||
    state === 'COMBO_STRIKE' ||
    state === 'HEAVY_PUNCH' ||
    state === 'KICK' ||
    state === 'LOW_KICK' ||
    state === 'HEAVY_KICK' ||
    state === 'AIR_PUNCH' ||
    state === 'AIR_KICK' ||
    state === 'UPPERCUT' ||
    state === 'SWEEP'
  );
}

function getSpecialMoveEnergyCost(id: FighterId, state: FighterState): number {
  if (id === 'subzerox') return 0; // Sub-Zero permanece exatamente como está
  if (id === 'mc_ratao') return RATAO_ENERGY_COST[state] ?? 20;
  if (state === 'SPECIAL') return 20;
  return SPECIAL_STATE_ENERGY_COST[state] ?? 25;
}

function rectsOverlap(a: Rect, b: Rect): boolean {
  return (
    a.x < b.x + b.w &&
    a.x + a.w > b.x &&
    a.y < b.y + b.h &&
    a.y + a.h > b.y
  );
}

function createFighter(playerIndex: 1 | 2, id: FighterId): Fighter {
  const isP1 = playerIndex === 1;
  return {
    playerIndex,
    id,
    name:
      id === 'kazan'
        ? 'SCORPION'
        : id === 'goku'
          ? 'GOKU'
          : id === 'kratos'
            ? 'KRATOS'
            : id === 'mc_ratao'
              ? 'MC RATÃO'
              : id === 'lucario'
                ? 'LUCARIO'
                : id === 'jotaro'
                  ? 'JOTARO'
                  : id === 'barbie'
                    ? 'BARBIE'
                    : id === 'ze_gotinha'
                      ? 'ZÉ GOTINHA'
                      : id === 'ghostface'
                        ? 'GHOST FACE'
                        : id === 'arrogante'
                          ? 'ARROGANTE'
                          : id === 'xandynho'
                            ? 'XANDYNHO'
                            : 'SUB-ZERO',
    title:
      id === 'kazan'
        ? 'Ninja do Fogo'
        : id === 'goku'
          ? 'Guerreiro Saiyajin'
          : id === 'kratos'
            ? 'Fantasma de Esparta'
            : id === 'mc_ratao'
              ? 'Rei do Beco'
              : id === 'lucario'
                ? 'Guardião da Aura'
                : id === 'jotaro'
                  ? 'Estrela de Platina'
                  : id === 'barbie'
                    ? 'Poder Rosa'
                    : id === 'ze_gotinha'
                      ? 'Guardião do SUS'
                      : id === 'ghostface'
                        ? 'Lâmina da Noite'
                        : id === 'arrogante'
                          ? 'Camisa 10'
                          : id === 'xandynho'
                            ? 'Mestre do Teclado'
                            : 'Ninja do Gelo',
    x: isP1 ? 360 : 920,
    y: GROUND_Y,
    vx: 0,
    vy: 0,
    facing: isP1 ? 1 : -1,
    hp: 100,
    maxHp: 100,
    trailHp: 100,
    energy: 100,
    maxEnergy: 100,
    wins: 0,
    state: 'IDLE',
    stateFrame: 0,
    attackHitRegistered: false,
    hitFlashTimer: 0,
    invulnTimer: 0,
    specialCooldown: 0,
    dodgeCooldown: 0,
    auraBuffTimer: 0,
    landingTimer: 0,
    comboStep: 0,
    frozenTimer: 0,
    pulledTargetX: 0,
    afterimages: [],
    bandPoints: [
      { x: 0, y: 0 },
      { x: -12, y: 4 },
      { x: -24, y: 10 },
    ],
    lastPunchPressFrame: -100,
    lastKickPressFrame: -100,
    comboCount: 0,
    comboDisplayTimer: 0,
    lastLeftTapFrame: -100,
    lastRightTapFrame: -100,
    lastBlockCancelFrame: -100,
    wavedashChain: 0,
    jumpHeldFrames: 0,
    isHop: false,
    landingSquash: 0,
    bufferedAction: null,
    fatalityPhase: 0,
    shattered: false,
  };
}

export class FightingGameEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  public audio: ArcadeAudio;
  private arena: TempleArena;
  private scorpionSprites: ScorpionSpriteBank;
  private subZeroSprites: SubZeroSpriteBank;
  private gokuSprites: GokuSpriteBank;
  private kratosSprites: KratosSpriteBank;
  private mcRataoSprites: McRataoSpriteBank;
  private lucarioSprites: LucarioSpriteBank;
  private jotaroSprites: JotaroSpriteBank;
  private barbieSprites: BarbieSpriteBank;
  private zeGotinhaSprites: ZeGotinhaSpriteBank;
  private ghostFaceSprites: GhostFaceSpriteBank;
  private arroganteSprites: ArroganteSpriteBank;
  private xandynhoSprites: XandynhoSpriteBank;

  private p1: Fighter;
  private p2: Fighter;
  private p1FighterId: FighterId = 'kazan';
  private p2FighterId: FighterId = 'subzerox';
  private stageSelection: StageSelection = 'auto';
  private gameMode: GameMode = 'vs_ai';
  private aiDifficulty: AiDifficulty = 'medium';
  private projectiles: Projectile[] = [];
  private particles: Particle[] = [];
  private decals: BloodDecal[] = [];

  private aiBrain = {
    decisionTimer: 0,
    actionTimer: 0,
    mode: 'neutral' as 'neutral' | 'approach' | 'retreat' | 'block_stand' | 'block_crouch' | 'jump_in',
    comboQueue: 0,
    attackQueued: null as null | 'punch' | 'kick' | 'uppercut' | 'sweep' | 'special' | 'power2' | 'dodge',
    attackDir: 0 as -1 | 0 | 1,
    attackDown: false,
    attackUp: false,
    attackBlock: false,
    jumpHoldTimer: 0,
    dashTapFrames: 0,
    dashDir: 0 as -1 | 0 | 1,
    fatalityChance: null as boolean | null,
    prevHeld: {
      left: false,
      right: false,
      up: false,
      down: false,
      punch: false,
      kick: false,
      block: false,
      special: false,
      power2: false,
      dodge: false,
    },
  };

  private phase: MatchPhase = 'TITLE';
  private phaseFrame = 0;
  private roundNumber = 1;
  private timerFrames = ROUND_TIME_SECONDS * 60;
  private hitstopFrames = 0;
  private shakeIntensity = 0;
  private tick = 0;
  private projectileSeq = 1;

  private winnerIndex: 1 | 2 | null = null;
  private roundWinnerIndex: 1 | 2 | null = null;
  private fatalityTriggered = false;
  private fatalityWinnerIndex: 1 | 2 | null = null;
  private fatalityDarkness = 0;
  private cameraZoom = 1;
  private cameraFocusX = CANVAS_WIDTH / 2;
  private cameraFocusY = CANVAS_HEIGHT / 2;
  private announcement = '';
  private announcementSub = '';

  // Buffered pending attack during FINISH_HIM so F+G / J+K has forgiving timing
  private pendingFinishAttack: Record<1 | 2, { kind: 'PUNCH' | 'KICK'; framesLeft: number } | null> = {
    1: null,
    2: null,
  };
  private noEnergyFlash: Record<1 | 2, number> = {
    1: 0,
    2: 0,
  };

  private keyBindings: KeyBindingsConfig = {
    p1: { ...DEFAULT_KEY_BINDINGS.p1 },
    p2: { ...DEFAULT_KEY_BINDINGS.p2 },
  };
  private keysDown = new Set<string>();
  private keysJustPressed = new Set<string>();
  private virtualDown: Record<1 | 2, Set<keyof PlayerKeyBindings>> = {
    1: new Set(),
    2: new Set(),
  };
  private virtualJustPressed: Record<1 | 2, Set<keyof PlayerKeyBindings>> = {
    1: new Set(),
    2: new Set(),
  };
  private rafId: number | null = null;
  private lastTimestamp = 0;
  private accumulator = 0;
  private onSnapshot?: (snap: GameSnapshot) => void;

  constructor(canvas: HTMLCanvasElement, onSnapshot?: (snap: GameSnapshot) => void) {
    this.canvas = canvas;
    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('Could not acquire 2D canvas context');
    }
    this.ctx = context;
    this.audio = new ArcadeAudio();
    this.arena = new TempleArena();
    this.scorpionSprites = new ScorpionSpriteBank();
    this.subZeroSprites = new SubZeroSpriteBank();
    this.gokuSprites = new GokuSpriteBank();
    this.kratosSprites = new KratosSpriteBank();
    this.mcRataoSprites = new McRataoSpriteBank();
    this.lucarioSprites = new LucarioSpriteBank();
    this.jotaroSprites = new JotaroSpriteBank();
    this.barbieSprites = new BarbieSpriteBank();
    this.zeGotinhaSprites = new ZeGotinhaSpriteBank();
    this.ghostFaceSprites = new GhostFaceSpriteBank();
    this.arroganteSprites = new ArroganteSpriteBank();
    this.xandynhoSprites = new XandynhoSpriteBank();
    this.p1 = createFighter(1, 'kazan');
    this.p2 = createFighter(2, 'subzerox');
    this.onSnapshot = onSnapshot;
  }

  public start(): void {
    this.scorpionSprites.loadAll();
    this.subZeroSprites.loadAll();
    this.gokuSprites.loadAll();
    this.kratosSprites.loadAll();
    this.mcRataoSprites.loadAll();
    this.lucarioSprites.loadAll();
    this.jotaroSprites.loadAll();
    this.barbieSprites.loadAll();
    this.zeGotinhaSprites.loadAll();
    this.ghostFaceSprites.loadAll();
    this.arroganteSprites.loadAll();
    this.xandynhoSprites.loadAll();
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    this.lastTimestamp = performance.now();
    this.emitSnapshot();
    this.rafId = requestAnimationFrame(this.loop);
  }

  public destroy(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
  }

  public toggleMute(): boolean {
    this.audio.muted = !this.audio.muted;
    this.emitSnapshot();
    return this.audio.muted;
  }

  public getActiveStage(): StageId {
    if (this.stageSelection !== 'auto') return this.stageSelection;
    if (this.roundNumber === 1) return 'dragon_temple';
    if (this.roundNumber === 2) return 'cairo_sanctuary';
    return 'tenkaichi_arena';
  }

  public setGameMode(mode: GameMode): void {
    this.gameMode = mode;
    this.emitSnapshot();
  }

  public setAiDifficulty(difficulty: AiDifficulty): void {
    this.aiDifficulty = difficulty;
    this.emitSnapshot();
  }

  public setConfig(
    p1Id: FighterId,
    p2Id: FighterId,
    stageSelection: StageSelection,
    gameMode?: GameMode,
    aiDifficulty?: AiDifficulty
  ): void {
    this.p1FighterId = p1Id;
    this.p2FighterId = p2Id;
    this.stageSelection = stageSelection;
    if (gameMode) this.gameMode = gameMode;
    if (aiDifficulty) this.aiDifficulty = aiDifficulty;
    this.p1 = createFighter(1, p1Id);
    this.p2 = createFighter(2, p2Id);
    this.emitSnapshot();
  }

  public setKeyBindings(config: KeyBindingsConfig): void {
    this.keyBindings = {
      p1: { ...config.p1 },
      p2: { ...config.p2 },
    };
  }

  public setVirtualInput(
    player: 1 | 2,
    action: keyof PlayerKeyBindings,
    active: boolean
  ): void {
    if (player === 2 && this.gameMode === 'vs_ai') return;
    this.audio.unlock();
    const down = this.virtualDown[player];
    const jp = this.virtualJustPressed[player];
    if (active) {
      if (!down.has(action)) {
        jp.add(action);
      }
      down.add(action);
    } else {
      down.delete(action);
    }
  }

  public getFighterPreviewFrame(fighterId: FighterId, animTick = 0) {
    if (fighterId === 'kazan') return this.scorpionSprites.getIdlePreviewFrame();
    if (fighterId === 'goku') return this.gokuSprites.getIdlePreviewFrame();
    if (fighterId === 'kratos') return this.kratosSprites.getIdlePreviewFrame();
    if (fighterId === 'mc_ratao') return this.mcRataoSprites.getIdlePreviewFrame();
    if (fighterId === 'lucario') return this.lucarioSprites.getIdlePreviewFrame();
    if (fighterId === 'jotaro') return this.jotaroSprites.getIdlePreviewFrame();
    if (fighterId === 'barbie') return this.barbieSprites.getIdlePreviewFrame();
    if (fighterId === 'ze_gotinha') return this.zeGotinhaSprites.getIdlePreviewFrame();
    if (fighterId === 'ghostface') return this.ghostFaceSprites.getIdlePreviewFrame();
    if (fighterId === 'arrogante') return this.arroganteSprites.getIdlePreviewFrame();
    if (fighterId === 'xandynho') return this.xandynhoSprites.getIdlePreviewFrame(animTick);
    return this.subZeroSprites.getIdlePreviewFrame();
  }

  public returnToSelect(): void {
    this.phase = 'TITLE';
    this.phaseFrame = 0;
    this.announcement = '';
    this.announcementSub = '';
    this.projectiles = [];
    this.particles = [];
    this.decals = [];
    this.p1 = createFighter(1, this.p1FighterId);
    this.p2 = createFighter(2, this.p2FighterId);
    this.resetAiBrain();
    this.emitSnapshot();
  }

  public startMatch(
    p1Id?: FighterId,
    p2Id?: FighterId,
    stageSelection?: StageSelection,
    gameMode?: GameMode,
    aiDifficulty?: AiDifficulty
  ): void {
    this.audio.unlock();
    if (p1Id) this.p1FighterId = p1Id;
    if (p2Id) this.p2FighterId = p2Id;
    if (stageSelection) this.stageSelection = stageSelection;
    if (gameMode) this.gameMode = gameMode;
    if (aiDifficulty) this.aiDifficulty = aiDifficulty;
    this.p1 = createFighter(1, this.p1FighterId);
    this.p2 = createFighter(2, this.p2FighterId);
    this.roundNumber = 1;
    this.winnerIndex = null;
    this.roundWinnerIndex = null;
    this.fatalityTriggered = false;
    this.fatalityWinnerIndex = null;
    this.decals = [];
    this.resetRoundState();
    this.beginRoundIntro();
  }

  private resetAiBrain(): void {
    this.aiBrain = {
      decisionTimer: 8,
      actionTimer: 0,
      mode: 'neutral',
      comboQueue: 0,
      attackQueued: null,
      attackDir: 0,
      attackDown: false,
      attackUp: false,
      attackBlock: false,
      jumpHoldTimer: 0,
      dashTapFrames: 0,
      dashDir: 0,
      fatalityChance: null,
      prevHeld: {
        left: false,
        right: false,
        up: false,
        down: false,
        punch: false,
        kick: false,
        block: false,
        special: false,
        power2: false,
        dodge: false,
      },
    };
  }

  private resetRoundState(): void {
    const p1Wins = this.p1.wins;
    const p2Wins = this.p2.wins;
    this.p1 = createFighter(1, this.p1FighterId);
    this.p2 = createFighter(2, this.p2FighterId);
    this.p1.wins = p1Wins;
    this.p2.wins = p2Wins;
    this.projectiles = [];
    this.particles = [];
    this.timerFrames = ROUND_TIME_SECONDS * 60;
    this.hitstopFrames = 0;
    this.shakeIntensity = 0;
    this.fatalityDarkness = 0;
    this.cameraZoom = 1;
    this.cameraFocusX = CANVAS_WIDTH / 2;
    this.cameraFocusY = CANVAS_HEIGHT / 2;
    this.pendingFinishAttack = { 1: null, 2: null };
    this.noEnergyFlash = { 1: 0, 2: 0 };
    this.resetAiBrain();
  }

  private beginRoundIntro(): void {
    this.phase = 'ROUND_INTRO';
    this.phaseFrame = 0;
    const isFinal = this.p1.wins === 1 && this.p2.wins === 1;
    this.announcement = isFinal ? 'FINAL ROUND' : `ROUND ${this.roundNumber}`;
    this.announcementSub = '';
    this.audio.playAnnounce('round');
    this.emitSnapshot();
  }

  private handleKeyDown = (e: KeyboardEvent): void => {
    const code = e.code;
    const combatKeys = new Set<string>([
      ...Object.values(this.keyBindings.p1),
      ...Object.values(this.keyBindings.p2),
      'Space',
      'Enter',
    ]);
    if (combatKeys.has(code) && this.phase !== 'TITLE') {
      e.preventDefault();
    }

    this.audio.unlock();

    if (!this.keysDown.has(code)) {
      this.keysJustPressed.add(code);
    }
    this.keysDown.add(code);

    if (code === 'Enter' && this.phase === 'MATCH_OVER') {
      this.startMatch();
    }
    if (code === 'KeyM' && this.phase !== 'TITLE') {
      this.toggleMute();
    }
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    this.keysDown.delete(e.code);
  };

  private readPlayerInput(playerIndex: 1 | 2): PlayerInput {
    const k = this.keysDown;
    const jp = this.keysJustPressed;
    const b = playerIndex === 1 ? this.keyBindings.p1 : this.keyBindings.p2;
    const vDown = this.virtualDown[playerIndex];
    const vJp = this.virtualJustPressed[playerIndex];
    const hasDown = (act: keyof PlayerKeyBindings) => k.has(b[act]) || vDown.has(act);
    const hasJp = (act: keyof PlayerKeyBindings) => jp.has(b[act]) || vJp.has(act);

    return {
      left: hasDown('left'),
      right: hasDown('right'),
      up: hasDown('up'),
      down: hasDown('down'),
      punch: hasDown('punch'),
      kick: hasDown('kick'),
      block: hasDown('block'),
      special: hasDown('special'),
      power2: hasDown('power2'),
      dodge: hasDown('dodge'),
      leftJustPressed: hasJp('left'),
      rightJustPressed: hasJp('right'),
      blockJustPressed: hasJp('block'),
      punchJustPressed: hasJp('punch'),
      kickJustPressed: hasJp('kick'),
      upJustPressed: hasJp('up'),
      specialJustPressed: hasJp('special'),
      power2JustPressed: hasJp('power2'),
      dodgeJustPressed: hasJp('dodge'),
    };
  }

  private loop = (timestamp: number): void => {
    const dt = Math.min(50, timestamp - this.lastTimestamp);
    this.lastTimestamp = timestamp;
    this.accumulator += dt;

    const STEP = 1000 / 60;
    while (this.accumulator >= STEP) {
      this.fixedUpdate();
      this.keysJustPressed.clear();
      this.virtualJustPressed[1].clear();
      this.virtualJustPressed[2].clear();
      this.accumulator -= STEP;
    }

    this.render();
    this.rafId = requestAnimationFrame(this.loop);
  };

  private fixedUpdate(): void {
    this.tick++;
    const midX = (this.p1.x + this.p2.x) / 2;
    this.arena.update(this.tick, this.getActiveStage(), midX);
    this.updateParticles();

    // Decay residual yellow damage bars, cooldowns, buffs & energy regen smoothly
    for (const f of [this.p1, this.p2]) {
      if (f.trailHp > f.hp) {
        f.trailHp = Math.max(f.hp, f.trailHp - 0.35);
      }
      if (f.hitFlashTimer > 0) f.hitFlashTimer--;
      if (f.invulnTimer > 0) f.invulnTimer--;
      if (f.specialCooldown > 0) f.specialCooldown--;
      if (f.dodgeCooldown > 0) f.dodgeCooldown--;
      if (f.auraBuffTimer > 0) {
        f.auraBuffTimer--;
        if (this.tick % 4 === 0) {
          this.spawnParticle(
            f.x + (Math.random() - 0.5) * 46,
            f.y - 10 - Math.random() * 140,
            (Math.random() - 0.5) * 1.4,
            -2 - Math.random() * 2.5,
            3.5 + Math.random() * 2.5,
            '#facc15',
            'spark',
            16
          );
        }
      }
      if (f.landingTimer > 0) f.landingTimer--;
      if (this.noEnergyFlash[f.playerIndex] > 0) {
        this.noEnergyFlash[f.playerIndex]--;
      }
      if (
        this.phase === 'FIGHTING' &&
        f.energy < f.maxEnergy &&
        f.state !== 'DEFEATED' &&
        f.state !== 'FATALITY_VICTIM'
      ) {
        f.energy = Math.min(f.maxEnergy, f.energy + 0.12);
      }
      if (f.landingSquash > 0) f.landingSquash = Math.max(0, f.landingSquash - 0.14);
      if (f.comboDisplayTimer > 0) {
        f.comboDisplayTimer--;
        if (f.comboDisplayTimer === 0) f.comboCount = 0;
      }
      for (let i = f.afterimages.length - 1; i >= 0; i--) {
        f.afterimages[i].alpha -= 0.065;
        if (f.afterimages[i].alpha <= 0) f.afterimages.splice(i, 1);
      }
    }

    // Fade blood decals slowly over time
    for (let i = this.decals.length - 1; i >= 0; i--) {
      this.decals[i].alpha -= 0.0005;
      if (this.decals[i].alpha <= 0.02) this.decals.splice(i, 1);
    }

    this.shakeIntensity = 0;

    if (this.phase === 'TITLE') {
      this.p1.stateFrame++;
      this.p2.stateFrame++;
      return;
    }

    // Hitstop freezes combat simulation briefly while keeping particles/shake alive
    if (this.hitstopFrames > 0) {
      this.hitstopFrames--;
      return;
    }

    this.phaseFrame++;

    if (this.phase === 'ROUND_INTRO') {
      this.p1.stateFrame++;
      this.p2.stateFrame++;
      if (this.phaseFrame === 70) {
        this.announcement = 'FIGHT!';
        this.audio.playAnnounce('fight');
      } else if (this.phaseFrame >= 105) {
        this.phase = 'FIGHTING';
        this.phaseFrame = 0;
        this.announcement = '';
        this.emitSnapshot();
      }
      return;
    }

    if (this.phase === 'FIGHTING') {
      // Smoothly relax combat micro-zoom pulse back toward default 1.0 framing
      if (this.cameraZoom !== 1) {
        this.cameraZoom += (1 - this.cameraZoom) * 0.14;
        this.cameraFocusX += (CANVAS_WIDTH / 2 - this.cameraFocusX) * 0.14;
        this.cameraFocusY += (CANVAS_HEIGHT / 2 - this.cameraFocusY) * 0.14;
        if (Math.abs(this.cameraZoom - 1) < 0.002) {
          this.cameraZoom = 1;
          this.cameraFocusX = CANVAS_WIDTH / 2;
          this.cameraFocusY = CANVAS_HEIGHT / 2;
        }
      }
      if (this.tick % 60 === 0 && this.timerFrames > 0) {
        this.emitSnapshot();
      }
      if (this.timerFrames > 0) {
        this.timerFrames--;
      }

      const in1 = this.readPlayerInput(1);
      const in2 =
        this.gameMode === 'vs_ai'
          ? this.computeAiInput(this.p2, this.p1)
          : this.readPlayerInput(2);

      this.updateFighter(this.p1, this.p2, in1);
      this.updateFighter(this.p2, this.p1, in2);
      this.resolvePushbox();
      this.updateProjectiles();
      this.resolveMeleeCombat();

      // Check KO or Time Over
      if (this.p1.hp <= 0 || this.p2.hp <= 0 || this.timerFrames <= 0) {
        this.handleRoundEnd();
      }
      return;
    }

    if (this.phase === 'FINISH_HIM') {
      const winnerIdx = this.roundWinnerIndex!;
      const winner = winnerIdx === 1 ? this.p1 : this.p2;
      const loser = winnerIdx === 1 ? this.p2 : this.p1;

      const winInput =
        winnerIdx === 2 && this.gameMode === 'vs_ai'
          ? this.computeAiFinishInput(winner, loser)
          : this.readPlayerInput(winnerIdx);
      if (winInput.punchJustPressed) winner.lastPunchPressFrame = this.tick;
      if (winInput.kickJustPressed) winner.lastKickPressFrame = this.tick;

      // Check Fatality proximity & simultaneous F+G (P1) or J+K (P2)
      const dist = Math.abs(winner.x - loser.x);
      const nearVictim = dist <= 185 && winner.y >= GROUND_Y - 5;
      const comboPressed =
        Math.abs(winner.lastPunchPressFrame - winner.lastKickPressFrame) <= 9 &&
        this.tick - Math.max(winner.lastPunchPressFrame, winner.lastKickPressFrame) <= 9 &&
        (winInput.punch || winInput.kick);

      if (nearVictim && comboPressed) {
        this.pendingFinishAttack[winnerIdx] = null;
        this.startFatality(winner, loser);
        return;
      }

      // Buffer punch/kick slightly when near dizzy victim so simultaneous press isn't eaten by single jab
      if (nearVictim && (winInput.punchJustPressed || winInput.kickJustPressed)) {
        if (!this.pendingFinishAttack[winnerIdx]) {
          this.pendingFinishAttack[winnerIdx] = {
            kind: winInput.punchJustPressed ? 'PUNCH' : 'KICK',
            framesLeft: 7,
          };
        }
      }

      const buffered = this.pendingFinishAttack[winnerIdx];
      let effectiveInput = winInput;
      if (buffered) {
        effectiveInput = { ...winInput, punchJustPressed: false, kickJustPressed: false };
        buffered.framesLeft--;
        if (buffered.framesLeft <= 0) {
          if (buffered.kind === 'PUNCH') effectiveInput.punchJustPressed = true;
          else effectiveInput.kickJustPressed = true;
          this.pendingFinishAttack[winnerIdx] = null;
        }
      }

      const emptyInput: PlayerInput = {
        left: false,
        right: false,
        up: false,
        down: false,
        punch: false,
        kick: false,
        block: false,
        special: false,
        power2: false,
        dodge: false,
        leftJustPressed: false,
        rightJustPressed: false,
        blockJustPressed: false,
        punchJustPressed: false,
        kickJustPressed: false,
        upJustPressed: false,
        specialJustPressed: false,
        power2JustPressed: false,
        dodgeJustPressed: false,
      };

      this.updateFighter(winner, loser, effectiveInput);
      this.updateFighter(loser, winner, emptyInput);
      this.resolvePushbox();
      this.updateProjectiles();
      this.resolveMeleeCombat();

      // If winner hit dizzy loser with a regular attack or time ran out, finish normally
      if (loser.state !== 'DIZZY' || this.phaseFrame >= FINISH_HIM_FRAMES) {
        if (loser.state === 'DIZZY') {
          loser.state = 'KNOCKDOWN';
          loser.stateFrame = 0;
          loser.vy = -4;
        }
        this.enterRoundOver(winnerIdx, false);
      }
      return;
    }

    if (this.phase === 'FATALITY') {
      this.updateFatality();
      return;
    }

    if (this.phase === 'ROUND_OVER') {
      this.updatePhysicsOnly(this.p1);
      this.updatePhysicsOnly(this.p2);
      this.p1.stateFrame++;
      this.p2.stateFrame++;

      if (this.phaseFrame >= 140) {
        if (this.p1.wins >= 2 || this.p2.wins >= 2) {
          this.phase = 'MATCH_OVER';
          this.winnerIndex = this.p1.wins >= 2 ? 1 : 2;
          this.emitSnapshot();
        } else {
          this.roundNumber++;
          this.resetRoundState();
          this.beginRoundIntro();
        }
      }
      return;
    }

    if (this.phase === 'MATCH_OVER') {
      this.p1.stateFrame++;
      this.p2.stateFrame++;
    }
  }

  private handleRoundEnd(): void {
    this.projectiles = [];
    let winner: 1 | 2 | null = null;
    if (this.p1.hp <= 0 && this.p2.hp <= 0) {
      winner = null;
    } else if (this.p1.hp <= 0) {
      winner = 2;
    } else if (this.p2.hp <= 0) {
      winner = 1;
    } else {
      // Time over
      if (this.p1.hp > this.p2.hp) winner = 1;
      else if (this.p2.hp > this.p1.hp) winner = 2;
      else winner = null;
    }

    if (winner === null) {
      this.roundWinnerIndex = null;
      this.announcement = 'EMPATE';
      this.announcementSub = 'ROUND ANULADO';
      this.audio.playAnnounce('round');
      this.phase = 'ROUND_OVER';
      this.phaseFrame = 0;
      this.emitSnapshot();
      return;
    }

    const winFighter = winner === 1 ? this.p1 : this.p2;
    const loseFighter = winner === 1 ? this.p2 : this.p1;
    const isDecidingKO = winFighter.wins === 1 && loseFighter.hp <= 0;

    if (isDecidingKO) {
      winFighter.wins++;
      this.roundWinnerIndex = winner;
      this.phase = 'FINISH_HIM';
      this.phaseFrame = 0;
      this.announcement = 'FINISH HIM!';
      this.announcementSub =
        winner === 1
          ? 'PERTO DO OPONENTE APERTE F + G'
          : this.gameMode === 'vs_ai'
            ? 'A IA ESTÁ FINALIZANDO...'
            : 'PERTO DO OPONENTE APERTE J + K';
      // Put loser standing dizzy!
      loseFighter.hp = 1;
      loseFighter.vx = 0;
      loseFighter.vy = 0;
      loseFighter.y = GROUND_Y;
      loseFighter.state = 'DIZZY';
      loseFighter.stateFrame = 0;
      loseFighter.frozenTimer = 0;
      this.audio.playAnnounce('finish');
      this.emitSnapshot();
    } else {
      winFighter.wins++;
      this.roundWinnerIndex = winner;
      if (loseFighter.hp <= 0) {
        loseFighter.state = 'KNOCKDOWN';
        loseFighter.stateFrame = 0;
        loseFighter.vy = -5.5;
        loseFighter.vx = -loseFighter.facing * 4;
      }
      this.enterRoundOver(winner, false);
    }
  }

  private enterRoundOver(winner: 1 | 2, fromFatality: boolean): void {
    this.phase = 'ROUND_OVER';
    this.phaseFrame = 0;
    const winFighter = winner === 1 ? this.p1 : this.p2;
    if (winFighter.y >= GROUND_Y) {
      winFighter.state = 'VICTORY';
      winFighter.stateFrame = 0;
      winFighter.vx = 0;
    }
    this.announcement = fromFatality ? 'FATALITY' : `${winFighter.name} WINS`;
    this.announcementSub = fromFatality ? `${winFighter.name} WINS` : '';
    this.audio.playAnnounce('win');
    this.emitSnapshot();
  }

  private startFatality(winner: Fighter, loser: Fighter): void {
    this.phase = 'FATALITY';
    this.phaseFrame = 0;
    this.fatalityTriggered = true;
    this.fatalityWinnerIndex = winner.playerIndex;
    this.announcement = '';
    this.announcementSub = '';

    winner.facing = loser.x >= winner.x ? 1 : -1;
    loser.facing = winner.x >= loser.x ? 1 : -1;
    winner.vx = 0;
    winner.vy = 0;
    winner.y = GROUND_Y;
    winner.state = 'FATALITY_EXEC';
    winner.stateFrame = 0;
    winner.fatalityPhase = 0;

    loser.vx = 0;
    loser.vy = 0;
    loser.y = GROUND_Y;
    loser.state = 'FATALITY_VICTIM';
    loser.stateFrame = 0;
    loser.hp = 0;

    this.audio.playFatalityDrama();
    this.emitSnapshot();
  }

  private updateFatality(): void {
    const winner = this.fatalityWinnerIndex === 1 ? this.p1 : this.p2;
    const loser = this.fatalityWinnerIndex === 1 ? this.p2 : this.p1;

    winner.stateFrame++;
    winner.fatalityPhase++;
    loser.stateFrame++;

    // Smooth camera zoom and eclipse darkness
    this.fatalityDarkness = Math.min(1, this.fatalityDarkness + 0.035);
    this.cameraZoom += (1.32 - this.cameraZoom) * 0.06;
    const midX = (winner.x + loser.x) / 2;
    this.cameraFocusX += (midX - this.cameraFocusX) * 0.08;
    this.cameraFocusY += (GROUND_Y - 105 - this.cameraFocusY) * 0.08;

    if (winner.id === 'kazan') {
      // SCORPION FLAMING BREATH FATALITY
      if (this.phaseFrame < 44) {
        // Step back slightly if too close so Flaming Breath stream aligns cleanly onto victim
        const idealX = loser.x - winner.facing * 235;
        winner.x += (idealX - winner.x) * 0.08;
        this.clampArena(winner);
        if (this.phaseFrame % 2 === 0) {
          this.spawnParticle(
            loser.x + (Math.random() - 0.5) * 70,
            GROUND_Y - 4,
            (Math.random() - 0.5) * 1.5,
            -3 - Math.random() * 4,
            4 + Math.random() * 5,
            '#fb923c',
            'fire',
            26
          );
        }
      } else if (this.phaseFrame === 48) {
        this.audio.playFireExplosion();
        this.shakeIntensity = 20;
        loser.hitFlashTimer = 18;
        this.spawnParticle(loser.x, GROUND_Y - 80, 0, 0, 20, '#f97316', 'ring', 24);
        for (let i = 0; i < 42; i++) {
          this.spawnParticle(
            loser.x + (Math.random() - 0.5) * 40,
            GROUND_Y - Math.random() * 140,
            (Math.random() - 0.5) * 10,
            -2 - Math.random() * 11,
            6 + Math.random() * 9,
            i % 3 === 0 ? '#fef08a' : i % 2 === 0 ? '#f97316' : '#dc2626',
            'fire',
            34 + Math.random() * 18
          );
        }
      } else if (this.phaseFrame > 48 && this.phaseFrame < 95) {
        if (this.phaseFrame % 2 === 0) {
          for (let i = 0; i < 3; i++) {
            this.spawnParticle(
              loser.x + (Math.random() - 0.5) * 58,
              GROUND_Y - Math.random() * 170,
              (Math.random() - 0.5) * 3,
              -5 - Math.random() * 6,
              8 + Math.random() * 8,
              i === 0 ? '#fde047' : '#ef4444',
              'fire',
              22
            );
          }
        }
      } else if (this.phaseFrame === 95) {
        this.audio.playFireExplosion();
        this.shakeIntensity = 24;
        loser.shattered = true;
        this.spawnBloodBurst(loser.x, GROUND_Y - 90, 26);
        for (let i = 0; i < 55; i++) {
          this.spawnParticle(
            loser.x,
            GROUND_Y - 85,
            (Math.random() - 0.5) * 18,
            (Math.random() - 0.7) * 16,
            5 + Math.random() * 9,
            i % 2 === 0 ? '#fb923c' : '#fde047',
            'ember',
            45
          );
        }
      }
    } else if (winner.id === 'goku') {
      // GOKU INSTANT TRANSMISSION -> KAMEHAMEHA FATALITY
      if (this.phaseFrame === 14) {
        this.audio.playDash(true);
        this.spawnSparks(winner.x, GROUND_Y - 95, 16, '#7dd3fc');
        winner.x = loser.x - winner.facing * 235;
        this.clampArena(winner);
        this.spawnSparks(winner.x, GROUND_Y - 95, 14, '#7dd3fc');
      } else if (this.phaseFrame >= 22 && this.phaseFrame < 46) {
        if (this.phaseFrame % 2 === 0) {
          this.spawnParticle(
            winner.x - winner.facing * 6 + (Math.random() - 0.5) * 32,
            GROUND_Y - 102 + (Math.random() - 0.5) * 32,
            (Math.random() - 0.5) * 2.5,
            (Math.random() - 0.5) * 2.5,
            4 + Math.random() * 4,
            Math.random() > 0.35 ? '#38bdf8' : '#f0f9ff',
            'spark',
            14
          );
        }
      } else if (this.phaseFrame === 46) {
        this.audio.playFireExplosion();
        this.shakeIntensity = 18;
        loser.hitFlashTimer = 18;
        this.spawnParticle(loser.x, GROUND_Y - 102, 0, 0, 22, '#38bdf8', 'ring', 22);
      } else if (this.phaseFrame > 46 && this.phaseFrame < 92) {
        if (this.phaseFrame % 2 === 0) {
          loser.hitFlashTimer = 3;
          this.spawnElementalImpact('goku', loser.x, GROUND_Y - 102, 5);
        }
      } else if (this.phaseFrame === 92) {
        this.audio.playFireExplosion();
        this.shakeIntensity = 24;
        loser.shattered = true;
        this.spawnParticle(loser.x, GROUND_Y - 95, 0, 0, 28, '#facc15', 'ring', 24);
        this.spawnElementalImpact('goku', loser.x, GROUND_Y - 95, 36);
        this.spawnBloodBurst(loser.x, GROUND_Y - 90, 26);
      }
    } else if (winner.id === 'kratos') {
      // KRATOS IRA DO CAOS FATALITY (Chain Spear -> Spartan Rush -> Ground Slam -> Spartan Roar)
      if (this.phaseFrame === 8) {
        this.audio.playHarpoon();
        this.spawnSparks(loser.x, GROUND_Y - 102, 16, '#fb923c');
      } else if (this.phaseFrame >= 26 && this.phaseFrame < 48) {
        const targetX = loser.x - winner.facing * 70;
        winner.x += (targetX - winner.x) * 0.22;
        this.clampArena(winner);
        if (this.phaseFrame % 3 === 0) {
          this.spawnParticle(
            winner.x,
            GROUND_Y - 88,
            -winner.facing * 3,
            -1.5,
            5,
            '#ef4444',
            'fire',
            16
          );
        }
      } else if (this.phaseFrame === 48) {
        this.audio.playFireExplosion();
        this.shakeIntensity = 26;
        loser.hitFlashTimer = 18;
        this.spawnParticle(loser.x, GROUND_Y - 24, 0, 0, 28, '#f97316', 'ring', 26);
        for (let i = 0; i < 48; i++) {
          this.spawnParticle(
            loser.x + (Math.random() - 0.5) * 90,
            GROUND_Y - 10 - Math.random() * 60,
            (Math.random() - 0.5) * 14,
            -4 - Math.random() * 14,
            6 + Math.random() * 9,
            i % 3 === 0 ? '#fef08a' : i % 2 === 0 ? '#f97316' : '#dc2626',
            'fire',
            36 + Math.random() * 16
          );
        }
      } else if (this.phaseFrame === 86) {
        this.audio.playSpartanRoar();
        this.audio.playFireExplosion();
        this.shakeIntensity = 24;
        loser.shattered = true;
        this.spawnParticle(loser.x, GROUND_Y - 90, 0, 0, 30, '#ef4444', 'ring', 24);
        this.spawnBloodBurst(loser.x, GROUND_Y - 90, 30);
        this.spawnElementalImpact('kratos', loser.x, GROUND_Y - 90, 34);
      }
    } else if (winner.id === 'mc_ratao') {
      // MC RATÃO FATALITY: CHUVA DE RATÕES + EXPLOSÃO RATÃO SUPREMA
      if (this.phaseFrame === 14) {
        this.audio.playTeleport();
        this.spawnElementalImpact('mc_ratao', winner.x, GROUND_Y - 95, 16);
      } else if (this.phaseFrame >= 24 && this.phaseFrame <= 56 && this.phaseFrame % 8 === 0) {
        this.audio.playWhoosh(true);
        const dropX = loser.x + (Math.random() - 0.5) * 90;
        this.spawnParticle(dropX, 130, 0, 11, 8, '#a855f7', 'spark', 28);
        this.spawnParticle(dropX, GROUND_Y - 88, 0, 0, 14, '#c084fc', 'ring', 16);
        loser.hitFlashTimer = 5;
      } else if (this.phaseFrame === 64) {
        this.audio.playFireExplosion();
        this.shakeIntensity = 26;
        loser.shattered = true;
        this.spawnParticle(loser.x, GROUND_Y - 86, 0, 0, 34, '#f97316', 'ring', 26);
        this.spawnBloodBurst(loser.x, GROUND_Y - 90, 28);
        for (let i = 0; i < 48; i++) {
          this.spawnParticle(
            loser.x + (Math.random() - 0.5) * 70,
            GROUND_Y - 20 - Math.random() * 120,
            (Math.random() - 0.5) * 16,
            -3 - Math.random() * 14,
            6 + Math.random() * 9,
            i % 3 === 0 ? '#fde047' : i % 2 === 0 ? '#f97316' : '#a855f7',
            'fire',
            38
          );
        }
      }
    } else if (winner.id === 'lucario') {
      // LUCARIO DARK AURA SLASH FATALITY
      if (this.phaseFrame === 14) {
        this.audio.playAuraPowerUp();
        this.spawnSparks(winner.x, GROUND_Y - 96, 18, '#38bdf8');
      } else if (this.phaseFrame >= 24 && this.phaseFrame < 54) {
        const targetX = loser.x - winner.facing * 72;
        winner.x += (targetX - winner.x) * 0.18;
        this.clampArena(winner);
        if (this.phaseFrame % 3 === 0) {
          this.spawnParticle(
            winner.x,
            GROUND_Y - 90 - Math.random() * 40,
            -winner.facing * 2.5,
            -2,
            5,
            this.phaseFrame % 6 === 0 ? '#a855f7' : '#38bdf8',
            'spark',
            16
          );
        }
      } else if (this.phaseFrame === 56) {
        this.audio.playHit(true);
        this.audio.playFireExplosion();
        this.shakeIntensity = 24;
        loser.hitFlashTimer = 18;
        this.spawnParticle(loser.x, GROUND_Y - 96, 0, 0, 26, '#38bdf8', 'ring', 24);
        this.spawnSparks(loser.x, GROUND_Y - 96, 30, '#60a5fa');
        this.spawnBloodBurst(loser.x, GROUND_Y - 90, 20);
      } else if (this.phaseFrame === 88) {
        this.audio.playEnergyBeam();
        this.shakeIntensity = 26;
        loser.shattered = true;
        this.spawnParticle(loser.x, GROUND_Y - 90, 0, 0, 32, '#ef4444', 'ring', 26);
        this.spawnBloodBurst(loser.x, GROUND_Y - 90, 32);
        this.spawnElementalImpact('lucario', loser.x, GROUND_Y - 90, 36);
      }
    } else if (winner.id === 'jotaro') {
      // JOTARO STAR PLATINUM: THE WORLD — ORA ORA FATALITY
      if (this.phaseFrame === 10) {
        this.audio.playAuraPowerUp();
        this.shakeIntensity = 12;
        this.spawnParticle(winner.x, GROUND_Y - 102, 0, 0, 28, '#facc15', 'ring', 24);
        this.spawnParticle(winner.x, GROUND_Y - 102, 0, 0, 18, '#a855f7', 'ring', 20);
        loser.frozenTimer = 46;
      } else if (this.phaseFrame >= 20 && this.phaseFrame < 58) {
        const targetX = loser.x - winner.facing * 76;
        winner.x += (targetX - winner.x) * 0.22;
        this.clampArena(winner);
        if (this.phaseFrame % 5 === 0) {
          this.audio.playHit(false);
          this.shakeIntensity = 9;
          loser.hitFlashTimer = 4;
          this.spawnSparks(loser.x + (Math.random() - 0.5) * 34, GROUND_Y - 96 + (Math.random() - 0.5) * 44, 10, this.phaseFrame % 10 === 0 ? '#facc15' : '#c084fc');
          this.spawnBloodBurst(loser.x, GROUND_Y - 94, 5);
        }
      } else if (this.phaseFrame === 60) {
        this.audio.playHit(true);
        this.audio.playFireExplosion();
        this.shakeIntensity = 28;
        loser.shattered = true;
        loser.frozenTimer = 0;
        this.spawnParticle(loser.x, GROUND_Y - 96, 0, 0, 34, '#facc15', 'ring', 26);
        this.spawnParticle(loser.x, GROUND_Y - 96, 0, 0, 24, '#a855f7', 'ring', 22);
        this.spawnBloodBurst(loser.x, GROUND_Y - 92, 34);
        this.spawnElementalImpact('jotaro', loser.x, GROUND_Y - 92, 38);
      }
    } else if (winner.id === 'barbie') {
      // BARBIE PINK STAR HEARTBREAKER FATALITY
      if (this.phaseFrame === 12) {
        this.audio.playAuraPowerUp();
        this.spawnSparks(winner.x, GROUND_Y - 96, 18, '#f472b6');
      } else if (this.phaseFrame >= 20 && this.phaseFrame < 56) {
        const targetX = loser.x - winner.facing * 72;
        winner.x += (targetX - winner.x) * 0.18;
        this.clampArena(winner);
        if (this.phaseFrame % 4 === 0) {
          this.spawnParticle(
            winner.x + winner.facing * 24,
            GROUND_Y - 92 - Math.random() * 38,
            winner.facing * 2.4,
            -2,
            5,
            this.phaseFrame % 8 === 0 ? '#fbcfe8' : '#ec4899',
            'spark',
            16
          );
        }
      } else if (this.phaseFrame === 60) {
        this.audio.playHit(true);
        this.audio.playFireExplosion();
        this.shakeIntensity = 26;
        loser.shattered = true;
        this.spawnParticle(loser.x, GROUND_Y - 90, 0, 0, 32, '#ec4899', 'ring', 26);
        this.spawnParticle(loser.x, GROUND_Y - 90, 0, 0, 20, '#fbcfe8', 'ring', 20);
        this.spawnBloodBurst(loser.x, GROUND_Y - 90, 28);
        this.spawnElementalImpact('barbie', loser.x, GROUND_Y - 90, 36);
      }
    } else if (winner.id === 'ze_gotinha') {
      // ZÉ GOTINHA ONDA DO SUS FATALITY
      if (this.phaseFrame === 12) {
        this.audio.playAuraPowerUp();
        this.spawnSparks(winner.x, GROUND_Y - 96, 18, '#38bdf8');
      } else if (this.phaseFrame >= 20 && this.phaseFrame < 56) {
        const targetX = loser.x - winner.facing * 82;
        winner.x += (targetX - winner.x) * 0.16;
        this.clampArena(winner);
        if (this.phaseFrame === 48) {
          this.audio.playEnergyBeam();
        }
        if (this.phaseFrame % 4 === 0) {
          this.spawnParticle(
            winner.x + winner.facing * 26,
            GROUND_Y - 90 - Math.random() * 40,
            winner.facing * 3.0,
            -1.5,
            5,
            this.phaseFrame % 8 === 0 ? '#e0f2fe' : '#38bdf8',
            'spark',
            16
          );
        }
      } else if (this.phaseFrame === 60) {
        this.audio.playHit(true);
        this.audio.playFireExplosion();
        this.shakeIntensity = 28;
        loser.shattered = true;
        this.spawnParticle(loser.x, GROUND_Y - 90, 0, 0, 34, '#38bdf8', 'ring', 26);
        this.spawnParticle(loser.x, GROUND_Y - 90, 0, 0, 22, '#e0f2fe', 'ring', 22);
        this.spawnBloodBurst(loser.x, GROUND_Y - 90, 28);
        this.spawnElementalImpact('ze_gotinha', loser.x, GROUND_Y - 90, 38);
      }
    } else if (winner.id === 'ghostface') {
      // GHOST FACE LÂMINA DA NOITE FATALITY
      if (this.phaseFrame === 10) {
        this.audio.playDash(true);
      } else if (this.phaseFrame >= 14 && this.phaseFrame < 48) {
        const targetX = loser.x - winner.facing * 72;
        winner.x += (targetX - winner.x) * 0.18;
        this.clampArena(winner);
        if (this.phaseFrame === 32 || this.phaseFrame === 44) {
          this.audio.playHit(true);
          this.shakeIntensity = 14;
          this.spawnBloodBurst(loser.x, GROUND_Y - 95, 16);
          this.spawnSparks(loser.x, GROUND_Y - 95, 14, '#ef4444');
        }
      } else if (this.phaseFrame === 60) {
        this.audio.playHit(true);
        this.audio.playFireExplosion();
        this.shakeIntensity = 28;
        loser.shattered = true;
        this.spawnParticle(loser.x, GROUND_Y - 92, 0, 0, 34, '#dc2626', 'ring', 26);
        this.spawnParticle(loser.x, GROUND_Y - 92, 0, 0, 22, '#fca5a5', 'ring', 22);
        this.spawnBloodBurst(loser.x, GROUND_Y - 92, 36);
        this.spawnElementalImpact('ghostface', loser.x, GROUND_Y - 92, 38);
      }
    } else if (winner.id === 'arrogante') {
      // ARROGANTE CAMISA 10 BLITZ FATALITY
      if (this.phaseFrame === 10) {
        this.audio.playAuraPowerUp();
        this.spawnSparks(winner.x, GROUND_Y - 96, 18, '#facc15');
      } else if (this.phaseFrame >= 14 && this.phaseFrame < 48) {
        const targetX = loser.x - winner.facing * 76;
        winner.x += (targetX - winner.x) * 0.18;
        this.clampArena(winner);
        if (this.phaseFrame === 32 || this.phaseFrame === 44) {
          this.audio.playHit(true);
          this.shakeIntensity = 14;
          this.spawnBloodBurst(loser.x, GROUND_Y - 95, 14);
          this.spawnSparks(loser.x, GROUND_Y - 95, 16, this.phaseFrame === 32 ? '#facc15' : '#38bdf8');
        }
      } else if (this.phaseFrame === 60) {
        this.audio.playHit(true);
        this.audio.playFireExplosion();
        this.shakeIntensity = 28;
        loser.shattered = true;
        this.spawnParticle(loser.x, GROUND_Y - 92, 0, 0, 34, '#facc15', 'ring', 26);
        this.spawnParticle(loser.x, GROUND_Y - 92, 0, 0, 22, '#38bdf8', 'ring', 22);
        this.spawnBloodBurst(loser.x, GROUND_Y - 92, 32);
        this.spawnElementalImpact('arrogante', loser.x, GROUND_Y - 92, 38);
      }
    } else if (winner.id === 'xandynho') {
      // XANDYNHO CONCERTO FATAL (MÚSICA DO TECLADO)
      if (this.phaseFrame === 10) {
        this.audio.playKeyboardSymphony();
        this.spawnSparks(winner.x, GROUND_Y - 96, 18, '#38bdf8');
      } else if (this.phaseFrame >= 16 && this.phaseFrame < 52) {
        const targetX = loser.x - winner.facing * 92;
        winner.x += (targetX - winner.x) * 0.16;
        this.clampArena(winner);
        if (this.phaseFrame === 26 || this.phaseFrame === 42) {
          this.audio.playKeyboardWave();
          this.shakeIntensity = 13;
          this.spawnElementalImpact('xandynho', loser.x, GROUND_Y - 98, 16);
        }
      } else if (this.phaseFrame === 64) {
        this.audio.playKeyboardBassDrop();
        this.audio.playFireExplosion();
        this.shakeIntensity = 28;
        loser.shattered = true;
        this.spawnParticle(loser.x, GROUND_Y - 92, 0, 0, 36, '#c084fc', 'ring', 28);
        this.spawnParticle(loser.x, GROUND_Y - 92, 0, 0, 24, '#38bdf8', 'ring', 24);
        this.spawnBloodBurst(loser.x, GROUND_Y - 92, 30);
        this.spawnElementalImpact('xandynho', loser.x, GROUND_Y - 92, 40);
      }
    } else {
      // SUB-ZEROX CRYO SHATTER FATALITY
      if (this.phaseFrame < 44) {
        // Cryo stream from hands to victim
        for (let i = 0; i < 3; i++) {
          const t = Math.random();
          this.spawnParticle(
            winner.x + (loser.x - winner.x) * t,
            GROUND_Y - 110 + (Math.random() - 0.5) * 26,
            winner.facing * (4 + Math.random() * 4),
            (Math.random() - 0.5) * 2,
            4 + Math.random() * 5,
            i === 0 ? '#e0f2fe' : '#38bdf8',
            'ice',
            18
          );
        }
      } else if (this.phaseFrame === 44) {
        loser.frozenTimer = 120;
        this.audio.playFreeze();
        this.shakeIntensity = 8;
      } else if (this.phaseFrame > 55 && this.phaseFrame < 86) {
        // Sub-Zerox dashes close to deliver shattering blow
        const targetX = loser.x - winner.facing * 78;
        winner.x += (targetX - winner.x) * 0.16;
      } else if (this.phaseFrame === 86) {
        winner.state = 'UPPERCUT';
        winner.stateFrame = 6;
        this.audio.playShatter();
        this.audio.playHit(true);
        this.shakeIntensity = 24;
        loser.shattered = true;
        loser.frozenTimer = 0;
        this.spawnParticle(loser.x, GROUND_Y - 90, 0, 0, 22, '#7dd3fc', 'ring', 22);
        for (let i = 0; i < 48; i++) {
          this.spawnParticle(
            loser.x + (Math.random() - 0.5) * 40,
            GROUND_Y - 30 - Math.random() * 130,
            (Math.random() - 0.5) * 16,
            -3 - Math.random() * 12,
            6 + Math.random() * 10,
            i % 3 === 0 ? '#f0f9ff' : i % 2 === 0 ? '#38bdf8' : '#0284c7',
            'shard',
            52
          );
        }
        this.spawnBloodBurst(loser.x, GROUND_Y - 90, 24);
      }
    }

    if (this.phaseFrame === 120) {
      winner.state = 'VICTORY';
      winner.stateFrame = 0;
      this.announcement = 'FATALITY';
      this.announcementSub = `${winner.name} WINS`;
      this.audio.playAnnounce('win');
    }

    if (this.phaseFrame >= 210) {
      this.phase = 'MATCH_OVER';
      this.winnerIndex = winner.playerIndex;
      this.emitSnapshot();
    }
  }

  private updateFighter(f: Fighter, opp: Fighter, input: PlayerInput): void {
    f.stateFrame++;

    // Special states controlled by timers / physics
    if (f.state === 'FROZEN') {
      f.frozenTimer--;
      if (this.tick % 4 === 0) {
        this.spawnParticle(
          f.x + (Math.random() - 0.5) * 50,
          f.y - 40 - Math.random() * 110,
          0,
          -0.6,
          3,
          '#bae6fd',
          'ice',
          22
        );
      }
      if (f.frozenTimer <= 0) {
        f.state = 'IDLE';
        f.stateFrame = 0;
      }
      return;
    }

    if (f.state === 'STUN_PULLED') {
      const dx = f.pulledTargetX - f.x;
      if (Math.abs(dx) <= 22) {
        f.x = f.pulledTargetX;
        f.state = 'HITSTUN';
        f.stateFrame = 0;
        f.vx = 0;
      } else {
        f.x += Math.sign(dx) * 20;
      }
      f.x = Math.max(ARENA_LEFT, Math.min(ARENA_RIGHT, f.x));
      return;
    }

    if (f.state === 'DIZZY') {
      f.vx = 0;
      f.vy = 0;
      f.y = GROUND_Y;
      return;
    }

    if (f.state === 'HITSTUN') {
      f.wavedashChain = 0;
      f.x += f.vx;
      f.vx *= 0.84;
      this.clampArena(f);
      if (f.stateFrame >= 16) {
        f.state = 'IDLE';
        f.stateFrame = 0;
        f.vx = 0;
      }
      return;
    }

    if (f.state === 'LAUNCHED' || f.state === 'KNOCKDOWN') {
      f.wavedashChain = 0;
      f.x += f.vx;
      f.y += f.vy;
      f.vy += GRAVITY * 0.92;
      this.clampArena(f);
      if (f.y >= GROUND_Y) {
        f.y = GROUND_Y;
        f.vy = 0;
        f.vx *= 0.4;
        f.state = 'GROUNDED';
        f.stateFrame = 0;
        this.audio.playLanding();
        this.shakeIntensity = Math.max(this.shakeIntensity, 5);
        for (let i = 0; i < 6; i++) {
          this.spawnParticle(
            f.x + (Math.random() - 0.5) * 50,
            GROUND_Y,
            (Math.random() - 0.5) * 3,
            -1 - Math.random() * 2,
            4,
            'rgba(148,163,184,0.5)',
            'smoke',
            18
          );
        }
      }
      return;
    }

    if (f.state === 'GROUNDED') {
      f.vx *= 0.8;
      f.x += f.vx;
      this.clampArena(f);
      if (f.stateFrame >= 26) {
        f.state = 'WAKEUP';
        f.stateFrame = 0;
        f.invulnTimer = 14;
      }
      return;
    }

    if (f.state === 'WAKEUP') {
      if (f.stateFrame >= 16) {
        f.state = 'IDLE';
        f.stateFrame = 0;
        f.facing = opp.x >= f.x ? 1 : -1;
      }
      return;
    }

    // Track directional taps for Dash & Wavedash across states so fast double-taps aren't dropped
    let tapDir: -1 | 0 | 1 = 0;
    let isDoubleTap = false;
    if (input.leftJustPressed && !input.rightJustPressed) {
      isDoubleTap = this.tick - f.lastLeftTapFrame <= DOUBLE_TAP_WINDOW;
      f.lastLeftTapFrame = this.tick;
      tapDir = -1;
    } else if (input.rightJustPressed && !input.leftJustPressed) {
      isDoubleTap = this.tick - f.lastRightTapFrame <= DOUBLE_TAP_WINDOW;
      f.lastRightTapFrame = this.tick;
      tapDir = 1;
    }

    // Dodge state (Esquiva Frontal / Para Trás with invulnerability frames)
    if (f.state === 'DODGE_FWD' || f.state === 'DODGE_BACK') {
      const dodgeDir = f.state === 'DODGE_FWD' ? f.facing : (-f.facing as 1 | -1);
      if (f.stateFrame <= 10) {
        const boost = f.auraBuffTimer > 0 ? 1.10 : 1;
        f.vx = dodgeDir * 13.5 * boost * (1 - f.stateFrame * 0.045);
        f.x += f.vx;
        this.clampArena(f);
      } else {
        f.vx *= 0.65;
        f.x += f.vx;
        this.clampArena(f);
      }
      if (f.stateFrame <= 10 && f.stateFrame % 2 === 0) {
        f.afterimages.push({
          x: f.x,
          y: f.y,
          facing: f.facing,
          state: f.state,
          stateFrame: f.stateFrame,
          alpha: 0.42,
          color: f.id === 'mc_ratao' ? 'rgba(168, 85, 247, 0.6)' : 'rgba(56, 189, 248, 0.5)',
        });
      }
      if (f.stateFrame >= 15) {
        f.facing = opp.x >= f.x ? 1 : -1;
        f.state = input.down ? 'CROUCH' : 'IDLE';
        f.stateFrame = 0;
      }
      return;
    }

    // Active attack states (with on-hit target/special cancels + late input buffering)
    if (
      f.state === 'PUNCH' ||
      f.state === 'HEAVY_PUNCH' ||
      f.state === 'LOW_SLASH' ||
      f.state === 'KICK' ||
      f.state === 'HEAVY_KICK' ||
      f.state === 'LOW_KICK' ||
      f.state === 'COMBO_STRIKE' ||
      f.state === 'UPPERCUT' ||
      f.state === 'SWEEP' ||
      f.state === 'CHARGE_SLASH' ||
      f.state === 'SPIN_SLASH' ||
      f.state === 'DRAGON_FIST' ||
      f.state === 'SPARTAN_RUSH' ||
      f.state === 'GROUND_SLAM' ||
      f.state === 'SPARTAN_ROAR' ||
      f.state === 'RATAO_FURACAO' ||
      f.state === 'RATAO_CHUTE_RELAMPAGO' ||
      f.state === 'RATAO_COMBO_SUPREMO' ||
      f.state === 'RATAO_EXPLOSAO' ||
      f.state === 'LUCARIO_AURA_DASH' ||
      f.state === 'LUCARIO_AURA_PULSE' ||
      f.state === 'LUCARIO_SUPER' ||
      f.state === 'JOTARO_ORA_RUSH' ||
      f.state === 'JOTARO_STAR_SLAM' ||
      f.state === 'JOTARO_TIME_STOP' ||
      f.state === 'BARBIE_STAR_DASH' ||
      f.state === 'BARBIE_HEART_PULSE' ||
      f.state === 'BARBIE_SUPER' ||
      f.state === 'ZE_GOTINHA_SHIELD_DASH' ||
      f.state === 'ZE_GOTINHA_SUS_PULSE' ||
      f.state === 'ZE_GOTINHA_SUPER' ||
      f.state === 'GHOSTFACE_SHADOW_LUNGE' ||
      f.state === 'GHOSTFACE_CRIMSON_SLASH' ||
      f.state === 'GHOSTFACE_SUPER' ||
      f.state === 'ARROGANTE_CROWN_DASH' ||
      f.state === 'ARROGANTE_SLIDE_SHOT' ||
      f.state === 'ARROGANTE_SUPER' ||
      f.state === 'XANDYNHO_KEYTAR_RUSH' ||
      f.state === 'XANDYNHO_BASS_DROP' ||
      f.state === 'XANDYNHO_SUPER'
    ) {
      const spec = ATTACK_SPECS[f.state];
      const total = spec.startup + spec.active + spec.recovery;

      // Rush, dash & super horizontal propulsion
      if (f.state === 'DRAGON_FIST' && f.stateFrame >= 4 && f.stateFrame < 17) {
        f.vx = f.facing * 12.6;
        f.x += f.vx;
        this.clampArena(f);
      } else if (f.state === 'SPARTAN_RUSH' && f.stateFrame >= 4 && f.stateFrame < 16) {
        f.vx = f.facing * 13.4;
        f.x += f.vx;
        this.clampArena(f);
      } else if (f.state === 'LUCARIO_AURA_DASH' && f.stateFrame >= 4 && f.stateFrame < 16) {
        f.vx = f.facing * 14.2;
        f.x += f.vx;
        this.clampArena(f);
      } else if (f.state === 'BARBIE_STAR_DASH' && f.stateFrame >= 4 && f.stateFrame < 16) {
        f.vx = f.facing * 14.0;
        f.x += f.vx;
        this.clampArena(f);
      } else if (f.state === 'ZE_GOTINHA_SHIELD_DASH' && f.stateFrame >= 4 && f.stateFrame < 16) {
        f.vx = f.facing * 14.0;
        f.x += f.vx;
        this.clampArena(f);
      } else if (f.state === 'GHOSTFACE_SHADOW_LUNGE' && f.stateFrame >= 4 && f.stateFrame < 16) {
        f.vx = f.facing * 14.6;
        f.x += f.vx;
        this.clampArena(f);
      } else if (f.state === 'GHOSTFACE_SUPER' && f.stateFrame >= 6 && f.stateFrame < 16) {
        f.vx = f.facing * 6.5;
        f.x += f.vx;
        this.clampArena(f);
      } else if (f.state === 'ARROGANTE_CROWN_DASH' && f.stateFrame >= 4 && f.stateFrame < 16) {
        f.vx = f.facing * 14.4;
        f.x += f.vx;
        this.clampArena(f);
      } else if (f.state === 'ARROGANTE_SLIDE_SHOT' && f.stateFrame >= 6 && f.stateFrame < 17) {
        f.vx = f.facing * 9.5;
        f.x += f.vx;
        this.clampArena(f);
      } else if (f.state === 'ARROGANTE_SUPER' && f.stateFrame >= 6 && f.stateFrame < 18) {
        f.vx = f.facing * 7.0;
        f.x += f.vx;
        this.clampArena(f);
      } else if (f.state === 'XANDYNHO_KEYTAR_RUSH' && f.stateFrame >= 4 && f.stateFrame < 16) {
        f.vx = f.facing * 14.2;
        f.x += f.vx;
        this.clampArena(f);
      } else if (f.state === 'XANDYNHO_BASS_DROP' && f.stateFrame >= 6 && f.stateFrame < 15) {
        f.vx = f.facing * 4.5;
        f.x += f.vx;
        this.clampArena(f);
      } else if (f.state === 'JOTARO_ORA_RUSH' && f.stateFrame >= 4 && f.stateFrame < 20) {
        f.vx = f.facing * 11.4;
        f.x += f.vx;
        this.clampArena(f);
      } else if (f.state === 'CHARGE_SLASH' && f.stateFrame >= 4 && f.stateFrame < 16) {
        f.vx = f.facing * 11.2;
        f.x += f.vx;
        this.clampArena(f);
      } else if (f.state === 'SPIN_SLASH' && f.stateFrame >= 4 && f.stateFrame < 17) {
        f.vx = f.facing * 3.4;
        f.x += f.vx;
        this.clampArena(f);
      } else if (f.state === 'RATAO_CHUTE_RELAMPAGO' && f.stateFrame >= 5 && f.stateFrame < 14) {
        f.vx = f.facing * 14.5;
        f.x += f.vx;
        this.clampArena(f);
      } else if (f.state === 'RATAO_COMBO_SUPREMO' && f.stateFrame >= 4 && f.stateFrame < 19) {
        f.vx = f.facing * 11.6;
        f.x += f.vx;
        this.clampArena(f);
      } else if (f.state === 'RATAO_FURACAO' && f.stateFrame >= 4 && f.stateFrame < 25) {
        f.vx = f.facing * 5.2;
        f.x += f.vx;
        this.clampArena(f);
      } else if (Math.abs(f.vx) > 0.2) {
        // Slight forward momentum glide during startup/active frames, smoothly decaying
        f.vx *= 0.72;
        f.x += f.vx;
        this.clampArena(f);
      } else {
        f.vx = 0;
      }

      // Ground Slam, Spartan Roar, MC Ratão, Lucario & Jotaro special triggers
      if (f.state === 'GROUND_SLAM' && f.stateFrame === spec.startup) {
        this.audio.playFireExplosion();
        this.shakeIntensity = Math.max(this.shakeIntensity, 14);
        this.spawnParticle(f.x, GROUND_Y - 14, 0, 0, 22, '#f97316', 'ring', 20);
        for (let i = 0; i < 24; i++) {
          this.spawnParticle(
            f.x + (Math.random() - 0.5) * 210,
            GROUND_Y - 6,
            (Math.random() - 0.5) * 6,
            -3 - Math.random() * 7,
            5 + Math.random() * 6,
            i % 2 === 0 ? '#fde047' : '#f97316',
            'fire',
            22
          );
        }
      } else if (f.state === 'SPARTAN_ROAR' && f.stateFrame === spec.startup) {
        this.audio.playSpartanRoar();
        this.shakeIntensity = Math.max(this.shakeIntensity, 10);
        this.spawnParticle(f.x, f.y - 96, 0, 0, 20, '#ef4444', 'ring', 18);
      } else if (f.state === 'LUCARIO_AURA_DASH' && f.stateFrame === spec.startup) {
        this.audio.playDash(true);
        this.spawnSparks(f.x + f.facing * 40, f.y - 96, 14, '#38bdf8');
      } else if (f.state === 'LUCARIO_AURA_PULSE' && f.stateFrame === spec.startup) {
        this.audio.playAuraPowerUp();
        this.shakeIntensity = Math.max(this.shakeIntensity, 11);
        this.spawnParticle(f.x + f.facing * 64, f.y - 98, 0, 0, 24, '#38bdf8', 'ring', 18);
        this.spawnSparks(f.x + f.facing * 72, f.y - 98, 22, '#60a5fa');
      } else if (f.state === 'LUCARIO_SUPER' && f.stateFrame === spec.startup) {
        this.audio.playEnergyBeam();
        this.shakeIntensity = Math.max(this.shakeIntensity, 16);
        this.spawnParticle(f.x, f.y - 96, 0, 0, 34, '#38bdf8', 'ring', 24);
        this.spawnParticle(f.x, f.y - 96, 0, 0, 18, '#e0f2fe', 'ring', 20);
        this.spawnSparks(f.x, f.y - 96, 32, '#38bdf8');
      } else if (f.state === 'JOTARO_ORA_RUSH') {
        if (f.stateFrame === 5 || f.stateFrame === 11 || f.stateFrame === 16) {
          this.audio.playWhoosh(true);
          if (f.stateFrame === 11) f.attackHitRegistered = false;
        }
      } else if (f.state === 'JOTARO_STAR_SLAM' && f.stateFrame === spec.startup) {
        this.audio.playFireExplosion();
        this.shakeIntensity = Math.max(this.shakeIntensity, 14);
        this.spawnParticle(f.x + f.facing * 42, GROUND_Y - 14, 0, 0, 24, '#a855f7', 'ring', 20);
        this.spawnSparks(f.x + f.facing * 52, GROUND_Y - 26, 22, '#c084fc');
      } else if (f.state === 'JOTARO_TIME_STOP' && f.stateFrame === spec.startup) {
        this.audio.playAuraPowerUp();
        this.shakeIntensity = Math.max(this.shakeIntensity, 16);
        this.spawnParticle(f.x, f.y - 98, 0, 0, 36, '#facc15', 'ring', 26);
        this.spawnParticle(f.x, f.y - 98, 0, 0, 22, '#a855f7', 'ring', 22);
        this.spawnSparks(f.x, f.y - 98, 28, '#facc15');
      } else if (f.state === 'BARBIE_STAR_DASH' && f.stateFrame === spec.startup) {
        this.audio.playDash(true);
        this.spawnSparks(f.x + f.facing * 40, f.y - 96, 14, '#f472b6');
      } else if (f.state === 'BARBIE_HEART_PULSE' && f.stateFrame === spec.startup) {
        this.audio.playAuraPowerUp();
        this.shakeIntensity = Math.max(this.shakeIntensity, 11);
        this.spawnParticle(f.x + f.facing * 64, f.y - 102, 0, 0, 24, '#ec4899', 'ring', 18);
        this.spawnSparks(f.x + f.facing * 72, f.y - 102, 22, '#fbcfe8');
      } else if (f.state === 'BARBIE_SUPER' && f.stateFrame === spec.startup) {
        this.audio.playEnergyBeam();
        this.shakeIntensity = Math.max(this.shakeIntensity, 16);
        this.spawnParticle(f.x, f.y - 96, 0, 0, 34, '#ec4899', 'ring', 24);
        this.spawnParticle(f.x, f.y - 96, 0, 0, 18, '#fbcfe8', 'ring', 20);
        this.spawnSparks(f.x, f.y - 96, 32, '#f472b6');
      } else if (f.state === 'ZE_GOTINHA_SHIELD_DASH' && f.stateFrame === spec.startup) {
        this.audio.playDash(true);
        this.spawnSparks(f.x + f.facing * 40, f.y - 96, 14, '#38bdf8');
      } else if (f.state === 'ZE_GOTINHA_SUS_PULSE' && f.stateFrame === spec.startup) {
        this.audio.playAuraPowerUp();
        this.shakeIntensity = Math.max(this.shakeIntensity, 11);
        this.spawnParticle(f.x + f.facing * 60, f.y - 96, 0, 0, 26, '#38bdf8', 'ring', 18);
        this.spawnSparks(f.x + f.facing * 68, f.y - 96, 22, '#e0f2fe');
      } else if (f.state === 'ZE_GOTINHA_SUPER' && f.stateFrame === spec.startup) {
        this.audio.playEnergyBeam();
        this.shakeIntensity = Math.max(this.shakeIntensity, 16);
        this.spawnParticle(f.x + f.facing * 32, f.y - 96, 0, 0, 34, '#38bdf8', 'ring', 24);
        this.spawnParticle(f.x + f.facing * 32, f.y - 96, 0, 0, 18, '#e0f2fe', 'ring', 20);
        this.spawnSparks(f.x + f.facing * 44, f.y - 96, 32, '#60a5fa');
      } else if (f.state === 'GHOSTFACE_SHADOW_LUNGE' && f.stateFrame === spec.startup) {
        this.audio.playDash(true);
        this.spawnSparks(f.x + f.facing * 42, f.y - 96, 14, '#ef4444');
      } else if (f.state === 'GHOSTFACE_CRIMSON_SLASH' && f.stateFrame === spec.startup) {
        this.audio.playWhoosh(true);
        this.shakeIntensity = Math.max(this.shakeIntensity, 12);
        this.spawnParticle(f.x + f.facing * 60, f.y - 96, 0, 0, 26, '#dc2626', 'ring', 18);
        this.spawnSparks(f.x + f.facing * 70, f.y - 96, 22, '#f87171');
      } else if (f.state === 'GHOSTFACE_SUPER' && f.stateFrame === spec.startup) {
        this.audio.playSpartanRoar();
        this.shakeIntensity = Math.max(this.shakeIntensity, 16);
        this.spawnParticle(f.x + f.facing * 38, f.y - 96, 0, 0, 34, '#dc2626', 'ring', 24);
        this.spawnParticle(f.x + f.facing * 38, f.y - 96, 0, 0, 18, '#fca5a5', 'ring', 20);
        this.spawnSparks(f.x + f.facing * 50, f.y - 96, 32, '#ef4444');
      } else if (f.state === 'ARROGANTE_CROWN_DASH' && f.stateFrame === spec.startup) {
        this.audio.playDash(true);
        this.spawnSparks(f.x + f.facing * 44, f.y - 96, 16, '#facc15');
      } else if (f.state === 'ARROGANTE_SLIDE_SHOT' && f.stateFrame === spec.startup) {
        this.audio.playEnergyBeam();
        this.shakeIntensity = Math.max(this.shakeIntensity, 12);
        this.spawnParticle(f.x + f.facing * 68, f.y - 52, 0, 0, 26, '#38bdf8', 'ring', 18);
        this.spawnSparks(f.x + f.facing * 74, f.y - 52, 22, '#7dd3fc');
      } else if (f.state === 'ARROGANTE_SUPER' && f.stateFrame === spec.startup) {
        this.audio.playEnergyBeam();
        this.shakeIntensity = Math.max(this.shakeIntensity, 16);
        this.spawnParticle(f.x + f.facing * 42, f.y - 96, 0, 0, 34, '#facc15', 'ring', 24);
        this.spawnParticle(f.x + f.facing * 42, f.y - 96, 0, 0, 18, '#38bdf8', 'ring', 20);
        this.spawnSparks(f.x + f.facing * 54, f.y - 96, 32, '#facc15');
      } else if (f.state === 'XANDYNHO_KEYTAR_RUSH' && f.stateFrame === spec.startup) {
        this.audio.playKeyboardWave();
        this.spawnElementalImpact('xandynho', f.x + f.facing * 48, f.y - 94, 14);
      } else if (f.state === 'XANDYNHO_BASS_DROP' && f.stateFrame === spec.startup) {
        this.audio.playKeyboardBassDrop();
        this.shakeIntensity = Math.max(this.shakeIntensity, 14);
        this.spawnParticle(f.x + f.facing * 36, GROUND_Y - 14, 0, 0, 28, '#c084fc', 'ring', 20);
        this.spawnElementalImpact('xandynho', f.x + f.facing * 46, GROUND_Y - 38, 20);
      } else if (f.state === 'XANDYNHO_SUPER' && f.stateFrame === spec.startup) {
        this.audio.playKeyboardSymphony();
        this.shakeIntensity = Math.max(this.shakeIntensity, 17);
        this.spawnParticle(f.x, f.y - 96, 0, 0, 36, '#38bdf8', 'ring', 24);
        this.spawnParticle(f.x, f.y - 96, 0, 0, 22, '#c084fc', 'ring', 20);
        this.spawnElementalImpact('xandynho', f.x + f.facing * 32, f.y - 96, 30);
      } else if (f.state === 'RATAO_CHUTE_RELAMPAGO' && f.stateFrame === spec.startup) {
        this.audio.playElectricKick();
        this.spawnSparks(f.x + f.facing * 45, f.y - 96, 14, '#38bdf8');
      } else if (f.state === 'RATAO_FURACAO' && f.stateFrame === 6) {
        this.audio.playTornado();
        this.projectiles.push({
          id: this.projectileSeq++,
          ownerIndex: f.playerIndex,
          type: 'ratao_tornado',
          x: f.x + f.facing * 64,
          y: GROUND_Y,
          originX: f.x,
          originY: GROUND_Y,
          vx: f.facing * 8.5,
          dir: f.facing,
          radius: 46,
          life: 0,
          returning: false,
          hooked: false,
          active: true,
          hitCount: 0,
        });
      } else if (f.state === 'RATAO_COMBO_SUPREMO') {
        if (f.stateFrame === 5 || f.stateFrame === 11 || f.stateFrame === 16) {
          this.audio.playWhoosh(true);
          if (f.stateFrame === 11) f.attackHitRegistered = false;
        }
      } else if (f.state === 'RATAO_EXPLOSAO' && f.stateFrame === spec.startup) {
        this.audio.playFireExplosion();
        this.shakeIntensity = Math.max(this.shakeIntensity, 18);
        this.spawnParticle(f.x, GROUND_Y - 70, 0, 0, 32, '#f97316', 'ring', 24);
        for (let i = 0; i < 34; i++) {
          this.spawnParticle(
            f.x + (Math.random() - 0.5) * 230,
            GROUND_Y - 12 - Math.random() * 90,
            (Math.random() - 0.5) * 9,
            -3 - Math.random() * 9,
            6 + Math.random() * 7,
            i % 3 === 0 ? '#fef08a' : i % 2 === 0 ? '#f97316' : '#dc2626',
            'fire',
            26
          );
        }
      }

      // Spawn elemental trails on active frames
      if (f.stateFrame >= spec.startup && f.stateFrame < spec.startup + spec.active) {
        this.spawnAttackElementalFX(f);
      }

      // On-hit cancels: PUNCH -> LOW_SLASH / COMBO_STRIKE / HEAVY_PUNCH / KICK / UPPERCUT / SWEEP / SPECIAL
      if (f.attackHitRegistered && f.stateFrame >= spec.startup + 2) {
        if ((input.specialJustPressed || input.power2JustPressed) && f.specialCooldown === 0) {
          if (this.triggerFighterSpecial(f, input)) return;
        }
        if ((f.id === 'mc_ratao' || f.id === 'lucario' || f.id === 'jotaro' || f.id === 'barbie' || f.id === 'ze_gotinha' || f.id === 'ghostface' || f.id === 'arrogante' || f.id === 'xandynho') && input.punchJustPressed && !input.down) {
          if (f.state === 'PUNCH') {
            f.state = 'LOW_SLASH';
            f.stateFrame = 0;
            f.vx = f.facing * 3.5;
            f.attackHitRegistered = false;
            this.playAttackSfx(f, false);
            return;
          }
          if (f.state === 'LOW_SLASH') {
            f.state = 'COMBO_STRIKE';
            f.stateFrame = 0;
            f.vx = f.facing * 4.5;
            f.attackHitRegistered = false;
            this.playAttackSfx(f, true);
            return;
          }
          if (f.state === 'COMBO_STRIKE') {
            f.state = 'HEAVY_PUNCH';
            f.stateFrame = 0;
            f.vx = f.facing * 4;
            f.attackHitRegistered = false;
            this.playAttackSfx(f, true);
            return;
          }
        }
        if (
          f.state === 'PUNCH' &&
          (f.id === 'goku' || f.id === 'kratos') &&
          input.punchJustPressed &&
          !input.down
        ) {
          f.state = 'LOW_SLASH';
          f.stateFrame = 0;
          f.vx = f.facing * 3;
          f.attackHitRegistered = false;
          this.playAttackSfx(f, false);
          return;
        }
        if ((f.state === 'PUNCH' || f.state === 'LOW_SLASH' || f.state === 'COMBO_STRIKE') && input.kickJustPressed) {
          f.state = input.down
            ? 'SWEEP'
            : f.id === 'mc_ratao' || f.id === 'lucario' || f.id === 'jotaro' || f.id === 'barbie' || f.id === 'ze_gotinha' || f.id === 'ghostface' || f.id === 'arrogante' || f.id === 'xandynho'
              ? 'HEAVY_KICK'
              : 'KICK';
          f.stateFrame = 0;
          f.vx = f.facing * 2.5;
          f.attackHitRegistered = false;
          this.playAttackSfx(f, true);
          return;
        }
        if ((f.state === 'PUNCH' || f.state === 'KICK' || f.state === 'LOW_SLASH' || f.state === 'LOW_KICK') && input.punchJustPressed && input.down) {
          f.state = 'UPPERCUT';
          f.stateFrame = 0;
          f.vx = f.facing * 2;
          f.attackHitRegistered = false;
          this.playAttackSfx(f, true);
          return;
        }
        if ((f.state === 'KICK' || f.state === 'LOW_SLASH' || f.state === 'LOW_KICK') && input.kickJustPressed && input.down) {
          f.state = 'SWEEP';
          f.stateFrame = 0;
          f.vx = f.facing * 2;
          f.attackHitRegistered = false;
          this.playAttackSfx(f, true);
          return;
        }
      }

      // Buffer actions pressed in the final recovery frames
      if (f.stateFrame >= spec.startup + spec.active) {
        this.captureInputBuffer(f, input, tapDir, isDoubleTap);
      }

      if (f.stateFrame >= total) {
        f.facing = opp.x >= f.x ? 1 : -1;
        if (this.consumeBufferedAction(f, input)) return;
        f.state = input.down ? 'CROUCH' : 'IDLE';
        f.stateFrame = 0;
      }
      return;
    }

    if (f.state === 'KAMEHAMEHA' || f.state === 'RATAO_KAMEHAMEHA') {
      if (f.stateFrame < 16 && f.stateFrame % 2 === 0) {
        this.spawnParticle(
          f.x - f.facing * 8 + (Math.random() - 0.5) * 28,
          f.y - 104 + (Math.random() - 0.5) * 28,
          (Math.random() - 0.5) * 2,
          (Math.random() - 0.5) * 2,
          3.5 + Math.random() * 3,
          Math.random() > 0.35 ? '#38bdf8' : '#f0f9ff',
          'spark',
          12
        );
      }
      if (f.stateFrame === 16) {
        this.fireKamehameha(f);
      }
      if (f.stateFrame >= 28) {
        this.captureInputBuffer(f, input, tapDir, isDoubleTap);
      }
      if (f.stateFrame >= 36) {
        f.facing = opp.x >= f.x ? 1 : -1;
        if (this.consumeBufferedAction(f, input)) return;
        f.state = input.down ? 'CROUCH' : 'IDLE';
        f.stateFrame = 0;
      }
      return;
    }

    if (f.state === 'RATAO_BOLA_ENERGIA' || f.state === 'SPECIAL') {
      if (f.state === 'RATAO_BOLA_ENERGIA' && f.stateFrame < 8 && f.stateFrame % 2 === 0) {
        this.spawnParticle(
          f.x + f.facing * 36 + (Math.random() - 0.5) * 20,
          f.y - 106 + (Math.random() - 0.5) * 20,
          0,
          0,
          3.5,
          '#c084fc',
          'spark',
          10
        );
      }
      if (f.stateFrame === 8) {
        this.fireSpecial(f);
      }
      if (f.stateFrame >= 19) {
        this.captureInputBuffer(f, input, tapDir, isDoubleTap);
      }
      if (f.stateFrame >= 26) {
        if (this.consumeBufferedAction(f, input)) return;
        f.state = 'IDLE';
        f.stateFrame = 0;
      }
      return;
    }

    if (f.state === 'RATAO_TELEPORTE') {
      if (f.stateFrame < 8) {
        f.invulnTimer = 2;
        if (f.stateFrame % 2 === 0) {
          this.spawnSparks(f.x, f.y - 96, 5, '#a855f7');
        }
      }
      if (f.stateFrame === 8) {
        this.audio.playTeleport();
        this.spawnSparks(f.x, f.y - 96, 14, '#c084fc');
        const destX = opp.x - opp.facing * 92;
        f.x = Math.max(ARENA_LEFT, Math.min(ARENA_RIGHT, destX));
        f.facing = opp.x >= f.x ? 1 : -1;
        f.invulnTimer = 8;
        this.spawnSparks(f.x, f.y - 96, 16, '#a855f7');
      }
      if (f.stateFrame >= 16) {
        this.captureInputBuffer(f, input, tapDir, isDoubleTap);
      }
      if (f.stateFrame >= 20) {
        if (this.consumeBufferedAction(f, input)) return;
        f.state = 'IDLE';
        f.stateFrame = 0;
      }
      return;
    }

    if (f.state === 'RATAO_AURA') {
      if (f.stateFrame < 10) f.invulnTimer = 2;
      if (f.stateFrame === 8) {
        this.audio.playAuraPowerUp();
        f.auraBuffTimer = 420;
        this.shakeIntensity = Math.max(this.shakeIntensity, 7);
        this.spawnParticle(f.x, f.y - 96, 0, 0, 22, '#facc15', 'ring', 18);
        this.spawnSparks(f.x, f.y - 96, 22, '#fde047');
        this.emitSnapshot();
      }
      if (f.stateFrame >= 18) {
        this.captureInputBuffer(f, input, tapDir, isDoubleTap);
      }
      if (f.stateFrame >= 22) {
        if (this.consumeBufferedAction(f, input)) return;
        f.state = 'IDLE';
        f.stateFrame = 0;
      }
      return;
    }

    if (f.state === 'RATAO_FANTASMA') {
      if (f.stateFrame === 8) {
        this.audio.playTeleport();
        this.projectiles.push({
          id: this.projectileSeq++,
          ownerIndex: f.playerIndex,
          type: 'ratao_ghost',
          x: f.x + f.facing * 54,
          y: GROUND_Y,
          originX: f.x + f.facing * 44,
          originY: GROUND_Y,
          vx: f.facing * 14.5,
          dir: f.facing,
          radius: 34,
          life: 0,
          returning: false,
          hooked: false,
          active: true,
        });
      }
      if (f.stateFrame >= 18) {
        this.captureInputBuffer(f, input, tapDir, isDoubleTap);
      }
      if (f.stateFrame >= 24) {
        if (this.consumeBufferedAction(f, input)) return;
        f.state = 'IDLE';
        f.stateFrame = 0;
      }
      return;
    }

    if (f.state === 'RATAO_CHUVA') {
      if (f.stateFrame === 9) {
        this.audio.playTeleport();
        this.shakeIntensity = Math.max(this.shakeIntensity, 8);
        this.spawnSparks(f.x, f.y - 120, 14, '#c084fc');
        for (let idx = 0; idx < 6; idx++) {
          const offsetX = (idx - 2.5) * 58;
          const dropX = Math.max(ARENA_LEFT, Math.min(ARENA_RIGHT, opp.x + offsetX));
          this.projectiles.push({
            id: this.projectileSeq++,
            ownerIndex: f.playerIndex,
            type: 'ratao_rain_head',
            x: dropX,
            y: 60 - idx * 38,
            originX: dropX,
            originY: 60,
            vx: (Math.random() - 0.5) * 1.4,
            vy: 10.5 + (idx % 3) * 1.6,
            dir: f.facing,
            radius: 24,
            life: 0,
            returning: false,
            hooked: false,
            active: true,
          });
        }
      }
      if (f.stateFrame >= 18) {
        this.captureInputBuffer(f, input, tapDir, isDoubleTap);
      }
      if (f.stateFrame >= 26) {
        if (this.consumeBufferedAction(f, input)) return;
        f.state = 'IDLE';
        f.stateFrame = 0;
      }
      return;
    }

    // Airborne states (Full Jump, Hop / Pulinho & Air Steering)
    if (f.y < GROUND_Y || f.state === 'JUMP' || f.state === 'AIR_PUNCH' || f.state === 'AIR_KICK') {
      f.jumpHeldFrames++;

      // Hop (Pulinho): releasing Up within 9 frames caps peak height around ~80px to clear sweeps & hit overheads fast
      if (!f.isHop && !input.up && f.jumpHeldFrames <= 9 && f.vy < 0) {
        const currentHeight = Math.max(0, GROUND_Y - f.y);
        const remaining = Math.max(0, HOP_PEAK_HEIGHT - currentHeight);
        const targetVy = -Math.sqrt(2 * GRAVITY * remaining);
        if (f.vy < targetVy) {
          f.vy = targetVy;
        }
        f.isHop = true;
      }

      // Subtle responsive air steering
      const airDir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
      if (airDir !== 0) {
        const maxAirVx = Math.max(7.2, Math.abs(f.vx));
        f.vx = Math.max(-maxAirVx, Math.min(maxAirVx, f.vx + airDir * 0.28));
      }

      if (f.state === 'JUMP') {
        if (input.punchJustPressed) {
          f.state = 'AIR_PUNCH';
          f.stateFrame = 0;
          f.attackHitRegistered = false;
          this.playAttackSfx(f, false);
        } else if (input.kickJustPressed) {
          f.state = 'AIR_KICK';
          f.stateFrame = 0;
          f.attackHitRegistered = false;
          this.playAttackSfx(f, true);
        }
      } else if (f.state === 'AIR_PUNCH' || f.state === 'AIR_KICK') {
        this.spawnAttackElementalFX(f);
        const spec = ATTACK_SPECS[f.state];
        if (f.stateFrame >= spec.startup + spec.active + spec.recovery) {
          f.state = 'JUMP';
          f.stateFrame = 0;
        }
      }

      // Buffer landing ground actions while descending near the floor
      if (f.vy > 2 && f.y >= GROUND_Y - 70) {
        this.captureInputBuffer(f, input, tapDir, isDoubleTap);
      }

      f.x += f.vx;
      f.y += f.vy;
      f.vy += GRAVITY;
      this.clampArena(f);

      if (f.y >= GROUND_Y) {
        f.y = GROUND_Y;
        f.vy = 0;
        f.vx *= 0.42;
        f.isHop = false;
        f.jumpHeldFrames = 0;
        f.landingSquash = 1.0;
        f.landingTimer = 8;
        f.facing = opp.x >= f.x ? 1 : -1;
        this.audio.playLanding();
        for (let i = 0; i < 5; i++) {
          this.spawnParticle(
            f.x + (Math.random() - 0.5) * 34,
            GROUND_Y - 2,
            (Math.random() - 0.5) * 4.5,
            -0.6 - Math.random() * 1.4,
            3 + Math.random() * 2.5,
            'rgba(148, 163, 184, 0.55)',
            'smoke',
            15
          );
        }

        if (this.consumeBufferedAction(f, input)) return;

        f.state = input.down ? 'CROUCH' : 'IDLE';
        f.stateFrame = 0;
      }
      return;
    }

    // Active Dash / Wavedash state
    if (f.state === 'DASH_FWD' || f.state === 'DASH_BACK') {
      const dashDir = f.state === 'DASH_FWD' ? f.facing : (-f.facing as 1 | -1);

      // Wavedash Block-Cancel (MK11/MK1 style: Dash -> Block -> Dash)
      if (f.stateFrame >= 2 && input.blockJustPressed) {
        f.lastBlockCancelFrame = this.tick;
        f.vx *= 0.35;
        f.state = input.down ? 'BLOCK_CROUCH' : 'BLOCK_STAND';
        f.stateFrame = 0;
        return;
      }

      // Wavedash Rapid Re-Dash or Reverse-Dash mid-dash
      if (f.stateFrame >= 4 && tapDir !== 0 && isDoubleTap) {
        this.startDash(f, tapDir, true);
        return;
      }

      // Dash-cancel into attacks, dodge, special, or Jump/Hop
      if (f.stateFrame >= 2) {
        if ((input.specialJustPressed || input.power2JustPressed) && f.specialCooldown === 0) {
          if (this.triggerFighterSpecial(f, input)) return;
        }
        if (input.dodgeJustPressed && f.dodgeCooldown === 0) {
          const moveDir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
          f.state = moveDir === -f.facing ? 'DODGE_BACK' : 'DODGE_FWD';
          f.stateFrame = 0;
          f.dodgeCooldown = 28;
          f.invulnTimer = 11;
          this.audio.playDash(false);
          return;
        }
        if (input.punchJustPressed) {
          const moveDir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
          const hasHeavy = f.id === 'mc_ratao' || f.id === 'lucario' || f.id === 'jotaro' || f.id === 'barbie' || f.id === 'ze_gotinha' || f.id === 'ghostface' || f.id === 'arrogante' || f.id === 'xandynho';
          f.state =
            input.down
              ? 'UPPERCUT'
              : hasHeavy && moveDir === f.facing
                ? 'HEAVY_PUNCH'
                : hasHeavy && moveDir === -f.facing
                  ? 'LOW_SLASH'
                  : 'PUNCH';
          f.stateFrame = 0;
          f.vx = dashDir * 3.5;
          f.attackHitRegistered = false;
          f.wavedashChain = 0;
          this.playAttackSfx(f, input.down || f.state === 'HEAVY_PUNCH');
          return;
        }
        if (input.kickJustPressed) {
          const moveDir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
          const hasHeavy = f.id === 'mc_ratao' || f.id === 'lucario' || f.id === 'jotaro' || f.id === 'barbie' || f.id === 'ze_gotinha' || f.id === 'ghostface' || f.id === 'arrogante' || f.id === 'xandynho';
          f.state =
            input.down
              ? 'SWEEP'
              : hasHeavy && moveDir === f.facing
                ? 'HEAVY_KICK'
                : hasHeavy && moveDir === -f.facing
                  ? 'LOW_KICK'
                  : 'KICK';
          f.stateFrame = 0;
          f.vx = dashDir * 3.5;
          f.attackHitRegistered = false;
          f.wavedashChain = 0;
          this.playAttackSfx(f, true);
          return;
        }
        if (input.upJustPressed) {
          const moveDir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
          f.vy = JUMP_VY;
          f.vx = (moveDir !== 0 ? moveDir : dashDir) * 7.6;
          f.y -= 1;
          f.jumpHeldFrames = 0;
          f.isHop = false;
          f.wavedashChain = 0;
          f.state = 'JUMP';
          f.stateFrame = 0;
          return;
        }
      }

      // Burst movement with smooth deceleration + wavedash speed boost
      if (f.stateFrame <= DASH_ACTIVE_FRAMES) {
        const baseSpeed = f.state === 'DASH_FWD' ? DASH_FWD_SPEED : DASH_BACK_SPEED;
        const waveBoost = f.wavedashChain > 0 ? 1.2 : 1.0;
        const decay = 1 - (f.stateFrame / (DASH_TOTAL_FRAMES + 2)) * 0.72;
        f.vx = dashDir * baseSpeed * waveBoost * decay;
        f.x += f.vx;
        this.clampArena(f);
      } else {
        // Silky glide-out recovery that allows early walk/crouch transitions
        f.vx *= 0.72;
        f.x += f.vx;
        this.clampArena(f);
        if (input.down) {
          f.wavedashChain = 0;
          f.state = 'CROUCH';
          f.stateFrame = 0;
          return;
        }
        const moveDir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
        if (moveDir !== 0) {
          f.facing = opp.x >= f.x ? 1 : -1;
          f.wavedashChain = 0;
          f.state = moveDir === f.facing ? 'WALK_FWD' : 'WALK_BACK';
          f.stateFrame = 0;
          return;
        }
      }

      // Continuous silky afterimages during dash burst
      if (f.stateFrame <= 9) {
        const isKazan = f.id === 'kazan';
        const isGoku = f.id === 'goku';
        const isKratos = f.id === 'kratos';
        f.afterimages.push({
          x: f.x,
          y: f.y,
          facing: f.facing,
          state: f.state,
          stateFrame: f.stateFrame,
          alpha: f.wavedashChain > 0 ? 0.44 : 0.32,
          color: isKazan
            ? 'rgba(251, 146, 60, 0.55)'
            : isGoku
              ? 'rgba(250, 204, 21, 0.55)'
              : isKratos
                ? 'rgba(239, 68, 68, 0.55)'
                : 'rgba(56, 189, 248, 0.55)',
        });
      }

      if (f.stateFrame >= DASH_TOTAL_FRAMES) {
        f.facing = opp.x >= f.x ? 1 : -1;
        f.state = input.down ? 'CROUCH' : 'IDLE';
        f.stateFrame = 0;
      }
      return;
    }

    // Auto-face opponent whenever neutral on ground
    f.facing = opp.x >= f.x ? 1 : -1;

    // Execute buffered action if one was queued just before returning to neutral
    if (this.consumeBufferedAction(f, input)) {
      return;
    }

    // Grounded neutral actions & transitions
    // 0. Dash / Wavedash (double-tap OR single tap right after Block-cancel)
    const blockCancelWindow = this.tick - f.lastBlockCancelFrame <= 15;
    if (!input.down && tapDir !== 0 && (isDoubleTap || blockCancelWindow)) {
      this.startDash(f, tapDir, blockCancelWindow || f.wavedashChain > 0);
      return;
    }

    // 1. Special moves & Power 2
    if ((input.specialJustPressed || input.power2JustPressed) && f.specialCooldown === 0) {
      if (this.triggerFighterSpecial(f, input)) return;
    }

    // 1b. Dodge (Esquiva Frontal / Para Trás)
    if (input.dodgeJustPressed && f.dodgeCooldown === 0) {
      const moveDir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
      f.state = moveDir === -f.facing ? 'DODGE_BACK' : 'DODGE_FWD';
      f.stateFrame = 0;
      f.dodgeCooldown = 28;
      f.invulnTimer = 11;
      f.wavedashChain = 0;
      this.audio.playDash(false);
      return;
    }

    // 2. Block (dedicated MK-style block button)
    if (input.block) {
      f.vx *= 0.65;
      if (Math.abs(f.vx) < 0.2) f.vx = 0;
      f.x += f.vx;
      this.clampArena(f);
      const nextBlock: FighterState = input.down ? 'BLOCK_CROUCH' : 'BLOCK_STAND';
      if (f.state !== nextBlock) {
        f.state = nextBlock;
        f.stateFrame = 0;
      }
      return;
    }

    // 3. Attacks
    if (input.punchJustPressed) {
      const moveDir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
      const hasHeavy = f.id === 'mc_ratao' || f.id === 'lucario' || f.id === 'jotaro' || f.id === 'barbie' || f.id === 'ze_gotinha' || f.id === 'ghostface' || f.id === 'arrogante' || f.id === 'xandynho';
      f.state =
        input.down
          ? 'UPPERCUT'
          : hasHeavy && moveDir === f.facing
            ? 'HEAVY_PUNCH'
            : hasHeavy && moveDir === -f.facing
              ? 'LOW_SLASH'
              : 'PUNCH';
      f.stateFrame = 0;
      f.vx *= 0.35;
      f.attackHitRegistered = false;
      f.wavedashChain = 0;
      this.playAttackSfx(f, input.down || f.state === 'HEAVY_PUNCH');
      return;
    }

    if (input.kickJustPressed) {
      const moveDir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
      const hasHeavy = f.id === 'mc_ratao' || f.id === 'lucario' || f.id === 'jotaro' || f.id === 'barbie' || f.id === 'ze_gotinha' || f.id === 'ghostface' || f.id === 'arrogante' || f.id === 'xandynho';
      f.state =
        input.down
          ? 'SWEEP'
          : hasHeavy && moveDir === f.facing
            ? 'HEAVY_KICK'
            : hasHeavy && moveDir === -f.facing
              ? 'LOW_KICK'
              : 'KICK';
      f.stateFrame = 0;
      f.vx *= 0.35;
      f.attackHitRegistered = false;
      f.wavedashChain = 0;
      this.playAttackSfx(f, true);
      return;
    }

    // 4. Jump / Hop (Pulinho) — carries horizontal momentum
    if (input.upJustPressed || (input.up && f.y >= GROUND_Y)) {
      const moveDir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
      f.vy = JUMP_VY;
      const baseAir = Math.abs(f.vx) > 5.5 ? f.vx * 0.78 : moveDir * 5.8;
      f.vx = Math.max(-8.6, Math.min(8.6, baseAir));
      f.y -= 1;
      f.jumpHeldFrames = 0;
      f.isHop = false;
      f.wavedashChain = 0;
      f.state = 'JUMP';
      f.stateFrame = 0;
      for (let i = 0; i < 4; i++) {
        this.spawnParticle(
          f.x + (Math.random() - 0.5) * 28,
          GROUND_Y - 2,
          (Math.random() - 0.5) * 3.5,
          -0.6 - Math.random() * 1.3,
          3 + Math.random() * 2,
          'rgba(148, 163, 184, 0.5)',
          'smoke',
          14
        );
      }
      return;
    }

    // 5. Crouch (with smooth stop friction)
    if (input.down) {
      f.vx *= 0.65;
      if (Math.abs(f.vx) < 0.25) f.vx = 0;
      f.x += f.vx;
      this.clampArena(f);
      f.wavedashChain = 0;
      if (f.state !== 'CROUCH') {
        f.state = 'CROUCH';
        f.stateFrame = 0;
      }
      return;
    }

    // 6. Walk forward / backward (snappy agile acceleration curve)
    const moveDir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    if (moveDir !== 0) {
      f.wavedashChain = 0;
      const movingForward = moveDir === f.facing;
      const agile =
        f.id === 'goku' ||
        f.id === 'kratos' ||
        f.id === 'mc_ratao' ||
        f.id === 'lucario' ||
        f.id === 'jotaro' ||
        f.id === 'barbie' ||
        f.id === 'ze_gotinha' ||
        f.id === 'ghostface' ||
        f.id === 'arrogante' ||
        f.id === 'xandynho';
      const buffMult = f.auraBuffTimer > 0 ? 1.10 : 1;
      const fwdSpd = (agile ? WALK_FWD_SPEED * 1.05 : WALK_FWD_SPEED) * buffMult;
      const backSpd = (agile ? WALK_BACK_SPEED * 1.05 : WALK_BACK_SPEED) * buffMult;
      const targetVx = moveDir * (movingForward ? fwdSpd : backSpd);
      const accel = agile ? 0.50 : 0.45;
      f.vx += (targetVx - f.vx) * accel;
      f.x += f.vx;
      this.clampArena(f);
      const nextWalk: FighterState = movingForward ? 'WALK_FWD' : 'WALK_BACK';
      if (f.state !== nextWalk) {
        f.state = nextWalk;
        f.stateFrame = 0;
      }
      if (movingForward && f.stateFrame % 9 === 0) {
        this.spawnParticle(
          f.x - f.facing * 12,
          GROUND_Y - 2,
          -f.facing * (1 + Math.random() * 1.4),
          -0.5 - Math.random() * 0.9,
          2.8 + Math.random() * 1.6,
          'rgba(148, 163, 184, 0.42)',
          'smoke',
          12
        );
      }
      return;
    }

    // 7. Idle (smooth deceleration glide instead of harsh dead-stop)
    f.vx *=
      f.id === 'goku' ||
      f.id === 'kratos' ||
      f.id === 'mc_ratao' ||
      f.id === 'lucario' ||
      f.id === 'jotaro' ||
      f.id === 'barbie' ||
      f.id === 'ze_gotinha' ||
      f.id === 'ghostface' ||
      f.id === 'arrogante' ||
      f.id === 'xandynho'
        ? 0.72
        : 0.65;
    if (Math.abs(f.vx) < 0.25) f.vx = 0;
    if (f.vx !== 0) {
      f.x += f.vx;
      this.clampArena(f);
    }
    if (this.tick - f.lastBlockCancelFrame > 16) {
      f.wavedashChain = 0;
    }
    if (f.state !== 'IDLE') {
      f.state = 'IDLE';
      f.stateFrame = 0;
    }
  }

  private captureInputBuffer(
    f: Fighter,
    input: PlayerInput,
    tapDir: -1 | 0 | 1,
    isDoubleTap: boolean
  ): void {
    const expiresTick = this.tick + INPUT_BUFFER_FRAMES;
    if (input.power2JustPressed && f.specialCooldown === 0) {
      f.bufferedAction = { kind: 'POWER2', expiresTick };
    } else if (input.specialJustPressed && f.specialCooldown === 0) {
      f.bufferedAction = { kind: 'SPECIAL', expiresTick };
    } else if (input.dodgeJustPressed && f.dodgeCooldown === 0) {
      f.bufferedAction = { kind: 'DODGE', expiresTick };
    } else if (input.punchJustPressed) {
      f.bufferedAction = { kind: input.down ? 'UPPERCUT' : 'PUNCH', expiresTick };
    } else if (input.kickJustPressed) {
      f.bufferedAction = { kind: input.down ? 'SWEEP' : 'KICK', expiresTick };
    } else if (input.upJustPressed) {
      f.bufferedAction = { kind: 'JUMP', expiresTick };
    } else if (tapDir !== 0 && isDoubleTap) {
      f.bufferedAction = { kind: tapDir === -1 ? 'DASH_LEFT' : 'DASH_RIGHT', expiresTick };
    }
  }

  private consumeBufferedAction(f: Fighter, input: PlayerInput): boolean {
    const buf = f.bufferedAction;
    if (!buf) return false;
    f.bufferedAction = null;
    if (this.tick > buf.expiresTick) return false;

    switch (buf.kind) {
      case 'POWER2':
        if (f.specialCooldown > 0) return false;
        return this.triggerFighterSpecial(f, {
          ...input,
          power2JustPressed: true,
          specialJustPressed: false,
        });

      case 'SPECIAL':
        if (f.specialCooldown > 0) return false;
        return this.triggerFighterSpecial(f, {
          ...input,
          specialJustPressed: true,
          power2JustPressed: false,
        });

      case 'DODGE': {
        if (f.dodgeCooldown > 0) return false;
        const moveDir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
        f.state = moveDir === -f.facing ? 'DODGE_BACK' : 'DODGE_FWD';
        f.stateFrame = 0;
        f.dodgeCooldown = 28;
        f.invulnTimer = 11;
        this.audio.playDash(false);
        return true;
      }

      case 'UPPERCUT':
      case 'PUNCH':
      case 'HEAVY_PUNCH':
        f.state = buf.kind;
        f.stateFrame = 0;
        f.vx *= 0.35;
        f.attackHitRegistered = false;
        f.wavedashChain = 0;
        this.playAttackSfx(f, buf.kind !== 'PUNCH');
        return true;

      case 'SWEEP':
      case 'KICK':
      case 'HEAVY_KICK':
        f.state = buf.kind;
        f.stateFrame = 0;
        f.vx *= 0.35;
        f.attackHitRegistered = false;
        f.wavedashChain = 0;
        this.playAttackSfx(f, true);
        return true;

      case 'JUMP': {
        const moveDir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
        f.vy = JUMP_VY;
        f.vx = moveDir * 5.8;
        f.y -= 1;
        f.jumpHeldFrames = 0;
        f.isHop = false;
        f.wavedashChain = 0;
        f.state = 'JUMP';
        f.stateFrame = 0;
        return true;
      }

      case 'DASH_LEFT':
        this.startDash(f, -1, f.wavedashChain > 0);
        return true;

      case 'DASH_RIGHT':
        this.startDash(f, 1, f.wavedashChain > 0);
        return true;
    }
  }

  private startDash(f: Fighter, dir: -1 | 1, isWavedash: boolean): void {
    const isForward = dir === f.facing;
    f.state = isForward ? 'DASH_FWD' : 'DASH_BACK';
    f.stateFrame = 0;
    f.wavedashChain = isWavedash ? Math.min(5, f.wavedashChain + 1) : 0;
    f.lastBlockCancelFrame = -100;
    f.bufferedAction = null;
    this.audio.playDash(isWavedash);

    // Ground dust burst at feet
    for (let i = 0; i < (isWavedash ? 8 : 5); i++) {
      this.spawnParticle(
        f.x + (Math.random() - 0.5) * 26,
        GROUND_Y - 2,
        -dir * (2 + Math.random() * 3.5),
        -0.6 - Math.random() * 1.6,
        3.5 + Math.random() * 2.5,
        isWavedash
          ? f.id === 'kazan'
            ? 'rgba(251, 146, 60, 0.7)'
            : 'rgba(125, 211, 252, 0.7)'
          : 'rgba(148, 163, 184, 0.55)',
        'smoke',
        16
      );
    }
  }

  private updatePhysicsOnly(f: Fighter): void {
    if (f.y < GROUND_Y || f.vy !== 0) {
      f.x += f.vx;
      f.y += f.vy;
      f.vy += GRAVITY;
      this.clampArena(f);
      if (f.y >= GROUND_Y) {
        f.y = GROUND_Y;
        f.vy = 0;
        f.vx = 0;
        if (f.state === 'KNOCKDOWN' || f.state === 'LAUNCHED') {
          f.state = 'DEFEATED';
          f.stateFrame = 0;
          this.audio.playLanding();
        }
      }
    }
  }

  private clampArena(f: Fighter): void {
    f.x = Math.max(ARENA_LEFT, Math.min(ARENA_RIGHT, f.x));
  }

  private resolvePushbox(): void {
    // Prevent fighters standing inside each other when on similar height
    if (Math.abs(this.p1.y - this.p2.y) > 95) return;
    if (
      this.p1.state === 'GROUNDED' ||
      this.p2.state === 'GROUNDED' ||
      this.p1.state === 'STUN_PULLED' ||
      this.p2.state === 'STUN_PULLED'
    ) {
      return;
    }

    const minDist = 56;
    const dx = this.p2.x - this.p1.x;
    const absDx = Math.abs(dx);
    if (absDx < minDist) {
      const overlap = ((minDist - absDx) / 2) * 0.68;
      const pushDir = dx >= 0 ? 1 : -1;
      this.p1.x -= pushDir * overlap;
      this.p2.x += pushDir * overlap;
      this.clampArena(this.p1);
      this.clampArena(this.p2);
    }
  }

  private getHurtbox(f: Fighter): Rect | null {
    if (
      f.invulnTimer > 0 ||
      f.state === 'GROUNDED' ||
      f.state === 'KNOCKDOWN' ||
      f.state === 'DEFEATED' ||
      f.state === 'FATALITY_EXEC' ||
      f.state === 'FATALITY_VICTIM' ||
      f.shattered
    ) {
      return null;
    }

    const crouching =
      f.state === 'CROUCH' || f.state === 'BLOCK_CROUCH' || f.state === 'SWEEP';
    const w = 54;
    const h = crouching ? 105 : 162;
    return {
      x: f.x - w / 2,
      y: f.y - h,
      w,
      h,
    };
  }

  private resolveSpecialMove(
    f: Fighter,
    input: Pick<PlayerInput, 'left' | 'right' | 'up' | 'down' | 'block' | 'power2JustPressed'>
  ): { state: FighterState; cooldown: number; vx: number; cost: number; audioKind?: 'beam' | 'dash' | 'whoosh' | 'aura' } {
    const moveDir = (input.right ? 1 : 0) - (input.left ? 1 : 0);

    if (f.id === 'subzerox') {
      return { state: 'SPECIAL', cooldown: 85, vx: 0, cost: 0 };
    }

    if (f.id === 'kazan') {
      return { state: 'SPECIAL', cooldown: 85, vx: 0, cost: getSpecialMoveEnergyCost(f.id, 'SPECIAL') };
    }

    if (f.id === 'goku') {
      if (input.down || moveDir === -f.facing) {
        return {
          state: 'KAMEHAMEHA',
          cooldown: 94,
          vx: 0,
          cost: getSpecialMoveEnergyCost(f.id, 'KAMEHAMEHA'),
          audioKind: 'whoosh',
        };
      }
      if (moveDir === f.facing) {
        return {
          state: 'DRAGON_FIST',
          cooldown: 68,
          vx: f.facing * 4.5,
          cost: getSpecialMoveEnergyCost(f.id, 'DRAGON_FIST'),
          audioKind: 'dash',
        };
      }
      return { state: 'SPECIAL', cooldown: 74, vx: 0, cost: getSpecialMoveEnergyCost(f.id, 'SPECIAL') };
    }

    if (f.id === 'kratos') {
      if (input.block || moveDir === -f.facing) {
        return {
          state: 'SPARTAN_ROAR',
          cooldown: 84,
          vx: 0,
          cost: getSpecialMoveEnergyCost(f.id, 'SPARTAN_ROAR'),
        };
      }
      if (input.down) {
        return {
          state: 'GROUND_SLAM',
          cooldown: 84,
          vx: 0,
          cost: getSpecialMoveEnergyCost(f.id, 'GROUND_SLAM'),
          audioKind: 'whoosh',
        };
      }
      if (input.up) {
        return {
          state: 'SPIN_SLASH',
          cooldown: 68,
          vx: f.facing * 2.5,
          cost: getSpecialMoveEnergyCost(f.id, 'SPIN_SLASH'),
          audioKind: 'whoosh',
        };
      }
      if (moveDir === f.facing) {
        return {
          state: 'SPARTAN_RUSH',
          cooldown: 66,
          vx: f.facing * 4.5,
          cost: getSpecialMoveEnergyCost(f.id, 'SPARTAN_RUSH'),
          audioKind: 'dash',
        };
      }
      return { state: 'SPECIAL', cooldown: 84, vx: 0, cost: getSpecialMoveEnergyCost(f.id, 'SPECIAL') };
    }

    if (f.id === 'mc_ratao') {
      if (input.power2JustPressed) {
        if (input.up) {
          return { state: 'RATAO_CHUVA', cooldown: 92, vx: 0, cost: getSpecialMoveEnergyCost(f.id, 'RATAO_CHUVA') };
        }
        if (moveDir === f.facing) {
          return {
            state: 'RATAO_COMBO_SUPREMO',
            cooldown: 84,
            vx: f.facing * 4.5,
            cost: getSpecialMoveEnergyCost(f.id, 'RATAO_COMBO_SUPREMO'),
            audioKind: 'dash',
          };
        }
        if (moveDir === -f.facing) {
          return { state: 'RATAO_AURA', cooldown: 84, vx: 0, cost: getSpecialMoveEnergyCost(f.id, 'RATAO_AURA') };
        }
        if (input.down) {
          return {
            state: 'RATAO_KAMEHAMEHA',
            cooldown: 92,
            vx: 0,
            cost: getSpecialMoveEnergyCost(f.id, 'RATAO_KAMEHAMEHA'),
            audioKind: 'whoosh',
          };
        }
        return { state: 'RATAO_FANTASMA', cooldown: 72, vx: 0, cost: getSpecialMoveEnergyCost(f.id, 'RATAO_FANTASMA') };
      }

      if (input.block) {
        return {
          state: 'RATAO_KAMEHAMEHA',
          cooldown: 92,
          vx: 0,
          cost: getSpecialMoveEnergyCost(f.id, 'RATAO_KAMEHAMEHA'),
          audioKind: 'whoosh',
        };
      }
      if (input.down) {
        return {
          state: 'RATAO_EXPLOSAO',
          cooldown: 90,
          vx: 0,
          cost: getSpecialMoveEnergyCost(f.id, 'RATAO_EXPLOSAO'),
          audioKind: 'whoosh',
        };
      }
      if (input.up) {
        return {
          state: 'RATAO_FURACAO',
          cooldown: 76,
          vx: f.facing * 2.5,
          cost: getSpecialMoveEnergyCost(f.id, 'RATAO_FURACAO'),
          audioKind: 'whoosh',
        };
      }
      if (moveDir === f.facing) {
        return {
          state: 'RATAO_CHUTE_RELAMPAGO',
          cooldown: 68,
          vx: f.facing * 4.5,
          cost: getSpecialMoveEnergyCost(f.id, 'RATAO_CHUTE_RELAMPAGO'),
          audioKind: 'dash',
        };
      }
      if (moveDir === -f.facing) {
        return { state: 'RATAO_TELEPORTE', cooldown: 60, vx: 0, cost: getSpecialMoveEnergyCost(f.id, 'RATAO_TELEPORTE') };
      }
      return { state: 'RATAO_BOLA_ENERGIA', cooldown: 62, vx: 0, cost: getSpecialMoveEnergyCost(f.id, 'RATAO_BOLA_ENERGIA') };
    }

    if (f.id === 'lucario') {
      if (input.power2JustPressed) {
        if (moveDir === f.facing) {
          return { state: 'LUCARIO_AURA_DASH', cooldown: 66, vx: f.facing * 4.5, cost: getSpecialMoveEnergyCost(f.id, 'LUCARIO_AURA_DASH'), audioKind: 'dash' };
        }
        if (input.down) {
          return { state: 'LUCARIO_AURA_PULSE', cooldown: 72, vx: 0, cost: getSpecialMoveEnergyCost(f.id, 'LUCARIO_AURA_PULSE'), audioKind: 'whoosh' };
        }
        return { state: 'LUCARIO_SUPER', cooldown: 98, vx: 0, cost: getSpecialMoveEnergyCost(f.id, 'LUCARIO_SUPER'), audioKind: 'aura' };
      }
      if (moveDir === f.facing) {
        return { state: 'LUCARIO_AURA_DASH', cooldown: 66, vx: f.facing * 4.5, cost: getSpecialMoveEnergyCost(f.id, 'LUCARIO_AURA_DASH'), audioKind: 'dash' };
      }
      if (input.down || input.up) {
        return { state: 'LUCARIO_AURA_PULSE', cooldown: 72, vx: 0, cost: getSpecialMoveEnergyCost(f.id, 'LUCARIO_AURA_PULSE'), audioKind: 'whoosh' };
      }
      return { state: 'SPECIAL', cooldown: 70, vx: 0, cost: getSpecialMoveEnergyCost(f.id, 'SPECIAL') };
    }

    if (f.id === 'jotaro') {
      if (input.power2JustPressed) {
        if (moveDir === f.facing) {
          return { state: 'JOTARO_ORA_RUSH', cooldown: 72, vx: f.facing * 4.5, cost: getSpecialMoveEnergyCost(f.id, 'JOTARO_ORA_RUSH'), audioKind: 'dash' };
        }
        if (input.down) {
          return { state: 'JOTARO_STAR_SLAM', cooldown: 74, vx: f.facing * 2.5, cost: getSpecialMoveEnergyCost(f.id, 'JOTARO_STAR_SLAM'), audioKind: 'whoosh' };
        }
        return { state: 'JOTARO_TIME_STOP', cooldown: 102, vx: 0, cost: getSpecialMoveEnergyCost(f.id, 'JOTARO_TIME_STOP'), audioKind: 'aura' };
      }
      if (moveDir === f.facing) {
        return { state: 'JOTARO_ORA_RUSH', cooldown: 72, vx: f.facing * 4.5, cost: getSpecialMoveEnergyCost(f.id, 'JOTARO_ORA_RUSH'), audioKind: 'dash' };
      }
      if (input.down || input.up) {
        return { state: 'JOTARO_STAR_SLAM', cooldown: 74, vx: f.facing * 2.5, cost: getSpecialMoveEnergyCost(f.id, 'JOTARO_STAR_SLAM'), audioKind: 'whoosh' };
      }
      return { state: 'SPECIAL', cooldown: 70, vx: 0, cost: getSpecialMoveEnergyCost(f.id, 'SPECIAL') };
    }

    if (f.id === 'barbie') {
      if (input.power2JustPressed) {
        if (moveDir === f.facing) {
          return { state: 'BARBIE_STAR_DASH', cooldown: 66, vx: f.facing * 4.5, cost: getSpecialMoveEnergyCost(f.id, 'BARBIE_STAR_DASH'), audioKind: 'dash' };
        }
        if (input.down) {
          return { state: 'BARBIE_HEART_PULSE', cooldown: 72, vx: 0, cost: getSpecialMoveEnergyCost(f.id, 'BARBIE_HEART_PULSE'), audioKind: 'whoosh' };
        }
        return { state: 'BARBIE_SUPER', cooldown: 98, vx: 0, cost: getSpecialMoveEnergyCost(f.id, 'BARBIE_SUPER'), audioKind: 'aura' };
      }
      if (moveDir === f.facing) {
        return { state: 'BARBIE_STAR_DASH', cooldown: 66, vx: f.facing * 4.5, cost: getSpecialMoveEnergyCost(f.id, 'BARBIE_STAR_DASH'), audioKind: 'dash' };
      }
      if (input.down || input.up) {
        return { state: 'BARBIE_HEART_PULSE', cooldown: 72, vx: 0, cost: getSpecialMoveEnergyCost(f.id, 'BARBIE_HEART_PULSE'), audioKind: 'whoosh' };
      }
      return { state: 'SPECIAL', cooldown: 70, vx: 0, cost: getSpecialMoveEnergyCost(f.id, 'SPECIAL') };
    }

    if (f.id === 'ze_gotinha') {
      if (input.power2JustPressed) {
        if (moveDir === f.facing) {
          return { state: 'ZE_GOTINHA_SHIELD_DASH', cooldown: 66, vx: f.facing * 4.5, cost: getSpecialMoveEnergyCost(f.id, 'ZE_GOTINHA_SHIELD_DASH'), audioKind: 'dash' };
        }
        if (input.down) {
          return { state: 'ZE_GOTINHA_SUS_PULSE', cooldown: 72, vx: 0, cost: getSpecialMoveEnergyCost(f.id, 'ZE_GOTINHA_SUS_PULSE'), audioKind: 'whoosh' };
        }
        return { state: 'ZE_GOTINHA_SUPER', cooldown: 98, vx: 0, cost: getSpecialMoveEnergyCost(f.id, 'ZE_GOTINHA_SUPER'), audioKind: 'aura' };
      }
      if (moveDir === f.facing) {
        return { state: 'ZE_GOTINHA_SHIELD_DASH', cooldown: 66, vx: f.facing * 4.5, cost: getSpecialMoveEnergyCost(f.id, 'ZE_GOTINHA_SHIELD_DASH'), audioKind: 'dash' };
      }
      if (input.down || input.up) {
        return { state: 'ZE_GOTINHA_SUS_PULSE', cooldown: 72, vx: 0, cost: getSpecialMoveEnergyCost(f.id, 'ZE_GOTINHA_SUS_PULSE'), audioKind: 'whoosh' };
      }
      return { state: 'SPECIAL', cooldown: 70, vx: 0, cost: getSpecialMoveEnergyCost(f.id, 'SPECIAL') };
    }

    if (f.id === 'ghostface') {
      if (input.power2JustPressed) {
        if (moveDir === f.facing) {
          return { state: 'GHOSTFACE_SHADOW_LUNGE', cooldown: 66, vx: f.facing * 4.5, cost: getSpecialMoveEnergyCost(f.id, 'GHOSTFACE_SHADOW_LUNGE'), audioKind: 'dash' };
        }
        if (input.down) {
          return { state: 'GHOSTFACE_CRIMSON_SLASH', cooldown: 72, vx: 0, cost: getSpecialMoveEnergyCost(f.id, 'GHOSTFACE_CRIMSON_SLASH'), audioKind: 'whoosh' };
        }
        return { state: 'GHOSTFACE_SUPER', cooldown: 98, vx: 0, cost: getSpecialMoveEnergyCost(f.id, 'GHOSTFACE_SUPER'), audioKind: 'aura' };
      }
      if (moveDir === f.facing) {
        return { state: 'GHOSTFACE_SHADOW_LUNGE', cooldown: 66, vx: f.facing * 4.5, cost: getSpecialMoveEnergyCost(f.id, 'GHOSTFACE_SHADOW_LUNGE'), audioKind: 'dash' };
      }
      if (input.down || input.up) {
        return { state: 'GHOSTFACE_CRIMSON_SLASH', cooldown: 72, vx: 0, cost: getSpecialMoveEnergyCost(f.id, 'GHOSTFACE_CRIMSON_SLASH'), audioKind: 'whoosh' };
      }
      return { state: 'SPECIAL', cooldown: 70, vx: 0, cost: getSpecialMoveEnergyCost(f.id, 'SPECIAL') };
    }

    if (f.id === 'arrogante') {
      if (input.power2JustPressed) {
        if (moveDir === f.facing) {
          return { state: 'ARROGANTE_CROWN_DASH', cooldown: 66, vx: f.facing * 4.5, cost: getSpecialMoveEnergyCost(f.id, 'ARROGANTE_CROWN_DASH'), audioKind: 'dash' };
        }
        if (input.down) {
          return { state: 'ARROGANTE_SLIDE_SHOT', cooldown: 72, vx: f.facing * 3.5, cost: getSpecialMoveEnergyCost(f.id, 'ARROGANTE_SLIDE_SHOT'), audioKind: 'whoosh' };
        }
        return { state: 'ARROGANTE_SUPER', cooldown: 98, vx: 0, cost: getSpecialMoveEnergyCost(f.id, 'ARROGANTE_SUPER'), audioKind: 'aura' };
      }
      if (moveDir === f.facing) {
        return { state: 'ARROGANTE_CROWN_DASH', cooldown: 66, vx: f.facing * 4.5, cost: getSpecialMoveEnergyCost(f.id, 'ARROGANTE_CROWN_DASH'), audioKind: 'dash' };
      }
      if (input.down || input.up) {
        return { state: 'ARROGANTE_SLIDE_SHOT', cooldown: 72, vx: f.facing * 3.5, cost: getSpecialMoveEnergyCost(f.id, 'ARROGANTE_SLIDE_SHOT'), audioKind: 'whoosh' };
      }
      return { state: 'SPECIAL', cooldown: 70, vx: 0, cost: getSpecialMoveEnergyCost(f.id, 'SPECIAL') };
    }

    if (f.id === 'xandynho') {
      if (input.power2JustPressed) {
        if (moveDir === f.facing) {
          return { state: 'XANDYNHO_KEYTAR_RUSH', cooldown: 66, vx: f.facing * 4.5, cost: getSpecialMoveEnergyCost(f.id, 'XANDYNHO_KEYTAR_RUSH'), audioKind: 'dash' };
        }
        if (input.down) {
          return { state: 'XANDYNHO_BASS_DROP', cooldown: 72, vx: f.facing * 2.5, cost: getSpecialMoveEnergyCost(f.id, 'XANDYNHO_BASS_DROP'), audioKind: 'whoosh' };
        }
        return { state: 'XANDYNHO_SUPER', cooldown: 98, vx: 0, cost: getSpecialMoveEnergyCost(f.id, 'XANDYNHO_SUPER'), audioKind: 'aura' };
      }
      if (moveDir === f.facing) {
        return { state: 'XANDYNHO_KEYTAR_RUSH', cooldown: 66, vx: f.facing * 4.5, cost: getSpecialMoveEnergyCost(f.id, 'XANDYNHO_KEYTAR_RUSH'), audioKind: 'dash' };
      }
      if (input.down || input.up) {
        return { state: 'XANDYNHO_BASS_DROP', cooldown: 72, vx: f.facing * 2.5, cost: getSpecialMoveEnergyCost(f.id, 'XANDYNHO_BASS_DROP'), audioKind: 'whoosh' };
      }
      return { state: 'SPECIAL', cooldown: 70, vx: 0, cost: getSpecialMoveEnergyCost(f.id, 'SPECIAL') };
    }

    return { state: 'SPECIAL', cooldown: 85, vx: 0, cost: 0 };
  }

  private playAttackSfx(f: Fighter, heavy: boolean): void {
    if (f.id === 'xandynho') {
      if (f.state === 'SWEEP' || f.state === 'XANDYNHO_BASS_DROP') {
        this.audio.playKeyboardBassDrop();
      } else if (f.state === 'HEAVY_PUNCH' || f.state === 'COMBO_STRIKE') {
        this.audio.playKeyboardWave();
      } else {
        this.audio.playKeyboardNote(heavy, f.comboCount + f.stateFrame + (f.state === 'UPPERCUT' || f.state === 'KICK' ? 3 : 0));
      }
      return;
    }
    this.audio.playWhoosh(heavy);
  }

  private triggerFighterSpecial(f: Fighter, input: PlayerInput): boolean {
    const move = this.resolveSpecialMove(f, input);
    if (move.cost > 0 && f.energy < move.cost) {
      this.noEnergyFlash[f.playerIndex] = 38;
      this.audio.playMenuLocked();
      return false;
    }

    if (move.cost > 0) {
      f.energy = Math.max(0, f.energy - move.cost);
      this.emitSnapshot();
    }

    f.wavedashChain = 0;
    f.attackHitRegistered = false;
    f.state = move.state;
    f.stateFrame = 0;
    f.vx = move.vx;
    f.specialCooldown = move.cooldown;

    if (f.id === 'xandynho') {
      if (move.state === 'XANDYNHO_BASS_DROP') {
        this.audio.playKeyboardNote(true, 0);
      } else if (move.state === 'XANDYNHO_SUPER') {
        this.audio.playKeyboardNote(true, 4);
      } else {
        this.audio.playKeyboardNote(false, 2);
      }
      return true;
    }

    if (move.audioKind === 'dash') {
      this.audio.playDash(true);
      this.audio.playWhoosh(true);
    } else if (move.audioKind === 'whoosh') {
      this.audio.playWhoosh(move.state !== 'KAMEHAMEHA' && move.state !== 'RATAO_KAMEHAMEHA');
    } else if (move.audioKind === 'aura') {
      this.audio.playAuraPowerUp();
    }
    return true;
  }

  private getActiveHitbox(f: Fighter): { rect: Rect; spec: AttackSpec } | null {
    const spec = ATTACK_SPECS[f.state];
    if (!spec || f.attackHitRegistered) return null;
    if (f.stateFrame < spec.startup || f.stateFrame >= spec.startup + spec.active) {
      return null;
    }

    // Limb-aligned hitboxes synchronized with Goku sprites
    if (f.id === 'goku') {
      if (f.state === 'DRAGON_FIST') {
        return {
          rect: {
            x: f.facing === 1 ? f.x + 10 : f.x - 104,
            y: f.y - 136,
            w: 94,
            h: 56,
          },
          spec,
        };
      }
      if (f.state === 'LOW_SLASH') {
        return {
          rect: {
            x: f.facing === 1 ? f.x + 10 : f.x - 84,
            y: f.y - 96,
            w: 74,
            h: 42,
          },
          spec,
        };
      }
      if (f.state === 'UPPERCUT') {
        return {
          rect: {
            x: f.facing === 1 ? f.x + 8 : f.x - 74,
            y: f.y - 168,
            w: 66,
            h: 98,
          },
          spec,
        };
      }
      if (f.state === 'KICK') {
        return {
          rect: {
            x: f.facing === 1 ? f.x + 12 : f.x - 96,
            y: f.y - 146,
            w: 84,
            h: 52,
          },
          spec,
        };
      }
      if (f.state === 'SWEEP') {
        return {
          rect: {
            x: f.facing === 1 ? f.x + 10 : f.x - 90,
            y: f.y - 44,
            w: 80,
            h: 36,
          },
          spec,
        };
      }
      if (f.state === 'AIR_PUNCH' || f.state === 'AIR_KICK') {
        return {
          rect: {
            x: f.facing === 1 ? f.x + 6 : f.x - 88,
            y: f.y - 118,
            w: 82,
            h: 64,
          },
          spec,
        };
      }
      // High Punch
      return {
        rect: {
          x: f.facing === 1 ? f.x + 12 : f.x - 88,
          y: f.y - 136,
          w: 76,
          h: 44,
        },
        spec,
      };
    }

    // Dynamic Blades of Chaos & Spartan area hitboxes synchronized with Kratos sprites
    if (f.id === 'kratos') {
      if (f.state === 'GROUND_SLAM') {
        return {
          rect: { x: f.x - 135, y: f.y - 72, w: 270, h: 74 },
          spec,
        };
      }
      if (f.state === 'SPARTAN_ROAR') {
        return {
          rect: { x: f.x - 95, y: f.y - 155, w: 190, h: 145 },
          spec,
        };
      }
      if (f.state === 'SPARTAN_RUSH') {
        return {
          rect: {
            x: f.facing === 1 ? f.x + 4 : f.x - 94,
            y: f.y - 134,
            w: 90,
            h: 78,
          },
          spec,
        };
      }
      if (f.state === 'SPIN_SLASH') {
        return {
          rect: { x: f.x - 118, y: f.y - 136, w: 236, h: 74 },
          spec,
        };
      }
      if (f.state === 'LOW_SLASH') {
        return {
          rect: {
            x: f.facing === 1 ? f.x + 12 : f.x - 108,
            y: f.y - 92,
            w: 96,
            h: 46,
          },
          spec,
        };
      }
      if (f.state === 'UPPERCUT') {
        return {
          rect: {
            x: f.facing === 1 ? f.x + 10 : f.x - 86,
            y: f.y - 178,
            w: 76,
            h: 108,
          },
          spec,
        };
      }
      if (f.state === 'KICK') {
        return {
          rect: {
            x: f.facing === 1 ? f.x + 12 : f.x - 98,
            y: f.y - 146,
            w: 86,
            h: 52,
          },
          spec,
        };
      }
      if (f.state === 'SWEEP') {
        return {
          rect: {
            x: f.facing === 1 ? f.x + 10 : f.x - 96,
            y: f.y - 46,
            w: 86,
            h: 38,
          },
          spec,
        };
      }
      if (f.state === 'AIR_PUNCH' || f.state === 'AIR_KICK') {
        return {
          rect: {
            x: f.facing === 1 ? f.x + 6 : f.x - 92,
            y: f.y - 122,
            w: 86,
            h: 76,
          },
          spec,
        };
      }
      // Blade Slash (High)
      return {
        rect: {
          x: f.facing === 1 ? f.x + 14 : f.x - 124,
          y: f.y - 140,
          w: 110,
          h: 58,
        },
        spec,
      };
    }

    // Dynamic hitboxes synchronized with MC Ratão's 9 basic attacks & melee specials
    if (f.id === 'mc_ratao') {
      if (f.state === 'RATAO_FURACAO') {
        return {
          rect: { x: f.x - 95, y: f.y - 146, w: 190, h: 120 },
          spec,
        };
      }
      if (f.state === 'RATAO_EXPLOSAO') {
        return {
          rect: { x: f.x - 140, y: f.y - 165, w: 280, h: 165 },
          spec,
        };
      }
      if (f.state === 'RATAO_COMBO_SUPREMO') {
        return {
          rect: {
            x: f.facing === 1 ? f.x + 6 : f.x - 116,
            y: f.y - 140,
            w: 110,
            h: 80,
          },
          spec,
        };
      }
      if (f.state === 'RATAO_CHUTE_RELAMPAGO' || f.state === 'HEAVY_KICK') {
        return {
          rect: {
            x: f.facing === 1 ? f.x + 10 : f.x - 108,
            y: f.y - 138,
            w: 98,
            h: 60,
          },
          spec,
        };
      }
      if (f.state === 'COMBO_STRIKE' || f.state === 'HEAVY_PUNCH') {
        return {
          rect: {
            x: f.facing === 1 ? f.x + 12 : f.x - 104,
            y: f.y - 134,
            w: 92,
            h: 54,
          },
          spec,
        };
      }
      if (f.state === 'LOW_SLASH' || f.state === 'LOW_KICK') {
        return {
          rect: {
            x: f.facing === 1 ? f.x + 10 : f.x - 92,
            y: f.y - 84,
            w: 82,
            h: 44,
          },
          spec,
        };
      }
      if (f.state === 'UPPERCUT') {
        return {
          rect: {
            x: f.facing === 1 ? f.x + 8 : f.x - 82,
            y: f.y - 170,
            w: 74,
            h: 100,
          },
          spec,
        };
      }
      if (f.state === 'SWEEP') {
        return {
          rect: {
            x: f.facing === 1 ? f.x + 8 : f.x - 96,
            y: f.y - 44,
            w: 88,
            h: 38,
          },
          spec,
        };
      }
      if (f.state === 'AIR_PUNCH' || f.state === 'AIR_KICK') {
        return {
          rect: {
            x: f.facing === 1 ? f.x + 6 : f.x - 90,
            y: f.y - 118,
            w: 84,
            h: 66,
          },
          spec,
        };
      }
      if (f.state === 'KICK') {
        return {
          rect: {
            x: f.facing === 1 ? f.x + 10 : f.x - 96,
            y: f.y - 144,
            w: 86,
            h: 50,
          },
          spec,
        };
      }
      // Soco rápido (PUNCH)
      return {
        rect: {
          x: f.facing === 1 ? f.x + 10 : f.x - 88,
          y: f.y - 132,
          w: 78,
          h: 44,
        },
        spec,
      };
    }

    // Dynamic hitboxes synchronized with Lucario sprites & aura specials
    if (f.id === 'lucario') {
      if (f.state === 'LUCARIO_SUPER') {
        return {
          rect: { x: f.x - 120, y: f.y - 165, w: 240, h: 165 },
          spec,
        };
      }
      if (f.state === 'LUCARIO_AURA_PULSE') {
        return {
          rect: {
            x: f.facing === 1 ? f.x + 8 : f.x - 146,
            y: f.y - 148,
            w: 138,
            h: 96,
          },
          spec,
        };
      }
      if (f.state === 'LUCARIO_AURA_DASH') {
        return {
          rect: {
            x: f.facing === 1 ? f.x + 8 : f.x - 108,
            y: f.y - 136,
            w: 100,
            h: 72,
          },
          spec,
        };
      }
      if (f.state === 'COMBO_STRIKE' || f.state === 'HEAVY_PUNCH') {
        return {
          rect: {
            x: f.facing === 1 ? f.x + 10 : f.x - 108,
            y: f.y - 138,
            w: 98,
            h: 58,
          },
          spec,
        };
      }
      if (f.state === 'UPPERCUT') {
        return {
          rect: {
            x: f.facing === 1 ? f.x + 10 : f.x - 114,
            y: f.y - 168,
            w: 104,
            h: 108,
          },
          spec,
        };
      }
      if (f.state === 'HEAVY_KICK') {
        return {
          rect: {
            x: f.facing === 1 ? f.x + 10 : f.x - 104,
            y: f.y - 150,
            w: 94,
            h: 64,
          },
          spec,
        };
      }
      if (f.state === 'SWEEP') {
        return {
          rect: {
            x: f.facing === 1 ? f.x + 8 : f.x - 106,
            y: f.y - 54,
            w: 98,
            h: 46,
          },
          spec,
        };
      }
      if (f.state === 'LOW_SLASH' || f.state === 'LOW_KICK') {
        return {
          rect: {
            x: f.facing === 1 ? f.x + 10 : f.x - 92,
            y: f.y - 88,
            w: 82,
            h: 44,
          },
          spec,
        };
      }
      if (f.state === 'AIR_PUNCH' || f.state === 'AIR_KICK') {
        return {
          rect: {
            x: f.facing === 1 ? f.x + 6 : f.x - 90,
            y: f.y - 118,
            w: 84,
            h: 68,
          },
          spec,
        };
      }
      if (f.state === 'KICK') {
        return {
          rect: {
            x: f.facing === 1 ? f.x + 10 : f.x - 94,
            y: f.y - 140,
            w: 84,
            h: 52,
          },
          spec,
        };
      }
      // Ataque Fraco (PUNCH)
      return {
        rect: {
          x: f.facing === 1 ? f.x + 10 : f.x - 90,
          y: f.y - 134,
          w: 80,
          h: 46,
        },
        spec,
      };
    }

    // Dynamic hitboxes synchronized with Jotaro & Star Platinum sprites
    if (f.id === 'jotaro') {
      if (f.state === 'JOTARO_TIME_STOP') {
        return {
          rect: { x: f.x - 138, y: f.y - 170, w: 276, h: 170 },
          spec,
        };
      }
      if (f.state === 'JOTARO_ORA_RUSH') {
        return {
          rect: {
            x: f.facing === 1 ? f.x + 8 : f.x - 144,
            y: f.y - 148,
            w: 136,
            h: 88,
          },
          spec,
        };
      }
      if (f.state === 'JOTARO_STAR_SLAM') {
        return {
          rect: {
            x: f.facing === 1 ? f.x + 6 : f.x - 134,
            y: f.y - 138,
            w: 128,
            h: 130,
          },
          spec,
        };
      }
      if (f.state === 'COMBO_STRIKE' || f.state === 'HEAVY_PUNCH') {
        return {
          rect: {
            x: f.facing === 1 ? f.x + 10 : f.x - 122,
            y: f.y - 142,
            w: 112,
            h: 64,
          },
          spec,
        };
      }
      if (f.state === 'UPPERCUT') {
        return {
          rect: {
            x: f.facing === 1 ? f.x + 10 : f.x - 118,
            y: f.y - 172,
            w: 108,
            h: 112,
          },
          spec,
        };
      }
      if (f.state === 'HEAVY_KICK') {
        return {
          rect: {
            x: f.facing === 1 ? f.x + 10 : f.x - 124,
            y: f.y - 150,
            w: 114,
            h: 68,
          },
          spec,
        };
      }
      if (f.state === 'SWEEP') {
        return {
          rect: {
            x: f.facing === 1 ? f.x + 8 : f.x - 108,
            y: f.y - 54,
            w: 100,
            h: 46,
          },
          spec,
        };
      }
      if (f.state === 'LOW_SLASH' || f.state === 'LOW_KICK') {
        return {
          rect: {
            x: f.facing === 1 ? f.x + 10 : f.x - 98,
            y: f.y - 96,
            w: 88,
            h: 46,
          },
          spec,
        };
      }
      if (f.state === 'AIR_PUNCH' || f.state === 'AIR_KICK') {
        return {
          rect: {
            x: f.facing === 1 ? f.x + 6 : f.x - 96,
            y: f.y - 122,
            w: 90,
            h: 70,
          },
          spec,
        };
      }
      if (f.state === 'KICK') {
        return {
          rect: {
            x: f.facing === 1 ? f.x + 10 : f.x - 102,
            y: f.y - 142,
            w: 92,
            h: 54,
          },
          spec,
        };
      }
      return {
        rect: {
          x: f.facing === 1 ? f.x + 10 : f.x - 98,
          y: f.y - 136,
          w: 88,
          h: 48,
        },
        spec,
      };
    }

    // Dynamic hitboxes synchronized with Barbie sprites & pink star specials
    if (f.id === 'barbie') {
      if (f.state === 'BARBIE_SUPER') {
        return {
          rect: { x: f.x - 122, y: f.y - 165, w: 244, h: 165 },
          spec,
        };
      }
      if (f.state === 'BARBIE_HEART_PULSE') {
        return {
          rect: {
            x: f.facing === 1 ? f.x + 8 : f.x - 150,
            y: f.y - 148,
            w: 142,
            h: 96,
          },
          spec,
        };
      }
      if (f.state === 'BARBIE_STAR_DASH') {
        return {
          rect: {
            x: f.facing === 1 ? f.x + 8 : f.x - 108,
            y: f.y - 136,
            w: 100,
            h: 72,
          },
          spec,
        };
      }
      if (f.state === 'COMBO_STRIKE' || f.state === 'HEAVY_PUNCH') {
        return {
          rect: {
            x: f.facing === 1 ? f.x + 10 : f.x - 110,
            y: f.y - 138,
            w: 100,
            h: 58,
          },
          spec,
        };
      }
      if (f.state === 'UPPERCUT') {
        return {
          rect: {
            x: f.facing === 1 ? f.x + 10 : f.x - 112,
            y: f.y - 168,
            w: 102,
            h: 108,
          },
          spec,
        };
      }
      if (f.state === 'HEAVY_KICK') {
        return {
          rect: {
            x: f.facing === 1 ? f.x + 10 : f.x - 108,
            y: f.y - 150,
            w: 98,
            h: 64,
          },
          spec,
        };
      }
      if (f.state === 'SWEEP') {
        return {
          rect: {
            x: f.facing === 1 ? f.x + 8 : f.x - 106,
            y: f.y - 54,
            w: 98,
            h: 46,
          },
          spec,
        };
      }
      if (f.state === 'LOW_SLASH' || f.state === 'LOW_KICK') {
        return {
          rect: {
            x: f.facing === 1 ? f.x + 10 : f.x - 92,
            y: f.y - 88,
            w: 82,
            h: 44,
          },
          spec,
        };
      }
      if (f.state === 'AIR_PUNCH' || f.state === 'AIR_KICK') {
        return {
          rect: {
            x: f.facing === 1 ? f.x + 6 : f.x - 90,
            y: f.y - 118,
            w: 84,
            h: 68,
          },
          spec,
        };
      }
      if (f.state === 'KICK') {
        return {
          rect: {
            x: f.facing === 1 ? f.x + 10 : f.x - 94,
            y: f.y - 140,
            w: 84,
            h: 52,
          },
          spec,
        };
      }
      return {
        rect: {
          x: f.facing === 1 ? f.x + 10 : f.x - 90,
          y: f.y - 134,
          w: 80,
          h: 46,
        },
        spec,
      };
    }

    // Dynamic hitboxes synchronized with Zé Gotinha sprites & SUS specials
    if (f.id === 'ze_gotinha') {
      if (f.state === 'ZE_GOTINHA_SUPER') {
        return {
          rect: {
            x: f.facing === 1 ? f.x - 30 : f.x - 220,
            y: f.y - 170,
            w: 250,
            h: 170,
          },
          spec,
        };
      }
      if (f.state === 'ZE_GOTINHA_SUS_PULSE') {
        return {
          rect: { x: f.x - 108, y: f.y - 165, w: 216, h: 160 },
          spec,
        };
      }
      if (f.state === 'ZE_GOTINHA_SHIELD_DASH') {
        return {
          rect: {
            x: f.facing === 1 ? f.x + 8 : f.x - 114,
            y: f.y - 140,
            w: 106,
            h: 82,
          },
          spec,
        };
      }
      if (f.state === 'COMBO_STRIKE' || f.state === 'HEAVY_PUNCH') {
        return {
          rect: {
            x: f.facing === 1 ? f.x + 10 : f.x - 106,
            y: f.y - 136,
            w: 96,
            h: 58,
          },
          spec,
        };
      }
      if (f.state === 'UPPERCUT') {
        return {
          rect: {
            x: f.facing === 1 ? f.x + 10 : f.x - 108,
            y: f.y - 165,
            w: 98,
            h: 106,
          },
          spec,
        };
      }
      if (f.state === 'HEAVY_KICK') {
        return {
          rect: {
            x: f.facing === 1 ? f.x + 10 : f.x - 110,
            y: f.y - 148,
            w: 100,
            h: 64,
          },
          spec,
        };
      }
      if (f.state === 'SWEEP') {
        return {
          rect: {
            x: f.facing === 1 ? f.x + 8 : f.x - 104,
            y: f.y - 54,
            w: 96,
            h: 46,
          },
          spec,
        };
      }
      if (f.state === 'LOW_SLASH' || f.state === 'LOW_KICK') {
        return {
          rect: {
            x: f.facing === 1 ? f.x + 10 : f.x - 92,
            y: f.y - 88,
            w: 82,
            h: 44,
          },
          spec,
        };
      }
      if (f.state === 'AIR_PUNCH' || f.state === 'AIR_KICK') {
        return {
          rect: {
            x: f.facing === 1 ? f.x + 6 : f.x - 90,
            y: f.y - 118,
            w: 84,
            h: 68,
          },
          spec,
        };
      }
      if (f.state === 'KICK') {
        return {
          rect: {
            x: f.facing === 1 ? f.x + 10 : f.x - 94,
            y: f.y - 138,
            w: 84,
            h: 52,
          },
          spec,
        };
      }
      return {
        rect: {
          x: f.facing === 1 ? f.x + 10 : f.x - 92,
          y: f.y - 134,
          w: 82,
          h: 46,
        },
        spec,
      };
    }

    // Dynamic hitboxes synchronized with Ghost Face sprites & Night-Blade specials
    if (f.id === 'ghostface') {
      if (f.state === 'GHOSTFACE_SUPER') {
        return {
          rect: {
            x: f.facing === 1 ? f.x - 16 : f.x - 216,
            y: f.y - 172,
            w: 232,
            h: 168,
          },
          spec,
        };
      }
      if (f.state === 'GHOSTFACE_CRIMSON_SLASH') {
        return {
          rect: {
            x: f.facing === 1 ? f.x + 4 : f.x - 148,
            y: f.y - 160,
            w: 144,
            h: 138,
          },
          spec,
        };
      }
      if (f.state === 'GHOSTFACE_SHADOW_LUNGE') {
        return {
          rect: {
            x: f.facing === 1 ? f.x + 8 : f.x - 120,
            y: f.y - 145,
            w: 112,
            h: 88,
          },
          spec,
        };
      }
      if (f.state === 'COMBO_STRIKE' || f.state === 'HEAVY_PUNCH') {
        return {
          rect: {
            x: f.facing === 1 ? f.x + 10 : f.x - 112,
            y: f.y - 140,
            w: 102,
            h: 60,
          },
          spec,
        };
      }
      if (f.state === 'UPPERCUT') {
        return {
          rect: {
            x: f.facing === 1 ? f.x + 10 : f.x - 116,
            y: f.y - 168,
            w: 106,
            h: 110,
          },
          spec,
        };
      }
      if (f.state === 'HEAVY_KICK') {
        return {
          rect: {
            x: f.facing === 1 ? f.x + 10 : f.x - 122,
            y: f.y - 154,
            w: 112,
            h: 68,
          },
          spec,
        };
      }
      if (f.state === 'SWEEP') {
        return {
          rect: {
            x: f.facing === 1 ? f.x + 8 : f.x - 110,
            y: f.y - 54,
            w: 102,
            h: 46,
          },
          spec,
        };
      }
      if (f.state === 'LOW_SLASH' || f.state === 'LOW_KICK') {
        return {
          rect: {
            x: f.facing === 1 ? f.x + 10 : f.x - 98,
            y: f.y - 90,
            w: 88,
            h: 46,
          },
          spec,
        };
      }
      if (f.state === 'AIR_PUNCH' || f.state === 'AIR_KICK') {
        return {
          rect: {
            x: f.facing === 1 ? f.x + 6 : f.x - 94,
            y: f.y - 120,
            w: 88,
            h: 70,
          },
          spec,
        };
      }
      if (f.state === 'KICK') {
        return {
          rect: {
            x: f.facing === 1 ? f.x + 10 : f.x - 98,
            y: f.y - 140,
            w: 88,
            h: 54,
          },
          spec,
        };
      }
      return {
        rect: {
          x: f.facing === 1 ? f.x + 10 : f.x - 96,
          y: f.y - 136,
          w: 86,
          h: 48,
        },
        spec,
      };
    }

    // Dynamic hitboxes synchronized with Arrogante sprites & Camisa 10 specials
    if (f.id === 'arrogante') {
      if (f.state === 'ARROGANTE_SUPER') {
        return {
          rect: {
            x: f.facing === 1 ? f.x - 16 : f.x - 216,
            y: f.y - 172,
            w: 232,
            h: 168,
          },
          spec,
        };
      }
      if (f.state === 'ARROGANTE_SLIDE_SHOT') {
        return {
          rect: {
            x: f.facing === 1 ? f.x + 8 : f.x - 160,
            y: f.y - 118,
            w: 152,
            h: 112,
          },
          spec,
        };
      }
      if (f.state === 'ARROGANTE_CROWN_DASH') {
        return {
          rect: {
            x: f.facing === 1 ? f.x + 8 : f.x - 124,
            y: f.y - 145,
            w: 116,
            h: 92,
          },
          spec,
        };
      }
      if (f.state === 'COMBO_STRIKE' || f.state === 'HEAVY_PUNCH') {
        return {
          rect: {
            x: f.facing === 1 ? f.x + 10 : f.x - 112,
            y: f.y - 140,
            w: 102,
            h: 62,
          },
          spec,
        };
      }
      if (f.state === 'UPPERCUT') {
        return {
          rect: {
            x: f.facing === 1 ? f.x + 10 : f.x - 122,
            y: f.y - 168,
            w: 112,
            h: 112,
          },
          spec,
        };
      }
      if (f.state === 'HEAVY_KICK') {
        return {
          rect: {
            x: f.facing === 1 ? f.x + 10 : f.x - 126,
            y: f.y - 156,
            w: 116,
            h: 72,
          },
          spec,
        };
      }
      if (f.state === 'SWEEP') {
        return {
          rect: {
            x: f.facing === 1 ? f.x + 8 : f.x - 114,
            y: f.y - 54,
            w: 106,
            h: 46,
          },
          spec,
        };
      }
      if (f.state === 'LOW_SLASH' || f.state === 'LOW_KICK') {
        return {
          rect: {
            x: f.facing === 1 ? f.x + 10 : f.x - 98,
            y: f.y - 90,
            w: 88,
            h: 46,
          },
          spec,
        };
      }
      if (f.state === 'AIR_PUNCH' || f.state === 'AIR_KICK') {
        return {
          rect: {
            x: f.facing === 1 ? f.x + 6 : f.x - 98,
            y: f.y - 120,
            w: 92,
            h: 72,
          },
          spec,
        };
      }
      if (f.state === 'KICK') {
        return {
          rect: {
            x: f.facing === 1 ? f.x + 10 : f.x - 98,
            y: f.y - 138,
            w: 88,
            h: 54,
          },
          spec,
        };
      }
      return {
        rect: {
          x: f.facing === 1 ? f.x + 10 : f.x - 96,
          y: f.y - 136,
          w: 86,
          h: 48,
        },
        spec,
      };
    }

    // Dynamic hitboxes synchronized with Xandynho's keyboard music waves, sound pillars & bass drops
    if (f.id === 'xandynho') {
      if (f.state === 'XANDYNHO_SUPER') {
        return {
          rect: {
            x: f.facing === 1 ? f.x - 36 : f.x - 204,
            y: f.y - 186,
            w: 240,
            h: 180,
          },
          spec,
        };
      }
      if (f.state === 'XANDYNHO_BASS_DROP' || f.state === 'SWEEP') {
        return {
          rect: {
            x: f.facing === 1 ? f.x - 24 : f.x - 156,
            y: f.y - 118,
            w: 180,
            h: 112,
          },
          spec,
        };
      }
      if (f.state === 'XANDYNHO_KEYTAR_RUSH') {
        return {
          rect: {
            x: f.facing === 1 ? f.x + 8 : f.x - 132,
            y: f.y - 148,
            w: 124,
            h: 96,
          },
          spec,
        };
      }
      if (f.state === 'COMBO_STRIKE' || f.state === 'HEAVY_PUNCH') {
        return {
          rect: {
            x: f.facing === 1 ? f.x + 12 : f.x - 166,
            y: f.y - 154,
            w: 154,
            h: 110,
          },
          spec,
        };
      }
      if (f.state === 'UPPERCUT' || f.state === 'KICK' || f.state === 'AIR_KICK') {
        return {
          rect: {
            x: f.facing === 1 ? f.x - 20 : f.x - 118,
            y: f.y - 178,
            w: 138,
            h: 132,
          },
          spec,
        };
      }
      if (f.state === 'HEAVY_KICK' || f.state === 'LOW_KICK') {
        return {
          rect: {
            x: f.facing === 1 ? f.x - 18 : f.x - 134,
            y: f.y - 152,
            w: 152,
            h: 108,
          },
          spec,
        };
      }
      if (f.state === 'AIR_PUNCH') {
        return {
          rect: {
            x: f.facing === 1 ? f.x + 6 : f.x - 116,
            y: f.y - 136,
            w: 110,
            h: 84,
          },
          spec,
        };
      }
      return {
        rect: {
          x: f.facing === 1 ? f.x + 12 : f.x - 108,
          y: f.y - 140,
          w: 96,
          h: 64,
        },
        spec,
      };
    }

    const pose = computePose(f.state, f.stateFrame, f.vy, f.fatalityPhase);
    const useFoot = f.state === 'KICK' || f.state === 'AIR_KICK' || f.state === 'SWEEP';
    const localPoint = useFoot ? pose.leadFoot : pose.leadHand;

    const worldX = f.x + localPoint.x * f.facing;
    const worldY = f.y + localPoint.y;

    const boxW = f.state === 'UPPERCUT' ? 54 : f.state === 'SWEEP' ? 62 : 48;
    const boxH = f.state === 'UPPERCUT' ? 64 : f.state === 'SWEEP' ? 32 : 38;

    return {
      rect: {
        x: worldX - (f.facing === 1 ? boxW * 0.45 : boxW * 0.55),
        y: worldY - boxH / 2,
        w: boxW,
        h: boxH,
      },
      spec,
    };
  }

  private resolveMeleeCombat(): void {
    this.checkAttackHit(this.p1, this.p2);
    this.checkAttackHit(this.p2, this.p1);
  }

  private checkAttackHit(attacker: Fighter, defender: Fighter): void {
    const active = this.getActiveHitbox(attacker);
    if (!active) return;

    const hurtbox = this.getHurtbox(defender);
    if (!hurtbox) return;

    if (!rectsOverlap(active.rect, hurtbox)) return;

    attacker.attackHitRegistered = true;
    const spec = active.spec;
    const hitX = active.rect.x + active.rect.w / 2;
    const hitY = active.rect.y + active.rect.h / 2;

    // If victim is DIZZY in FINISH HIM and attacker hits with a normal attack
    if (defender.state === 'DIZZY') {
      this.applyDirectDamage(attacker, defender, spec, hitX, hitY, true);
      return;
    }

    // Check blocking rules (low beats standing block; overhead beats crouch block)
    const isStandingBlock = defender.state === 'BLOCK_STAND';
    const isCrouchingBlock = defender.state === 'BLOCK_CROUCH';
    const blocked =
      (spec.height === 'low' && isCrouchingBlock) ||
      (spec.height === 'overhead' && isStandingBlock) ||
      ((spec.height === 'high' || spec.height === 'mid') && (isStandingBlock || isCrouchingBlock));

    if (blocked) {
      defender.hp = Math.max(1, defender.hp - spec.chipDamage);
      const atkGain = isNormalAttackState(attacker.state) ? 3 : 1;
      attacker.energy = Math.min(attacker.maxEnergy, attacker.energy + atkGain);
      defender.energy = Math.min(defender.maxEnergy, defender.energy + 4);
      defender.x += attacker.facing * (spec.pushback * 0.6);
      this.clampArena(defender);
      this.hitstopFrames = Math.max(this.hitstopFrames, 2);
      this.shakeIntensity = Math.max(this.shakeIntensity, 3);
      this.audio.playBlock();
      this.spawnSparks(hitX, hitY, 12, '#fde047');
      this.emitSnapshot();
      return;
    }

    this.applyDirectDamage(attacker, defender, spec, hitX, hitY, false);
  }

  private applyDirectDamage(
    attacker: Fighter,
    defender: Fighter,
    spec: AttackSpec,
    hitX: number,
    hitY: number,
    fromDizzy: boolean
  ): void {
    const wasFrozen = defender.state === 'FROZEN';
    if (wasFrozen) {
      defender.frozenTimer = 0;
      this.audio.playShatter();
      for (let i = 0; i < 16; i++) {
        this.spawnParticle(
          defender.x + (Math.random() - 0.5) * 36,
          defender.y - 60 - Math.random() * 80,
          (Math.random() - 0.5) * 9,
          -2 - Math.random() * 6,
          5 + Math.random() * 6,
          '#7dd3fc',
          'shard',
          30
        );
      }
    }

    const dmgMult = attacker.auraBuffTimer > 0 ? 1.16 : 1;
    const finalDamage = Math.round(spec.damage * dmgMult);
    defender.hp = Math.max(0, defender.hp - finalDamage);
    if (isNormalAttackState(attacker.state)) {
      attacker.energy = Math.min(attacker.maxEnergy, attacker.energy + 6);
    }
    defender.energy = Math.min(defender.maxEnergy, defender.energy + 3);
    defender.hitFlashTimer = 6;
    defender.lastHitHeight = spec.height;
    attacker.comboCount++;
    attacker.comboDisplayTimer = 95;

    const heavy = Boolean(spec.launches || spec.knockdown || finalDamage >= 13);
    this.audio.playHit(heavy);
    this.hitstopFrames = Math.max(this.hitstopFrames, spec.hitstop);

    // Impact particles: blood + elemental hit sparks
    this.spawnBloodBurst(hitX, hitY, heavy ? 16 : 9);
    this.spawnElementalImpact(attacker.id, hitX, hitY, heavy ? 14 : 7);

    if (defender.state === 'SPARTAN_ROAR' && defender.stateFrame <= 11 && !fromDizzy) {
      // Kratos Spartan Roar super-armor absorbs incoming attack with fiery sparks without cancelling his roar
      defender.hp = Math.max(1, defender.hp - Math.max(2, Math.floor(spec.damage * 0.25)));
      defender.hitFlashTimer = 4;
      this.hitstopFrames = Math.max(this.hitstopFrames, 2);
      this.shakeIntensity = Math.max(this.shakeIntensity, 6);
      this.audio.playBlock();
      this.spawnElementalImpact('kratos', hitX, hitY, 12);
      this.emitSnapshot();
      return;
    }

    if (fromDizzy || spec.knockdown) {
      defender.state = 'KNOCKDOWN';
      defender.stateFrame = 0;
      defender.vy = -5.5;
      defender.vx = attacker.facing * 4.5;
    } else if (attacker.state === 'JOTARO_TIME_STOP') {
      defender.vx = 0;
      defender.vy = 0;
      defender.state = 'FROZEN';
      defender.stateFrame = 0;
      defender.frozenTimer = 36;
    } else if (spec.launches || defender.y < GROUND_Y) {
      defender.state = 'LAUNCHED';
      defender.stateFrame = 0;
      defender.vy = spec.launches ? -16.5 : -9.5;
      defender.vx = attacker.facing * (spec.launches ? 5.6 : 4.2);
    } else {
      defender.state = 'HITSTUN';
      defender.stateFrame = 0;
      defender.vx = attacker.facing * (spec.pushback * 0.45);
    }

    this.emitSnapshot();
  }

  private fireSpecial(f: Fighter): void {
    const dir = f.facing;
    const spawnX = f.x + dir * 48;
    const spawnY = f.y - 108;

    if (f.id === 'kazan') {
      this.audio.playHarpoon();
      this.projectiles.push({
        id: this.projectileSeq++,
        ownerIndex: f.playerIndex,
        type: 'harpoon',
        x: spawnX,
        y: spawnY,
        originX: f.x + dir * 24,
        originY: spawnY,
        vx: dir * 18.5,
        dir,
        radius: 16,
        life: 0,
        returning: false,
        hooked: false,
        active: true,
      });
    } else if (f.id === 'goku') {
      this.audio.playWhoosh(true);
      this.projectiles.push({
        id: this.projectileSeq++,
        ownerIndex: f.playerIndex,
        type: 'ki_blast',
        x: f.x + dir * 56,
        y: f.y - 114,
        originX: f.x + dir * 48,
        originY: f.y - 114,
        vx: dir * 15.5,
        dir,
        radius: 18,
        life: 0,
        returning: false,
        hooked: false,
        active: true,
      });
    } else if (f.id === 'kratos') {
      this.audio.playHarpoon();
      this.projectiles.push({
        id: this.projectileSeq++,
        ownerIndex: f.playerIndex,
        type: 'chain_spear',
        x: f.x + dir * 64,
        y: f.y - 116,
        originX: f.x + dir * 32,
        originY: f.y - 116,
        vx: dir * 18.5,
        dir,
        radius: 18,
        life: 0,
        returning: false,
        hooked: false,
        active: true,
      });
    } else if (f.id === 'mc_ratao') {
      this.audio.playIceOrb();
      this.projectiles.push({
        id: this.projectileSeq++,
        ownerIndex: f.playerIndex,
        type: 'ratao_orb',
        x: f.x + dir * 72,
        y: f.y - 106,
        originX: f.x + dir * 56,
        originY: f.y - 106,
        vx: dir * 15.0,
        dir,
        radius: 24,
        life: 0,
        returning: false,
        hooked: false,
        active: true,
      });
    } else if (f.id === 'lucario') {
      this.audio.playIceOrb();
      this.projectiles.push({
        id: this.projectileSeq++,
        ownerIndex: f.playerIndex,
        type: 'aura_sphere',
        x: f.x + dir * 68,
        y: f.y - 108,
        originX: f.x + dir * 54,
        originY: f.y - 108,
        vx: dir * 15.0,
        dir,
        radius: 22,
        life: 0,
        returning: false,
        hooked: false,
        active: true,
      });
    } else if (f.id === 'jotaro') {
      this.audio.playEnergyBeam();
      this.projectiles.push({
        id: this.projectileSeq++,
        ownerIndex: f.playerIndex,
        type: 'ora_blast',
        x: f.x + dir * 74,
        y: f.y - 110,
        originX: f.x + dir * 58,
        originY: f.y - 110,
        vx: dir * 15.0,
        dir,
        radius: 24,
        life: 0,
        returning: false,
        hooked: false,
        active: true,
      });
    } else if (f.id === 'barbie') {
      this.audio.playEnergyBeam();
      this.projectiles.push({
        id: this.projectileSeq++,
        ownerIndex: f.playerIndex,
        type: 'pink_star_blast',
        x: f.x + dir * 72,
        y: f.y - 108,
        originX: f.x + dir * 56,
        originY: f.y - 108,
        vx: dir * 15.0,
        dir,
        radius: 22,
        life: 0,
        returning: false,
        hooked: false,
        active: true,
      });
    } else if (f.id === 'ze_gotinha') {
      this.audio.playEnergyBeam();
      this.projectiles.push({
        id: this.projectileSeq++,
        ownerIndex: f.playerIndex,
        type: 'ze_gotinha_blast',
        x: f.x + dir * 72,
        y: f.y - 102,
        originX: f.x + dir * 56,
        originY: f.y - 102,
        vx: dir * 15.0,
        dir,
        radius: 22,
        life: 0,
        returning: false,
        hooked: false,
        active: true,
      });
    } else if (f.id === 'ghostface') {
      this.audio.playWhoosh(true);
      this.projectiles.push({
        id: this.projectileSeq++,
        ownerIndex: f.playerIndex,
        type: 'ghostface_knife',
        x: f.x + dir * 68,
        y: f.y - 106,
        originX: f.x + dir * 56,
        originY: f.y - 106,
        vx: dir * 15.5,
        dir,
        radius: 20,
        life: 0,
        returning: false,
        hooked: false,
        active: true,
      });
    } else if (f.id === 'arrogante') {
      this.audio.playEnergyBeam();
      this.projectiles.push({
        id: this.projectileSeq++,
        ownerIndex: f.playerIndex,
        type: 'arrogante_ball',
        x: f.x + dir * 74,
        y: f.y - 78,
        originX: f.x + dir * 56,
        originY: f.y - 78,
        vx: dir * 15.0,
        dir,
        radius: 24,
        life: 0,
        returning: false,
        hooked: false,
        active: true,
      });
    } else if (f.id === 'xandynho') {
      this.audio.playKeyboardWave();
      this.projectiles.push({
        id: this.projectileSeq++,
        ownerIndex: f.playerIndex,
        type: 'xandynho_note_wave',
        x: f.x + dir * 78,
        y: f.y - 98,
        originX: f.x + dir * 58,
        originY: f.y - 98,
        vx: dir * 14.8,
        dir,
        radius: 28,
        life: 0,
        returning: false,
        hooked: false,
        active: true,
      });
    } else {
      this.audio.playIceOrb();
      this.projectiles.push({
        id: this.projectileSeq++,
        ownerIndex: f.playerIndex,
        type: 'iceorb',
        x: spawnX,
        y: spawnY,
        originX: spawnX,
        originY: spawnY,
        vx: dir * 12.5,
        dir,
        radius: 22,
        life: 0,
        returning: false,
        hooked: false,
        active: true,
      });
    }
  }

  private fireKamehameha(f: Fighter): void {
    const dir = f.facing;
    const isRatao = f.id === 'mc_ratao';
    const originX = f.x + dir * (isRatao ? 72 : 74);
    const originY = f.y - (isRatao ? 102 : 104);
    if (isRatao) {
      this.audio.playEnergyBeam();
    } else {
      this.audio.playFireExplosion();
    }
    this.shakeIntensity = Math.max(this.shakeIntensity, 8);
    this.projectiles.push({
      id: this.projectileSeq++,
      ownerIndex: f.playerIndex,
      type: isRatao ? 'ratao_beam' : 'kamehameha_beam',
      x: originX + dir * 48,
      y: originY,
      originX,
      originY,
      vx: dir * 36,
      dir,
      radius: 28,
      life: 0,
      returning: false,
      hooked: false,
      active: true,
    });
  }

  private updateProjectiles(): void {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.life++;
      const owner = p.ownerIndex === 1 ? this.p1 : this.p2;
      const target = p.ownerIndex === 1 ? this.p2 : this.p1;

      if (p.type === 'harpoon') {
        p.originX = owner.x + owner.facing * 24;
        p.originY = owner.y - 108;

        if (!p.returning) {
          p.x += p.vx;
          if (this.tick % 2 === 0) {
            this.spawnParticle(p.x, p.y, -p.dir * 2, (Math.random() - 0.5) * 2, 5, '#fb923c', 'fire', 14);
          }

          const hurtbox = this.getHurtbox(target);
          const projBox: Rect = {
            x: p.x - p.radius,
            y: p.y - p.radius,
            w: p.radius * 2,
            h: p.radius * 2,
          };

          if (hurtbox && rectsOverlap(projBox, hurtbox)) {
            const blocking = target.state === 'BLOCK_STAND' || target.state === 'BLOCK_CROUCH';
            if (blocking) {
              target.hp = Math.max(1, target.hp - 2);
              this.hitstopFrames = 3;
              this.shakeIntensity = 5;
              this.audio.playBlock();
              this.spawnSparks(p.x, p.y, 12, '#fde047');
              p.returning = true;
            } else {
              target.hp = Math.max(0, target.hp - 10);
              target.hitFlashTimer = 6;
              target.y = GROUND_Y;
              target.vy = 0;
              target.state = 'STUN_PULLED';
              target.stateFrame = 0;
              target.pulledTargetX = owner.x + owner.facing * 88;
              owner.comboCount++;
              owner.comboDisplayTimer = 100;

              this.hitstopFrames = 4;
              this.shakeIntensity = 10;
              this.audio.playHit(true);
              this.spawnBloodBurst(p.x, p.y, 10);
              this.spawnElementalImpact('kazan', p.x, p.y, 12);

              p.hooked = true;
              p.returning = true;
              this.emitSnapshot();
            }
          } else if (Math.abs(p.x - p.originX) > 740 || p.x < 40 || p.x > CANVAS_WIDTH - 40) {
            p.returning = true;
          }
        } else {
          // Retract chain back to Kazan
          const dx = p.originX - p.x;
          if (Math.abs(dx) <= 28) {
            this.projectiles.splice(i, 1);
            continue;
          }
          p.x += Math.sign(dx) * 26;
        }
      } else if (p.type === 'chain_spear') {
        p.originX = owner.x + owner.facing * 32;
        p.originY = owner.y - 116;

        if (!p.returning) {
          p.x += p.vx;
          if (this.tick % 2 === 0) {
            this.spawnParticle(p.x, p.y, -p.dir * 2.5, (Math.random() - 0.5) * 2, 5, '#f97316', 'fire', 14);
          }

          const hurtbox = this.getHurtbox(target);
          const projBox: Rect = {
            x: p.x - p.radius,
            y: p.y - p.radius,
            w: p.radius * 2,
            h: p.radius * 2,
          };

          if (hurtbox && rectsOverlap(projBox, hurtbox)) {
            const blocking = target.state === 'BLOCK_STAND' || target.state === 'BLOCK_CROUCH';
            if (blocking) {
              target.hp = Math.max(1, target.hp - 2);
              this.hitstopFrames = 3;
              this.shakeIntensity = 5;
              this.audio.playBlock();
              this.spawnSparks(p.x, p.y, 12, '#fb923c');
              p.returning = true;
            } else {
              target.hp = Math.max(0, target.hp - 9);
              target.hitFlashTimer = 6;
              target.y = GROUND_Y;
              target.vy = 0;
              target.state = 'STUN_PULLED';
              target.stateFrame = 0;
              target.pulledTargetX = owner.x + owner.facing * 94;
              owner.comboCount++;
              owner.comboDisplayTimer = 100;

              this.hitstopFrames = 4;
              this.shakeIntensity = 11;
              this.audio.playHit(true);
              this.spawnBloodBurst(p.x, p.y, 10);
              this.spawnElementalImpact('kratos', p.x, p.y, 14);

              p.hooked = true;
              p.returning = true;
              this.emitSnapshot();
            }
          } else if (Math.abs(p.x - p.originX) > 680 || p.x < 40 || p.x > CANVAS_WIDTH - 40) {
            p.returning = true;
          }
        } else {
          const dx = p.originX - p.x;
          if (Math.abs(dx) <= 30) {
            this.projectiles.splice(i, 1);
            continue;
          }
          p.x += Math.sign(dx) * 26;
        }
      } else if (p.type === 'ki_blast') {
        p.x += p.vx;
        if (this.tick % 2 === 0) {
          this.spawnParticle(
            p.x - p.dir * 8,
            p.y + (Math.random() - 0.5) * 14,
            -p.dir * 2.5,
            (Math.random() - 0.5) * 1.5,
            4,
            '#38bdf8',
            'spark',
            12
          );
        }

        const hurtbox = this.getHurtbox(target);
        const projBox: Rect = {
          x: p.x - p.radius,
          y: p.y - p.radius,
          w: p.radius * 2,
          h: p.radius * 2,
        };

        if (hurtbox && rectsOverlap(projBox, hurtbox)) {
          const blocking = target.state === 'BLOCK_STAND' || target.state === 'BLOCK_CROUCH';
          if (blocking) {
            target.hp = Math.max(1, target.hp - 2);
            this.hitstopFrames = 2;
            this.shakeIntensity = 4;
            this.audio.playBlock();
            this.spawnSparks(p.x, p.y, 12, '#7dd3fc');
          } else {
            target.hp = Math.max(0, target.hp - 9);
            target.hitFlashTimer = 5;
            target.lastHitHeight = 'mid';
            target.state = 'HITSTUN';
            target.stateFrame = 0;
            target.vx = p.dir * 5.5;
            owner.comboCount++;
            owner.comboDisplayTimer = 100;
            this.hitstopFrames = 3;
            this.shakeIntensity = 8;
            this.audio.playHit(true);
            this.spawnBloodBurst(p.x, p.y, 8);
            this.spawnElementalImpact('goku', p.x, p.y, 14);
            this.emitSnapshot();
          }
          this.projectiles.splice(i, 1);
          continue;
        }

        if (p.x < -40 || p.x > CANVAS_WIDTH + 40) {
          this.projectiles.splice(i, 1);
        }
      } else if (p.type === 'kamehameha_beam' || p.type === 'ratao_beam') {
        if (p.life <= 18) {
          p.x = Math.max(-40, Math.min(CANVAS_WIDTH + 40, p.x + p.vx));
        }

        const beamLeft = Math.min(p.originX, p.x);
        const beamRight = Math.max(p.originX, p.x);
        const beamBox: Rect = {
          x: beamLeft,
          y: p.y - p.radius,
          w: Math.max(16, beamRight - beamLeft),
          h: p.radius * 2,
        };

        const hurtbox = this.getHurtbox(target);
        if (!p.hooked && hurtbox && rectsOverlap(beamBox, hurtbox)) {
          p.hooked = true;
          const hitX = Math.max(beamLeft, Math.min(beamRight, target.x));
          const blocking = target.state === 'BLOCK_STAND' || target.state === 'BLOCK_CROUCH';
          const dmgMult = owner.auraBuffTimer > 0 ? 1.16 : 1;
          if (blocking) {
            target.hp = Math.max(1, target.hp - 4);
            target.x += p.dir * 26;
            this.clampArena(target);
            this.hitstopFrames = 3;
            this.shakeIntensity = 8;
            this.audio.playBlock();
            this.spawnSparks(hitX, p.y, 18, '#7dd3fc');
            this.emitSnapshot();
          } else {
            target.hp = Math.max(0, target.hp - Math.round((p.type === 'ratao_beam' ? 15 : 15) * dmgMult));
            target.hitFlashTimer = 8;
            target.lastHitHeight = 'mid';
            target.state = 'LAUNCHED';
            target.stateFrame = 0;
            target.vy = -12.5;
            target.vx = p.dir * 9.5;
            owner.comboCount++;
            owner.comboDisplayTimer = 110;
            this.hitstopFrames = 5;
            this.shakeIntensity = 15;
            this.audio.playHit(true);
            this.spawnBloodBurst(hitX, p.y, 16);
            this.spawnElementalImpact(owner.id, hitX, p.y, 22);
            this.emitSnapshot();
          }
        }

        if (p.life >= 24) {
          this.projectiles.splice(i, 1);
        }
      } else if (p.type === 'ratao_orb') {
        p.x += p.vx;
        if (this.tick % 2 === 0) {
          this.spawnParticle(
            p.x - p.dir * 10,
            p.y + (Math.random() - 0.5) * 16,
            -p.dir * 2,
            (Math.random() - 0.5) * 1.5,
            4.5,
            '#c084fc',
            'spark',
            12
          );
        }
        const hurtbox = this.getHurtbox(target);
        const projBox: Rect = {
          x: p.x - p.radius,
          y: p.y - p.radius,
          w: p.radius * 2,
          h: p.radius * 2,
        };
        if (hurtbox && rectsOverlap(projBox, hurtbox)) {
          const blocking = target.state === 'BLOCK_STAND' || target.state === 'BLOCK_CROUCH';
          const dmgMult = owner.auraBuffTimer > 0 ? 1.16 : 1;
          if (blocking) {
            target.hp = Math.max(1, target.hp - 2);
            this.hitstopFrames = 2;
            this.shakeIntensity = 5;
            this.audio.playBlock();
            this.spawnSparks(p.x, p.y, 12, '#c084fc');
          } else {
            target.hp = Math.max(0, target.hp - Math.round(9 * dmgMult));
            target.hitFlashTimer = 6;
            target.lastHitHeight = 'mid';
            target.state = 'HITSTUN';
            target.stateFrame = 0;
            target.vx = p.dir * 6;
            owner.comboCount++;
            owner.comboDisplayTimer = 100;
            this.hitstopFrames = 3;
            this.shakeIntensity = 9;
            this.audio.playHit(true);
            this.spawnBloodBurst(p.x, p.y, 9);
            this.spawnElementalImpact('mc_ratao', p.x, p.y, 16);
            this.emitSnapshot();
          }
          this.projectiles.splice(i, 1);
          continue;
        }
        if (p.x < -40 || p.x > CANVAS_WIDTH + 40) {
          this.projectiles.splice(i, 1);
        }
      } else if (p.type === 'ratao_tornado') {
        p.x += p.vx;
        if (this.tick % 2 === 0) {
          this.spawnParticle(
            p.x + (Math.random() - 0.5) * 44,
            GROUND_Y - Math.random() * 140,
            (Math.random() - 0.5) * 4,
            -3 - Math.random() * 4,
            4,
            '#7dd3fc',
            'spark',
            14
          );
        }
        const hurtbox = this.getHurtbox(target);
        const torBox: Rect = {
          x: p.x - p.radius,
          y: GROUND_Y - 170,
          w: p.radius * 2,
          h: 170,
        };
        if (hurtbox && rectsOverlap(torBox, hurtbox) && p.life % 8 === 1 && (p.hitCount ?? 0) < 3) {
          p.hitCount = (p.hitCount ?? 0) + 1;
          const blocking = target.state === 'BLOCK_STAND' || target.state === 'BLOCK_CROUCH';
          const dmgMult = owner.auraBuffTimer > 0 ? 1.16 : 1;
          if (blocking) {
            target.hp = Math.max(1, target.hp - 2);
            this.audio.playBlock();
            this.spawnSparks(target.x, GROUND_Y - 90, 10, '#7dd3fc');
          } else {
            target.hp = Math.max(0, target.hp - Math.round(4 * dmgMult));
            target.hitFlashTimer = 5;
            target.state = p.hitCount >= 3 ? 'LAUNCHED' : 'HITSTUN';
            target.stateFrame = 0;
            target.vy = p.hitCount >= 3 ? -12 : 0;
            target.vx = p.dir * 5;
            owner.comboCount++;
            owner.comboDisplayTimer = 100;
            this.shakeIntensity = 8;
            this.audio.playHit(p.hitCount >= 3);
            this.spawnElementalImpact('mc_ratao', target.x, GROUND_Y - 95, 12);
            this.emitSnapshot();
          }
        }
        if (p.life >= 34 || p.x < -50 || p.x > CANVAS_WIDTH + 50) {
          this.projectiles.splice(i, 1);
        }
      } else if (p.type === 'ratao_ghost') {
        p.x += p.vx;
        if (this.tick % 2 === 0) {
          this.spawnParticle(
            p.x - p.dir * 14,
            GROUND_Y - 30 - Math.random() * 100,
            -p.dir * 2.5,
            (Math.random() - 0.5) * 1.5,
            4,
            '#38bdf8',
            'spark',
            14
          );
        }
        const hurtbox = this.getHurtbox(target);
        const ghostBox: Rect = {
          x: p.x - 34,
          y: GROUND_Y - 150,
          w: 68,
          h: 150,
        };
        if (!p.hooked && hurtbox && rectsOverlap(ghostBox, hurtbox)) {
          p.hooked = true;
          const blocking = target.state === 'BLOCK_STAND' || target.state === 'BLOCK_CROUCH';
          const dmgMult = owner.auraBuffTimer > 0 ? 1.16 : 1;
          if (blocking) {
            target.hp = Math.max(1, target.hp - 2);
            this.audio.playBlock();
            this.spawnSparks(p.x, GROUND_Y - 96, 12, '#38bdf8');
          } else {
            target.hp = Math.max(0, target.hp - Math.round(11 * dmgMult));
            target.hitFlashTimer = 6;
            target.state = 'HITSTUN';
            target.stateFrame = 0;
            target.vx = p.dir * 7.5;
            owner.comboCount++;
            owner.comboDisplayTimer = 105;
            this.hitstopFrames = 4;
            this.shakeIntensity = 11;
            this.audio.playHit(true);
            this.spawnBloodBurst(p.x, GROUND_Y - 96, 10);
            this.spawnElementalImpact('mc_ratao', p.x, GROUND_Y - 96, 16);
            this.emitSnapshot();
          }
          this.projectiles.splice(i, 1);
          continue;
        }
        if (p.x < -50 || p.x > CANVAS_WIDTH + 50 || p.life > 55) {
          this.projectiles.splice(i, 1);
        }
      } else if (p.type === 'ratao_rain_head') {
        p.x += p.vx;
        p.y += p.vy ?? 11;
        if (this.tick % 3 === 0) {
          this.spawnParticle(p.x, p.y - 12, 0, -1.5, 3.5, '#a855f7', 'spark', 12);
        }
        const hurtbox = this.getHurtbox(target);
        const dropBox: Rect = {
          x: p.x - p.radius,
          y: p.y - p.radius,
          w: p.radius * 2,
          h: p.radius * 2,
        };
        if (hurtbox && rectsOverlap(dropBox, hurtbox)) {
          const blocking = target.state === 'BLOCK_STAND' || target.state === 'BLOCK_CROUCH';
          const dmgMult = owner.auraBuffTimer > 0 ? 1.16 : 1;
          if (blocking) {
            target.hp = Math.max(1, target.hp - 2);
            this.audio.playBlock();
            this.spawnSparks(p.x, p.y, 8, '#c084fc');
          } else {
            target.hp = Math.max(0, target.hp - Math.round(4 * dmgMult));
            target.hitFlashTimer = 5;
            target.lastHitHeight = 'overhead';
            target.state = 'HITSTUN';
            target.stateFrame = 0;
            target.vx = p.dir * 3;
            owner.comboCount++;
            owner.comboDisplayTimer = 105;
            this.shakeIntensity = 7;
            this.audio.playHit(false);
            this.spawnElementalImpact('mc_ratao', p.x, p.y, 10);
            this.emitSnapshot();
          }
          this.projectiles.splice(i, 1);
          continue;
        }
        if (p.y >= GROUND_Y - 6) {
          this.spawnSparks(p.x, GROUND_Y, 6, '#a855f7');
          this.projectiles.splice(i, 1);
        }
      } else if (p.type === 'aura_sphere') {
        p.x += p.vx;
        if (this.tick % 2 === 0) {
          this.spawnParticle(
            p.x - p.dir * 10,
            p.y + (Math.random() - 0.5) * 14,
            -p.dir * 2.5,
            (Math.random() - 0.5) * 1.5,
            4.5,
            Math.random() > 0.4 ? '#38bdf8' : '#60a5fa',
            'spark',
            12
          );
        }

        const hurtbox = this.getHurtbox(target);
        const projBox: Rect = {
          x: p.x - p.radius,
          y: p.y - p.radius,
          w: p.radius * 2,
          h: p.radius * 2,
        };

        if (hurtbox && rectsOverlap(projBox, hurtbox)) {
          const blocking = target.state === 'BLOCK_STAND' || target.state === 'BLOCK_CROUCH';
          if (blocking) {
            target.hp = Math.max(1, target.hp - 2);
            this.hitstopFrames = 2;
            this.shakeIntensity = 5;
            this.audio.playBlock();
            this.spawnSparks(p.x, p.y, 12, '#38bdf8');
          } else {
            target.hp = Math.max(0, target.hp - 9);
            target.hitFlashTimer = 6;
            target.lastHitHeight = 'mid';
            target.state = 'HITSTUN';
            target.stateFrame = 0;
            target.vx = p.dir * 6;
            owner.comboCount++;
            owner.comboDisplayTimer = 105;
            this.hitstopFrames = 3;
            this.shakeIntensity = 9;
            this.audio.playHit(true);
            this.spawnBloodBurst(p.x, p.y, 9);
            this.spawnElementalImpact('lucario', p.x, p.y, 16);
            this.emitSnapshot();
          }
          this.projectiles.splice(i, 1);
          continue;
        }

        if (p.x < -40 || p.x > CANVAS_WIDTH + 40) {
          this.projectiles.splice(i, 1);
        }
      } else if (p.type === 'ora_blast') {
        p.x += p.vx;
        if (this.tick % 2 === 0) {
          this.spawnParticle(
            p.x - p.dir * 12,
            p.y + (Math.random() - 0.5) * 16,
            -p.dir * 2.5,
            (Math.random() - 0.5) * 1.5,
            4.5,
            Math.random() > 0.35 ? '#c084fc' : '#facc15',
            'spark',
            12
          );
        }

        const hurtbox = this.getHurtbox(target);
        const projBox: Rect = {
          x: p.x - p.radius,
          y: p.y - p.radius,
          w: p.radius * 2,
          h: p.radius * 2,
        };

        if (hurtbox && rectsOverlap(projBox, hurtbox)) {
          const blocking = target.state === 'BLOCK_STAND' || target.state === 'BLOCK_CROUCH';
          if (blocking) {
            target.hp = Math.max(1, target.hp - 2);
            this.hitstopFrames = 2;
            this.shakeIntensity = 5;
            this.audio.playBlock();
            this.spawnSparks(p.x, p.y, 12, '#c084fc');
          } else {
            target.hp = Math.max(0, target.hp - 9);
            target.hitFlashTimer = 6;
            target.lastHitHeight = 'mid';
            target.state = 'HITSTUN';
            target.stateFrame = 0;
            target.vx = p.dir * 6.5;
            owner.comboCount++;
            owner.comboDisplayTimer = 105;
            this.hitstopFrames = 3;
            this.shakeIntensity = 10;
            this.audio.playHit(true);
            this.spawnBloodBurst(p.x, p.y, 9);
            this.spawnElementalImpact('jotaro', p.x, p.y, 16);
            this.emitSnapshot();
          }
          this.projectiles.splice(i, 1);
          continue;
        }

        if (p.x < -50 || p.x > CANVAS_WIDTH + 50) {
          this.projectiles.splice(i, 1);
        }
      } else if (p.type === 'pink_star_blast') {
        p.x += p.vx;
        if (this.tick % 2 === 0) {
          this.spawnParticle(
            p.x - p.dir * 12,
            p.y + (Math.random() - 0.5) * 16,
            -p.dir * 2.5,
            (Math.random() - 0.5) * 1.5,
            4.5,
            Math.random() > 0.35 ? '#f472b6' : '#fbcfe8',
            'spark',
            12
          );
        }

        const hurtbox = this.getHurtbox(target);
        const projBox: Rect = {
          x: p.x - p.radius,
          y: p.y - p.radius,
          w: p.radius * 2,
          h: p.radius * 2,
        };

        if (hurtbox && rectsOverlap(projBox, hurtbox)) {
          const blocking = target.state === 'BLOCK_STAND' || target.state === 'BLOCK_CROUCH';
          if (blocking) {
            target.hp = Math.max(1, target.hp - 2);
            this.hitstopFrames = 2;
            this.shakeIntensity = 5;
            this.audio.playBlock();
            this.spawnSparks(p.x, p.y, 12, '#f472b6');
          } else {
            target.hp = Math.max(0, target.hp - 9);
            target.hitFlashTimer = 6;
            target.lastHitHeight = 'mid';
            target.state = 'HITSTUN';
            target.stateFrame = 0;
            target.vx = p.dir * 6;
            owner.comboCount++;
            owner.comboDisplayTimer = 105;
            this.hitstopFrames = 3;
            this.shakeIntensity = 9;
            this.audio.playHit(true);
            this.spawnBloodBurst(p.x, p.y, 9);
            this.spawnElementalImpact('barbie', p.x, p.y, 16);
            this.emitSnapshot();
          }
          this.projectiles.splice(i, 1);
          continue;
        }

        if (p.x < -50 || p.x > CANVAS_WIDTH + 50) {
          this.projectiles.splice(i, 1);
        }
      } else if (p.type === 'ze_gotinha_blast') {
        p.x += p.vx;
        if (this.tick % 2 === 0) {
          this.spawnParticle(
            p.x - p.dir * 12,
            p.y + (Math.random() - 0.5) * 16,
            -p.dir * 2.5,
            (Math.random() - 0.5) * 1.5,
            4.5,
            Math.random() > 0.35 ? '#38bdf8' : '#e0f2fe',
            'spark',
            12
          );
        }

        const hurtbox = this.getHurtbox(target);
        const projBox: Rect = {
          x: p.x - p.radius,
          y: p.y - p.radius,
          w: p.radius * 2,
          h: p.radius * 2,
        };

        if (hurtbox && rectsOverlap(projBox, hurtbox)) {
          const blocking = target.state === 'BLOCK_STAND' || target.state === 'BLOCK_CROUCH';
          if (blocking) {
            target.hp = Math.max(1, target.hp - 2);
            this.hitstopFrames = 2;
            this.shakeIntensity = 5;
            this.audio.playBlock();
            this.spawnSparks(p.x, p.y, 12, '#38bdf8');
          } else {
            target.hp = Math.max(0, target.hp - 9);
            target.hitFlashTimer = 6;
            target.lastHitHeight = 'mid';
            target.state = 'HITSTUN';
            target.stateFrame = 0;
            target.vx = p.dir * 6;
            owner.comboCount++;
            owner.comboDisplayTimer = 105;
            this.hitstopFrames = 3;
            this.shakeIntensity = 9;
            this.audio.playHit(true);
            this.spawnBloodBurst(p.x, p.y, 9);
            this.spawnElementalImpact('ze_gotinha', p.x, p.y, 16);
            this.emitSnapshot();
          }
          this.projectiles.splice(i, 1);
          continue;
        }

        if (p.x < -50 || p.x > CANVAS_WIDTH + 50) {
          this.projectiles.splice(i, 1);
        }
      } else if (p.type === 'ghostface_knife') {
        p.x += p.vx;
        if (this.tick % 2 === 0) {
          this.spawnParticle(
            p.x - p.dir * 14,
            p.y + (Math.random() - 0.5) * 10,
            -p.dir * 2.2,
            (Math.random() - 0.5) * 1.4,
            3.5,
            Math.random() > 0.35 ? '#dc2626' : '#991b1b',
            'blood',
            12
          );
        }

        const hurtbox = this.getHurtbox(target);
        const projBox: Rect = {
          x: p.x - p.radius,
          y: p.y - p.radius,
          w: p.radius * 2,
          h: p.radius * 2,
        };

        if (hurtbox && rectsOverlap(projBox, hurtbox)) {
          const blocking = target.state === 'BLOCK_STAND' || target.state === 'BLOCK_CROUCH';
          if (blocking) {
            target.hp = Math.max(1, target.hp - 2);
            this.hitstopFrames = 2;
            this.shakeIntensity = 5;
            this.audio.playBlock();
            this.spawnSparks(p.x, p.y, 12, '#f87171');
          } else {
            target.hp = Math.max(0, target.hp - 9);
            target.hitFlashTimer = 6;
            target.lastHitHeight = 'mid';
            target.state = 'HITSTUN';
            target.stateFrame = 0;
            target.vx = p.dir * 6;
            owner.comboCount++;
            owner.comboDisplayTimer = 105;
            this.hitstopFrames = 3;
            this.shakeIntensity = 9;
            this.audio.playHit(true);
            this.spawnBloodBurst(p.x, p.y, 12);
            this.spawnElementalImpact('ghostface', p.x, p.y, 16);
            this.emitSnapshot();
          }
          this.projectiles.splice(i, 1);
          continue;
        }

        if (p.x < -50 || p.x > CANVAS_WIDTH + 50) {
          this.projectiles.splice(i, 1);
        }
      } else if (p.type === 'arrogante_ball') {
        p.x += p.vx;
        if (this.tick % 2 === 0) {
          this.spawnParticle(
            p.x - p.dir * 16,
            p.y + (Math.random() - 0.5) * 18,
            -p.dir * 2.2,
            (Math.random() - 0.5) * 1.6,
            4.2,
            Math.random() > 0.35 ? '#38bdf8' : '#e0f2fe',
            'spark',
            13
          );
        }

        const hurtbox = this.getHurtbox(target);
        const projBox: Rect = {
          x: p.x - p.radius,
          y: p.y - p.radius,
          w: p.radius * 2,
          h: p.radius * 2,
        };

        if (hurtbox && rectsOverlap(projBox, hurtbox)) {
          const blocking = target.state === 'BLOCK_STAND' || target.state === 'BLOCK_CROUCH';
          if (blocking) {
            target.hp = Math.max(1, target.hp - 2);
            this.hitstopFrames = 2;
            this.shakeIntensity = 5;
            this.audio.playBlock();
            this.spawnSparks(p.x, p.y, 12, '#7dd3fc');
          } else {
            target.hp = Math.max(0, target.hp - 9);
            target.hitFlashTimer = 6;
            target.lastHitHeight = 'mid';
            target.state = 'HITSTUN';
            target.stateFrame = 0;
            target.vx = p.dir * 6;
            owner.comboCount++;
            owner.comboDisplayTimer = 105;
            this.hitstopFrames = 3;
            this.shakeIntensity = 9;
            this.audio.playHit(true);
            this.spawnBloodBurst(p.x, p.y, 9);
            this.spawnElementalImpact('arrogante', p.x, p.y, 18);
            this.emitSnapshot();
          }
          this.projectiles.splice(i, 1);
          continue;
        }

        if (p.x < -50 || p.x > CANVAS_WIDTH + 50) {
          this.projectiles.splice(i, 1);
        }
      } else if (p.type === 'xandynho_note_wave') {
        p.x += p.vx;
        if (this.tick % 3 === 0) {
          this.spawnParticle(
            p.x - p.dir * 16,
            p.y + (Math.random() - 0.5) * 26,
            -p.dir * 2.0,
            -0.8 + (Math.random() - 0.5) * 1.6,
            15,
            Math.random() > 0.35 ? '#38bdf8' : '#c084fc',
            'note',
            18
          );
        }

        const hurtbox = this.getHurtbox(target);
        const projBox: Rect = {
          x: p.x - p.radius,
          y: p.y - p.radius,
          w: p.radius * 2,
          h: p.radius * 2,
        };

        if (hurtbox && rectsOverlap(projBox, hurtbox)) {
          const blocking = target.state === 'BLOCK_STAND' || target.state === 'BLOCK_CROUCH';
          if (blocking) {
            target.hp = Math.max(1, target.hp - 2);
            this.hitstopFrames = 2;
            this.shakeIntensity = 5;
            this.audio.playBlock();
            this.spawnSparks(p.x, p.y, 12, '#7dd3fc');
          } else {
            target.hp = Math.max(0, target.hp - 9);
            target.hitFlashTimer = 6;
            target.lastHitHeight = 'mid';
            target.state = 'HITSTUN';
            target.stateFrame = 0;
            target.vx = p.dir * 6;
            owner.comboCount++;
            owner.comboDisplayTimer = 105;
            this.hitstopFrames = 3;
            this.shakeIntensity = 9;
            this.audio.playKeyboardNote(true, owner.comboCount);
            this.spawnBloodBurst(p.x, p.y, 7);
            this.spawnElementalImpact('xandynho', p.x, p.y, 18);
            this.emitSnapshot();
          }
          this.projectiles.splice(i, 1);
          continue;
        }

        if (p.x < -55 || p.x > CANVAS_WIDTH + 55) {
          this.projectiles.splice(i, 1);
        }
      } else {
        // ICE ORB
        p.x += p.vx;
        if (this.tick % 2 === 0) {
          this.spawnParticle(
            p.x - p.dir * 8,
            p.y + (Math.random() - 0.5) * 18,
            -p.dir * 1.5,
            (Math.random() - 0.5) * 1.5,
            4.5,
            '#7dd3fc',
            'ice',
            18
          );
        }

        const hurtbox = this.getHurtbox(target);
        const projBox: Rect = {
          x: p.x - p.radius,
          y: p.y - p.radius,
          w: p.radius * 2,
          h: p.radius * 2,
        };

        if (hurtbox && rectsOverlap(projBox, hurtbox)) {
          const blocking = target.state === 'BLOCK_STAND' || target.state === 'BLOCK_CROUCH';
          if (blocking) {
            target.hp = Math.max(1, target.hp - 2);
            this.hitstopFrames = 3;
            this.shakeIntensity = 5;
            this.audio.playBlock();
            this.spawnElementalImpact('subzerox', p.x, p.y, 14);
          } else if (target.state === 'FROZEN') {
            // Already frozen: shatter & deal damage instead of infinite freeze
            target.hp = Math.max(0, target.hp - 8);
            target.frozenTimer = 0;
            target.state = 'HITSTUN';
            target.stateFrame = 0;
            target.vx = p.dir * 5;
            this.hitstopFrames = 4;
            this.shakeIntensity = 9;
            this.audio.playShatter();
            this.spawnElementalImpact('subzerox', p.x, p.y, 18);
            this.emitSnapshot();
          } else {
            target.hp = Math.max(0, target.hp - 8);
            target.hitFlashTimer = 5;
            target.vx = 0;
            target.vy = 0;
            target.state = 'FROZEN';
            target.stateFrame = 0;
            target.frozenTimer = 90; // 1.5 seconds at 60fps
            owner.comboCount++;
            owner.comboDisplayTimer = 110;

            this.hitstopFrames = 4;
            this.shakeIntensity = 8;
            this.audio.playFreeze();
            this.spawnElementalImpact('subzerox', p.x, p.y, 16);
            this.emitSnapshot();
          }
          this.projectiles.splice(i, 1);
          continue;
        }

        if (p.x < -40 || p.x > CANVAS_WIDTH + 40) {
          this.projectiles.splice(i, 1);
        }
      }
    }
  }

  private spawnAttackElementalFX(f: Fighter): void {
    const pose = computePose(f.state, f.stateFrame, f.vy, f.fatalityPhase);
    const useFoot = f.state === 'KICK' || f.state === 'AIR_KICK' || f.state === 'SWEEP';
    const pt = useFoot ? pose.leadFoot : pose.leadHand;
    const wx = f.x + pt.x * f.facing;
    const wy = f.y + pt.y;

    const isKazan = f.id === 'kazan';
    const isGoku = f.id === 'goku';
    const isKratos = f.id === 'kratos';
    const isRatao = f.id === 'mc_ratao';
    const isLucario = f.id === 'lucario';
    const isJotaro = f.id === 'jotaro';
    const isBarbie = f.id === 'barbie';
    const isZeGotinha = f.id === 'ze_gotinha';
    const isGhostFace = f.id === 'ghostface';
    const isArrogante = f.id === 'arrogante';
    const isXandynho = f.id === 'xandynho';
    if (this.tick % 2 === 0) {
      f.afterimages.push({
        x: f.x,
        y: f.y,
        facing: f.facing,
        state: f.state,
        stateFrame: f.stateFrame,
        alpha: 0.36,
        color: isKazan
          ? 'rgba(249, 115, 22, 0.55)'
          : isGoku
            ? 'rgba(250, 204, 21, 0.55)'
            : isKratos
              ? 'rgba(239, 68, 68, 0.55)'
              : isRatao
                ? 'rgba(168, 85, 247, 0.55)'
                : isLucario
                  ? 'rgba(37, 99, 235, 0.6)'
                  : isJotaro
                    ? 'rgba(168, 85, 247, 0.6)'
                    : isBarbie
                      ? 'rgba(236, 72, 153, 0.6)'
                      : isZeGotinha
                        ? 'rgba(56, 189, 248, 0.62)'
                        : isGhostFace
                          ? 'rgba(220, 38, 38, 0.58)'
                          : isArrogante
                            ? 'rgba(250, 204, 21, 0.60)'
                            : isXandynho
                              ? 'rgba(56, 189, 248, 0.62)'
                              : 'rgba(56, 189, 248, 0.55)',
      });
    }

    if (isXandynho && this.tick % 2 === 0) {
      this.spawnParticle(
        f.x + f.facing * (30 + Math.random() * 44),
        f.y - 72 - Math.random() * 58,
        f.facing * (1.2 + Math.random() * 2.2),
        -1.5 - Math.random() * 1.8,
        14 + Math.random() * 5,
        f.state === 'XANDYNHO_BASS_DROP' || f.state === 'SWEEP' || f.state === 'XANDYNHO_SUPER'
          ? (Math.random() > 0.45 ? '#c084fc' : '#38bdf8')
          : (Math.random() > 0.3 ? '#38bdf8' : '#e0f2fe'),
        'note',
        20
      );
      return;
    }

    this.spawnParticle(
      wx + (Math.random() - 0.5) * 12,
      wy + (Math.random() - 0.5) * 12,
      -f.facing * (1 + Math.random() * 2),
      -1 - Math.random() * 1.5,
      isKazan || isKratos || isGhostFace ? 5.5 : 4.5,
      isKazan
        ? Math.random() > 0.4
          ? '#fb923c'
          : '#fde047'
        : isKratos
          ? Math.random() > 0.4
            ? '#ef4444'
            : '#f97316'
          : isGoku
            ? f.state === 'DRAGON_FIST'
              ? '#facc15'
              : '#7dd3fc'
            : isRatao
              ? f.state === 'RATAO_CHUTE_RELAMPAGO'
                ? '#38bdf8'
                : f.state === 'RATAO_COMBO_SUPREMO' || f.state === 'RATAO_EXPLOSAO'
                  ? '#f97316'
                  : '#c084fc'
              : isLucario
                ? Math.random() > 0.35
                  ? '#38bdf8'
                  : '#60a5fa'
                : isJotaro
                  ? Math.random() > 0.35
                    ? '#c084fc'
                    : '#facc15'
                  : isBarbie
                    ? Math.random() > 0.35
                      ? '#f472b6'
                      : '#fbcfe8'
                    : isZeGotinha
                      ? Math.random() > 0.35
                        ? '#38bdf8'
                        : '#e0f2fe'
                      : isGhostFace
                        ? Math.random() > 0.35
                          ? '#ef4444'
                          : '#991b1b'
                        : isArrogante
                          ? f.state === 'ARROGANTE_SLIDE_SHOT' || f.state === 'SPECIAL'
                            ? '#38bdf8'
                            : '#facc15'
                          : '#7dd3fc',
      isKazan || isKratos || (isRatao && f.state === 'RATAO_EXPLOSAO')
        ? 'fire'
        : isGoku || isRatao || isLucario || isJotaro || isBarbie || isZeGotinha || isGhostFace || isArrogante
          ? 'spark'
          : 'ice',
      15
    );
  }

  private spawnSparks(x: number, y: number, count: number, color: string): void {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 3 + Math.random() * 7;
      this.spawnParticle(
        x,
        y,
        Math.cos(ang) * spd,
        Math.sin(ang) * spd,
        2.5 + Math.random() * 2.5,
        color,
        'spark',
        16
      );
    }
  }

  private spawnBloodBurst(x: number, y: number, count: number): void {
    for (let i = 0; i < count; i++) {
      const ang = -Math.PI * 0.9 + Math.random() * Math.PI * 0.8;
      const spd = 2.5 + Math.random() * 7.5;
      this.spawnParticle(
        x,
        y,
        Math.cos(ang) * spd * (Math.random() > 0.5 ? 1 : -1),
        Math.sin(ang) * spd - 1.5,
        3 + Math.random() * 4.5,
        i % 3 === 0 ? '#ef4444' : '#991b1b',
        'blood',
        34
      );
    }
  }

  private spawnElementalImpact(id: FighterId, x: number, y: number, count: number): void {
    const isKazan = id === 'kazan';
    const isGoku = id === 'goku';
    const isKratos = id === 'kratos';
    const isRatao = id === 'mc_ratao';
    const isLucario = id === 'lucario';
    const isJotaro = id === 'jotaro';
    const isBarbie = id === 'barbie';
    const isZeGotinha = id === 'ze_gotinha';
    const isGhostFace = id === 'ghostface';
    const isArrogante = id === 'arrogante';
    const isXandynho = id === 'xandynho';
    this.spawnParticle(
      x,
      y,
      0,
      0,
      12,
      isKazan
        ? '#fb923c'
        : isKratos || isGhostFace
          ? '#ef4444'
          : isRatao || isJotaro
            ? '#c084fc'
            : isLucario
              ? '#2563eb'
              : isBarbie
                ? '#ec4899'
                : isArrogante
                  ? '#facc15'
                  : isXandynho
                    ? '#38bdf8'
                    : '#38bdf8',
      'ring',
      14
    );
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 2 + Math.random() * 7;
      if (isXandynho && i % 3 === 0) {
        this.spawnParticle(
          x,
          y,
          Math.cos(ang) * spd * 0.75,
          Math.sin(ang) * spd * 0.75 - 1.5,
          14 + Math.random() * 5,
          i % 2 === 0 ? '#38bdf8' : '#c084fc',
          'note',
          24
        );
        continue;
      }
      this.spawnParticle(
        x,
        y,
        Math.cos(ang) * spd,
        Math.sin(ang) * spd - 1,
        4 + Math.random() * 5,
        isKazan
          ? i % 2 === 0
            ? '#fde047'
            : '#f97316'
          : isKratos
            ? i % 2 === 0
              ? '#fb923c'
              : '#ef4444'
            : isGoku
              ? i % 2 === 0
                ? '#7dd3fc'
                : '#fde047'
              : isRatao || isJotaro
                ? i % 2 === 0
                  ? '#c084fc'
                  : '#facc15'
                : isLucario
                  ? i % 2 === 0
                    ? '#38bdf8'
                    : '#93c5fd'
                  : isBarbie
                    ? i % 2 === 0
                      ? '#f472b6'
                      : '#fbcfe8'
                    : isZeGotinha
                      ? i % 2 === 0
                        ? '#38bdf8'
                        : '#e0f2fe'
                      : isGhostFace
                        ? i % 2 === 0
                          ? '#ef4444'
                          : '#fca5a5'
                        : isArrogante
                          ? i % 2 === 0
                            ? '#facc15'
                            : '#38bdf8'
                          : isXandynho
                            ? i % 2 === 0
                              ? '#38bdf8'
                              : '#c084fc'
                            : i % 2 === 0
                              ? '#e0f2fe'
                              : '#38bdf8',
        isKazan || isKratos ? 'fire' : isGoku || isRatao || isLucario || isJotaro || isBarbie || isZeGotinha || isGhostFace || isArrogante || isXandynho ? 'spark' : 'ice',
        22
      );
    }
  }

  private spawnParticle(
    x: number,
    y: number,
    vx: number,
    vy: number,
    size: number,
    color: string,
    kind: Particle['kind'],
    maxLife: number
  ): void {
    this.particles.push({
      x,
      y,
      vx,
      vy,
      size,
      color,
      alpha: 1,
      life: 0,
      maxLife,
      gravity: kind === 'blood' || kind === 'shard' ? 0.36 : kind === 'fire' ? -0.08 : 0.04,
      kind,
      rotation: Math.random() * Math.PI * 2,
      vRot: (Math.random() - 0.5) * 0.25,
    });
  }

  private updateParticles(): void {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.vy += p.gravity;
      p.rotation += p.vRot;
      p.life++;
      p.alpha = Math.max(0, 1 - p.life / p.maxLife);

      if (p.kind === 'blood' && p.y >= GROUND_Y + 4) {
        if (this.decals.length < 48) {
          this.decals.push({
            x: p.x,
            y: GROUND_Y + 3 + Math.random() * 14,
            rx: 5 + Math.random() * 8,
            ry: 2 + Math.random() * 2.5,
            alpha: 0.65,
          });
        }
        this.particles.splice(i, 1);
        continue;
      }

      if (p.life >= p.maxLife) {
        this.particles.splice(i, 1);
      }
    }
  }

  private render(): void {
    const ctx = this.ctx;
    ctx.save();

    // Camera zoom (for Fatality, without screen shake)
    if (this.cameraZoom !== 1) {
      ctx.translate(CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2);
      ctx.scale(this.cameraZoom, this.cameraZoom);
      ctx.translate(-this.cameraFocusX, -this.cameraFocusY);
    }

    const activeStage = this.getActiveStage();

    // 1. Arena Background & Floor
    this.arena.drawBackground(ctx, this.tick, this.fatalityDarkness, activeStage);
    this.arena.drawDecals(ctx, this.decals);

    // 2. Fatality Kazan Inferno Pillar & Goku Kamehameha Beam behind/onto victim
    if (this.phase === 'FATALITY' && this.fatalityWinnerIndex !== null) {
      const winner = this.fatalityWinnerIndex === 1 ? this.p1 : this.p2;
      const loser = this.fatalityWinnerIndex === 1 ? this.p2 : this.p1;
      if (winner.id === 'kazan' && this.phaseFrame >= 48 && this.phaseFrame < 98) {
        const colW = 78 + Math.sin(this.tick * 0.6) * 14;
        const grad = ctx.createLinearGradient(loser.x - colW / 2, 0, loser.x + colW / 2, 0);
        grad.addColorStop(0, 'rgba(220, 38, 38, 0)');
        grad.addColorStop(0.3, 'rgba(249, 115, 22, 0.85)');
        grad.addColorStop(0.5, 'rgba(254, 240, 138, 0.95)');
        grad.addColorStop(0.7, 'rgba(249, 115, 22, 0.85)');
        grad.addColorStop(1, 'rgba(220, 38, 38, 0)');
        ctx.fillStyle = grad;
        ctx.fillRect(loser.x - colW / 2, 120, colW, GROUND_Y - 120);
      } else if (winner.id === 'kratos' && this.phaseFrame >= 8 && this.phaseFrame < 26) {
        const originX = winner.x + winner.facing * 32;
        const originY = GROUND_Y - 116;
        const tipX = originX + (loser.x - originX) * Math.min(1, (this.phaseFrame - 8) / 8);
        this.kratosSprites.drawChainSpearProjectile(
          ctx,
          originX,
          originY,
          tipX,
          GROUND_Y - 106,
          winner.facing
        );
      } else if (winner.id === 'kratos' && this.phaseFrame >= 48 && this.phaseFrame < 92) {
        const colW = 92 + Math.sin(this.tick * 0.7) * 16;
        const grad = ctx.createLinearGradient(loser.x - colW / 2, 0, loser.x + colW / 2, 0);
        grad.addColorStop(0, 'rgba(185, 28, 28, 0)');
        grad.addColorStop(0.3, 'rgba(239, 68, 68, 0.85)');
        grad.addColorStop(0.5, 'rgba(254, 240, 138, 0.92)');
        grad.addColorStop(0.7, 'rgba(239, 68, 68, 0.85)');
        grad.addColorStop(1, 'rgba(185, 28, 28, 0)');
        ctx.fillStyle = grad;
        ctx.fillRect(loser.x - colW / 2, 140, colW, GROUND_Y - 140);
      } else if (winner.id === 'goku' && this.phaseFrame >= 46 && this.phaseFrame < 94) {
        const originX = winner.x + winner.facing * 54;
        const endX = loser.x + winner.facing * 120;
        const beamY = GROUND_Y - 104;
        this.drawKamehamehaVisual(ctx, originX, endX, beamY, winner.facing, 1, 1.35);
      }
    }

    // 3. Fighters (draw attacking/active fighter on top)
    const p1Attacking =
      this.p1.state === 'PUNCH' ||
      this.p1.state === 'HEAVY_PUNCH' ||
      this.p1.state === 'LOW_SLASH' ||
      this.p1.state === 'KICK' ||
      this.p1.state === 'HEAVY_KICK' ||
      this.p1.state === 'LOW_KICK' ||
      this.p1.state === 'COMBO_STRIKE' ||
      this.p1.state === 'UPPERCUT' ||
      this.p1.state === 'SWEEP' ||
      this.p1.state === 'CHARGE_SLASH' ||
      this.p1.state === 'SPIN_SLASH' ||
      this.p1.state === 'DRAGON_FIST' ||
      this.p1.state === 'KAMEHAMEHA' ||
      this.p1.state === 'SPARTAN_RUSH' ||
      this.p1.state === 'GROUND_SLAM' ||
      this.p1.state === 'SPARTAN_ROAR' ||
      this.p1.state.startsWith('RATAO_') ||
      this.p1.state.startsWith('LUCARIO_') ||
      this.p1.state.startsWith('JOTARO_') ||
      this.p1.state.startsWith('BARBIE_') ||
      this.p1.state.startsWith('ZE_GOTINHA_') ||
      this.p1.state.startsWith('GHOSTFACE_') ||
      this.p1.state.startsWith('ARROGANTE_') ||
      this.p1.state.startsWith('XANDYNHO_') ||
      this.p1.state === 'FATALITY_EXEC';

    const drawAnyFighter = (f: Fighter) => {
      if (f.id === 'kazan') {
        if (!this.scorpionSprites.drawScorpion(ctx, f, this.tick)) {
          drawFighter(ctx, f, this.tick);
        }
      } else if (f.id === 'goku') {
        if (!this.gokuSprites.drawGoku(ctx, f, this.tick)) {
          drawFighter(ctx, f, this.tick);
        }
      } else if (f.id === 'kratos') {
        if (!this.kratosSprites.drawKratos(ctx, f, this.tick)) {
          drawFighter(ctx, f, this.tick);
        }
      } else if (f.id === 'mc_ratao') {
        if (!this.mcRataoSprites.drawMcRatao(ctx, f, this.tick)) {
          drawFighter(ctx, f, this.tick);
        }
      } else if (f.id === 'lucario') {
        if (!this.lucarioSprites.drawLucario(ctx, f, this.tick, this.phase === 'ROUND_INTRO')) {
          drawFighter(ctx, f, this.tick);
        }
      } else if (f.id === 'jotaro') {
        if (!this.jotaroSprites.drawJotaro(ctx, f, this.tick, this.phase === 'ROUND_INTRO')) {
          drawFighter(ctx, f, this.tick);
        }
      } else if (f.id === 'barbie') {
        if (!this.barbieSprites.drawBarbie(ctx, f, this.tick, this.phase === 'ROUND_INTRO')) {
          drawFighter(ctx, f, this.tick);
        }
      } else if (f.id === 'ze_gotinha') {
        if (!this.zeGotinhaSprites.drawZeGotinha(ctx, f, this.tick, this.phase === 'ROUND_INTRO')) {
          drawFighter(ctx, f, this.tick);
        }
      } else if (f.id === 'ghostface') {
        if (!this.ghostFaceSprites.drawGhostFace(ctx, f, this.tick, this.phase === 'ROUND_INTRO')) {
          drawFighter(ctx, f, this.tick);
        }
      } else if (f.id === 'arrogante') {
        if (!this.arroganteSprites.drawArrogante(ctx, f, this.tick, this.phase === 'ROUND_INTRO')) {
          drawFighter(ctx, f, this.tick);
        }
      } else if (f.id === 'xandynho') {
        if (!this.xandynhoSprites.drawXandynho(ctx, f, this.tick, this.phase === 'ROUND_INTRO')) {
          drawFighter(ctx, f, this.tick);
        }
      } else {
        if (!this.subZeroSprites.drawSubZero(ctx, f, this.tick)) {
          drawFighter(ctx, f, this.tick);
        }
      }
    };

    if (p1Attacking) {
      drawAnyFighter(this.p2);
      drawAnyFighter(this.p1);
    } else {
      drawAnyFighter(this.p1);
      drawAnyFighter(this.p2);
    }

    // 4. Projectiles (Fire Harpoon + Chain & Ice Orb)
    this.drawProjectiles(ctx);

    // 5. Particles
    this.drawParticles(ctx);

    // 6. Creeping Foreground Fog & Vignette
    this.arena.drawForegroundFog(ctx, activeStage);
    ctx.restore();

    this.arena.drawVignette(ctx);

    // 7. Arcade HUD & Announcements (never distorted by camera zoom/shake!)
    if (this.phase !== 'TITLE') {
      this.drawArcadeHUD(ctx);
      this.drawComboCallout(ctx, this.p1, true);
      this.drawComboCallout(ctx, this.p2, false);
      this.drawAnnouncement(ctx);
    }
  }

  private drawProjectiles(ctx: CanvasRenderingContext2D): void {
    for (const p of this.projectiles) {
      if (p.type === 'harpoon') {
        if (!this.scorpionSprites.drawSpearProjectile(ctx, p.originX, p.originY, p.x, p.y, p.dir)) {
          // Fallback blazing chain connecting hand to kunai
          ctx.save();
          ctx.strokeStyle = '#f97316';
          ctx.lineWidth = 5;
          ctx.shadowColor = '#f97316';
          ctx.shadowBlur = 10;
          ctx.beginPath();
          ctx.moveTo(p.originX, p.originY);
          ctx.lineTo(p.x, p.y);
          ctx.stroke();

          ctx.strokeStyle = '#fde047';
          ctx.lineWidth = 2;
          ctx.setLineDash([8, 6]);
          ctx.beginPath();
          ctx.moveTo(p.originX, p.originY);
          ctx.lineTo(p.x, p.y);
          ctx.stroke();
          ctx.setLineDash([]);

          ctx.translate(p.x, p.y);
          ctx.scale(p.dir, 1);
          ctx.fillStyle = '#fef08a';
          ctx.beginPath();
          ctx.moveTo(18, 0);
          ctx.lineTo(-10, -8);
          ctx.lineTo(-4, 0);
          ctx.lineTo(-10, 8);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }
      } else if (p.type === 'ki_blast') {
        if (!this.gokuSprites.drawKiBlastProjectile(ctx, p.x, p.y, p.dir, p.life)) {
          ctx.save();
          ctx.translate(p.x, p.y);
          const grad = ctx.createRadialGradient(0, 0, 2, 0, 0, p.radius);
          grad.addColorStop(0, '#ffffff');
          grad.addColorStop(0.5, '#7dd3fc');
          grad.addColorStop(1, 'rgba(14, 165, 233, 0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(0, 0, p.radius, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      } else if (p.type === 'chain_spear') {
        if (!this.kratosSprites.drawChainSpearProjectile(ctx, p.originX, p.originY, p.x, p.y, p.dir)) {
          ctx.save();
          ctx.strokeStyle = '#ef4444';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.moveTo(p.originX, p.originY);
          ctx.lineTo(p.x, p.y);
          ctx.stroke();
          ctx.fillStyle = '#fb923c';
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      } else if (p.type === 'kamehameha_beam') {
        const fade = p.life > 18 ? Math.max(0, 1 - (p.life - 18) / 6) : 1;
        this.drawKamehamehaVisual(ctx, p.originX, p.x, p.y, p.dir, fade, 1);
      } else if (
        p.type === 'ratao_beam' ||
        p.type === 'ratao_orb' ||
        p.type === 'ratao_tornado' ||
        p.type === 'ratao_ghost' ||
        p.type === 'ratao_rain_head'
      ) {
        if (!this.mcRataoSprites.drawProjectile(ctx, p, this.tick)) {
          if (p.type === 'ratao_beam') {
            const fade = p.life > 18 ? Math.max(0, 1 - (p.life - 18) / 6) : 1;
            this.drawKamehamehaVisual(ctx, p.originX, p.x, p.y, p.dir, fade, 1);
          } else {
            ctx.save();
            ctx.translate(p.x, p.y);
            ctx.fillStyle = p.type === 'ratao_tornado' ? '#38bdf8' : '#a855f7';
            ctx.beginPath();
            ctx.arc(0, 0, p.radius, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }
        }
      } else if (p.type === 'aura_sphere') {
        if (!this.lucarioSprites.drawAuraSphereProjectile(ctx, p.x, p.y, p.dir, p.life)) {
          ctx.save();
          ctx.translate(p.x, p.y);
          const grad = ctx.createRadialGradient(0, 0, 3, 0, 0, p.radius * 1.3);
          grad.addColorStop(0, '#ffffff');
          grad.addColorStop(0.5, '#38bdf8');
          grad.addColorStop(1, 'rgba(37, 99, 235, 0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(0, 0, p.radius * 1.3, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      } else if (p.type === 'ora_blast') {
        if (!this.jotaroSprites.drawOraBlastProjectile(ctx, p.x, p.y, p.dir, p.life)) {
          ctx.save();
          ctx.translate(p.x, p.y);
          const grad = ctx.createRadialGradient(0, 0, 3, 0, 0, p.radius * 1.35);
          grad.addColorStop(0, '#ffffff');
          grad.addColorStop(0.5, '#c084fc');
          grad.addColorStop(1, 'rgba(139, 92, 246, 0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(0, 0, p.radius * 1.35, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      } else if (p.type === 'pink_star_blast') {
        if (!this.barbieSprites.drawPinkStarProjectile(ctx, p.x, p.y, p.dir, p.life)) {
          ctx.save();
          ctx.translate(p.x, p.y);
          const grad = ctx.createRadialGradient(0, 0, 3, 0, 0, p.radius * 1.35);
          grad.addColorStop(0, '#ffffff');
          grad.addColorStop(0.5, '#f472b6');
          grad.addColorStop(1, 'rgba(236, 72, 153, 0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(0, 0, p.radius * 1.35, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      } else if (p.type === 'ze_gotinha_blast') {
        if (!this.zeGotinhaSprites.drawZeGotinhaBlastProjectile(ctx, p.x, p.y, p.dir, p.life)) {
          ctx.save();
          ctx.translate(p.x, p.y);
          const grad = ctx.createRadialGradient(0, 0, 3, 0, 0, p.radius * 1.35);
          grad.addColorStop(0, '#ffffff');
          grad.addColorStop(0.5, '#38bdf8');
          grad.addColorStop(1, 'rgba(37, 99, 235, 0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(0, 0, p.radius * 1.35, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      } else if (p.type === 'ghostface_knife') {
        if (!this.ghostFaceSprites.drawGhostFaceKnifeProjectile(ctx, p.x, p.y, p.dir, p.life)) {
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.scale(p.dir, 1);
          ctx.fillStyle = '#e2e8f0';
          ctx.beginPath();
          ctx.moveTo(18, 0);
          ctx.lineTo(-10, -5);
          ctx.lineTo(-6, 0);
          ctx.lineTo(-10, 5);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }
      } else if (p.type === 'arrogante_ball') {
        if (!this.arroganteSprites.drawArroganteBallProjectile(ctx, p.x, p.y, p.dir, p.life)) {
          ctx.save();
          ctx.translate(p.x, p.y);
          const grad = ctx.createRadialGradient(0, 0, 3, 0, 0, p.radius * 1.4);
          grad.addColorStop(0, '#ffffff');
          grad.addColorStop(0.5, '#38bdf8');
          grad.addColorStop(1, 'rgba(37, 99, 235, 0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(0, 0, p.radius * 1.4, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      } else if (p.type === 'xandynho_note_wave') {
        if (!this.xandynhoSprites.drawNoteWaveProjectile(ctx, p.x, p.y, p.dir, p.life)) {
          ctx.save();
          ctx.translate(p.x, p.y);
          const grad = ctx.createRadialGradient(0, 0, 3, 0, 0, p.radius * 1.4);
          grad.addColorStop(0, '#ffffff');
          grad.addColorStop(0.5, '#38bdf8');
          grad.addColorStop(1, 'rgba(139, 92, 246, 0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(0, 0, p.radius * 1.4, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      } else {
        // Swirling Crystalline Ice Orb (sprite sheet first, procedural fallback)
        if (!this.subZeroSprites.drawIceOrbProjectile(ctx, p.x, p.y, p.dir, p.life)) {
          ctx.save();
          ctx.translate(p.x, p.y);
          const grad = ctx.createRadialGradient(0, 0, 4, 0, 0, p.radius * 1.4);
          grad.addColorStop(0, '#ffffff');
          grad.addColorStop(0.45, '#7dd3fc');
          grad.addColorStop(0.8, 'rgba(14, 165, 233, 0.7)');
          grad.addColorStop(1, 'rgba(14, 165, 233, 0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(0, 0, p.radius * 1.4, 0, Math.PI * 2);
          ctx.fill();

          ctx.rotate(this.tick * 0.22);
          ctx.strokeStyle = '#e0f2fe';
          ctx.lineWidth = 2;
          ctx.strokeRect(-10, -10, 20, 20);
          ctx.restore();
        }
      }
    }
  }

  private drawKamehamehaVisual(
    ctx: CanvasRenderingContext2D,
    originX: number,
    endX: number,
    y: number,
    dir: 1 | -1,
    alpha: number,
    thicknessMult: number
  ): void {
    const leftX = Math.min(originX, endX);
    const width = Math.max(24, Math.abs(endX - originX));
    const pulse = (1 + Math.sin(this.tick * 0.7) * 0.1) * thicknessMult;
    const outerH = 52 * pulse;
    const coreH = 22 * pulse;

    ctx.save();
    ctx.globalAlpha = alpha;

    // Outer cyan aura
    const auraGrad = ctx.createLinearGradient(0, y - outerH / 2, 0, y + outerH / 2);
    auraGrad.addColorStop(0, 'rgba(14, 165, 233, 0)');
    auraGrad.addColorStop(0.25, 'rgba(56, 189, 248, 0.85)');
    auraGrad.addColorStop(0.5, 'rgba(224, 242, 254, 0.98)');
    auraGrad.addColorStop(0.75, 'rgba(56, 189, 248, 0.85)');
    auraGrad.addColorStop(1, 'rgba(14, 165, 233, 0)');
    ctx.fillStyle = auraGrad;
    ctx.fillRect(leftX, y - outerH / 2, width, outerH);

    // Bright white inner core
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(leftX, y - coreH / 2, width, coreH);

    // Source sphere at hands
    ctx.beginPath();
    ctx.arc(originX, y, outerH * 0.52, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(186, 230, 253, 0.92)';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(originX, y, coreH * 0.65, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();

    // Leading beam head
    const headX = originX + dir * width;
    ctx.beginPath();
    ctx.arc(headX, y, outerH * 0.56, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(56, 189, 248, 0.85)';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(headX, y, coreH * 0.72, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();

    ctx.restore();
  }

  private drawParticles(ctx: CanvasRenderingContext2D): void {
    for (const p of this.particles) {
      ctx.save();
      ctx.globalAlpha = p.alpha;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rotation);

      if (p.kind === 'ring') {
        const radius = p.size + p.life * 4.5;
        ctx.strokeStyle = p.color;
        ctx.lineWidth = Math.max(1, 5 - p.life * 0.25);
        ctx.beginPath();
        ctx.arc(0, 0, radius, 0, Math.PI * 2);
        ctx.stroke();
      } else if (p.kind === 'shard' || p.kind === 'ice') {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.moveTo(0, -p.size);
        ctx.lineTo(p.size * 0.65, 0);
        ctx.lineTo(0, p.size);
        ctx.lineTo(-p.size * 0.65, 0);
        ctx.closePath();
        ctx.fill();
      } else if (p.kind === 'note') {
        ctx.fillStyle = p.color;
        ctx.shadowColor = p.color;
        ctx.shadowBlur = 8;
        ctx.font = `900 ${Math.round(Math.max(12, p.size))}px sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(Math.round(p.maxLife) % 2 === 0 ? '♫' : '♪', 0, 0);
      } else if (p.kind === 'spark') {
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size * 1.4, -1.2, p.size * 2.8, 2.4);
      } else {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(0, 0, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  private drawArcadeHUD(ctx: CanvasRenderingContext2D): void {
    const barW = 470;
    const barH = 26;
    const topY = 34;
    const centerX = CANVAS_WIDTH / 2;

    // Center Metallic Timer Frame
    ctx.save();
    ctx.fillStyle = '#0b0e17';
    ctx.strokeStyle = '#b45309';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(centerX - 48, 22, 96, 62, 6);
    ctx.fill();
    ctx.stroke();

    const secs = Math.ceil(this.timerFrames / 60);
    const timeStr = String(Math.max(0, secs)).padStart(2, '0');
    ctx.font = '900 40px "Arial Black", Impact, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = secs <= 15 ? '#f87171' : '#fde047';
    ctx.shadowColor = 'rgba(0,0,0,0.9)';
    ctx.shadowBlur = 4;
    ctx.fillText(timeStr, centerX, 55);
    ctx.restore();

    // P1 & P2 Health Bars (draining inward toward the center clock)
    this.drawHealthBar(ctx, this.p1, centerX - 62 - barW, topY, barW, barH, true);
    this.drawHealthBar(ctx, this.p2, centerX + 62, topY, barW, barH, false);
  }

  private drawHealthBar(
    ctx: CanvasRenderingContext2D,
    f: Fighter,
    x: number,
    y: number,
    w: number,
    h: number,
    isLeft: boolean
  ): void {
    const hpRatio = Math.max(0, Math.min(1, f.hp / f.maxHp));
    const trailRatio = Math.max(hpRatio, Math.min(1, f.trailHp / f.maxHp));

    ctx.save();

    // Dark crimson damaged background
    ctx.fillStyle = '#450a0a';
    ctx.fillRect(x, y, w, h);

    // Residual yellow damage bar
    const trailW = w * trailRatio;
    ctx.fillStyle = '#facc15';
    if (isLeft) {
      ctx.fillRect(x + (w - trailW), y, trailW, h);
    } else {
      ctx.fillRect(x, y, trailW, h);
    }

    // Vibrant arcade green life bar
    const greenW = w * hpRatio;
    const gGrad = ctx.createLinearGradient(0, y, 0, y + h);
    gGrad.addColorStop(0, '#4ade80');
    gGrad.addColorStop(0.45, '#16a34a');
    gGrad.addColorStop(1, '#14532d');
    ctx.fillStyle = gGrad;
    if (isLeft) {
      ctx.fillRect(x + (w - greenW), y, greenW, h);
    } else {
      ctx.fillRect(x, y, greenW, h);
    }

    // Top bevel gloss
    ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
    ctx.fillRect(x, y, w, 5);

    // Metallic gold outer border
    ctx.strokeStyle = '#ca8a04';
    ctx.lineWidth = 3;
    ctx.strokeRect(x, y, w, h);

    // Energy Bar underneath HP bar
    const energyY = y + h + 4;
    const energyW = Math.round(w * 0.72);
    const energyH = 8;
    const energyX = isLeft ? x + w - energyW : x;
    const energyRatio = Math.max(0, Math.min(1, f.energy / f.maxEnergy));
    const flashTicks = this.noEnergyFlash[f.playerIndex];
    const isFlashingRed = flashTicks > 0 && Math.floor(flashTicks / 4) % 2 === 0;
    const superReady =
      f.id !== 'kazan' &&
      f.id !== 'subzerox' &&
      f.energy >= (f.id === 'jotaro' ? 55 : f.id === 'mc_ratao' ? 50 : f.id === 'goku' ? 40 : f.id === 'kratos' ? 35 : 50);

    ctx.fillStyle = isFlashingRed ? '#450a0a' : '#0f172a';
    ctx.fillRect(energyX, energyY, energyW, energyH);
    const eGrad = ctx.createLinearGradient(energyX, 0, energyX + energyW, 0);
    if (isFlashingRed) {
      eGrad.addColorStop(0, '#ef4444');
      eGrad.addColorStop(1, '#fca5a5');
    } else if (f.auraBuffTimer > 0) {
      eGrad.addColorStop(0, '#f59e0b');
      eGrad.addColorStop(1, '#fef08a');
    } else if (superReady) {
      eGrad.addColorStop(0, f.id === 'mc_ratao' ? '#a855f7' : '#0284c7');
      eGrad.addColorStop(0.65, '#38bdf8');
      eGrad.addColorStop(1, '#fde047');
    } else if (f.id === 'mc_ratao') {
      eGrad.addColorStop(0, '#a855f7');
      eGrad.addColorStop(1, '#38bdf8');
    } else {
      eGrad.addColorStop(0, '#0284c7');
      eGrad.addColorStop(1, '#38bdf8');
    }
    ctx.fillStyle = eGrad;
    const fillEW = energyW * energyRatio;
    if (isLeft) {
      ctx.fillRect(energyX + (energyW - fillEW), energyY, fillEW, energyH);
    } else {
      ctx.fillRect(energyX, energyY, fillEW, energyH);
    }

    // 25 / 50 / 75 EN segment markers
    ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
    for (const seg of [0.25, 0.5, 0.75]) {
      const sx = Math.round(energyX + energyW * seg);
      ctx.fillRect(sx, energyY, 1.5, energyH);
    }

    ctx.strokeStyle = isFlashingRed ? '#ef4444' : superReady ? '#facc15' : '#475569';
    ctx.lineWidth = isFlashingRed || superReady ? 1.8 : 1.5;
    ctx.strokeRect(energyX, energyY, energyW, energyH);

    // Compact numeric / status readout beside the Energy Bar
    ctx.save();
    ctx.font = '900 10px "Arial Black", Impact, sans-serif';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = '#000000';
    ctx.shadowBlur = 3;
    ctx.textAlign = isLeft ? 'right' : 'left';
    const labelX = isLeft ? energyX - 6 : energyX + energyW + 6;
    if (flashTicks > 0) {
      ctx.fillStyle = '#f87171';
      ctx.fillText('SEM ENERGIA!', labelX, energyY + energyH / 2 + 0.5);
    } else {
      const enVal = Math.floor(f.energy);
      ctx.fillStyle = superReady ? '#fde047' : enVal >= 20 ? '#7dd3fc' : '#94a3b8';
      const tag =
        f.id === 'subzerox'
          ? `${enVal} EN`
          : enVal >= 100
            ? '100 EN · MAX'
            : superReady
              ? `${enVal} EN · SUPER`
              : `${enVal} EN`;
      ctx.fillText(tag, labelX, energyY + energyH / 2 + 0.5);
    }
    ctx.restore();

    // Fighter Nameplate
    ctx.font = '900 18px "Arial Black", Impact, sans-serif';
    ctx.textBaseline = 'top';
    ctx.shadowColor = '#000000';
    ctx.shadowOffsetX = 2;
    ctx.shadowOffsetY = 2;
    ctx.fillStyle =
      f.id === 'kazan'
        ? '#fde047'
        : f.id === 'goku'
          ? '#fb923c'
          : f.id === 'kratos'
            ? '#f87171'
            : f.id === 'mc_ratao'
              ? '#c084fc'
              : f.id === 'lucario'
                ? '#38bdf8'
                : f.id === 'jotaro'
                  ? '#c084fc'
                  : f.id === 'barbie'
                    ? '#f472b6'
                    : f.id === 'ze_gotinha'
                      ? '#60a5fa'
                      : f.id === 'ghostface'
                        ? '#f87171'
                        : f.id === 'arrogante'
                          ? '#facc15'
                          : f.id === 'xandynho'
                            ? '#38bdf8'
                            : '#7dd3fc';
    ctx.textAlign = isLeft ? 'left' : 'right';
    const baseName = !isLeft && this.gameMode === 'vs_ai' ? `${f.name} (IA)` : f.name;
    ctx.fillText(
      f.auraBuffTimer > 0 ? `${baseName} ⚡` : baseName,
      isLeft ? x + 2 : x + w - 2,
      y + h + 16
    );

    // Round Victory Medallions (2 slots)
    for (let i = 0; i < 2; i++) {
      const won = i < f.wins;
      const mx = isLeft ? x + w - 16 - i * 28 : x + 16 + i * 28;
      const my = y + h + 26;

      ctx.beginPath();
      ctx.arc(mx, my, 9, 0, Math.PI * 2);
      ctx.fillStyle = won ? '#f59e0b' : '#1e293b';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = won ? '#fef08a' : '#475569';
      ctx.stroke();

      if (won) {
        ctx.fillStyle = '#fef9c3';
        ctx.beginPath();
        ctx.arc(mx, my, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.restore();
  }

  private drawComboCallout(ctx: CanvasRenderingContext2D, f: Fighter, isLeft: boolean): void {
    if (f.comboCount < 2 || f.comboDisplayTimer <= 0) return;
    ctx.save();
    ctx.font = '900 26px "Arial Black", Impact, sans-serif';
    ctx.textAlign = isLeft ? 'left' : 'right';
    ctx.fillStyle =
      f.id === 'kazan'
        ? '#fb923c'
        : f.id === 'goku'
          ? '#38bdf8'
          : f.id === 'kratos' || f.id === 'ghostface'
            ? '#ef4444'
            : f.id === 'mc_ratao' || f.id === 'jotaro'
              ? '#c084fc'
              : f.id === 'barbie'
                ? '#ec4899'
                : f.id === 'arrogante'
                  ? '#facc15'
                  : f.id === 'xandynho'
                    ? '#38bdf8'
                    : '#38bdf8';
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 5;
    const x = isLeft ? 74 : CANVAS_WIDTH - 74;
    const y = 132;
    const text = `${f.comboCount} HITS!`;
    ctx.strokeText(text, x, y);
    ctx.fillText(text, x, y);
    ctx.restore();
  }

  private drawAnnouncement(ctx: CanvasRenderingContext2D): void {
    if (!this.announcement) return;

    ctx.save();
    const isFatality = this.announcement === 'FATALITY';
    const isFinish = this.announcement === 'FINISH HIM!';
    const isFight = this.announcement === 'FIGHT!';

    const scalePulse =
      isFinish || isFatality || isFight
        ? 1 + Math.sin(this.tick * 0.25) * 0.03
        : 1;

    ctx.translate(CANVAS_WIDTH / 2, isFatality ? 210 : 250);
    ctx.scale(scalePulse, scalePulse);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Metallic / blood arcade gradient
    const fontSize = isFatality ? 96 : isFinish || isFight ? 84 : 68;
    ctx.font = `900 ${fontSize}px "Arial Black", Impact, sans-serif`;

    const grad = ctx.createLinearGradient(0, -fontSize / 2, 0, fontSize / 2);
    if (isFatality || isFinish) {
      grad.addColorStop(0, '#fef08a');
      grad.addColorStop(0.35, '#ef4444');
      grad.addColorStop(1, '#7f1d1d');
    } else {
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.45, '#fde047');
      grad.addColorStop(1, '#b45309');
    }

    ctx.lineWidth = 10;
    ctx.strokeStyle = '#05070d';
    ctx.strokeText(this.announcement, 0, 0);

    ctx.shadowColor = isFatality || isFinish ? 'rgba(220, 38, 38, 0.85)' : 'rgba(245, 158, 11, 0.65)';
    ctx.shadowBlur = 22;
    ctx.fillStyle = grad;
    ctx.fillText(this.announcement, 0, 0);

    if (this.announcementSub) {
      ctx.shadowBlur = 8;
      ctx.font = '800 24px "Arial Black", Impact, sans-serif';
      ctx.lineWidth = 5;
      ctx.strokeStyle = '#05070d';
      ctx.strokeText(this.announcementSub, 0, 68);
      ctx.fillStyle = '#f8fafc';
      ctx.fillText(this.announcementSub, 0, 68);
    }

    ctx.restore();
  }

  private buildAiInputFromHeld(held: {
    left: boolean;
    right: boolean;
    up: boolean;
    down: boolean;
    punch: boolean;
    kick: boolean;
    block: boolean;
    special: boolean;
    power2: boolean;
    dodge: boolean;
  }): PlayerInput {
    const prev = this.aiBrain.prevHeld;
    const result: PlayerInput = {
      ...held,
      leftJustPressed: held.left && !prev.left,
      rightJustPressed: held.right && !prev.right,
      blockJustPressed: held.block && !prev.block,
      punchJustPressed: held.punch && !prev.punch,
      kickJustPressed: held.kick && !prev.kick,
      upJustPressed: held.up && !prev.up,
      specialJustPressed: held.special && !prev.special,
      power2JustPressed: held.power2 && !prev.power2,
      dodgeJustPressed: held.dodge && !prev.dodge,
    };
    this.aiBrain.prevHeld = { ...held };
    return result;
  }

  private computeAiFinishInput(ai: Fighter, opp: Fighter): PlayerInput {
    const held = {
      left: false,
      right: false,
      up: false,
      down: false,
      punch: false,
      kick: false,
      block: false,
      special: false,
      power2: false,
      dodge: false,
    };

    if (this.aiBrain.fatalityChance === null) {
      const chance =
        this.aiDifficulty === 'hard' ? 0.92 : this.aiDifficulty === 'medium' ? 0.72 : 0.4;
      this.aiBrain.fatalityChance = Math.random() < chance;
    }

    const dx = opp.x - ai.x;
    const absDx = Math.abs(dx);
    const dirToOpp = dx >= 0 ? 1 : -1;

    if (absDx > 118) {
      if (dirToOpp === -1) held.left = true;
      else held.right = true;
    } else if (this.phaseFrame > 24 && ai.y >= GROUND_Y - 4) {
      if (this.aiBrain.fatalityChance) {
        held.punch = true;
        held.kick = true;
      } else {
        held.kick = this.tick % 8 < 4;
      }
    }

    return this.buildAiInputFromHeld(held);
  }

  private computeAiInput(ai: Fighter, opp: Fighter): PlayerInput {
    const held = {
      left: false,
      right: false,
      up: false,
      down: false,
      punch: false,
      kick: false,
      block: false,
      special: false,
      power2: false,
      dodge: false,
    };

    const brain = this.aiBrain;
    const diff = this.aiDifficulty;
    const reactionCadence = diff === 'hard' ? 5 : diff === 'medium' ? 11 : 20;
    const blockChance = diff === 'hard' ? 0.85 : diff === 'medium' ? 0.58 : 0.25;
    const aggression = diff === 'hard' ? 0.88 : diff === 'medium' ? 0.65 : 0.36;
    const specialRate = diff === 'hard' ? 0.72 : diff === 'medium' ? 0.48 : 0.22;
    const comboRate = diff === 'hard' ? 0.86 : diff === 'medium' ? 0.55 : 0.2;

    const dx = opp.x - ai.x;
    const absDx = Math.abs(dx);
    const dirToOpp: -1 | 1 = dx >= 0 ? 1 : -1;

    const oppAttacking =
      opp.state === 'PUNCH' ||
      opp.state === 'HEAVY_PUNCH' ||
      opp.state === 'LOW_SLASH' ||
      opp.state === 'KICK' ||
      opp.state === 'HEAVY_KICK' ||
      opp.state === 'LOW_KICK' ||
      opp.state === 'COMBO_STRIKE' ||
      opp.state === 'UPPERCUT' ||
      opp.state === 'SWEEP' ||
      opp.state === 'AIR_PUNCH' ||
      opp.state === 'AIR_KICK' ||
      opp.state === 'CHARGE_SLASH' ||
      opp.state === 'SPIN_SLASH' ||
      opp.state === 'DRAGON_FIST' ||
      opp.state === 'SPARTAN_RUSH' ||
      opp.state === 'GROUND_SLAM' ||
      opp.state === 'SPARTAN_ROAR' ||
      opp.state.startsWith('RATAO_') ||
      opp.state.startsWith('LUCARIO_') ||
      opp.state.startsWith('JOTARO_') ||
      opp.state.startsWith('BARBIE_') ||
      opp.state.startsWith('ZE_GOTINHA_') ||
      opp.state.startsWith('GHOSTFACE_') ||
      opp.state.startsWith('ARROGANTE_') ||
      opp.state.startsWith('XANDYNHO_');

    const incomingProj = this.projectiles.find((p) => {
      if (p.ownerIndex === ai.playerIndex) return false;
      const px = opp.x >= ai.x ? p.x - ai.x : ai.x - p.x;
      return px > 0 && px < 260 && Math.sign(p.vx || p.dir) === Math.sign(ai.x - p.x);
    });

    const isAirborne = ai.y < GROUND_Y - 2;

    // Air attack while jumping toward opponent
    if (isAirborne) {
      if (brain.jumpHoldTimer > 0) {
        held.up = true;
        brain.jumpHoldTimer--;
      }
      if (dirToOpp === 1) held.right = true;
      else held.left = true;
      if (
        ai.state === 'JUMP' &&
        absDx < 150 &&
        ai.vy > -2 &&
        Math.random() < (diff === 'hard' ? 0.4 : 0.25)
      ) {
        if (Math.random() < 0.5) held.punch = true;
        else held.kick = true;
      }
      return this.buildAiInputFromHeld(held);
    }

    // Active dash double-tap burst helper
    if (brain.dashTapFrames > 0) {
      brain.dashTapFrames--;
      // Pulse tap on frames 3 and 1 so updateFighter detects double-tap
      const activeTap = brain.dashTapFrames === 3 || brain.dashTapFrames === 1;
      if (activeTap) {
        if (brain.dashDir === 1) held.right = true;
        else if (brain.dashDir === -1) held.left = true;
      }
      return this.buildAiInputFromHeld(held);
    }

    // Combo chain follow-up on hit
    const hasLightChain =
      ai.id === 'mc_ratao' || ai.id === 'lucario' || ai.id === 'jotaro' || ai.id === 'barbie' || ai.id === 'ze_gotinha' || ai.id === 'ghostface' || ai.id === 'arrogante' || ai.id === 'xandynho';
    if (
      ai.attackHitRegistered &&
      (ai.state === 'PUNCH' || ai.state === 'LOW_SLASH' || ai.state === 'COMBO_STRIKE') &&
      brain.comboQueue > 0 &&
      !brain.prevHeld.punch &&
      !brain.prevHeld.kick
    ) {
      brain.comboQueue--;
      if (brain.comboQueue === 0 && ai.specialCooldown === 0 && Math.random() < specialRate) {
        const wantPower2 = hasLightChain && Math.random() < 0.45;
        const moveCheck = this.resolveSpecialMove(ai, {
          left: dirToOpp === -1,
          right: dirToOpp === 1,
          up: false,
          down: false,
          block: false,
          power2JustPressed: wantPower2,
        });
        if (ai.energy >= moveCheck.cost) {
          if (wantPower2) held.power2 = true;
          else held.special = true;
          if (dirToOpp === 1) held.right = true;
          else held.left = true;
        } else {
          held.kick = true;
        }
      } else if (hasLightChain && ai.state !== 'COMBO_STRIKE') {
        held.punch = true;
      } else {
        held.kick = true;
      }
      return this.buildAiInputFromHeld(held);
    }

    // Consume queued single attack cleanly on this frame
    if (brain.attackQueued) {
      const kind = brain.attackQueued;
      brain.attackQueued = null;
      if (brain.attackDir === 1) held.right = true;
      else if (brain.attackDir === -1) held.left = true;
      if (brain.attackDown) held.down = true;
      if (brain.attackUp) held.up = true;
      if (brain.attackBlock) held.block = true;

      if (kind === 'punch') held.punch = true;
      else if (kind === 'kick') held.kick = true;
      else if (kind === 'uppercut') {
        held.down = true;
        held.punch = true;
      } else if (kind === 'sweep') {
        held.down = true;
        held.kick = true;
      } else if (kind === 'special') held.special = true;
      else if (kind === 'power2') held.power2 = true;
      else if (kind === 'dodge') held.dodge = true;

      return this.buildAiInputFromHeld(held);
    }

    // Immediate reactive defense check
    if (brain.decisionTimer <= 0) {
      brain.decisionTimer = Math.max(
        3,
        reactionCadence + Math.floor(Math.random() * (diff === 'hard' ? 4 : 8))
      );

      // 1. Incoming projectile reaction
      if (incomingProj) {
        const roll = Math.random();
        if (roll < blockChance * 0.55) {
          brain.mode = 'block_stand';
          brain.actionTimer = 18;
        } else if (roll < blockChance * 0.85 && ai.dodgeCooldown === 0) {
          brain.attackQueued = 'dodge';
          brain.attackDir = dirToOpp;
          brain.attackDown = false;
          brain.attackUp = false;
          brain.attackBlock = false;
        } else if (roll < blockChance) {
          brain.mode = 'jump_in';
          brain.jumpHoldTimer = 14;
          brain.actionTimer = 10;
        }
      } else if (oppAttacking && absDx < 155 && Math.random() < blockChance) {
        // 2. Block close incoming attack (low block vs sweep/low attacks)
        const isLow =
          opp.state === 'SWEEP' || opp.state === 'LOW_SLASH' || opp.state === 'LOW_KICK';
        brain.mode = isLow ? 'block_crouch' : 'block_stand';
        brain.actionTimer = 14 + Math.floor(Math.random() * 8);
      } else if (opp.y < GROUND_Y - 30 && absDx < 145 && Math.random() < aggression) {
        // 3. Anti-air Uppercut!
        brain.attackQueued = 'uppercut';
        brain.attackDir = 0;
        brain.attackDown = true;
        brain.attackUp = false;
        brain.attackBlock = false;
        brain.actionTimer = 8;
      } else if (absDx <= 112) {
        // 4. Close-range offense & mixups
        if (Math.random() < aggression) {
          const r = Math.random();
          const closeWantPower2 =
            (ai.id === 'mc_ratao' && ai.energy >= 50) ||
            ((ai.id === 'lucario' || ai.id === 'jotaro' || ai.id === 'barbie' || ai.id === 'ze_gotinha' || ai.id === 'ghostface' || ai.id === 'arrogante' || ai.id === 'xandynho') &&
              Math.random() < 0.48);
          const closeDir =
            ai.id === 'mc_ratao' && ai.energy < 30 ? 0 : Math.random() < 0.65 ? dirToOpp : 0;
          const closeDown = !closeWantPower2 && Math.random() < 0.35;
          const closeMove = this.resolveSpecialMove(ai, {
            left: closeDir === -1,
            right: closeDir === 1,
            up: false,
            down: closeDown,
            block: false,
            power2JustPressed: closeWantPower2,
          });
          const canCloseSpecial = ai.specialCooldown === 0 && ai.energy >= closeMove.cost;

          if (r < 0.42) {
            brain.attackQueued = 'punch';
            brain.attackDir = hasLightChain && Math.random() < 0.35 ? dirToOpp : 0;
            brain.attackDown = false;
            brain.attackUp = false;
            brain.attackBlock = false;
            brain.comboQueue = Math.random() < comboRate ? (diff === 'hard' ? 3 : 2) : 0;
          } else if (r < 0.65) {
            brain.attackQueued = Math.random() < 0.45 ? 'sweep' : 'kick';
            brain.attackDir = hasLightChain && Math.random() < 0.35 ? dirToOpp : 0;
            brain.attackDown = brain.attackQueued === 'sweep';
            brain.attackUp = false;
            brain.attackBlock = false;
          } else if (r < 0.82 && canCloseSpecial && Math.random() < specialRate) {
            // Close-range special
            brain.attackQueued = closeWantPower2 ? 'power2' : 'special';
            brain.attackDir = closeDir;
            brain.attackDown = closeDown;
            brain.attackUp = false;
            brain.attackBlock = false;
          } else if (ai.dodgeCooldown === 0 && Math.random() < 0.5) {
            brain.attackQueued = 'dodge';
            brain.attackDir = (-dirToOpp) as -1 | 1;
            brain.attackDown = false;
            brain.attackUp = false;
            brain.attackBlock = false;
          } else {
            brain.mode = 'retreat';
            brain.actionTimer = 14;
          }
        } else {
          brain.mode = Math.random() < 0.5 ? 'block_stand' : 'retreat';
          brain.actionTimer = 14;
        }
      } else if (absDx <= 265) {
        // 5. Mid-range spacing, rush specials, dashes & jump-ins
        const r = Math.random();
        const midWantPower2 =
          (ai.id === 'lucario' || ai.id === 'jotaro' || ai.id === 'barbie' || ai.id === 'ze_gotinha' || ai.id === 'ghostface' || ai.id === 'arrogante' || ai.id === 'xandynho') &&
          Math.random() < 0.4;
        const midMove = this.resolveSpecialMove(ai, {
          left: dirToOpp === -1,
          right: dirToOpp === 1,
          up: false,
          down: false,
          block: false,
          power2JustPressed: midWantPower2,
        });
        const canMidSpecial = ai.specialCooldown === 0 && ai.energy >= midMove.cost;

        if (r < aggression * 0.48 && canMidSpecial && Math.random() < specialRate) {
          brain.attackQueued = midWantPower2 ? 'power2' : 'special';
          brain.attackDir = dirToOpp;
          brain.attackDown = false;
          brain.attackUp = false;
          brain.attackBlock = false;
        } else if (r < 0.72) {
          if (diff !== 'easy' && Math.random() < 0.42) {
            brain.dashTapFrames = 4;
            brain.dashDir = dirToOpp;
          } else {
            brain.mode = 'approach';
            brain.actionTimer = 18;
          }
        } else if (r < 0.88 && Math.random() < aggression) {
          brain.mode = 'jump_in';
          brain.jumpHoldTimer = Math.random() < 0.4 ? 4 : 14;
          brain.actionTimer = 8;
        } else {
          brain.mode = 'retreat';
          brain.actionTimer = 14;
        }
      } else {
        // 6. Far range: projectile pressure, teleport, or dash close
        const r = Math.random();
        const farWantPower2 = ai.id === 'mc_ratao' && ai.energy >= 40 && Math.random() < 0.35;
        const farDir =
          ai.id === 'goku'
            ? ((-dirToOpp) as -1 | 1)
            : ai.id === 'mc_ratao' && ai.energy >= 25 && Math.random() < 0.28
              ? ((-dirToOpp) as -1 | 1)
              : (0 as const);
        const farDown = ai.id === 'goku' || (ai.id === 'mc_ratao' && farWantPower2);
        const farMove = this.resolveSpecialMove(ai, {
          left: farDir === -1,
          right: farDir === 1,
          up: false,
          down: farDown,
          block: false,
          power2JustPressed: farWantPower2,
        });
        const canFarSpecial = ai.specialCooldown === 0 && ai.energy >= farMove.cost;

        if (canFarSpecial && r < specialRate * 0.72) {
          brain.attackQueued = farWantPower2 ? 'power2' : 'special';
          brain.attackDir = farDir;
          brain.attackDown = farDown;
          brain.attackUp = false;
          brain.attackBlock = false;
        } else if (diff !== 'easy' && r < 0.85) {
          brain.dashTapFrames = 4;
          brain.dashDir = dirToOpp;
        } else {
          brain.mode = 'approach';
          brain.actionTimer = 24;
        }
      }
    } else {
      brain.decisionTimer--;
    }

    if (brain.actionTimer > 0) {
      brain.actionTimer--;
    } else if (brain.mode !== 'approach') {
      brain.mode = absDx > 140 ? 'approach' : 'neutral';
    }

    if (brain.mode === 'block_stand') {
      held.block = true;
    } else if (brain.mode === 'block_crouch') {
      held.block = true;
      held.down = true;
    } else if (brain.mode === 'approach') {
      if (absDx > 82) {
        if (dirToOpp === 1) held.right = true;
        else held.left = true;
      }
    } else if (brain.mode === 'retreat') {
      if (absDx < 280) {
        if (dirToOpp === 1) held.left = true;
        else held.right = true;
      }
    } else if (brain.mode === 'jump_in') {
      held.up = true;
      if (dirToOpp === 1) held.right = true;
      else held.left = true;
      brain.mode = 'approach';
    }

    return this.buildAiInputFromHeld(held);
  }

  private emitSnapshot(): void {
    if (!this.onSnapshot) return;
    this.onSnapshot({
      phase: this.phase,
      roundNumber: this.roundNumber,
      timerSeconds: Math.max(0, Math.ceil(this.timerFrames / 60)),
      winnerIndex: this.winnerIndex,
      fatalityTriggered: this.fatalityTriggered,
      announcement: this.announcement,
      p1Wins: this.p1.wins,
      p2Wins: this.p2.wins,
      p1Hp: this.p1.hp,
      p2Hp: this.p2.hp,
      p1Energy: Math.round(this.p1.energy),
      p2Energy: Math.round(this.p2.energy),
      p1FighterId: this.p1FighterId,
      p2FighterId: this.p2FighterId,
      stageId: this.getActiveStage(),
      stageSelection: this.stageSelection,
      gameMode: this.gameMode,
      aiDifficulty: this.aiDifficulty,
      muted: this.audio.muted,
    });
  }
}
