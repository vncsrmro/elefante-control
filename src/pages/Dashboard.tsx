import React, { useState, useEffect } from 'react';
import {
  Gamepad2,
  Code2,
  Cpu,
  HardDrive,
  MemoryStick,
  Zap,
  RefreshCw,
  Terminal as TerminalIcon,
  CheckCircle2,
  Radar,
  ShieldPlus,
  Trash2,
  Gauge,
  Thermometer,
  Flame,
  Fan,
  Activity,
  Sparkles,
  AlertTriangle,
  Wrench,
  Brain,
  Film,
} from 'lucide-react';
import type {
  DebloatItem,
  NavTab,
  ScannedTarget,
  SwitchModeOptions,
  TelemetryData,
  TweakInfo,
  WorkloadProfileId,
} from '../types/krnl';
import elefantePurple from '../assets/elefante-purple.png';

interface DashboardProps {
  telemetry: TelemetryData | null;
  tweaks: TweakInfo[];
  debloatItems: DebloatItem[];
  activeMode: 'dev' | 'gaming';
  activeProfile: WorkloadProfileId;
  logs: string[];
  switching: boolean;
  boosting: boolean;
  scannedTargets: ScannedTarget[];
  scanning: boolean;
  onScanMachine: () => void;
  onSwitchMode: (mode: 'gaming' | 'dev', options: SwitchModeOptions) => void;
  onApplyProfile: (profile: WorkloadProfileId) => Promise<void>;
  onRunOneClickBoost: () => Promise<void>;
  onOptimizeRam: () => Promise<void>;
  onFixCs2P1: () => Promise<void>;
  onQuickClean: () => Promise<void>;
  onCreateRestorePoint: () => Promise<void>;
  onNavigateTab: (tab: NavTab) => void;
  onRefreshTelemetry: () => void;
}

type MonitorTab = 'overview' | 'cpu' | 'gpu' | 'ram' | 'disk';

export const Dashboard: React.FC<DashboardProps> = ({
  telemetry,
  tweaks,
  debloatItems,
  activeMode,
  activeProfile,
  logs,
  switching,
  boosting,
  scannedTargets,
  scanning,
  onScanMachine,
  onSwitchMode,
  onApplyProfile,
  onRunOneClickBoost,
  onOptimizeRam,
  onFixCs2P1,
  onQuickClean,
  onCreateRestorePoint,
  onNavigateTab,
  onRefreshTelemetry,
}) => {
  const [monitorTab, setMonitorTab] = useState<MonitorTab>('overview');
  const [cpuHistory, setCpuHistory] = useState<number[]>(Array(24).fill(8));
  const [gpuHistory, setGpuHistory] = useState<number[]>(Array(24).fill(5));
  const [ramHistory, setRamHistory] = useState<number[]>(Array(24).fill(45));
  const [busyRam, setBusyRam] = useState(false);
  const [busyClean, setBusyClean] = useState(false);
  const [busyP1, setBusyP1] = useState(false);
  const [busyProfile, setBusyProfile] = useState<WorkloadProfileId | null>(null);

  const [options, setOptions] = useState<SwitchModeOptions>({
    stopDocker: true,
    shutdownWsl: true,
    stopDatabases: true,
    stopVmServices: true,
    killOrphanDevProcs: true,
    flushDns: true,
    switchPowerPlan: true,
    optimizeRam: true,
  });

  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    setSelectedIds(new Set(scannedTargets.filter((t) => t.selectedByDefault).map((t) => t.id)));
  }, [scannedTargets]);

  useEffect(() => {
    if (!telemetry) return;
    setCpuHistory((prev) => [...prev.slice(1), telemetry.cpuLoad]);
    setGpuHistory((prev) => [...prev.slice(1), telemetry.gpu?.loadPercent ?? 0]);
    setRamHistory((prev) => [...prev.slice(1), telemetry.ramPercent]);
  }, [telemetry]);

  const toggleTarget = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const selectedTargets = scannedTargets.filter((t) => selectedIds.has(t.id));
  const totalSelectedRamMb = selectedTargets.reduce((acc, t) => acc + (t.ramMb || 0), 0);

  const toggleOpt = (key: keyof SwitchModeOptions) => {
    setOptions((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  // Calculate PC Optimization Score (0 - 100%) like Galdino Control
  const pendingTweaks = tweaks.filter((t) => !t.enabled).length;
  const pendingEssentialDebloat = debloatItems.filter((d) => d.level === 'essential' && !d.applied).length;
  const totalPendingAdjustments =
    pendingTweaks + pendingEssentialDebloat + (telemetry?.powerPlanIsThrottled ? 1 : 0);

  const rawScore = Math.max(
    45,
    Math.min(
      100,
      Math.round(
        100 -
          pendingTweaks * 3.5 -
          pendingEssentialDebloat * 1.5 -
          (telemetry?.powerPlanIsThrottled ? 12 : 0) -
          ((telemetry?.ramPercent ?? 50) > 85 ? 5 : 0)
      )
    )
  );

  // Semicircle gauge math
  const radius = 82;
  const circumference = Math.PI * radius;
  const strokeDashoffset = circumference - (rawScore / 100) * circumference;
  // Pointer angle: -90deg (0%) to +90deg (100%)
  const pointerAngle = -90 + (rawScore / 100) * 180;

  // Build SVG polyline points for live performance chart
  const buildSparkline = (data: number[], width = 620, height = 115) => {
    if (data.length === 0) return { line: '', area: '' };
    const step = width / Math.max(1, data.length - 1);
    const pts = data.map((v, i) => {
      const x = Number((i * step).toFixed(1));
      const clamped = Math.max(0, Math.min(100, v));
      const y = Number((height - (clamped / 100) * (height - 14) - 6).toFixed(1));
      return `${x},${y}`;
    });
    const line = pts.join(' ');
    const area = `0,${height} ${line} ${width},${height}`;
    return { line, area };
  };

  const activeSeries =
    monitorTab === 'gpu'
      ? gpuHistory
      : monitorTab === 'ram'
      ? ramHistory
      : cpuHistory;
  const spark = buildSparkline(activeSeries);

  return (
    <div className="space-y-6">
      {/* Top Hero Header (Editorial Dark Style) */}
      <div className="rounded-[2px] bg-[#242326] border border-[#363632] p-6 relative overflow-hidden">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5 relative z-10">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-[2px] bg-[#1c1c1b] border border-[#45453d] flex items-center justify-center p-1.5 shrink-0">
              <img
                src={elefantePurple}
                alt="Elefante Control"
                className="w-11 h-11 object-contain"
              />
            </div>
            <div>
              <div className="flex items-center gap-2.5">
                <span className="font-mono text-[10px] tracking-[0.08em] uppercase text-[#aaa99f]">
                  VISÃO GERAL · WINDOWS X64
                </span>
                {telemetry?.gameRunning && (
                  <span className="px-2 py-0.5 rounded-[2px] text-[10px] font-mono bg-[#7350b9]/20 border border-[#7350b9]/50 text-[#d4c5e7]">
                    ● {telemetry.gameRunning}
                  </span>
                )}
              </div>
              <h1 className="text-3xl font-medium tracking-tight text-[#efeee9] mt-1 leading-none">
                Seu PC. No seu <span className="font-editorial-em text-[#bba2e9]">ritmo.</span>
              </h1>
              <p className="text-xs text-[#aaa99f] mt-1.5">
                Perfis de desempenho para jogos competitivos, IA local, edição e desenvolvimento com reversão segura.
              </p>
            </div>
          </div>

          {/* Top-Right Status Pill */}
          <div className="flex flex-wrap items-center gap-3">
            <button
              disabled={busyP1}
              onClick={async () => {
                setBusyP1(true);
                await onFixCs2P1();
                setBusyP1(false);
              }}
              className="px-4 py-2.5 rounded-[2px] bg-[#2a292e] hover:bg-[#7350b9] border border-[#45453d] hover:border-[#7350b9] text-xs font-medium text-[#efeee9] flex items-center gap-2 transition-colors"
            >
              <Flame className="w-3.5 h-3.5 text-[#bba2e9]" />
              {busyP1 ? 'Aplicando ajustes...' : 'Aplicar ajustes para CS2'}
            </button>

            <div
              className={`px-4 py-2.5 rounded-[2px] border flex items-center gap-3 ${
                totalPendingAdjustments === 0
                  ? 'bg-[#1c1c1b] border-[#45453d] text-[#efeee9]'
                  : 'bg-[#1c1c1b] border-[#7350b9]/60 text-[#efeee9]'
              }`}
            >
              <div>
                <div className="font-mono text-[10px] uppercase tracking-wider text-[#bba2e9]">
                  {totalPendingAdjustments === 0 ? 'SISTEMA OTIMIZADO' : 'PENDENTE'}
                </div>
                <div className="text-[11px] text-[#aaa99f]">
                  {totalPendingAdjustments === 0
                    ? 'Máxima performance ativa'
                    : `${totalPendingAdjustments} ajuste(s) recomendado(s) · RAM ${telemetry?.ramPercent ?? 0}%`}
                </div>
              </div>
              {totalPendingAdjustments === 0 ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              ) : (
                <AlertTriangle className="w-4 h-4 text-[#bba2e9] shrink-0" />
              )}
            </div>
          </div>
        </div>

        {/* Warning Banner if Windows Balanced is active */}
        {telemetry?.powerPlanIsThrottled && (
          <div className="mt-4 pt-3 border-t border-[#363632] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs bg-[#1c1c1b] border border-amber-500/35 rounded-[2px] px-4 py-2.5 text-amber-200">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
              <span>
                <strong>Plano de energia com economia detectado:</strong> O plano atual (
                <code>{telemetry.powerPlan}</code>) usa Throttle States que podem reduzir o 1% Low (P1) em jogos.
              </span>
            </div>
            <button
              onClick={onFixCs2P1}
              className="px-3 py-1.5 rounded-[2px] bg-[#efeee9] text-[#1c1c1b] font-medium text-xs shrink-0 hover:bg-[#bba2e9] transition-colors"
            >
              Ativar Plano Sem Throttle
            </button>
          </div>
        )}
      </div>

      {/* 1-Click Multi-Audience Workload Profiles */}
      <div className="rounded-[2px] bg-[#242326] border border-[#363632] p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
          <div>
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#bba2e9]" />
              <h2 className="font-mono text-xs font-medium text-[#efeee9] uppercase tracking-[0.08em]">
                Perfis de Otimização em 1 Clique
              </h2>
            </div>
            <p className="text-xs text-[#aaa99f] mt-1">
              Ajusta automaticamente o Scheduler do Windows, Quanta de CPU, WDDM TDR da GPU, Cache NTFS e Memória para o seu momento.
            </p>
          </div>

          {telemetry?.gpu && (
            <div className="px-3 py-1.5 rounded-[2px] bg-[#1c1c1b] border border-[#363632] text-[11px] font-mono text-[#aaa99f] shrink-0">
              VRAM Livre:{' '}
              <strong className="text-[#efeee9]">
                {((telemetry.gpu.vramTotalMb - telemetry.gpu.vramUsedMb) / 1024).toFixed(1)} GB
              </strong>{' '}
              / {(telemetry.gpu.vramTotalMb / 1024).toFixed(0)} GB
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {[
            {
              id: 'gamer' as WorkloadProfileId,
              title: 'Gamer & FPS',
              badge: 'STEAM · EPIC · RIOT',
              icon: Gamepad2,
              bullets: [
                'Quantum Curto 0x26 (38) + MMCSS Games',
                'Windows 11 FSO Independent Flip ativo',
                'Pausa Docker, WSL2, Bancos & Ollama',
                'Mouse 1:1 Raw & Trim de RAM',
              ],
            },
            {
              id: 'ai_local' as WorkloadProfileId,
              title: 'IA Local & LLMs',
              badge: 'CUDA / OLLAMA',
              icon: Brain,
              bullets: [
                'WDDM TDR Delay = 60s (Anti-Crash CUDA)',
                'Purga máxima de VRAM p/ GGUF e Flux/SDXL',
                'NTFS Ultra I/O p/ pesos .safetensors',
                'HAGS + GPU Dedicada p/ Ollama/LM Studio',
              ],
            },
            {
              id: 'video_adobe' as WorkloadProfileId,
              title: 'Vídeo, Adobe & 3D',
              badge: 'PREMIERE / AFTER',
              icon: Film,
              bullets: [
                'Quantum Multi-Core Render (0x18 / 24)',
                'Anti-Crash Mercury CUDA / DaVinci (60s)',
                'Cache NTFS 4K/8K Timeline Scrubbing',
                'Libera RAM máxima p/ After Effects',
              ],
            },
            {
              id: 'dev' as WorkloadProfileId,
              title: 'Dev & Stack',
              badge: 'FULL-STACK',
              icon: Code2,
              bullets: [
                'Tenta iniciar serviços registrados no snapshot',
                'NTFS Fast I/O p/ node_modules e Git',
                'Scheduler responsivo p/ VS Code / IDEs',
                'Tenta iniciar apps registrados no snapshot',
              ],
            },
          ].map((prof) => {
            const Icon = prof.icon;
            const isSelected = activeProfile === prof.id;
            const isBusy = busyProfile === prof.id;
            return (
              <div
                key={prof.id}
                className={`rounded-[2px] p-4 border flex flex-col justify-between transition-colors ${
                  isSelected
                    ? 'bg-[#2a292e] border-[#7350b9]'
                    : 'bg-[#1c1c1b] border-[#363632] hover:border-[#45453d]'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <div className="w-8 h-8 rounded-[2px] bg-[#242326] border border-[#363632] flex items-center justify-center text-[#bba2e9]">
                      <Icon className="w-4 h-4" />
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded-[2px] text-[10px] font-mono border ${
                        isSelected
                          ? 'bg-[#7350b9] text-[#efeee9] border-[#7350b9]'
                          : 'bg-[#242326] text-[#aaa99f] border-[#363632]'
                      }`}
                    >
                      {isSelected ? '● ATIVO' : prof.badge}
                    </span>
                  </div>

                  <h3 className="text-sm font-semibold text-[#efeee9]">{prof.title}</h3>

                  <ul className="mt-2.5 space-y-1.5 text-[11px] text-[#aaa99f]">
                    {prof.bullets.map((b, idx) => (
                      <li key={idx} className="flex items-start gap-1.5">
                        <span className="text-[#bba2e9]">•</span>
                        <span className="leading-snug">{b}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  disabled={busyProfile !== null}
                  onClick={async () => {
                    setBusyProfile(prof.id);
                    await onApplyProfile(prof.id);
                    setBusyProfile(null);
                  }}
                  className={`mt-4 w-full py-2.5 rounded-[2px] font-medium text-xs transition-colors disabled:opacity-50 ${
                    isSelected
                      ? 'bg-[#efeee9] text-[#1c1c1b] hover:bg-[#7350b9] hover:text-[#efeee9]'
                      : 'bg-[#2a292e] text-[#efeee9] border border-[#45453d] hover:bg-[#7350b9] hover:border-[#7350b9]'
                  }`}
                >
                  {isBusy
                    ? 'Aplicando...'
                    : isSelected
                    ? 'Reaplicar 1-Clique'
                    : 'Ativar 1-Clique'}
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Main 3-Column Galdino Control Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left Column: 3 Quick Action Cards (Restore Point, Files to Clean, RAM Memory) */}
        <div className="lg:col-span-4 flex flex-col justify-between gap-4">
          {/* Card 1: Pontos de Restauração */}
          <div className="rounded-2xl bg-[#110E1B] border border-[#282042] p-4 flex flex-col justify-between">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shrink-0">
                <ShieldPlus className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="text-[10px] font-mono uppercase tracking-wider text-zinc-400">
                  PONTOS DE RESTAURAÇÃO
                </div>
                <div className="text-sm font-bold text-zinc-100 mt-0.5">Ponto de restauração do Windows</div>
                <div className="text-[11px] text-zinc-400 mt-0.5">
                  Crie um ponto antes de aplicar otimizações profundas
                </div>
              </div>
            </div>
            <button
              onClick={onCreateRestorePoint}
              className="mt-3 w-full py-2 rounded-xl bg-[#19142A] hover:bg-purple-600/20 border border-purple-500/30 text-xs font-semibold text-purple-200 transition-colors"
            >
              Criar ponto
            </button>
          </div>

          {/* Card 2: Arquivos para Limpar */}
          <div className="rounded-2xl bg-[#110E1B] border border-[#282042] p-4 flex flex-col justify-between">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400 shrink-0">
                <Trash2 className="w-4 h-4" />
              </div>
              <div>
                <div className="text-[10px] font-mono uppercase tracking-wider text-zinc-400">
                  ARQUIVOS PARA LIMPAR
                </div>
                <div className="text-2xl font-extrabold font-mono text-white mt-0.5">
                  {telemetry ? `${telemetry.cleanableMb} MB` : '-- MB'}
                </div>
                <div className="text-[11px] text-zinc-400">
                  Arquivos temporários e cache que podem ser limpos
                </div>
              </div>
            </div>
            <button
              disabled={busyClean}
              onClick={async () => {
                setBusyClean(true);
                await onQuickClean();
                setBusyClean(false);
              }}
              className="mt-3 w-full py-2 rounded-xl bg-[#19142A] hover:bg-purple-600/20 border border-purple-500/30 text-xs font-semibold text-purple-200 transition-colors disabled:opacity-50"
            >
              {busyClean ? 'Limpando...' : 'Limpeza rápida'}
            </button>
          </div>

          {/* Card 3: Memória RAM */}
          <div className="rounded-2xl bg-[#110E1B] border border-[#282042] p-4 flex flex-col justify-between">
            <div>
              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-xl bg-purple-500/15 border border-purple-500/30 flex items-center justify-center text-purple-400 shrink-0">
                  <MemoryStick className="w-4 h-4" />
                </div>
                <div className="flex-1">
                  <div className="text-[10px] font-mono uppercase tracking-wider text-zinc-400">
                    MEMÓRIA RAM
                  </div>
                  <div className="text-2xl font-extrabold font-mono text-white mt-0.5">
                    {telemetry ? `${telemetry.ramPercent}%` : '--%'}
                  </div>
                  <div className="text-[11px] text-zinc-400">
                    {telemetry
                      ? `${telemetry.ramUsedGb} GB de ${telemetry.ramTotalGb} GB em uso (${telemetry.ramFreeGb} GB livres)`
                      : 'Calculando...'}
                  </div>
                </div>
              </div>
              <div className="w-full h-2 bg-[#1D1830] rounded-full mt-3 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-purple-500 via-fuchsia-500 to-violet-400 transition-all duration-500"
                  style={{ width: `${Math.min(telemetry?.ramPercent ?? 0, 100)}%` }}
                />
              </div>
            </div>
            <button
              disabled={busyRam}
              onClick={async () => {
                setBusyRam(true);
                await onOptimizeRam();
                setBusyRam(false);
              }}
              className="mt-3 w-full py-2 rounded-xl bg-[#19142A] hover:bg-purple-600/20 border border-purple-500/30 text-xs font-semibold text-purple-200 transition-colors disabled:opacity-50"
            >
              {busyRam ? 'Otimizando Working Set...' : 'Limpar memória'}
            </button>
          </div>
        </div>

        {/* Center Column: PONTUAÇÃO Speedometer Gauge + 1-Click Boost Button */}
        <div className="lg:col-span-4 rounded-2xl bg-[#110E1B] border border-purple-500/30 p-6 flex flex-col items-center justify-between relative overflow-hidden shadow-lg shadow-purple-950/20">
          <div className="absolute -top-20 left-1/2 -translate-x-1/2 w-60 h-60 bg-purple-600/15 rounded-full blur-3xl pointer-events-none" />

          <div className="text-xs font-mono uppercase tracking-widest text-purple-300/80">
            PONTUAÇÃO DO SISTEMA
          </div>

          {/* Semicircle Speedometer Gauge */}
          <div className="relative w-56 h-36 flex items-end justify-center my-2">
            <svg className="w-56 h-32 overflow-visible" viewBox="0 0 200 110">
              <defs>
                <linearGradient id="neonPurpleGauge" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#EC4899" />
                  <stop offset="50%" stopColor="#A855F7" />
                  <stop offset="100%" stopColor="#8B5CF6" />
                </linearGradient>
              </defs>
              {/* Background Track Arc */}
              <path
                d="M 18 98 A 82 82 0 0 1 182 98"
                fill="none"
                stroke="#231C38"
                strokeWidth="14"
                strokeLinecap="round"
              />
              {/* Active Neon Arc */}
              <path
                d="M 18 98 A 82 82 0 0 1 182 98"
                fill="none"
                stroke="url(#neonPurpleGauge)"
                strokeWidth="14"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                className="transition-all duration-700"
              />
              {/* Scale Labels */}
              <text x="26" y="108" className="fill-zinc-500 text-[9px] font-mono">0</text>
              <text x="42" y="52" className="fill-zinc-500 text-[9px] font-mono">25</text>
              <text x="94" y="30" className="fill-zinc-500 text-[9px] font-mono">50</text>
              <text x="148" y="52" className="fill-zinc-500 text-[9px] font-mono">75</text>
              <text x="162" y="108" className="fill-zinc-500 text-[9px] font-mono">100</text>

              {/* Animated Needle Pointer */}
              <g transform={`translate(100, 98) rotate(${pointerAngle})`} className="transition-transform duration-700">
                <polygon points="-3,0 0,-68 3,0" fill="#E879F9" />
                <circle cx="0" cy="0" r="7" fill="#A855F7" stroke="#0D0A17" strokeWidth="3" />
              </g>
            </svg>
          </div>

          <div className="text-center">
            <div className="text-4xl font-extrabold text-white tracking-tight">
              {rawScore}
              <span className="text-xl text-purple-400 ml-0.5">%</span>
            </div>
            <div className="mt-1 inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-purple-500/20 border border-purple-400/40 text-purple-300">
              {rawScore >= 92 ? 'EXCELENTE' : rawScore >= 75 ? 'BOM' : 'PRECISA DE BOOST'}
            </div>
            <div className="text-[11px] text-zinc-400 mt-2">
              memória {telemetry?.ramPercent ?? 0}% em uso · limpeza {telemetry?.cleanableMb ?? 0} MB
            </div>
          </div>

          <button
            disabled={boosting}
            onClick={onRunOneClickBoost}
            className="mt-4 w-full py-3.5 rounded-xl bg-gradient-to-r from-purple-600 via-fuchsia-600 to-violet-600 hover:from-purple-500 hover:via-fuchsia-500 hover:to-violet-500 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-lg shadow-purple-600/30 transition-all disabled:opacity-50"
          >
            <Gauge className={`w-4 h-4 ${boosting ? 'animate-spin' : ''}`} />
            {boosting
              ? 'Aplicando Boost Máximo...'
              : totalPendingAdjustments > 0
              ? `Boost agora · ${totalPendingAdjustments} ajustes`
              : 'Reaplicar Boost Máximo (1 Clique)'}
          </button>
        </div>

        {/* Right Column: Smart Context Switcher (Gaming vs Dev) + Post-Format Card */}
        <div className="lg:col-span-4 rounded-2xl bg-[#110E1B] border border-[#282042] p-5 flex flex-col justify-between relative overflow-hidden">
          <div className="absolute -right-12 -top-12 w-44 h-44 bg-fuchsia-600/10 rounded-full blur-2xl pointer-events-none" />
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-purple-500/15 border border-purple-500/30 text-purple-300 text-[10px] font-mono uppercase">
              <Sparkles className="w-3 h-3" />
              MODO COMPETITIVO & DEV
            </div>
            <h2 className="text-lg font-bold text-white mt-2">
              Preparar PC para CS2 ou Trabalho
            </h2>
            <p className="text-xs text-zinc-400 mt-1 leading-relaxed">
              Pausa containers Docker, desliga o WSL2 (<code className="text-purple-300">vmmem</code>),
              para serviços pesados e ativa o plano sem Throttle States. A restauração integral do estado anterior não é garantida.
            </p>

            <div className="mt-3.5 space-y-1.5 text-xs text-zinc-300">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-purple-400 shrink-0" />
                <span>Ajustes de prioridade e energia (resultado varia)</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-purple-400 shrink-0" />
                <span>Snapshot automático dos seus apps e bancos Dev</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-purple-400 shrink-0" />
                <span>Configurador pós-formatação e ajustes por jogo</span>
              </div>
            </div>
          </div>

          <div className="mt-4 space-y-2.5">
            <div className="grid grid-cols-2 gap-2">
              <button
                disabled={switching}
                onClick={() => onSwitchMode('gaming', { ...options, selectedTargets })}
                className={`py-2.5 px-3 rounded-xl font-bold text-xs flex items-center justify-center gap-2 border transition-all ${
                  activeMode === 'gaming'
                    ? 'bg-purple-600 text-white border-purple-400 shadow-lg shadow-purple-600/30'
                    : 'bg-[#19142A] text-purple-200 border-purple-500/30 hover:bg-purple-600/20'
                }`}
              >
                <Gamepad2 className="w-4 h-4" />
                Modo CS2 / Jogo
              </button>

              <button
                disabled={switching}
                onClick={() => onSwitchMode('dev', options)}
                className={`py-2.5 px-3 rounded-xl font-bold text-xs flex items-center justify-center gap-2 border transition-all ${
                  activeMode === 'dev'
                    ? 'bg-emerald-600 text-white border-emerald-400 shadow-lg shadow-emerald-600/25'
                    : 'bg-[#19142A] text-zinc-200 border-[#2F264D] hover:border-emerald-500/40'
                }`}
              >
                <Code2 className="w-4 h-4" />
                Aplicar modo Dev
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                disabled={scanning}
                onClick={onScanMachine}
                className="py-2 px-3 rounded-xl bg-[#171326] hover:bg-[#211B36] border border-[#2C2347] text-xs font-medium text-purple-300 flex items-center justify-center gap-1.5 transition-colors"
              >
                <Radar className={`w-3.5 h-3.5 ${scanning ? 'animate-spin' : ''}`} />
                {scanning ? 'Varrendo...' : 'Varrer Processos'}
              </button>

              <button
                onClick={() => onNavigateTab('devtools')}
                className="py-2 px-3 rounded-xl bg-[#171326] hover:bg-[#211B36] border border-[#2C2347] text-xs font-medium text-fuchsia-300 flex items-center justify-center gap-1.5 transition-colors"
              >
                <Wrench className="w-3.5 h-3.5" />
                Pós-Formatação
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Optional Scanned Processes Drawer when user clicks "Varrer Processos" */}
      {scannedTargets.length > 0 && (
        <div className="rounded-2xl bg-[#110E1B] border border-purple-500/30 p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div className="text-xs font-mono text-zinc-200">
              PROCESSOS EM SEGUNDO PLANO:{' '}
              <span className="text-purple-400 font-bold">
                {selectedTargets.length}/{scannedTargets.length} marcados para fechar no Modo Jogo
              </span>
              <span className="ml-2 text-emerald-400">
                (~{totalSelectedRamMb.toFixed(0)} MB serão liberados e reabertos depois)
              </span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {[
                { key: 'stopDocker', label: 'Docker' },
                { key: 'shutdownWsl', label: 'WSL2' },
                { key: 'stopDatabases', label: 'Bancos' },
                { key: 'stopVmServices', label: 'VMs' },
              ].map((item) => {
                const k = item.key as keyof SwitchModeOptions;
                const active = !!options[k];
                return (
                  <button
                    key={item.key}
                    onClick={() => toggleOpt(k)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-mono border ${
                      active
                        ? 'bg-purple-500/20 border-purple-400/40 text-purple-200'
                        : 'bg-[#171326] border-[#282042] text-zinc-500'
                    }`}
                  >
                    {active ? '✓ ' : ''}
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 max-h-44 overflow-y-auto pr-1">
            {scannedTargets.map((t) => {
              const checked = selectedIds.has(t.id);
              return (
                <button
                  key={t.id}
                  onClick={() => toggleTarget(t.id)}
                  className={`px-3 py-2 rounded-xl border text-left text-xs flex items-center justify-between gap-2 transition-colors ${
                    checked
                      ? 'bg-purple-500/15 border-purple-400/40 text-white'
                      : 'bg-[#0C0A14] border-[#221C38] text-zinc-400 hover:border-purple-500/30'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="font-medium truncate">{t.displayName}</div>
                    <div className="text-[10px] font-mono text-zinc-500 uppercase">
                      {t.category} {t.ramMb > 0 ? `• ${t.ramMb} MB` : '• Serviço'}
                    </div>
                  </div>
                  <CheckCircle2
                    className={`w-4 h-4 shrink-0 ${checked ? 'text-purple-400' : 'text-zinc-700'}`}
                  />
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Real-Time Performance Monitor (CPU + GPU Temps, Clocks, VRAM, Power, Fan, RAM, Disk) */}
      <div className="rounded-2xl bg-[#110E1B] border border-[#282042] p-5 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#221B38] pb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-purple-500/15 border border-purple-500/30 flex items-center justify-center text-purple-400">
              <Activity className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-white">
                Monitor de Desempenho em Tempo Real
              </h2>
              <p className="text-[11px] text-zinc-400 font-mono">
                {telemetry?.cpuName ?? 'AMD Ryzen'} • {telemetry?.gpu?.name ?? 'NVIDIA GeForce RTX'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 bg-[#0B0913] p-1 rounded-xl border border-[#241D3B]">
            {(
              [
                { id: 'overview', label: 'CPU + GPU' },
                { id: 'cpu', label: 'CPU' },
                { id: 'gpu', label: 'GPU' },
                { id: 'ram', label: 'RAM' },
                { id: 'disk', label: 'Disco' },
              ] as { id: MonitorTab; label: string }[]
            ).map((tab) => (
              <button
                key={tab.id}
                onClick={() => setMonitorTab(tab.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  monitorTab === tab.id
                    ? 'bg-gradient-to-r from-purple-600 to-fuchsia-600 text-white shadow'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
            <button
              onClick={onRefreshTelemetry}
              className="px-2.5 py-1.5 rounded-lg text-zinc-400 hover:text-purple-300"
              title="Atualizar agora"
            >
              <RefreshCw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Detailed CPU & GPU Hardware Telemetry Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* CPU Card: Usage, Temp, Clock, Cores/Threads */}
          <div className="rounded-xl bg-[#161224] border border-[#2B2248] p-4">
            <div className="flex items-center justify-between text-xs text-zinc-400 mb-2">
              <span className="font-semibold text-purple-300 flex items-center gap-1.5">
                <Cpu className="w-4 h-4 text-purple-400" />
                PROCESSADOR (CPU)
              </span>
              <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-purple-500/15 text-purple-300 border border-purple-500/30">
                {telemetry?.cpuCores ?? 8}C / {telemetry?.cpuThreads ?? 16}T
              </span>
            </div>

            <div className="flex items-baseline justify-between mt-1">
              <div>
                <div className="text-3xl font-extrabold font-mono text-white">
                  {telemetry ? `${telemetry.cpuLoad}%` : '--%'}
                </div>
                <div className="text-[11px] text-zinc-400 truncate max-w-[190px]" title={telemetry?.cpuName}>
                  {telemetry?.cpuName ?? 'Carregando...'}
                </div>
              </div>
              <div className="text-right font-mono">
                <div className="flex items-center justify-end gap-1 text-sm font-bold text-amber-300">
                  <Thermometer className="w-3.5 h-3.5 text-amber-400" />
                  {telemetry?.cpuTempC ? `${telemetry.cpuTempC}°C` : '--°C'}
                </div>
                <div className="text-[11px] text-purple-300 mt-0.5">
                  {telemetry ? `${telemetry.cpuClockMhz} MHz` : '-- MHz'}
                </div>
              </div>
            </div>

            <div className="w-full h-1.5 bg-[#231C38] rounded-full mt-3 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-purple-500 to-fuchsia-500 transition-all duration-500"
                style={{ width: `${Math.min(telemetry?.cpuLoad ?? 0, 100)}%` }}
              />
            </div>
          </div>

          {/* GPU Core Card: Usage, Temp, Clock, Power, Fan */}
          <div className="rounded-xl bg-[#161224] border border-[#2B2248] p-4">
            <div className="flex items-center justify-between text-xs text-zinc-400 mb-2">
              <span className="font-semibold text-fuchsia-300 flex items-center gap-1.5">
                <Flame className="w-4 h-4 text-fuchsia-400" />
                PLACA DE VÍDEO (GPU)
              </span>
              <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-fuchsia-500/15 text-fuchsia-300 border border-fuchsia-500/30">
                {telemetry?.gpu?.pState ?? 'P0'} • {telemetry?.gpu ? `${telemetry.gpu.powerDrawW}W` : '--W'}
              </span>
            </div>

            <div className="flex items-baseline justify-between mt-1">
              <div>
                <div className="text-3xl font-extrabold font-mono text-white">
                  {telemetry?.gpu ? `${telemetry.gpu.loadPercent}%` : '--%'}
                </div>
                <div className="text-[11px] text-zinc-400 truncate max-w-[180px]">
                  {telemetry?.gpu?.name ?? 'NVIDIA GeForce RTX'}
                </div>
              </div>
              <div className="text-right font-mono">
                <div className="flex items-center justify-end gap-1 text-sm font-bold text-emerald-300">
                  <Thermometer className="w-3.5 h-3.5 text-emerald-400" />
                  {telemetry?.gpu ? `${telemetry.gpu.tempC}°C` : '--°C'}
                </div>
                <div className="text-[11px] text-fuchsia-300 mt-0.5">
                  {telemetry?.gpu ? `${telemetry.gpu.clockGraphicsMhz} MHz` : '-- MHz'}
                </div>
              </div>
            </div>

            <div className="w-full h-1.5 bg-[#231C38] rounded-full mt-3 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-fuchsia-500 to-purple-500 transition-all duration-500"
                style={{ width: `${Math.min(telemetry?.gpu?.loadPercent ?? 0, 100)}%` }}
              />
            </div>
          </div>

          {/* GPU VRAM & Cooling Card */}
          <div className="rounded-xl bg-[#161224] border border-[#2B2248] p-4">
            <div className="flex items-center justify-between text-xs text-zinc-400 mb-2">
              <span className="font-semibold text-violet-300 flex items-center gap-1.5">
                <MemoryStick className="w-4 h-4 text-violet-400" />
                VRAM & COOLING GPU
              </span>
              <span className="font-mono text-[11px] text-zinc-400 flex items-center gap-1">
                <Fan className="w-3 h-3 text-purple-400" />
                Fan {telemetry?.gpu ? `${telemetry.gpu.fanPercent}%` : '--%'}
              </span>
            </div>

            <div className="flex items-baseline justify-between mt-1">
              <div>
                <div className="text-2xl font-extrabold font-mono text-white">
                  {telemetry?.gpu
                    ? `${(telemetry.gpu.vramUsedMb / 1024).toFixed(1)} / ${(telemetry.gpu.vramTotalMb / 1024).toFixed(0)} GB`
                    : '-- / -- GB'}
                </div>
                <div className="text-[11px] text-zinc-400">
                  {telemetry?.gpu
                    ? `${telemetry.gpu.vramUsedMb} MiB usados (${telemetry.gpu.vramPercent}%)`
                    : 'VRAM dedicada'}
                </div>
              </div>
              <div className="text-right font-mono">
                <div className="text-xs font-bold text-violet-300">
                  Mem {telemetry?.gpu ? `${telemetry.gpu.clockMemMhz} MHz` : '--'}
                </div>
                <div className="text-[10px] text-zinc-500 mt-0.5">
                  Driver {telemetry?.gpu?.driverVersion ?? '--'}
                </div>
              </div>
            </div>

            <div className="w-full h-1.5 bg-[#231C38] rounded-full mt-3 overflow-hidden">
              <div
                className="h-full bg-violet-500 transition-all duration-500"
                style={{ width: `${Math.min(telemetry?.gpu?.vramPercent ?? 0, 100)}%` }}
              />
            </div>
          </div>

          {/* Energia & Storage Card */}
          <div className="rounded-xl bg-[#161224] border border-[#2B2248] p-4">
            <div className="flex items-center justify-between text-xs text-zinc-400 mb-2">
              <span className="font-semibold text-amber-300 flex items-center gap-1.5">
                <Zap className="w-4 h-4 text-amber-400" />
                ENERGIA & DISCOS
              </span>
              <span className="font-mono text-[10px] text-zinc-400">
                Up: {telemetry ? `${telemetry.uptimeHours}h` : '--'}
              </span>
            </div>

            <div className="text-xs font-bold text-white truncate" title={telemetry?.powerPlan}>
              {telemetry?.powerPlan ?? 'Verificando...'}
            </div>

            <div className="space-y-1.5 mt-2.5">
              {telemetry?.drives.slice(0, 2).map((d) => (
                <div key={d.letter} className="flex items-center justify-between text-[11px] font-mono">
                  <span className="text-zinc-300 flex items-center gap-1">
                    <HardDrive className="w-3 h-3 text-purple-400" />
                    {d.letter} <span className="text-zinc-500">({d.label})</span>
                  </span>
                  <span className="text-purple-300">
                    {d.usedGb}/{d.totalGb} GB ({d.percent}%)
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Live Animated Area Chart (Like bottom of Galdino Control screenshot 1) */}
        <div className="rounded-xl bg-[#0C0914] border border-[#231C38] p-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              {/* Circular Gauge on Left */}
              <div className="relative w-20 h-20 flex items-center justify-center shrink-0">
                <svg className="w-20 h-20 -rotate-90" viewBox="0 0 80 80">
                  <circle cx="40" cy="40" r="32" fill="none" stroke="#221B38" strokeWidth="7" />
                  <circle
                    cx="40"
                    cy="40"
                    r="32"
                    fill="none"
                    stroke="#A855F7"
                    strokeWidth="7"
                    strokeLinecap="round"
                    strokeDasharray={2 * Math.PI * 32}
                    strokeDashoffset={
                      2 *
                      Math.PI *
                      32 *
                      (1 -
                        Math.min(
                          100,
                          monitorTab === 'gpu'
                            ? telemetry?.gpu?.loadPercent ?? 0
                            : monitorTab === 'ram'
                            ? telemetry?.ramPercent ?? 0
                            : telemetry?.cpuLoad ?? 0
                        ) /
                          100)
                    }
                    className="transition-all duration-500"
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span className="text-base font-extrabold font-mono text-white">
                    {monitorTab === 'gpu'
                      ? `${telemetry?.gpu?.loadPercent ?? 0}%`
                      : monitorTab === 'ram'
                      ? `${telemetry?.ramPercent ?? 0}%`
                      : `${telemetry?.cpuLoad ?? 0}%`}
                  </span>
                  <span className="text-[9px] font-mono uppercase text-purple-300">
                    {monitorTab === 'gpu' ? 'USO GPU' : monitorTab === 'ram' ? 'USO RAM' : 'USO CPU'}
                  </span>
                </div>
              </div>

              <div className="space-y-1 text-xs font-mono">
                <div className="text-zinc-300 font-semibold">
                  {monitorTab === 'gpu'
                    ? `${telemetry?.gpu?.name ?? 'NVIDIA GPU'} (${telemetry?.gpu?.tempC ?? '--'}°C)`
                    : monitorTab === 'ram'
                    ? `Memória Física (${telemetry?.ramUsedGb ?? 0} GB / ${telemetry?.ramTotalGb ?? 0} GB)`
                    : `${telemetry?.cpuName ?? 'Processador'} (${telemetry?.cpuTempC ?? '--'}°C)`}
                </div>
                <div className="text-zinc-500 text-[11px]">
                  {monitorTab === 'gpu'
                    ? `Clock: ${telemetry?.gpu?.clockGraphicsMhz ?? 0} MHz • VRAM: ${telemetry?.gpu?.vramUsedMb ?? 0} MiB • Energia: ${telemetry?.gpu?.powerDrawW ?? 0}W`
                    : `Clock: ${telemetry?.cpuClockMhz ?? 0} MHz • Telemetria nativa C++`}
                </div>
              </div>
            </div>

            {/* Sparkline SVG Graph */}
            <div className="flex-1 min-w-[260px] h-28">
              <svg className="w-full h-full overflow-visible" viewBox="0 0 620 115" preserveAspectRatio="none">
                <defs>
                  <linearGradient id="purpleSparkFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#A855F7" stopOpacity="0.45" />
                    <stop offset="100%" stopColor="#A855F7" stopOpacity="0.0" />
                  </linearGradient>
                </defs>
                <line x1="0" y1="25" x2="620" y2="25" stroke="#1E1830" strokeDasharray="4 4" strokeWidth="1" />
                <line x1="0" y1="57" x2="620" y2="57" stroke="#1E1830" strokeDasharray="4 4" strokeWidth="1" />
                <line x1="0" y1="90" x2="620" y2="90" stroke="#1E1830" strokeDasharray="4 4" strokeWidth="1" />
                {spark.area && <polygon points={spark.area} fill="url(#purpleSparkFill)" />}
                {spark.line && (
                  <polyline
                    fill="none"
                    stroke="#C084FC"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    points={spark.line}
                  />
                )}
              </svg>
            </div>
          </div>
        </div>
      </div>

      {/* Live Execution Log */}
      <div className="rounded-xl bg-[#0B0913] border border-[#241D3B] overflow-hidden">
        <div className="px-4 py-2.5 bg-[#130F21] border-b border-[#241D3B] flex items-center justify-between text-xs font-mono text-zinc-400">
          <div className="flex items-center gap-2">
            <TerminalIcon className="w-3.5 h-3.5 text-purple-400" />
            <span>ELEFANTE CONTROL // LOG DE EXECUÇÃO</span>
          </div>
          <span className="text-[10px] text-purple-400">Monitor de desempenho ativo</span>
        </div>
        <div className="p-4 font-mono text-xs space-y-1.5 max-h-40 overflow-y-auto">
          {logs.length === 0 ? (
            <div className="text-zinc-600">Aguardando comando...</div>
          ) : (
            logs.map((line, i) => (
              <div key={i} className="text-zinc-300 flex items-start gap-2">
                <span className="text-purple-400 shrink-0">&gt;</span>
                <span>{line}</span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
