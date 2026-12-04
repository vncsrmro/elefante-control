// The microphone chain lives outside the page: it has to start with the app (and keep
// running when the window is in the tray), so a page component cannot own it.

export interface AudioParams {
  gainDb: number;
  gateDb: number;
  compAmount: number;
  outputDb: number;
  agc: boolean;
}

export interface AudioDevice {
  id: string;
  label: string;
}

export interface AudioSnapshot {
  ready: boolean;
  running: boolean;
  starting: boolean;
  muted: boolean;
  error: string;
  level: { peak: number; gain: number };
  params: AudioParams;
  autoStart: boolean;
  inputId: string;
  outputId: string;
  inputs: AudioDevice[];
  outputs: AudioDevice[];
  cable: { driver: boolean; device: boolean };
}

const CABLE = /cable|vb-?audio|voicemeeter|virtual audio/i;
const STORAGE_KEY = 'elefante.audio';
const DEFAULTS: AudioParams = { gainDb: 18, gateDb: -60, compAmount: 0.6, outputDb: 0, agc: true };

interface Stored {
  params?: Partial<AudioParams>;
  autoStart?: boolean;
  inputId?: string;
  outputId?: string;
}

const readStored = (): Stored => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Stored) : {};
  } catch {
    return {};
  }
};

class AudioEngine {
  private snapshot: AudioSnapshot = {
    ready: false,
    running: false,
    starting: false,
    muted: false,
    error: '',
    level: { peak: -100, gain: 0 },
    params: DEFAULTS,
    autoStart: true,
    inputId: '',
    outputId: '',
    inputs: [],
    outputs: [],
    cable: { driver: false, device: false },
  };

  private listeners = new Set<() => void>();
  private ctx: AudioContext | null = null;
  private stream: MediaStream | null = null;
  private worklet: AudioWorkletNode | null = null;
  private sinkGain: GainNode | null = null;
  private sink: HTMLAudioElement | null = null;
  private lastMeter = 0;
  private initialised = false;

  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  getSnapshot = () => this.snapshot;

  private set(patch: Partial<AudioSnapshot>) {
    this.snapshot = { ...this.snapshot, ...patch };
    for (const listener of this.listeners) listener();
  }

  private persist() {
    const { params, autoStart, inputId, outputId } = this.snapshot;
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ params, autoStart, inputId, outputId }));
  }

  private async refreshDevices() {
    try {
      const devices = await navigator.mediaDevices.enumerateDevices();
      const inputs = devices
        .filter((device) => device.kind === 'audioinput')
        .map((device) => ({ id: device.deviceId, label: device.label || 'Dispositivo' }));
      const outputs = devices
        .filter((device) => device.kind === 'audiooutput')
        .map((device) => ({ id: device.deviceId, label: device.label || 'Dispositivo' }))
        .filter((device) => CABLE.test(device.label));
      const cableDevice = outputs.find((device) => CABLE.test(device.label));
      // Só vale continuar na saída salva se ela ainda for um cabo: mandar o microfone
      // para os alto-falantes é microfonia, e o app existe para ir parar no cabo.
      const saved = outputs.find((device) => device.id === this.snapshot.outputId);
      const outputId = saved && CABLE.test(saved.label) ? saved.id : (cableDevice?.id ?? this.snapshot.outputId);
      this.set({ inputs, outputs, outputId });

      // O cabo sumiu com o áudio ligado: o Windows cairia no alto-falante e a voz vazaria.
      if (this.snapshot.running && !cableDevice) {
        this.set({ error: 'O cabo virtual sumiu; parei o áudio para não vazar nos alto-falantes.' });
        void this.stop();
      }
    } catch {
      this.set({ inputs: [], outputs: [] });
    }
  }

  private async refreshCable() {
    try {
      const cable = (await window.krnl?.audio?.getCableState()) ?? { driver: false, device: false };
      this.set({ cable });
      return cable;
    } catch {
      return { driver: false, device: false };
    }
  }

  async init() {
    if (this.initialised) return;
    this.initialised = true;
    const stored = readStored();
    this.set({
      params: { ...DEFAULTS, ...(stored.params ?? {}) },
      autoStart: stored.autoStart ?? true,
      inputId: stored.inputId ?? '',
      outputId: stored.outputId ?? '',
    });

    try {
      const probe = await navigator.mediaDevices.getUserMedia({ audio: true });
      probe.getTracks().forEach((track) => track.stop());
    } catch {
      /* start() reports the real error */
    }
    await this.refreshCable();
    await this.refreshDevices();
    this.set({ ready: true });

    navigator.mediaDevices.addEventListener('devicechange', () => {
      void this.refreshDevices();
    });

    // The point of the feature is that nobody has to remember to press play.
    if (this.snapshot.autoStart && this.snapshot.cable.device) {
      await this.start();
    }
  }

  setParams(patch: Partial<AudioParams>) {
    this.set({ params: { ...this.snapshot.params, ...patch } });
    this.pushParams();
    this.persist();
  }

  setAutoStart(value: boolean) {
    this.set({ autoStart: value });
    this.persist();
  }

  setInputId(inputId: string) {
    this.set({ inputId });
    this.persist();
    if (this.snapshot.running) void this.restart();
  }

  async setOutputId(outputId: string) {
    this.set({ outputId });
    this.persist();
    if (this.sink) await this.sink.setSinkId(outputId || '').catch(() => {});
  }

  setMuted(muted: boolean) {
    this.set({ muted });
    if (this.sinkGain) this.sinkGain.gain.value = muted ? 0 : 1;
  }

  private pushParams() {
    const { params } = this.snapshot;
    this.worklet?.port.postMessage({
      type: 'params',
      params: {
        gainDb: params.gainDb,
        gateDb: params.gateDb,
        compAmount: params.compAmount,
        outputDb: params.outputDb,
        agc: params.agc,
        targetDb: -18,
        ceilingDb: -1.5,
      },
    });
  }

  async start() {
    if (this.snapshot.running || this.snapshot.starting) return;
    this.set({ starting: true, error: '' });
    try {
      const cable = await this.refreshCable();
      if (!cable.device) {
        this.set({
          starting: false,
          error: 'Instale o cabo virtual (VB-CABLE) para outros programas ouvirem esta saída.',
        });
        return;
      }
      await this.refreshDevices();
      const output = this.snapshot.outputs.find((device) => CABLE.test(device.label));
      if (!output) {
        this.set({
          starting: false,
          error: 'Nenhum cabo virtual disponível. Sem ele o app não liga o microfone.',
        });
        return;
      }
      if (this.snapshot.outputId !== output.id) this.set({ outputId: output.id });

      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          deviceId: this.snapshot.inputId ? { exact: this.snapshot.inputId } : undefined,
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false,
          channelCount: 1,
        },
      });
      this.stream = stream;

      const ctx = new AudioContext({ latencyHint: 'interactive' });
      this.ctx = ctx;
      await ctx.resume();
      await ctx.audioWorklet.addModule(new URL('voice-processor.js', window.location.href).href);

      const source = ctx.createMediaStreamSource(stream);
      const highpass = new BiquadFilterNode(ctx, { type: 'highpass', frequency: 85, Q: 0.7 });
      const worklet = new AudioWorkletNode(ctx, 'voice-processor', {
        numberOfInputs: 1,
        numberOfOutputs: 1,
        outputChannelCount: [2],
      });
      this.worklet = worklet;
      worklet.port.onmessage = (event: MessageEvent) => {
        if (event.data?.type !== 'meter') return;
        const now = performance.now();
        if (now - this.lastMeter < 80) return;
        this.lastMeter = now;
        this.set({
          level: { peak: event.data.peakDb as number, gain: event.data.gainDb as number },
        });
      };

      source.connect(highpass);
      highpass.connect(worklet);

      const destination = ctx.createMediaStreamDestination();
      const sinkGain = ctx.createGain();
      sinkGain.gain.value = this.snapshot.muted ? 0 : 1;
      this.sinkGain = sinkGain;
      worklet.connect(sinkGain).connect(destination);

      const sink = new globalThis.Audio();
      sink.srcObject = destination.stream;
      sink.autoplay = true;
      await sink.setSinkId(output.id);
      await sink.play().catch(() => {});
      this.sink = sink;

      this.pushParams();
      this.set({ running: true, starting: false });
    } catch (error) {
      this.set({
        starting: false,
        error: error instanceof Error ? error.message : 'Não consegui abrir o microfone.',
      });
      await this.stop();
    }
  }

  async stop() {
    this.stream?.getTracks().forEach((track) => track.stop());
    this.stream = null;
    this.sink?.pause();
    this.sink = null;
    this.sinkGain = null;
    this.worklet = null;
    if (this.ctx) await this.ctx.close().catch(() => {});
    this.ctx = null;
    this.set({ running: false, starting: false, level: { peak: -100, gain: 0 } });
  }

  private async restart() {
    await this.stop();
    await this.start();
  }

  async installCable() {
    const result = await window.krnl?.audio?.installCable();
    if (result) this.set({ error: result.message });
    await this.refreshCable();
    return result;
  }
}

export const audioEngine = new AudioEngine();
