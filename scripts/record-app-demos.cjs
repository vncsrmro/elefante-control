const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const fs = require('fs');
const { execSync } = require('child_process');
const system = require('../dist-electron/system-web.cjs');

const FRAMES_BASE = 'R:\\dev\\temp\\app-demos';
const OUT_DIR = 'R:\\dev\\tools\\openmotion-workspace\\projects\\elefante-control-launch\\assets\\imported';
fs.mkdirSync(FRAMES_BASE, { recursive: true });
fs.mkdirSync(OUT_DIR, { recursive: true });

const PROFILE_TITLES = {
  gamer: 'Gamer & FPS',
  ai: 'IA Local & LLMs',
  video: 'Vídeo, Adobe & 3D',
  dev: 'Dev & Stack',
};

let demoTweaks = null;
let demoDebloat = null;
let demoCs2 = null;
let demoPowerThrottled = true;

function registerDemoIpc() {
  ipcMain.handle('window:minimize', () => {});
  ipcMain.handle('window:maximize', () => {});
  ipcMain.handle('window:close', () => {});
  ipcMain.handle('app:getPrefs', () => Promise.resolve({ minimizeToTray: false, openAtLogin: false }));
  ipcMain.handle('app:setPrefs', (_e, p) => Promise.resolve(p));
  ipcMain.handle('system:isAdmin', () => Promise.resolve(true));

  ipcMain.handle('system:getTelemetry', async () => {
    const t = await system.getTelemetry();
    return { ...t, powerPlanIsThrottled: demoPowerThrottled };
  });
  ipcMain.handle('system:getHardwareCheckup', () => system.getHardwareCheckup());
  ipcMain.handle('system:detectStacks', () => system.detectStacks());
  ipcMain.handle('system:scanMachine', () => system.scanMachine());
  ipcMain.handle('system:getGames', () => system.getGames());
  ipcMain.handle('system:getPowerPlans', () => system.getPowerPlans());
  ipcMain.handle('system:getListeningPorts', () => system.getListeningPorts());
  ipcMain.handle('system:getDefenderExclusions', () => system.getDefenderExclusions());

  ipcMain.handle('system:getTweaksStatus', async () => {
    if (!demoTweaks) {
      const real = await system.getTweaksStatus();
      demoTweaks = real.map((t, idx) => ({ ...t, enabled: idx > 5 }));
    }
    return demoTweaks;
  });

  ipcMain.handle('system:applyTweak', async (_e, id, en) => {
    if (demoTweaks) {
      demoTweaks = demoTweaks.map((t) => (t.id === id ? { ...t, enabled: en } : t));
    }
    return { success: true, message: `Ajuste ${en ? 'ativado' : 'desfeito'} com sucesso!` };
  });

  ipcMain.handle('system:getDebloatItems', async () => {
    if (!demoDebloat) {
      const real = await system.getDebloatItems();
      demoDebloat = real.map((d) => ({ ...d, applied: false }));
    }
    return demoDebloat;
  });

  ipcMain.handle('system:applyDebloatItems', async (_e, ids, en) => {
    if (demoDebloat) {
      const set = new Set(ids);
      demoDebloat = demoDebloat.map((d) => (set.has(d.id) ? { ...d, applied: en } : d));
    }
    return { success: true, message: `${ids.length} itens aplicados com Desfazer pronto!` };
  });

  ipcMain.handle('system:getCs2VideoProfiles', async () => {
    if (!demoCs2) {
      demoCs2 = await system.getCs2VideoProfiles();
    }
    return demoCs2;
  });

  ipcMain.handle('system:optimizeCs2VideoProfiles', async () => {
    if (demoCs2) {
      demoCs2 = demoCs2.map((p) => ({
        ...p,
        bottlenecks: [],
        fullscreen: '1',
        particles: '0',
        ao: '0',
      }));
    }
    return { success: true, logs: ['cs2_video.txt otimizado para P1 150+ FPS!'] };
  });

  ipcMain.handle('system:applyWorkloadProfile', async (_e, prof) => {
    return {
      success: true,
      profile: prof,
      title: PROFILE_TITLES[prof] || 'Perfil',
      logs: [`${PROFILE_TITLES[prof] || prof} ativado em 1 clique!`],
    };
  });

  ipcMain.handle('system:runOneClickBoost', async () => {
    if (demoTweaks) demoTweaks = demoTweaks.map((t) => ({ ...t, enabled: true }));
    if (demoDebloat) demoDebloat = demoDebloat.map((d) => ({ ...d, applied: true }));
    demoPowerThrottled = false;
    return {
      success: true,
      appliedCount: 18,
      freedMb: 1420,
      logs: ['Boost aplicado! Pontuação 100/100.'],
    };
  });

  ipcMain.handle('system:switchMode', async () => ({ success: true, logs: ['Modo alternado.'] }));
  ipcMain.handle('system:optimizeRam', async () => ({ success: true, message: '1.420 MB de RAM liberados!' }));
  ipcMain.handle('system:fixCs2P1Regression', async () => ({ success: true, logs: ['P1 estabilizado!'] }));
  ipcMain.handle('system:rollbackTweaks', async () => ({ success: true, message: 'Rollback concluído!' }));
  ipcMain.handle('system:createRestorePoint', async () => ({ success: true, message: 'Ponto de restauração criado!' }));
}

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

async function injectCursorAndCleanLayout(win) {
  await win.webContents.executeJavaScript(`
    (() => {
      if (!document.getElementById('demo-style')) {
        const st = document.createElement('style');
        st.id = 'demo-style';
        st.textContent = \`
          aside { display: none !important; }
          header { display: none !important; }
          main { transition: transform 0.7s cubic-bezier(0.22, 1, 0.36, 1); transform-origin: center center; }
          #demo-cursor {
            position: fixed;
            left: 700px;
            top: 700px;
            width: 34px;
            height: 34px;
            pointer-events: none;
            z-index: 999999;
            transition: left 0.34s cubic-bezier(0.22, 1, 0.36, 1), top 0.34s cubic-bezier(0.22, 1, 0.36, 1), transform 0.12s ease;
            filter: drop-shadow(0 4px 10px rgba(0,0,0,0.65));
          }
          #demo-ripple {
            position: fixed;
            width: 60px;
            height: 60px;
            border-radius: 50%;
            border: 3px solid #a855f7;
            box-shadow: 0 0 24px rgba(168,85,247,0.9);
            pointer-events: none;
            z-index: 999998;
            opacity: 0;
            transform: translate(-50%, -50%) scale(0.2);
            transition: transform 0.45s ease-out, opacity 0.45s ease-out;
          }
        \`;
        document.head.appendChild(st);
      }
      if (!document.getElementById('demo-cursor')) {
        const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        svg.id = 'demo-cursor';
        svg.setAttribute('viewBox', '0 0 32 32');
        svg.innerHTML = '<path d="M6 4 L26 16 L16 19 L12 29 Z" fill="#ffffff" stroke="#1c1c1b" stroke-width="2.2" stroke-linejoin="round"/>';
        document.body.appendChild(svg);

        const rip = document.createElement('div');
        rip.id = 'demo-ripple';
        document.body.appendChild(rip);
      }
    })();
  `);
}

async function moveAndClickEl(win, selector, index = 0) {
  const coords = await win.webContents.executeJavaScript(`
    (() => {
      const els = document.querySelectorAll(${JSON.stringify(selector)});
      const el = els[${index}];
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) };
    })();
  `);
  if (!coords) return;
  await win.webContents.executeJavaScript(`
    (() => {
      const c = document.getElementById('demo-cursor');
      if (c) { c.style.left = '${coords.x}px'; c.style.top = '${coords.y}px'; }
    })();
  `);
  await wait(360);
  await win.webContents.executeJavaScript(`
    (() => {
      const c = document.getElementById('demo-cursor');
      const r = document.getElementById('demo-ripple');
      if (c) c.style.transform = 'scale(0.82)';
      if (r) {
        r.style.transition = 'none';
        r.style.left = '${coords.x}px';
        r.style.top = '${coords.y}px';
        r.style.opacity = '1';
        r.style.transform = 'translate(-50%, -50%) scale(0.2)';
        void r.offsetWidth;
        r.style.transition = 'transform 0.45s ease-out, opacity 0.45s ease-out';
        r.style.transform = 'translate(-50%, -50%) scale(2.4)';
        r.style.opacity = '0';
      }
      const els = document.querySelectorAll(${JSON.stringify(selector)});
      const el = els[${index}];
      if (el) el.click();
      setTimeout(() => { if (c) c.style.transform = 'scale(1)'; }, 140);
    })();
  `);
}

async function recordFrames(win, name, totalFrames, actionSchedule) {
  const dir = path.join(FRAMES_BASE, name);
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });

  for (let f = 0; f < totalFrames; f++) {
    if (actionSchedule[f]) {
      await actionSchedule[f]();
    }
    const img = await win.webContents.capturePage();
    const fp = path.join(dir, `f${String(f).padStart(4, '0')}.png`);
    fs.writeFileSync(fp, img.toPNG());
    await wait(28);
  }

  const outMp4 = path.join(OUT_DIR, `${name}.mp4`);
  execSync(
    `ffmpeg -y -framerate 30 -i "${dir}\\f%04d.png" -c:v libx264 -r 30 -g 30 -keyint_min 30 -crf 16 -pix_fmt yuv420p -movflags +faststart "${outMp4}"`,
    { stdio: 'ignore' }
  );
  console.log(`Encoded ${outMp4} (${totalFrames} frames)`);
}

app.whenReady().then(async () => {
  try {
    registerDemoIpc();

    const win = new BrowserWindow({
      width: 960,
      height: 980,
      useContentSize: true,
      show: true,
      frame: false,
      backgroundColor: '#111115',
      webPreferences: {
        preload: path.join(__dirname, '..', 'dist-electron', 'preload.js'),
        contextIsolation: true,
        nodeIntegration: false,
        offscreen: false,
      },
    });

    await win.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
    await wait(2600);
    await injectCursorAndCleanLayout(win);

    // 1. demo-modes.mp4 (5.50s = 165 frames): All 4 modes clicked in sequence
    await win.webContents.executeJavaScript(`
      (() => {
        const el = document.querySelector('h2');
        if (el) el.scrollIntoView({ block: 'start', behavior: 'instant' });
      })();
    `);
    await recordFrames(win, 'demo-modes', 165, {
      12: () => moveAndClickEl(win, '.grid.grid-cols-1.sm\\:grid-cols-2 button', 0),
      48: () => moveAndClickEl(win, '.grid.grid-cols-1.sm\\:grid-cols-2 button', 1),
      86: () => moveAndClickEl(win, '.grid.grid-cols-1.sm\\:grid-cols-2 button', 2),
      122: () => moveAndClickEl(win, '.grid.grid-cols-1.sm\\:grid-cols-2 button', 3),
    });

    // 2. demo-gauge.mp4 (4.20s = 126 frames): Exact Velocímetro card centered + Boost click + smooth zoom
    await win.webContents.executeJavaScript(`
      (() => {
        const leaf = Array.from(document.querySelectorAll('div')).find(
          (d) => d.children.length === 0 && d.textContent && d.textContent.trim() === 'PONTUAÇÃO DO SISTEMA'
        );
        if (leaf && leaf.parentElement) {
          leaf.parentElement.scrollIntoView({ block: 'center', behavior: 'instant' });
        }
      })();
    `);
    await wait(250);
    await recordFrames(win, 'demo-gauge', 126, {
      24: () => win.webContents.executeJavaScript(`
        (() => {
          const leaf = Array.from(document.querySelectorAll('div')).find(
            (d) => d.children.length === 0 && d.textContent && d.textContent.trim() === 'PONTUAÇÃO DO SISTEMA'
          );
          const card = leaf ? leaf.parentElement : null;
          const b = card ? card.querySelector('button') : null;
          if (b) {
            const r = b.getBoundingClientRect();
            const c = document.getElementById('demo-cursor');
            if (c) { c.style.left = Math.round(r.left + r.width/2) + 'px'; c.style.top = Math.round(r.top + r.height/2) + 'px'; }
            setTimeout(() => {
              b.click();
              const m = document.querySelector('main');
              if (m) m.style.transform = 'scale(1.08)';
            }, 340);
          }
        })();
      `),
    });
    await win.webContents.executeJavaScript(`(() => { const m = document.querySelector('main'); if (m) m.style.transform = 'scale(1)'; })();`);

    // 3. demo-cs2.mp4 (3.50s = 105 frames): CS2 Diagnostic + Otimizar click
    await win.webContents.executeJavaScript(`
      (() => {
        const t = document.querySelector('aside nav button[data-tab="games"]');
        if (t) t.click();
      })();
    `);
    await wait(600);
    await recordFrames(win, 'demo-cs2', 105, {
      22: () => win.webContents.executeJavaScript(`
        (() => {
          const btns = Array.from(document.querySelectorAll('button'));
          const b = btns.find((x) => x.textContent && x.textContent.includes('Otimizar cs2_video.txt'));
          if (b) {
            const r = b.getBoundingClientRect();
            const c = document.getElementById('demo-cursor');
            if (c) { c.style.left = Math.round(r.left + r.width/2) + 'px'; c.style.top = Math.round(r.top + r.height/2) + 'px'; }
            setTimeout(() => {
              b.click();
              const m = document.querySelector('main');
              if (m) m.style.transform = 'scale(1.05)';
            }, 320);
          }
        })();
      `),
    });
    await win.webContents.executeJavaScript(`(() => { const m = document.querySelector('main'); if (m) m.style.transform = 'scale(1)'; })();`);

    // 4. demo-debloat-tweaks.mp4 (3.70s = 111 frames): Debloat Apply + 3 Real Kernel Toggles
    await win.webContents.executeJavaScript(`
      (() => {
        const t = document.querySelector('aside nav button[data-tab="debloat"]');
        if (t) t.click();
      })();
    `);
    await wait(500);
    await recordFrames(win, 'demo-debloat-tweaks', 111, {
      14: () => win.webContents.executeJavaScript(`
        (() => {
          const btns = Array.from(document.querySelectorAll('button'));
          const b = btns.find((x) => x.textContent && x.textContent.includes('Aplicar selecionados'));
          if (b) {
            const r = b.getBoundingClientRect();
            const c = document.getElementById('demo-cursor');
            if (c) { c.style.left = Math.round(r.left + r.width/2) + 'px'; c.style.top = Math.round(r.top + r.height/2) + 'px'; }
            setTimeout(() => b.click(), 300);
          }
        })();
      `),
      50: () => win.webContents.executeJavaScript(`
        (() => {
          const t = document.querySelector('aside nav button[data-tab="tweaks"]');
          if (t) t.click();
        })();
      `),
      64: () => moveAndClickEl(win, 'button[aria-label^="Alternar "]', 0),
      80: () => moveAndClickEl(win, 'button[aria-label^="Alternar "]', 1),
      94: () => moveAndClickEl(win, 'button[aria-label^="Alternar "]', 2),
    });

    app.quit();
  } catch (err) {
    console.error('RECORD ERROR:', err);
    process.exit(1);
  }
});
