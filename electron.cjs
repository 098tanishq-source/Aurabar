const { app, BrowserWindow, ipcMain, shell, dialog } = require('electron');
const path = require('path');
const fs = require('fs');
const os = require('os');
const { spawn, exec } = require('child_process');
const https = require('https');

let mainWindow = null;
let mediaBridgeProcess = null;

let currentMediaState = {
  title: 'Spotify Ready',
  artist: 'Play a song on Spotify',
  album: 'Desktop Audio',
  status: 'Paused',
  position: 0,
  duration: 210,
  albumCover: 'https://images.unsplash.com/photo-1508700115892-45ecd05ae2ad?w=600'
};

function fetchITunesCover(title, artist) {
  return new Promise((resolve) => {
    if (!title || title === 'Spotify Ready') return resolve(null);
    const query = encodeURIComponent(`${title} ${artist}`);
    const url = `https://itunes.apple.com/search?term=${query}&media=music&entity=song&limit=1`;

    https.get(url, (res) => {
      let rawData = '';
      res.on('data', (chunk) => { rawData += chunk; });
      res.on('end', () => {
        try {
          const parsed = JSON.parse(rawData);
          if (parsed.results && parsed.results.length > 0) {
            const highRes = parsed.results[0].artworkUrl100.replace('100x100bb', '600x600bb');
            return resolve(highRes);
          }
        } catch {}
        resolve(null);
      });
    }).on('error', () => resolve(null));
  });
}

function findBridgeExecutable() {
  const candidates = [
    path.join(__dirname, 'native', 'aurabar-media-bridge', 'bin', 'Release', 'net8.0-windows10.0.19041.0', 'win-x64', 'AuraBarMediaBridge.exe'),
    path.join(__dirname, 'native', 'aurabar-media-bridge', 'bin', 'Release', 'net8.0-windows10.0.19041.0', 'AuraBarMediaBridge.exe'),
    path.join(__dirname, 'native', 'aurabar-media-bridge', 'bin', 'Debug', 'net8.0-windows10.0.19041.0', 'win-x64', 'AuraBarMediaBridge.exe'),
    path.join(__dirname, 'native', 'aurabar-media-bridge', 'bin', 'Debug', 'net8.0-windows10.0.19041.0', 'AuraBarMediaBridge.exe')
  ];

  for (const c of candidates) {
    if (fs.existsSync(c)) return c;
  }
  return null;
}

function startNativeMediaBridge() {
  const exePath = findBridgeExecutable();
  let spawnCmd;
  let spawnArgs;

  if (exePath) {
    spawnCmd = exePath;
    spawnArgs = [];
  } else {
    spawnCmd = 'dotnet';
    spawnArgs = ['run', '--project', path.join(__dirname, 'native', 'aurabar-media-bridge')];
  }

  try {
    mediaBridgeProcess = spawn(spawnCmd, spawnArgs, {
      stdio: ['pipe', 'pipe', 'inherit'],
      windowsHide: true
    });

    mediaBridgeProcess.on('error', (err) => {
      console.warn('Bridge error:', err.message);
      mediaBridgeProcess = null;
    });
  } catch (err) {
    console.warn('Spawn exception:', err.message);
    return;
  }

  let lineBuffer = '';
  if (mediaBridgeProcess.stdout) {
    mediaBridgeProcess.stdout.on('data', async (chunk) => {
      lineBuffer += chunk.toString('utf8');
      const lines = lineBuffer.split('\n');
      lineBuffer = lines.pop();

      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed || !trimmed.startsWith('{')) continue;

        try {
          const payload = JSON.parse(trimmed);
          const hasTrack = Boolean(payload.title);

          let finalCover = payload.thumbnailBase64;
          if (!finalCover && hasTrack) {
            finalCover = (await fetchITunesCover(payload.title, payload.artist)) || currentMediaState.albumCover;
          }

          currentMediaState = {
            title: payload.title || (currentMediaState.title !== 'Spotify Ready' ? currentMediaState.title : 'Spotify Ready'),
            artist: payload.artist || (currentMediaState.artist !== 'Play a song on Spotify' ? currentMediaState.artist : 'Play a song on Spotify'),
            album: payload.album || currentMediaState.album,
            status: payload.isPlaying ? 'Playing' : 'Paused',
            position: typeof payload.position === 'number' ? payload.position : currentMediaState.position,
            duration: typeof payload.duration === 'number' && payload.duration > 0 ? payload.duration : currentMediaState.duration,
            albumCover: finalCover || currentMediaState.albumCover
          };

          if (mainWindow && !mainWindow.isDestroyed()) {
            mainWindow.webContents.send('live-media-data', currentMediaState);
          }
        } catch {}
      }
    });
  }

  mediaBridgeProcess.on('exit', () => {
    mediaBridgeProcess = null;
  });
}

function sendBridgeCommand(cmd) {
  if (mediaBridgeProcess && mediaBridgeProcess.stdin && mediaBridgeProcess.stdin.writable) {
    mediaBridgeProcess.stdin.write(`${cmd}\n`);
  } else {
    const vkMap = {
      toggle: '0xB3',
      next: '0xB0',
      prev: '0xB1'
    };
    const vk = vkMap[cmd];
    if (vk) {
      exec(`powershell -WindowStyle Hidden -Command "$s='[DllImport(\\\"user32.dll\\\")] public static extern void keybd_event(byte b, byte s, uint f, int e);'; $t=Add-Type -MemberDefinition $s -Name MK -PassThru; $t::keybd_event(${vk},0,1,0); $t::keybd_event(${vk},0,3,0);"`);
    }
  }
}

function getSystemTelemetry() {
  const totalMem = os.totalmem();
  const freeMem = os.freemem();
  const usedMem = totalMem - freeMem;
  const ramPercent = Math.round((usedMem / totalMem) * 100);

  const cpus = os.cpus();
  let user = 0, nice = 0, sys = 0, idle = 0, irq = 0;

  for (const cpu of cpus) {
    user += cpu.times.user;
    nice += cpu.times.nice;
    sys += cpu.times.sys;
    idle += cpu.times.idle;
    irq += cpu.times.irq;
  }

  const total = user + nice + sys + idle + irq;
  const cpuLoad = total > 0 ? Math.round(((total - idle) / total) * 100) : 15;
  const baseSpeedGhz = cpus.length > 0 ? (cpus[0].speed / 1000).toFixed(2) : '2.60';

  return {
    cpu: Math.min(100, Math.max(1, cpuLoad)),
    cpuGhz: baseSpeedGhz,
    cpuTemp: 28 + Math.round(cpuLoad * 0.25),
    ramUsed: (usedMem / 1073741824).toFixed(1),
    ramTotal: (totalMem / 1073741824).toFixed(1),
    ramPercent
  };
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1920,
    height: 480,
    frame: false,
    resizable: false,
    backgroundColor: '#000000',
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      webviewTag: true
    }
  });

  const devUrl = 'http://localhost:5173';
  const prodIndex = path.join(__dirname, 'dist', 'index.html');

  if (fs.existsSync(prodIndex)) {
    mainWindow.loadFile(prodIndex);
  } else {
    mainWindow.loadURL(devUrl);
  }

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: 'deny' };
  });

  mainWindow.webContents.on('did-finish-load', () => {
    mainWindow.webContents.send('live-media-data', currentMediaState);
  });
}

ipcMain.handle('get-live-media', () => currentMediaState);

ipcMain.on('send-key', (_, action) => {
  if (action === 'play-pause' || action === 'toggle' || action === 'play' || action === 'pause') {
    sendBridgeCommand('toggle');
  } else if (action === 'next') {
    sendBridgeCommand('next');
  } else if (action === 'prev' || action === 'previous') {
    sendBridgeCommand('prev');
  }
});

ipcMain.on('seek-media', (_, seconds) => {
  sendBridgeCommand(`seek:${seconds}`);
});

ipcMain.on('set-volume-step', (_, dir) => {
  if (dir === 'up') exec('nircmd.exe changesysvolume 2000');
  else if (dir === 'down') exec('nircmd.exe changesysvolume -2000');
});

ipcMain.on('launch-app-target', (_, appConfig) => {
  const { name, target } = appConfig || {};
  if (!name) return;

  if (name.toLowerCase() === 'spotify') {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('open-spotify-deck');
    }
    return;
  }

  if (target && target.endsWith('.exe')) {
    exec(`start "" "${target}"`);
    return;
  }

  if (name === 'Discord') exec('start discord:');
  else if (name === 'Brave') exec('start brave');
  else if (name === 'Valorant') {
    exec('start "" "C:\\Riot Games\\Riot Client\\RiotClientServices.exe" --launch-product=valorant --launch-patchline=live', (err) => {
      if (err) exec('start valorant:');
    });
  } else if (name === 'VS Code') exec('code .');
  else if (name === 'Steam') shell.openPath('C:\\Program Files (x86)\\Steam\\steam.exe');
  else if (name === 'OBS Studio') shell.openPath('C:\\Program Files\\obs-studio\\bin\\64bit\\obs64.exe');
  else if (name === 'Terminal') exec('start wt');
});

ipcMain.handle('select-executable-file', async () => {
  const result = await dialog.showOpenDialog(mainWindow, {
    title: 'Select Executable',
    filters: [{ name: 'Executables', extensions: ['exe', 'lnk', 'url'] }],
    properties: ['openFile']
  });

  if (!result.canceled && result.filePaths.length > 0) {
    const filePath = result.filePaths[0];
    return { filePath, fileName: path.basename(filePath, path.extname(filePath)) };
  }
  return null;
});

ipcMain.on('exit-app', () => {
  app.quit();
});

app.whenReady().then(() => {
  startNativeMediaBridge();
  createWindow();

  setInterval(() => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('telemetry-data', getSystemTelemetry());
    }
  }, 2000);
});

app.on('before-quit', () => {
  if (mediaBridgeProcess) {
    sendBridgeCommand('exit');
    try {
      mediaBridgeProcess.kill();
    } catch {}
    mediaBridgeProcess = null;
  }
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});