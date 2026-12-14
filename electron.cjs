const { app, BrowserWindow, ipcMain, shell, dialog, clipboard } = require('electron');
const path = require('path');
const fs = require('fs');
const os = require('os');
const http = require('http');
const https = require('https');
const { spawn, exec } = require('child_process');

let mainWindow = null;
let mediaBridgeProcess = null;
let telemetryWorkerProcess = null;
let activeWindowWorkerProcess = null;
let controlWorkerProcess = null;
let ytmQueueServer = null;

let currentMediaState = {
  title: '',
  artist: '',
  album: '',
  status: 'Paused',
  isPlaying: false,
  spotifyPlaying: false,
  ytmusicPlaying: false,
  position: 0,
  duration: 0,
  appId: '',
  source: 'none',
  albumCover: ''
};

let currentYTMQueue = { connected: false, items: [] };
let lastQueueHash = '';
let pendingYTMCommand = null;

let currentActiveWindow = { pid: 0, process: '', title: '', profile: 'default' };
let prevCpuTicks = null;
let liveHardware = {
  gpu: 0,
  gpuTemp: 40,
  cpuTemp: 44,
  netDownBps: 0,
  netUpBps: 0,
  batteryPercent: 85,
  batteryCharging: false,
  brightness: 90,
  volume: 100,
  muted: false,
  powerPlan: 'balanced'
};

let clipboardHistory = [];
let lastClipText = '';

process.on('unhandledRejection', (reason) => {
  console.warn('[AuraBar] Unhandled rejection:', reason?.message || reason);
});

function runPowerShell(script, stdio = ['ignore', 'pipe', 'ignore']) {
  const encoded = Buffer.from(script, 'utf16le').toString('base64');
  return spawn(
    'powershell.exe',
    ['-NoProfile', '-NonInteractive', '-WindowStyle', 'Hidden', '-EncodedCommand', encoded],
    { stdio, windowsHide: true }
  );
}

// Resident PowerShell worker for instant (<5ms) volume, mute, and brightness control
function startControlWorker() {
  const psScript = `
Add-Type -TypeDefinition @"
using System;
using System.Runtime.InteropServices;
[Guid("5CDF2C82-841E-4546-9722-0CF74078229A"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface IAudioEndpointVolume {
  int f(); int g(); int h(); int i();
  int SetMasterVolumeLevelScalar(float fLevel, Guid pguidEventContext);
  int j(); int GetMasterVolumeLevelScalar(out float pfLevel);
  int k(); int l(); int m(); int n();
  int SetMute([MarshalAs(UnmanagedType.Bool)] bool bMute, Guid pguidEventContext);
  int GetMute(out bool pbMute);
}
[Guid("D666063F-1587-4E43-81F1-B948E807363F"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface IMMDevice { int Activate(ref Guid id, int clsCtx, int activationParams, out IAudioEndpointVolume aev); }
[Guid("A95664D2-9614-4F35-A746-DE8DB63617E6"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface IMMDeviceEnumerator { int f(); int GetDefaultAudioEndpoint(int dataFlow, int role, out IMMDevice endpoint); }
[ComImport, Guid("BCDE0395-E52F-467C-8E3D-C4579291692E")] class MMDeviceEnumeratorComObject {}
public class AuraAudio {
  static IAudioEndpointVolume _vol;
  static IAudioEndpointVolume GetVol() {
    if (_vol == null) {
      var e = new MMDeviceEnumeratorComObject() as IMMDeviceEnumerator;
      IMMDevice d; e.GetDefaultAudioEndpoint(0, 1, out d);
      Guid iid = typeof(IAudioEndpointVolume).GUID;
      d.Activate(ref iid, 23, 0, out _vol);
    }
    return _vol;
  }
  public static void SetVol(float v) { GetVol().SetMasterVolumeLevelScalar(v, Guid.Empty); }
  public static void SetMute(bool m) { GetVol().SetMute(m, Guid.Empty); }
}
"@
$wmiBright = Get-WmiObject -Namespace root/WMI -Class WmiMonitorBrightnessMethods -ErrorAction SilentlyContinue | Select-Object -First 1

while (($line = [Console]::In.ReadLine()) -ne $null) {
  try {
    $cmd = $line.Trim()
    if ($cmd.StartsWith("vol:")) {
      [AuraAudio]::SetVol([float]$cmd.Substring(4))
    } elseif ($cmd.StartsWith("mute:")) {
      [AuraAudio]::SetMute($cmd.Substring(5) -eq "1")
    } elseif ($cmd.StartsWith("bright:")) {
      $b = [int]$cmd.Substring(7)
      if ($null -eq $wmiBright) {
        $wmiBright = Get-WmiObject -Namespace root/WMI -Class WmiMonitorBrightnessMethods -ErrorAction SilentlyContinue | Select-Object -First 1
      }
      if ($null -ne $wmiBright) {
        $wmiBright.WmiSetBrightness(0, $b) | Out-Null
      }
    }
  } catch {}
}
`;

  try {
    controlWorkerProcess = runPowerShell(psScript, ['pipe', 'ignore', 'ignore']);
    controlWorkerProcess.on('exit', () => { controlWorkerProcess = null; });
  } catch (err) {
    console.warn('[AuraBar] Control worker failed to start:', err.message);
  }
}

function sendControlCommand(cmd) {
  if (!controlWorkerProcess || !controlWorkerProcess.stdin?.writable) {
    startControlWorker();
  }
  if (controlWorkerProcess?.stdin?.writable) {
    controlWorkerProcess.stdin.write(`${cmd}\n`);
  }
}

function resolveAppProfile(processName = '', windowTitle = '') {
  const p = processName.toLowerCase();
  const t = windowTitle.toLowerCase();

  if (/(valorant|cs2|steam|alanwake|epicgames|riot|carparking|wuthering|game)/.test(p)) {
    return 'gaming';
  }
  if (
    /^(code|windowsterminal|wt|cmd|powershell|devenv)$/.test(p) ||
    p.includes('code') ||
    /(visual studio code|\.jsx|\.tsx|\.py|command prompt|terminal)/.test(t)
  ) {
    return 'coding';
  }
  return 'default';
}

function startActiveWindowWorker() {
  const psScript = `
Add-Type -TypeDefinition @"
using System;
using System.Runtime.InteropServices;
using System.Text;
public class AuraWindowTracker {
  [DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow();
  [DllImport("user32.dll")] public static extern int GetWindowThreadProcessId(IntPtr hWnd, out int processId);
  [DllImport("user32.dll")] public static extern int GetWindowText(IntPtr hWnd, StringBuilder lpString, int nMaxCount);
}
"@
$lastPid = 0
$lastTitle = ""
while ($true) {
  try {
    $hwnd = [AuraWindowTracker]::GetForegroundWindow()
    if ($hwnd -ne [IntPtr]::Zero) {
      $pId = 0
      [AuraWindowTracker]::GetWindowThreadProcessId($hwnd, [ref]$pId)
      if ($pId -gt 0) {
        $sb = New-Object System.Text.StringBuilder 256
        [AuraWindowTracker]::GetWindowText($hwnd, $sb, 256) | Out-Null
        $title = $sb.ToString()
        if ($pId -ne $lastPid -or $title -ne $lastTitle) {
          $lastPid = $pId
          $lastTitle = $title
          $proc = [System.Diagnostics.Process]::GetProcessById($pId)
          @{ pid = $pId; process = $proc.ProcessName; title = $title } | ConvertTo-Json -Compress
        }
      }
    }
  } catch {}
  Start-Sleep -Milliseconds 450
}
`;

  try {
    activeWindowWorkerProcess = runPowerShell(psScript);
    let buf = '';
    activeWindowWorkerProcess.stdout.on('data', (chunk) => {
      buf += chunk.toString('utf8');
      const lines = buf.split('\n');
      buf = lines.pop();
      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed.startsWith('{')) continue;
        try {
          const parsed = JSON.parse(trimmed);
          currentActiveWindow = {
            pid: parsed.pid || 0,
            process: parsed.process || '',
            title: parsed.title || '',
            profile: resolveAppProfile(parsed.process, parsed.title)
          };
          if (mainWindow && !mainWindow.isDestroyed()) {
            mainWindow.webContents.send('active-window-context', currentActiveWindow);
          }
        } catch (err) {
          console.warn('[AuraBar] Active window JSON parse skipped:', err.message);
        }
      }
    });
    activeWindowWorkerProcess.on('exit', () => { activeWindowWorkerProcess = null; });
  } catch (err) {
    console.warn('[AuraBar] Window tracker failed to start:', err.message);
  }
}

function detectSource(appId, explicitSource) {
  if (explicitSource === 'spotify' || explicitSource === 'ytmusic') return explicitSource;
  const lower = (appId || '').toLowerCase();
  if (/(brave|chrome|msedge|edge|firefox|opera)/.test(lower)) return 'ytmusic';
  if (lower.includes('spotify')) return 'spotify';
  return 'other';
}

function buildTelemetryPayload() {
  const cpus = os.cpus();
  let idle = 0;
  let total = 0;
  for (const cpu of cpus) {
    idle += cpu.times.idle;
    total += cpu.times.user + cpu.times.nice + cpu.times.sys + cpu.times.idle + cpu.times.irq;
  }

  let cpu = 12;
  if (prevCpuTicks) {
    const totalDiff = total - prevCpuTicks.total;
    if (totalDiff > 0) cpu = Math.round(((totalDiff - (idle - prevCpuTicks.idle)) / totalDiff) * 100);
  }
  prevCpuTicks = { idle, total };
  cpu = Math.min(100, Math.max(1, cpu));

  const totalMem = os.totalmem();
  const usedMem = totalMem - os.freemem();

  return {
    cpu,
    cpuGhz: cpus.length > 0 ? (cpus[0].speed / 1000).toFixed(2) : '2.60',
    cpuTemp: liveHardware.cpuTemp || 38 + Math.round(cpu * 0.35),
    gpu: liveHardware.gpu,
    gpuTemp: liveHardware.gpuTemp,
    ramUsed: (usedMem / 1073741824).toFixed(1),
    ramTotal: (totalMem / 1073741824).toFixed(1),
    ramPercent: Math.round((usedMem / totalMem) * 100),
    netDownBps: liveHardware.netDownBps,
    netUpBps: liveHardware.netUpBps,
    batteryPercent: liveHardware.batteryPercent,
    batteryCharging: liveHardware.batteryCharging,
    brightness: liveHardware.brightness,
    volume: liveHardware.volume,
    muted: liveHardware.muted,
    powerPlan: liveHardware.powerPlan
  };
}

function startHardwareTelemetryWorker() {
  const psScript = `
$prevRx = 0; $prevTx = 0; $prevTime = Get-Date
$hasNv = $null -ne (Get-Command nvidia-smi -ErrorAction SilentlyContinue)
while ($true) {
  try {
    $now = Get-Date
    $dt = [math]::Max(0.2, ($now - $prevTime).TotalSeconds)
    $rx = 0; $tx = 0
    foreach ($s in (Get-NetAdapterStatistics -ErrorAction SilentlyContinue)) {
      $rx += [double]$s.ReceivedBytes; $tx += [double]$s.SentBytes
    }
    $down = if ($prevRx -gt 0 -and $rx -ge $prevRx) { [math]::Round(($rx - $prevRx) / $dt) } else { 0 }
    $up = if ($prevTx -gt 0 -and $tx -ge $prevTx) { [math]::Round(($tx - $prevTx) / $dt) } else { 0 }
    $prevRx = $rx; $prevTx = $tx; $prevTime = $now

    $gpu = 0; $gpuTemp = 42
    if ($hasNv) {
      $nvOut = (& nvidia-smi --query-gpu=utilization.gpu,temperature.gpu --format=csv,noheader,nounits 2>$null | Select-Object -First 1)
      if ($nvOut) {
        $parts = $nvOut.Split(',')
        if ($parts.Length -ge 2) { $gpu = [int]$parts[0].Trim(); $gpuTemp = [int]$parts[1].Trim() }
      }
    }

    $batPct = 100; $batChg = $true
    $bat = Get-CimInstance Win32_Battery -ErrorAction SilentlyContinue | Select-Object -First 1
    if ($bat) {
      $batPct = [int]$bat.EstimatedChargeRemaining
      $batChg = $bat.BatteryStatus -in 2,6,7,8
    }

    $bright = -1
    $brObj = Get-CimInstance -Namespace root/wmi -ClassName WmiMonitorBrightness -ErrorAction SilentlyContinue | Select-Object -First 1
    if ($brObj) { $bright = [int]$brObj.CurrentBrightness }

    $cpuTemp = 0
    $th = Get-CimInstance -Namespace root/wmi -ClassName MSAcpi_ThermalZoneTemperature -ErrorAction SilentlyContinue | Select-Object -First 1
    if ($th -and $th.CurrentTemperature -gt 2732) { $cpuTemp = [math]::Round(($th.CurrentTemperature / 10.0) - 273.15) }

    @{ gpu = $gpu; gpuTemp = $gpuTemp; cpuTemp = $cpuTemp; netDownBps = $down; netUpBps = $up; batteryPercent = $batPct; batteryCharging = $batChg; brightness = $bright } | ConvertTo-Json -Compress
  } catch {}
  Start-Sleep -Seconds 2
}
`;

  try {
    telemetryWorkerProcess = runPowerShell(psScript);
    let buf = '';
    telemetryWorkerProcess.stdout.on('data', (chunk) => {
      buf += chunk.toString('utf8');
      const lines = buf.split('\n');
      buf = lines.pop();
      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed.startsWith('{')) continue;
        try {
          const data = JSON.parse(trimmed);
          if (typeof data.gpu === 'number') liveHardware.gpu = data.gpu;
          if (typeof data.gpuTemp === 'number' && data.gpuTemp > 0) liveHardware.gpuTemp = data.gpuTemp;
          if (typeof data.cpuTemp === 'number' && data.cpuTemp > 20 && data.cpuTemp < 115) liveHardware.cpuTemp = data.cpuTemp;
          liveHardware.netDownBps = Math.max(0, Number(data.netDownBps) || 0);
          liveHardware.netUpBps = Math.max(0, Number(data.netUpBps) || 0);
          if (typeof data.batteryPercent === 'number') liveHardware.batteryPercent = data.batteryPercent;
          liveHardware.batteryCharging = Boolean(data.batteryCharging);
          if (typeof data.brightness === 'number' && data.brightness >= 0) liveHardware.brightness = data.brightness;
        } catch (err) {
          console.warn('[AuraBar] Telemetry JSON parse skipped:', err.message);
        }
      }
    });
    telemetryWorkerProcess.on('exit', () => { telemetryWorkerProcess = null; });
  } catch (err) {
    console.warn('[AuraBar] Telemetry worker failed to start:', err.message);
  }
}

function startYTMQueueServer() {
  ytmQueueServer = http.createServer((req, res) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

    if (req.method === 'OPTIONS') {
      res.writeHead(204);
      res.end();
      return;
    }

    if (req.method === 'POST' && req.url === '/ytm-queue') {
      let body = '';
      req.on('data', (chunk) => {
        body += chunk;
        if (body.length > 2_000_000) req.destroy();
      });
      req.on('end', () => {
        try {
          const parsed = JSON.parse(body || '{}');
          const items = Array.isArray(parsed.items) ? parsed.items : [];
          const hash = JSON.stringify(items);
          if (hash !== lastQueueHash || !currentYTMQueue.connected) {
            lastQueueHash = hash;
            currentYTMQueue = { connected: true, items };
            if (mainWindow && !mainWindow.isDestroyed()) {
              mainWindow.webContents.send('ytm-queue-data', currentYTMQueue);
            }
          }
        } catch (err) {
          console.warn('[AuraBar] YTM queue payload ignored:', err.message);
        }
        const cmd = pendingYTMCommand;
        pendingYTMCommand = null;
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ ok: true, command: cmd }));
      });
      return;
    }

    res.writeHead(404);
    res.end();
  });

  ytmQueueServer.on('error', (err) => console.warn('[AuraBar] YTM queue server error:', err.message));
  ytmQueueServer.listen(43821, '127.0.0.1');
}

function fetchITunesCover(title, artist) {
  return new Promise((resolve) => {
    if (!title) return resolve(null);
    const url = `https://itunes.apple.com/search?term=${encodeURIComponent(`${title} ${artist || ''}`)}&media=music&entity=song&limit=1`;
    https.get(url, (res) => {
      let rawData = '';
      res.on('data', (chunk) => { rawData += chunk; });
      res.on('end', () => {
        try {
          const parsed = JSON.parse(rawData);
          if (parsed.results?.[0]?.artworkUrl100) {
            return resolve(parsed.results[0].artworkUrl100.replace('100x100bb', '600x600bb'));
          }
        } catch (err) {
          console.warn('[AuraBar] Cover lookup parse failed:', err.message);
        }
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
  return candidates.find((c) => fs.existsSync(c)) || null;
}

function startNativeMediaBridge() {
  const exePath = findBridgeExecutable();
  const cmd = exePath || 'dotnet';
  const args = exePath ? [] : ['run', '--project', path.join(__dirname, 'native', 'aurabar-media-bridge')];

  try {
    mediaBridgeProcess = spawn(cmd, args, { stdio: ['pipe', 'pipe', 'inherit'], windowsHide: true });
    mediaBridgeProcess.on('error', (err) => {
      console.warn('[AuraBar] Media bridge unavailable:', err.message);
      mediaBridgeProcess = null;
    });
  } catch (err) {
    console.warn('[AuraBar] Media bridge spawn failed:', err.message);
    return;
  }

  let lineBuffer = '';
  mediaBridgeProcess.stdout?.on('data', async (chunk) => {
    lineBuffer += chunk.toString('utf8');
    const lines = lineBuffer.split('\n');
    lineBuffer = lines.pop();

    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed.startsWith('{')) continue;
      try {
        const payload = JSON.parse(trimmed);
        const resolvedSource = detectSource(payload.appId, payload.source);
        let finalCover = payload.thumbnailBase64 || '';
        if (!finalCover && payload.title) {
          finalCover = (await fetchITunesCover(payload.title, payload.artist)) || '';
        }

        currentMediaState = {
          title: payload.title || '',
          artist: payload.artist || '',
          album: payload.album || '',
          status: payload.isPlaying ? 'Playing' : 'Paused',
          isPlaying: Boolean(payload.isPlaying),
          spotifyPlaying: Boolean(payload.spotifyPlaying),
          ytmusicPlaying: Boolean(payload.ytmusicPlaying),
          position: typeof payload.position === 'number' ? payload.position : 0,
          duration: typeof payload.duration === 'number' && payload.duration > 0 ? payload.duration : 0,
          appId: payload.appId || '',
          source: resolvedSource,
          albumCover: finalCover
        };

        if (mainWindow && !mainWindow.isDestroyed()) {
          mainWindow.webContents.send('live-media-data', currentMediaState);
        }
      } catch (err) {
        console.warn('[AuraBar] Media bridge payload skipped:', err.message);
      }
    }
  });

  mediaBridgeProcess.on('exit', () => { mediaBridgeProcess = null; });
}

function sendBridgeCommand(cmd) {
  if (mediaBridgeProcess?.stdin?.writable) {
    mediaBridgeProcess.stdin.write(`${cmd}\n`);
    return;
  }
  const vkMap = { toggle: '0xB3', next: '0xB0', prev: '0xB1' };
  if (vkMap[cmd]) {
    runPowerShell(`$s='[DllImport("user32.dll")] public static extern void keybd_event(byte b, byte s, uint f, int e);'; $t=Add-Type -MemberDefinition $s -Name MK -PassThru; $t::keybd_event(${vkMap[cmd]},0,1,0); $t::keybd_event(${vkMap[cmd]},0,3,0);`);
  }
}

function detectImageMime(buf) {
  if (!buf || buf.length < 4) return 'image/jpeg';
  if (buf[0] === 0x89 && buf[1] === 0x50) return 'image/png';
  if (buf[0] === 0x52 && buf[1] === 0x49) return 'image/webp';
  if (buf[0] === 0x42 && buf[1] === 0x4d) return 'image/bmp';
  return 'image/jpeg';
}

function readRegistryWallpaperPath() {
  return new Promise((resolve) => {
    exec('reg query "HKCU\\Control Panel\\Desktop" /v WallPaper', { windowsHide: true }, (err, stdout) => {
      if (err || !stdout) return resolve('');
      const match = stdout.match(/WallPaper\s+REG_SZ\s+(.+)/i);
      resolve(match ? match[1].trim() : '');
    });
  });
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 800,
    height: 400,
    minWidth: 640,
    minHeight: 320,
    center: true,
    frame: false,
    thickFrame: false,
    hasShadow: false,
    resizable: true,
    show: false,
    backgroundColor: '#07080c',
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      webviewTag: true
    }
  });

  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
    mainWindow.focus();
  });

  mainWindow.webContents.on('did-fail-load', (_, code, desc) => {
    console.error(`[AuraBar] Page failed to load (${code}): ${desc}`);
    mainWindow.show();
  });

  const prodIndex = path.join(__dirname, 'dist', 'index.html');
  if (fs.existsSync(prodIndex)) mainWindow.loadFile(prodIndex);
  else mainWindow.loadURL('http://localhost:5173');

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: 'deny' };
  });

  mainWindow.webContents.on('did-finish-load', () => {
    mainWindow.webContents.send('live-media-data', currentMediaState);
    mainWindow.webContents.send('ytm-queue-data', currentYTMQueue);
    mainWindow.webContents.send('telemetry-data', buildTelemetryPayload());
    mainWindow.webContents.send('clipboard-history', clipboardHistory);
    mainWindow.webContents.send('active-window-context', currentActiveWindow);
  });
}

ipcMain.handle('get-live-media', () => currentMediaState);
ipcMain.handle('get-ytm-queue', () => currentYTMQueue);
ipcMain.handle('get-clipboard-history', () => clipboardHistory);
ipcMain.handle('get-active-window', () => currentActiveWindow);

ipcMain.handle('get-windows-wallpaper', async () => {
  try {
    const candidates = [];
    if (process.env.APPDATA) {
      candidates.push(path.join(process.env.APPDATA, 'Microsoft', 'Windows', 'Themes', 'TranscodedWallpaper'));
    }
    const regPath = await readRegistryWallpaperPath();
    if (regPath) candidates.push(regPath);

    for (const filePath of candidates) {
      if (filePath && fs.existsSync(filePath)) {
        const stat = fs.statSync(filePath);
        if (stat.isFile() && stat.size > 0 && stat.size < 25 * 1024 * 1024) {
          const buf = fs.readFileSync(filePath);
          return { dataUrl: `data:${detectImageMime(buf)};base64,${buf.toString('base64')}`, path: filePath };
        }
      }
    }
  } catch (err) {
    console.warn('[AuraBar] Failed to read Windows wallpaper:', err.message);
  }
  return null;
});

ipcMain.on('ytm-play-queue-index', (_, index) => {
  if (typeof index === 'number' && index >= 0) pendingYTMCommand = { action: 'play-index', index };
});

ipcMain.on('send-key', (_, action) => {
  if (['play-pause', 'toggle', 'play', 'pause'].includes(action)) sendBridgeCommand('toggle');
  else if (action === 'next') sendBridgeCommand('next');
  else if (action === 'prev' || action === 'previous') sendBridgeCommand('prev');
});

ipcMain.on('seek-media', (_, seconds) => sendBridgeCommand(`seek:${seconds}`));

ipcMain.on('set-brightness', (_, percent) => {
  const val = Math.min(100, Math.max(5, Math.round(Number(percent) || 50)));
  liveHardware.brightness = val;
  sendControlCommand(`bright:${val}`);
});

ipcMain.on('set-volume', (_, percent) => {
  const val = Math.min(100, Math.max(0, Math.round(Number(percent) || 0)));
  liveHardware.volume = val;
  liveHardware.muted = val === 0;
  sendControlCommand(`vol:${(val / 100).toFixed(3)}`);
  sendControlCommand(`mute:${val === 0 ? 1 : 0}`);
});

ipcMain.on('toggle-mute', (_, muted) => {
  liveHardware.muted = Boolean(muted);
  sendControlCommand(`mute:${liveHardware.muted ? 1 : 0}`);
});

ipcMain.on('set-volume-step', (_, dir) => {
  const next = dir === 'up' ? Math.min(100, liveHardware.volume + 4) : Math.max(0, liveHardware.volume - 4);
  liveHardware.volume = next;
  sendControlCommand(`vol:${(next / 100).toFixed(3)}`);
});

ipcMain.on('set-power-plan', (_, mode) => {
  const guidMap = {
    battery: 'a1841308-3541-4fab-bc81-f71556f20b4a',
    balanced: '381b4222-f694-41f0-9685-ff5bb260df2e',
    performance: '8c5e7fda-e8bf-4a96-9a85-a6e23a8c635c'
  };
  if (guidMap[mode]) {
    liveHardware.powerPlan = mode;
    exec(`powercfg /setactive ${guidMap[mode]}`);
  }
});

ipcMain.on('trigger-macro', (_, action) => {
  const commands = {
    'git-status': 'start wt cmd /k "git status"',
    'git-pull': 'start wt cmd /k "git pull"',
    'npm-dev': 'start wt cmd /k "npm run dev"',
    'npm-build': 'start wt cmd /k "npm run build"'
  };
  if (commands[action]) exec(commands[action]);
});

ipcMain.on('system-action', (_, action) => {
  const actions = {
    wifi: 'start ms-settings:network-wifi',
    bluetooth: 'start ms-settings:bluetooth',
    nightlight: 'start ms-settings:nightlight',
    focus: 'start ms-settings:quiethours',
    sound: 'start ms-settings:sound',
    display: 'start ms-settings:display',
    taskmgr: 'start taskmgr',
    lock: 'rundll32.exe user32.dll,LockWorkStation'
  };
  if (actions[action]) exec(actions[action]);
});

ipcMain.on('copy-text', (_, text) => {
  if (typeof text === 'string') {
    lastClipText = text;
    clipboard.writeText(text);
  }
});

ipcMain.handle('select-shelf-file', async () => {
  const result = await dialog.showOpenDialog(mainWindow, { title: 'Pin File to AuraBar Shelf', properties: ['openFile'] });
  if (result.canceled || !result.filePaths.length) return null;
  const filePath = result.filePaths[0];
  return { path: filePath, name: path.basename(filePath), ext: path.extname(filePath).replace('.', '').toUpperCase() || 'FILE' };
});

ipcMain.on('open-file-path', (_, filePath) => {
  if (filePath && fs.existsSync(filePath)) shell.openPath(filePath);
});

ipcMain.on('launch-app-target', (_, appConfig) => {
  const { name, target, url } = appConfig || {};
  const lower = (name || '').toLowerCase().trim();

  if (url && /^https?:\/\//i.test(url)) { shell.openExternal(url); return; }
  if (target) {
    if (/^https?:\/\//i.test(target)) { shell.openExternal(target); return; }
    if (fs.existsSync(target)) { shell.openPath(target).then((err) => err && exec(`start "" "${target}"`)); return; }
    exec(`start "" "${target}"`);
    return;
  }
  if (!lower) return;

  if (lower === 'spotify') {
    if (mainWindow && !mainWindow.isDestroyed()) mainWindow.webContents.send('open-spotify-deck');
    return;
  }
  if (lower === 'discord') shell.openExternal('discord:').catch(() => exec('start discord:'));
  else if (lower === 'brave') {
    const found = [
      'C:\\Program Files\\BraveSoftware\\Brave-Browser\\Application\\brave.exe',
      'C:\\Program Files (x86)\\BraveSoftware\\Brave-Browser\\Application\\brave.exe',
      path.join(os.homedir(), 'AppData', 'Local', 'BraveSoftware', 'Brave-Browser', 'Application', 'brave.exe')
    ].find((p) => fs.existsSync(p));
    if (found) shell.openPath(found);
    else exec('start brave');
  } else if (lower === 'valorant') {
    const riot = 'C:\\Riot Games\\Riot Client\\RiotClientServices.exe';
    if (fs.existsSync(riot)) exec(`start "" "${riot}" --launch-product=valorant --launch-patchline=live`);
    else exec('start valorant:');
  } else if (lower === 'vs code' || lower === 'vscode') exec('code');
  else if (lower === 'steam') {
    const steam = 'C:\\Program Files (x86)\\Steam\\steam.exe';
    if (fs.existsSync(steam)) shell.openPath(steam);
    else shell.openExternal('steam:').catch(() => exec('start steam:'));
  } else if (['obs studio', 'obs', 'record'].includes(lower)) {
    const obs = 'C:\\Program Files\\obs-studio\\bin\\64bit\\obs64.exe';
    if (fs.existsSync(obs)) exec(`start "" /D "C:\\Program Files\\obs-studio\\bin\\64bit" "${obs}"`);
    else exec('start obs64.exe');
  } else if (lower === 'terminal') exec('start wt');
  else if (lower === 'screenshot' || lower === 'snip') exec('start ms-screenclip:');
  else if (lower === 'settings') exec('start ms-settings:');
  else exec(`start "" "${name}"`);
});

ipcMain.handle('select-executable-file', async () => {
  const result = await dialog.showOpenDialog(mainWindow, {
    title: 'Select Executable',
    filters: [{ name: 'Executables', extensions: ['exe', 'lnk', 'url'] }],
    properties: ['openFile']
  });
  if (result.canceled || !result.filePaths.length) return null;
  const filePath = result.filePaths[0];
  return { filePath, fileName: path.basename(filePath, path.extname(filePath)) };
});

ipcMain.on('exit-app', () => app.quit());

app.whenReady().then(() => {
  startControlWorker();
  startYTMQueueServer();
  startNativeMediaBridge();
  startHardwareTelemetryWorker();
  startActiveWindowWorker();
  createWindow();

  setInterval(() => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('telemetry-data', buildTelemetryPayload());
    }
  }, 1500);

  setInterval(() => {
    try {
      const text = (clipboard.readText() || '').trim();
      if (text && text !== lastClipText) {
        lastClipText = text;
        const snippet = text.slice(0, 240);
        clipboardHistory = [
          { id: Date.now(), text: snippet, time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) },
          ...clipboardHistory.filter((item) => item.text !== snippet)
        ].slice(0, 12);
        if (mainWindow && !mainWindow.isDestroyed()) {
          mainWindow.webContents.send('clipboard-history', clipboardHistory);
        }
      }
    } catch (err) {
      console.warn('[AuraBar] Clipboard read skipped:', err.message);
    }
  }, 1200);
});

app.on('before-quit', () => {
  // Intentionally ignore already-closed handles during shutdown teardown
  const safeClose = (fn) => { try { fn(); } catch {} };
  if (ytmQueueServer) { safeClose(() => ytmQueueServer.close()); ytmQueueServer = null; }
  if (controlWorkerProcess) { safeClose(() => controlWorkerProcess.kill()); controlWorkerProcess = null; }
  if (telemetryWorkerProcess) { safeClose(() => telemetryWorkerProcess.kill()); telemetryWorkerProcess = null; }
  if (activeWindowWorkerProcess) { safeClose(() => activeWindowWorkerProcess.kill()); activeWindowWorkerProcess = null; }
  if (mediaBridgeProcess) {
    sendBridgeCommand('exit');
    safeClose(() => mediaBridgeProcess.kill());
    mediaBridgeProcess = null;
  }
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});