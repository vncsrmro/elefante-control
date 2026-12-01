import React, { useState } from 'react';
import {
  Skull,
  Shield,
  Trash2,
  Search,
  RefreshCw,
  Plus,
  X,
  FolderCheck,
  Wrench,
  Download,
  Sparkles,
  Wifi,
  Flame,
  Check,
} from 'lucide-react';
import type { PortEntry, PostFormatApp } from '../types/krnl';

interface DevToolsProps {
  ports: PortEntry[];
  exclusions: string[];
  onRefreshPorts: () => void;
  onKillPid: (pid: number) => Promise<void>;
  onAddExclusion: (path: string) => Promise<void>;
  onRemoveExclusion: (path: string) => Promise<void>;
  onRunCleaner: (targets: string[]) => Promise<void>;
  onRunSystemRepair: (action: 'sfc' | 'dism' | 'network' | 'shaders') => Promise<void>;
  onInstallPostFormatApps: (wingetIds: string[]) => Promise<void>;
}

const POST_FORMAT_CATALOG: PostFormatApp[] = [
  {
    id: 'vcredist',
    wingetId: 'Microsoft.VCRedist.2015+.x64',
    name: 'Visual C++ Redistributable 2015-2022',
    category: 'runtime',
    description: 'Essencial para abrir jogos, Premiere, DaVinci e IA sem erros de DLL.',
  },
  {
    id: 'directx',
    wingetId: 'Microsoft.DirectX',
    name: 'DirectX End-User Runtime',
    category: 'runtime',
    description: 'Bibliotecas gráficas essenciais para jogos no Windows.',
  },
  {
    id: 'steam',
    wingetId: 'Valve.Steam',
    name: 'Steam Client (Gamer)',
    category: 'gaming',
    description: 'Plataforma principal para Counter-Strike 2 e biblioteca PC.',
  },
  {
    id: 'discord',
    wingetId: 'Discord.Discord',
    name: 'Discord (Gamer)',
    category: 'gaming',
    description: 'Comunicação em equipe com baixa latência de voz.',
  },
  {
    id: 'ollama',
    wingetId: 'Ollama.Ollama',
    name: 'Ollama Server (IA Local)',
    category: 'ai',
    description: 'Rode Llama 3, DeepSeek e Qwen localmente acelerados pela GPU RTX.',
  },
  {
    id: 'lmstudio',
    wingetId: 'ElementLabs.LMStudio',
    name: 'LM Studio (IA Local GUI)',
    category: 'ai',
    description: 'Interface visual para baixar e rodar modelos GGUF na placa de vídeo.',
  },
  {
    id: 'blender',
    wingetId: 'BlenderFoundation.Blender',
    name: 'Blender 3D (Vídeo & Render)',
    category: 'creator',
    description: 'Modelagem, animação e renderização 3D acelerada por NVIDIA OptiX/CUDA.',
  },
  {
    id: 'obs',
    wingetId: 'OBSProject.OBSStudio',
    name: 'OBS Studio (Gravação NVENC)',
    category: 'creator',
    description: 'Gravação e streaming com encoder de hardware NVENC sem perder FPS.',
  },
  {
    id: '7zip',
    wingetId: '7zip.7zip',
    name: '7-Zip (Utilitário)',
    category: 'utility',
    description: 'Descompactador ultra-leve sem propagandas.',
  },
];

export const DevTools: React.FC<DevToolsProps> = ({
  ports,
  exclusions,
  onRefreshPorts,
  onKillPid,
  onAddExclusion,
  onRemoveExclusion,
  onRunCleaner,
  onRunSystemRepair,
  onInstallPostFormatApps,
}) => {
  const [portFilter, setPortFilter] = useState('');
  const [newExclusion, setNewExclusion] = useState('');
  const [cleanTargets, setCleanTargets] = useState<string[]>(['temp', 'prefetch', 'shaders']);
  const [cleaning, setCleaning] = useState(false);
  const [repairBusy, setRepairBusy] = useState<string | null>(null);
  const [selectedApps, setSelectedApps] = useState<Set<string>>(
    new Set(['Microsoft.VCRedist.2015+.x64', '7zip.7zip'])
  );
  const [installingApps, setInstallingApps] = useState(false);

  const filteredPorts = ports.filter(
    (p) =>
      String(p.port).includes(portFilter) ||
      p.processName.toLowerCase().includes(portFilter.toLowerCase()) ||
      String(p.pid).includes(portFilter)
  );

  const toggleCleanTarget = (id: string) => {
    setCleanTargets((prev) => (prev.includes(id) ? prev.filter((t) => t !== id) : [...prev, id]));
  };

  const handleClean = async () => {
    if (cleanTargets.length === 0) return;
    setCleaning(true);
    await onRunCleaner(cleanTargets);
    setCleaning(false);
  };

  const handleRepair = async (action: 'sfc' | 'dism' | 'network' | 'shaders') => {
    setRepairBusy(action);
    await onRunSystemRepair(action);
    setRepairBusy(null);
  };

  const toggleApp = (wingetId: string) => {
    setSelectedApps((prev) => {
      const next = new Set(prev);
      if (next.has(wingetId)) next.delete(wingetId);
      else next.add(wingetId);
      return next;
    });
  };

  const handleInstallApps = async () => {
    if (selectedApps.size === 0) return;
    setInstallingApps(true);
    await onInstallPostFormatApps(Array.from(selectedApps));
    setInstallingApps(false);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-extrabold text-white">
          Reparo do Windows, Pós-Formatação & Dev Tools
        </h1>
        <p className="text-xs text-zinc-400 mt-1">
          Limpeza de cache de shaders da GPU, reparo SFC/DISM, instalador pós-formatação, Port Killer e exclusões no Defender.
        </p>
      </div>

      {/* Section 1: Reparo do Windows & Shaders GPU */}
      <div className="rounded-2xl bg-[#110E1B] border border-[#282042] p-5">
        <div className="flex items-center gap-2 mb-3">
          <Wrench className="w-4 h-4 text-purple-400" />
          <h2 className="text-sm font-bold text-white">Reparo do Sistema, Rede & Cache de Shaders GPU</h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <button
            disabled={repairBusy === 'shaders'}
            onClick={() => handleRepair('shaders')}
            className="p-4 rounded-xl bg-[#161224] hover:bg-purple-600/20 border border-purple-500/30 text-left transition-all flex flex-col justify-between gap-2"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-purple-200">Limpar Shaders GPU</span>
              <Flame className="w-4 h-4 text-fuchsia-400" />
            </div>
            <p className="text-[11px] text-zinc-400">
              Remove cache corrompido DirectX / NVIDIA (DXCache/GLCache) que causa travadinhas no CS2.
            </p>
          </button>

          <button
            disabled={repairBusy === 'network'}
            onClick={() => handleRepair('network')}
            className="p-4 rounded-xl bg-[#161224] hover:bg-purple-600/20 border border-purple-500/30 text-left transition-all flex flex-col justify-between gap-2"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-purple-200">Reset Stack de Rede</span>
              <Wifi className="w-4 h-4 text-purple-400" />
            </div>
            <p className="text-[11px] text-zinc-400">
              Executa Flush DNS, Winsock Reset e TCP/IP Reset para estabilizar ping e sub-tick.
            </p>
          </button>

          <button
            disabled={repairBusy === 'sfc'}
            onClick={() => handleRepair('sfc')}
            className="p-4 rounded-xl bg-[#161224] hover:bg-purple-600/20 border border-[#2B2248] text-left transition-all flex flex-col justify-between gap-2"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-white">Verificar Windows (SFC)</span>
              <Wrench className="w-4 h-4 text-emerald-400" />
            </div>
            <p className="text-[11px] text-zinc-400">
              Executa <code>sfc /scannow</code> para corrigir DLLs e arquivos protegidos do Windows.
            </p>
          </button>

          <button
            disabled={repairBusy === 'dism'}
            onClick={() => handleRepair('dism')}
            className="p-4 rounded-xl bg-[#161224] hover:bg-purple-600/20 border border-[#2B2248] text-left transition-all flex flex-col justify-between gap-2"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-white">Reparar Imagem (DISM)</span>
              <Sparkles className="w-4 h-4 text-amber-400" />
            </div>
            <p className="text-[11px] text-zinc-400">
              Executa <code>DISM /RestoreHealth</code> para restaurar componentes base do sistema.
            </p>
          </button>
        </div>
      </div>

      {/* Section 2: Configurar Windows Recém-Formatado (Galdino Control feature) */}
      <div className="rounded-2xl bg-[#110E1B] border border-[#282042] p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div>
            <div className="flex items-center gap-2">
              <Download className="w-4 h-4 text-fuchsia-400" />
              <h2 className="text-sm font-bold text-white">
                Configurar Windows Recém-Formatado (Instalador 1 Clique via Winget)
              </h2>
            </div>
            <p className="text-xs text-zinc-400 mt-0.5">
              Acabou de formatar? Instale os runtimes essenciais de jogos (VC++ e DirectX) e utilitários sem abrir navegador.
            </p>
          </div>

          <button
            disabled={installingApps || selectedApps.size === 0}
            onClick={handleInstallApps}
            className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-fuchsia-600 hover:from-purple-500 hover:to-fuchsia-500 text-xs font-bold text-white flex items-center gap-2 shrink-0 shadow-lg shadow-purple-600/25 disabled:opacity-50"
          >
            <Download className="w-3.5 h-3.5" />
            {installingApps ? 'Iniciando Winget...' : `Instalar Selecionados (${selectedApps.size})`}
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {POST_FORMAT_CATALOG.map((app) => {
            const checked = selectedApps.has(app.wingetId);
            return (
              <button
                key={app.id}
                onClick={() => toggleApp(app.wingetId)}
                className={`p-3.5 rounded-xl border text-left transition-all flex items-start justify-between gap-3 ${
                  checked
                    ? 'bg-purple-500/15 border-purple-400/50 text-white'
                    : 'bg-[#161224] border-[#282042] text-zinc-400 hover:border-purple-500/30'
                }`}
              >
                <div>
                  <div className="text-xs font-bold text-white">{app.name}</div>
                  <div className="text-[11px] text-zinc-400 mt-1">{app.description}</div>
                  <div className="text-[10px] font-mono text-purple-400 mt-1">{app.wingetId}</div>
                </div>
                <div
                  className={`w-5 h-5 rounded-md flex items-center justify-center border shrink-0 mt-0.5 ${
                    checked
                      ? 'bg-purple-500 border-purple-400 text-white'
                      : 'bg-[#0C0914] border-[#2E2448] text-transparent'
                  }`}
                >
                  <Check className="w-3.5 h-3.5 stroke-[3]" />
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Section 3: Port Killer + Defender Exclusions + Deep Cleaner */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* Port Killer */}
        <div className="rounded-2xl bg-[#110E1B] border border-[#282042] p-5 flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Skull className="w-4 h-4 text-rose-400" />
              <h2 className="text-sm font-bold text-white">Port Killer (TCP Listen)</h2>
            </div>
            <button
              onClick={onRefreshPorts}
              className="text-xs text-zinc-400 hover:text-purple-300 flex items-center gap-1"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Atualizar
            </button>
          </div>

          <div className="relative mb-3">
            <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={portFilter}
              onChange={(e) => setPortFilter(e.target.value)}
              placeholder="Filtrar por porta (ex: 3000, 5173, 27015) ou processo..."
              className="w-full bg-[#0B0914] border border-[#2B2248] rounded-xl pl-9 pr-3 py-2 text-xs text-zinc-200 placeholder:text-zinc-600 focus:outline-none focus:border-purple-500"
            />
          </div>

          <div className="overflow-y-auto max-h-72 border border-[#231C38] rounded-xl">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#161224] text-zinc-400 font-mono sticky top-0">
                <tr>
                  <th className="px-3 py-2">Porta</th>
                  <th className="px-3 py-2">Processo</th>
                  <th className="px-3 py-2">PID</th>
                  <th className="px-3 py-2 text-right">Ação</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1E1830] font-mono">
                {filteredPorts.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-3 py-6 text-center text-zinc-500">
                      Nenhuma porta correspondente encontrada.
                    </td>
                  </tr>
                ) : (
                  filteredPorts.map((p) => (
                    <tr key={`${p.port}-${p.pid}`} className="hover:bg-[#161224]/60">
                      <td className="px-3 py-2 text-purple-300 font-bold">:{p.port}</td>
                      <td className="px-3 py-2 text-zinc-200 truncate max-w-[140px]">{p.processName}</td>
                      <td className="px-3 py-2 text-zinc-500">{p.pid}</td>
                      <td className="px-3 py-2 text-right">
                        <button
                          onClick={() => onKillPid(p.pid)}
                          className="px-2.5 py-1 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border border-rose-500/30 text-[11px] transition-colors"
                        >
                          Kill
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Defender Exclusions + Cleaner */}
        <div className="space-y-6">
          {/* Defender Exclusions */}
          <div className="rounded-2xl bg-[#110E1B] border border-[#282042] p-5">
            <div className="flex items-center gap-2 mb-2">
              <Shield className="w-4 h-4 text-emerald-400" />
              <h2 className="text-sm font-bold text-white">Exclusões no Windows Defender (CS2 & Dev)</h2>
            </div>
            <p className="text-xs text-zinc-400 mb-3">
              Impede que o Windows Defender escaneie arquivos do CS2 ou <code className="text-purple-300">node_modules</code> em tempo real.
            </p>

            <div className="flex gap-2 mb-3">
              <input
                type="text"
                value={newExclusion}
                onChange={(e) => setNewExclusion(e.target.value)}
                placeholder="Ex: R:\projects ou pasta da Steam"
                className="flex-1 bg-[#0B0914] border border-[#2B2248] rounded-xl px-3 py-2 text-xs text-zinc-200 placeholder:text-zinc-600 focus:outline-none focus:border-purple-500"
              />
              <button
                onClick={async () => {
                  if (!newExclusion.trim()) return;
                  await onAddExclusion(newExclusion.trim());
                  setNewExclusion('');
                }}
                className="px-3.5 py-2 rounded-xl bg-purple-600/20 hover:bg-purple-600/30 border border-purple-500/40 text-purple-200 text-xs font-semibold flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                Adicionar
              </button>
            </div>

            <div className="flex flex-wrap gap-2 mb-3">
              {[
                { label: '+ Pasta CS2 (Steam)', path: 'C:\\Program Files (x86)\\Steam\\steamapps\\common\\Counter-Strike Global Offensive' },
                { label: '+ R:\\projects', path: 'R:\\projects' },
                { label: '+ R:\\dev', path: 'R:\\dev' },
              ].map((preset) => (
                <button
                  key={preset.path}
                  onClick={() => onAddExclusion(preset.path)}
                  className="px-2.5 py-1 rounded-lg bg-[#161224] hover:bg-purple-600/20 border border-[#2B2248] text-[11px] font-mono text-purple-200 flex items-center gap-1"
                >
                  <FolderCheck className="w-3 h-3 text-purple-400" />
                  {preset.label}
                </button>
              ))}
            </div>

            <div className="space-y-1.5 max-h-28 overflow-y-auto">
              {exclusions.length === 0 ? (
                <div className="text-xs text-zinc-500 italic">Nenhuma exclusão listada.</div>
              ) : (
                exclusions.map((ex) => (
                  <div
                    key={ex}
                    className="flex items-center justify-between px-3 py-1.5 rounded-lg bg-[#0B0914] border border-[#231C38] text-xs font-mono text-zinc-300"
                  >
                    <span className="truncate pr-2">{ex}</span>
                    <button
                      onClick={() => onRemoveExclusion(ex)}
                      className="text-zinc-500 hover:text-rose-400 shrink-0"
                      title="Remover exclusão"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Deep Cleaner */}
          <div className="rounded-2xl bg-[#110E1B] border border-[#282042] p-5">
            <div className="flex items-center gap-2 mb-3">
              <Trash2 className="w-4 h-4 text-purple-400" />
              <h2 className="text-sm font-bold text-white">Limpeza Profunda (Temp, Prefetch & Shaders)</h2>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 mb-4">
              {[
                { id: 'temp', label: 'Temp Windows' },
                { id: 'prefetch', label: 'Prefetch Cache' },
                { id: 'shaders', label: 'Shaders GPU' },
                { id: 'recycle', label: 'Lixeira' },
                { id: 'npm', label: 'Cache NPM' },
              ].map((t) => {
                const checked = cleanTargets.includes(t.id);
                return (
                  <button
                    key={t.id}
                    onClick={() => toggleCleanTarget(t.id)}
                    className={`px-3 py-2 rounded-xl border text-xs text-left font-medium transition-colors ${
                      checked
                        ? 'bg-purple-500/15 border-purple-400/50 text-purple-200'
                        : 'bg-[#161224] border-[#282042] text-zinc-400'
                    }`}
                  >
                    {checked ? '☑ ' : '☐ '}
                    {t.label}
                  </button>
                );
              })}
            </div>

            <button
              disabled={cleaning || cleanTargets.length === 0}
              onClick={handleClean}
              className="w-full py-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-fuchsia-600 hover:from-purple-500 hover:to-fuchsia-500 text-white font-bold text-xs transition-all shadow-lg shadow-purple-600/25 disabled:opacity-50"
            >
              {cleaning ? 'Limpando...' : 'Executar Limpeza Profunda Agora'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
