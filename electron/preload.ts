import { contextBridge, ipcRenderer } from 'electron';
import type { GameSpecificSettings, SwitchModeOptions, WorkloadProfileId } from './services/system';

contextBridge.exposeInMainWorld('krnl', {
  window: {
    minimize: () => ipcRenderer.invoke('window:minimize'),
    maximize: () => ipcRenderer.invoke('window:maximize'),
    close: () => ipcRenderer.invoke('window:close'),
  },
  app: {
    getPrefs: () => ipcRenderer.invoke('app:getPrefs'),
    setPrefs: (prefs: { minimizeToTray: boolean; openAtLogin: boolean }) =>
      ipcRenderer.invoke('app:setPrefs', prefs),
  },
  audio: {
    getCableState: () => ipcRenderer.invoke('audio:cableState'),
    installCable: () => ipcRenderer.invoke('audio:installCable'),
  },
  system: {
    isAdmin: () => ipcRenderer.invoke('system:isAdmin'),
    getTelemetry: () => ipcRenderer.invoke('system:getTelemetry'),
    getHardwareCheckup: () => ipcRenderer.invoke('system:getHardwareCheckup'),
    detectStacks: () => ipcRenderer.invoke('system:detectStacks'),
    scanMachine: () => ipcRenderer.invoke('system:scanMachine'),
    switchMode: (mode: 'gaming' | 'dev', options?: SwitchModeOptions) =>
      ipcRenderer.invoke('system:switchMode', mode, options),
    applyWorkloadProfile: (profile: WorkloadProfileId) =>
      ipcRenderer.invoke('system:applyWorkloadProfile', profile),
    runOneClickBoost: () => ipcRenderer.invoke('system:runOneClickBoost'),
    optimizeRam: () => ipcRenderer.invoke('system:optimizeRam'),
    fixCs2P1Regression: () => ipcRenderer.invoke('system:fixCs2P1Regression'),
    getTweaksStatus: () => ipcRenderer.invoke('system:getTweaksStatus'),
    applyTweak: (id: string, enable: boolean) => ipcRenderer.invoke('system:applyTweak', id, enable),
    rollbackTweaks: () => ipcRenderer.invoke('system:rollbackTweaks'),
    getDebloatItems: () => ipcRenderer.invoke('system:getDebloatItems'),
    applyDebloatItems: (ids: string[], enable: boolean) =>
      ipcRenderer.invoke('system:applyDebloatItems', ids, enable),
    getGames: () => ipcRenderer.invoke('system:getGames'),
    addCustomGame: (exePath: string, name?: string) =>
      ipcRenderer.invoke('system:addCustomGame', exePath, name),
    saveGameSettings: (gameId: string, settings: GameSpecificSettings) =>
      ipcRenderer.invoke('system:saveGameSettings', gameId, settings),
    prepareAndLaunchGame: (gameId: string) =>
      ipcRenderer.invoke('system:prepareAndLaunchGame', gameId),
    getCs2VideoProfiles: () => ipcRenderer.invoke('system:getCs2VideoProfiles'),
    optimizeCs2VideoProfiles: () => ipcRenderer.invoke('system:optimizeCs2VideoProfiles'),
    getPowerPlans: () => ipcRenderer.invoke('system:getPowerPlans'),
    setPowerPlan: (guid: string) => ipcRenderer.invoke('system:setPowerPlan', guid),
    createUltimatePowerPlan: () => ipcRenderer.invoke('system:createUltimatePowerPlan'),
    getListeningPorts: () => ipcRenderer.invoke('system:getListeningPorts'),
    killProcess: (pid: number) => ipcRenderer.invoke('system:killProcess', pid),
    getDefenderExclusions: () => ipcRenderer.invoke('system:getDefenderExclusions'),
    addDefenderExclusion: (targetPath: string) => ipcRenderer.invoke('system:addDefenderExclusion', targetPath),
    removeDefenderExclusion: (targetPath: string) => ipcRenderer.invoke('system:removeDefenderExclusion', targetPath),
    runCleaner: (targets: string[]) => ipcRenderer.invoke('system:runCleaner', targets),
    runSystemRepair: (action: 'sfc' | 'dism' | 'network' | 'shaders') =>
      ipcRenderer.invoke('system:runSystemRepair', action),
    installPostFormatApps: (wingetIds: string[]) =>
      ipcRenderer.invoke('system:installPostFormatApps', wingetIds),
    createRestorePoint: () => ipcRenderer.invoke('system:createRestorePoint'),
  },
});
