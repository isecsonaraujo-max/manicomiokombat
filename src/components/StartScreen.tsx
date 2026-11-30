import { useEffect, useState } from 'react';
import { Bot, Settings, Users } from 'lucide-react';
import cavernBackdrop from '../assets/images/dopamina_cavern_backdrop_1795526452763.jpg';
import dragonEmblem from '../assets/images/dopamina_dragon_emblem_1795526453980.jpg';
import { FightingGameEngine } from '../game/engine';
import { AiDifficulty } from '../game/types';

interface StartScreenProps {
  engine: FightingGameEngine | null;
  aiDifficulty: AiDifficulty;
  onPlayVsAi: () => void;
  onPlayTwoPlayers: () => void;
  onOpenOptions: () => void;
}

const DIFFICULTY_LABEL: Record<AiDifficulty, string> = {
  easy: 'Fácil',
  medium: 'Médio',
  hard: 'Difícil',
};

export function StartScreen({
  engine,
  aiDifficulty,
  onPlayVsAi,
  onPlayTwoPlayers,
  onOpenOptions,
}: StartScreenProps) {
  const [focusedIndex, setFocusedIndex] = useState<number>(0);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'ArrowUp' || e.code === 'KeyW') {
        e.preventDefault();
        engine?.audio.unlock();
        engine?.audio.playMenuMove();
        setFocusedIndex((prev) => (prev + 2) % 3);
      } else if (e.code === 'ArrowDown' || e.code === 'KeyS') {
        e.preventDefault();
        engine?.audio.unlock();
        engine?.audio.playMenuMove();
        setFocusedIndex((prev) => (prev + 1) % 3);
      } else if (e.code === 'Enter' || e.code === 'Space') {
        e.preventDefault();
        engine?.audio.unlock();
        engine?.audio.playMenuConfirm();
        if (focusedIndex === 0) onPlayVsAi();
        else if (focusedIndex === 1) onPlayTwoPlayers();
        else onOpenOptions();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [engine, focusedIndex, onPlayVsAi, onPlayTwoPlayers, onOpenOptions]);

  const items = [
    {
      id: 'vs_ai',
      label: 'JOGAR CONTRA A IA',
      detail: `Desafio Individual · Dificuldade: ${DIFFICULTY_LABEL[aiDifficulty]}`,
      icon: Bot,
      onSelect: () => {
        engine?.audio.unlock();
        engine?.audio.playMenuConfirm();
        onPlayVsAi();
      },
    },
    {
      id: 'vs_p2',
      label: 'JOGAR COM 2 PLAYERS',
      detail: 'Duelo Local no Mesmo Teclado',
      icon: Users,
      onSelect: () => {
        engine?.audio.unlock();
        engine?.audio.playMenuConfirm();
        onPlayTwoPlayers();
      },
    },
    {
      id: 'options',
      label: 'OPÇÕES',
      detail: 'Dificuldade da IA, Áudio, Touch e Controles',
      icon: Settings,
      onSelect: () => {
        engine?.audio.unlock();
        engine?.audio.playMenuMove();
        onOpenOptions();
      },
    },
  ];

  return (
    <div
      className="absolute inset-0 flex flex-col items-center justify-between overflow-hidden bg-[#06070a] px-6 py-6 text-slate-100 select-none sm:py-9"
      style={{ fontFamily: "'Rajdhani', sans-serif" }}
    >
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
            'radial-gradient(circle at 50% 34%, rgba(234,88,12,0.22) 0%, rgba(7,9,14,0.72) 55%, rgba(4,5,8,0.96) 100%)',
        }}
      />

      {/* Top Emblem & Title */}
      <div className="relative z-10 flex flex-col items-center gap-2.5 pt-2 text-center sm:pt-4">
        <div className="relative h-16 w-16 overflow-hidden rounded-full border-2 border-amber-500/80 bg-black shadow-[0_0_28px_rgba(249,115,22,0.55)] sm:h-20 sm:w-20">
          <img
            src={dragonEmblem}
            alt="Emblema Manicômio Kombat"
            className="h-full w-full scale-110 object-cover mix-blend-screen"
          />
        </div>

        <h1
          className="bg-gradient-to-b from-stone-100 via-amber-200 to-amber-600 bg-clip-text text-3xl font-black tracking-[0.18em] text-transparent drop-shadow-[0_4px_14px_rgba(0,0,0,0.95)] sm:text-5xl"
          style={{ fontFamily: "'Cinzel', serif" }}
        >
          MANICÔMIO KOMBAT
        </h1>
        <p className="text-xs font-bold tracking-[0.28em] text-amber-400/90 uppercase sm:text-sm">
          Torneio de Combate Arcade
        </p>
      </div>

      {/* Main 3-Option Vertical Menu */}
      <nav
        aria-label="Menu Principal"
        className="relative z-10 flex w-full max-w-md flex-col gap-3"
      >
        {items.map((item, idx) => {
          const Icon = item.icon;
          const active = focusedIndex === idx;
          return (
            <button
              key={item.id}
              type="button"
              onMouseEnter={() => {
                if (focusedIndex !== idx) {
                  setFocusedIndex(idx);
                  engine?.audio.playMenuMove();
                }
              }}
              onClick={item.onSelect}
              className={`group flex w-full items-center justify-between gap-4 border-2 px-5 py-3.5 text-left transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 ${
                active
                  ? idx === 0
                    ? 'border-amber-400 bg-gradient-to-r from-orange-950/90 via-red-950/85 to-stone-950/90 shadow-[0_0_24px_rgba(234,88,12,0.42)]'
                    : idx === 1
                      ? 'border-sky-400 bg-gradient-to-r from-sky-950/90 via-slate-900/90 to-stone-950/90 shadow-[0_0_24px_rgba(56,189,248,0.35)]'
                      : 'border-amber-400/85 bg-gradient-to-r from-stone-900/95 to-slate-950/95 shadow-[0_0_20px_rgba(245,158,11,0.28)]'
                  : 'border-stone-700/85 bg-[#090b12]/88 hover:border-amber-500/70'
              }`}
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <div
                  className={`flex h-10 w-10 shrink-0 items-center justify-center border ${
                    active
                      ? idx === 1
                        ? 'border-sky-400/70 bg-sky-500/20 text-sky-300'
                        : 'border-amber-400/70 bg-amber-500/20 text-amber-300'
                      : 'border-stone-700 bg-stone-900 text-stone-400'
                  }`}
                >
                  <Icon className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <div
                    className={`text-sm font-black tracking-[0.16em] sm:text-base ${
                      active ? 'text-white' : 'text-stone-200'
                    }`}
                    style={{ fontFamily: "'Cinzel', serif" }}
                  >
                    {item.label}
                  </div>
                  <div className="truncate text-xs font-medium text-stone-400">
                    {item.detail}
                  </div>
                </div>
              </div>
              <span
                className={`text-xs font-black tracking-widest shrink-0 ${
                  active
                    ? idx === 1
                      ? 'text-sky-300'
                      : 'text-amber-300'
                    : 'text-stone-600'
                }`}
              >
                {active ? '►' : ''}
              </span>
            </button>
          );
        })}
      </nav>

      {/* Bottom Keyboard Prompt */}
      <footer className="relative z-10 flex items-center gap-5 border-t border-amber-500/25 pt-3 text-xs font-semibold tracking-wider text-stone-400">
        <span>
          <strong className="font-mono text-amber-300">W / S</strong> ou{' '}
          <strong className="font-mono text-amber-300">↑ / ↓</strong> Navegar
        </span>
        <span aria-hidden="true">·</span>
        <span>
          <strong className="font-mono text-amber-300">ENTER</strong> Confirmar
        </span>
      </footer>
    </div>
  );
}
