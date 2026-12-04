import { app, BrowserWindow, ipcMain, nativeImage, Tray, Menu, session, shell } from 'electron';
import * as path from 'path';
import * as fs from 'fs';
import { execSync, spawn } from 'node:child_process';
import * as system from './services/system';

app.setAppUserModelId('com.elefante.control');

// O processamento de áudio começa junto com o app, então o Chromium não pode
// segurar o AudioContext esperando um clique nem congelar a janela na bandeja.
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');

// ---------- Audio (mic gain) helper ----------
// The microphone chain runs in the renderer (Web Audio); the main process only reports
// whether the virtual cable exists and, when asked, opens the bundled driver installer.
const CABLE_DRIVER = 'C:\\Windows\\System32\\drivers\\vbaudio_cable64_win10.sys';

function audioEndpointNames(flow: 'Capture' | 'Render'): string[] {
  try {
    const out = execSync(
      `reg query "HKLM\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\MMDevices\\Audio\\${flow}" /s /v "{b3f8fa53-0004-438e-9003-51a46e139bfc},6"`,
      { encoding: 'utf8', windowsHide: true, timeout: 8000 }
    );
    return out
      .split(/\r?\n/)
      .map((line) => /\{b3f8fa53[^}]*\},6\s+REG_SZ\s+(.+)$/.exec(line.trim())?.[1]?.trim() ?? '')
      .filter(Boolean);
  } catch {
    return [];
  }
}

function audioCableState(): { driver: boolean; device: boolean } {
  const names = [...audioEndpointNames('Capture'), ...audioEndpointNames('Render')];
  const device = names.some((name) => /cable/i.test(name));
  let driver = device;
  if (!driver) {
    try {
      driver = fs.existsSync(CABLE_DRIVER);
    } catch {
      driver = false;
    }
  }
  return { driver, device };
}

function audioInstallCable(): { started: boolean; message: string } {
  const base = app.isPackaged
    ? path.join(process.resourcesPath, 'vbcable')
    : path.join(app.getAppPath(), 'vendor', 'vbcable');
  const setup = path.join(base, 'VBCABLE_Setup_x64.exe');
  if (!fs.existsSync(setup)) {
    return { started: false, message: 'Instalador do VB-CABLE não encontrado no pacote do app.' };
  }
  try {
    // Elefante Control already runs elevated, so the child installer inherits admin.
    const child = spawn(setup, [], { cwd: base, detached: true, stdio: 'ignore' });
    child.unref();
    return { started: true, message: 'Instalador aberto. Conclua a instalação e reinicie o Windows.' };
  } catch (error) {
    return {
      started: false,
      message: error instanceof Error ? error.message : 'Não consegui abrir o instalador.',
    };
  }
}


interface AppPrefs {
  minimizeToTray: boolean;
  openAtLogin: boolean;
}

const DEFAULT_PREFS: AppPrefs = {
  minimizeToTray: false,
  openAtLogin: false,
};

let mainWindow: BrowserWindow | null = null;
let tray: Tray | null = null;
let isQuitting = false;
let prefs: AppPrefs = { ...DEFAULT_PREFS };

function getPrefsPath(): string {
  return path.join(app.getPath('userData'), 'app-prefs.json');
}

function loadPrefs(): AppPrefs {
  try {
    const p = getPrefsPath();
    if (fs.existsSync(p)) {
      const raw = JSON.parse(fs.readFileSync(p, 'utf8'));
      return {
        minimizeToTray: Boolean(raw.minimizeToTray),
        openAtLogin: Boolean(raw.openAtLogin),
      };
    }
  } catch {
    // ignore
  }
  return { ...DEFAULT_PREFS };
}

function savePrefs(next: AppPrefs): AppPrefs {
  prefs = {
    minimizeToTray: Boolean(next.minimizeToTray),
    openAtLogin: Boolean(next.openAtLogin),
  };
  try {
    fs.mkdirSync(path.dirname(getPrefsPath()), { recursive: true });
    fs.writeFileSync(getPrefsPath(), JSON.stringify(prefs, null, 2), 'utf8');
  } catch {
    // ignore
  }
  return prefs;
}

function resolveTrayIcon(): Electron.NativeImage | undefined {
  const candidates = [
    path.join(app.getAppPath(), 'build', 'tray.png'),
    path.join(__dirname, '../build/tray.png'),
  ];
  for (const c of candidates) {
    if (fs.existsSync(c)) {
      const img = nativeImage.createFromPath(c);
      if (!img.isEmpty()) return img;
    }
  }
  return resolveAppIcon();
}

function ensureTray() {
  if (tray) return;
  const icon = resolveTrayIcon();
  if (!icon) return;
  tray = new Tray(icon);
  tray.setToolTip('Elefante Control');
  const menu = Menu.buildFromTemplate([
    {
      label: 'Abrir Elefante Control',
      click: () => {
        if (!mainWindow) createWindow();
        mainWindow?.show();
        mainWindow?.focus();
      },
    },
    { type: 'separator' },
    { label: 'Ativar: Gamer & FPS', click: () => system.applyWorkloadProfile('gamer').catch(() => {}) },
    { label: 'Ativar: IA Local & LLMs', click: () => system.applyWorkloadProfile('ai_local').catch(() => {}) },
    { label: 'Ativar: Vídeo & Adobe', click: () => system.applyWorkloadProfile('video_adobe').catch(() => {}) },
    { label: 'Ativar: Dev & Stack', click: () => system.applyWorkloadProfile('dev').catch(() => {}) },
    { type: 'separator' },
    {
      label: 'Sair completamente',
      click: () => {
        isQuitting = true;
        app.quit();
      },
    },
  ]);
  tray.setContextMenu(menu);
  tray.on('double-click', () => {
    if (!mainWindow) createWindow();
    mainWindow?.show();
    mainWindow?.focus();
  });
}

function destroyTray() {
  if (tray) {
    tray.destroy();
    tray = null;
  }
}

function resolveAppIcon(): Electron.NativeImage | undefined {
  const candidates = [
    path.join(app.getAppPath(), 'build', 'icon.ico'),
    path.join(__dirname, '../build/icon.ico'),
    path.join(app.getAppPath(), 'build', 'brand-256.png'),
    path.join(__dirname, '../dist/elefante-purple.png'),
  ];
  for (const c of candidates) {
    if (fs.existsSync(c)) {
      const img = nativeImage.createFromPath(c);
      if (!img.isEmpty()) return img;
    }
  }
  return undefined;
}

function createWindow(showOnStart = true) {
  const appIcon = resolveAppIcon();
  mainWindow = new BrowserWindow({
    width: 1360,
    height: 860,
    minWidth: 1080,
    minHeight: 700,
    show: showOnStart,
    frame: false,
    backgroundColor: '#1c1c1b',
    titleBarStyle: 'hidden',
    icon: appIcon,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      backgroundThrottling: false,
    },
  });

  if (appIcon) {
    mainWindow.setIcon(appIcon);
  }

  // Deep link used by the installer and by shots: --tab=audio opens that page.
  const tabArg = process.argv.find((arg) => arg.startsWith('--tab='))?.slice(6);
  const loadOptions = tabArg ? { search: `tab=${tabArg}` } : undefined;

  if (process.env.KRNL_DEV === '1') {
    mainWindow.loadURL('http://localhost:5173').catch(() => {
      mainWindow?.loadFile(path.join(__dirname, '../dist/index.html'));
    });
  } else {
    mainWindow.loadFile(path.join(__dirname, '../dist/index.html'), loadOptions);
  }

  mainWindow.on('close', (e) => {
    if (!isQuitting && prefs.minimizeToTray) {
      e.preventDefault();
      mainWindow?.hide();
    }
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

function registerIpc() {
  ipcMain.handle('audio:cableState', () => audioCableState());
  ipcMain.handle('audio:installCable', () => audioInstallCable());
  ipcMain.handle('window:minimize', () => mainWindow?.minimize());
  ipcMain.handle('window:maximize', () => {
    if (mainWindow?.isMaximized()) mainWindow.unmaximize();
    else mainWindow?.maximize();
  });
  ipcMain.handle('window:close', () => mainWindow?.close());

  ipcMain.handle('app:getPrefs', () => prefs);
  ipcMain.handle('app:setPrefs', (_e, next: AppPrefs) => {
    const updated = savePrefs(next);
    if (updated.minimizeToTray) ensureTray();
    else destroyTray();
    app.setLoginItemSettings({
      openAtLogin: updated.openAtLogin,
      args: updated.minimizeToTray ? ['--hidden'] : [],
    });
    return updated;
  });

  ipcMain.handle('system:isAdmin', () => system.isAdmin());
  ipcMain.handle('system:getTelemetry', () => system.getTelemetry());
  ipcMain.handle('system:getHardwareCheckup', () => system.getHardwareCheckup());
  ipcMain.handle('system:detectStacks', () => system.detectStacks());
  ipcMain.handle('system:scanMachine', () => system.scanMachine());
  ipcMain.handle('system:switchMode', (_e, mode: 'gaming' | 'dev', options) =>
    system.switchMode(mode, options)
  );
  ipcMain.handle('system:applyWorkloadProfile', (_e, profile: system.WorkloadProfileId) =>
    system.applyWorkloadProfile(profile)
  );
  ipcMain.handle('system:runOneClickBoost', () => system.runOneClickBoost());
  ipcMain.handle('system:optimizeRam', () => system.optimizeRam());
  ipcMain.handle('system:fixCs2P1Regression', () => system.fixCs2P1Regression());
  ipcMain.handle('system:getTweaksStatus', () => system.getTweaksStatus());
  ipcMain.handle('system:applyTweak', (_e, id: string, enable: boolean) =>
    system.applyTweak(id, enable)
  );
  ipcMain.handle('system:rollbackTweaks', () => system.rollbackTweaks());
  ipcMain.handle('system:getDebloatItems', () => system.getDebloatItems());
  ipcMain.handle('system:applyDebloatItems', (_e, ids: string[], enable: boolean) =>
    system.applyDebloatItems(ids, enable)
  );
  ipcMain.handle('system:getGames', () => system.getGames());
  ipcMain.handle('system:addCustomGame', (_e, exePath: string, name?: string) =>
    system.addCustomGame(exePath, name)
  );
  ipcMain.handle('system:saveGameSettings', (_e, gameId: string, settings: system.GameSpecificSettings) =>
    system.saveGameSettings(gameId, settings)
  );
  ipcMain.handle('system:prepareAndLaunchGame', (_e, gameId: string) =>
    system.prepareAndLaunchGame(gameId)
  );
  ipcMain.handle('system:getCs2VideoProfiles', () => system.getCs2VideoProfiles());
  ipcMain.handle('system:optimizeCs2VideoProfiles', () => system.optimizeCs2VideoProfiles());
  ipcMain.handle('system:getPowerPlans', () => system.getPowerPlans());
  ipcMain.handle('system:setPowerPlan', (_e, guid: string) => system.setPowerPlan(guid));
  ipcMain.handle('system:createUltimatePowerPlan', () => system.createUltimatePowerPlan());
  ipcMain.handle('system:getListeningPorts', () => system.getListeningPorts());
  ipcMain.handle('system:killProcess', (_e, pid: number) => system.killProcess(pid));
  ipcMain.handle('system:getDefenderExclusions', () => system.getDefenderExclusions());
  ipcMain.handle('system:addDefenderExclusion', (_e, targetPath: string) =>
    system.addDefenderExclusion(targetPath)
  );
  ipcMain.handle('system:removeDefenderExclusion', (_e, targetPath: string) =>
    system.removeDefenderExclusion(targetPath)
  );
  ipcMain.handle('system:runCleaner', (_e, targets: string[]) => system.runCleaner(targets));
  ipcMain.handle('system:runSystemRepair', (_e, action: 'sfc' | 'dism' | 'network' | 'shaders') =>
    system.runSystemRepair(action)
  );
  ipcMain.handle('system:installPostFormatApps', (_e, wingetIds: string[]) =>
    system.installPostFormatApps(wingetIds)
  );
  ipcMain.handle('system:createRestorePoint', () => system.createRestorePoint());
}

app.whenReady().then(() => {
  prefs = loadPrefs();
  if (prefs.minimizeToTray) ensureTray();
  const startHidden = process.argv.includes('--hidden') && prefs.minimizeToTray;

  const audioPermissions = new Set(['media', 'audioCapture', 'speaker-selection']);
  session.defaultSession.setPermissionRequestHandler((_contents, permission, callback) =>
    callback(audioPermissions.has(permission))
  );
  session.defaultSession.setPermissionCheckHandler((_contents, permission) =>
    audioPermissions.has(permission)
  );

  registerIpc();
  createWindow(!startHidden);

  // Automatically repair throttled Balanced power plan / MMCSS Tasks\Games P1 regression on startup
  system.fixCs2P1Regression().catch(() => {});

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('before-quit', () => {
  isQuitting = true;
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin' && !prefs.minimizeToTray) app.quit();
});
