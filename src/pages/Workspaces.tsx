import React from 'react';
import { Code2, ShieldAlert, Gamepad2, RefreshCw, CircleDot, Brain, Film } from 'lucide-react';
import type { StackItem } from '../types/krnl';

interface WorkspacesProps {
  stacks: StackItem[];
  loading: boolean;
  onRefresh: () => void;
}

export const Workspaces: React.FC<WorkspacesProps> = ({ stacks, loading, onRefresh }) => {
  const gameStacks = stacks.filter((s) => s.category === 'gaming');
  const aiStacks = stacks.filter((s) => s.category === 'ai');
  const creatorStacks = stacks.filter((s) => s.category === 'creator');
  const devStacks = stacks.filter((s) => s.category === 'dev');
  const secStacks = stacks.filter((s) => s.category === 'cybersec');

  const renderSection = (
    title: string,
    subtitle: string,
    icon: React.ReactNode,
    items: StackItem[]
  ) => (
    <div className="rounded-2xl bg-[#110E1B] border border-[#282042] p-5">
      <div className="flex items-center gap-2.5 mb-1">
        {icon}
        <h2 className="text-base font-bold text-white">{title}</h2>
      </div>
      <p className="text-xs text-zinc-400 mb-4">{subtitle}</p>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {items.map((item) => (
          <div
            key={item.id}
            className="p-3.5 rounded-xl bg-[#161224] border border-[#292145] flex items-center justify-between gap-3"
          >
            <div className="min-w-0">
              <div className="text-sm font-bold text-zinc-100 truncate">{item.name}</div>
              <div className="text-xs font-mono text-zinc-500 truncate mt-0.5" title={item.detail}>
                {item.detail}
              </div>
            </div>

            <div className="shrink-0">
              {item.running ? (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-mono bg-purple-500/15 text-purple-300 border border-purple-500/30">
                  <CircleDot className="w-3 h-3 animate-pulse text-fuchsia-400" />
                  RODANDO
                </span>
              ) : item.installed ? (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-mono bg-zinc-800 text-zinc-400 border border-zinc-700">
                  PARADO
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-mono bg-zinc-900 text-zinc-600 border border-zinc-800">
                  AUSENTE
                </span>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-extrabold text-white">
            Detector de Ecossistemas (Jogos, IA Local, Vídeo/Adobe & Dev)
          </h1>
          <p className="text-xs text-zinc-400 mt-1">
            Monitoramento em tempo real de motores de jogos, servidores LLM/CUDA, suítes de edição de vídeo e containers Dev.
          </p>
        </div>

        <button
          onClick={onRefresh}
          disabled={loading}
          className="px-4 py-2 rounded-xl bg-[#161224] hover:bg-purple-600/20 border border-purple-500/30 text-xs font-semibold text-purple-200 flex items-center gap-2 transition-colors disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          Re-escanear
        </button>
      </div>

      {renderSection(
        'Jogos & Launchers (Steam / Epic / Riot)',
        'Status dos principais launchers e jogos competitivos em execução.',
        <Gamepad2 className="w-4 h-4 text-purple-400" />,
        gameStacks
      )}

      {renderSection(
        'IA Local, LLMs & CUDA Workstation',
        'Servidores locais de inferência (Ollama, LM Studio, PyTorch/ComfyUI) que utilizam a VRAM da sua GPU RTX.',
        <Brain className="w-4 h-4 text-fuchsia-400" />,
        aiStacks
      )}

      {renderSection(
        'Edição de Vídeo, Pacote Adobe & Render 3D',
        'Suítes criativas (Premiere Pro, After Effects, DaVinci Resolve, Blender & OBS NVENC).',
        <Film className="w-4 h-4 text-violet-400" />,
        creatorStacks
      )}

      {renderSection(
        'Software Development Stack',
        'Runtimes, containers Docker, WSL2 e bancos de dados SQL/NoSQL.',
        <Code2 className="w-4 h-4 text-emerald-400" />,
        devStacks
      )}

      {renderSection(
        'Cybersecurity & Virtualization Labs',
        'Serviços de virtualização (VMware) e drivers de captura de pacotes (Npcap).',
        <ShieldAlert className="w-4 h-4 text-amber-400" />,
        secStacks
      )}
    </div>
  );
};
