import { Bot, Gamepad2, Keyboard, Volume2, VolumeX, X } from 'lucide-react';
import { AiDifficulty } from '../game/types';

interface OptionsModalProps {
  isOpen: boolean;
  aiDifficulty: AiDifficulty;
  muted: boolean;
  showTouchControls: boolean;
  onChangeDifficulty: (diff: AiDifficulty) => void;
  onToggleMute: () => void;
  onToggleTouch: () => void;
  onOpenControls: () => void;
  onClose: () => void;
}

const DIFFICULTIES: Array<{
  id: AiDifficulty;
  label: string;
  desc: string;
}> = [
  { id: 'easy', label: 'Fácil', desc: 'Reações lentas e pouca defesa' },
  { id: 'medium', label: 'Médio', desc: 'Equilibrado com combos e especiais' },
  { id: 'hard', label: 'Difícil', desc: 'Defesa firme, anti-aéreo e combos' },
];

export function OptionsModal({
  isOpen,
  aiDifficulty,
  muted,
  showTouchControls,
  onChangeDifficulty,
  onToggleMute,
  onToggleTouch,
  onOpenControls,
  onClose,
}: OptionsModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 backdrop-blur-xs">
      <div className="flex w-full max-w-lg flex-col overflow-hidden border border-amber-500/45 bg-[#090c14] text-slate-100 shadow-[0_0_50px_rgba(0,0,0,0.95)]">
        <div className="flex items-center justify-between border-b border-slate-800 bg-slate-950/90 px-4 py-3">
          <h2
            className="text-sm font-black tracking-[0.18em] text-amber-300 sm:text-base"
            style={{ fontFamily: "'Cinzel', serif" }}
          >
            OPÇÕES DO JOGO
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center justify-center border border-slate-700 bg-slate-900 p-1.5 text-slate-300 transition-colors hover:border-rose-500 hover:text-rose-300 cursor-pointer"
            aria-label="Fechar opções"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4 p-4">
          {/* AI Difficulty */}
          <section className="border border-slate-800 bg-slate-950/70 p-3.5">
            <div className="mb-2.5 flex items-center gap-2 text-xs font-black tracking-[0.16em] text-amber-300">
              <Bot className="h-4 w-4" />
              <span>DIFICULDADE DA IA</span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {DIFFICULTIES.map((d) => {
                const active = aiDifficulty === d.id;
                return (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => onChangeDifficulty(d.id)}
                    className={`border px-3 py-2 text-center text-xs font-bold tracking-wider transition-colors cursor-pointer ${
                      active
                        ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                        : 'border-slate-700 bg-slate-900 text-slate-300 hover:border-amber-500/60'
                    }`}
                  >
                    {d.label}
                  </button>
                );
              })}
            </div>
            <p className="mt-2 text-xs text-slate-400">
              {DIFFICULTIES.find((d) => d.id === aiDifficulty)?.desc}
            </p>
          </section>

          {/* Audio & Touch toggles */}
          <section className="grid gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={onToggleMute}
              className="flex items-center justify-between border border-slate-800 bg-slate-950/70 px-3.5 py-3 text-left transition-colors hover:border-amber-500/60 cursor-pointer"
            >
              <div className="flex items-center gap-2.5">
                {muted ? (
                  <VolumeX className="h-4 w-4 text-rose-400" />
                ) : (
                  <Volume2 className="h-4 w-4 text-amber-400" />
                )}
                <div>
                  <div className="text-xs font-bold text-slate-100">Áudio</div>
                  <div className="text-[11px] text-slate-400">
                    {muted ? 'Silenciado' : 'Ativado'}
                  </div>
                </div>
              </div>
              <span
                className={`text-xs font-black ${
                  muted ? 'text-rose-400' : 'text-emerald-400'
                }`}
              >
                {muted ? 'OFF' : 'ON'}
              </span>
            </button>

            <button
              type="button"
              onClick={onToggleTouch}
              className="flex items-center justify-between border border-slate-800 bg-slate-950/70 px-3.5 py-3 text-left transition-colors hover:border-amber-500/60 cursor-pointer"
            >
              <div className="flex items-center gap-2.5">
                <Gamepad2 className="h-4 w-4 text-purple-400" />
                <div>
                  <div className="text-xs font-bold text-slate-100">Controles Touch</div>
                  <div className="text-[11px] text-slate-400">
                    {showTouchControls ? 'Visível na luta' : 'Oculto'}
                  </div>
                </div>
              </div>
              <span
                className={`text-xs font-black ${
                  showTouchControls ? 'text-emerald-400' : 'text-slate-500'
                }`}
              >
                {showTouchControls ? 'ON' : 'OFF'}
              </span>
            </button>
          </section>

          {/* Keyboard Controls & Move Lists */}
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenControls();
            }}
            className="flex w-full items-center justify-between border border-amber-500/45 bg-slate-900/90 px-4 py-3 text-left transition-colors hover:border-amber-400 cursor-pointer"
          >
            <div className="flex items-center gap-2.5">
              <Keyboard className="h-4 w-4 text-amber-400" />
              <div>
                <div className="text-xs font-bold tracking-wider text-amber-200">
                  CONFIGURAR TECLAS &amp; LISTA DE GOLPES
                </div>
                <div className="text-[11px] text-slate-400">
                  Personalizar teclado P1 / P2 e ver comandos especiais
                </div>
              </div>
            </div>
            <span className="text-xs font-black text-amber-300">ABRIR</span>
          </button>
        </div>

        <div className="flex justify-end border-t border-slate-800 bg-slate-950/85 px-4 py-3">
          <button
            type="button"
            onClick={onClose}
            className="border border-amber-400 bg-gradient-to-b from-amber-500 to-red-700 px-6 py-1.5 text-xs font-black tracking-[0.18em] text-white cursor-pointer"
            style={{ fontFamily: "'Cinzel', serif" }}
          >
            CONCLUIR
          </button>
        </div>
      </div>
    </div>
  );
}
