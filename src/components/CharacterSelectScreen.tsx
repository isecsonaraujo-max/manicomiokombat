import { useEffect, useMemo, useRef, useState } from 'react';
import { Lock, Shuffle } from 'lucide-react';
import cavernBackdrop from '../assets/images/dopamina_cavern_backdrop_1795526452763.jpg';
import dragonEmblem from '../assets/images/dopamina_dragon_emblem_1795526453980.jpg';
import { STAGES } from '../game/arena';
import { FightingGameEngine } from '../game/engine';
import { AiDifficulty, FighterId, GameMode, StageId, StageSelection } from '../game/types';

interface CharacterSelectScreenProps {
  engine: FightingGameEngine | null;
  gameMode: GameMode;
  aiDifficulty: AiDifficulty;
  initialP1: FighterId;
  initialP2: FighterId;
  initialStageSelection: StageSelection;
  onChangeDifficulty: (diff: AiDifficulty) => void;
  onBackToHome: () => void;
  onStartMatch: (p1: FighterId, p2: FighterId, stageSelection: StageSelection) => void;
}

type RosterAccent =
  | 'fire'
  | 'ice'
  | 'ki'
  | 'crimson'
  | 'rat'
  | 'aura'
  | 'stand'
  | 'pink'
  | 'sus'
  | 'blood'
  | 'brazil'
  | 'synth'
  | 'locked';

interface RosterSlot {
  index: number;
  fighterId: FighterId | null;
  name: string;
  subtitle: string;
  accent: RosterAccent;
  silhouetteVariant: number;
}

const ROSTER_ENTRIES: Array<{
  fighterId: FighterId;
  name: string;
  subtitle: string;
  accent: RosterAccent;
}> = [
  { fighterId: 'kazan', name: 'SCORPION', subtitle: 'Ninja do Fogo', accent: 'fire' },
  { fighterId: 'subzerox', name: 'SUB-ZERO', subtitle: 'Ninja do Gelo', accent: 'ice' },
  { fighterId: 'goku', name: 'GOKU', subtitle: 'Guerreiro Saiyajin', accent: 'ki' },
  { fighterId: 'kratos', name: 'KRATOS', subtitle: 'Fantasma de Esparta', accent: 'crimson' },
  { fighterId: 'mc_ratao', name: 'MC RATÃO', subtitle: 'Rei do Beco', accent: 'rat' },
  { fighterId: 'lucario', name: 'LUCARIO', subtitle: 'Guardião da Aura', accent: 'aura' },
  { fighterId: 'jotaro', name: 'JOTARO', subtitle: 'Estrela de Platina', accent: 'stand' },
  { fighterId: 'barbie', name: 'BARBIE', subtitle: 'Poder Rosa', accent: 'pink' },
  { fighterId: 'ze_gotinha', name: 'ZÉ GOTINHA', subtitle: 'Guardião do SUS', accent: 'sus' },
  { fighterId: 'ghostface', name: 'GHOST FACE', subtitle: 'Lâmina da Noite', accent: 'blood' },
  { fighterId: 'arrogante', name: 'ARROGANTE', subtitle: 'Camisa 10', accent: 'brazil' },
  { fighterId: 'xandynho', name: 'XANDYNHO', subtitle: 'Mestre do Teclado', accent: 'synth' },
];

const ROSTER_SLOTS: RosterSlot[] = Array.from({ length: 24 }, (_, index) => {
  const entry = ROSTER_ENTRIES[index];
  if (entry) {
    return {
      index,
      fighterId: entry.fighterId,
      name: entry.name,
      subtitle: entry.subtitle,
      accent: entry.accent,
      silhouetteVariant: index % 4,
    };
  }
  return {
    index,
    fighterId: null,
    name: 'BLOQUEADO',
    subtitle: 'Em breve',
    accent: 'locked',
    silhouetteVariant: index % 4,
  };
});

const PLAYABLE_IDS: FighterId[] = ROSTER_ENTRIES.map((e) => e.fighterId);

const FIGHTER_SLOT_INDEX: Record<FighterId, number> = ROSTER_ENTRIES.reduce(
  (acc, entry, idx) => {
    acc[entry.fighterId] = idx;
    return acc;
  },
  {} as Record<FighterId, number>
);

const FIGHTER_LABELS: Record<FighterId, string> = ROSTER_ENTRIES.reduce(
  (acc, entry) => {
    acc[entry.fighterId] = entry.name;
    return acc;
  },
  {} as Record<FighterId, string>
);

const FIGHTER_STATS: Record<FighterId, { force: number; speed: number; defense: number }> = {
  kazan: { force: 84, speed: 82, defense: 78 },
  subzerox: { force: 82, speed: 80, defense: 84 },
  goku: { force: 90, speed: 92, defense: 78 },
  kratos: { force: 94, speed: 76, defense: 88 },
  mc_ratao: { force: 85, speed: 86, defense: 77 },
  lucario: { force: 82, speed: 91, defense: 79 },
  jotaro: { force: 91, speed: 84, defense: 83 },
  barbie: { force: 76, speed: 94, defense: 78 },
  ze_gotinha: { force: 80, speed: 83, defense: 89 },
  ghostface: { force: 84, speed: 90, defense: 74 },
  arrogante: { force: 82, speed: 93, defense: 76 },
  xandynho: { force: 84, speed: 88, defense: 79 },
};

const ACCENT_BORDER_CLASS: Record<RosterAccent, string> = {
  fire: 'border-orange-500/50 hover:border-orange-400',
  ice: 'border-sky-500/50 hover:border-sky-400',
  ki: 'border-orange-400/55 hover:border-cyan-300',
  crimson: 'border-red-500/60 hover:border-orange-400',
  rat: 'border-purple-500/60 hover:border-amber-400',
  aura: 'border-blue-500/60 hover:border-cyan-300',
  stand: 'border-violet-500/65 hover:border-amber-300',
  pink: 'border-pink-500/65 hover:border-pink-300',
  sus: 'border-sky-400/70 hover:border-cyan-200',
  blood: 'border-red-600/75 hover:border-rose-400',
  brazil: 'border-yellow-400/75 hover:border-emerald-300',
  synth: 'border-cyan-400/75 hover:border-violet-300',
  locked: 'border-stone-700/75 hover:border-orange-500/75',
};

const ACCENT_GLOW_BG: Record<RosterAccent, string> = {
  fire: 'radial-gradient(circle at 50% 65%, rgba(249,115,22,0.38), transparent 75%)',
  ice: 'radial-gradient(circle at 50% 65%, rgba(56,189,248,0.38), transparent 75%)',
  ki: 'radial-gradient(circle at 50% 65%, rgba(56,189,248,0.4), rgba(251,146,60,0.22) 55%, transparent 78%)',
  crimson: 'radial-gradient(circle at 50% 65%, rgba(220,38,38,0.44), rgba(249,115,22,0.2) 55%, transparent 78%)',
  rat: 'radial-gradient(circle at 50% 65%, rgba(168,85,247,0.45), rgba(250,204,21,0.22) 55%, transparent 78%)',
  aura: 'radial-gradient(circle at 50% 65%, rgba(37,99,235,0.45), rgba(56,189,248,0.24) 55%, transparent 78%)',
  stand: 'radial-gradient(circle at 50% 65%, rgba(139,92,246,0.45), rgba(250,204,21,0.22) 55%, transparent 78%)',
  pink: 'radial-gradient(circle at 50% 65%, rgba(236,72,153,0.45), rgba(244,114,182,0.22) 55%, transparent 78%)',
  sus: 'radial-gradient(circle at 50% 65%, rgba(56,189,248,0.48), rgba(224,242,254,0.22) 55%, transparent 78%)',
  blood: 'radial-gradient(circle at 50% 65%, rgba(220,38,38,0.48), rgba(15,23,42,0.45) 58%, transparent 80%)',
  brazil: 'radial-gradient(circle at 50% 65%, rgba(250,204,21,0.46), rgba(34,197,94,0.28) 55%, transparent 78%)',
  synth: 'radial-gradient(circle at 50% 65%, rgba(56,189,248,0.48), rgba(168,85,247,0.28) 55%, transparent 78%)',
  locked: 'radial-gradient(circle at 50% 65%, rgba(100,116,139,0.2), transparent 75%)',
};

const DIFFICULTY_OPTIONS: Array<{ id: AiDifficulty; label: string }> = [
  { id: 'easy', label: 'Fácil' },
  { id: 'medium', label: 'Médio' },
  { id: 'hard', label: 'Difícil' },
];

const STAGE_OPTIONS: Array<{
  id: StageSelection;
  label: string;
  thumbUrl?: string;
}> = [
  { id: 'auto', label: 'AUTO' },
  {
    id: 'dragon_temple',
    label: 'TEMPLO DRAGÃO',
    thumbUrl: '/assets/aistudio/Gemini_Generated_Image_ux3a67ux3a67ux3a_b8bde9e5.jpeg',
  },
  {
    id: 'cairo_sanctuary',
    label: 'CAIRO',
    thumbUrl: '/assets/aistudio/Gemini_Generated_Image_6d6yav6d6yav6d6y_207862ed.jpeg',
  },
  {
    id: 'tenkaichi_arena',
    label: 'TORNEIO',
    thumbUrl: '/assets/aistudio/Gemini_Generated_Image_dr9m2dr9m2dr9m2d_fd4d74f0.jpeg',
  },
];

function LockedWarriorSilhouette({ variant }: { variant: number }) {
  // Subtle silhouette variations so the 22 dark slots look like shrouded tournament fighters
  const hoodWidth = variant % 2 === 0 ? 18 : 22;
  const shoulderSpan = variant === 1 ? 42 : variant === 2 ? 36 : 40;
  return (
    <svg
      viewBox="0 0 80 80"
      className="h-full w-full opacity-70"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`sil-${variant}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#1e2430" />
          <stop offset="100%" stopColor="#07080c" />
        </linearGradient>
      </defs>
      {/* Head / Hood */}
      <path
        d={`M40 14 C${40 - hoodWidth * 0.55} 14 ${40 - hoodWidth * 0.7} 26 ${40 - hoodWidth * 0.5} 34 L${40 + hoodWidth * 0.5} 34 C${40 + hoodWidth * 0.7} 26 ${40 + hoodWidth * 0.55} 14 40 14 Z`}
        fill={`url(#sil-${variant})`}
      />
      {/* Shoulders / Armor Torso */}
      <path
        d={`M${40 - shoulderSpan * 0.55} 74 L${40 - shoulderSpan * 0.45} 44 C${40 - shoulderSpan * 0.35} 36 ${40 + shoulderSpan * 0.35} 36 ${40 + shoulderSpan * 0.45} 44 L${40 + shoulderSpan * 0.55} 74 Z`}
        fill={`url(#sil-${variant})`}
      />
    </svg>
  );
}

function FighterPortraitCanvas({
  engine,
  fighterId,
  facing,
  animated = false,
  className,
}: {
  engine: FightingGameEngine | null;
  fighterId: FighterId;
  facing: 1 | -1;
  animated?: boolean;
  className?: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    let rafId = 0;
    let cancelled = false;
    const startMs = performance.now();

    const draw = (now: number) => {
      if (cancelled) return;
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const animTick = animated ? ((now - startMs) / 1000) * 60 : 0;
      const frame = engine?.getFighterPreviewFrame(fighterId, animTick) ?? null;
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      if (!frame) {
        rafId = requestAnimationFrame(draw);
        return;
      }

      const padding = 10;
      const maxW = canvas.width - padding * 2;
      const maxH = canvas.height - padding * 2;
      const scale = Math.min(maxW / frame.sw, maxH / frame.sh);
      const dw = frame.sw * scale;
      const dh = frame.sh * scale;

      ctx.save();
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.translate(canvas.width / 2, canvas.height - padding);
      ctx.scale(facing, 1);
      ctx.drawImage(
        frame.canvas,
        frame.sx,
        frame.sy,
        frame.sw,
        frame.sh,
        -dw / 2,
        -dh,
        dw,
        dh
      );
      ctx.restore();

      if (animated) {
        rafId = requestAnimationFrame(draw);
      }
    };

    rafId = requestAnimationFrame(draw);
    return () => {
      cancelled = true;
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [engine, fighterId, facing, animated]);

  return (
    <canvas
      ref={canvasRef}
      width={220}
      height={260}
      className={className}
    />
  );
}

function FighterStatBars({
  fighterId,
  accentColor,
}: {
  fighterId: FighterId;
  accentColor: 'orange' | 'sky';
}) {
  const stats = FIGHTER_STATS[fighterId];
  const barFill =
    accentColor === 'orange'
      ? 'bg-gradient-to-r from-amber-500 to-orange-400'
      : 'bg-gradient-to-r from-cyan-500 to-sky-300';

  const rows: Array<{ label: string; value: number }> = [
    { label: 'FORÇA', value: stats.force },
    { label: 'VELOC.', value: stats.speed },
    { label: 'RESIST.', value: stats.defense },
  ];

  return (
    <div className="mt-1 space-y-0.5 text-left">
      {rows.map((row) => (
        <div key={row.label} className="grid grid-cols-[44px_1fr_24px] items-center gap-1.5">
          <span className="text-[9px] font-bold tracking-wider text-stone-400">
            {row.label}
          </span>
          <div className="h-1.5 overflow-hidden border border-stone-700/80 bg-black/70">
            <div
              className={`h-full ${barFill} transition-all duration-200`}
              style={{ width: `${row.value}%` }}
            />
          </div>
          <span className="text-right font-mono text-[9px] font-bold text-stone-300">
            {row.value}
          </span>
        </div>
      ))}
    </div>
  );
}

export function CharacterSelectScreen({
  engine,
  gameMode,
  aiDifficulty,
  initialP1,
  initialP2,
  initialStageSelection,
  onChangeDifficulty,
  onBackToHome,
  onStartMatch,
}: CharacterSelectScreenProps) {
  const slotForId = (id: FighterId) => FIGHTER_SLOT_INDEX[id] ?? 1;
  const [p1Slot, setP1Slot] = useState<number>(slotForId(initialP1));
  const [p2Slot, setP2Slot] = useState<number>(slotForId(initialP2));
  const [p1Fighter, setP1Fighter] = useState<FighterId>(initialP1);
  const [p2Fighter, setP2Fighter] = useState<FighterId>(initialP2);
  const [p1Locked, setP1Locked] = useState<boolean>(false);
  const [p2Locked, setP2Locked] = useState<boolean>(false);
  const [p1Flash, setP1Flash] = useState<boolean>(false);
  const [p2Flash, setP2Flash] = useState<boolean>(false);
  const [activeMousePlayer, setActiveMousePlayer] = useState<1 | 2>(1);
  const [stageSelection, setStageSelection] = useState<StageSelection>(initialStageSelection);
  const [shakeSlot, setShakeSlot] = useState<number | null>(null);

  const triggerSelectFlash = (player: 1 | 2) => {
    if (player === 1) {
      setP1Flash(true);
      window.setTimeout(() => setP1Flash(false), 380);
    } else {
      setP2Flash(true);
      window.setTimeout(() => setP2Flash(false), 380);
    }
  };

  const stageLabel = useMemo(() => {
    if (stageSelection === 'auto') return 'Rotação Automática (3 Arenas)';
    return STAGES[stageSelection as StageId].label;
  }, [stageSelection]);

  const triggerLockedFeedback = (slotIndex: number) => {
    engine?.audio.unlock();
    engine?.audio.playMenuLocked();
    setShakeSlot(slotIndex);
    window.setTimeout(() => {
      setShakeSlot((curr) => (curr === slotIndex ? null : curr));
    }, 280);
  };

  const assignSlotForPlayer = (player: 1 | 2, slotIndex: number, confirm = false) => {
    const slot = ROSTER_SLOTS[slotIndex];
    if (!slot) return;
    engine?.audio.unlock();

    if (player === 1) {
      setP1Slot(slotIndex);
      if (slot.fighterId) {
        setP1Fighter(slot.fighterId);
        if (confirm) {
          setP1Locked((prev) => {
            if (!prev) triggerSelectFlash(1);
            return !prev;
          });
          engine?.audio.playMenuConfirm();
        } else {
          engine?.audio.playMenuMove();
        }
      } else if (confirm) {
        triggerLockedFeedback(slotIndex);
      } else {
        engine?.audio.playMenuMove();
      }
    } else {
      setP2Slot(slotIndex);
      if (slot.fighterId) {
        setP2Fighter(slot.fighterId);
        if (confirm) {
          setP2Locked((prev) => {
            if (!prev) triggerSelectFlash(2);
            return !prev;
          });
          engine?.audio.playMenuConfirm();
        } else {
          engine?.audio.playMenuMove();
        }
      } else if (confirm) {
        triggerLockedFeedback(slotIndex);
      } else {
        engine?.audio.playMenuMove();
      }
    }
  };

  const handleSlotClick = (slotIndex: number) => {
    const slot = ROSTER_SLOTS[slotIndex];
    if (!slot.fighterId) {
      triggerLockedFeedback(slotIndex);
      return;
    }

    engine?.audio.unlock();
    engine?.audio.playMenuConfirm();

    if (activeMousePlayer === 1) {
      setP1Slot(slotIndex);
      setP1Fighter(slot.fighterId);
      setP1Locked(true);
      triggerSelectFlash(1);
      if (!p2Locked) {
        setActiveMousePlayer(2);
      }
    } else {
      setP2Slot(slotIndex);
      setP2Fighter(slot.fighterId);
      setP2Locked(true);
      triggerSelectFlash(2);
    }
  };

  const handleBack = () => {
    engine?.audio.unlock();
    engine?.audio.playMenuMove();
    if (p2Locked) {
      setP2Locked(false);
      setActiveMousePlayer(2);
      return;
    }
    if (p1Locked) {
      setP1Locked(false);
      setActiveMousePlayer(1);
      return;
    }
    onBackToHome();
  };

  const handleRandomCpu = () => {
    const candidates = PLAYABLE_IDS.filter((id) => id !== p2Fighter);
    const chosen = candidates[Math.floor(Math.random() * candidates.length)] ?? 'subzerox';
    engine?.audio.unlock();
    engine?.audio.playMenuConfirm();
    setP2Fighter(chosen);
    setP2Slot(slotForId(chosen));
    setP2Locked(true);
    triggerSelectFlash(2);
  };

  const handleSelectLaunch = () => {
    engine?.audio.unlock();
    engine?.audio.playMenuConfirm();
    onStartMatch(p1Fighter, p2Fighter, stageSelection);
  };

  useEffect(() => {
    const moveCursor = (current: number, dx: number, dy: number) => {
      const col = current % 4;
      const row = Math.floor(current / 4);
      const nextCol = (col + dx + 4) % 4;
      const nextRow = (row + dy + 6) % 6;
      return nextRow * 4 + nextCol;
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const code = e.code;
      const handled = [
        'KeyW',
        'KeyA',
        'KeyS',
        'KeyD',
        'KeyF',
        'ArrowUp',
        'ArrowDown',
        'ArrowLeft',
        'ArrowRight',
        'KeyJ',
        'Enter',
        'Escape',
        'Backspace',
        'Digit1',
        'Digit2',
        'Digit3',
        'Digit4',
      ];
      if (!handled.includes(code)) return;
      e.preventDefault();

      // Player 1 cursor (WASD + F); in VS IA mode, once P1 locks, WASD + F selects CPU opponent
      if (!p1Locked) {
        if (code === 'KeyW') assignSlotForPlayer(1, moveCursor(p1Slot, 0, -1));
        if (code === 'KeyS') assignSlotForPlayer(1, moveCursor(p1Slot, 0, 1));
        if (code === 'KeyA') assignSlotForPlayer(1, moveCursor(p1Slot, -1, 0));
        if (code === 'KeyD') assignSlotForPlayer(1, moveCursor(p1Slot, 1, 0));
        if (code === 'KeyF') {
          assignSlotForPlayer(1, p1Slot, true);
          if (gameMode === 'vs_ai') setActiveMousePlayer(2);
        }
      } else if (gameMode === 'vs_ai' && !p2Locked) {
        if (code === 'KeyW') assignSlotForPlayer(2, moveCursor(p2Slot, 0, -1));
        if (code === 'KeyS') assignSlotForPlayer(2, moveCursor(p2Slot, 0, 1));
        if (code === 'KeyA') assignSlotForPlayer(2, moveCursor(p2Slot, -1, 0));
        if (code === 'KeyD') assignSlotForPlayer(2, moveCursor(p2Slot, 1, 0));
        if (code === 'KeyF') assignSlotForPlayer(2, p2Slot, true);
      } else if (code === 'KeyF') {
        assignSlotForPlayer(1, p1Slot, true);
      }

      // Player 2 / CPU cursor (Arrows + J)
      if (!p2Locked) {
        if (code === 'ArrowUp') assignSlotForPlayer(2, moveCursor(p2Slot, 0, -1));
        if (code === 'ArrowDown') assignSlotForPlayer(2, moveCursor(p2Slot, 0, 1));
        if (code === 'ArrowLeft') assignSlotForPlayer(2, moveCursor(p2Slot, -1, 0));
        if (code === 'ArrowRight') assignSlotForPlayer(2, moveCursor(p2Slot, 1, 0));
      }
      if (code === 'KeyJ') {
        assignSlotForPlayer(2, p2Slot, true);
      }

      // Stage quick-pick (1-4)
      if (code === 'Digit1') {
        engine?.audio.playMenuMove();
        setStageSelection('auto');
      }
      if (code === 'Digit2') {
        engine?.audio.playMenuMove();
        setStageSelection('dragon_temple');
      }
      if (code === 'Digit3') {
        engine?.audio.playMenuMove();
        setStageSelection('cairo_sanctuary');
      }
      if (code === 'Digit4') {
        engine?.audio.playMenuMove();
        setStageSelection('tenkaichi_arena');
      }

      if (code === 'Enter') {
        engine?.audio.unlock();
        engine?.audio.playMenuConfirm();
        onStartMatch(p1Fighter, p2Fighter, stageSelection);
      }

      if (code === 'Escape' || code === 'Backspace') {
        handleBack();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const fighterLabel = (id: FighterId) => FIGHTER_LABELS[id] ?? 'SUB-ZERO';
  const p1HoveredSlot = ROSTER_SLOTS[p1Slot];
  const p2HoveredSlot = ROSTER_SLOTS[p2Slot];
  const p1DisplayName = p1HoveredSlot.fighterId ? p1HoveredSlot.name : fighterLabel(p1Fighter);
  const p2DisplayName = p2HoveredSlot.fighterId ? p2HoveredSlot.name : fighterLabel(p2Fighter);

  return (
    <div
      className="absolute inset-0 flex flex-col justify-between overflow-hidden bg-[#06070a] text-slate-100 select-none"
      style={{ fontFamily: "'Rajdhani', sans-serif" }}
    >
      {/* Full-Bleed Dark Cavern Backdrop */}
      <img
        src={cavernBackdrop}
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-55"
      />
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 24%, rgba(234,88,12,0.14) 0%, rgba(7,9,14,0.58) 52%, rgba(4,5,8,0.92) 100%)',
        }}
      />

      {/* Flanking Hanging Iron Chains */}
      <svg
        viewBox="0 0 60 320"
        className="pointer-events-none absolute left-[24%] top-0 hidden h-[44%] w-6 opacity-55 lg:block"
        aria-hidden="true"
      >
        {Array.from({ length: 12 }, (_, i) => (
          <g key={i} transform={`translate(30, ${i * 26 + 8})`}>
            <rect
              x="-6"
              y="-10"
              width="12"
              height="20"
              rx="5"
              fill="none"
              stroke="#3b414d"
              strokeWidth="4"
            />
            <line x1="0" y1="6" x2="0" y2="20" stroke="#1f242d" strokeWidth="3.5" />
          </g>
        ))}
      </svg>
      <svg
        viewBox="0 0 60 320"
        className="pointer-events-none absolute right-[24%] top-0 hidden h-[44%] w-6 opacity-55 lg:block"
        aria-hidden="true"
      >
        {Array.from({ length: 12 }, (_, i) => (
          <g key={i} transform={`translate(30, ${i * 26 + 8})`}>
            <rect
              x="-6"
              y="-10"
              width="12"
              height="20"
              rx="5"
              fill="none"
              stroke="#3b414d"
              strokeWidth="4"
            />
            <line x1="0" y1="6" x2="0" y2="20" stroke="#1f242d" strokeWidth="3.5" />
          </g>
        ))}
      </svg>

      {/* Top Center Dragon Emblem & Chiseled DOPAMINA Crest */}
      <header className="relative z-10 flex items-center justify-center pt-1.5 sm:pt-2.5">
        <div className="flex items-center gap-3 sm:gap-5">
          {/* Left Stone Dragon Wing Bracket */}
          <div className="hidden h-[2px] w-16 bg-gradient-to-r from-transparent via-amber-500/70 to-amber-400 sm:block" />

          <div className="relative flex items-center gap-2.5 border-b border-amber-500/35 px-3 pb-1">
            <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-full border-2 border-amber-500/75 bg-black shadow-[0_0_22px_rgba(249,115,22,0.55)] sm:h-14 sm:w-14">
              <img
                src={dragonEmblem}
                alt="Emblema Manicômio Kombat"
                className="h-full w-full scale-110 object-cover mix-blend-screen"
              />
            </div>

            <div className="text-center">
              <h1
                className="bg-gradient-to-b from-stone-100 via-amber-200 to-stone-500 bg-clip-text text-lg font-black tracking-[0.18em] text-transparent drop-shadow-[0_3px_10px_rgba(0,0,0,0.95)] sm:text-3xl"
                style={{ fontFamily: "'Cinzel', serif" }}
              >
                MANICÔMIO KOMBAT
              </h1>
            </div>
          </div>

          {/* Right Stone Dragon Wing Bracket */}
          <div className="hidden h-[2px] w-16 bg-gradient-to-l from-transparent via-amber-500/70 to-amber-400 sm:block" />
        </div>
      </header>

      {/* Main 3-Column Tournament Grid: P1 Panel | 4x6 Roster + Stage | P2 Panel */}
      <section className="relative z-10 grid min-h-0 flex-1 grid-cols-[27%_46%_27%] items-stretch gap-2 px-2.5 py-1.5 sm:gap-3.5 sm:px-5 sm:py-2">
        {/* PLAYER 1 SHOWCASE PANEL */}
        <div
          onClick={() => {
            engine?.audio.unlock();
            setActiveMousePlayer(1);
          }}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') setActiveMousePlayer(1);
          }}
          className={`relative flex min-h-0 flex-col justify-between overflow-hidden border-2 bg-[#09080c]/88 p-2 transition-colors cursor-pointer ${
            activeMousePlayer === 1
              ? 'border-orange-500 shadow-[inset_0_0_32px_rgba(234,88,12,0.28),0_0_22px_rgba(234,88,12,0.28)]'
              : 'border-stone-700/80 shadow-[inset_0_0_24px_rgba(234,88,12,0.16)]'
          }`}
        >
          {/* Fiery Smoke & Embers Background */}
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'radial-gradient(circle at 50% 62%, rgba(249,115,22,0.34) 0%, rgba(185,28,28,0.18) 38%, rgba(8,8,12,0.95) 82%)',
            }}
          />

          {/* Metallic PLAYER 1 Bracket */}
          <div className="relative z-10 flex items-center justify-between border border-orange-500/45 bg-gradient-to-r from-stone-900 via-stone-800 to-stone-900 px-2.5 py-1">
            <span
              className="text-xs font-black tracking-[0.2em] text-amber-200 sm:text-sm"
              style={{ fontFamily: "'Cinzel', serif" }}
            >
              PLAYER 1
            </span>
            <span className="text-[10px] font-bold tracking-wider text-orange-400">
              {p1Locked ? 'PRONTO' : activeMousePlayer === 1 ? 'ESCOLHENDO' : 'WASD + F'}
            </span>
          </div>

          {/* Enigmatic Shadowed Silhouette + Selected Fighter Sprite */}
          <div className="relative z-10 flex min-h-0 flex-1 items-center justify-center overflow-hidden">
            {/* Dark Shadowed Back Silhouette */}
            <svg
              viewBox="0 0 180 220"
              className="pointer-events-none absolute h-[86%] w-[86%] opacity-45"
              aria-hidden="true"
            >
              <path
                d="M90 22 C72 22 62 38 64 56 L50 76 L32 198 L148 198 L130 76 L116 56 C118 38 108 22 90 22 Z"
                fill="#050507"
              />
            </svg>
            <FighterPortraitCanvas
              engine={engine}
              fighterId={p1Fighter}
              facing={1}
              animated
              className={`relative z-10 h-[92%] w-auto max-w-full object-contain transition-transform duration-200 drop-shadow-[0_0_18px_rgba(249,115,22,0.45)] ${
                p1Flash ? 'scale-105 brightness-125' : ''
              }`}
            />
            {p1Flash && (
              <div
                className="pointer-events-none absolute inset-0 z-20 animate-pulse bg-gradient-to-t from-orange-500/35 via-amber-300/20 to-transparent"
                aria-hidden="true"
              />
            )}
          </div>

          {/* Bottom Banner */}
          <div className="relative z-10 border border-orange-500/45 bg-gradient-to-b from-stone-900/95 to-black px-2 py-1.5 text-center">
            <p className="text-[10px] font-bold tracking-[0.18em] text-orange-400">
              {p1DisplayName}
            </p>
            <p
              className="text-xs font-black tracking-[0.14em] text-stone-100 sm:text-sm"
              style={{ fontFamily: "'Cinzel', serif" }}
            >
              {p1Locked ? 'LUTADOR CONFIRMADO' : 'ESCOLHA SEU LUTADOR'}
            </p>
            <FighterStatBars fighterId={p1Fighter} accentColor="orange" />
          </div>
        </div>

        {/* CENTER COLUMN: 4x6 CHARACTER ROSTER GRID + STAGE SELECTOR */}
        <div className="flex min-h-0 flex-col gap-1.5">
          {/* 4x6 Roster Frame */}
          <div className="relative flex min-h-0 flex-1 flex-col border-2 border-orange-500/45 bg-[#07080c]/92 p-1.5 shadow-[0_0_26px_rgba(0,0,0,0.9)] sm:p-2">
            {/* Corner Iron Rivets */}
            <span className="pointer-events-none absolute left-1 top-1 h-1.5 w-1.5 bg-amber-400/70" />
            <span className="pointer-events-none absolute right-1 top-1 h-1.5 w-1.5 bg-amber-400/70" />
            <span className="pointer-events-none absolute bottom-1 left-1 h-1.5 w-1.5 bg-amber-400/70" />
            <span className="pointer-events-none absolute bottom-1 right-1 h-1.5 w-1.5 bg-amber-400/70" />

            <div className="grid min-h-0 flex-1 grid-cols-4 grid-rows-6 gap-1 sm:gap-1.5">
              {ROSTER_SLOTS.map((slot) => {
                const isP1 = p1Slot === slot.index;
                const isP2 = p2Slot === slot.index;
                const isShaking = shakeSlot === slot.index;

                let borderClass =
                  'border-stone-700/75 hover:border-orange-500/75';
                if (isP1 && isP2) {
                  borderClass =
                    'border-amber-300 shadow-[0_0_12px_rgba(249,115,22,0.75)]';
                } else if (isP1) {
                  borderClass =
                    'border-orange-500 shadow-[0_0_12px_rgba(249,115,22,0.8)]';
                } else if (isP2) {
                  borderClass =
                    'border-sky-400 shadow-[0_0_12px_rgba(56,189,248,0.8)]';
                } else if (slot.fighterId) {
                  borderClass = ACCENT_BORDER_CLASS[slot.accent];
                }

                return (
                  <button
                    key={slot.index}
                    type="button"
                    onClick={() => handleSlotClick(slot.index)}
                    className={`group relative flex items-center justify-center overflow-hidden border bg-gradient-to-b from-[#13161f] via-[#0b0d13] to-[#050609] transition-all cursor-pointer ${borderClass} ${
                      isShaking ? 'translate-x-0.5 border-rose-500' : ''
                    }`}
                    title={
                      slot.fighterId
                        ? `${slot.name} — ${slot.subtitle}`
                        : 'Lutador bloqueado'
                    }
                  >
                    {/* Subtle Inner Molten Border Glow */}
                    <span
                      className="pointer-events-none absolute inset-0 opacity-30 group-hover:opacity-60"
                      style={{
                        boxShadow: 'inset 0 0 10px rgba(249,115,22,0.3)',
                      }}
                    />

                    {slot.fighterId ? (
                      <>
                        <div
                          className="pointer-events-none absolute inset-0 opacity-45"
                          style={{
                            background: ACCENT_GLOW_BG[slot.accent],
                          }}
                        />
                        <FighterPortraitCanvas
                          engine={engine}
                          fighterId={slot.fighterId}
                          facing={1}
                          className="relative z-10 h-[86%] w-auto object-contain transition-transform duration-150 group-hover:scale-105"
                        />
                        <span className="absolute inset-x-0 bottom-0 z-10 bg-black/82 py-[1px] text-center text-[8px] font-extrabold tracking-wider text-stone-100 sm:text-[9px]">
                          {slot.name}
                        </span>
                      </>
                    ) : (
                      <>
                        <LockedWarriorSilhouette variant={slot.silhouetteVariant} />
                        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-0.5 bg-black/25">
                          <Lock className="h-3 w-3 text-orange-500/75 sm:h-3.5 sm:w-3.5" />
                          <span className="text-[9px] font-black tracking-widest text-stone-400/80">
                            ?
                          </span>
                        </div>
                      </>
                    )}

                    {/* Corner Cursor Badges */}
                    {isP1 && (
                      <span className="absolute left-0 top-0 z-20 bg-orange-600 px-1 text-[8px] font-black leading-tight text-white">
                        P1
                      </span>
                    )}
                    {isP2 && (
                      <span className="absolute right-0 top-0 z-20 bg-sky-500 px-1 text-[8px] font-black leading-tight text-slate-950">
                        {gameMode === 'vs_ai' ? 'IA' : 'P2'}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Compact Stage Selector Strip */}
          <div className="border border-stone-700/85 bg-[#08090d]/92 px-2 py-1">
            <div className="mb-1 flex items-center justify-between text-[10px]">
              <span className="font-bold tracking-[0.16em] text-amber-400">
                ARENA DE COMBATE
              </span>
              <span className="truncate font-semibold text-stone-300">
                {stageLabel}
              </span>
            </div>
            <div className="grid grid-cols-4 gap-1">
              {STAGE_OPTIONS.map((stage) => {
                const active = stageSelection === stage.id;
                return (
                  <button
                    key={stage.id}
                    type="button"
                    onClick={() => {
                      engine?.audio.unlock();
                      engine?.audio.playMenuMove();
                      setStageSelection(stage.id);
                    }}
                    className={`relative flex h-7 items-center justify-center overflow-hidden border text-[9px] font-black tracking-wider transition-colors cursor-pointer whitespace-nowrap sm:h-8 sm:text-[10px] ${
                      active
                        ? 'border-amber-400 text-amber-200 shadow-[0_0_10px_rgba(245,158,11,0.45)]'
                        : 'border-stone-700 text-stone-300 hover:border-amber-500/60'
                    }`}
                  >
                    {stage.thumbUrl ? (
                      <span
                        className="pointer-events-none absolute inset-0 opacity-60"
                        style={{
                          backgroundImage: `url(${stage.thumbUrl})`,
                          backgroundSize: 'cover',
                          backgroundPosition: 'center',
                        }}
                      />
                    ) : (
                      <span className="pointer-events-none absolute inset-0 bg-gradient-to-r from-orange-950/60 via-stone-900/70 to-sky-950/60" />
                    )}
                    <span className="relative z-10 bg-black/55 px-1.5 py-0.5">
                      {stage.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* PLAYER 2 SHOWCASE PANEL */}
        <div
          onClick={() => {
            engine?.audio.unlock();
            setActiveMousePlayer(2);
          }}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') setActiveMousePlayer(2);
          }}
          className={`relative flex min-h-0 flex-col justify-between overflow-hidden border-2 bg-[#090a10]/88 p-2 transition-colors cursor-pointer ${
            activeMousePlayer === 2
              ? 'border-sky-400 shadow-[inset_0_0_32px_rgba(56,189,248,0.28),0_0_22px_rgba(56,189,248,0.28)]'
              : 'border-stone-700/80 shadow-[inset_0_0_24px_rgba(56,189,248,0.16)]'
          }`}
        >
          {/* Icy Blue Mist & Embers Background */}
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'radial-gradient(circle at 50% 62%, rgba(56,189,248,0.32) 0%, rgba(30,58,138,0.22) 38%, rgba(8,9,14,0.95) 82%)',
            }}
          />

          {/* Metallic PLAYER 2 / CPU Bracket */}
          <div className="relative z-10 flex items-center justify-between border border-sky-400/45 bg-gradient-to-r from-stone-900 via-stone-800 to-stone-900 px-2.5 py-1">
            <span
              className="text-xs font-black tracking-[0.2em] text-sky-200 sm:text-sm"
              style={{ fontFamily: "'Cinzel', serif" }}
            >
              {gameMode === 'vs_ai' ? 'CPU · IA' : 'PLAYER 2'}
            </span>
            {gameMode === 'vs_ai' ? (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleRandomCpu();
                }}
                className="inline-flex items-center gap-1 border border-sky-400/50 bg-sky-950/70 px-1.5 py-0.5 text-[9px] font-bold tracking-wider text-sky-200 hover:border-sky-300 cursor-pointer"
                title="Escolher oponente aleatório"
              >
                <Shuffle className="h-2.5 w-2.5" />
                ALEATÓRIO
              </button>
            ) : (
              <span className="text-[10px] font-bold tracking-wider text-sky-400">
                {p2Locked ? 'PRONTO' : activeMousePlayer === 2 ? 'ESCOLHENDO' : 'SETAS + J'}
              </span>
            )}
          </div>

          {gameMode === 'vs_ai' && (
            <div
              className="relative z-10 mt-1 grid grid-cols-3 gap-1"
              onClick={(e) => e.stopPropagation()}
            >
              {DIFFICULTY_OPTIONS.map((opt) => {
                const active = aiDifficulty === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      engine?.audio.unlock();
                      engine?.audio.playMenuMove();
                      onChangeDifficulty(opt.id);
                    }}
                    className={`border py-0.5 text-[9px] font-bold tracking-wider transition-colors cursor-pointer ${
                      active
                        ? 'border-sky-400 bg-sky-500/25 text-sky-100'
                        : 'border-stone-700/80 bg-black/50 text-stone-400 hover:text-stone-200'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          )}

          {/* Enigmatic Shadowed Silhouette + Selected Fighter Sprite */}
          <div className="relative z-10 flex min-h-0 flex-1 items-center justify-center overflow-hidden">
            <svg
              viewBox="0 0 180 220"
              className="pointer-events-none absolute h-[86%] w-[86%] opacity-45"
              aria-hidden="true"
            >
              <path
                d="M90 22 C72 22 62 38 64 56 L50 76 L32 198 L148 198 L130 76 L116 56 C118 38 108 22 90 22 Z"
                fill="#05070b"
              />
            </svg>
            <FighterPortraitCanvas
              engine={engine}
              fighterId={p2Fighter}
              facing={-1}
              animated
              className={`relative z-10 h-[92%] w-auto max-w-full object-contain transition-transform duration-200 drop-shadow-[0_0_18px_rgba(56,189,248,0.45)] ${
                p2Flash ? 'scale-105 brightness-125' : ''
              }`}
            />
            {p2Flash && (
              <div
                className="pointer-events-none absolute inset-0 z-20 animate-pulse bg-gradient-to-t from-sky-500/35 via-cyan-300/20 to-transparent"
                aria-hidden="true"
              />
            )}
          </div>

          {/* Bottom Banner */}
          <div className="relative z-10 border border-sky-400/45 bg-gradient-to-b from-stone-900/95 to-black px-2 py-1.5 text-center">
            <p className="text-[10px] font-bold tracking-[0.18em] text-sky-400">
              {p2DisplayName}
            </p>
            <p
              className="text-xs font-black tracking-[0.14em] text-stone-100 sm:text-sm"
              style={{ fontFamily: "'Cinzel', serif" }}
            >
              {gameMode === 'vs_ai'
                ? p2Locked
                  ? 'OPONENTE PRONTO'
                  : 'ESCOLHER OPONENTE'
                : p2Locked
                  ? 'LUTADOR CONFIRMADO'
                  : 'ESCOLHA SEU LUTADOR'}
            </p>
            <FighterStatBars fighterId={p2Fighter} accentColor="sky" />
          </div>
        </div>
      </section>

      {/* Bottom Ornate UI Bar: BACK | Control Prompts | SELECT */}
      <footer className="relative z-10 flex items-center justify-between gap-3 border-t border-amber-500/30 bg-black/85 px-3 py-2 sm:px-5">
        <button
          type="button"
          onClick={handleBack}
          className="border border-stone-600 bg-gradient-to-b from-stone-800 to-stone-950 px-5 py-1.5 text-xs font-black tracking-[0.2em] text-stone-200 transition-colors hover:border-amber-400 hover:text-amber-200 cursor-pointer whitespace-nowrap shrink-0"
          style={{ fontFamily: "'Cinzel', serif" }}
        >
          VOLTAR
        </button>

        <div className="hidden flex-wrap items-center justify-center gap-x-4 gap-y-0.5 text-[11px] font-semibold tracking-wide text-stone-300 md:flex">
          <span>
            <strong className="font-mono text-orange-400">WASD + F</strong> P1
          </span>
          <span aria-hidden="true">·</span>
          <span>
            <strong className="font-mono text-sky-400">SETAS + J</strong>{' '}
            {gameMode === 'vs_ai' ? 'Oponente IA' : 'P2'}
          </span>
          <span aria-hidden="true">·</span>
          <span>
            <strong className="font-mono text-amber-300">1–4</strong> Arena
          </span>
          <span aria-hidden="true">·</span>
          <span>
            <strong className="font-mono text-amber-300">ENTER</strong> Lutar
          </span>
        </div>

        <button
          type="button"
          onClick={handleSelectLaunch}
          className="border-2 border-amber-400 bg-gradient-to-b from-orange-600 via-red-700 to-red-900 px-6 py-1.5 text-xs font-black tracking-[0.22em] text-white shadow-[0_0_20px_rgba(234,88,12,0.5)] transition-transform hover:scale-[1.03] active:scale-[0.98] cursor-pointer whitespace-nowrap shrink-0"
          style={{ fontFamily: "'Cinzel', serif" }}
        >
          LUTAR
        </button>
      </footer>
    </div>
  );
}
