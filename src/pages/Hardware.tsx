import React from 'react';
import {
  Cpu,
  MemoryStick,
  Monitor,
  AlertTriangle,
  CheckCircle2,
  RefreshCw,
  Thermometer,
  Flame,
  Fan,
} from 'lucide-react';
import type { HardwareCheckup, TelemetryData } from '../types/krnl';

interface HardwareProps {
  hardware: HardwareCheckup | null;
  telemetry: TelemetryData | null;
  onRefresh: () => void;
}

export const Hardware: React.FC<HardwareProps> = ({ hardware, telemetry, onRefresh }) => {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-extrabold text-white">Meu PC (Check-up de Hardware)</h1>
          <p className="text-xs text-zinc-400 mt-1">
            Inspeção real de CPU, módulos RAM (XMP / Dual Channel), GPU NVIDIA RTX e sensores térmicos.
          </p>
        </div>
        <button
          onClick={onRefresh}
          className="px-4 py-2 rounded-xl bg-[#161224] hover:bg-purple-600/20 border border-purple-500/30 text-xs font-semibold text-purple-200 flex items-center gap-2 transition-colors"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Atualizar Diagnóstico
        </button>
      </div>

      {!hardware ? (
        <div className="p-8 rounded-2xl bg-[#110E1B] border border-[#282042] text-center text-sm text-zinc-400">
          Carregando informações de hardware...
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* CPU */}
            <div className="rounded-2xl bg-[#110E1B] border border-[#282042] p-5">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2.5">
                  <Cpu className="w-4 h-4 text-purple-400" />
                  <h2 className="text-sm font-bold text-white">Processador (CPU)</h2>
                </div>
                {telemetry?.cpuTempC && (
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-mono font-bold bg-amber-500/15 text-amber-300 border border-amber-500/30 flex items-center gap-1">
                    <Thermometer className="w-3.5 h-3.5" />
                    {telemetry.cpuTempC}°C
                  </span>
                )}
              </div>
              <div className="text-base font-extrabold text-white">{hardware.cpu.name}</div>
              <div className="mt-4 grid grid-cols-3 gap-2.5 font-mono text-xs">
                <div className="p-3 rounded-xl bg-[#161224] border border-[#292145]">
                  <div className="text-zinc-500 text-[10px]">Núcleos Físicos</div>
                  <div className="text-purple-200 font-bold mt-0.5">{hardware.cpu.cores} Cores</div>
                </div>
                <div className="p-3 rounded-xl bg-[#161224] border border-[#292145]">
                  <div className="text-zinc-500 text-[10px]">Threads Lógicas</div>
                  <div className="text-purple-200 font-bold mt-0.5">{hardware.cpu.threads} Threads</div>
                </div>
                <div className="p-3 rounded-xl bg-[#161224] border border-[#292145]">
                  <div className="text-zinc-500 text-[10px]">Clock Base / Atual</div>
                  <div className="text-purple-200 font-bold mt-0.5">
                    {telemetry?.cpuClockMhz || hardware.cpu.maxClockMhz} MHz
                  </div>
                </div>
              </div>
            </div>

            {/* GPU */}
            <div className="rounded-2xl bg-[#110E1B] border border-[#282042] p-5">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2.5">
                  <Monitor className="w-4 h-4 text-fuchsia-400" />
                  <h2 className="text-sm font-bold text-white">Placa de Vídeo (GPU)</h2>
                </div>
                {telemetry?.gpu && (
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-mono font-bold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 flex items-center gap-1">
                      <Thermometer className="w-3.5 h-3.5" />
                      {telemetry.gpu.tempC}°C
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-mono font-bold bg-purple-500/15 text-purple-300 border border-purple-500/30 flex items-center gap-1">
                      <Fan className="w-3 h-3" />
                      {telemetry.gpu.fanPercent}%
                    </span>
                  </div>
                )}
              </div>

              <div className="text-base font-extrabold text-white">
                {telemetry?.gpu?.name || hardware.gpu[0]?.name || 'GPU Dedicada'}
              </div>

              {telemetry?.gpu && (
                <div className="mt-4 grid grid-cols-3 gap-2.5 font-mono text-xs">
                  <div className="p-3 rounded-xl bg-[#161224] border border-[#292145]">
                    <div className="text-zinc-500 text-[10px]">VRAM Usada / Total</div>
                    <div className="text-fuchsia-200 font-bold mt-0.5">
                      {telemetry.gpu.vramUsedMb} / {telemetry.gpu.vramTotalMb} MB
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-[#161224] border border-[#292145]">
                    <div className="text-zinc-500 text-[10px]">Clocks (Core / Mem)</div>
                    <div className="text-fuchsia-200 font-bold mt-0.5">
                      {telemetry.gpu.clockGraphicsMhz} / {telemetry.gpu.clockMemMhz} MHz
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-[#161224] border border-[#292145]">
                    <div className="text-zinc-500 text-[10px]">Energia & Estado</div>
                    <div className="text-fuchsia-200 font-bold mt-0.5 flex items-center gap-1">
                      <Flame className="w-3 h-3 text-fuchsia-400" />
                      {telemetry.gpu.powerDrawW}W ({telemetry.gpu.pState})
                    </div>
                  </div>
                </div>
              )}

              <div className="mt-3 pt-3 border-t border-[#221B38] text-xs font-mono text-zinc-400 flex items-center justify-between">
                <span>Driver NVIDIA: {telemetry?.gpu?.driverVersion || hardware.gpu[0]?.driverVersion || 'N/A'}</span>
                <span>
                  SO: {hardware.osName} ({hardware.osBuild})
                </span>
              </div>
            </div>
          </div>

          {/* RAM DIMMs */}
          <div className="rounded-2xl bg-[#110E1B] border border-[#282042] p-5">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div className="flex items-center gap-2.5">
                <MemoryStick className="w-4 h-4 text-purple-400" />
                <h2 className="text-sm font-bold text-white">
                  Memória RAM ({telemetry?.ramTotalGb ?? 16} GB Total Instalado)
                </h2>
              </div>

              {hardware.ramWarning ? (
                <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-300 text-xs">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                  <span>{hardware.ramWarning}</span>
                </div>
              ) : (
                <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Memória RAM operando com baixa latência</span>
                </div>
              )}
            </div>

            {hardware.ramDimms.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
                {hardware.ramDimms.map((d, i) => (
                  <div
                    key={i}
                    className="p-3.5 rounded-xl bg-[#161224] border border-[#292145] font-mono text-xs"
                  >
                    <div className="flex items-center justify-between text-zinc-400 mb-1">
                      <span>{d.slot || `DIMM ${i + 1}`}</span>
                      <span className="text-purple-300 font-bold">{d.capacityGb} GB</span>
                    </div>
                    <div className="text-white font-bold">{d.configuredMhz || d.speedMhz} MHz</div>
                    <div className="text-[11px] text-zinc-500 mt-1 truncate" title={d.partNumber}>
                      Part: {d.partNumber || 'DDR4 High Speed'}
                    </div>
                    <div className="text-[11px] text-zinc-500">Max XMP/DOCP: {d.speedMhz} MHz</div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 font-mono text-xs">
                <div className="p-3.5 rounded-xl bg-[#161224] border border-[#292145]">
                  <div className="text-zinc-500 text-[10px]">Total Físico</div>
                  <div className="text-base font-bold text-white mt-0.5">{telemetry?.ramTotalGb ?? 16} GB</div>
                </div>
                <div className="p-3.5 rounded-xl bg-[#161224] border border-[#292145]">
                  <div className="text-zinc-500 text-[10px]">Em Uso Agora</div>
                  <div className="text-base font-bold text-purple-300 mt-0.5">
                    {telemetry?.ramUsedGb ?? 0} GB ({telemetry?.ramPercent ?? 0}%)
                  </div>
                </div>
                <div className="p-3.5 rounded-xl bg-[#161224] border border-[#292145]">
                  <div className="text-zinc-500 text-[10px]">Disponível / Livre</div>
                  <div className="text-base font-bold text-emerald-300 mt-0.5">{telemetry?.ramFreeGb ?? 0} GB</div>
                </div>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
};
