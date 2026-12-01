import React, { useState } from 'react';
import {
  Zap,
  RotateCcw,
  ShieldPlus,
  Check,
  AlertTriangle,
  Flame,
  Mouse,
  Monitor,
  Wifi,
  Plus,
  Brain,
  Film,
} from 'lucide-react';
import type { PowerPlan, TweakInfo } from '../types/krnl';

interface TweaksProps {
  tweaks: TweakInfo[];
  powerPlans: PowerPlan[];
  onToggleTweak: (id: string, enable: boolean) => Promise<void>;
  onRollback: () => Promise<void>;
  onCreateRestorePoint: () => Promise<void>;
  onSetPowerPlan: (guid: string) => Promise<void>;
  onCreateUltimatePlan: () => Promise<void>;
}

type CategoryFilter =
  | 'all'
  | 'p1_cs2'
  | 'ai_cuda'
  | 'video_adobe'
  | 'mouse_kb'
  | 'gpu'
  | 'network'
  | 'windows';

export const Tweaks: React.FC<TweaksProps> = ({
  tweaks,
  powerPlans,
  onToggleTweak,
  onRollback,
  onCreateRestorePoint,
  onSetPowerPlan,
  onCreateUltimatePlan,
}) => {
  const [busyId, setBusyId] = useState<string | null>(null);
  const [filter, setFilter] = useState<CategoryFilter>('all');

  const handleToggle = async (t: TweakInfo) => {
    setBusyId(t.id);
    await onToggleTweak(t.id, !t.enabled);
    setBusyId(null);
  };

  const filtered = filter === 'all' ? tweaks : tweaks.filter((t) => t.category === filter);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-extrabold text-white">
            Ajustes de Latência, Mouse, Teclado, GPU & Rede
          </h1>
          <p className="text-xs text-[#aaa99f] mt-1">
            Altera configurações do Windows. A restauração exata dos valores anteriores não está disponível.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={onCreateRestorePoint}
            className="px-3.5 py-2 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-emerald-300 text-xs font-semibold flex items-center gap-1.5 transition-colors"
          >
            <ShieldPlus className="w-3.5 h-3.5" />
            Ponto de Restauração
          </button>

          <button
            onClick={onRollback}
            className="px-3.5 py-2 rounded-xl bg-purple-500/15 hover:bg-purple-500/25 border border-purple-500/30 text-purple-200 text-xs font-semibold flex items-center gap-1.5 transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Restauração exata indisponível
          </button>
        </div>
      </div>

      {/* Category Filter Pills (Windows, CS2 P1, IA Local, Vídeo & Adobe, Mouse & Teclado, Placa de Vídeo, Rede) */}
      <div className="flex flex-wrap items-center gap-2">
        {[
          { id: 'all', label: 'Todos os Ajustes', icon: Zap },
          { id: 'p1_cs2', label: 'Gamer & FPS (1% Low)', icon: Flame },
          { id: 'ai_cuda', label: 'IA Local & CUDA', icon: Brain },
          { id: 'video_adobe', label: 'Vídeo, Adobe & 3D', icon: Film },
          { id: 'mouse_kb', label: 'Mouse & Teclado', icon: Mouse },
          { id: 'gpu', label: 'Placa de Vídeo (GPU)', icon: Monitor },
          { id: 'network', label: 'Rede & Sub-tick', icon: Wifi },
        ].map((cat) => {
          const Icon = cat.icon;
          const active = filter === cat.id;
          return (
            <button
              key={cat.id}
              onClick={() => setFilter(cat.id as CategoryFilter)}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 border transition-all ${
                active
                  ? 'bg-gradient-to-r from-purple-600 to-fuchsia-600 text-white border-purple-400 shadow-lg shadow-purple-600/25'
                  : 'bg-[#130F21] text-zinc-400 border-[#282042] hover:text-zinc-200 hover:border-purple-500/30'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {cat.label}
            </button>
          );
        })}
      </div>

      {/* Registry Tweaks Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {filtered.map((t) => (
          <div
            key={t.id}
            className="rounded-2xl bg-[#110E1B] border border-[#282042] hover:border-purple-500/40 p-4 flex flex-col justify-between gap-4 transition-colors"
          >
            <div>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-sm font-bold text-white">{t.name}</h3>
                    <span
                      className={`text-[10px] font-mono font-bold px-1.5 py-0.5 rounded border ${
                        t.risk === 'low'
                          ? 'bg-purple-500/15 text-purple-300 border-purple-500/30'
                          : 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                      }`}
                    >
                      {t.risk === 'low' ? 'IMPACTO VARIÁVEL' : 'AVANÇADO'}
                    </span>
                  </div>
                  <p className="text-xs text-zinc-400 mt-1.5 leading-relaxed">{t.description}</p>
                </div>

                <button
                  disabled={busyId === t.id}
                  onClick={() => handleToggle(t)}
                  className={`shrink-0 w-12 h-6 rounded-full p-0.5 transition-colors relative ${
                    t.enabled ? 'bg-purple-500' : 'bg-zinc-700'
                  } disabled:opacity-50`}
                  aria-label={`Alternar ${t.name}`}
                >
                  <div
                    className={`w-5 h-5 rounded-full bg-white transition-transform ${
                      t.enabled ? 'translate-x-6' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
            </div>

            <div className="pt-3 border-t border-[#221B38] flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono">
              <span className="text-zinc-500 truncate max-w-[65%]" title={t.target}>
                {t.target}
              </span>
              <span className={t.enabled ? 'text-purple-300 font-bold' : 'text-zinc-400'}>
                Atual: {t.currentValue}
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* Power Plans Section */}
      <div className="rounded-2xl bg-[#110E1B] border border-[#282042] p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div>
            <div className="flex items-center gap-2">
              <Zap className="w-4 h-4 text-purple-400" />
              <h2 className="text-sm font-bold text-white">Planos de energia</h2>
            </div>
            <p className="text-xs text-zinc-400 mt-0.5">
              Para experimentar outro plano de energia, use o <strong>Atlas Power Scheme</strong> ou crie o{' '}
              <strong>Elefante Control</strong>. Compare o desempenho no seu jogo.
            </p>
          </div>

          <button
            onClick={onCreateUltimatePlan}
            className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-purple-600 to-fuchsia-600 hover:from-purple-500 hover:to-fuchsia-500 text-white text-xs font-bold flex items-center gap-1.5 shrink-0 shadow-md shadow-purple-600/25"
          >
            <Plus className="w-3.5 h-3.5" />
            Criar plano Elefante Control
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {powerPlans.map((plan) => (
            <button
              key={plan.guid}
              onClick={() => onSetPowerPlan(plan.guid)}
              className={`p-4 rounded-xl border text-left transition-all flex flex-col justify-between gap-2 ${
                plan.active
                  ? 'bg-purple-500/15 border-purple-400/50 text-white shadow-md shadow-purple-950/30'
                  : 'bg-[#161224] border-[#292145] text-zinc-300 hover:border-purple-500/40'
              }`}
            >
              <div className="flex items-center justify-between w-full">
                <div className="min-w-0 pr-2">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold truncate">{plan.name}</span>
                    {plan.isOptimalForFps && (
                      <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                        PLANO DE ENERGIA
                      </span>
                    )}
                  </div>
                  <div className="text-[10px] font-mono text-zinc-500 truncate mt-0.5">{plan.guid}</div>
                </div>
                {plan.active && <Check className="w-4 h-4 text-purple-400 shrink-0" />}
              </div>

              {plan.warning && (
                <div className="text-[11px] text-amber-300 bg-amber-500/10 border border-amber-500/25 rounded-lg p-2 flex items-start gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                  <span>{plan.warning}</span>
                </div>
              )}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
