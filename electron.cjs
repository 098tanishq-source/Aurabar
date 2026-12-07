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
let ytmQueueServer = null;

let currentMediaState = {
  title: '',
  artist: '',
  album: '',
  status: 'Paused',
  isPlaying: false,
  position: 0,
  duration: 0,
  appId: '',
  source: 'none',
  albumCover: ''
};

let currentYTMQueue = { connected: false, items: [] };
let lastQueueHash = '';
let pendingYTMCommand = null;

// Active Window & Profile State
let currentActiveWindow = {
  pid: 0,
  process: '',
  title: '',
  profile: 'default'
};

// Live Telemetry State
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

// Live Clipboard History
let clipboardHistory = [];
let lastClipText = '';

function runPowerShell(script) {
  const encoded = Buffer.from(script, 'utf16le').toString('base64');
  return spawn(
    'powershell.exe',
    ['-NoProfile', '-NonInteractive', '-WindowStyle', 'Hidden', '-EncodedCommand', encoded],
    { stdio: ['ignore', 'pipe', 'ignore'], windowsHide: true }
  );
}

function resolveAppProfile(processName = '', windowTitle = '') {
  const p = (processName || '').toLowerCase();
  const t = (windowTitle || '').toLowerCase();

  // 1. Gaming Profile
  if (
    p.includes('valorant') ||
    p.includes('cs2') ||
    p.includes('steam') ||
    p.includes('alanwake') ||
    p.includes('epicgames') ||
    p.includes('riot') ||
    p.includes('carparking') ||
    p.includes('wuthering') ||
    p.includes('game')
  ) {
    return 'gaming';
  }

  // 2. Coding & Terminal Profile
  if (
    p === 'code' ||
    p.includes('code') ||
    p === 'windowsterminal' ||
    p.includes('windowsterminal') ||
    p === 'wt' ||
    p === 'cmd' ||
    p === 'powershell' ||
    p === 'devenv' ||
    t.includes('visual studio code') ||
    t.includes('.jsx') ||
    t.includes('.tsx') ||
    t.includes('.py') ||
    t.includes('command prompt') ||
    t.includes('terminal')
  ) {
    return 'coding';
  }

  // 3. Media & Browser Profile
  if (
    p.includes('spotify') ||
    p.includes('brave') ||
    p.includes('chrome') ||
    p.includes('msedge') ||
    p.includes('firefox') ||
    t.includes('youtube') ||
    t.includes('spotify') ||
    t.includes('soundcloud') ||
    t.includes('music')
  ) {
    return 'media';
  }

  return 'default';
}

// ── Resident Win32 Active Window Worker (0% CPU / Zero-Spawn) ──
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
          $pname = $proc.ProcessName
          $payload = @{
            pid = $pId
            process = $pname
            title = $title
          } | ConvertTo-Json -Compress
          Write-Output $payload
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
          const profile = resolveAppProfile(parsed.process, parsed.title);
          currentActiveWindow = {
            pid: parsed.pid || 0,
            process: parsed.process || '',
            title: parsed.title || '',
            profile
          };
          if (mainWindow && !mainWindow.isDestroyed()) {
            mainWindow.webContents.send('active-window-context', currentActiveWindow);
          }
        } catch {}
      }
    });

    activeWindowWorkerProcess.on('exit', () => {
      activeWindowWorkerProcess = null;
    });
  } catch (err) {
    console.error('[AuraBar] Window Tracker Worker failed:', err);
  }
}

function detectSource(appId, explicitSource) {
  if (explicitSource === 'spotify' || explicitSource === 'ytmusic') return explicitSource;
  const lower = (appId || '').toLowerCase();
  if (
    lower.includes('brave') ||
    lower.includes('chrome') ||
    lower.includes('msedge') ||
    lower.includes('edge') ||
    lower.includes('firefox') ||
    lower.includes('opera')
  ) {
    return 'ytmusic';
  }
  if (lower.includes('spotify')) return 'spotify';
  return 'other';
}

function getCpuDeltaPercent() {
  const cpus = os.cpus();
  let idle = 0;
  let total = 0;
  for (const cpu of cpus) {
    idle += cpu.times.idle;
    total += cpu.times.user + cpu.times.nice + cpu.times.sys + cpu.times.idle + cpu.times.irq;
  }

  let percent = 12;
  if (prevCpuTicks) {
    const idleDiff = idle - prevCpuTicks.idle;
    const totalDiff = total - prevCpuTicks.total;
    if (totalDiff > 0) {
      percent = Math.round(((totalDiff - idleDiff) / totalDiff) * 100);
    }
  }
  prevCpuTicks = { idle, total };
  return {
    cpu: Math.min(100, Math.max(1, percent)),
    cpuGhz: cpus.length > 0 ? (cpus[0].speed / 1000).toFixed(2) : '2.60'
  };
}

function buildTelemetryPayload() {
  const { cpu, cpuGhz } = getCpuDeltaPercent();
  const totalMem = os.totalmem();
  const freeMem = os.freemem();
  const usedMem = totalMem - freeMem;
  const ramPercent = Math.round((usedMem / totalMem) * 100);

  return {
    cpu,
    cpuGhz,
    cpuTemp: liveHardware.cpuTemp || 38 + Math.round(cpu * 0.35),
    gpu: liveHardware.gpu,
    gpuTemp: liveHardware.gpuTemp,
    ramUsed: (usedMem / 1073741824).toFixed(1),
    ramTotal: (totalMem / 1073741824).toFixed(1),
    ramPercent,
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
$prevRx = 0
$prevTx = 0
$prevTime = Get-Date
$hasNv = $null -ne (Get-Command nvidia-smi -ErrorAction SilentlyContinue)

while ($true) {
  try {
    $now = Get-Date
    $dt = ($now - $prevTime).TotalSeconds
    if ($dt -le 0.1) { $dt = 2 }

    $stats = Get-NetAdapterStatistics -ErrorAction SilentlyContinue
    $rx = 0
    $tx = 0
    foreach ($s in $stats) {
      $rx += [double]$s.ReceivedBytes
      $tx += [double]$s.SentBytes
    }
    $down = 0
    $up = 0
    if ($prevRx -gt 0 -and $rx -ge $prevRx) { $down = [math]::Round(($rx - $prevRx) / $dt) }
    if ($prevTx -gt 0 -and $tx -ge $prevTx) { $up = [math]::Round(($tx - $prevTx) / $dt) }
    $prevRx = $rx
    $prevTx = $tx
    $prevTime = $now

    $gpu = 0
    $gpuTemp = 42
    if ($hasNv) {
      $nvOut = (& nvidia-smi --query-gpu=utilization.gpu,temperature.gpu --format=csv,noheader,nounits 2>$null | Select-Object -First 1)
      if ($nvOut) {
        $parts = $nvOut.Split(',')
        if ($parts.Length -ge 2) {
          $gpu = [int]($parts[0].Trim())
          $gpuTemp = [int]($parts[1].Trim())
        }
      }
    }

    $batPct = 100
    $batChg = $true
    $bat = Get-CimInstance Win32_Battery -ErrorAction SilentlyContinue | Select-Object -First 1
    if ($bat) {
      $batPct = [int]$bat.EstimatedChargeRemaining
      $batChg = ($bat.BatteryStatus -eq 2 -or $bat.BatteryStatus -eq 6 -or $bat.BatteryStatus -eq 7 -or $bat.BatteryStatus -eq 8)
    }

    $bright = -1
    $brObj = Get-CimInstance -Namespace root/wmi -ClassName WmiMonitorBrightness -ErrorAction SilentlyContinue | Select-Object -First 1
    if ($brObj) { $bright = [int]$brObj.CurrentBrightness }

    $cpuTemp = 0
    $th = Get-CimInstance -Namespace root/wmi -ClassName MSAcpi_ThermalZoneTemperature -ErrorAction SilentlyContinue | Select-Object -First 1
    if ($th -and $th.CurrentTemperature -gt 2732) {
      $cpuTemp = [math]::Round(($th.CurrentTemperature / 10.0) - 273.15)
    }

    $payload = @{
      gpu = $gpu
      gpuTemp = $gpuTemp
      cpuTemp = $cpuTemp
      netDownBps = $down
      netUpBps = $up
      batteryPercent = $batPct
      batteryCharging = $batChg
      brightness = $bright
    } | ConvertTo-Json -Compress
    Write-Output $payload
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
          liveHardware.gpu = typeof data.gpu === 'number' ? data.gpu : liveHardware.gpu;
          liveHardware.gpuTemp = typeof data.gpuTemp === 'number' && data.gpuTemp > 0 ? data.gpuTemp : liveHardware.gpuTemp;
          if (typeof data.cpuTemp === 'number' && data.cpuTemp > 20 && data.cpuTemp < 115) {
            liveHardware.cpuTemp = data.cpuTemp;
          }
          liveHardware.netDownBps = Math.max(0, Number(data.netDownBps) || 0);
          liveHardware.netUpBps = Math.max(0, Number(data.netUpBps) || 0);
          liveHardware.batteryPercent = typeof data.batteryPercent === 'number' ? data.batteryPercent : liveHardware.batteryPercent;
          liveHardware.batteryCharging = Boolean(data.batteryCharging);
          if (typeof data.brightness === 'number' && data.brightness >= 0) {
            liveHardware.brightness = data.brightness;
          }
        } catch {}
      }
    });
    telemetryWorkerProcess.on('exit', () => {
      telemetryWorkerProcess = null;
    });
  } catch {}
}

function setWindowsAudio({ volumePercent = null, mute = null }) {
  const actions = [];
  if (typeof volumePercent === 'number') {
    const scalar = Math.min(1, Math.max(0, volumePercent / 100)).toFixed(3);
    actions.push(`[AuraAudio]::SetVol(${scalar}f)`);
  }
  if (typeof mute === 'boolean') {
    actions.push(`[AuraAudio]::SetMute($${mute ? 'true' : 'false'})`);
  }
  if (actions.length === 0) return;

  const ps = `
Add-Type -TypeDefinition @"
using System;
using System.Runtime.InteropServices;
[Guid("5CDF2C82-841E-4546-9722-0CF74078229A"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface IAudioEndpointVolume {
  int f(); int g(); int h(); int i();
  int SetMasterVolumeLevelScalar(float fLevel, Guid pguidEventContext);
  int j();
  int GetMasterVolumeLevelScalar(out float pfLevel);
  int k(); int l(); int m(); int n();
  int SetMute([MarshalAs(UnmanagedType.Bool)] bool bMute, Guid pguidEventContext);
  int GetMute(out bool pbMute);
}
[Guid("D666063F-1587-4E43-81F1-B948E807363F"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface IMMDevice {
  int Activate(ref Guid id, int clsCtx, int activationParams, out IAudioEndpointVolume aev);
}
[Guid("A95664D2-9614-4F35-A746-DE8DB63617E6"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface IMMDeviceEnumerator {
  int f();
  int GetDefaultAudioEndpoint(int dataFlow, int role, out IMMDevice endpoint);
}
[ComImport, Guid("BCDE0395-E52F-467C-8E3D-C4579291692E")] class MMDeviceEnumeratorComObject {}
public class AuraAudio {
  static IAudioEndpointVolume GetVol() {
    var enumerator = new MMDeviceEnumeratorComObject() as IMMDeviceEnumerator;
    IMMDevice dev;
    enumerator.GetDefaultAudioEndpoint(0, 1, out dev);
    Guid iid = typeof(IAudioEndpointVolume).GUID;
    IAudioEndpointVolume aev;
    dev.Activate(ref iid, 23, 0, out aev);
    return aev;
  }
  public static void SetVol(float v) { GetVol().SetMasterVolumeLevelScalar(v, Guid.Empty); }
  public static void SetMute(bool m) { GetVol().SetMute(m, Guid.Empty); }
}
"@
${actions.join('\n')}
`;
  runPowerShell(ps);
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
          const nextState = { connected: true, items };
          const hash = JSON.stringify(items);

          if (hash !== lastQueueHash || !currentYTMQueue.connected) {
            lastQueueHash = hash;
            currentYTMQueue = nextState;
            if (mainWindow && !mainWindow.isDestroyed()) {
              mainWindow.webContents.send('ytm-queue-data', currentYTMQueue);
            }
          }
        } catch {}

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

  ytmQueueServer.on('error', () => {});
  ytmQueueServer.listen(43821, '127.0.0.1');
}

function fetchITunesCover(title, artist) {
  return new Promise((resolve) => {
    if (!title) return resolve(null);
    const query = encodeURIComponent(`${title} ${artist || ''}`);
    const url = `https://itunes.apple.com/search?term=${query}&media=music&entity=song&limit=1`;

    https.get(url, (res) => {
      let rawData = '';
      res.on('data', (chunk) => { rawData += chunk; });
      res.on('end', () => {
        try {
          const parsed = JSON.parse(rawData);
          if (parsed.results && parsed.results.length > 0) {
            return resolve(parsed.results[0].artworkUrl100.replace('100x100bb', '600x600bb'));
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
  return candidates.find((c) => fs.existsSync(c)) || null;
}

function startNativeMediaBridge() {
  const exePath = findBridgeExecutable();
  const spawnCmd = exePath || 'dotnet';
  const spawnArgs = exePath ? [] : ['run', '--project', path.join(__dirname, 'native', 'aurabar-media-bridge')];

  try {
    mediaBridgeProcess = spawn(spawnCmd, spawnArgs, { stdio: ['pipe', 'pipe', 'inherit'], windowsHide: true });
    mediaBridgeProcess.on('error', () => { mediaBridgeProcess = null; });
  } catch {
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
          const resolvedSource = detectSource(payload.appId, payload.source);
          const hasTrack = Boolean(payload.title);

          let finalCover = payload.thumbnailBase64 || '';
          if (!finalCover && hasTrack) {
            finalCover = (await fetchITunesCover(payload.title, payload.artist)) || '';
          }

          currentMediaState = {
            title: payload.title || '',
            artist: payload.artist || '',
            album: payload.album || '',
            status: payload.isPlaying ? 'Playing' : 'Paused',
            isPlaying: Boolean(payload.isPlaying),
            position: typeof payload.position === 'number' ? payload.position : 0,
            duration: typeof payload.duration === 'number' && payload.duration > 0 ? payload.duration : 0,
            appId: payload.appId || '',
            source: resolvedSource,
            albumCover: finalCover
          };

          if (mainWindow && !mainWindow.isDestroyed()) {
            mainWindow.webContents.send('live-media-data', currentMediaState);
          }
        } catch {}
      }
    });
  }

  mediaBridgeProcess.on('exit', () => { mediaBridgeProcess = null; });
}

function sendBridgeCommand(cmd) {
  if (mediaBridgeProcess && mediaBridgeProcess.stdin && mediaBridgeProcess.stdin.writable) {
    mediaBridgeProcess.stdin.write(`${cmd}\n`);
  } else {
    const vkMap = { toggle: '0xB3', next: '0xB0', prev: '0xB1' };
    const vk = vkMap[cmd];
    if (vk) {
      runPowerShell(`$s='[DllImport("user32.dll")] public static extern void keybd_event(byte b, byte s, uint f, int e);'; $t=Add-Type -MemberDefinition $s -Name MK -PassThru; $t::keybd_event(${vk},0,1,0); $t::keybd_event(${vk},0,3,0);`);
    }
  }
}

function detectImageMime(buf) {
  if (!buf || buf.length < 4) return 'image/jpeg';
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) return 'image/png';
  if (buf[0] === 0x52 && buf[1] === 0x49 && buf[2] === 0x46 && buf[3] === 0x46) return 'image/webp';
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

// ── IPC Handlers ──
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
          const mime = detectImageMime(buf);
          return {
            dataUrl: `data:${mime};base64,${buf.toString('base64')}`,
            path: filePath
          };
        }
      }
    }
  } catch (err) {
    console.error('[AuraBar] Failed to read Windows wallpaper:', err);
  }
  return null;
});

ipcMain.on('ytm-play-queue-index', (_, index) => {
  if (typeof index === 'number' && index >= 0) {
    pendingYTMCommand = { action: 'play-index', index };
  }
});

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

let brightnessTimer = null;
ipcMain.on('set-brightness', (_, percent) => {
  const val = Math.min(100, Math.max(5, Math.round(Number(percent) || 50)));
  liveHardware.brightness = val;
  if (brightnessTimer) clearTimeout(brightnessTimer);
  brightnessTimer = setTimeout(() => {
    runPowerShell(`(Get-WmiObject -Namespace root/WMI -Class WmiMonitorBrightnessMethods).WmiSetBrightness(1, ${val})`);
  }, 60);
});

let volumeTimer = null;
ipcMain.on('set-volume', (_, percent) => {
  const val = Math.min(100, Math.max(0, Math.round(Number(percent) || 0)));
  liveHardware.volume = val;
  if (val > 0) liveHardware.muted = false;
  if (volumeTimer) clearTimeout(volumeTimer);
  volumeTimer = setTimeout(() => {
    setWindowsAudio({ volumePercent: val, mute: val === 0 ? true : false });
  }, 50);
});

ipcMain.on('toggle-mute', (_, muted) => {
  liveHardware.muted = Boolean(muted);
  setWindowsAudio({ mute: liveHardware.muted });
});

ipcMain.on('set-volume-step', (_, dir) => {
  const next = dir === 'up' ? Math.min(100, liveHardware.volume + 4) : Math.max(0, liveHardware.volume - 4);
  liveHardware.volume = next;
  setWindowsAudio({ volumePercent: next });
});

ipcMain.on('set-power-plan', (_, mode) => {
  const guidMap = {
    battery: 'a1841308-3541-4fab-bc81-f71556f20b4a',
    balanced: '381b4222-f694-41f0-9685-ff5bb260df2e',
    performance: '8c5e7fda-e8bf-4a96-9a85-a6e23a8c635c'
  };
  const guid = guidMap[mode];
  if (guid) {
    liveHardware.powerPlan = mode;
    exec(`powercfg /setactive ${guid}`);
  }
});

// ── Profile Macros & Shortcut Execution ──
ipcMain.on('trigger-macro', (_, action) => {
  switch (action) {
    case 'discord-mute':
      runPowerShell(`$ws = New-Object -ComObject WScript.Shell; $ws.SendKeys('^+M')`);
      break;
    case 'discord-deafen':
      runPowerShell(`$ws = New-Object -ComObject WScript.Shell; $ws.SendKeys('^+D')`);
      break;
    case 'git-status':
      exec('start wt cmd /k "git status"');
      break;
    case 'git-pull':
      exec('start wt cmd /k "git pull"');
      break;
    case 'npm-dev':
      exec('start wt cmd /k "npm run dev"');
      break;
    case 'npm-build':
      exec('start wt cmd /k "npm run build"');
      break;
    default:
      break;
  }
});

ipcMain.on('system-action', (_, action) => {
  switch (action) {
    case 'wifi':
      exec('start ms-settings:network-wifi');
      break;
    case 'bluetooth':
      exec('start ms-settings:bluetooth');
      break;
    case 'nightlight':
      exec('start ms-settings:nightlight');
      break;
    case 'focus':
      exec('start ms-settings:quiethours');
      break;
    case 'sound':
      exec('start ms-settings:sound');
      break;
    case 'display':
      exec('start ms-settings:display');
      break;
    case 'taskmgr':
      exec('start taskmgr');
      break;
    case 'lock':
      exec('rundll32.exe user32.dll,LockWorkStation');
      break;
    default:
      break;
  }
});

ipcMain.on('copy-text', (_, text) => {
  if (typeof text === 'string') {
    lastClipText = text;
    clipboard.writeText(text);
  }
});

ipcMain.handle('select-shelf-file', async () => {
  const result = await dialog.showOpenDialog(mainWindow, {
    title: 'Pin File to AuraBar Shelf',
    properties: ['openFile']
  });
  if (!result.canceled && result.filePaths.length > 0) {
    const filePath = result.filePaths[0];
    return {
      path: filePath,
      name: path.basename(filePath),
      ext: path.extname(filePath).replace('.', '').toUpperCase() || 'FILE'
    };
  }
  return null;
});

ipcMain.on('open-file-path', (_, filePath) => {
  if (filePath && fs.existsSync(filePath)) {
    shell.openPath(filePath);
  }
});

ipcMain.on('launch-app-target', (_, appConfig) => {
  const { name, target, url } = appConfig || {};
  const lower = (name || '').toLowerCase().trim();

  if (url && (url.startsWith('http://') || url.startsWith('https://'))) {
    shell.openExternal(url);
    return;
  }

  if (target) {
    if (target.startsWith('http://') || target.startsWith('https://')) {
      shell.openExternal(target);
      return;
    }
    if (fs.existsSync(target)) {
      shell.openPath(target).then((err) => { if (err) exec(`start "" "${target}"`); });
      return;
    }
    exec(`start "" "${target}"`);
    return;
  }

  if (!lower) return;

  if (lower === 'spotify') {
    if (mainWindow && !mainWindow.isDestroyed()) mainWindow.webContents.send('open-spotify-deck');
    return;
  }

  if (lower === 'discord') {
    shell.openExternal('discord:').catch(() => exec('start discord:'));
  } else if (lower === 'brave') {
    const bravePaths = [
      'C:\\Program Files\\BraveSoftware\\Brave-Browser\\Application\\brave.exe',
      'C:\\Program Files (x86)\\BraveSoftware\\Brave-Browser\\Application\\brave.exe',
      path.join(os.homedir(), 'AppData', 'Local', 'BraveSoftware', 'Brave-Browser', 'Application', 'brave.exe')
    ];
    const found = bravePaths.find((p) => fs.existsSync(p));
    if (found) shell.openPath(found);
    else exec('start brave');
  } else if (lower === 'valorant') {
    const riotPath = 'C:\\Riot Games\\Riot Client\\RiotClientServices.exe';
    if (fs.existsSync(riotPath)) exec(`start "" "${riotPath}" --launch-product=valorant --launch-patchline=live`);
    else exec('start valorant:');
  } else if (lower === 'vs code' || lower === 'vscode') {
    exec('code');
  } else if (lower === 'steam') {
    const steamPath = 'C:\\Program Files (x86)\\Steam\\steam.exe';
    if (fs.existsSync(steamPath)) shell.openPath(steamPath);
    else shell.openExternal('steam:').catch(() => exec('start steam:'));
  } else if (lower === 'obs studio' || lower === 'obs' || lower === 'record') {
    const obsPath = 'C:\\Program Files\\obs-studio\\bin\\64bit\\obs64.exe';
    if (fs.existsSync(obsPath)) exec(`start "" /D "C:\\Program Files\\obs-studio\\bin\\64bit" "${obsPath}"`);
    else exec('start obs64.exe');
  } else if (lower === 'terminal') {
    exec('start wt');
  } else if (lower === 'screenshot' || lower === 'snip') {
    exec('start ms-screenclip:');
  } else if (lower === 'settings') {
    exec('start ms-settings:');
  } else {
    exec(`start "" "${name}"`);
  }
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

ipcMain.on('exit-app', () => app.quit());

app.whenReady().then(() => {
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
        clipboardHistory = [
          { id: Date.now(), text: text.slice(0, 240), time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) },
          ...clipboardHistory.filter((item) => item.text !== text.slice(0, 240))
        ].slice(0, 12);
        if (mainWindow && !mainWindow.isDestroyed()) {
          mainWindow.webContents.send('clipboard-history', clipboardHistory);
        }
      }
    } catch {}
  }, 1200);
});

app.on('before-quit', () => {
  if (ytmQueueServer) {
    try { ytmQueueServer.close(); } catch {}
    ytmQueueServer = null;
  }
  if (telemetryWorkerProcess) {
    try { telemetryWorkerProcess.kill(); } catch {}
    telemetryWorkerProcess = null;
  }
  if (activeWindowWorkerProcess) {
    try { activeWindowWorkerProcess.kill(); } catch {}
    activeWindowWorkerProcess = null;
  }
  if (mediaBridgeProcess) {
    sendBridgeCommand('exit');
    try { mediaBridgeProcess.kill(); } catch {}
    mediaBridgeProcess = null;
  }
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});