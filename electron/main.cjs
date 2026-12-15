const { app, BrowserWindow, dialog, shell } = require('electron');
const { spawn, execFileSync } = require('node:child_process');
const fs = require('node:fs');
const http = require('node:http');
const net = require('node:net');
const path = require('node:path');

let mainWindow = null;
let serverProcess = null;
let isQuitting = false;

function parseEnvFile(filePath) {
  const vars = {};
  if (!fs.existsSync(filePath)) return vars;
  try {
    const content = fs.readFileSync(filePath, 'utf8');
    for (const rawLine of content.split(/\r?\n/)) {
      const line = rawLine.trim();
      if (!line || line.startsWith('#')) continue;
      const eqIdx = line.indexOf('=');
      if (eqIdx <= 0) continue;
      const key = line.slice(0, eqIdx).trim();
      let val = line.slice(eqIdx + 1).trim();
      if (
        (val.startsWith('"') && val.endsWith('"')) ||
        (val.startsWith("'") && val.endsWith("'"))
      ) {
        val = val.slice(1, -1);
      }
      if (key) vars[key] = val;
    }
  } catch {
    // Ignore unreadable optional .env files
  }
  return vars;
}

function loadOptionalUserEnv() {
  const candidates = [
    path.join(app.getPath('userData'), '.env'),
    path.join(path.dirname(process.execPath), '.env'),
  ];
  if (!app.isPackaged) {
    candidates.push(path.join(__dirname, '..', '.env.local'));
    candidates.push(path.join(__dirname, '..', '.env'));
  }
  return candidates.reduce((acc, filePath) => ({ ...acc, ...parseEnvFile(filePath) }), {});
}

function findAvailablePort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.unref();
    srv.on('error', reject);
    srv.listen(0, '127.0.0.1', () => {
      const addr = srv.address();
      const port = typeof addr === 'object' && addr ? addr.port : 3000;
      srv.close(() => resolve(port));
    });
  });
}

function waitForServer(url, timeoutMs = 30000) {
  const startedAt = Date.now();
  return new Promise((resolve, reject) => {
    const probe = () => {
      if (Date.now() - startedAt > timeoutMs) {
        reject(new Error('Timed out waiting for local application server to start.'));
        return;
      }

      const req = http.get(url, (res) => {
        res.resume();
        if (res.statusCode && res.statusCode < 500) {
          resolve();
        } else {
          setTimeout(probe, 250);
        }
      });

      req.on('error', () => {
        setTimeout(probe, 250);
      });

      req.setTimeout(2000, () => {
        req.destroy();
        setTimeout(probe, 250);
      });
    };

    probe();
  });
}

function resolveStandaloneDir() {
  if (app.isPackaged) {
    return path.join(process.resourcesPath, 'standalone');
  }
  return path.join(__dirname, '..', 'electron-dist', 'standalone');
}

function stopServerProcess() {
  if (!serverProcess || serverProcess.killed) return;
  const pid = serverProcess.pid;
  serverProcess = null;

  try {
    if (process.platform === 'win32' && pid) {
      execFileSync('taskkill', ['/pid', String(pid), '/T', '/F'], { stdio: 'ignore' });
    } else if (pid) {
      process.kill(pid, 'SIGTERM');
    }
  } catch {
    // Process already exited
  }
}

async function startStandaloneServer() {
  const standaloneDir = resolveStandaloneDir();
  const serverEntry = path.join(standaloneDir, 'server.js');

  if (!fs.existsSync(serverEntry)) {
    throw new Error(
      `ไม่พบไฟล์เซิร์ฟเวอร์ (${serverEntry}) กรุณารันคำสั่ง build ก่อนสร้างไฟล์ .exe`
    );
  }

  const port = await findAvailablePort();
  const userEnv = loadOptionalUserEnv();

  serverProcess = spawn(process.execPath, [serverEntry], {
    cwd: standaloneDir,
    env: {
      ...userEnv,
      ...process.env,
      ELECTRON_RUN_AS_NODE: '1',
      NODE_ENV: 'production',
      HOSTNAME: '127.0.0.1',
      PORT: String(port),
    },
    stdio: 'pipe',
    windowsHide: true,
  });

  serverProcess.on('exit', (code) => {
    serverProcess = null;
    if (!isQuitting && code && code !== 0) {
      dialog.showErrorBox(
        'AutoMail Pro',
        `เซิร์ฟเวอร์ภายในหยุดทำงานไม่คาดคิด (รหัสออก: ${code})`
      );
      app.quit();
    }
  });

  const url = `http://127.0.0.1:${port}`;
  await waitForServer(url);
  return url;
}

function createMainWindow(startUrl) {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 390,
    minHeight: 640,
    title: 'AutoMail Pro',
    backgroundColor: '#f4f6f9',
    autoHideMenuBar: true,
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  mainWindow.once('ready-to-show', () => {
    mainWindow?.show();
  });

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('https://') || url.startsWith('http://')) {
      shell.openExternal(url);
    }
    return { action: 'deny' };
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  mainWindow.loadURL(startUrl);
}

const gotSingleInstanceLock = app.requestSingleInstanceLock();

if (!gotSingleInstanceLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });

  app.whenReady().then(async () => {
    try {
      const startUrl = process.env.ELECTRON_START_URL || (await startStandaloneServer());
      createMainWindow(startUrl);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      dialog.showErrorBox('ไม่สามารถเปิด AutoMail Pro ได้', message);
      stopServerProcess();
      app.quit();
    }
  });

  app.on('before-quit', () => {
    isQuitting = true;
    stopServerProcess();
  });

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
      app.quit();
    }
  });
}
