import { useEffect, useState } from 'react';
import { Keyboard, RotateCcw, X } from 'lucide-react';
import { KeyBindingsConfig, PlayerKeyBindings } from '../game/types';

interface ControlsModalProps {
  isOpen: boolean;
  bindings: KeyBindingsConfig;
  onSave: (next: KeyBindingsConfig) => void;
  onReset: () => void;
  onClose: () => void;
}

const ACTION_LABELS: Array<{
  key: keyof PlayerKeyBindings;
  label: string;
  hint?: string;
}> = [
  { key: 'left', label: 'Mover Esquerda' },
  { key: 'right', label: 'Mover Direita' },
  { key: 'up', label: 'Pular / Cima' },
  { key: 'down', label: 'Agachar / Baixo' },
  { key: 'punch', label: 'Soco (3x = Combo)' },
  { key: 'kick', label: 'Chute' },
  { key: 'block', label: 'Bloquear' },
  { key: 'dodge', label: 'Esquivar' },
  { key: 'special', label: 'Poder Especial 1' },
  { key: 'power2', label: 'Poder Especial 2' },
];

export function formatKeyCode(code: string): string {
  if (code.startsWith('Key')) return code.slice(3);
  if (code.startsWith('Digit')) return code.slice(5);
  if (code.startsWith('Numpad')) return `Num${code.slice(6)}`;
  switch (code) {
    case 'ArrowLeft':
      return '←';
    case 'ArrowRight':
      return '→';
    case 'ArrowUp':
      return '↑';
    case 'ArrowDown':
      return '↓';
    case 'Space':
      return 'Espaço';
    case 'ShiftLeft':
      return 'Shift Esq';
    case 'ShiftRight':
      return 'Shift Dir';
    case 'ControlLeft':
      return 'Ctrl Esq';
    case 'ControlRight':
      return 'Ctrl Dir';
    default:
      return code;
  }
}

export function ControlsModal({
  isOpen,
  bindings,
  onSave,
  onReset,
  onClose,
}: ControlsModalProps) {
  const [draft, setDraft] = useState<KeyBindingsConfig>(bindings);
  const [listening, setListening] = useState<{
    player: 'p1' | 'p2';
    action: keyof PlayerKeyBindings;
  } | null>(null);

  useEffect(() => {
    if (isOpen) {
      setDraft({
        p1: { ...bindings.p1 },
        p2: { ...bindings.p2 },
      });
      setListening(null);
    }
  }, [isOpen, bindings]);

  useEffect(() => {
    if (!isOpen || !listening) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopPropagation();

      if (e.code === 'Escape') {
        setListening(null);
        return;
      }

      const next: KeyBindingsConfig = {
        p1: { ...draft.p1 },
        p2: { ...draft.p2 },
      };
      next[listening.player][listening.action] = e.code;
      setDraft(next);
      onSave(next);
      setListening(null);
    };

    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [isOpen, listening, draft, onSave]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 backdrop-blur-xs">
      <div className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden border border-amber-500/45 bg-[#090c14] text-slate-100 shadow-[0_0_50px_rgba(0,0,0,0.95)]">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 bg-slate-950/90 px-4 py-3">
          <div className="flex items-center gap-2.5">
            <Keyboard className="h-4 w-4 text-amber-400" />
            <h2
              className="text-sm font-black tracking-[0.18em] text-amber-300 sm:text-base"
              style={{ fontFamily: "'Cinzel', serif" }}
            >
              CONFIGURAR CONTROLES
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                onReset();
                setListening(null);
              }}
              className="inline-flex items-center gap-1.5 border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-200 transition-colors hover:border-amber-400 hover:text-amber-300 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Restaurar Padrão
            </button>
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center justify-center border border-slate-700 bg-slate-900 p-1.5 text-slate-300 transition-colors hover:border-rose-500 hover:text-rose-300 cursor-pointer"
              aria-label="Fechar"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="grid gap-4 overflow-y-auto p-4 md:grid-cols-2">
          {/* P1 Column */}
          <div className="border border-orange-500/30 bg-slate-950/65 p-3">
            <div className="mb-2.5 flex items-center justify-between border-b border-orange-500/25 pb-1.5">
              <span className="text-xs font-black tracking-[0.18em] text-orange-400">
                PLAYER 1
              </span>
              <span className="text-[11px] text-slate-400">
                Clique no botão e pressione uma tecla
              </span>
            </div>
            <div className="space-y-1.5">
              {ACTION_LABELS.map(({ key, label }) => {
                const isListening =
                  listening?.player === 'p1' && listening.action === key;
                return (
                  <div
                    key={key}
                    className="flex items-center justify-between border border-slate-800/80 bg-slate-900/60 px-2.5 py-1.5 text-xs"
                  >
                    <span className="font-medium text-slate-200">{label}</span>
                    <button
                      type="button"
                      onClick={() => setListening({ player: 'p1', action: key })}
                      className={`min-w-[88px] border px-2.5 py-1 font-mono text-xs font-bold transition-colors cursor-pointer ${
                        isListening
                          ? 'animate-pulse border-amber-400 bg-amber-500/20 text-amber-200'
                          : 'border-slate-700 bg-slate-950 text-orange-300 hover:border-orange-400'
                      }`}
                    >
                      {isListening ? 'TECLA...' : formatKeyCode(draft.p1[key])}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* P2 Column */}
          <div className="border border-sky-500/30 bg-slate-950/65 p-3">
            <div className="mb-2.5 flex items-center justify-between border-b border-sky-500/25 pb-1.5">
              <span className="text-xs font-black tracking-[0.18em] text-sky-400">
                PLAYER 2
              </span>
              <span className="text-[11px] text-slate-400">
                ESC cancela a captura
              </span>
            </div>
            <div className="space-y-1.5">
              {ACTION_LABELS.map(({ key, label }) => {
                const isListening =
                  listening?.player === 'p2' && listening.action === key;
                return (
                  <div
                    key={key}
                    className="flex items-center justify-between border border-slate-800/80 bg-slate-900/60 px-2.5 py-1.5 text-xs"
                  >
                    <span className="font-medium text-slate-200">{label}</span>
                    <button
                      type="button"
                      onClick={() => setListening({ player: 'p2', action: key })}
                      className={`min-w-[88px] border px-2.5 py-1 font-mono text-xs font-bold transition-colors cursor-pointer ${
                        isListening
                          ? 'animate-pulse border-amber-400 bg-amber-500/20 text-amber-200'
                          : 'border-slate-700 bg-slate-950 text-sky-300 hover:border-sky-400'
                      }`}
                    >
                      {isListening ? 'TECLA...' : formatKeyCode(draft.p2[key])}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Energy System Summary */}
          <div className="border border-sky-500/35 bg-sky-950/20 px-3 py-2 text-[11px] text-slate-200 md:col-span-2">
            <span className="font-black tracking-wider text-sky-300">SISTEMA DE ENERGIA (0–100 EN): </span>
            Projéteis e poderes consomem <strong className="text-sky-200">20–35 EN</strong> e Supers consomem{' '}
            <strong className="text-amber-300">40–55 EN</strong>. A barra regenera continuamente em combate e enche mais rápido ao acertar golpes básicos (<strong className="text-emerald-300">+6 EN</strong>) ou defender (<strong className="text-emerald-300">+4 EN</strong>).
          </div>

          {/* MC Ratão Moveset Reference */}
          <div className="border border-purple-500/35 bg-purple-950/15 p-3 md:col-span-2">
            <div className="mb-2 flex items-center justify-between border-b border-purple-500/25 pb-1.5">
              <span className="text-xs font-black tracking-[0.16em] text-purple-300">
                LISTA DE GOLPES &amp; PODERES — MC RATÃO
              </span>
              <span className="text-[11px] text-amber-300/90">
                Usa Barra de Energia (regenera em combate)
              </span>
            </div>
            <div className="grid gap-3 text-[11px] text-slate-300 sm:grid-cols-3">
              <div>
                <p className="mb-1 font-bold text-amber-300">Golpes Básicos</p>
                <ul className="space-y-0.5">
                  <li>Soco: Rápido / 3x = Combo de Golpes</li>
                  <li>Frente + Soco: Soco Forte</li>
                  <li>Trás + Soco: Soco Baixo · Baixo + Soco: Gancho</li>
                  <li>Chute: Alto · Frente + Chute: Chute Forte</li>
                  <li>Trás + Chute: Baixo · Baixo + Chute: Rasteira</li>
                  <li>No Ar + Soco/Chute: Ataque Aéreo</li>
                </ul>
              </div>
              <div>
                <p className="mb-1 font-bold text-purple-300">
                  Poder 1 ({formatKeyCode(draft.p1.special)} / {formatKeyCode(draft.p2.special)})
                </p>
                <ul className="space-y-0.5">
                  <li>Neutro: Bola de Energia (20 EN)</li>
                  <li>Frente: Chute Relâmpago (30 EN)</li>
                  <li>Trás: Teleporte Ratão (25 EN)</li>
                  <li>Baixo: Explosão Ratão (45 EN)</li>
                  <li>Cima: Ratão Furacão (35 EN)</li>
                  <li>Defesa + Poder 1: Kamehameha (40 EN)</li>
                </ul>
              </div>
              <div>
                <p className="mb-1 font-bold text-cyan-300">
                  Poder 2 ({formatKeyCode(draft.p1.power2)} / {formatKeyCode(draft.p2.power2)})
                </p>
                <ul className="space-y-0.5">
                  <li>Neutro: Rato Fantasma (30 EN)</li>
                  <li>Frente: Combo Supremo (50 EN)</li>
                  <li>Trás: Aura do Ratão — Buff (35 EN)</li>
                  <li>Baixo: Kamehameha do Ratão (40 EN)</li>
                  <li>Cima: Chuva de Ratões (55 EN)</li>
                  <li>Soco + Chute no Finish Him: Fatality</li>
                </ul>
              </div>
            </div>
          </div>

          {/* Lucario Moveset Reference */}
          <div className="border border-blue-500/35 bg-blue-950/15 p-3 md:col-span-2">
            <div className="mb-2 flex items-center justify-between border-b border-blue-500/25 pb-1.5">
              <span className="text-xs font-black tracking-[0.16em] text-cyan-300">
                LISTA DE GOLPES &amp; PODERES — LUCARIO
              </span>
              <span className="text-[11px] text-sky-300/90">
                Guardião da Aura · Combo Ágil &amp; Poderes Azuis
              </span>
            </div>
            <div className="grid gap-3 text-[11px] text-slate-300 sm:grid-cols-3">
              <div>
                <p className="mb-1 font-bold text-amber-300">Golpes Básicos</p>
                <ul className="space-y-0.5">
                  <li>Soco: Rápido / 3x = Combo de Aura</li>
                  <li>Frente + Soco: Soco Forte</li>
                  <li>Trás + Soco: Médio · Baixo + Soco: Gancho</li>
                  <li>Chute: Alto · Frente + Chute: Chute Forte</li>
                  <li>Trás + Chute: Médio · Baixo + Chute: Rasteira</li>
                  <li>No Ar + Soco/Chute: Ataque Aéreo</li>
                </ul>
              </div>
              <div>
                <p className="mb-1 font-bold text-cyan-300">
                  Poder 1 ({formatKeyCode(draft.p1.special)} / {formatKeyCode(draft.p2.special)})
                </p>
                <ul className="space-y-0.5">
                  <li>Neutro: Esfera de Aura (Projétil)</li>
                  <li>Frente: Investida Aura Dash</li>
                  <li>Cima / Baixo: Pulso de Aura</li>
                </ul>
              </div>
              <div>
                <p className="mb-1 font-bold text-blue-300">
                  Poder 2 ({formatKeyCode(draft.p1.power2)} / {formatKeyCode(draft.p2.power2)})
                </p>
                <ul className="space-y-0.5">
                  <li>Neutro: Super Movimento de Aura</li>
                  <li>Frente: Investida Aura Dash</li>
                  <li>Baixo: Pulso de Aura</li>
                  <li>Soco + Chute no Finish Him: Fatality</li>
                </ul>
              </div>
            </div>
          </div>

          {/* Jotaro Moveset Reference */}
          <div className="border border-violet-500/35 bg-violet-950/15 p-3 md:col-span-2">
            <div className="mb-2 flex items-center justify-between border-b border-violet-500/25 pb-1.5">
              <span className="text-xs font-black tracking-[0.16em] text-violet-300">
                LISTA DE GOLPES &amp; PODERES — JOTARO (STAR PLATINUM)
              </span>
              <span className="text-[11px] text-amber-300/90">
                Stand de Combate · Ora Ora Rush &amp; The World
              </span>
            </div>
            <div className="grid gap-3 text-[11px] text-slate-300 sm:grid-cols-3">
              <div>
                <p className="mb-1 font-bold text-amber-300">Golpes Básicos</p>
                <ul className="space-y-0.5">
                  <li>Soco: Rápido / 3x = Combo Star Platinum</li>
                  <li>Frente + Soco: Soco Forte do Stand</li>
                  <li>Trás + Soco: Médio · Baixo + Soco: Gancho</li>
                  <li>Chute: Alto · Frente + Chute: Chute Duplo</li>
                  <li>Trás + Chute: Baixo · Baixo + Chute: Rasteira</li>
                  <li>No Ar + Soco/Chute: Ataque Aéreo</li>
                </ul>
              </div>
              <div>
                <p className="mb-1 font-bold text-violet-300">
                  Poder 1 ({formatKeyCode(draft.p1.special)} / {formatKeyCode(draft.p2.special)})
                </p>
                <ul className="space-y-0.5">
                  <li>Neutro: Star Finger / Ora Blast (Projétil)</li>
                  <li>Frente: Ora Ora Rush (Sequência Rápida)</li>
                  <li>Cima / Baixo: Star Slam (Impacto no Solo)</li>
                </ul>
              </div>
              <div>
                <p className="mb-1 font-bold text-amber-300">
                  Poder 2 ({formatKeyCode(draft.p1.power2)} / {formatKeyCode(draft.p2.power2)})
                </p>
                <ul className="space-y-0.5">
                  <li>Neutro: Star Platinum: The World (Congela o Tempo)</li>
                  <li>Frente: Ora Ora Rush</li>
                  <li>Baixo: Star Slam</li>
                  <li>Soco + Chute no Finish Him: Fatality</li>
                </ul>
              </div>
            </div>
          </div>

          {/* Barbie Moveset Reference */}
          <div className="border border-pink-500/35 bg-pink-950/15 p-3 md:col-span-2">
            <div className="mb-2 flex items-center justify-between border-b border-pink-500/25 pb-1.5">
              <span className="text-xs font-black tracking-[0.16em] text-pink-300">
                LISTA DE GOLPES &amp; PODERES — BARBIE
              </span>
              <span className="text-[11px] text-pink-200/90">
                Poder Rosa · Combo Ágil &amp; Magia Estelar
              </span>
            </div>
            <div className="grid gap-3 text-[11px] text-slate-300 sm:grid-cols-3">
              <div>
                <p className="mb-1 font-bold text-amber-300">Golpes Básicos</p>
                <ul className="space-y-0.5">
                  <li>Soco: Rápido / 3x = Combo Estelar</li>
                  <li>Frente + Soco: Soco Forte</li>
                  <li>Trás + Soco: Médio · Baixo + Soco: Gancho</li>
                  <li>Chute: Alto · Frente + Chute: Chute Forte</li>
                  <li>Trás + Chute: Baixo · Baixo + Chute: Rasteira</li>
                  <li>No Ar + Soco/Chute: Ataque Aéreo</li>
                </ul>
              </div>
              <div>
                <p className="mb-1 font-bold text-pink-300">
                  Poder 1 ({formatKeyCode(draft.p1.special)} / {formatKeyCode(draft.p2.special)})
                </p>
                <ul className="space-y-0.5">
                  <li>Neutro: Raio de Estrelas (Projétil Rosa)</li>
                  <li>Frente: Investida Star Dash</li>
                  <li>Cima / Baixo: Pulso de Coração</li>
                </ul>
              </div>
              <div>
                <p className="mb-1 font-bold text-rose-300">
                  Poder 2 ({formatKeyCode(draft.p1.power2)} / {formatKeyCode(draft.p2.power2)})
                </p>
                <ul className="space-y-0.5">
                  <li>Neutro: Super Movimento Poder Rosa</li>
                  <li>Frente: Investida Star Dash</li>
                  <li>Baixo: Pulso de Coração</li>
                  <li>Soco + Chute no Finish Him: Fatality</li>
                </ul>
              </div>
            </div>
          </div>

          {/* Zé Gotinha Moveset Reference */}
          <div className="border border-sky-400/35 bg-sky-950/15 p-3 md:col-span-2">
            <div className="mb-2 flex items-center justify-between border-b border-sky-400/25 pb-1.5">
              <span className="text-xs font-black tracking-[0.16em] text-sky-300">
                LISTA DE GOLPES &amp; PODERES — ZÉ GOTINHA
              </span>
              <span className="text-[11px] text-cyan-200/90">
                Guardião do SUS · Escudo Cruz &amp; Onda Azul
              </span>
            </div>
            <div className="grid gap-3 text-[11px] text-slate-300 sm:grid-cols-3">
              <div>
                <p className="mb-1 font-bold text-amber-300">Golpes Básicos</p>
                <ul className="space-y-0.5">
                  <li>Soco: Rápido / 3x = Combo SUS</li>
                  <li>Frente + Soco: Soco Forte</li>
                  <li>Trás + Soco: Médio · Baixo + Soco: Gancho</li>
                  <li>Chute: Alto · Frente + Chute: Chute Forte</li>
                  <li>Trás + Chute: Médio · Baixo + Chute: Rasteira</li>
                  <li>No Ar + Soco/Chute: Ataque Aéreo</li>
                </ul>
              </div>
              <div>
                <p className="mb-1 font-bold text-sky-300">
                  Poder 1 ({formatKeyCode(draft.p1.special)} / {formatKeyCode(draft.p2.special)})
                </p>
                <ul className="space-y-0.5">
                  <li>Neutro: Raio da Vacina (Projétil Azul)</li>
                  <li>Frente: Investida Escudo do SUS</li>
                  <li>Cima / Baixo: Pulso Imunizante</li>
                </ul>
              </div>
              <div>
                <p className="mb-1 font-bold text-cyan-300">
                  Poder 2 ({formatKeyCode(draft.p1.power2)} / {formatKeyCode(draft.p2.power2)})
                </p>
                <ul className="space-y-0.5">
                  <li>Neutro: Super Onda do SUS</li>
                  <li>Frente: Investida Escudo do SUS</li>
                  <li>Baixo: Pulso Imunizante</li>
                  <li>Soco + Chute no Finish Him: Fatality</li>
                </ul>
              </div>
            </div>
          </div>

          {/* Ghost Face Moveset Reference */}
          <div className="border border-red-600/40 bg-red-950/15 p-3 md:col-span-2">
            <div className="mb-2 flex items-center justify-between border-b border-red-600/25 pb-1.5">
              <span className="text-xs font-black tracking-[0.16em] text-red-400">
                LISTA DE GOLPES &amp; PODERES — GHOST FACE
              </span>
              <span className="text-[11px] text-rose-200/90">
                Lâmina da Noite · Faca Arremessada &amp; Investida Sombria
              </span>
            </div>
            <div className="grid gap-3 text-[11px] text-slate-300 sm:grid-cols-3">
              <div>
                <p className="mb-1 font-bold text-amber-300">Golpes Básicos</p>
                <ul className="space-y-0.5">
                  <li>Soco: Corte Rápido / 3x = Combo Faca</li>
                  <li>Frente + Soco: Golpe Forte</li>
                  <li>Trás + Soco: Corte Médio · Baixo + Soco: Gancho</li>
                  <li>Chute: Alto · Frente + Chute: Chute Sangrento</li>
                  <li>Trás + Chute: Médio · Baixo + Chute: Rasteira</li>
                  <li>No Ar + Soco/Chute: Ataque Aéreo</li>
                </ul>
              </div>
              <div>
                <p className="mb-1 font-bold text-red-400">
                  Poder 1 ({formatKeyCode(draft.p1.special)} / {formatKeyCode(draft.p2.special)})
                </p>
                <ul className="space-y-0.5">
                  <li>Neutro: Faca Arremessada (Projétil)</li>
                  <li>Frente: Investida Sombria</li>
                  <li>Cima / Baixo: Corte Carmesim</li>
                </ul>
              </div>
              <div>
                <p className="mb-1 font-bold text-rose-300">
                  Poder 2 ({formatKeyCode(draft.p1.power2)} / {formatKeyCode(draft.p2.power2)})
                </p>
                <ul className="space-y-0.5">
                  <li>Neutro: Frenesi Carmesim (Super)</li>
                  <li>Frente: Investida Sombria</li>
                  <li>Baixo: Corte Carmesim</li>
                  <li>Soco + Chute no Finish Him: Fatality</li>
                </ul>
              </div>
            </div>
          </div>

          {/* Arrogante Moveset Reference */}
          <div className="border border-yellow-400/40 bg-emerald-950/15 p-3 md:col-span-2">
            <div className="mb-2 flex items-center justify-between border-b border-yellow-400/25 pb-1.5">
              <span className="text-xs font-black tracking-[0.16em] text-yellow-300">
                LISTA DE GOLPES &amp; PODERES — ARROGANTE
              </span>
              <span className="text-[11px] text-emerald-200/90">
                Camisa 10 · Bola Meteoro &amp; Coroa Dourada
              </span>
            </div>
            <div className="grid gap-3 text-[11px] text-slate-300 sm:grid-cols-3">
              <div>
                <p className="mb-1 font-bold text-amber-300">Golpes Básicos</p>
                <ul className="space-y-0.5">
                  <li>Soco: Rápido / 3x = Combo Camisa 10</li>
                  <li>Frente + Soco: Soco Forte</li>
                  <li>Trás + Soco: Médio · Baixo + Soco: Voleio Gancho</li>
                  <li>Chute: Alto · Frente + Chute: Bicicleta Azul</li>
                  <li>Trás + Chute: Médio · Baixo + Chute: Carrinho Rasteira</li>
                  <li>No Ar + Soco/Chute: Chute Aéreo</li>
                </ul>
              </div>
              <div>
                <p className="mb-1 font-bold text-yellow-300">
                  Poder 1 ({formatKeyCode(draft.p1.special)} / {formatKeyCode(draft.p2.special)})
                </p>
                <ul className="space-y-0.5">
                  <li>Neutro: Bola Meteoro Azul (Projétil)</li>
                  <li>Frente: Arrancada da Coroa Dourada</li>
                  <li>Cima / Baixo: Carrinho Meteoro Gigante</li>
                </ul>
              </div>
              <div>
                <p className="mb-1 font-bold text-emerald-300">
                  Poder 2 ({formatKeyCode(draft.p1.power2)} / {formatKeyCode(draft.p2.power2)})
                </p>
                <ul className="space-y-0.5">
                  <li>Neutro: Blitz Camisa 10 (Super)</li>
                  <li>Frente: Arrancada da Coroa Dourada</li>
                  <li>Baixo: Carrinho Meteoro Gigante</li>
                  <li>Soco + Chute no Finish Him: Fatality</li>
                </ul>
              </div>
            </div>
          </div>

          {/* Xandynho Moveset Reference */}
          <div className="border border-cyan-400/40 bg-indigo-950/20 p-3 md:col-span-2">
            <div className="mb-2 flex items-center justify-between border-b border-cyan-400/25 pb-1.5">
              <span className="text-xs font-black tracking-[0.16em] text-cyan-300">
                LISTA DE GOLPES &amp; PODERES — XANDYNHO
              </span>
              <span className="text-[11px] text-violet-200/90">
                Mestre do Teclado · Sem soco ou chute — só música do teclado
              </span>
            </div>
            <div className="grid gap-3 text-[11px] text-slate-300 sm:grid-cols-3">
              <div>
                <p className="mb-1 font-bold text-amber-300">Ataques Musicais</p>
                <ul className="space-y-0.5">
                  <li>Botão 1: Nota Rápida / 3x = Acorde Sonoro</li>
                  <li>Frente + Botão 1: Onda Musical</li>
                  <li>Trás + Botão 1: Acorde · Baixo + Botão 1: Pilar Sonoro</li>
                  <li>Botão 2: Espinhos Sônicos · Frente + Botão 2: Onda Musical</li>
                  <li>Trás + Botão 2: Acorde · Baixo + Botão 2: Bass Drop</li>
                  <li>No Ar + Botão 1/2: Keytar Dash Aéreo</li>
                </ul>
              </div>
              <div>
                <p className="mb-1 font-bold text-cyan-300">
                  Poder 1 ({formatKeyCode(draft.p1.special)} / {formatKeyCode(draft.p2.special)})
                </p>
                <ul className="space-y-0.5">
                  <li>Neutro: Onda de Notas (Projétil)</li>
                  <li>Frente: Keytar Dash Rush</li>
                  <li>Cima / Baixo: Bass Drop (Impacto Roxo)</li>
                </ul>
              </div>
              <div>
                <p className="mb-1 font-bold text-violet-300">
                  Poder 2 ({formatKeyCode(draft.p1.power2)} / {formatKeyCode(draft.p2.power2)})
                </p>
                <ul className="space-y-0.5">
                  <li>Neutro: Sinfonia Suprema (Super)</li>
                  <li>Frente: Keytar Dash Rush</li>
                  <li>Baixo: Bass Drop</li>
                  <li>Botão 1 + Botão 2 no Finish Him: Concerto Fatal</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
