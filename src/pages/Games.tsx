import React, { useState } from 'react';
import {
  Gamepad2,
  Sliders,
  Play,
  Plus,
  RefreshCw,
  Cpu,
  Zap,
  Monitor,
  FolderOpen,
  X,
  Flame,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
} from 'lucide-react';
import type { Cs2VideoProfile, DetectedGame, GameSpecificSettings } from '../types/krnl';
import elefantePurple from '../assets/elefante-purple.png';

interface GamesProps {
  games: DetectedGame[];
  cs2Profiles: Cs2VideoProfile[];
  onRefreshGames: () => Promise<void>;
  onAddCustomGame: (exePath: string, name?: string) => Promise<void>;
  onSaveGameSettings: (gameId: string, settings: GameSpecificSettings) => Promise<void>;
  onPrepareAndLaunch: (gameId: string) => Promise<void>;
  onOptimizeCs2Video: () => Promise<void>;
}

export const Games: React.FC<GamesProps> = ({
  games,
  cs2Profiles,
  onRefreshGames,
  onAddCustomGame,
  onSaveGameSettings,
  onPrepareAndLaunch,
  onOptimizeCs2Video,
}) => {
  const [editingGame, setEditingGame] = useState<DetectedGame | null>(null);
  const [draftSettings, setDraftSettings] = useState<GameSpecificSettings | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [customExe, setCustomExe] = useState('');
  const [customName, setCustomName] = useState('');
  const [launchingId, setLaunchingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [optimizingCs2, setOptimizingCs2] = useState(false);

  const openGameModal = (g: DetectedGame) => {
    setEditingGame(g);
    setDraftSettings({ ...g.settings, performanceCoresOnly: false });
  };

  const handleSaveModal = async () => {
    if (!editingGame || !draftSettings) return;
    setSaving(true);
    await onSaveGameSettings(editingGame.id, draftSettings);
    setSaving(false);
    setEditingGame(null);
  };

  const handleLaunch = async (gameId: string) => {
    setLaunchingId(gameId);
    await onPrepareAndLaunch(gameId);
    setLaunchingId(null);
  };

  const handleAddGameSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customExe.trim()) return;
    await onAddCustomGame(customExe.trim(), customName.trim() || undefined);
    setCustomExe('');
    setCustomName('');
    setShowAddModal(false);
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-purple-500/15 border border-purple-500/30 flex items-center justify-center text-purple-400">
            <Gamepad2 className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-white">Jogos & Perfis de Agendamento</h1>
            <p className="text-xs text-zinc-400 mt-0.5">
              Seus jogos instalados, com "Preparar e jogar" e ajustes individuais de núcleos, prioridade e GPU dedicada.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={() => setShowAddModal(true)}
            className="px-3.5 py-2 rounded-xl bg-[#161224] hover:bg-purple-600/20 border border-purple-500/30 text-xs font-semibold text-purple-200 flex items-center gap-1.5 transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            Adicionar jogo (.exe)...
          </button>
          <button
            onClick={onRefreshGames}
            className="px-3.5 py-2 rounded-xl bg-[#161224] hover:bg-[#1E1830] border border-[#2B2248] text-xs font-medium text-zinc-300 flex items-center gap-1.5 transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Procurar de novo
          </button>
        </div>
      </div>

      {/* CS2 VProf & cs2_video.txt Analyzer Panel */}
      {cs2Profiles.length > 0 && (
        <div className="rounded-2xl bg-gradient-to-r from-[#161026] via-[#1B1330] to-[#161026] border border-purple-500/40 p-5 shadow-lg shadow-purple-950/30">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-[#363632]">
            <div>
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-[2px] bg-[#1c1c1b] border border-[#45453d] text-[#bba2e9] text-[10px] font-mono uppercase mb-2">
                <Flame className="w-3 h-3" />
                Módulo detectado automaticamente: Counter-Strike 2
              </div>
              <h2 className="text-base font-bold text-white">
                Configurações do Counter-Strike 2 ({cs2Profiles.length} conta(s) Steam detectada(s))
              </h2>
              <p className="text-xs text-zinc-300 mt-1">
                Configurações encontradas nos arquivos <code className="text-purple-300">cs2_video.txt</code>. Não há medição de FPS ou frametime nesta tela.
              </p>
            </div>

            <button
              disabled={optimizingCs2}
              onClick={async () => {
                const accounts = cs2Profiles.map((profile) => profile.accountId).join(', ');
                if (!window.confirm(`Contas Steam: ${accounts}. Serão alteradas, quando presentes, as opções de tela cheia, VSync, Reflex, partículas, oclusão de ambiente, shaders, parallax e FSR. Um backup .elefante.bak será criado apenas se ainda não existir; um backup antigo não é atualizado. O resultado depende do hardware. Continuar?`)) return;
                setOptimizingCs2(true);
                try { await onOptimizeCs2Video(); } finally { setOptimizingCs2(false); }
              }}
              className="px-4 py-3 rounded-xl bg-gradient-to-r from-purple-600 to-fuchsia-600 hover:from-purple-500 hover:to-fuchsia-500 text-white font-bold text-xs flex items-center gap-2 shrink-0 shadow-lg shadow-purple-600/30 transition-all disabled:opacity-50"
            >
              <Sparkles className="w-4 h-4" />
              {optimizingCs2 ? 'Otimizando cs2_video.txt...' : 'Ajustar configurações de vídeo do CS2'}
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mt-4">
            {cs2Profiles.map((prof) => (
              <div
                key={prof.accountId}
                className="rounded-xl bg-[#0E0B18] border border-[#2B2248] p-4 flex flex-col justify-between gap-3"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-mono font-bold text-purple-300">
                      Steam Account ID: {prof.accountId} ({prof.resolution})
                    </span>
                    {prof.isOptimizedForP1 ? (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3" /> PERFIL CORRESPONDENTE
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/15 text-amber-300 border border-amber-500/30 flex items-center gap-1">
                        <AlertTriangle className="w-3 h-3" /> {prof.issues.length} DIFERENÇA(S) DO PERFIL
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-3 gap-2 mt-3 text-[11px] font-mono">
                    <div className="p-2 rounded-lg bg-[#151122] border border-[#241D3A]">
                      <div className="text-zinc-500 text-[10px]">Modo de Tela</div>
                      <div className={prof.fullscreenExclusive ? 'text-emerald-300 font-bold' : 'text-amber-300 font-bold'}>
                        {prof.fullscreenExclusive ? 'Tela Cheia Excl.' : 'Janela s/ Bordas'}
                      </div>
                    </div>
                    <div className="p-2 rounded-lg bg-[#151122] border border-[#241D3A]">
                      <div className="text-zinc-500 text-[10px]">NVIDIA Reflex</div>
                      <div className="text-purple-200 font-bold">{prof.reflexMode}</div>
                    </div>
                    <div className="p-2 rounded-lg bg-[#151122] border border-[#241D3A]">
                      <div className="text-zinc-500 text-[10px]">Partículas / AO</div>
                      <div className="text-purple-200 font-bold">
                        {prof.particleDetail} / {prof.ambientOcclusion}
                      </div>
                    </div>
                  </div>

                  {prof.issues.length > 0 && (
                    <ul className="mt-3 space-y-1 text-[11px] text-amber-200/90">
                      {prof.issues.map((iss, idx) => (
                        <li key={idx} className="flex items-start gap-1.5">
                          <span className="text-fuchsia-400">•</span>
                          <span>{iss}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="text-[10px] font-mono text-zinc-500 truncate" title={prof.filePath}>
                  {prof.filePath}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Games Grid (Like Galdino Control's "Meus jogos") */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-xs font-mono uppercase tracking-wider text-purple-300">
            Meus Jogos ({games.length} jogo(s))
          </h2>
          <span className="text-[11px] text-zinc-500">
            A compatibilidade com anti-cheat depende do jogo.
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
          {games.map((g) => (
            <div
              key={g.id}
              className="rounded-2xl bg-[#120E1E] border border-[#292145] hover:border-purple-500/60 overflow-hidden flex flex-col justify-between transition-all group shadow-lg"
            >
              {/* Game Vertical Cover Art */}
              <div className="relative h-64 bg-gradient-to-br from-purple-900/40 via-[#151024] to-fuchsia-950/40 overflow-hidden flex items-center justify-center">
                {g.coverUrl ? (
                  <img
                    src={g.coverUrl}
                    alt={g.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    onError={(e) => {
                      (e.currentTarget as HTMLImageElement).style.display = 'none';
                    }}
                  />
                ) : (
                  <Gamepad2 className="w-16 h-16 text-purple-500/40" />
                )}

                <div className="absolute inset-0 bg-gradient-to-t from-[#120E1E] via-transparent to-black/30" />

                {/* Badges on top of cover */}
                <div className="absolute top-3 left-3 right-3 flex items-center justify-between">
                  <span className="px-2 py-0.5 rounded-md text-[10px] font-mono font-bold uppercase bg-black/70 backdrop-blur-md text-purple-300 border border-purple-500/30">
                    {g.platform}
                  </span>
                  {g.settings.freeCore0 && (
                    <span className="px-2 py-0.5 rounded-md text-[10px] font-mono font-bold bg-purple-600/80 backdrop-blur-md text-white">
                      Core 0 Livre
                    </span>
                  )}
                </div>

                <div className="absolute bottom-3 left-3 right-3">
                  <h3 className="text-base font-extrabold text-white drop-shadow truncate">{g.name}</h3>
                  <div className="text-[10px] font-mono text-purple-300/80 truncate mt-0.5">
                    {g.settings.highPriority ? 'Prioridade Alta' : 'Prioridade Normal'}
                    {g.settings.physicalCoresOnly ? ' • Sem SMT' : ''}
                    {g.settings.dedicatedGpu ? ' • GPU Dedicada' : ''}
                  </div>
                </div>
              </div>

              {/* Action Buttons ("Preparar e jogar" | "Ajustes") */}
              <div className="p-3.5 bg-[#120E1E] flex items-center gap-2">
                <button
                  disabled={launchingId === g.id}
                  onClick={() => handleLaunch(g.id)}
                  className="flex-1 py-2.5 px-3 rounded-xl bg-gradient-to-r from-purple-600 to-fuchsia-600 hover:from-purple-500 hover:to-fuchsia-500 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-md shadow-purple-600/20 transition-all disabled:opacity-50"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  {launchingId === g.id ? 'Preparando...' : 'Preparar e jogar'}
                </button>
                <button
                  onClick={() => openGameModal(g)}
                  className="py-2.5 px-3 rounded-xl bg-[#1A152C] hover:bg-purple-500/20 border border-purple-500/30 text-purple-200 font-semibold text-xs flex items-center gap-1.5 transition-colors"
                >
                  <Sliders className="w-3.5 h-3.5" />
                  Ajustes
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Modal: "Ajustes específicos do jogo" (Exact replica of Galdino Control screenshot 2 in Neon Purple!) */}
      {editingGame && draftSettings && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-xl rounded-2xl bg-[#120E1E] border border-purple-500/40 shadow-2xl shadow-purple-950/60 overflow-hidden">
            {/* Modal Title Bar */}
            <div className="px-6 py-4 bg-[#171226] border-b border-[#2A2145] flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <img src={elefantePurple} alt="" className="w-5 h-5 object-contain" />
                <span className="text-xs font-mono text-purple-300">
                  Ajustes do jogo: <strong className="text-white">{editingGame.name}</strong>
                </span>
              </div>
              <button
                onClick={() => setEditingGame(null)}
                className="text-zinc-400 hover:text-white p-1 rounded-lg hover:bg-purple-500/20"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-5 max-h-[80vh] overflow-y-auto">
              <div>
                <h2 className="text-xl font-extrabold text-white">Ajustes específicos do jogo</h2>
                <p className="text-xs text-zinc-400 mt-1 leading-relaxed">
                  Valem para <strong className="text-purple-300">{editingGame.name}</strong> quando aberto por
                  "Preparar e jogar". Nada é alterado nos arquivos do jogo nem na memória dele: o Windows só recebe
                  instruções de como agendar o processo.
                </p>
              </div>

              {/* CPU Scheduling Toggles */}
              <div className="space-y-4">
                {/* 1. Liberar o núcleo 0 */}
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <Cpu className="w-4 h-4 text-purple-400 mt-1 shrink-0" />
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-white">Excluir processador lógico 0 da afinidade</span>
                        <span className="px-1.5 py-0.5 rounded text-[10px] font-mono font-bold bg-purple-500/20 text-purple-300 border border-purple-500/30">
                          AJUSTE OPCIONAL
                        </span>
                      </div>
                      <p className="text-xs text-zinc-400 mt-0.5">
                        Impede o jogo de usar o processador lógico 0. Compare o desempenho antes e depois.
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() =>
                      setDraftSettings((s) => (s ? { ...s, freeCore0: !s.freeCore0 } : s))
                    }
                    className={`w-11 h-6 rounded-full p-0.5 transition-colors shrink-0 ${
                      draftSettings.freeCore0 ? 'bg-purple-500' : 'bg-zinc-700'
                    }`}
                  >
                    <div
                      className={`w-5 h-5 rounded-full bg-white transition-transform ${
                        draftSettings.freeCore0 ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>

                {/* 2. Só núcleos físicos (sem SMT/Hyper-Threading) */}
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <Cpu className="w-4 h-4 text-fuchsia-400 mt-1 shrink-0" />
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-white">
                          Só núcleos físicos (sem SMT/Hyper-Threading)
                        </span>
                        <span className="px-1.5 py-0.5 rounded text-[10px] font-mono font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30">
                          AVANÇADO
                        </span>
                      </div>
                      <p className="text-xs text-zinc-400 mt-0.5">
                        Indisponível até que a topologia de núcleos seja detectada com segurança. Se estiver ativado, desative para iniciar o jogo.
                      </p>
                    </div>
                  </div>
                  <button
                    disabled={!draftSettings.physicalCoresOnly}
                    aria-label="Desativar seleção de núcleos físicos"
                    onClick={() =>
                      setDraftSettings((s) =>
                        s ? { ...s, physicalCoresOnly: false } : s
                      )
                    }
                    className={`w-11 h-6 rounded-full p-0.5 transition-colors shrink-0 disabled:opacity-50 ${
                      draftSettings.physicalCoresOnly ? 'bg-purple-500' : 'bg-zinc-700'
                    }`}
                  >
                    <div
                      className={`w-5 h-5 rounded-full bg-white transition-transform ${
                        draftSettings.physicalCoresOnly ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>

                {/* 3. Só núcleos de desempenho (sem E-cores) */}
                <div className="flex items-start justify-between gap-4 opacity-60">
                  <div className="flex items-start gap-3">
                    <Zap className="w-4 h-4 text-purple-400 mt-1 shrink-0" />
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-white">
                          Só núcleos de desempenho (sem E-cores)
                        </span>
                        <span className="px-1.5 py-0.5 rounded text-[10px] font-mono font-bold bg-purple-500/20 text-purple-300 border border-purple-500/30">
                          AJUSTE OPCIONAL
                        </span>
                      </div>
                      <p className="text-xs text-zinc-400 mt-0.5">
                        Seleção de núcleos de desempenho indisponível.
                      </p>
                    </div>
                  </div>
                  <div className="w-11 h-6 rounded-full p-0.5 bg-zinc-800 shrink-0 cursor-not-allowed">
                    <div className="w-5 h-5 rounded-full bg-zinc-500" />
                  </div>
                </div>

                {/* 4. Prioridade alta */}
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <Sliders className="w-4 h-4 text-purple-400 mt-1 shrink-0" />
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-white">Prioridade alta</span>
                        <span className="px-1.5 py-0.5 rounded text-[10px] font-mono font-bold bg-purple-500/20 text-purple-300 border border-purple-500/30">
                          AJUSTE OPCIONAL
                        </span>
                      </div>
                      <p className="text-xs text-zinc-400 mt-0.5">
                        Solicita prioridade alta quando o processo do jogo for detectado.
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() =>
                      setDraftSettings((s) => (s ? { ...s, highPriority: !s.highPriority } : s))
                    }
                    className={`w-11 h-6 rounded-full p-0.5 transition-colors shrink-0 ${
                      draftSettings.highPriority ? 'bg-purple-500' : 'bg-zinc-700'
                    }`}
                  >
                    <div
                      className={`w-5 h-5 rounded-full bg-white transition-transform ${
                        draftSettings.highPriority ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>
              </div>

              <div className="border-t border-[#282042] pt-4 space-y-4">
                <div className="text-xs text-zinc-400">
                  Gráficos: alterações indisponíveis. Valores salvos anteriormente podem não refletir o Windows.
                </div>

                {/* 5. Placa de vídeo dedicada */}
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <Monitor className="w-4 h-4 text-purple-400 mt-1 shrink-0" />
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-white">Placa de vídeo dedicada</span>
                        <span className="px-1.5 py-0.5 rounded text-[10px] font-mono font-bold bg-purple-500/20 text-purple-300 border border-purple-500/30">
                          AJUSTE OPCIONAL
                        </span>
                      </div>
                      <p className="text-xs text-zinc-400 mt-0.5">
                        Indisponível até haver aplicação verificada e restauração dos valores anteriores.
                      </p>
                    </div>
                  </div>
                  <button
                    disabled
                    aria-label="Indisponível"
                    title="Indisponível: a configuração do Windows não será alterada"
                    onClick={() =>
                      setDraftSettings((s) => (s ? { ...s, dedicatedGpu: !s.dedicatedGpu } : s))
                    }
                    className={`w-11 h-6 rounded-full p-0.5 transition-colors shrink-0 ${
                      draftSettings.dedicatedGpu ? 'bg-purple-500' : 'bg-zinc-700'
                    }`}
                  >
                    <div
                      className={`w-5 h-5 rounded-full bg-white transition-transform ${
                        draftSettings.dedicatedGpu ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>

                {/* 6. Desativar Otimizações de Tela Cheia (FSO) */}
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <Flame className="w-4 h-4 text-fuchsia-400 mt-1 shrink-0" />
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-white">
                          Bypass DWM / Tela Cheia Pura (FSO + High DPI)
                        </span>
                        <span className="px-1.5 py-0.5 rounded text-[10px] font-mono font-bold bg-fuchsia-500/20 text-fuchsia-300 border border-fuchsia-500/30">
                          COMPETITIVO
                        </span>
                      </div>
                      <p className="text-xs text-zinc-400 mt-0.5">
                        Indisponível até haver aplicação verificada e restauração dos valores anteriores.
                      </p>
                    </div>
                  </div>
                  <button
                    disabled
                    aria-label="Indisponível"
                    title="Indisponível: a configuração do Windows não será alterada"
                    onClick={() =>
                      setDraftSettings((s) => (s ? { ...s, disableFso: !s.disableFso } : s))
                    }
                    className={`w-11 h-6 rounded-full p-0.5 transition-colors shrink-0 ${
                      draftSettings.disableFso ? 'bg-purple-500' : 'bg-zinc-700'
                    }`}
                  >
                    <div
                      className={`w-5 h-5 rounded-full bg-white transition-transform ${
                        draftSettings.disableFso ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>

                {/* Executável do jogo */}
                <div className="flex items-center justify-between gap-3 pt-2">
                  <div className="flex items-start gap-3 min-w-0">
                    <FolderOpen className="w-4 h-4 text-purple-400 mt-1 shrink-0" />
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-white">Executável do jogo</div>
                      <div
                        className="text-[11px] font-mono text-zinc-400 truncate mt-0.5"
                        title={editingGame.exePath}
                      >
                        {editingGame.exePath}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="px-6 py-4 bg-[#171226] border-t border-[#2A2145] flex items-center justify-end gap-3">
              <button
                onClick={() => setEditingGame(null)}
                className="px-4 py-2 rounded-xl bg-[#211A36] hover:bg-[#2B2246] text-xs font-semibold text-zinc-300"
              >
                Cancelar
              </button>
              <button
                disabled={saving}
                onClick={handleSaveModal}
                className="px-5 py-2 rounded-xl bg-gradient-to-r from-purple-600 to-fuchsia-600 hover:from-purple-500 hover:to-fuchsia-500 text-xs font-bold text-white shadow-lg shadow-purple-600/30"
              >
                {saving ? 'Salvando...' : 'Salvar ajustes'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Adicionar Jogo (.exe) */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleAddGameSubmit}
            className="w-full max-w-md rounded-2xl bg-[#120E1E] border border-purple-500/40 p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white">Adicionar jogo (.exe)</h3>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="text-zinc-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="block text-xs text-zinc-400 mb-1">Nome do jogo (opcional)</label>
              <input
                type="text"
                value={customName}
                onChange={(e) => setCustomName(e.target.value)}
                placeholder="Ex: Valorant, Warzone, Fortnite..."
                className="w-full bg-[#0B0914] border border-[#2B2248] rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-purple-500"
              />
            </div>

            <div>
              <label className="block text-xs text-zinc-400 mb-1">Caminho completo do .exe</label>
              <input
                type="text"
                required
                value={customExe}
                onChange={(e) => setCustomExe(e.target.value)}
                placeholder="Ex: C:\Jogos\MeuJogo\game.exe"
                className="w-full bg-[#0B0914] border border-[#2B2248] rounded-xl px-3 py-2 text-xs text-white font-mono focus:outline-none focus:border-purple-500"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="px-4 py-2 rounded-xl bg-[#1D1730] text-xs text-zinc-300"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-gradient-to-r from-purple-600 to-fuchsia-600 text-xs font-bold text-white"
              >
                Adicionar Jogo
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
