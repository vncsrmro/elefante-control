const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const fs = require('fs');
const system = require('../dist-electron/system-web.cjs');

const outDir = path.join(__dirname, '..', 'website', 'assets');
fs.mkdirSync(outDir, { recursive: true });

function registerIpc() {
  ipcMain.handle('window:minimize', () => {});
  ipcMain.handle('window:maximize', () => {});
  ipcMain.handle('window:close', () => {});
  ipcMain.handle('app:getPrefs', () => Promise.resolve({ minimizeToTray: false, openAtLogin: false }));
  ipcMain.handle('app:setPrefs', (_e, p) => Promise.resolve(p));

  ipcMain.handle('system:isAdmin', () => Promise.resolve(true));
  ipcMain.handle('system:getTelemetry', () => system.getTelemetry());
  ipcMain.handle('system:getHardwareCheckup', () => system.getHardwareCheckup());
  ipcMain.handle('system:detectStacks', () => system.detectStacks());
  ipcMain.handle('system:scanMachine', () => system.scanMachine());
  ipcMain.handle('system:switchMode', (_e, mode, options) => system.switchMode(mode, options));
  ipcMain.handle('system:applyWorkloadProfile', (_e, prof) => system.applyWorkloadProfile(prof));
  ipcMain.handle('system:runOneClickBoost', () => system.runOneClickBoost());
  ipcMain.handle('system:optimizeRam', () => system.optimizeRam());
  ipcMain.handle('system:fixCs2P1Regression', () => system.fixCs2P1Regression());
  ipcMain.handle('system:getTweaksStatus', () => system.getTweaksStatus());
  ipcMain.handle('system:applyTweak', (_e, id, en) => system.applyTweak(id, en));
  ipcMain.handle('system:rollbackTweaks', () => system.rollbackTweaks());
  ipcMain.handle('system:getDebloatItems', () => system.getDebloatItems());
  ipcMain.handle('system:applyDebloatItems', (_e, ids, en) => system.applyDebloatItems(ids, en));
  ipcMain.handle('system:getGames', () => system.getGames());
  ipcMain.handle('system:addCustomGame', (_e, exe, name) => system.addCustomGame(exe, name));
  ipcMain.handle('system:saveGameSettings', (_e, id, s) => system.saveGameSettings(id, s));
  ipcMain.handle('system:prepareAndLaunchGame', (_e, id) => system.prepareAndLaunchGame(id));
  ipcMain.handle('system:getCs2VideoProfiles', () => system.getCs2VideoProfiles());
  ipcMain.handle('system:optimizeCs2VideoProfiles', () => system.optimizeCs2VideoProfiles());
  ipcMain.handle('system:getPowerPlans', () => system.getPowerPlans());
  ipcMain.handle('system:setPowerPlan', (_e, g) => system.setPowerPlan(g));
  ipcMain.handle('system:createUltimatePowerPlan', () => system.createUltimatePowerPlan());
  ipcMain.handle('system:getListeningPorts', () => system.getListeningPorts());
  ipcMain.handle('system:killProcess', (_e, pid) => system.killProcess(pid));
  ipcMain.handle('system:getDefenderExclusions', () => system.getDefenderExclusions());
  ipcMain.handle('system:addDefenderExclusion', (_e, p) => system.addDefenderExclusion(p));
  ipcMain.handle('system:removeDefenderExclusion', (_e, p) => system.removeDefenderExclusion(p));
  ipcMain.handle('system:runCleaner', (_e, t) => system.runCleaner(t));
  ipcMain.handle('system:runSystemRepair', (_e, a) => system.runSystemRepair(a));
  ipcMain.handle('system:installPostFormatApps', (_e, w) => system.installPostFormatApps(w));
  ipcMain.handle('system:createRestorePoint', () => system.createRestorePoint());
}

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

app.whenReady().then(async () => {
  try {
    registerIpc();

    const win = new BrowserWindow({
      width: 1440,
      height: 900,
      useContentSize: true,
      show: true,
      frame: false,
      backgroundColor: '#1c1c1b',
      webPreferences: {
        preload: path.join(__dirname, '..', 'dist-electron', 'preload.js'),
        contextIsolation: true,
        nodeIntegration: false,
        offscreen: false,
      },
    });

    await win.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
    await wait(3500);

    async function snap(filename) {
      const img = await win.webContents.capturePage();
      const outPath = path.join(outDir, filename);
      fs.writeFileSync(outPath, img.toPNG());
      console.log('Captured:', outPath, img.getSize());
    }

    async function clickSidebarByTab(tabId) {
      await win.webContents.executeJavaScript(`
        (() => {
          const target = document.querySelector('aside nav button[data-tab="' + ${JSON.stringify(tabId)} + '"]');
          if (target) target.click();
        })();
      `);
      await wait(900);
    }

    // 1. Dashboard (Visão geral)
    await snap('screen-dashboard.png');

    // 2. Meus jogos
    await clickSidebarByTab('games');
    await wait(900);
    await snap('screen-games.png');

    // 3. Windows enxuto (Debloat)
    await clickSidebarByTab('debloat');
    await snap('screen-debloat.png');

    // 4. Ajustes do sistema (Tweaks)
    await clickSidebarByTab('tweaks');
    await snap('screen-tweaks.png');

    app.quit();
  } catch (err) {
    console.error('CAPTURE ERROR:', err);
    process.exit(1);
  }
});
