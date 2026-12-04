import React from 'react';
import {
  Gauge,
  Gamepad2,
  Flag,
  Zap,
  Wrench,
  Layers,
  Cpu,
  Code2,
  Brain,
  Film,
  Coffee,
  Mic,
} from 'lucide-react';
import type { NavTab, WorkloadProfileId } from '../types/krnl';
import elefantePurple from '../assets/elefante-purple.png';

export type { NavTab };

interface SidebarProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  activeMode: 'dev' | 'gaming';
  activeProfile: WorkloadProfileId;
  onOpenPix: () => void;
}

const navItems: {
  id: NavTab;
  label: string;
  sub: string;
  badge?: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'dashboard', label: 'Visão geral', sub: 'Perfis & Telemetria', badge: '1-CLIQUE', icon: Gauge },
  { id: 'games', label: 'Meus jogos', sub: 'Núcleos, GPU & Prioridade', icon: Gamepad2 },
  { id: 'debloat', label: 'Windows enxuto', sub: 'Debloat & Privacidade', icon: Flag },
  { id: 'tweaks', label: 'Ajustes do sistema', sub: 'Latência, Periféricos & Rede', icon: Zap },
  { id: 'devtools', label: 'Reparo & setup', sub: 'Caches, SFC & Pós-Format', icon: Wrench },
  { id: 'workspaces', label: 'Stacks & dev', sub: 'Docker, WSL2 & Bancos', icon: Layers },
  { id: 'hardware', label: 'Meu hardware', sub: 'CPU, GPU & Memória', icon: Cpu },
  { id: 'audio', label: 'Áudio & mic', sub: 'Ganho, portão & cabo virtual', icon: Mic },
];

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  onSelectTab,
  activeProfile,
  onOpenPix,
}) => {
  const renderProfileBadge = () => {
    switch (activeProfile) {
      case 'gamer':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[2px] bg-[#7350b9]/20 text-[#d4c5e7] border border-[#7350b9]/45 font-mono text-[10px]">
            <Gamepad2 className="w-3 h-3 text-[#bba2e9]" />
            Gamer & FPS
          </span>
        );
      case 'ai_local':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[2px] bg-[#7350b9]/20 text-[#d4c5e7] border border-[#7350b9]/45 font-mono text-[10px]">
            <Brain className="w-3 h-3 text-[#bba2e9]" />
            IA Local & CUDA
          </span>
        );
      case 'video_adobe':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[2px] bg-[#7350b9]/20 text-[#d4c5e7] border border-[#7350b9]/45 font-mono text-[10px]">
            <Film className="w-3 h-3 text-[#bba2e9]" />
            Vídeo & Adobe
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[2px] bg-[#2a292e] text-[#efeee9] border border-[#45453d] font-mono text-[10px]">
            <Code2 className="w-3 h-3 text-[#bba2e9]" />
            Dev & Stack
          </span>
        );
    }
  };

  return (
    <aside className="w-64 bg-[#161615] border-r border-[#32322e] flex flex-col justify-between p-4 select-none">
      <div>
        {/* Brand Card */}
        <div className="mb-5 p-3.5 rounded-[2px] bg-[#242326] border border-[#363632]">
          <div className="flex items-center gap-3">
            <img
              src={elefantePurple}
              alt="Elefante Control"
              className="w-10 h-10 object-contain"
            />
            <div>
              <div className="text-sm font-bold text-[#efeee9] tracking-tight">Elefante Control</div>
              <div className="text-[10px] text-[#aaa99f] font-mono uppercase tracking-wider">
                Seu PC. No seu ritmo.
              </div>
            </div>
          </div>

          <div className="mt-3 pt-2.5 border-t border-[#363632] flex items-center justify-between text-xs">
            <span className="text-[10px] font-mono uppercase text-[#aaa99f]">Perfil Ativo:</span>
            {renderProfileBadge()}
          </div>
        </div>

        {/* Navigation Links */}
        <nav className="space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                data-tab={item.id}
                onClick={() => onSelectTab(item.id)}
                className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-[2px] text-left transition-colors border ${
                  active
                    ? 'bg-[#242326] border-[#7350b9] text-[#efeee9]'
                    : 'border-transparent text-[#aaa99f] hover:bg-[#1f1e20] hover:text-[#efeee9]'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-[#bba2e9]' : 'text-[#77776e]'}`} />
                  <div className="min-w-0">
                    <div className="text-xs font-semibold leading-tight truncate">{item.label}</div>
                    <div className="text-[10px] text-[#77776e] leading-tight mt-0.5 truncate">{item.sub}</div>
                  </div>
                </div>
                {item.badge && (
                  <span
                    className={`px-1.5 py-0.5 rounded-[2px] text-[9px] font-mono font-medium shrink-0 ${
                      active
                        ? 'bg-[#7350b9] text-[#efeee9]'
                        : 'bg-[#242326] text-[#bba2e9] border border-[#363632]'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      <div className="pt-3 border-t border-[#32322e] text-[11px] font-mono space-y-2.5">
        <div className="flex items-center justify-between text-[#aaa99f]">
          <span>Telemetria</span>
          <span className="text-[#bba2e9]">● Telemetria ativa</span>
        </div>

        <button
          onClick={onOpenPix}
          className="w-full px-3 py-2.5 rounded-[2px] bg-[#242326] hover:bg-[#2a292e] border border-[#363632] hover:border-[#7350b9] text-left flex items-center justify-between gap-2 transition-colors"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <Coffee className="w-3.5 h-3.5 text-[#bba2e9] shrink-0" />
            <div className="min-w-0">
              <div className="text-[11px] font-semibold text-[#efeee9] leading-tight">Apoiar o projeto</div>
              <div className="text-[9px] text-[#aaa99f] leading-tight mt-0.5">100% Gratuito · Pix</div>
            </div>
          </div>
          <span className="text-[9px] font-mono px-1.5 py-0.5 rounded-[2px] bg-[#1c1c1b] border border-[#363632] text-[#bba2e9]">
            CAFÉ
          </span>
        </button>
      </div>
    </aside>
  );
};
