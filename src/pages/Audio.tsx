import { useCallback, useEffect, useRef, useState } from 'react';
import { AlertTriangle, CheckCircle2, Mic, Play, Square, VolumeX, Wrench } from 'lucide-react';

interface AudioParams {
  gainDb: number;
  gateDb: number;
  compAmount: number;
  outputDb: number;
  agc: boolean;
}

interface CableState {
  driver: boolean;
  device: boolean;
}

const DEFAULTS: AudioParams = { gainDb: 18, gateDb: -60, compAmount: 0.6, outputDb: 0, agc: true };
const CABLE = /cable|vb-?audio|voicemeeter|virtual audio/i;
const STORAGE_KEY = 'elefante.audio';

const PRESETS: { id: string; label: string; params: AudioParams }[] = [
  { id: 'mic', label: 'Mic fraco', params: { gainDb: 30, gateDb: -62, compAmount: 0.75, outputDb: -3, agc: true } },
  { id: 'padrao', label: 'Padrão', params: { gainDb: 18, gateDb: -60, compAmount: 0.6, outputDb: 0, agc: true } },
  { id: 'raw', label: 'Sem processar', params: { gainDb: 0, gateDb: -100, compAmount: 0, outputDb: 0, agc: false } },
];

const readStored = (): AudioParams => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULTS;
    return { ...DEFAULTS, ...(JSON.parse(raw) as Partial<AudioParams>) };
  } catch {
    return DEFAULTS;
  }
};

const fmtDb = (value: number) => `${value > 0 ? '+' : ''}${Math.round(value)} dB`;

export const Audio = () => {
  const [params, setParams] = useState<AudioParams>(readStored);
  const [inputs, setInputs] = useState<MediaDeviceInfo[]>([]);
  const [outputs, setOutputs] = useState<MediaDeviceInfo[]>([]);
  const [inputId, setInputId] = useState('');
  const [outputId, setOutputId] = useState('');
  const [cable, setCable] = useState<CableState>({ driver: false, device: false });
  const [running, setRunning] = useState(false);
  const [muted, setMuted] = useState(false);
  const [level, setLevel] = useState({ peak: -100, gain: 0 });
  const [error, setError] = useState('');
  const [installing, setInstalling] = useState(false);

  const ctxRef = useRef<AudioContext | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const workletRef = useRef<AudioWorkletNode | null>(null);
  const sinkRef = useRef<HTMLAudioElement | null>(null);
  const sinkGainRef = useRef<GainNode | null>(null);
  const lastMeterRef = useRef(0);

  const cableOutput = outputs.find((device) => CABLE.test(device.label));

  const refreshDevices = useCallback(async () => {
    try {
      const devices = await navigator.mediaDevices.enumerateDevices();
      setInputs(devices.filter((device) => device.kind === 'audioinput'));
      setOutputs(devices.filter((device) => device.kind === 'audiooutput'));
    } catch {
      setInputs([]);
      setOutputs([]);
    }
  }, []);

  const refreshCable = useCallback(async () => {
    if (!window.krnl?.audio) return;
    const state = await window.krnl.audio.getCableState();
    setCable(state);
  }, []);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(params));
  }, [params]);

  useEffect(() => {
    void refreshCable();
    const start = async () => {
      try {
        const probe = await navigator.mediaDevices.getUserMedia({ audio: true });
        probe.getTracks().forEach((track) => track.stop());
      } catch {
        /* the start button reports the real error */
      }
      await refreshDevices();
    };
    void start();
    const onChange = () => void refreshDevices();
    navigator.mediaDevices.addEventListener('devicechange', onChange);
    return () => {
      navigator.mediaDevices.removeEventListener('devicechange', onChange);
    };
  }, [refreshCable, refreshDevices]);

  // The cable is picked automatically: the point of the page is exactly this route.
  useEffect(() => {
    if (!outputId && cableOutput) setOutputId(cableOutput.deviceId);
  }, [cableOutput, outputId]);

  const pushParams = useCallback((next: AudioParams) => {
    workletRef.current?.port.postMessage({
      type: 'params',
      params: {
        gainDb: next.gainDb,
        gateDb: next.gateDb,
        compAmount: next.compAmount,
        outputDb: next.outputDb,
        agc: next.agc,
        targetDb: -18,
        ceilingDb: -1.5,
      },
    });
  }, []);

  useEffect(() => {
    pushParams(params);
  }, [params, pushParams]);

  const stop = useCallback(async () => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    sinkRef.current?.pause();
    sinkRef.current = null;
    sinkGainRef.current = null;
    workletRef.current = null;
    if (ctxRef.current) await ctxRef.current.close().catch(() => {});
    ctxRef.current = null;
    setRunning(false);
    setLevel({ peak: -100, gain: 0 });
  }, []);

  const start = useCallback(async () => {
    setError('');
    if (!cableOutput) {
      setError('Instale o cabo virtual (VB-CABLE) para outros programas ouvirem esta saída.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          deviceId: inputId ? { exact: inputId } : undefined,
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false,
          channelCount: 1,
        },
      });
      streamRef.current = stream;

      const ctx = new AudioContext({ latencyHint: 'interactive' });
      ctxRef.current = ctx;
      await ctx.resume();
      await ctx.audioWorklet.addModule(new URL('voice-processor.js', window.location.href).href);

      const source = ctx.createMediaStreamSource(stream);
      const highpass = new BiquadFilterNode(ctx, { type: 'highpass', frequency: 85, Q: 0.7 });
      const worklet = new AudioWorkletNode(ctx, 'voice-processor', {
        numberOfInputs: 1,
        numberOfOutputs: 1,
        outputChannelCount: [2],
      });
      workletRef.current = worklet;
      worklet.port.onmessage = (event: MessageEvent) => {
        if (event.data?.type !== 'meter') return;
        const now = performance.now();
        if (now - lastMeterRef.current < 80) return;
        lastMeterRef.current = now;
        setLevel({ peak: event.data.peakDb as number, gain: event.data.gainDb as number });
      };

      source.connect(highpass);
      highpass.connect(worklet);

      const destination = ctx.createMediaStreamDestination();
      const sinkGain = ctx.createGain();
      sinkGain.gain.value = muted ? 0 : 1;
      sinkGainRef.current = sinkGain;
      worklet.connect(sinkGain).connect(destination);

      const sink = new globalThis.Audio();
      sink.srcObject = destination.stream;
      sink.autoplay = true;
      await sink.setSinkId(cableOutput.deviceId);
      await sink.play().catch(() => {});
      sinkRef.current = sink;

      pushParams(params);
      setRunning(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Não consegui abrir o microfone.');
      await stop();
    }
  }, [cableOutput, inputId, muted, params, pushParams, stop]);

  useEffect(() => {
    if (sinkGainRef.current) sinkGainRef.current.gain.value = muted ? 0 : 1;
  }, [muted]);

  useEffect(() => {
    return () => {
      void stop();
    };
  }, [stop]);

  const installCable = async () => {
    if (!window.krnl?.audio) return;
    setInstalling(true);
    try {
      const result = await window.krnl.audio.installCable();
      setError(result.message);
      await refreshCable();
    } finally {
      setInstalling(false);
    }
  };

  const meterWidth = Math.max(0, Math.min(100, ((level.peak + 60) / 60) * 100));
  const meterColor = level.peak > -3 ? 'bg-rose-400' : level.peak > -9 ? 'bg-amber-300' : 'bg-emerald-400';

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

      {!cable.device && (
        <div className="rounded-[2px] border border-amber-500/40 bg-amber-500/10 p-4">
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
            <div className="space-y-2">
              <p className="text-sm text-[#f3e4c4]">
                {cable.driver
                  ? 'O driver VB-CABLE está instalado, mas o cabo ainda não aparece. Reinicie o Windows para ativá-lo.'
                  : 'Falta o cabo virtual (VB-CABLE). Sem ele o Windows não tem onde entregar o áudio tratado.'}
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => void installCable()}
                  disabled={installing}
                  className="inline-flex items-center gap-2 rounded-[2px] border border-[#7350b9] bg-[#7350b9]/25 px-3 py-2 font-mono text-[11px] text-[#e6dcf7] hover:bg-[#7350b9]/40 disabled:opacity-50"
                >
                  <Wrench className="h-3.5 w-3.5" />
                  {installing ? 'Abrindo o instalador…' : 'Instalar VB-CABLE'}
                </button>
                <span className="font-mono text-[10px] text-[#a8a79f]">
                  O instalador abre em modo administrador. Depois, reinicie o PC.
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {cable.device && (
        <div className="flex items-center gap-2 rounded-[2px] border border-emerald-500/30 bg-emerald-500/10 px-4 py-2 text-xs text-emerald-200">
          <CheckCircle2 className="h-4 w-4" />
          Cabo virtual pronto: no Discord, escolha <strong className="font-mono">CABLE Output</strong> como microfone.
        </div>
      )}

      {error && (
        <div className="rounded-[2px] border border-rose-500/40 bg-rose-500/10 px-4 py-2 text-xs text-rose-200">
          {error}
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-[1.15fr_1fr]">
        <section className="rounded-[2px] border border-[#45453d] bg-[#242326] p-4">
          <h2 className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#a8a79f]">Microfone</h2>

          <label className="mt-3 block text-xs text-[#a8a79f]">
            Entrada
            <select
              value={inputId}
              onChange={(event) => setInputId(event.target.value)}
              className="mt-1 w-full rounded-[2px] border border-[#45453d] bg-[#1c1c1b] px-3 py-2 text-sm text-[#efeee9]"
            >
              <option value="">padrão do sistema</option>
              {inputs.map((device) => (
                <option key={device.deviceId} value={device.deviceId}>
                  {device.label || 'Dispositivo'}
                </option>
              ))}
            </select>
          </label>

          {(
            [
              ['gainDb', 'Ganho', 0, 36, 1, fmtDb(params.gainDb)],
              ['gateDb', 'Portão de ruído', -100, -30, 1, params.gateDb <= -99 ? 'desligado' : `${Math.round(params.gateDb)} dB`],
              ['compAmount', 'Compressor', 0, 1, 0.01, `${Math.round(params.compAmount * 100)}%`],
              ['outputDb', 'Saída', -12, 12, 1, fmtDb(params.outputDb)],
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
                value={params[key]}
                onChange={(event) => setParams((prev) => ({ ...prev, [key]: Number(event.target.value) }))}
                className="mt-1 w-full accent-[#7350b9]"
              />
            </label>
          ))}

          <label className="mt-3 flex items-center gap-2 text-xs text-[#a8a79f]">
            <input
              type="checkbox"
              checked={params.agc}
              onChange={(event) => setParams((prev) => ({ ...prev, agc: event.target.checked }))}
              className="accent-[#7350b9]"
            />
            Nivelar automaticamente (recomendado para mic baixo)
          </label>

          <div className="mt-3 flex flex-wrap gap-2">
            {PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => setParams(preset.params)}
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
                {level.peak <= -99 ? '—' : Math.round(level.peak)} <span className="text-[10px]">dBFS</span>
              </span>
              <span className="font-mono text-[10px]">
                {running && params.agc ? `nivelando ${fmtDb(level.gain)}` : running ? 'rodando' : 'parado'}
              </span>
            </div>
          </section>

          <section className="rounded-[2px] border border-[#45453d] bg-[#242326] p-4">
            <h2 className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#a8a79f]">Saída</h2>

            <label className="mt-3 block text-xs text-[#a8a79f]">
              Dispositivo
              <select
                value={outputId}
                onChange={(event) => setOutputId(event.target.value)}
                className="mt-1 w-full rounded-[2px] border border-[#45453d] bg-[#1c1c1b] px-3 py-2 text-sm text-[#efeee9]"
              >
                <option value="">padrão do sistema</option>
                {outputs.map((device) => (
                  <option key={device.deviceId} value={device.deviceId}>
                    {device.label || 'Dispositivo'}
                  </option>
                ))}
              </select>
            </label>

            <div className="mt-3 flex gap-2">
              <button
                type="button"
                onClick={() => void start()}
                disabled={running}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-[2px] border border-[#7350b9] bg-[#7350b9]/30 px-3 py-2 font-mono text-[11px] text-[#efe7fb] hover:bg-[#7350b9]/45 disabled:opacity-40"
              >
                <Play className="h-3.5 w-3.5" /> Iniciar
              </button>
              <button
                type="button"
                onClick={() => void stop()}
                disabled={!running}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-[2px] border border-[#45453d] px-3 py-2 font-mono text-[11px] text-[#c9c8c0] hover:border-[#7350b9] disabled:opacity-40"
              >
                <Square className="h-3.5 w-3.5" /> Parar
              </button>
              <button
                type="button"
                onClick={() => setMuted((prev) => !prev)}
                title="Mutar"
                className={`inline-flex items-center justify-center rounded-[2px] border px-3 py-2 ${
                  muted ? 'border-rose-400/60 bg-rose-500/20 text-rose-200' : 'border-[#45453d] text-[#c9c8c0] hover:border-[#7350b9]'
                }`}
              >
                <VolumeX className="h-3.5 w-3.5" />
              </button>
            </div>

            <p className="mt-2 flex items-center gap-1.5 font-mono text-[10px] text-[#8f8e86]">
              <Mic className="h-3 w-3" />
              {running ? 'enviando para o cabo' : 'pare o app antes de trocar de microfone'}
            </p>
          </section>
        </div>
      </div>
    </div>
  );
};
