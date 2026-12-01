export type FighterId =
  | 'kazan'
  | 'subzerox'
  | 'goku'
  | 'kratos'
  | 'mc_ratao'
  | 'lucario'
  | 'jotaro'
  | 'barbie'
  | 'ze_gotinha'
  | 'ghostface'
  | 'arrogante'
  | 'xandynho';

export type GameMode = 'vs_ai' | 'vs_p2';

export type AiDifficulty = 'easy' | 'medium' | 'hard';

export type StageId = 'dragon_temple' | 'cairo_sanctuary' | 'tenkaichi_arena';

export type StageSelection = StageId | 'auto';

export type FighterState =
  | 'IDLE'
  | 'WALK_FWD'
  | 'WALK_BACK'
  | 'DASH_FWD'
  | 'DASH_BACK'
  | 'DODGE_FWD'
  | 'DODGE_BACK'
  | 'CROUCH'
  | 'JUMP'
  | 'BLOCK_STAND'
  | 'BLOCK_CROUCH'
  | 'PUNCH'
  | 'HEAVY_PUNCH'
  | 'KICK'
  | 'HEAVY_KICK'
  | 'LOW_KICK'
  | 'LOW_SLASH'
  | 'COMBO_STRIKE'
  | 'AIR_PUNCH'
  | 'AIR_KICK'
  | 'UPPERCUT'
  | 'SWEEP'
  | 'SPECIAL'
  | 'CHARGE_SLASH'
  | 'SPIN_SLASH'
  | 'KAMEHAMEHA'
  | 'DRAGON_FIST'
  | 'SPARTAN_RUSH'
  | 'GROUND_SLAM'
  | 'SPARTAN_ROAR'
  | 'RATAO_KAMEHAMEHA'
  | 'RATAO_FURACAO'
  | 'RATAO_TELEPORTE'
  | 'RATAO_BOLA_ENERGIA'
  | 'RATAO_CHUTE_RELAMPAGO'
  | 'RATAO_AURA'
  | 'RATAO_COMBO_SUPREMO'
  | 'RATAO_FANTASMA'
  | 'RATAO_EXPLOSAO'
  | 'RATAO_CHUVA'
  | 'LUCARIO_AURA_DASH'
  | 'LUCARIO_AURA_PULSE'
  | 'LUCARIO_SUPER'
  | 'JOTARO_ORA_RUSH'
  | 'JOTARO_STAR_SLAM'
  | 'JOTARO_TIME_STOP'
  | 'BARBIE_STAR_DASH'
  | 'BARBIE_HEART_PULSE'
  | 'BARBIE_SUPER'
  | 'ZE_GOTINHA_SHIELD_DASH'
  | 'ZE_GOTINHA_SUS_PULSE'
  | 'ZE_GOTINHA_SUPER'
  | 'GHOSTFACE_SHADOW_LUNGE'
  | 'GHOSTFACE_CRIMSON_SLASH'
  | 'GHOSTFACE_SUPER'
  | 'ARROGANTE_CROWN_DASH'
  | 'ARROGANTE_SLIDE_SHOT'
  | 'ARROGANTE_SUPER'
  | 'XANDYNHO_KEYTAR_RUSH'
  | 'XANDYNHO_BASS_DROP'
  | 'XANDYNHO_SUPER'
  | 'HITSTUN'
  | 'LAUNCHED'
  | 'KNOCKDOWN'
  | 'GROUNDED'
  | 'WAKEUP'
  | 'FROZEN'
  | 'STUN_PULLED'
  | 'DIZZY'
  | 'VICTORY'
  | 'FATALITY_EXEC'
  | 'FATALITY_VICTIM'
  | 'DEFEATED';

export type AttackHeight = 'high' | 'mid' | 'low' | 'overhead';

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface AttackSpec {
  startup: number;
  active: number;
  recovery: number;
  damage: number;
  chipDamage: number;
  hitstun: number;
  blockstun: number;
  hitstop: number;
  pushback: number;
  shake: number;
  height: AttackHeight;
  launches?: boolean;
  knockdown?: boolean;
}

export interface Afterimage {
  x: number;
  y: number;
  facing: 1 | -1;
  state: FighterState;
  stateFrame: number;
  alpha: number;
  color: string;
}

export interface Fighter {
  playerIndex: 1 | 2;
  id: FighterId;
  name: string;
  title: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  hp: number;
  maxHp: number;
  trailHp: number;
  energy: number;
  maxEnergy: number;
  wins: number;
  state: FighterState;
  stateFrame: number;
  attackHitRegistered: boolean;
  hitFlashTimer: number;
  invulnTimer: number;
  specialCooldown: number;
  dodgeCooldown: number;
  auraBuffTimer: number;
  landingTimer: number;
  comboStep: number;
  frozenTimer: number;
  pulledTargetX: number;
  afterimages: Afterimage[];
  // Simple cloth physics for ninja headband tails
  bandPoints: Array<{ x: number; y: number }>;
  // Input buffer for Fatality simultaneous press
  lastPunchPressFrame: number;
  lastKickPressFrame: number;
  comboCount: number;
  comboDisplayTimer: number;
  // Movement: Dash, Wavedash, Hop & Fluidity tracking
  lastLeftTapFrame: number;
  lastRightTapFrame: number;
  lastBlockCancelFrame: number;
  wavedashChain: number;
  jumpHeldFrames: number;
  isHop: boolean;
  landingSquash: number;
  bufferedAction: {
    kind:
      | 'PUNCH'
      | 'HEAVY_PUNCH'
      | 'KICK'
      | 'HEAVY_KICK'
      | 'UPPERCUT'
      | 'SWEEP'
      | 'SPECIAL'
      | 'POWER2'
      | 'DODGE'
      | 'JUMP'
      | 'DASH_LEFT'
      | 'DASH_RIGHT';
    expiresTick: number;
  } | null;
  lastHitHeight?: AttackHeight;
  // Fatality animation tracking
  fatalityPhase: number;
  shattered: boolean;
}

export interface Projectile {
  id: number;
  ownerIndex: 1 | 2;
  type:
    | 'harpoon'
    | 'iceorb'
    | 'ki_blast'
    | 'kamehameha_beam'
    | 'chain_spear'
    | 'ratao_orb'
    | 'ratao_beam'
    | 'ratao_tornado'
    | 'ratao_ghost'
    | 'ratao_rain_head'
    | 'aura_sphere'
    | 'ora_blast'
    | 'pink_star_blast'
    | 'ze_gotinha_blast'
    | 'ghostface_knife'
    | 'arrogante_ball'
    | 'xandynho_note_wave';
  x: number;
  y: number;
  originX: number;
  originY: number;
  vx: number;
  vy?: number;
  dir: 1 | -1;
  radius: number;
  life: number;
  returning: boolean;
  hooked: boolean;
  active: boolean;
  hitCount?: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
  gravity: number;
  kind: 'spark' | 'blood' | 'fire' | 'ice' | 'ember' | 'shard' | 'ring' | 'smoke' | 'note';
  rotation: number;
  vRot: number;
}

export interface BloodDecal {
  x: number;
  y: number;
  rx: number;
  ry: number;
  alpha: number;
}

export type MatchPhase =
  | 'TITLE'
  | 'ROUND_INTRO'
  | 'FIGHTING'
  | 'ROUND_OVER'
  | 'FINISH_HIM'
  | 'FATALITY'
  | 'MATCH_OVER';

export interface PlayerInput {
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
  // Edge-triggered presses for current frame
  leftJustPressed: boolean;
  rightJustPressed: boolean;
  blockJustPressed: boolean;
  punchJustPressed: boolean;
  kickJustPressed: boolean;
  upJustPressed: boolean;
  specialJustPressed: boolean;
  power2JustPressed: boolean;
  dodgeJustPressed: boolean;
}

export interface PlayerKeyBindings {
  left: string;
  right: string;
  up: string;
  down: string;
  punch: string;
  kick: string;
  block: string;
  special: string;
  power2: string;
  dodge: string;
}

export interface KeyBindingsConfig {
  p1: PlayerKeyBindings;
  p2: PlayerKeyBindings;
}

export interface GameSnapshot {
  phase: MatchPhase;
  roundNumber: number;
  timerSeconds: number;
  winnerIndex: 1 | 2 | null;
  fatalityTriggered: boolean;
  announcement: string;
  p1Wins: number;
  p2Wins: number;
  p1Hp: number;
  p2Hp: number;
  p1Energy: number;
  p2Energy: number;
  p1FighterId: FighterId;
  p2FighterId: FighterId;
  stageId: StageId;
  stageSelection: StageSelection;
  gameMode: GameMode;
  aiDifficulty: AiDifficulty;
  muted: boolean;
}

