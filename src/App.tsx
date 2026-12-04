import { useEffect, useState, useCallback } from 'react';
import { TitleBar } from './components/TitleBar';
import { Sidebar } from './components/Sidebar';
import { PixSupportModal } from './components/PixSupportModal';
import { PrefsModal } from './components/PrefsModal';
import { Dashboard } from './pages/Dashboard';
import { Games } from './pages/Games';
import { Debloat } from './pages/Debloat';
import { Workspaces } from './pages/Workspaces';
import { Tweaks } from './pages/Tweaks';
import { DevTools } from './pages/DevTools';
import { Hardware } from './pages/Hardware';
import { Audio } from './pages/Audio';
import { audioEngine } from './audio/engine';
import type {
  Cs2VideoProfile,
  DebloatItem,
  DetectedGame,
  GameSpecificSettings,
  HardwareCheckup,
  NavTab,
  PortEntry,
  PowerPlan,
  ScannedTarget,
  StackItem,
  SwitchModeOptions,
  TelemetryData,
  TweakInfo,
  WorkloadProfileId,
} from './types/krnl';

export default function App() {
  const initialTab = (() => {
    const param = new URLSearchParams(window.location.search).get('tab') as NavTab | null;
    const valid: NavTab[] = ['dashboard', 'games', 'debloat', 'tweaks', 'devtools', 'workspaces', 'hardware', 'audio'];
    return param && valid.includes(param) ? param : 'dashboard';
  })();
  const [activeTab, setActiveTab] = useState<NavTab>(initialTab);
  const [isAdmin, setIsAdmin] = useState(false);
  const [showPixModal, setShowPixModal] = useState(false);
  const [showPrefsModal, setShowPrefsModal] = useState(false);
  const [activeMode, setActiveMode] = useState<'dev' | 'gaming'>('gaming');
  const [activeProfile, setActiveProfile] = useState<WorkloadProfileId>('gamer');
  const [switching, setSwitching] = useState(false);
  const [boosting, setBoosting] = useState(false);
  const [logs, setLogs] = useState<string[]>([
    'Elefante Control v2.0 inicializado. Telemetria ativa.',
  ]);
  const [toast, setToast] = useState<{ text: string; ok: boolean } | null>(null);

  const [telemetry, setTelemetry] = useState<TelemetryData | null>(null);
  const [scannedTargets, setScannedTargets] = useState<ScannedTarget[]>([]);
  const [scanning, setScanning] = useState(false);
  const [stacks, setStacks] = useState<StackItem[]>([]);
  const [stacksLoading, setStacksLoading] = useState(false);
  const [tweaks, setTweaks] = useState<TweakInfo[]>([]);
  const [debloatItems, setDebloatItems] = useState<DebloatItem[]>([]);
  const [games, setGames] = useState<DetectedGame[]>([]);
  const [cs2Profiles, setCs2Profiles] = useState<Cs2VideoProfile[]>([]);
  const [powerPlans, setPowerPlans] = useState<PowerPlan[]>([]);
  const [ports, setPorts] = useState<PortEntry[]>([]);
  const [exclusions, setExclusions] = useState<string[]>([]);
  const [hardware, setHardware] = useState<HardwareCheckup | null>(null);

  const notify = (text: string, ok = true) => {
    setToast({ text, ok });
    setTimeout(() => setToast(null), 4500);
  };

  const pushLogs = (tag: string, items: string[]) => {
    setLogs((prev) => [...items.map((l) => `[${tag}] ${l}`), ...prev].slice(0, 50));
  };

  const refreshTelemetry = useCallback(async () => {
    if (!window.krnl) return;
    const t = await window.krnl.system.getTelemetry();
    setTelemetry(t);
  }, []);

  const refreshStacks = useCallback(async () => {
    if (!window.krnl) return;
    setStacksLoading(true);
    const s = await window.krnl.system.detectStacks();
    setStacks(s);
    setStacksLoading(false);
  }, []);

  const refreshTweaks = useCallback(async () => {
    if (!window.krnl) return;
    const [tw, pp] = await Promise.all([
      window.krnl.system.getTweaksStatus(),
      window.krnl.system.getPowerPlans(),
    ]);
    setTweaks(tw);
    setPowerPlans(pp);
  }, []);

  const refreshDebloat = useCallback(async () => {
    if (!window.krnl) return;
    const items = await window.krnl.system.getDebloatItems();
    setDebloatItems(items);
  }, []);

  const refreshGames = useCallback(async () => {
    if (!window.krnl) return;
    const [g, cs2] = await Promise.all([
      window.krnl.system.getGames(),
      window.krnl.system.getCs2VideoProfiles(),
    ]);
    setGames(g);
    setCs2Profiles(cs2);
  }, []);

  const refreshDevTools = useCallback(async () => {
    if (!window.krnl) return;
    const [p, ex] = await Promise.all([
      window.krnl.system.getListeningPorts(),
      window.krnl.system.getDefenderExclusions(),
    ]);
    setPorts(p);
    setExclusions(ex);
  }, []);

  const refreshHardware = useCallback(async () => {
    if (!window.krnl) return;
    const hw = await window.krnl.system.getHardwareCheckup();
    setHardware(hw);
  }, []);

  useEffect(() => {
    if (!window.krnl) return;
    window.krnl.system.isAdmin().then(setIsAdmin);
    void audioEngine.init();
    refreshTelemetry();
    refreshTweaks();
    refreshDebloat();
    refreshGames();
    refreshHardware();
    refreshStacks();
    refreshDevTools();

    // Fast, zero-jitter native C++ + nvidia-smi telemetry every 2.5s (paused when hidden/tray)
    const timer = setInterval(() => {
      if (!document.hidden) refreshTelemetry();
    }, 2500);
    return () => clearInterval(timer);
  }, [
    refreshTelemetry,
    refreshTweaks,
    refreshDebloat,
    refreshGames,
    refreshHardware,
    refreshStacks,
    refreshDevTools,
  ]);

  const handleScanMachine = useCallback(async () => {
    if (!window.krnl) return;
    setScanning(true);
    try {
      const items = await window.krnl.system.scanMachine();
      setScannedTargets(items);
      notify(`Varredura concluída: ${items.length} processos/serviços detectados.`);
    } catch (e) {
      notify(e instanceof Error ? e.message : 'Erro ao varrer máquina', false);
    } finally {
      setScanning(false);
    }
  }, []);

  const handleSwitchMode = async (mode: 'gaming' | 'dev', options: SwitchModeOptions) => {
    setSwitching(true);
    try {
      const res = await window.krnl.system.switchMode(mode, options);
      if (res.success) {
        setActiveMode(res.mode);
        setActiveProfile(res.mode === 'gaming' ? 'gamer' : 'dev');
      }
      pushLogs(mode.toUpperCase(), res.logs);
      notify(res.success ? 'Operação concluída. Confira os detalhes no histórico.' : 'Operação incompleta. Confira as falhas no histórico.', res.success);
      await Promise.all([refreshTelemetry(), refreshStacks(), refreshTweaks()]);
    } catch (e) {
      notify(e instanceof Error ? e.message : 'Erro ao alternar modo', false);
    } finally {
      setSwitching(false);
    }
  };

  const handleApplyProfile = async (profile: WorkloadProfileId) => {
    try {
      const res = await window.krnl.system.applyWorkloadProfile(profile);
      setActiveProfile(res.profile);
      setActiveMode(res.profile === 'gamer' ? 'gaming' : 'dev');
      pushLogs(res.profile.toUpperCase(), res.logs);
      notify(`${res.title} ativado em 1 clique!`, res.success);
      await Promise.all([refreshTelemetry(), refreshTweaks(), refreshStacks()]);
    } catch (e) {
      notify(e instanceof Error ? e.message : 'Erro ao aplicar perfil', false);
    }
  };

  const handleOneClickBoost = async () => {
    setBoosting(true);
    try {
      const res = await window.krnl.system.runOneClickBoost();
      pushLogs('BOOST', res.logs);
      notify(`Boost aplicado! ${res.appliedCount} ajustes ativos e ~${res.freedMb} MB liberados.`);
      await Promise.all([refreshTelemetry(), refreshTweaks(), refreshDebloat()]);
    } catch (e) {
      notify(e instanceof Error ? e.message : 'Erro no Boost', false);
    } finally {
      setBoosting(false);
    }
  };

  const handleOptimizeRam = async () => {
    const res = await window.krnl.system.optimizeRam();
    pushLogs('RAM', [res.message]);
    notify(res.message, res.success);
    await refreshTelemetry();
  };

  const handleFixCs2P1 = async () => {
    const res = await window.krnl.system.fixCs2P1Regression();
    pushLogs('P1-FIX', res.logs);
    notify(res.logs.join(' ') || 'Confira os detalhes no histórico.', res.success);
    await Promise.all([refreshTelemetry(), refreshTweaks()]);
  };

  const handleToggleTweak = async (id: string, enable: boolean) => {
    const res = await window.krnl.system.applyTweak(id, enable);
    notify(res.message, res.success);
    await refreshTweaks();
  };

  const handleRollback = async () => {
    const res = await window.krnl.system.rollbackTweaks();
    notify(res.message, res.success);
    await Promise.all([refreshTweaks(), refreshTelemetry()]);
  };

  const handleApplyDebloat = async (ids: string[], enable: boolean) => {
    const res = await window.krnl.system.applyDebloatItems(ids, enable);
    pushLogs('DEBLOAT', [res.message]);
    notify(res.message, res.success);
    await refreshDebloat();
  };

  const handleAddCustomGame = async (exePath: string, name?: string) => {
    const res = await window.krnl.system.addCustomGame(exePath, name);
    notify(res.message, res.success);
    await refreshGames();
  };

  const handleSaveGameSettings = async (gameId: string, settings: GameSpecificSettings) => {
    const res = await window.krnl.system.saveGameSettings(gameId, settings);
    pushLogs('GAME-CFG', [res.message]);
    notify(res.message, res.success);
    await refreshGames();
  };

  const handlePrepareAndLaunch = async (gameId: string) => {
    const res = await window.krnl.system.prepareAndLaunchGame(gameId);
    pushLogs('LAUNCH', res.logs);
    notify(res.logs[res.logs.length - 1] || 'Confira os detalhes no histórico.', res.success);
    await Promise.all([refreshGames(), refreshTelemetry()]);
  };

  const handleOptimizeCs2Video = async () => {
    const res = await window.krnl.system.optimizeCs2VideoProfiles();
    pushLogs('CS2-VIDEO', res.logs);
    notify(res.logs.join(' ') || 'Confira os detalhes no histórico.', res.success);
    await refreshGames();
  };

  const handleRestorePoint = async () => {
    notify('Criando ponto de restauração do Windows...', true);
    const res = await window.krnl.system.createRestorePoint();
    notify(res.message, res.success);
  };

  const handleSetPowerPlan = async (guid: string) => {
    const res = await window.krnl.system.setPowerPlan(guid);
    notify(res.message, res.success);
    await Promise.all([refreshTweaks(), refreshTelemetry()]);
  };

  const handleCreateUltimatePlan = async () => {
    const res = await window.krnl.system.createUltimatePowerPlan();
    notify(res.message, res.success);
    await Promise.all([refreshTweaks(), refreshTelemetry()]);
  };

  const handleKillPid = async (pid: number) => {
    const res = await window.krnl.system.killProcess(pid);
    notify(res.message, res.success);
    await refreshDevTools();
  };

  const handleAddExclusion = async (targetPath: string) => {
    const res = await window.krnl.system.addDefenderExclusion(targetPath);
    notify(res.message, res.success);
    await refreshDevTools();
  };

  const handleRemoveExclusion = async (targetPath: string) => {
    const res = await window.krnl.system.removeDefenderExclusion(targetPath);
    notify(res.message, res.success);
    await refreshDevTools();
  };

  const handleRunCleaner = async (targets: string[]) => {
    const res = await window.krnl.system.runCleaner(targets);
    pushLogs('CLEAN', res.logs);
    notify(`Limpeza concluída (~${res.freedMb} MB liberados)`, res.success);
    await refreshTelemetry();
  };

  const handleRunSystemRepair = async (action: 'sfc' | 'dism' | 'network' | 'shaders') => {
    const res = await window.krnl.system.runSystemRepair(action);
    pushLogs('REPAIR', [res.message]);
    notify(res.message, res.success);
  };

  const handleInstallPostFormatApps = async (wingetIds: string[]) => {
    const res = await window.krnl.system.installPostFormatApps(wingetIds);
    pushLogs('WINGET', res.logs);
    notify(`${wingetIds.length} instalador(es) iniciado(s) via Winget!`, res.success);
  };

  return (
    <div className="h-screen w-screen flex flex-col bg-[#1c1c1b] text-[#efeee9] overflow-hidden">
      <TitleBar isAdmin={isAdmin} onOpenPrefs={() => setShowPrefsModal(true)} />

      <div className="flex-1 flex overflow-hidden">
        <Sidebar
          activeTab={activeTab}
          onSelectTab={setActiveTab}
          activeMode={activeMode}
          activeProfile={activeProfile}
          onOpenPix={() => setShowPixModal(true)}
        />

        <main className="flex-1 overflow-y-auto cyber-grid p-6 relative">
          {toast && (
            <div
              className={`fixed bottom-5 right-5 z-50 px-4 py-3 rounded-[2px] border text-xs font-medium shadow-2xl transition-all ${
                toast.ok
                  ? 'bg-[#242326] border-[#7350b9] text-[#efeee9]'
                  : 'bg-[#242326] border-rose-500/60 text-rose-300'
              }`}
            >
              {toast.text}
            </div>
          )}

          <div className="max-w-6xl mx-auto">
            {activeTab === 'dashboard' && (
              <Dashboard
                telemetry={telemetry}
                tweaks={tweaks}
                debloatItems={debloatItems}
                activeMode={activeMode}
                activeProfile={activeProfile}
                logs={logs}
                switching={switching}
                boosting={boosting}
                scannedTargets={scannedTargets}
                scanning={scanning}
                onScanMachine={handleScanMachine}
                onSwitchMode={handleSwitchMode}
                onApplyProfile={handleApplyProfile}
                onRunOneClickBoost={handleOneClickBoost}
                onOptimizeRam={handleOptimizeRam}
                onFixCs2P1={handleFixCs2P1}
                onQuickClean={() => handleRunCleaner(['temp'])}
                onCreateRestorePoint={handleRestorePoint}
                onNavigateTab={setActiveTab}
                onRefreshTelemetry={refreshTelemetry}
              />
            )}

            {activeTab === 'games' && (
              <Games
                games={games}
                cs2Profiles={cs2Profiles}
                onRefreshGames={refreshGames}
                onAddCustomGame={handleAddCustomGame}
                onSaveGameSettings={handleSaveGameSettings}
                onPrepareAndLaunch={handlePrepareAndLaunch}
                onOptimizeCs2Video={handleOptimizeCs2Video}
              />
            )}

            {activeTab === 'debloat' && (
              <Debloat items={debloatItems} onApplyDebloat={handleApplyDebloat} />
            )}

            {activeTab === 'tweaks' && (
              <Tweaks
                tweaks={tweaks}
                powerPlans={powerPlans}
                onToggleTweak={handleToggleTweak}
                onRollback={handleRollback}
                onCreateRestorePoint={handleRestorePoint}
                onSetPowerPlan={handleSetPowerPlan}
                onCreateUltimatePlan={handleCreateUltimatePlan}
              />
            )}

            {activeTab === 'devtools' && (
              <DevTools
                ports={ports}
                exclusions={exclusions}
                onRefreshPorts={refreshDevTools}
                onKillPid={handleKillPid}
                onAddExclusion={handleAddExclusion}
                onRemoveExclusion={handleRemoveExclusion}
                onRunCleaner={handleRunCleaner}
                onRunSystemRepair={handleRunSystemRepair}
                onInstallPostFormatApps={handleInstallPostFormatApps}
              />
            )}

            {activeTab === 'workspaces' && (
              <Workspaces stacks={stacks} loading={stacksLoading} onRefresh={refreshStacks} />
            )}

            {activeTab === 'hardware' && (
              <Hardware hardware={hardware} telemetry={telemetry} onRefresh={refreshHardware} />
            )}

            {activeTab === 'audio' && <Audio />}
          </div>
        </main>
      </div>

      <PixSupportModal open={showPixModal} onClose={() => setShowPixModal(false)} />
      <PrefsModal open={showPrefsModal} onClose={() => setShowPrefsModal(false)} />
    </div>
  );
}
