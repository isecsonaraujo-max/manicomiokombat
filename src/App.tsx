import { useEffect, useRef, useState } from 'react';
import { Volume2, VolumeX, RotateCcw, Users, Settings, Home } from 'lucide-react';
import { CharacterSelectScreen } from './components/CharacterSelectScreen';
import { ControlsModal, formatKeyCode } from './components/ControlsModal';
import { OptionsModal } from './components/OptionsModal';
import { StartScreen } from './components/StartScreen';
import { TouchControls } from './components/TouchControls';
import { CANVAS_HEIGHT, CANVAS_WIDTH, STAGES } from './game/arena';
import { DEFAULT_KEY_BINDINGS, FightingGameEngine } from './game/engine';
import {
  AiDifficulty,
  FighterId,
  GameMode,
  GameSnapshot,
  KeyBindingsConfig,
  StageSelection,
} from './game/types';

const KEY_BINDINGS_STORAGE_KEY = 'dopamina_key_bindings_v1';
const AI_DIFFICULTY_STORAGE_KEY = 'dopamina_ai_difficulty_v1';

function loadSavedBindings(): KeyBindingsConfig {
  try {
    const raw = window.localStorage.getItem(KEY_BINDINGS_STORAGE_KEY);
    if (!raw) return DEFAULT_KEY_BINDINGS;
    const parsed = JSON.parse(raw) as Partial<KeyBindingsConfig>;
    return {
      p1: { ...DEFAULT_KEY_BINDINGS.p1, ...(parsed.p1 ?? {}) },
      p2: { ...DEFAULT_KEY_BINDINGS.p2, ...(parsed.p2 ?? {}) },
    };
  } catch {
    return DEFAULT_KEY_BINDINGS;
  }
}

function loadSavedDifficulty(): AiDifficulty {
  try {
    const raw = window.localStorage.getItem(AI_DIFFICULTY_STORAGE_KEY);
    if (raw === 'easy' || raw === 'medium' || raw === 'hard') return raw;
    return 'medium';
  } catch {
    return 'medium';
  }
}

const INITIAL_SNAPSHOT: GameSnapshot = {
  phase: 'TITLE',
  roundNumber: 1,
  timerSeconds: 99,
  winnerIndex: null,
  fatalityTriggered: false,
  announcement: '',
  p1Wins: 0,
  p2Wins: 0,
  p1Hp: 100,
  p2Hp: 100,
  p1Energy: 100,
  p2Energy: 100,
  p1FighterId: 'kazan',
  p2FighterId: 'subzerox',
  stageId: 'dragon_temple',
  stageSelection: 'auto',
  gameMode: 'vs_ai',
  aiDifficulty: 'medium',
  muted: false,
};

function fighterName(id: FighterId): string {
  if (id === 'kazan') return 'SCORPION';
  if (id === 'goku') return 'GOKU';
  if (id === 'kratos') return 'KRATOS';
  if (id === 'mc_ratao') return 'MC RATÃO';
  if (id === 'lucario') return 'LUCARIO';
  if (id === 'jotaro') return 'JOTARO';
  if (id === 'barbie') return 'BARBIE';
  if (id === 'ze_gotinha') return 'ZÉ GOTINHA';
  if (id === 'ghostface') return 'GHOST FACE';
  if (id === 'arrogante') return 'ARROGANTE';
  return 'SUB-ZERO';
}

const DIFFICULTY_LABELS: Record<AiDifficulty, string> = {
  easy: 'Fácil',
  medium: 'Médio',
  hard: 'Difícil',
};

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<FightingGameEngine | null>(null);
  const [engineInstance, setEngineInstance] = useState<FightingGameEngine | null>(null);
  const [snap, setSnap] = useState<GameSnapshot>(INITIAL_SNAPSHOT);
  const [menuScreen, setMenuScreen] = useState<'HOME' | 'SELECT'>('HOME');
  const [gameMode, setGameMode] = useState<GameMode>('vs_ai');
  const [aiDifficulty, setAiDifficulty] = useState<AiDifficulty>(() => loadSavedDifficulty());
  const [bindings, setBindings] = useState<KeyBindingsConfig>(() => loadSavedBindings());
  const [optionsOpen, setOptionsOpen] = useState(false);
  const [controlsOpen, setControlsOpen] = useState(false);
  const [showTouchControls, setShowTouchControls] = useState(() => {
    if (typeof window === 'undefined') return false;
    return (
      window.matchMedia?.('(pointer: coarse)').matches ||
      'ontouchstart' in window
    );
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const engine = new FightingGameEngine(canvas, setSnap);
    engine.setKeyBindings(bindings);
    engine.setGameMode(gameMode);
    engine.setAiDifficulty(aiDifficulty);
    engineRef.current = engine;
    setEngineInstance(engine);
    engine.start();
    return () => {
      engine.destroy();
      engineRef.current = null;
      setEngineInstance(null);
    };
  }, []);

  useEffect(() => {
    engineRef.current?.setKeyBindings(bindings);
    try {
      window.localStorage.setItem(KEY_BINDINGS_STORAGE_KEY, JSON.stringify(bindings));
    } catch {
      // ignore storage errors
    }
  }, [bindings]);

  useEffect(() => {
    engineRef.current?.setGameMode(gameMode);
  }, [gameMode]);

  useEffect(() => {
    engineRef.current?.setAiDifficulty(aiDifficulty);
    try {
      window.localStorage.setItem(AI_DIFFICULTY_STORAGE_KEY, aiDifficulty);
    } catch {
      // ignore storage errors
    }
  }, [aiDifficulty]);

  const handleResetBindings = () => {
    setBindings({
      p1: { ...DEFAULT_KEY_BINDINGS.p1 },
      p2: { ...DEFAULT_KEY_BINDINGS.p2 },
    });
  };

  const handleOpenModeSelect = (mode: GameMode) => {
    setGameMode(mode);
    engineRef.current?.setGameMode(mode);
    setMenuScreen('SELECT');
  };

  const handleStartMatch = (
    p1?: FighterId,
    p2?: FighterId,
    stageSelection?: StageSelection
  ) => {
    engineRef.current?.startMatch(p1, p2, stageSelection, gameMode, aiDifficulty);
    canvasRef.current?.focus();
  };

  const handleReturnToSelect = () => {
    setMenuScreen('SELECT');
    engineRef.current?.returnToSelect();
  };

  const handleReturnToHome = () => {
    setMenuScreen('HOME');
    engineRef.current?.returnToSelect();
  };

  const handleToggleMute = () => {
    engineRef.current?.toggleMute();
  };

  const winnerFighterName =
    snap.winnerIndex === 1
      ? fighterName(snap.p1FighterId)
      : snap.gameMode === 'vs_ai'
        ? `${fighterName(snap.p2FighterId)} (IA)`
        : fighterName(snap.p2FighterId);

  const isTitle = snap.phase === 'TITLE';
  const showHomeScreen = isTitle && menuScreen === 'HOME';
  const showSelectScreen = isTitle && menuScreen === 'SELECT';

  return (
    <div className="flex h-screen w-screen flex-col items-center justify-between bg-[#05070c] px-4 py-2 text-slate-100">
      {/* Compact Top Utility Row */}
      <header className="flex w-full max-w-[1280px] items-center justify-between gap-6 py-1">
        <span
          className="text-xs font-black tracking-[0.16em] text-amber-400 whitespace-nowrap shrink-0 sm:text-sm"
          style={{ fontFamily: "'Cinzel', serif" }}
        >
          MANICÔMIO KOMBAT
        </span>
        <div className="hidden items-center gap-4 text-xs text-slate-400 sm:flex">
          {showHomeScreen ? (
            <>
              <span>Melhor de 3 Rounds</span>
              <span aria-hidden="true">·</span>
              <span>3 Arenas · VS IA &amp; 2 Players</span>
            </>
          ) : showSelectScreen ? (
            <>
              <span className="font-semibold text-amber-300/90">
                {gameMode === 'vs_ai'
                  ? `Modo VS IA (${DIFFICULTY_LABELS[aiDifficulty]})`
                  : 'Modo 2 Players Locais'}
              </span>
              <span aria-hidden="true">·</span>
              <span>Escolha Lutadores e Arena</span>
            </>
          ) : (
            <>
              <span className="font-semibold text-amber-300/90">
                {STAGES[snap.stageId].label}
              </span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">Round {snap.roundNumber}</span>
              <span aria-hidden="true">·</span>
              <span>
                {snap.gameMode === 'vs_ai'
                  ? `VS IA (${DIFFICULTY_LABELS[snap.aiDifficulty]})`
                  : '2 Players'}
              </span>
            </>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {!showHomeScreen && (
            <button
              type="button"
              onClick={handleReturnToHome}
              className="inline-flex items-center gap-1.5 border border-slate-700 bg-slate-900/90 px-3 py-1.5 text-xs font-semibold text-slate-200 transition-colors hover:border-amber-500/60 hover:text-amber-300 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Home className="h-3.5 w-3.5" />
              Início
            </button>
          )}
          {!isTitle && (
            <>
              <button
                type="button"
                onClick={handleReturnToSelect}
                className="inline-flex items-center gap-1.5 border border-slate-700 bg-slate-900/90 px-3 py-1.5 text-xs font-semibold text-slate-200 transition-colors hover:border-amber-500/60 hover:text-amber-300 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Users className="h-3.5 w-3.5" />
                Personagens
              </button>
              <button
                type="button"
                onClick={() => handleStartMatch()}
                className="inline-flex items-center gap-1.5 border border-slate-700 bg-slate-900/90 px-3 py-1.5 text-xs font-semibold text-slate-200 transition-colors hover:border-amber-500/60 hover:text-amber-300 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reiniciar
              </button>
            </>
          )}
          <button
            type="button"
            onClick={() => setOptionsOpen(true)}
            className="inline-flex items-center gap-1.5 border border-slate-700 bg-slate-900/90 px-3 py-1.5 text-xs font-semibold text-slate-200 transition-colors hover:border-amber-500/60 hover:text-amber-300 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Settings className="h-3.5 w-3.5 text-amber-400" />
            Opções
          </button>
          <button
            type="button"
            onClick={handleToggleMute}
            className="inline-flex items-center gap-1.5 border border-slate-700 bg-slate-900/90 px-3 py-1.5 text-xs font-semibold text-slate-200 transition-colors hover:border-amber-500/60 hover:text-amber-300 whitespace-nowrap shrink-0 cursor-pointer"
            aria-label={snap.muted ? 'Ativar som' : 'Silenciar som'}
          >
            {snap.muted ? (
              <VolumeX className="h-3.5 w-3.5 text-rose-400" />
            ) : (
              <Volume2 className="h-3.5 w-3.5 text-amber-400" />
            )}
            {snap.muted ? 'Mudo (M)' : 'Som (M)'}
          </button>
        </div>
      </header>

      {/* Main 16:9 Arcade Viewport */}
      <main className="relative flex min-h-0 w-full max-w-[1280px] flex-1 items-center justify-center">
        <div className="relative aspect-video max-h-full w-full overflow-hidden border border-amber-900/50 bg-[#070910] shadow-[0_0_60px_rgba(0,0,0,0.9)]">
          <canvas
            ref={canvasRef}
            width={CANVAS_WIDTH}
            height={CANVAS_HEIGHT}
            tabIndex={0}
            className="block h-full w-full outline-none"
          />

          {/* Initial Start Screen */}
          {showHomeScreen && !optionsOpen && !controlsOpen && (
            <StartScreen
              engine={engineInstance}
              aiDifficulty={aiDifficulty}
              onPlayVsAi={() => handleOpenModeSelect('vs_ai')}
              onPlayTwoPlayers={() => handleOpenModeSelect('vs_p2')}
              onOpenOptions={() => setOptionsOpen(true)}
            />
          )}

          {/* DOPAMINA MK-Style Character & Stage Selection Screen */}
          {showSelectScreen && !optionsOpen && !controlsOpen && (
            <CharacterSelectScreen
              engine={engineInstance}
              gameMode={gameMode}
              aiDifficulty={aiDifficulty}
              initialP1={snap.p1FighterId}
              initialP2={snap.p2FighterId}
              initialStageSelection={snap.stageSelection}
              onChangeDifficulty={setAiDifficulty}
              onBackToHome={handleReturnToHome}
              onStartMatch={(p1, p2, stageSel) =>
                handleStartMatch(p1, p2, stageSel)
              }
            />
          )}

          {/* Mobile / Touch Virtual Controls Overlay */}
          <TouchControls
            engine={engineInstance}
            gameMode={snap.gameMode}
            visible={showTouchControls && !isTitle && snap.phase !== 'MATCH_OVER'}
          />

          {/* Match End / Rematch Overlay */}
          {snap.phase === 'MATCH_OVER' && (
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-end pb-12">
              <div className="pointer-events-auto flex flex-col items-center gap-3 border border-amber-500/45 bg-slate-950/90 px-8 py-5 backdrop-blur-xs">
                <p className="text-xs font-semibold tracking-[0.2em] text-slate-300">
                  {snap.fatalityTriggered ? 'VITÓRIA POR FATALITY' : 'FIM DA PARTIDA'}
                </p>
                <p
                  className="text-xl font-black tracking-wide text-amber-300"
                  style={{ fontFamily: "'Cinzel', serif" }}
                >
                  {winnerFighterName} CONQUISTOU A ARENA
                </p>
                <div className="mt-1 flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={handleReturnToHome}
                    className="border border-slate-600 bg-slate-900 px-4 py-2.5 text-xs font-bold tracking-widest text-slate-200 transition-colors hover:border-amber-400 hover:text-amber-300 cursor-pointer whitespace-nowrap"
                  >
                    MENU INICIAL
                  </button>
                  <button
                    type="button"
                    onClick={handleReturnToSelect}
                    className="border border-slate-600 bg-slate-900 px-4 py-2.5 text-xs font-bold tracking-widest text-slate-200 transition-colors hover:border-amber-400 hover:text-amber-300 cursor-pointer whitespace-nowrap"
                  >
                    TROCAR LUTADORES
                  </button>
                  <button
                    type="button"
                    onClick={() => handleStartMatch()}
                    className="border-2 border-amber-400 bg-gradient-to-b from-amber-500 to-red-700 px-7 py-2.5 text-xs font-black tracking-widest text-white transition-transform duration-150 hover:scale-[1.03] active:scale-[0.98] cursor-pointer whitespace-nowrap"
                  >
                    REVANCHE (ENTER)
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* Compact In-Combat Bottom Controls Strip */}
      <footer className="flex w-full max-w-[1280px] flex-wrap items-center justify-between gap-x-6 gap-y-1 border-t border-slate-800/80 pt-1.5 text-[11px] text-slate-300">
        {showHomeScreen ? (
          <div className="flex w-full items-center justify-between text-slate-400">
            <span>Escolha um modo de jogo para iniciar o combate</span>
            <span>W/S ou ↑/↓ Navegar · ENTER Confirmar · M Som</span>
          </div>
        ) : (
          <>
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5">
              <span className="font-bold text-amber-400">
                P1 {fighterName(snap.p1FighterId)}:
              </span>
              <span>
                <strong className="font-mono text-slate-100">
                  {formatKeyCode(bindings.p1.up)}
                  {formatKeyCode(bindings.p1.left)}
                  {formatKeyCode(bindings.p1.down)}
                  {formatKeyCode(bindings.p1.right)}
                </strong>{' '}
                Mover
              </span>
              <span aria-hidden="true">·</span>
              <span>
                <strong className="font-mono text-slate-100">
                  {formatKeyCode(bindings.p1.punch)}/{formatKeyCode(bindings.p1.kick)}
                </strong>{' '}
                Golpes
              </span>
              <span aria-hidden="true">·</span>
              <span>
                <strong className="font-mono text-slate-100">{formatKeyCode(bindings.p1.block)}</strong> Def
              </span>
              <span aria-hidden="true">·</span>
              <span>
                <strong className="font-mono text-amber-300">{formatKeyCode(bindings.p1.dodge)}</strong> Esquiva
              </span>
              <span aria-hidden="true">·</span>
              <span>
                <strong className="font-mono text-orange-300">
                  {formatKeyCode(bindings.p1.special)}
                  {snap.p1FighterId === 'mc_ratao' ||
                  snap.p1FighterId === 'lucario' ||
                  snap.p1FighterId === 'jotaro' ||
                  snap.p1FighterId === 'barbie' ||
                  snap.p1FighterId === 'ze_gotinha' ||
                  snap.p1FighterId === 'ghostface' ||
                  snap.p1FighterId === 'arrogante'
                    ? `/${formatKeyCode(bindings.p1.power2)}`
                    : ''}
                </strong>{' '}
                {snap.p1FighterId === 'kazan'
                  ? 'Arpão'
                  : snap.p1FighterId === 'goku'
                    ? 'Ki/Kamehameha (Dir+Esp)'
                    : snap.p1FighterId === 'kratos'
                      ? 'Correntes/Ira (Dir+Esp)'
                      : snap.p1FighterId === 'mc_ratao'
                        ? 'Poderes (Dir+Esp)'
                        : snap.p1FighterId === 'lucario'
                          ? 'Aura/Super (Dir+Esp)'
                          : snap.p1FighterId === 'jotaro'
                            ? 'Stand/Time Stop (Dir+Esp)'
                            : snap.p1FighterId === 'barbie'
                              ? 'Estrela/Super (Dir+Esp)'
                              : snap.p1FighterId === 'ze_gotinha'
                                ? 'SUS/Super (Dir+Esp)'
                                : snap.p1FighterId === 'ghostface'
                                  ? 'Sombra/Super (Dir+Esp)'
                                  : snap.p1FighterId === 'arrogante'
                                    ? 'Bola/Super (Dir+Esp)'
                                    : 'Esfera'}
              </span>
              <span aria-hidden="true">·</span>
              <span>
                <strong className="font-mono text-rose-400">
                  {formatKeyCode(bindings.p1.punch)}+{formatKeyCode(bindings.p1.kick)}
                </strong>{' '}
                Fatality
              </span>
            </div>

            {gameMode === 'vs_ai' ? (
              <div className="flex items-center gap-2.5">
                <span className="font-bold text-sky-400">
                  CPU {fighterName(snap.p2FighterId)} (IA):
                </span>
                <span className="text-slate-300">
                  Dificuldade {DIFFICULTY_LABELS[aiDifficulty]}
                </span>
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5">
                <span className="font-bold text-sky-400">
                  P2 {fighterName(snap.p2FighterId)}:
                </span>
                <span>
                  <strong className="font-mono text-slate-100">
                    {formatKeyCode(bindings.p2.left)}
                    {formatKeyCode(bindings.p2.up)}
                    {formatKeyCode(bindings.p2.down)}
                    {formatKeyCode(bindings.p2.right)}
                  </strong>{' '}
                  Mover
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  <strong className="font-mono text-slate-100">
                    {formatKeyCode(bindings.p2.punch)}/{formatKeyCode(bindings.p2.kick)}
                  </strong>{' '}
                  Golpes
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  <strong className="font-mono text-slate-100">{formatKeyCode(bindings.p2.block)}</strong> Def
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  <strong className="font-mono text-amber-300">{formatKeyCode(bindings.p2.dodge)}</strong> Esquiva
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  <strong className="font-mono text-cyan-300">
                    {formatKeyCode(bindings.p2.special)}
                    {snap.p2FighterId === 'mc_ratao' ||
                    snap.p2FighterId === 'lucario' ||
                    snap.p2FighterId === 'jotaro' ||
                    snap.p2FighterId === 'barbie' ||
                    snap.p2FighterId === 'ze_gotinha' ||
                    snap.p2FighterId === 'ghostface' ||
                    snap.p2FighterId === 'arrogante'
                      ? `/${formatKeyCode(bindings.p2.power2)}`
                      : ''}
                  </strong>{' '}
                  {snap.p2FighterId === 'kazan'
                    ? 'Arpão'
                    : snap.p2FighterId === 'goku'
                      ? 'Ki/Kamehameha (Dir+Esp)'
                      : snap.p2FighterId === 'kratos'
                        ? 'Correntes/Ira (Dir+Esp)'
                        : snap.p2FighterId === 'mc_ratao'
                          ? 'Poderes (Dir+Esp)'
                          : snap.p2FighterId === 'lucario'
                            ? 'Aura/Super (Dir+Esp)'
                            : snap.p2FighterId === 'jotaro'
                              ? 'Stand/Time Stop (Dir+Esp)'
                              : snap.p2FighterId === 'barbie'
                                ? 'Estrela/Super (Dir+Esp)'
                                : snap.p2FighterId === 'ze_gotinha'
                                  ? 'SUS/Super (Dir+Esp)'
                                  : snap.p2FighterId === 'ghostface'
                                    ? 'Sombra/Super (Dir+Esp)'
                                    : snap.p2FighterId === 'arrogante'
                                      ? 'Bola/Super (Dir+Esp)'
                                      : 'Esfera'}
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  <strong className="font-mono text-rose-400">
                    {formatKeyCode(bindings.p2.punch)}+{formatKeyCode(bindings.p2.kick)}
                  </strong>{' '}
                  Fatality
                </span>
              </div>
            )}
          </>
        )}
      </footer>

      <OptionsModal
        isOpen={optionsOpen}
        aiDifficulty={aiDifficulty}
        muted={snap.muted}
        showTouchControls={showTouchControls}
        onChangeDifficulty={setAiDifficulty}
        onToggleMute={handleToggleMute}
        onToggleTouch={() => setShowTouchControls((prev) => !prev)}
        onOpenControls={() => setControlsOpen(true)}
        onClose={() => setOptionsOpen(false)}
      />

      <ControlsModal
        isOpen={controlsOpen}
        bindings={bindings}
        onSave={setBindings}
        onReset={handleResetBindings}
        onClose={() => setControlsOpen(false)}
      />
    </div>
  );
}
