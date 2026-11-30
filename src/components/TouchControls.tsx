import { useEffect, useState } from 'react';
import { FightingGameEngine } from '../game/engine';
import { GameMode, PlayerKeyBindings } from '../game/types';

interface TouchControlsProps {
  engine: FightingGameEngine | null;
  visible: boolean;
  gameMode: GameMode;
}

interface TouchButtonProps {
  label: string;
  subLabel?: string;
  className?: string;
  onPress: () => void;
  onRelease: () => void;
}

function TouchButton({
  label,
  subLabel,
  className = '',
  onPress,
  onRelease,
}: TouchButtonProps) {
  return (
    <button
      type="button"
      onPointerDown={(e) => {
        e.preventDefault();
        e.currentTarget.setPointerCapture?.(e.pointerId);
        onPress();
      }}
      onPointerUp={(e) => {
        e.preventDefault();
        onRelease();
      }}
      onPointerCancel={() => onRelease()}
      onLostPointerCapture={() => onRelease()}
      onContextMenu={(e) => e.preventDefault()}
      className={`flex flex-col items-center justify-center rounded-lg border font-bold tracking-wide transition-transform active:scale-95 touch-none select-none ${className}`}
    >
      <span className="leading-none">{label}</span>
      {subLabel && (
        <span className="mt-0.5 text-[9px] font-medium opacity-75 leading-none">
          {subLabel}
        </span>
      )}
    </button>
  );
}

export function TouchControls({ engine, visible, gameMode }: TouchControlsProps) {
  const [activePlayer, setActivePlayer] = useState<1 | 2>(1);

  useEffect(() => {
    if (gameMode === 'vs_ai') {
      setActivePlayer(1);
    }
  }, [gameMode]);

  if (!visible) return null;

  const targetPlayer: 1 | 2 = gameMode === 'vs_ai' ? 1 : activePlayer;
  const setInput = (action: keyof PlayerKeyBindings, active: boolean) => {
    engine?.setVirtualInput(targetPlayer, action, active);
  };

  return (
    <div className="pointer-events-none absolute inset-0 z-30 flex flex-col justify-between p-2.5 sm:p-4 touch-none select-none">
      {/* Top Player Switcher */}
      <div className="flex justify-center">
        {gameMode === 'vs_p2' ? (
          <div className="pointer-events-auto inline-flex items-center gap-1 rounded border border-slate-700/80 bg-slate-950/75 p-0.5 backdrop-blur-xs">
            <button
              type="button"
              onClick={() => setActivePlayer(1)}
              className={`rounded px-2.5 py-0.5 text-[10px] font-black tracking-wider cursor-pointer ${
                activePlayer === 1
                  ? 'bg-orange-600 text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              CONTROLE P1
            </button>
            <button
              type="button"
              onClick={() => setActivePlayer(2)}
              className={`rounded px-2.5 py-0.5 text-[10px] font-black tracking-wider cursor-pointer ${
                activePlayer === 2
                  ? 'bg-sky-500 text-slate-950'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              CONTROLE P2
            </button>
          </div>
        ) : (
          <div className="rounded border border-slate-700/80 bg-slate-950/75 px-3 py-0.5 text-[10px] font-black tracking-wider text-orange-400">
            CONTROLE P1 · VS IA
          </div>
        )}
      </div>

      {/* Bottom Virtual Pad Row */}
      <div className="flex items-end justify-between gap-2">
        {/* Left Directional Pad */}
        <div className="pointer-events-auto grid grid-cols-3 grid-rows-3 gap-1.5 opacity-85">
          <div />
          <TouchButton
            label="↑"
            onPress={() => setInput('up', true)}
            onRelease={() => setInput('up', false)}
            className="h-10 w-10 border-slate-500/70 bg-slate-900/75 text-sm text-slate-100 sm:h-12 sm:w-12"
          />
          <div />
          <TouchButton
            label="←"
            onPress={() => setInput('left', true)}
            onRelease={() => setInput('left', false)}
            className="h-10 w-10 border-slate-500/70 bg-slate-900/75 text-sm text-slate-100 sm:h-12 sm:w-12"
          />
          <TouchButton
            label="↓"
            onPress={() => setInput('down', true)}
            onRelease={() => setInput('down', false)}
            className="h-10 w-10 border-slate-500/70 bg-slate-900/75 text-sm text-slate-100 sm:h-12 sm:w-12"
          />
          <TouchButton
            label="→"
            onPress={() => setInput('right', true)}
            onRelease={() => setInput('right', false)}
            className="h-10 w-10 border-slate-500/70 bg-slate-900/75 text-sm text-slate-100 sm:h-12 sm:w-12"
          />
          <div />
          <div />
          <div />
        </div>

        {/* Right Action Buttons */}
        <div className="pointer-events-auto grid grid-cols-3 gap-1.5 opacity-85">
          <TouchButton
            label="ESP 2"
            subLabel="Supremo"
            onPress={() => setInput('power2', true)}
            onRelease={() => setInput('power2', false)}
            className="h-10 w-14 border-purple-400/75 bg-purple-950/80 text-[10px] text-purple-200 sm:h-12 sm:w-16"
          />
          <TouchButton
            label="ESP 1"
            subLabel="Poder"
            onPress={() => setInput('special', true)}
            onRelease={() => setInput('special', false)}
            className="h-10 w-14 border-cyan-400/75 bg-cyan-950/80 text-[10px] text-cyan-200 sm:h-12 sm:w-16"
          />
          <TouchButton
            label="ESQ"
            subLabel="Desvio"
            onPress={() => setInput('dodge', true)}
            onRelease={() => setInput('dodge', false)}
            className="h-10 w-14 border-amber-400/75 bg-amber-950/80 text-[10px] text-amber-200 sm:h-12 sm:w-16"
          />
          <TouchButton
            label="SOCO"
            onPress={() => setInput('punch', true)}
            onRelease={() => setInput('punch', false)}
            className="h-10 w-14 border-orange-400/80 bg-orange-950/80 text-[10px] text-orange-100 sm:h-12 sm:w-16"
          />
          <TouchButton
            label="CHUTE"
            onPress={() => setInput('kick', true)}
            onRelease={() => setInput('kick', false)}
            className="h-10 w-14 border-rose-400/80 bg-rose-950/80 text-[10px] text-rose-100 sm:h-12 sm:w-16"
          />
          <TouchButton
            label="BLOQ"
            onPress={() => setInput('block', true)}
            onRelease={() => setInput('block', false)}
            className="h-10 w-14 border-slate-400/75 bg-slate-900/85 text-[10px] text-slate-100 sm:h-12 sm:w-16"
          />
        </div>
      </div>
    </div>
  );
}
