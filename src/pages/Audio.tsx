import { useEffect, useState, useSyncExternalStore } from 'react';
import { AlertTriangle, CheckCircle2, Mic, Play, Square, VolumeX, Wrench } from 'lucide-react';
import { audioEngine, type AudioParams } from '../audio/engine';

const PRESETS: { id: string; label: string; params: AudioParams }[] = [
  { id: 'mic', label: 'Mic fraco', params: { gainDb: 30, gateDb: -62, compAmount: 0.75, outputDb: -3, agc: true } },
  { id: 'padrao', label: 'Padrão', params: { gainDb: 18, gateDb: -60, compAmount: 0.6, outputDb: 0, agc: true } },
  { id: 'raw', label: 'Sem processar', params: { gainDb: 0, gateDb: -100, compAmount: 0, outputDb: 0, agc: false } },
];

const fmtDb = (value: number) => `${value > 0 ? '+' : ''}${Math.round(value)} dB`;

export const Audio = () => {
  const audio = useSyncExternalStore(audioEngine.subscribe, audioEngine.getSnapshot);
  const [openAtLogin, setOpenAtLogin] = useState(false);

  useEffect(() => {
    void window.krnl?.app?.getPrefs().then((prefs) => setOpenAtLogin(prefs.openAtLogin));
  }, []);

  const toggleOpenAtLogin = async (enabled: boolean) => {
    setOpenAtLogin(enabled);
    await window.krnl?.app?.setPrefs({ minimizeToTray: true, openAtLogin: enabled });
  };

  const meterWidth = Math.max(0, Math.min(100, ((audio.level.peak + 60) / 60) * 100));
  const meterColor = audio.level.peak > -3 ? 'bg-rose-400' : audio.level.peak > -9 ? 'bg-amber-300' : 'bg-emerald-400';

  return (
    <div className="space-y-4">
      <div>
        <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#a8a79f]">Áudio</p>
        <h1 className="mt-1 text-2xl font-semibold text-[#efeee9]">Microfone & mesa de som</h1>
        <p className="mt-1 max-w-2xl text-sm text-[#a8a79f]">
          Ganho, portão de ruído e compressor para um microfone que chega baixo. O áudio tratado sai
          pelo cabo virtual, então Discord, OBS e o navegador ouvem você mais alto sem trocar o headset.
        </p>
      </div>

      {!audio.cable.device && (
        <div className="rounded-[2px] border border-amber-500/40 bg-amber-500/10 p-4">
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
            <div className="space-y-2">
              <p className="text-sm text-[#f3e4c4]">
                {audio.cable.driver
                  ? 'O driver VB-CABLE está instalado, mas o cabo ainda não aparece. Reinicie o Windows para ativá-lo.'
                  : 'Falta o cabo virtual (VB-CABLE). Sem ele o Windows não tem onde entregar o áudio tratado.'}
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => void audioEngine.installCable()}
                  className="inline-flex items-center gap-2 rounded-[2px] border border-[#7350b9] bg-[#7350b9]/25 px-3 py-2 font-mono text-[11px] text-[#e6dcf7] hover:bg-[#7350b9]/40"
                >
                  <Wrench className="h-3.5 w-3.5" />
                  Instalar VB-CABLE
                </button>
                <span className="font-mono text-[10px] text-[#a8a79f]">
                  O instalador abre em modo administrador. Depois, reinicie o PC.
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {audio.cable.device && (
        <div className="flex items-center gap-2 rounded-[2px] border border-emerald-500/30 bg-emerald-500/10 px-4 py-2 text-xs text-emerald-200">
          <CheckCircle2 className="h-4 w-4" />
          Cabo virtual pronto: no Discord, escolha <strong className="font-mono">CABLE Output</strong> como microfone.
        </div>
      )}

      {audio.error && (
        <div className="rounded-[2px] border border-rose-500/40 bg-rose-500/10 px-4 py-2 text-xs text-rose-200">
          {audio.error}
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-[1.15fr_1fr]">
        <section className="rounded-[2px] border border-[#45453d] bg-[#242326] p-4">
          <h2 className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#a8a79f]">Microfone</h2>

          <label className="mt-3 block text-xs text-[#a8a79f]">
            Entrada
            <select
              value={audio.inputId}
              onChange={(event) => audioEngine.setInputId(event.target.value)}
              className="mt-1 w-full rounded-[2px] border border-[#45453d] bg-[#1c1c1b] px-3 py-2 text-sm text-[#efeee9]"
            >
              <option value="">padrão do sistema</option>
              {audio.inputs.map((device) => (
                <option key={device.id} value={device.id}>
                  {device.label}
                </option>
              ))}
            </select>
          </label>

          {(
            [
              ['gainDb', 'Ganho', 0, 36, 1, fmtDb(audio.params.gainDb)],
              ['gateDb', 'Portão de ruído', -100, -30, 1, audio.params.gateDb <= -99 ? 'desligado' : `${Math.round(audio.params.gateDb)} dB`],
              ['compAmount', 'Compressor', 0, 1, 0.01, `${Math.round(audio.params.compAmount * 100)}%`],
              ['outputDb', 'Saída', -12, 12, 1, fmtDb(audio.params.outputDb)],
            ] as const
          ).map(([key, label, min, max, step, value]) => (
            <label key={key} className="mt-3 block text-xs text-[#a8a79f]">
              <span className="flex justify-between">
                <span>{label}</span>
                <span className="font-mono text-[#c5b3e6]">{value}</span>
              </span>
              <input
                type="range"
                min={min}
                max={max}
                step={step}
                value={audio.params[key]}
                onChange={(event) => audioEngine.setParams({ [key]: Number(event.target.value) })}
                className="mt-1 w-full accent-[#7350b9]"
              />
            </label>
          ))}

          <label className="mt-3 flex items-center gap-2 text-xs text-[#a8a79f]">
            <input
              type="checkbox"
              checked={audio.params.agc}
              onChange={(event) => audioEngine.setParams({ agc: event.target.checked })}
              className="accent-[#7350b9]"
            />
            Nivelar automaticamente (recomendado para mic baixo)
          </label>

          <div className="mt-3 flex flex-wrap gap-2">
            {PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => audioEngine.setParams(preset.params)}
                className="rounded-[2px] border border-[#45453d] px-2.5 py-1 font-mono text-[10px] text-[#c9c8c0] hover:border-[#7350b9] hover:text-[#efeee9]"
              >
                {preset.label}
              </button>
            ))}
          </div>
        </section>

        <div className="space-y-4">
          <section className="rounded-[2px] border border-[#45453d] bg-[#242326] p-4">
            <h2 className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#a8a79f]">Nível</h2>
            <div className="mt-3 h-4 w-full overflow-hidden rounded-[2px] border border-[#45453d] bg-[#131312]">
              <div className={`h-full ${meterColor} transition-[width] duration-75`} style={{ width: `${meterWidth}%` }} />
            </div>
            <div className="mt-2 flex items-baseline justify-between text-xs text-[#a8a79f]">
              <span className="font-mono text-lg text-[#efeee9]">
                {audio.level.peak <= -99 ? '—' : Math.round(audio.level.peak)} <span className="text-[10px]">dBFS</span>
              </span>
              <span className="font-mono text-[10px]">
                {audio.running && audio.params.agc
                  ? `nivelando ${fmtDb(audio.level.gain)}`
                  : audio.running
                    ? 'rodando'
                    : 'parado'}
              </span>
            </div>
          </section>

          <section className="rounded-[2px] border border-[#45453d] bg-[#242326] p-4">
            <h2 className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#a8a79f]">Saída</h2>

            <label className="mt-3 block text-xs text-[#a8a79f]">
              Dispositivo
              <select
                value={audio.outputId}
                onChange={(event) => void audioEngine.setOutputId(event.target.value)}
                className="mt-1 w-full rounded-[2px] border border-[#45453d] bg-[#1c1c1b] px-3 py-2 text-sm text-[#efeee9]"
              >
                <option value="">padrão do sistema</option>
                {audio.outputs.map((device) => (
                  <option key={device.id} value={device.id}>
                    {device.label}
                  </option>
                ))}
              </select>
            </label>

            <div className="mt-3 flex gap-2">
              <button
                type="button"
                onClick={() => void audioEngine.start()}
                disabled={audio.running || audio.starting}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-[2px] border border-[#7350b9] bg-[#7350b9]/30 px-3 py-2 font-mono text-[11px] text-[#efe7fb] hover:bg-[#7350b9]/45 disabled:opacity-40"
              >
                <Play className="h-3.5 w-3.5" /> {audio.starting ? 'Abrindo…' : 'Iniciar'}
              </button>
              <button
                type="button"
                onClick={() => void audioEngine.stop()}
                disabled={!audio.running}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-[2px] border border-[#45453d] px-3 py-2 font-mono text-[11px] text-[#c9c8c0] hover:border-[#7350b9] disabled:opacity-40"
              >
                <Square className="h-3.5 w-3.5" /> Parar
              </button>
              <button
                type="button"
                onClick={() => audioEngine.setMuted(!audio.muted)}
                title="Mutar"
                className={`inline-flex items-center justify-center rounded-[2px] border px-3 py-2 ${
                  audio.muted
                    ? 'border-rose-400/60 bg-rose-500/20 text-rose-200'
                    : 'border-[#45453d] text-[#c9c8c0] hover:border-[#7350b9]'
                }`}
              >
                <VolumeX className="h-3.5 w-3.5" />
              </button>
            </div>

            <label className="mt-3 flex items-center gap-2 text-xs text-[#a8a79f]">
              <input
                type="checkbox"
                checked={audio.autoStart}
                onChange={(event) => audioEngine.setAutoStart(event.target.checked)}
                className="accent-[#7350b9]"
              />
              Ligar o áudio junto com o app
            </label>

            <label className="mt-2 flex items-center gap-2 text-xs text-[#a8a79f]">
              <input
                type="checkbox"
                checked={openAtLogin}
                onChange={(event) => void toggleOpenAtLogin(event.target.checked)}
                className="accent-[#7350b9]"
              />
              Abrir com o Windows (fica na bandeja)
            </label>

            {(() => {
              const chosen = audio.outputs.find((device) => device.id === audio.outputId);
              const toCable = !chosen || /cable|vb-?audio|voicemeeter|virtual audio/i.test(chosen.label);
              return (
                <p className={`mt-2 flex items-center gap-1.5 font-mono text-[10px] ${toCable ? 'text-[#8f8e86]' : 'text-amber-300'}`}>
                  <Mic className="h-3 w-3" />
                  {audio.running
                    ? toCable
                      ? 'enviando para o cabo'
                      : 'cuidado: enviando para um alto-falante, isso pode dar microfonia'
                    : 'pare o app antes de trocar de microfone'}
                </p>
              );
            })()}
          </section>
        </div>
      </div>
    </div>
  );
};
