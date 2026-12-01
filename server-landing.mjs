import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { exec } from 'node:child_process';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.LANDING_PORT || 8080);
const WEBSITE_DIR = path.join(__dirname, 'website');
const INSTALLER_EXE = path.join(__dirname, 'release', 'Elefante Control Setup 2.0.0.exe');
const PORTABLE_EXE = path.join(__dirname, 'release', 'win-unpacked', 'Elefante Control.exe');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.ico': 'image/x-icon',
  '.svg': 'image/svg+xml',
  '.exe': 'application/octet-stream',
};

const server = http.createServer((req, res) => {
  const reqUrl = decodeURIComponent((req.url || '/').split('?')[0]);

  // Direct Installer Download Route
  if (reqUrl === '/download/Elefante-Control-Setup-2.0.0.exe' || reqUrl === '/download/setup.exe') {
    const targetExe = fs.existsSync(INSTALLER_EXE) ? INSTALLER_EXE : PORTABLE_EXE;
    if (!fs.existsSync(targetExe)) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Instalador .exe nao encontrado em release/. Execute npm run build:win primeiro.');
      return;
    }
    const stat = fs.statSync(targetExe);
    res.writeHead(200, {
      'Content-Type': 'application/octet-stream',
      'Content-Disposition': 'attachment; filename="Elefante Control Setup 2.0.0.exe"',
      'Content-Length': stat.size,
    });
    fs.createReadStream(targetExe).pipe(res);
    return;
  }

  let relPath = reqUrl === '/' ? '/index.html' : reqUrl;
  const fullPath = path.join(WEBSITE_DIR, relPath);

  if (fs.existsSync(fullPath) && fs.statSync(fullPath).isFile()) {
    const ext = path.extname(fullPath).toLowerCase();
    res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
    fs.createReadStream(fullPath).pipe(res);
  } else {
    const indexHtml = path.join(WEBSITE_DIR, 'index.html');
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    fs.createReadStream(indexHtml).pipe(res);
  }
});

server.listen(PORT, '127.0.0.1', () => {
  const url = `http://localhost:${PORT}`;
  console.log(`\n======================================================================`);
  console.log(`  ELEFANTE CONTROL v2.0 PRO — LANDING PAGE OFICIAL & SERVIDOR DOWNLOAD`);
  console.log(`  Landing Page: ${url}`);
  console.log(`  Download EXE: ${url}/download/Elefante-Control-Setup-2.0.0.exe`);
  console.log(`======================================================================\n`);
  if (process.env.NO_OPEN !== '1') {
    exec(`start "" "${url}"`);
  }
});
