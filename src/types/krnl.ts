export type NavTab =
  | 'dashboard'
  | 'games'
  | 'debloat'
  | 'tweaks'
  | 'devtools'
  | 'workspaces'
  | 'hardware'
  | 'audio';

export type WorkloadProfileId = 'gamer' | 'ai_local' | 'video_adobe' | 'dev';

export interface GpuTelemetry {
  name: string;
  driverVersion: string;
  tempC: number;
  loadPercent: number;
  memControllerLoadPercent: number;
  vramUsedMb: number;
  vramTotalMb: number;
  vramPercent: number;
  clockGraphicsMhz: number;
  clockMemMhz: number;
  powerDrawW: number;
  powerLimitW: number;
  fanPercent: number;
  pState: string;
}

export interface TelemetryData {
  cpuName: string;
  cpuLoad: number;
  cpuTempC: number | null;
  cpuClockMhz: number;
  cpuCores: number;
  cpuThreads: number;
  ramUsedGb: number;
  ramTotalGb: number;
  ramFreeGb: number;
  ramPercent: number;
  gpu: GpuTelemetry | null;
  powerPlan: string;
  powerPlanGuid: string;
  powerPlanIsThrottled: boolean;
  drives: { letter: string; label: string; usedGb: number; totalGb: number; percent: number }[];
  netRxKbps: number;
  netTxKbps: number;
  uptimeHours: number;
  cleanableMb: number;
  gameRunning: string | null;
  activeProfile?: WorkloadProfileId;
}

export interface HardwareCheckup {
  cpu: {
    name: string;
    cores: number;
    threads: number;
    maxClockMhz: number;
  };
  gpu: {
    name: string;
    driverVersion: string;
    vramGb: number;
    pState?: string;
    tempC?: number;
  }[];
  ramDimms: {
    slot: string;
    capacityGb: number;
    speedMhz: number;
    configuredMhz: number;
    partNumber: string;
    manufacturer: string;
  }[];
  ramWarning: string | null;
  osName: string;
  osBuild: string;
}

export interface StackItem {
  id: string;
  name: string;
  category: 'dev' | 'cybersec' | 'gaming' | 'ai' | 'creator';
  installed: boolean;
  running: boolean;
  detail: string;
}

export interface ScannedTarget {
  id: string;
  type: 'process' | 'service';
  name: string;
  displayName: string;
  category: 'dev' | 'browser' | 'app' | 'service';
  ramMb: number;
  executablePath: string | null;
  pid?: number;
  selectedByDefault: boolean;
}

export interface SwitchModeOptions {
  stopDocker?: boolean;
  shutdownWsl?: boolean;
  stopDatabases?: boolean;
  stopVmServices?: boolean;
  killOrphanDevProcs?: boolean;
  flushDns?: boolean;
  switchPowerPlan?: boolean;
  optimizeRam?: boolean;
  selectedTargets?: ScannedTarget[];
}

export interface SwitchModeResult {
  mode: 'gaming' | 'dev';
  logs: string[];
  stoppedServices: string[];
  success: boolean;
}

export interface WorkloadProfileResult {
  profile: WorkloadProfileId;
  title: string;
  freedRamMb: number;
  vramFreeMb: number;
  logs: string[];
  success: boolean;
}

export interface TweakInfo {
  id: string;
  category: 'p1_cs2' | 'ai_cuda' | 'video_adobe' | 'mouse_kb' | 'gpu' | 'network' | 'windows';
  name: string;
  description: string;
  target: string;
  risk: 'low' | 'medium';
  enabled: boolean;
  recommendedValue: string;
  currentValue: string;
}

export interface DebloatItem {
  id: string;
  level: 'essential' | 'recommended';
  name: string;
  description: string;
  applied: boolean;
  warning?: string;
}

export interface GameSpecificSettings {
  freeCore0: boolean;
  physicalCoresOnly: boolean;
  performanceCoresOnly: boolean;
  highPriority: boolean;
  dedicatedGpu: boolean;
  disableFso: boolean;
  launchOptions: string;
}

export interface DetectedGame {
  id: string;
  appId?: string;
  name: string;
  platform: 'steam' | 'epic' | 'custom';
  exePath: string;
  installDir: string;
  coverUrl: string | null;
  running: boolean;
  settings: GameSpecificSettings;
}

export interface Cs2VideoProfile {
  accountId: string;
  filePath: string;
  resolution: string;
  fullscreenExclusive: boolean;
  reflexMode: string;
  particleDetail: string;
  ambientOcclusion: string;
  shaderQuality: string;
  fsrDetail: string;
  issues: string[];
  isOptimizedForP1: boolean;
}

export interface PowerPlan {
  guid: string;
  name: string;
  active: boolean;
  isOptimalForFps?: boolean;
  warning?: string;
}

export interface PortEntry {
  port: number;
  pid: number;
  processName: string;
  address: string;
}

export interface PostFormatApp {
  id: string;
  wingetId: string;
  name: string;
  category: 'runtime' | 'gaming' | 'ai' | 'creator' | 'utility' | 'dev';
  description: string;
}

export interface AppPrefs {
  minimizeToTray: boolean;
  openAtLogin: boolean;
}

export interface AudioCableState {
  driver: boolean;
  device: boolean;
}

export interface KrnlApi {
  window: {
    minimize: () => Promise<void>;
    maximize: () => Promise<void>;
    close: () => Promise<void>;
  };
  app?: {
    getPrefs: () => Promise<AppPrefs>;
    setPrefs: (prefs: AppPrefs) => Promise<AppPrefs>;
  };
  audio?: {
    getCableState: () => Promise<AudioCableState>;
    installCable: () => Promise<{ started: boolean; message: string }>;
  };
  system: {
    isAdmin: () => Promise<boolean>;
    getTelemetry: () => Promise<TelemetryData>;
    getHardwareCheckup: () => Promise<HardwareCheckup>;
    detectStacks: () => Promise<StackItem[]>;
    scanMachine: () => Promise<ScannedTarget[]>;
    switchMode: (mode: 'gaming' | 'dev', options?: SwitchModeOptions) => Promise<SwitchModeResult>;
    applyWorkloadProfile: (profile: WorkloadProfileId) => Promise<WorkloadProfileResult>;
    runOneClickBoost: () => Promise<{ success: boolean; appliedCount: number; freedMb: number; logs: string[] }>;
    optimizeRam: () => Promise<{ success: boolean; freedMb: number; message: string }>;
    fixCs2P1Regression: () => Promise<{ success: boolean; logs: string[] }>;
    getTweaksStatus: () => Promise<TweakInfo[]>;
    applyTweak: (id: string, enable: boolean) => Promise<{ success: boolean; message: string }>;
    rollbackTweaks: () => Promise<{ success: boolean; message: string }>;
    getDebloatItems: () => Promise<DebloatItem[]>;
    applyDebloatItems: (ids: string[], enable: boolean) => Promise<{ success: boolean; message: string }>;
    getGames: () => Promise<DetectedGame[]>;
    addCustomGame: (exePath: string, name?: string) => Promise<{ success: boolean; message: string }>;
    saveGameSettings: (gameId: string, settings: GameSpecificSettings) => Promise<{ success: boolean; message: string }>;
    prepareAndLaunchGame: (gameId: string) => Promise<{ success: boolean; logs: string[] }>;
    getCs2VideoProfiles: () => Promise<Cs2VideoProfile[]>;
    optimizeCs2VideoProfiles: () => Promise<{ success: boolean; logs: string[] }>;
    getPowerPlans: () => Promise<PowerPlan[]>;
    setPowerPlan: (guid: string) => Promise<{ success: boolean; message: string }>;
    createUltimatePowerPlan: () => Promise<{ success: boolean; message: string; guid?: string }>;
    getListeningPorts: () => Promise<PortEntry[]>;
    killProcess: (pid: number) => Promise<{ success: boolean; message: string }>;
    getDefenderExclusions: () => Promise<string[]>;
    addDefenderExclusion: (targetPath: string) => Promise<{ success: boolean; message: string }>;
    removeDefenderExclusion: (targetPath: string) => Promise<{ success: boolean; message: string }>;
    runCleaner: (targets: string[]) => Promise<{ success: boolean; freedMb: number; logs: string[] }>;
    runSystemRepair: (action: 'sfc' | 'dism' | 'network' | 'shaders') => Promise<{ success: boolean; message: string }>;
    installPostFormatApps: (wingetIds: string[]) => Promise<{ success: boolean; logs: string[] }>;
    createRestorePoint: () => Promise<{ success: boolean; message: string }>;
  };
}

declare global {
  interface Window {
    krnl: KrnlApi;
  }
}
