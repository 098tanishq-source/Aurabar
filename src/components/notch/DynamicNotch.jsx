import React, { useState, useRef, useEffect } from 'react';
import NotchMusicView from './NotchMusicView';
import useLiveWeather from '../../hooks/useLiveWeather';
import {
  MusicIcon,
  GlobeIcon,
  BellIcon,
  BellOffIcon,
  FolderIcon,
  ClipboardIcon,
  GridIcon,
  SlidersIcon,
  AppsIcon,
  PhoneIcon,
  HeadphoneIcon,
  SettingsIcon,
  PaletteIcon,
  PlayIcon,
  PauseIcon,
  SunIcon,
  SpeakerIcon,
  SpeakerOffIcon,
  WifiIcon,
  BluetoothIcon,
  MoonIcon,
  BatteryIcon,
  CameraIcon,
  MicIcon,
  MicOffIcon,
  ChevronDownIcon
} from './NotchIcons';

function formatNetSpeed(bps) {
  const n = Number(bps) || 0;
  if (n >= 1048576) return `${(n / 1048576).toFixed(1)} MB/s`;
  if (n >= 1024) return `${Math.round(n / 1024)} KB/s`;
  return `${Math.round(n)} B/s`;
}

function getISOWeek(date) {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  return Math.ceil(((d - yearStart) / 86400000 + 1) / 7);
}

function Sparkline({ data, color, width = 82, height = 14 }) {
  const safe = data.length > 1 ? data : [10, 10];
  const points = safe
    .map((val, i) => {
      const x = (i / (safe.length - 1)) * width;
      const clamped = Math.min(100, Math.max(0, val));
      const y = height - (clamped / 100) * (height - 2) - 1;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} style={{ overflow: 'visible', flexShrink: 0 }}>
      <polyline fill="none" stroke={color} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" points={points} />
    </svg>
  );
}

function VerticalTouchSlider({ value, onChange, icon, height = 132 }) {
  const trackRef = useRef(null);
  const draggingRef = useRef(false);

  const calcFromY = (clientY) => {
    if (!trackRef.current) return value;
    const rect = trackRef.current.getBoundingClientRect();
    const ratio = 1 - (clientY - rect.top) / rect.height;
    return Math.round(Math.min(100, Math.max(0, ratio * 100)));
  };

  return (
    <div
      ref={trackRef}
      onPointerDown={(e) => {
        e.stopPropagation();
        draggingRef.current = true;
        e.currentTarget.setPointerCapture(e.pointerId);
        onChange(calcFromY(e.clientY));
      }}
      onPointerMove={(e) => {
        if (!draggingRef.current) return;
        onChange(calcFromY(e.clientY));
      }}
      onPointerUp={() => { draggingRef.current = false; }}
      onPointerCancel={() => { draggingRef.current = false; }}
      style={{
        width: '68px',
        height: `${height}px`,
        borderRadius: '20px',
        backgroundColor: '#2c2c2e',
        position: 'relative',
        overflow: 'hidden',
        cursor: 'pointer',
        touchAction: 'none',
        flexShrink: 0,
        boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.08)'
      }}
    >
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 0,
          height: `${Math.min(100, Math.max(0, value))}%`,
          backgroundColor: '#efeee8',
          transition: draggingRef.current ? 'none' : 'height 0.12s ease-out'
        }}
      />
      <div
        style={{
          position: 'absolute',
          top: '10px',
          left: 0,
          right: 0,
          textAlign: 'center',
          fontSize: '12px',
          fontWeight: 700,
          fontVariantNumeric: 'tabular-nums',
          color: value > 82 ? '#1c1c1e' : '#e5e5ea',
          pointerEvents: 'none'
        }}
      >
        {value}%
      </div>
      <div
        style={{
          position: 'absolute',
          bottom: '11px',
          left: 0,
          right: 0,
          display: 'flex',
          justifyContent: 'center',
          pointerEvents: 'none'
        }}
      >
        {icon}
      </div>
    </div>
  );
}

function IslandPet({ type = 'cat', accent = '#f47292', paused = false }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '100%', height: '100%', overflow: 'hidden' }}>
      <div style={{ animation: paused ? 'none' : 'auraPetRoam 8.5s ease-in-out infinite', willChange: 'transform' }}>
        <div style={{ animation: paused ? 'none' : 'auraPetHop 1.05s ease-in-out infinite' }}>
          {type === 'cat' && (
            <svg width="26" height="20" viewBox="0 0 24 20" fill="#f8fafc">
              <polygon points="4,8 6,2 10,6" />
              <polygon points="20,8 18,2 14,6" />
              <rect x="4" y="6" width="16" height="11" rx="5.5" />
              <g style={{ transformOrigin: '12px 11.5px', animation: paused ? 'none' : 'auraPetBlink 4.2s infinite' }}>
                <circle cx="9.5" cy="11.5" r="1.2" fill="#141416" />
                <circle cx="14.5" cy="11.5" r="1.2" fill="#141416" />
              </g>
              <polygon points="11.2,13.5 12.8,13.5 12,14.6" fill={accent} />
            </svg>
          )}
          {type === 'dog' && (
            <svg width="26" height="20" viewBox="0 0 24 20" fill="#e6c39a">
              <ellipse cx="4.5" cy="10.5" rx="2.5" ry="5" fill="#b8895a" />
              <ellipse cx="19.5" cy="10.5" rx="2.5" ry="5" fill="#b8895a" />
              <rect x="5" y="5" width="14" height="12" rx="6" />
              <g style={{ transformOrigin: '12px 10.5px', animation: paused ? 'none' : 'auraPetBlink 3.8s infinite' }}>
                <circle cx="9.5" cy="10.5" r="1.2" fill="#141416" />
                <circle cx="14.5" cy="10.5" r="1.2" fill="#141416" />
              </g>
              <ellipse cx="12" cy="13.2" rx="2" ry="1.3" fill="#141416" />
            </svg>
          )}
          {type === 'bunny' && (
            <svg width="26" height="20" viewBox="0 0 24 20" fill="#f1f5f9">
              <ellipse cx="9" cy="4.5" rx="2" ry="4.5" />
              <ellipse cx="15" cy="4.5" rx="2" ry="4.5" />
              <ellipse cx="9" cy="4.8" rx="0.9" ry="2.8" fill="#fbcfe8" />
              <ellipse cx="15" cy="4.8" rx="0.9" ry="2.8" fill="#fbcfe8" />
              <rect x="5" y="7" width="14" height="11" rx="5.5" />
              <g style={{ transformOrigin: '12px 12px', animation: paused ? 'none' : 'auraPetBlink 4.6s infinite' }}>
                <circle cx="9.5" cy="12" r="1.1" fill="#141416" />
                <circle cx="14.5" cy="12" r="1.1" fill="#141416" />
              </g>
              <circle cx="12" cy="14" r="1" fill={accent} />
            </svg>
          )}
        </div>
      </div>
    </div>
  );
}

export default function DynamicNotch({
  media,
  telemetry,
  islandSettings = {},
  accentColor = '#f47292',
  onUpdateIsland,
  onControl,
  onSeek,
  onLaunchApp,
  onOpenDeck,
  onOpenStudio
}) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [activeTab, setActiveTab] = useState('music');
  const [localAlbumTint, setLocalAlbumTint] = useState(true);
  const [localAutoCollapse, setLocalAutoCollapse] = useState(true);
  const [pillClockNow, setPillClockNow] = useState(() => new Date());
  const notchRef = useRef(null);

  const { weather } = useLiveWeather();

  const useAlbumTint = typeof islandSettings?.dynamicTint === 'boolean' ? islandSettings.dynamicTint : localAlbumTint;
  const setUseAlbumTint = (updater) => {
    const nextVal = typeof updater === 'function' ? updater(useAlbumTint) : Boolean(updater);
    setLocalAlbumTint(nextVal);
    onUpdateIsland?.({ dynamicTint: nextVal });
  };

  const autoCollapse = typeof islandSettings?.tapOutsideCollapse === 'boolean' ? islandSettings.tapOutsideCollapse : localAutoCollapse;
  const setAutoCollapse = (updater) => {
    const nextVal = typeof updater === 'function' ? updater(autoCollapse) : Boolean(updater);
    setLocalAutoCollapse(nextVal);
    onUpdateIsland?.({ tapOutsideCollapse: nextVal });
  };

  const motionMode = islandSettings?.motion || 'fluid';
  const isBatterySaver = motionMode === 'saver';
  const idleDisplay = islandSettings?.idleDisplay || 'island';
  const islandPet = islandSettings?.pet || 'none';
  const restingScale = (islandSettings?.restingSize ?? 100) / 100;
  const openScale = (islandSettings?.openSize ?? 100) / 100;
  const visiblePanels = islandSettings?.visiblePanels || {};
  const motionDur = isBatterySaver ? '0.14s' : motionMode === 'balanced' ? '0.24s' : '0.35s';

  useEffect(() => {
    if (idleDisplay !== 'clock' && !isExpanded) return;
    const intervalMs = isBatterySaver ? 15000 : 1000;
    const id = setInterval(() => setPillClockNow(new Date()), intervalMs);
    return () => clearInterval(id);
  }, [idleDisplay, isExpanded, isBatterySaver]);

  const [ambientRgb, setAmbientRgb] = useState({ r: 108, g: 82, b: 62 });

  const [cpuHist, setCpuHist] = useState([12, 14, 18, 15, 22, 16, 14, 18, 15, 19, 14, 12]);
  const [gpuHist, setGpuHist] = useState([18, 22, 20, 26, 24, 30, 28, 25, 22, 26, 24, 20]);
  const [ramHist, setRamHist] = useState([56, 56, 57, 57, 58, 58, 58, 59, 58, 58, 58, 58]);

  const [focusMinutes, setFocusMinutes] = useState(25);
  const [timerSec, setTimerSec] = useState(25 * 60);
  const [timerRunning, setTimerRunning] = useState(false);

  const [brightness, setBrightness] = useState(90);
  const [volume, setVolume] = useState(100);
  const [wifiOn, setWifiOn] = useState(true);
  const [btOn, setBtOn] = useState(true);
  const [nightLight, setNightLight] = useState(false);
  const [focusMode, setFocusMode] = useState(false);
  const [sysMuted, setSysMuted] = useState(false);
  const [powerPlan, setPowerPlan] = useState('balanced');

  const [isMicMuted, setIsMicMuted] = useState(true);
  const [isCameraOn, setIsCameraOn] = useState(false);
  const [speakerLevel, setSpeakerLevel] = useState(48);
  const [micLevel, setMicLevel] = useState(0);
  const [isTestingMic, setIsTestingMic] = useState(false);
  const [audioOutputs, setAudioOutputs] = useState(['Headphones', 'Speakers (Realtek)']);
  const [audioInputs, setAudioInputs] = useState(['Virtual Mic', 'Microphone Array']);
  const [outIdx, setOutIdx] = useState(0);
  const [inIdx, setInIdx] = useState(0);
  const videoRef = useRef(null);

  const [customSites, setCustomSites] = useState(() => {
    try {
      const saved = localStorage.getItem('aurabar_notch_sites');
      return saved ? JSON.parse(saved) : [];
    } catch { return []; }
  });
  const [isAddingSite, setIsAddingSite] = useState(false);
  const [siteInput, setSiteInput] = useState('');

  const [clipHistory, setClipHistory] = useState([]);
  const [copiedId, setCopiedId] = useState(null);
  const [shelfFiles, setShelfFiles] = useState(() => {
    try {
      const saved = localStorage.getItem('aurabar_shelf_files');
      return saved ? JSON.parse(saved) : [];
    } catch { return []; }
  });
  const [notifications, setNotifications] = useState([
    { id: 1, title: 'AuraBar Ready', desc: 'Touch notch & real-time telemetry connected.', time: 'Now' }
  ]);

  const pushNotif = (title, desc) => {
    const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    setNotifications((prev) => [{ id: Date.now(), title, desc, time }, ...prev].slice(0, 8));
  };

  useEffect(() => {
    if (!telemetry) return;
    if (typeof telemetry.cpu === 'number') {
      setCpuHist((prev) => [...prev.slice(-23), telemetry.cpu]);
    }
    if (typeof telemetry.gpu === 'number') {
      setGpuHist((prev) => [...prev.slice(-23), telemetry.gpu]);
    }
    if (typeof telemetry.ramPercent === 'number') {
      setRamHist((prev) => [...prev.slice(-23), telemetry.ramPercent]);
    }
    if (typeof telemetry.brightness === 'number' && telemetry.brightness >= 0) {
      setBrightness((prev) => (Math.abs(prev - telemetry.brightness) > 2 ? telemetry.brightness : prev));
    }
    if (typeof telemetry.powerPlan === 'string') {
      setPowerPlan(telemetry.powerPlan);
    }
  }, [telemetry]);

  useEffect(() => {
    window.electronAPI?.getClipboardHistory?.().then((list) => {
      if (Array.isArray(list)) setClipHistory(list);
    });
    return window.electronAPI?.onClipboardHistory?.((list) => {
      if (Array.isArray(list)) setClipHistory(list);
    });
  }, []);

  useEffect(() => {
    if (!media?.albumCover) return;
    let alive = true;
    const isDataUri = media.albumCover.startsWith('data:');

    const sampleImage = (useCors) => {
      const img = new Image();
      if (useCors && !isDataUri) img.crossOrigin = 'anonymous';
      img.onload = () => {
        try {
          const c = document.createElement('canvas');
          c.width = 24;
          c.height = 24;
          const ctx = c.getContext('2d');
          ctx.drawImage(img, 0, 0, 24, 24);
          const data = ctx.getImageData(0, 0, 24, 24).data;
          let rSum = 0, gSum = 0, bSum = 0, weightSum = 0;

          for (let i = 0; i < data.length; i += 4) {
            const r = data[i], g = data[i + 1], b = data[i + 2];
            const max = Math.max(r, g, b);
            const min = Math.min(r, g, b);
            const br = (r * 299 + g * 587 + b * 114) / 1000;
            if (br < 22 || br > 240) continue;
            const sat = max > 0 ? (max - min) / max : 0;
            const w = 0.25 + sat * sat * 3.5;
            rSum += r * w;
            gSum += g * w;
            bSum += b * w;
            weightSum += w;
          }

          if (weightSum > 0 && alive) {
            setAmbientRgb({
              r: Math.round(rSum / weightSum),
              g: Math.round(gSum / weightSum),
              b: Math.round(bSum / weightSum)
            });
          }
        } catch {}
      };
      img.onerror = () => {
        if (useCors && !isDataUri && alive) sampleImage(false);
      };
      img.src = media.albumCover;
    };

    sampleImage(true);
    return () => { alive = false; };
  }, [media?.albumCover]);

  useEffect(() => {
    if (!isExpanded || activeTab !== 'calls') return;
    navigator.mediaDevices?.enumerateDevices?.().then((devs) => {
      const outs = devs.filter((d) => d.kind === 'audiooutput' && d.label).map((d) => d.label.replace(/\s*\(.*?\)\s*/g, '').slice(0, 18));
      const ins = devs.filter((d) => d.kind === 'audioinput' && d.label).map((d) => d.label.replace(/\s*\(.*?\)\s*/g, '').slice(0, 18));
      if (outs.length) setAudioOutputs([...new Set(outs)]);
      if (ins.length) setAudioInputs([...new Set(ins)]);
    }).catch(() => {});
  }, [isExpanded, activeTab]);

  useEffect(() => {
    const handleOutside = (e) => {
      if (autoCollapse && isExpanded && notchRef.current && !notchRef.current.contains(e.target)) {
        setIsExpanded(false);
      }
    };
    window.addEventListener('pointerdown', handleOutside);
    return () => window.removeEventListener('pointerdown', handleOutside);
  }, [isExpanded, autoCollapse]);

  useEffect(() => {
    if (!timerRunning) return;
    const id = setInterval(() => {
      setTimerSec((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          playSpeakerTestTone();
          pushNotif('Focus Session Complete', `${focusMinutes} minute focus block finished.`);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [timerRunning, focusMinutes]);

  useEffect(() => {
    let stream = null;
    if (isCameraOn && isExpanded && activeTab === 'calls' && videoRef.current) {
      navigator.mediaDevices
        ?.getUserMedia({ video: true, audio: false })
        .then((s) => {
          stream = s;
          if (videoRef.current) videoRef.current.srcObject = s;
        })
        .catch(() => setIsCameraOn(false));
    }
    return () => {
      if (stream) stream.getTracks().forEach((t) => t.stop());
    };
  }, [isCameraOn, isExpanded, activeTab]);

  useEffect(() => {
    if (!isTestingMic || !isExpanded || activeTab !== 'calls') {
      setMicLevel(0);
      return;
    }
    let stream = null;
    let rafId = null;
    let ctx = null;
    navigator.mediaDevices?.getUserMedia({ audio: true, video: false }).then((s) => {
      stream = s;
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      ctx = new AudioCtx();
      const src = ctx.createMediaStreamSource(s);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      src.connect(analyser);
      const data = new Uint8Array(analyser.frequencyBinCount);
      const sample = () => {
        analyser.getByteTimeDomainData(data);
        let sum = 0;
        for (let i = 0; i < data.length; i++) {
          const v = (data[i] - 128) / 128;
          sum += v * v;
        }
        const rms = Math.sqrt(sum / data.length);
        setMicLevel(Math.min(100, Math.round(rms * 380)));
        rafId = requestAnimationFrame(sample);
      };
      rafId = requestAnimationFrame(sample);
    }).catch(() => setIsTestingMic(false));

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      if (stream) stream.getTracks().forEach((t) => t.stop());
      if (ctx) ctx.close().catch(() => {});
    };
  }, [isTestingMic, isExpanded, activeTab]);

  const playSpeakerTestTone = () => {
    setSpeakerLevel(92);
    setTimeout(() => setSpeakerLevel(64), 180);
    setTimeout(() => setSpeakerLevel(48), 420);
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(523.25, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(783.99, ctx.currentTime + 0.16);
      gain.gain.setValueAtTime(0.16, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.34);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.36);
    } catch {}
  };

  const allNavTabs = [
    { id: 'music', Icon: MusicIcon, label: 'Music' },
    { id: 'web', Icon: GlobeIcon, label: 'Web' },
    { id: 'notifications', Icon: BellIcon, label: 'Notifications' },
    { id: 'shelf', Icon: FolderIcon, label: 'Shelf' },
    { id: 'clipboard', Icon: ClipboardIcon, label: 'Clipboard' },
    { id: 'widgets', Icon: GridIcon, label: 'Widgets & Telemetry' },
    { id: 'controls', Icon: SlidersIcon, label: 'Control Center' },
    { id: 'apps', Icon: AppsIcon, label: 'Apps' },
    { id: 'phone', Icon: PhoneIcon, label: 'Quick Actions' },
    { id: 'calls', Icon: HeadphoneIcon, label: 'Calls' }
  ];
  const navTabs = allNavTabs.filter((t) => visiblePanels[t.id] !== false);

  const isPlaying = Boolean(media?.isPlaying || media?.status === 'Playing');
  const now = new Date();
  const dayNames = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
  const currentDayIdx = now.getDay();
  const currentDateNum = now.getDate();
  const dayShort = now.toLocaleString('en-US', { weekday: 'short' }).toUpperCase();
  const monthShort = now.toLocaleString('en-US', { month: 'short' }).toUpperCase();
  const weekNum = getISOWeek(now);
  const weekStart = new Date(now);
  weekStart.setDate(now.getDate() - currentDayIdx);
  const weekDates = dayNames.map((_, i) => {
    const d = new Date(weekStart);
    d.setDate(weekStart.getDate() + i);
    return d.getDate();
  });

  const formatTimer = (sec) => `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;
  const timerProgress = focusMinutes > 0 ? timerSec / (focusMinutes * 60) : 0;
  const ringCircumference = 2 * Math.PI * 22;

  const isMusicTintActive = isExpanded && activeTab === 'music' && useAlbumTint;
  const { r, g, b } = ambientRgb;
  const shellBg = isMusicTintActive
    ? `radial-gradient(circle at 38% 35%, rgba(${Math.min(255, r + 35)}, ${Math.min(255, g + 25)}, ${Math.min(255, b + 15)}, 0.72) 0%, rgba(${Math.round(r * 0.45)}, ${Math.round(g * 0.4)}, ${Math.round(b * 0.35)}, var(--aura-notch-opacity, 0.92)) 55%, rgba(16, 14, 14, var(--aura-notch-opacity, 0.94)) 100%)`
    : 'linear-gradient(180deg, rgba(24, 24, 28, var(--aura-notch-opacity, 0.92)) 0%, rgba(14, 14, 18, var(--aura-notch-opacity, 0.96)) 100%)';

  const earFill = isMusicTintActive
    ? `rgba(${Math.round(r * 0.5)}, ${Math.round(g * 0.45)}, ${Math.round(b * 0.4)}, var(--aura-notch-opacity, 0.92))`
    : 'rgba(24, 24, 28, var(--aura-notch-opacity, 0.92))';

  const accentCream = useAlbumTint
    ? `rgb(${Math.min(255, Math.round(r * 0.45 + 165))}, ${Math.min(255, Math.round(g * 0.45 + 150))}, ${Math.min(255, Math.round(b * 0.45 + 135))})`
    : '#e5e5ea';

  const handleAddSite = (e) => {
    e.preventDefault();
    const raw = siteInput.trim();
    if (!raw) return;
    const url = raw.startsWith('http://') || raw.startsWith('https://') ? raw : `https://${raw}`;
    const domain = raw.replace(/^https?:\/\//, '').split('/')[0];
    const name = domain.replace(/^www\./, '').split('.')[0];
    const next = [...customSites, { name: name.charAt(0).toUpperCase() + name.slice(1), domain, url }].slice(0, 5);
    setCustomSites(next);
    try { localStorage.setItem('aurabar_notch_sites', JSON.stringify(next)); } catch {}
    setSiteInput('');
    setIsAddingSite(false);
  };

  const handlePinFile = async () => {
    const picked = await window.electronAPI?.selectShelfFile?.();
    if (picked?.path) {
      const next = [picked, ...shelfFiles.filter((f) => f.path !== picked.path)].slice(0, 6);
      setShelfFiles(next);
      try { localStorage.setItem('aurabar_shelf_files', JSON.stringify(next)); } catch {}
    }
  };

  return (
    <>
      <style>{`
        .aurabar-notch-shell,
        .aurabar-notch-shell * {
          -webkit-app-region: no-drag !important;
          app-region: no-drag !important;
          box-sizing: border-box;
        }
        .notch-tab-btn {
          width: 32px;
          height: 30px;
          border: none;
          background: transparent;
          display: flex;
          align-items: center;
          justify-content: center;
          position: relative;
          cursor: pointer;
          padding: 0;
          touch-action: manipulation;
          transition: transform 0.12s ease;
        }
        .notch-tab-btn:active { transform: scale(0.86); }
        .notch-tile {
          transition: transform 0.12s ease, background-color 0.18s ease;
          touch-action: manipulation;
        }
        .notch-tile:active { transform: scale(0.95); }
        @keyframes miniPillBar1 { 0%, 100% { height: 4px; } 50% { height: 13px; } }
        @keyframes miniPillBar2 { 0%, 100% { height: 12px; } 50% { height: 5px; } }
        @keyframes miniPillBar3 { 0%, 100% { height: 6px; } 50% { height: 14px; } }
        @keyframes auraPetRoam { 0%, 100% { transform: translateX(-38px); } 50% { transform: translateX(38px); } }
        @keyframes auraPetHop { 0%, 100% { transform: translateY(0px); } 50% { transform: translateY(-2.5px); } }
        @keyframes auraPetBlink { 0%, 92%, 100% { transform: scaleY(1); } 96% { transform: scaleY(0.1); } }
      `}</style>

      <div
        ref={notchRef}
        className="aurabar-notch-shell"
        style={{
          position: 'fixed',
          top: 0,
          left: '50%',
          transform: `translate3d(-50%, 0, 0) scale(${isExpanded ? openScale : restingScale})`,
          transformOrigin: 'top center',
          transition: `transform ${motionDur} cubic-bezier(0.22, 1, 0.36, 1)`,
          willChange: 'transform',
          zIndex: 99999,
          pointerEvents: 'auto',
          userSelect: 'none',
          fontFamily: "-apple-system, BlinkMacSystemFont, 'SF Pro Display', 'SF Pro Text', sans-serif"
        }}
      >
        <svg
          width="18"
          height="18"
          viewBox="0 0 18 18"
          style={{ position: 'absolute', top: 0, left: '-17px', pointerEvents: 'none', zIndex: 2 }}
        >
          <path d="M0,0 L18,0 L18,18 C18,8 10,0 0,0 Z" fill={earFill} />
        </svg>
        <svg
          width="18"
          height="18"
          viewBox="0 0 18 18"
          style={{ position: 'absolute', top: 0, right: '-17px', pointerEvents: 'none', zIndex: 2 }}
        >
          <path d="M18,0 L0,0 L0,18 C0,8 8,0 18,0 Z" fill={earFill} />
        </svg>

        <div
          onClick={() => {
            if (!isExpanded) setIsExpanded(true);
          }}
          style={{
            width: isExpanded ? '548px' : '286px',
            height: isExpanded ? '234px' : '36px',
            background: shellBg,
            backdropFilter: 'blur(var(--aura-notch-blur, 42px)) saturate(200%)',
            WebkitBackdropFilter: 'blur(var(--aura-notch-blur, 42px)) saturate(200%)',
            borderRadius: isExpanded ? '0 0 28px 28px' : '0 0 18px 18px',
            borderLeft: '1px solid rgba(var(--aura-accent-rgb, 255, 255, 255), 0.22)',
            borderRight: '1px solid rgba(var(--aura-accent-rgb, 255, 255, 255), 0.22)',
            borderBottom: '1px solid rgba(var(--aura-accent-rgb, 255, 255, 255), 0.26)',
            boxShadow: isExpanded
              ? '0 24px 64px rgba(0, 0, 0, 0.85), 0 0 36px var(--aura-accent-glow, rgba(244, 114, 146, 0.35))'
              : '0 8px 24px rgba(0, 0, 0, 0.72), 0 0 18px var(--aura-accent-glow, rgba(244, 114, 146, 0.25))',
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
            transition: `width ${motionDur} cubic-bezier(0.22, 1, 0.36, 1), height ${motionDur} cubic-bezier(0.22, 1, 0.36, 1), border-radius ${motionDur} cubic-bezier(0.22, 1, 0.36, 1)`,
            cursor: isExpanded ? 'default' : 'pointer',
            position: 'relative'
          }}
        >
          {useAlbumTint && media?.albumCover && (isMusicTintActive || (!isExpanded && isPlaying)) && (
            <>
              <img
                src={media.albumCover}
                alt=""
                style={{
                  position: 'absolute',
                  inset: '-20px',
                  width: 'calc(100% + 40px)',
                  height: 'calc(100% + 40px)',
                  objectFit: 'cover',
                  filter: isExpanded
                    ? 'blur(34px) saturate(195%) brightness(0.62)'
                    : 'blur(18px) saturate(180%) brightness(0.42)',
                  opacity: isExpanded ? 0.92 : 0.72,
                  pointerEvents: 'none',
                  zIndex: 0,
                  transition: 'opacity 0.4s ease'
                }}
              />
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  background: isExpanded
                    ? 'linear-gradient(180deg, rgba(12,12,16,0.28) 0%, rgba(12,12,16,0.18) 45%, rgba(10,10,14,0.62) 100%)'
                    : 'rgba(10,10,14,0.45)',
                  pointerEvents: 'none',
                  zIndex: 1
                }}
              />
            </>
          )}

          {!isExpanded ? (
            <div
              style={{
                position: 'relative',
                zIndex: 2,
                width: '100%',
                height: '100%',
                padding: '0 14px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '10px'
              }}
            >
              {isPlaying ? (
                <>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0, flex: 1 }}>
                    {media?.albumCover ? (
                      <img
                        src={media.albumCover}
                        alt=""
                        style={{ width: '20px', height: '20px', borderRadius: '6px', objectFit: 'cover', flexShrink: 0 }}
                      />
                    ) : (
                      <div style={{ width: '20px', height: '20px', borderRadius: '6px', backgroundColor: 'rgba(255,255,255,0.12)', flexShrink: 0 }} />
                    )}
                    <span style={{ fontSize: '12px', fontWeight: 700, color: '#ffffff', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {media?.title || 'Now Playing'}
                    </span>
                    {media?.artist && (
                      <span style={{ fontSize: '11px', color: 'rgba(255,255,255,0.52)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '80px' }}>
                        {media.artist}
                      </span>
                    )}
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '2.5px', height: '14px', flexShrink: 0 }}>
                    <span style={{ width: '2.5px', borderRadius: '99px', backgroundColor: accentColor, height: isBatterySaver ? '6px' : undefined, animation: isBatterySaver ? 'none' : 'miniPillBar1 0.65s infinite' }} />
                    <span style={{ width: '2.5px', borderRadius: '99px', backgroundColor: accentColor, height: isBatterySaver ? '11px' : undefined, animation: isBatterySaver ? 'none' : 'miniPillBar2 0.8s infinite' }} />
                    <span style={{ width: '2.5px', borderRadius: '99px', backgroundColor: accentColor, height: isBatterySaver ? '7px' : undefined, animation: isBatterySaver ? 'none' : 'miniPillBar3 0.7s infinite' }} />
                  </div>
                </>
              ) : timerRunning ? (
                <div style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '12px', fontWeight: 800, color: '#ffffff', fontVariantNumeric: 'tabular-nums' }}>
                  <span style={{ color: accentColor }}>● Focus</span>
                  <span>{formatTimer(timerSec)}</span>
                </div>
              ) : (idleDisplay === 'pet' && islandPet !== 'none') ? (
                <IslandPet type={islandPet} accent={accentColor} paused={isBatterySaver} />
              ) : idleDisplay === 'clock' ? (
                <div style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '12px', fontWeight: 700, color: '#ffffff', fontVariantNumeric: 'tabular-nums' }}>
                  <span>{pillClockNow.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                  <span style={{ color: 'rgba(255,255,255,0.58)' }}>{dayShort} {currentDateNum} {monthShort}</span>
                </div>
              ) : idleDisplay === 'telemetry' ? (
                <div style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '11px', fontWeight: 700, color: '#ffffff', fontVariantNumeric: 'tabular-nums' }}>
                  <span>CPU <span style={{ color: accentColor }}>{telemetry?.cpu ?? 0}%</span></span>
                  <span>GPU <span style={{ color: '#38bdf8' }}>{telemetry?.gpu ?? 0}%</span></span>
                  <span>RAM <span style={{ color: '#f59e0b' }}>{telemetry?.ramPercent ?? 0}%</span></span>
                </div>
              ) : (
                <div style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <div style={{ width: '44px', height: '4px', borderRadius: '999px', backgroundColor: 'rgba(255, 255, 255, 0.22)' }} />
                </div>
              )}
            </div>
          ) : (
            <div onClick={(e) => e.stopPropagation()} style={{ position: 'relative', zIndex: 2, display: 'flex', flexDirection: 'column', height: '100%' }}>
              <div
                style={{
                  height: '42px',
                  width: '100%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  position: 'relative',
                  padding: '4px 16px 0',
                  flexShrink: 0
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '2px' }}>
                  {navTabs.map(({ id, Icon, label }) => {
                    const active = activeTab === id;
                    return (
                      <button
                        key={id}
                        className="notch-tab-btn"
                        title={label}
                        onClick={() => setActiveTab(id)}
                      >
                        <Icon size={16} color={active ? '#ffffff' : 'rgba(255, 255, 255, 0.44)'} />
                        {active && (
                          <span
                            style={{
                              position: 'absolute',
                              bottom: '1px',
                              width: '3.5px',
                              height: '3.5px',
                              borderRadius: '50%',
                              backgroundColor: accentColor
                            }}
                          />
                        )}
                      </button>
                    );
                  })}

                  <div style={{ width: '1px', height: '14px', backgroundColor: 'rgba(255,255,255,0.18)', margin: '0 4px' }} />

                  <button
                    className="notch-tab-btn"
                    title="Settings"
                    onClick={() => setActiveTab('settings')}
                  >
                    <SettingsIcon size={16} color={activeTab === 'settings' ? '#ffffff' : 'rgba(255, 255, 255, 0.44)'} />
                    {activeTab === 'settings' && (
                      <span
                        style={{
                          position: 'absolute',
                          bottom: '1px',
                          width: '3.5px',
                          height: '3.5px',
                          borderRadius: '50%',
                          backgroundColor: accentColor
                        }}
                      />
                    )}
                  </button>
                </div>

                {activeTab === 'music' && (
                  <button
                    className="notch-tile"
                    onClick={() => setUseAlbumTint((v) => !v)}
                    title={useAlbumTint ? 'Dynamic tint on' : 'Dynamic tint off'}
                    style={{
                      position: 'absolute',
                      right: '18px',
                      top: '7px',
                      width: '32px',
                      height: '32px',
                      borderRadius: '10px',
                      backgroundColor: useAlbumTint ? 'rgba(255, 255, 255, 0.14)' : 'rgba(255, 255, 255, 0.06)',
                      border: '1px solid rgba(255, 255, 255, 0.1)',
                      color: '#ffffff',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center'
                    }}
                  >
                    <PaletteIcon size={16} color="#ffffff" />
                  </button>
                )}
              </div>

              <div style={{ flex: 1, padding: '8px 20px 14px', minHeight: 0, overflow: 'hidden' }}>
                {/* 1. MUSIC TAB */}
                {activeTab === 'music' && (
                  <NotchMusicView
                    media={media}
                    onControl={onControl}
                    onSeek={onSeek}
                    accentTint={accentCream}
                    batterySaver={isBatterySaver}
                    onOpenDeck={() => {
                      setIsExpanded(false);
                      onOpenDeck?.();
                    }}
                  />
                )}

                {/* 2. WEB SHORTCUTS TAB */}
                {activeTab === 'web' && (
                  <div style={{ display: 'flex', flexDirection: 'column', height: '100%', justifyContent: 'space-between' }}>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px' }}>
                      {[
                        {
                          name: 'YT Music',
                          domain: 'music.youtube.com',
                          bg: 'rgba(130, 34, 42, 0.36)',
                          iconBg: '#ff0033',
                          icon: <PlayIcon size={12} color="#ffffff" />
                        },
                        {
                          name: 'YouTube',
                          domain: 'youtube.com',
                          url: 'https://www.youtube.com',
                          bg: 'rgba(120, 32, 36, 0.3)',
                          iconBg: '#ff0000',
                          icon: <PlayIcon size={12} color="#ffffff" />
                        },
                        {
                          name: 'Spotify',
                          domain: 'open.spotify.com',
                          bg: 'rgba(26, 98, 54, 0.38)',
                          iconBg: '#1ed760',
                          icon: <MusicIcon size={13} color="#000000" />
                        },
                        ...customSites.map((s) => ({
                          ...s,
                          bg: 'rgba(255, 255, 255, 0.08)',
                          iconBg: '#0a84ff',
                          icon: <span style={{ fontSize: '12px', fontWeight: 900, color: '#fff' }}>{s.name[0]}</span>
                        }))
                      ].map((site, idx) => (
                        <div
                          key={`${site.name}-${idx}`}
                          className="notch-tile"
                          onClick={() => {
                            setIsExpanded(false);
                            onLaunchApp?.({ name: site.name, url: site.url });
                          }}
                          style={{
                            height: '54px',
                            borderRadius: '14px',
                            backgroundColor: site.bg,
                            border: '1px solid rgba(255, 255, 255, 0.08)',
                            padding: '0 12px',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '10px',
                            cursor: 'pointer'
                          }}
                        >
                          <div
                            style={{
                              width: '30px',
                              height: '30px',
                              borderRadius: '9px',
                              backgroundColor: site.iconBg,
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              flexShrink: 0
                            }}
                          >
                            {site.icon}
                          </div>
                          <div style={{ minWidth: 0 }}>
                            <div style={{ fontSize: '13px', fontWeight: 700, color: '#ffffff', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                              {site.name}
                            </div>
                            <div style={{ fontSize: '10.5px', color: 'rgba(255, 255, 255, 0.55)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                              {site.domain}
                            </div>
                          </div>
                        </div>
                      ))}

                      {!isAddingSite ? (
                        <button
                          className="notch-tile"
                          onClick={() => setIsAddingSite(true)}
                          style={{
                            height: '54px',
                            borderRadius: '14px',
                            backgroundColor: 'rgba(255, 255, 255, 0.03)',
                            border: '1.5px dashed rgba(255, 255, 255, 0.22)',
                            color: 'rgba(255, 255, 255, 0.72)',
                            fontSize: '13px',
                            fontWeight: 600,
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: '6px'
                          }}
                        >
                          <span style={{ fontSize: '16px', lineHeight: 1 }}>+</span> Add a site
                        </button>
                      ) : (
                        <form onSubmit={handleAddSite} style={{ gridColumn: 'span 2', display: 'flex', gap: '6px', height: '54px', alignItems: 'center' }}>
                          <input
                            autoFocus
                            value={siteInput}
                            onChange={(e) => setSiteInput(e.target.value)}
                            placeholder="github.com"
                            style={{
                              flex: 1,
                              height: '40px',
                              borderRadius: '12px',
                              border: '1px solid rgba(255,255,255,0.2)',
                              backgroundColor: 'rgba(255,255,255,0.08)',
                              color: '#fff',
                              padding: '0 12px',
                              fontSize: '12.5px',
                              outline: 'none'
                            }}
                          />
                          <button type="submit" style={{ height: '40px', padding: '0 14px', borderRadius: '12px', border: 'none', backgroundColor: '#efeee8', color: '#000', fontWeight: 800, fontSize: '12px', cursor: 'pointer' }}>
                            Add
                          </button>
                        </form>
                      )}
                    </div>

                    <div style={{ fontSize: '11.5px', color: 'rgba(255, 255, 255, 0.5)', paddingLeft: '2px' }}>
                      Add a site: any page, signed in, one click away.
                    </div>
                  </div>
                )}

                {/* 3. NOTIFICATIONS TAB */}
                {activeTab === 'notifications' && (
                  <div style={{ display: 'flex', flexDirection: 'column', height: '100%', gap: '8px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontSize: '12.5px', fontWeight: 700, color: '#ffffff' }}>Notifications</span>
                      <button
                        onClick={() => setNotifications([])}
                        style={{ background: 'rgba(255,255,255,0.08)', border: 'none', borderRadius: '8px', padding: '4px 10px', color: '#d1d1d6', fontSize: '11px', fontWeight: 600, cursor: 'pointer' }}
                      >
                        Clear all
                      </button>
                    </div>
                    <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                      {notifications.length === 0 ? (
                        <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'rgba(255,255,255,0.4)', fontSize: '12.5px' }}>
                          No new notifications
                        </div>
                      ) : (
                        notifications.map((n) => (
                          <div key={n.id} style={{ backgroundColor: 'rgba(255,255,255,0.06)', borderRadius: '12px', padding: '9px 12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <div style={{ minWidth: 0 }}>
                              <div style={{ fontSize: '12.5px', fontWeight: 700, color: '#ffffff' }}>{n.title}</div>
                              <div style={{ fontSize: '11px', color: 'rgba(255,255,255,0.58)' }}>{n.desc}</div>
                            </div>
                            <span style={{ fontSize: '10.5px', color: 'rgba(255,255,255,0.4)' }}>{n.time}</span>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}

                {/* 4. FILE SHELF TAB */}
                {activeTab === 'shelf' && (
                  <div style={{ display: 'flex', flexDirection: 'column', height: '100%', gap: '10px' }}>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px', flex: 1, alignContent: 'start' }}>
                      {shelfFiles.map((file) => (
                        <div
                          key={file.path}
                          className="notch-tile"
                          onClick={() => window.electronAPI?.openFilePath?.(file.path)}
                          style={{
                            height: '58px',
                            backgroundColor: 'rgba(255,255,255,0.07)',
                            border: '1px solid rgba(255,255,255,0.09)',
                            borderRadius: '14px',
                            padding: '8px 10px',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '8px',
                            cursor: 'pointer'
                          }}
                        >
                          <div style={{ width: '32px', height: '32px', borderRadius: '8px', backgroundColor: 'rgba(10,132,255,0.22)', color: '#60a5fa', fontSize: '9px', fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                            {file.ext}
                          </div>
                          <div style={{ minWidth: 0, flex: 1 }}>
                            <div style={{ fontSize: '11.5px', fontWeight: 700, color: '#fff', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                              {file.name}
                            </div>
                            <div style={{ fontSize: '9.5px', color: 'rgba(255,255,255,0.45)' }}>Tap to open</div>
                          </div>
                        </div>
                      ))}

                      <button
                        className="notch-tile"
                        onClick={handlePinFile}
                        style={{
                          height: '58px',
                          borderRadius: '14px',
                          backgroundColor: 'rgba(255,255,255,0.03)',
                          border: '1.5px dashed rgba(255,255,255,0.22)',
                          color: 'rgba(255,255,255,0.72)',
                          fontSize: '12px',
                          fontWeight: 600,
                          cursor: 'pointer'
                        }}
                      >
                        + Pin file
                      </button>
                    </div>
                    <div style={{ fontSize: '11px', color: 'rgba(255,255,255,0.45)' }}>
                      Quick file tray — tap any pinned file to launch it directly.
                    </div>
                  </div>
                )}

                {/* 5. CLIPBOARD HISTORY TAB */}
                {activeTab === 'clipboard' && (
                  <div style={{ display: 'flex', flexDirection: 'column', height: '100%', gap: '6px' }}>
                    <div style={{ fontSize: '12px', fontWeight: 700, color: 'rgba(255,255,255,0.8)' }}>
                      Clipboard History (tap to copy)
                    </div>
                    <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                      {clipHistory.length === 0 ? (
                        <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'rgba(255,255,255,0.4)', fontSize: '12px' }}>
                          Copy text anywhere on Windows and it will appear here.
                        </div>
                      ) : (
                        clipHistory.map((item) => (
                          <div
                            key={item.id}
                            className="notch-tile"
                            onClick={() => {
                              window.electronAPI?.copyText?.(item.text);
                              setCopiedId(item.id);
                              setTimeout(() => setCopiedId(null), 1200);
                            }}
                            style={{
                              backgroundColor: copiedId === item.id ? 'rgba(48, 209, 88, 0.2)' : 'rgba(255,255,255,0.06)',
                              borderRadius: '11px',
                              padding: '8px 12px',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              gap: '10px',
                              cursor: 'pointer'
                            }}
                          >
                            <span style={{ fontSize: '12px', color: '#f2f2f7', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', flex: 1 }}>
                              {item.text}
                            </span>
                            <span style={{ fontSize: '10px', fontWeight: 700, color: copiedId === item.id ? '#30d158' : 'rgba(255,255,255,0.42)', flexShrink: 0 }}>
                              {copiedId === item.id ? 'Copied' : item.time}
                            </span>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}

                {/* 6. WIDGETS & REAL-TIME TELEMETRY TAB */}
                {activeTab === 'widgets' && (
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gridTemplateRows: '1fr 1fr', gap: '8px', height: '100%' }}>
                    <div
                      style={{
                        backgroundColor: 'rgba(255, 255, 255, 0.06)',
                        borderRadius: '16px',
                        padding: '8px 12px',
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'space-between'
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <span style={{ fontSize: '24px', fontWeight: 800, color: '#ffffff', lineHeight: 1 }}>{currentDateNum}</span>
                          <div style={{ display: 'flex', flexDirection: 'column', lineHeight: 1.05 }}>
                            <span style={{ fontSize: '9px', fontWeight: 700, color: '#e5e5ea' }}>{dayShort}</span>
                            <span style={{ fontSize: '9px', fontWeight: 600, color: 'rgba(255,255,255,0.55)' }}>{monthShort}</span>
                          </div>
                        </div>
                        <span style={{ fontSize: '10px', fontWeight: 600, color: 'rgba(255,255,255,0.52)' }}>Week {weekNum}</span>
                      </div>

                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', textAlign: 'center', alignItems: 'center' }}>
                        {dayNames.map((d, idx) => {
                          const isToday = idx === currentDayIdx;
                          return (
                            <div
                              key={idx}
                              style={{
                                display: 'flex',
                                flexDirection: 'column',
                                alignItems: 'center',
                                padding: '2px 0',
                                borderRadius: '7px',
                                backgroundColor: isToday ? 'rgba(255,255,255,0.16)' : 'transparent',
                                position: 'relative'
                              }}
                            >
                              <span style={{ fontSize: '8.5px', fontWeight: 700, color: isToday ? '#ffffff' : 'rgba(255,255,255,0.45)' }}>{d}</span>
                              <span style={{ fontSize: '10px', fontWeight: isToday ? 800 : 600, color: isToday ? '#ffffff' : 'rgba(255,255,255,0.75)' }}>
                                {weekDates[idx]}
                              </span>
                              {isToday && <span style={{ width: '3px', height: '3px', borderRadius: '50%', backgroundColor: accentColor, marginTop: '1px' }} />}
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    <div
                      style={{
                        backgroundColor: 'rgba(255, 255, 255, 0.06)',
                        borderRadius: '16px',
                        padding: '8px 12px',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '12px'
                      }}
                    >
                      <div style={{ position: 'relative', width: '52px', height: '52px', flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <svg width="52" height="52" viewBox="0 0 52 52" style={{ transform: 'rotate(-90deg)' }}>
                          <circle cx="26" cy="26" r="22" fill="none" stroke="rgba(255,255,255,0.14)" strokeWidth="3.2" />
                          <circle
                            cx="26"
                            cy="26"
                            r="22"
                            fill="none"
                            stroke={timerRunning ? accentColor : 'rgba(255,255,255,0.55)'}
                            strokeWidth="3.2"
                            strokeLinecap="round"
                            strokeDasharray={ringCircumference}
                            strokeDashoffset={ringCircumference * (1 - timerProgress)}
                          />
                        </svg>
                        <span style={{ position: 'absolute', fontSize: '11.5px', fontWeight: 800, color: '#ffffff', fontVariantNumeric: 'tabular-nums' }}>
                          {formatTimer(timerSec)}
                        </span>
                      </div>

                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontSize: '12.5px', fontWeight: 700, color: '#ffffff' }}>Focus timer</div>
                        <div style={{ fontSize: '10px', color: 'rgba(255,255,255,0.52)', marginBottom: '6px' }}>{focusMinutes}+5 min</div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <button
                            className="notch-tile"
                            onClick={() => setTimerRunning((r) => !r)}
                            style={{
                              width: '28px',
                              height: '28px',
                              borderRadius: '50%',
                              backgroundColor: '#efeee8',
                              border: 'none',
                              cursor: 'pointer',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center'
                            }}
                          >
                            {timerRunning ? <PauseIcon size={12} color="#141416" /> : <PlayIcon size={11} color="#141416" />}
                          </button>
                          <button
                            className="notch-tile"
                            onClick={() => {
                              const nextM = Math.max(5, focusMinutes - 5);
                              setFocusMinutes(nextM);
                              setTimerSec(nextM * 60);
                              setTimerRunning(false);
                            }}
                            style={{ width: '26px', height: '26px', borderRadius: '50%', backgroundColor: 'rgba(255,255,255,0.1)', border: 'none', color: '#fff', fontSize: '14px', cursor: 'pointer' }}
                          >
                            −
                          </button>
                          <button
                            className="notch-tile"
                            onClick={() => {
                              const nextM = Math.min(90, focusMinutes + 5);
                              setFocusMinutes(nextM);
                              setTimerSec(nextM * 60);
                              setTimerRunning(false);
                            }}
                            style={{ width: '26px', height: '26px', borderRadius: '50%', backgroundColor: 'rgba(255,255,255,0.1)', border: 'none', color: '#fff', fontSize: '14px', cursor: 'pointer' }}
                          >
                            +
                          </button>
                        </div>
                      </div>
                    </div>

                    <div
                      style={{
                        backgroundColor: 'rgba(255, 255, 255, 0.06)',
                        borderRadius: '16px',
                        padding: '10px 14px',
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'space-between'
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <span style={{ fontSize: '26px', fontWeight: 800, color: '#ffffff', lineHeight: 1 }}>{weather.temp}°</span>
                        {weather.isNight ? <MoonIcon size={20} color="#e5e5ea" /> : <SunIcon size={20} color="#facc15" />}
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '11px' }}>
                        <span style={{ color: 'rgba(255,255,255,0.8)', fontWeight: 600 }}>
                          {weather.label}{weather.isOffline ? ' · Cached' : ''}
                        </span>
                        <span style={{ color: 'rgba(255,255,255,0.52)', fontWeight: 600 }}>H {weather.high}° L {weather.low}°</span>
                      </div>
                    </div>

                    <div
                      style={{
                        backgroundColor: 'rgba(255, 255, 255, 0.06)',
                        borderRadius: '16px',
                        padding: '8px 12px',
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'space-between',
                        fontVariantNumeric: 'tabular-nums'
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '10.5px' }}>
                        <span style={{ width: '28px', fontWeight: 700, color: 'rgba(255,255,255,0.62)' }}>CPU</span>
                        <Sparkline data={cpuHist} color={accentColor} />
                        <span style={{ width: '64px', textAlign: 'right', fontWeight: 700, color: '#ffffff' }}>
                          {telemetry?.cpu ?? 0}% <span style={{ color: 'rgba(255,255,255,0.58)' }}>{telemetry?.cpuTemp ?? 42}°</span>
                        </span>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '10.5px' }}>
                        <span style={{ width: '28px', fontWeight: 700, color: 'rgba(255,255,255,0.62)' }}>GPU</span>
                        <Sparkline data={gpuHist} color="#38bdf8" />
                        <span style={{ width: '64px', textAlign: 'right', fontWeight: 700, color: '#ffffff' }}>
                          {telemetry?.gpu ?? 0}% <span style={{ color: 'rgba(255,255,255,0.58)' }}>{telemetry?.gpuTemp ?? 41}°</span>
                        </span>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '10.5px' }}>
                        <span style={{ width: '28px', fontWeight: 700, color: 'rgba(255,255,255,0.62)' }}>RAM</span>
                        <Sparkline data={ramHist} color="#f59e0b" />
                        <span style={{ width: '64px', textAlign: 'right', fontWeight: 700, color: '#ffffff' }}>
                          {telemetry?.ramPercent ?? 0}%
                        </span>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', fontSize: '10px', fontWeight: 700, color: 'rgba(255,255,255,0.75)' }}>
                        <span>
                          <span style={{ color: '#30d158' }}>↓</span> {formatNetSpeed(telemetry?.netDownBps)}
                        </span>
                        <span>
                          <span style={{ color: '#f47292' }}>↑</span> {formatNetSpeed(telemetry?.netUpBps)}
                        </span>
                      </div>
                    </div>
                  </div>
                )}

                {/* 7. CONTROL CENTER TAB */}
                {activeTab === 'controls' && (
                  <div style={{ display: 'flex', flexDirection: 'column', height: '100%', justifyContent: 'space-between' }}>
                    <div style={{ display: 'flex', gap: '10px', height: '132px' }}>
                      <VerticalTouchSlider
                        value={brightness}
                        onChange={(val) => {
                          setBrightness(val);
                          window.electronAPI?.setBrightness?.(val);
                        }}
                        icon={<SunIcon size={19} color={brightness > 20 ? '#1c1c1e' : '#e5e5ea'} />}
                      />

                      <VerticalTouchSlider
                        value={sysMuted ? 0 : volume}
                        onChange={(val) => {
                          setVolume(val);
                          setSysMuted(val === 0);
                          window.electronAPI?.setVolume?.(val);
                        }}
                        icon={
                          sysMuted ? (
                            <SpeakerOffIcon size={18} color="#e5e5ea" />
                          ) : (
                            <SpeakerIcon size={18} color={volume > 20 ? '#1c1c1e' : '#e5e5ea'} />
                          )
                        }
                      />

                      <div style={{ flex: 1, display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gridTemplateRows: 'repeat(2, 1fr)', gap: '8px' }}>
                        <div
                          className="notch-tile"
                          onClick={() => {
                            setWifiOn((v) => !v);
                            window.electronAPI?.systemAction?.('wifi');
                          }}
                          style={{
                            borderRadius: '16px',
                            backgroundColor: wifiOn ? 'rgba(10, 132, 255, 0.24)' : 'rgba(255,255,255,0.07)',
                            padding: '8px 10px',
                            display: 'flex',
                            flexDirection: 'column',
                            justifyContent: 'space-between',
                            cursor: 'pointer'
                          }}
                        >
                          <div style={{ width: '24px', height: '24px', borderRadius: '50%', backgroundColor: wifiOn ? '#0a84ff' : 'rgba(255,255,255,0.14)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <WifiIcon size={13} color="#ffffff" />
                          </div>
                          <div>
                            <div style={{ fontSize: '11.5px', fontWeight: 700, color: '#ffffff', lineHeight: 1.1 }}>Wi-Fi</div>
                            <div style={{ fontSize: '10px', color: 'rgba(255,255,255,0.58)' }}>{wifiOn ? 'On' : 'Off'}</div>
                          </div>
                        </div>

                        <div
                          className="notch-tile"
                          onClick={() => {
                            setBtOn((v) => !v);
                            window.electronAPI?.systemAction?.('bluetooth');
                          }}
                          style={{
                            borderRadius: '16px',
                            backgroundColor: btOn ? 'rgba(10, 132, 255, 0.24)' : 'rgba(255,255,255,0.07)',
                            padding: '8px 10px',
                            display: 'flex',
                            flexDirection: 'column',
                            justifyContent: 'space-between',
                            cursor: 'pointer'
                          }}
                        >
                          <div style={{ width: '24px', height: '24px', borderRadius: '50%', backgroundColor: btOn ? '#0a84ff' : 'rgba(255,255,255,0.14)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <BluetoothIcon size={13} color="#ffffff" />
                          </div>
                          <div>
                            <div style={{ fontSize: '11.5px', fontWeight: 700, color: '#ffffff', lineHeight: 1.1 }}>Bluetooth</div>
                            <div style={{ fontSize: '10px', color: 'rgba(255,255,255,0.58)' }}>{btOn ? 'On' : 'Off'}</div>
                          </div>
                        </div>

                        <div
                          className="notch-tile"
                          onClick={() => {
                            setNightLight((v) => !v);
                            window.electronAPI?.systemAction?.('nightlight');
                          }}
                          style={{
                            borderRadius: '16px',
                            backgroundColor: nightLight ? 'rgba(255, 159, 10, 0.25)' : 'rgba(255,255,255,0.07)',
                            padding: '8px 10px',
                            display: 'flex',
                            flexDirection: 'column',
                            justifyContent: 'space-between',
                            cursor: 'pointer'
                          }}
                        >
                          <div style={{ width: '24px', height: '24px', borderRadius: '50%', backgroundColor: nightLight ? '#ff9f0a' : 'rgba(255,255,255,0.14)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <MoonIcon size={13} color="#ffffff" />
                          </div>
                          <div>
                            <div style={{ fontSize: '11.5px', fontWeight: 700, color: '#ffffff', lineHeight: 1.1 }}>Night light</div>
                            <div style={{ fontSize: '10px', color: 'rgba(255,255,255,0.58)' }}>{nightLight ? 'On' : 'Off'}</div>
                          </div>
                        </div>

                        <div
                          className="notch-tile"
                          onClick={() => {
                            setFocusMode((v) => !v);
                            window.electronAPI?.systemAction?.('focus');
                          }}
                          style={{
                            borderRadius: '16px',
                            backgroundColor: focusMode ? 'rgba(191, 90, 242, 0.28)' : 'rgba(255,255,255,0.07)',
                            padding: '8px 10px',
                            display: 'flex',
                            flexDirection: 'column',
                            justifyContent: 'space-between',
                            cursor: 'pointer'
                          }}
                        >
                          <div style={{ width: '24px', height: '24px', borderRadius: '50%', backgroundColor: focusMode ? '#bf5af2' : 'rgba(255,255,255,0.14)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <BellOffIcon size={13} color="#ffffff" />
                          </div>
                          <div>
                            <div style={{ fontSize: '11.5px', fontWeight: 700, color: '#ffffff', lineHeight: 1.1 }}>Focus</div>
                            <div style={{ fontSize: '10px', color: 'rgba(255,255,255,0.58)' }}>{focusMode ? 'On' : 'Off'}</div>
                          </div>
                        </div>

                        <div
                          className="notch-tile"
                          onClick={() => {
                            const nextMuted = !sysMuted;
                            setSysMuted(nextMuted);
                            window.electronAPI?.toggleMute?.(nextMuted);
                          }}
                          style={{
                            borderRadius: '16px',
                            backgroundColor: sysMuted ? 'rgba(240, 68, 56, 0.28)' : 'rgba(255,255,255,0.07)',
                            padding: '8px 10px',
                            display: 'flex',
                            flexDirection: 'column',
                            justifyContent: 'space-between',
                            cursor: 'pointer'
                          }}
                        >
                          <div style={{ width: '24px', height: '24px', borderRadius: '50%', backgroundColor: sysMuted ? '#f04438' : 'rgba(255,255,255,0.14)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            {sysMuted ? <SpeakerOffIcon size={13} color="#ffffff" /> : <SpeakerIcon size={13} color="#ffffff" />}
                          </div>
                          <div>
                            <div style={{ fontSize: '11.5px', fontWeight: 700, color: '#ffffff', lineHeight: 1.1 }}>Mute</div>
                            <div style={{ fontSize: '10px', color: 'rgba(255,255,255,0.58)' }}>{sysMuted ? 'Muted' : 'Sound on'}</div>
                          </div>
                        </div>

                        <div
                          style={{
                            borderRadius: '16px',
                            backgroundColor: 'rgba(255,255,255,0.07)',
                            padding: '8px 10px',
                            display: 'flex',
                            flexDirection: 'column',
                            justifyContent: 'space-between'
                          }}
                        >
                          <div style={{ width: '24px', height: '24px', borderRadius: '50%', backgroundColor: 'rgba(48, 209, 88, 0.18)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <BatteryIcon size={14} color="#30d158" />
                          </div>
                          <div>
                            <div style={{ fontSize: '11.5px', fontWeight: 700, color: '#ffffff', lineHeight: 1.1 }}>
                              {telemetry?.batteryPercent ?? 82}%
                            </div>
                            <div style={{ fontSize: '10px', color: 'rgba(255,255,255,0.58)' }}>
                              {telemetry?.batteryCharging ? 'Charging' : 'On battery'}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div
                      style={{
                        height: '34px',
                        borderRadius: '14px',
                        backgroundColor: 'rgba(255, 255, 255, 0.06)',
                        padding: '3px',
                        display: 'grid',
                        gridTemplateColumns: 'repeat(3, 1fr)',
                        gap: '4px'
                      }}
                    >
                      {[
                        { id: 'battery', label: 'Battery' },
                        { id: 'balanced', label: 'Balanced' },
                        { id: 'performance', label: 'Performance' }
                      ].map((mode) => {
                        const active = powerPlan === mode.id;
                        return (
                          <button
                            key={mode.id}
                            className="notch-tile"
                            onClick={() => {
                              setPowerPlan(mode.id);
                              window.electronAPI?.setPowerPlan?.(mode.id);
                              pushNotif('Power Mode', `Switched to ${mode.label}`);
                            }}
                            style={{
                              border: 'none',
                              borderRadius: '11px',
                              backgroundColor: active ? '#efeee8' : 'transparent',
                              color: active ? '#1c1c1e' : 'rgba(255,255,255,0.68)',
                              fontSize: '12px',
                              fontWeight: 700,
                              cursor: 'pointer'
                            }}
                          >
                            {mode.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* 8. QUICK APPS TAB (Editable Apps in Notch) */}
                {activeTab === 'apps' && (
                  <div style={{ display: 'flex', flexDirection: 'column', height: '100%', justifyContent: 'space-between' }}>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px' }}>
                      {[
                        { label: 'Screenshot', name: 'Screenshot' },
                        { label: 'Snip', name: 'Snip' },
                        { label: 'Record (OBS)', name: 'OBS Studio' }
                      ].map((item) => (
                        <button
                          key={item.label}
                          className="notch-tile"
                          onClick={() => onLaunchApp?.({ name: item.name })}
                          style={{
                            height: '42px',
                            borderRadius: '13px',
                            backgroundColor: 'rgba(255,255,255,0.08)',
                            border: '1px solid rgba(255,255,255,0.09)',
                            color: '#ffffff',
                            fontSize: '12px',
                            fontWeight: 700,
                            cursor: 'pointer'
                          }}
                        >
                          {item.label}
                        </button>
                      ))}
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(88px, 1fr))', gap: '8px', overflowY: 'auto', maxHeight: '112px' }}>
                      {(islandSettings?.apps || [
                        { id: 'n-code', name: 'VS Code' },
                        { id: 'n-brave', name: 'Brave' },
                        { id: 'n-discord', name: 'Discord' },
                        { id: 'n-steam', name: 'Steam' },
                        { id: 'n-valorant', name: 'Valorant' }
                      ]).map((appItem) => (
                        <div
                          key={appItem.id || appItem.name}
                          style={{ position: 'relative' }}
                        >
                          <button
                            className="notch-tile"
                            onClick={() => {
                              setIsExpanded(false);
                              onLaunchApp?.({ name: appItem.name, target: appItem.target });
                            }}
                            style={{
                              width: '100%',
                              height: '52px',
                              borderRadius: '13px',
                              backgroundColor: 'rgba(255,255,255,0.06)',
                              border: '1px solid rgba(255,255,255,0.08)',
                              color: '#f2f2f7',
                              fontSize: '11px',
                              fontWeight: 700,
                              cursor: 'pointer',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              padding: '0 6px',
                              textAlign: 'center'
                            }}
                          >
                            {appItem.name}
                          </button>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              const current = islandSettings?.apps || [];
                              onUpdateIsland?.({ apps: current.filter((a) => (a.id || a.name) !== (appItem.id || appItem.name)) });
                            }}
                            title="Remove from notch"
                            style={{
                              position: 'absolute',
                              top: '-4px',
                              right: '-4px',
                              width: '18px',
                              height: '18px',
                              borderRadius: '50%',
                              backgroundColor: '#ef4444',
                              color: '#ffffff',
                              border: 'none',
                              fontSize: '11px',
                              fontWeight: 900,
                              cursor: 'pointer',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center'
                            }}
                          >
                            ×
                          </button>
                        </div>
                      ))}

                      <button
                        className="notch-tile"
                        onClick={async () => {
                          const picked = await window.electronAPI?.selectExecutable?.();
                          if (picked?.fileName) {
                            const current = islandSettings?.apps || [];
                            onUpdateIsland?.({
                              apps: [...current, { id: `notch-${Date.now()}`, name: picked.fileName, target: picked.filePath }]
                            });
                          }
                        }}
                        style={{
                          height: '52px',
                          borderRadius: '13px',
                          backgroundColor: 'rgba(255,255,255,0.03)',
                          border: '1.5px dashed rgba(255,255,255,0.22)',
                          color: '#ffffff',
                          fontSize: '11px',
                          fontWeight: 700,
                          cursor: 'pointer'
                        }}
                      >
                        + Add App
                      </button>
                    </div>
                  </div>
                )}

                {/* 9. PHONE / SYSTEM REMOTE TAB */}
                {activeTab === 'phone' && (
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gridTemplateRows: 'repeat(2, 1fr)', gap: '8px', height: '100%' }}>
                    {[
                      { label: 'Task Manager', sub: 'Processes', act: 'taskmgr' },
                      { label: 'Sound Settings', sub: 'Audio devices', act: 'sound' },
                      { label: 'Display Setup', sub: 'Screens', act: 'display' },
                      { label: 'Terminal', sub: 'Windows WT', launch: 'Terminal' },
                      { label: 'Settings', sub: 'Windows 11', launch: 'Settings' },
                      { label: 'Lock PC', sub: 'Secure screen', act: 'lock' }
                    ].map((tile) => (
                      <button
                        key={tile.label}
                        className="notch-tile"
                        onClick={() => {
                          if (tile.act) window.electronAPI?.systemAction?.(tile.act);
                          else onLaunchApp?.({ name: tile.launch });
                        }}
                        style={{
                          borderRadius: '16px',
                          backgroundColor: 'rgba(255,255,255,0.07)',
                          border: '1px solid rgba(255,255,255,0.08)',
                          padding: '10px 12px',
                          textAlign: 'left',
                          cursor: 'pointer',
                          display: 'flex',
                          flexDirection: 'column',
                          justifyContent: 'space-between'
                        }}
                      >
                        <span style={{ fontSize: '12.5px', fontWeight: 700, color: '#ffffff' }}>{tile.label}</span>
                        <span style={{ fontSize: '10px', color: 'rgba(255,255,255,0.5)' }}>{tile.sub}</span>
                      </button>
                    ))}
                  </div>
                )}

                {/* 10. CALLS / HEADPHONES TAB */}
                {activeTab === 'calls' && (
                  <div style={{ display: 'flex', gap: '18px', height: '100%', alignItems: 'center' }}>
                    <div style={{ width: '176px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '10px', flexShrink: 0 }}>
                      {isCameraOn ? (
                        <>
                          <div
                            style={{
                              width: '174px',
                              height: '104px',
                              borderRadius: '14px',
                              overflow: 'hidden',
                              backgroundColor: '#09090b',
                              border: '1px solid rgba(255,255,255,0.12)'
                            }}
                          >
                            <video ref={videoRef} autoPlay playsInline muted style={{ width: '100%', height: '100%', objectFit: 'cover', transform: 'scaleX(-1)' }} />
                          </div>
                          <button
                            className="notch-tile"
                            onClick={() => setIsMicMuted((m) => !m)}
                            style={{
                              height: '34px',
                              padding: '0 18px',
                              borderRadius: '999px',
                              border: 'none',
                              backgroundColor: isMicMuted ? '#f04438' : '#30d158',
                              color: '#ffffff',
                              fontSize: '13px',
                              fontWeight: 700,
                              cursor: 'pointer',
                              display: 'flex',
                              alignItems: 'center',
                              gap: '6px'
                            }}
                          >
                            {isMicMuted ? <MicOffIcon size={15} color="#ffffff" /> : <MicIcon size={15} color="#ffffff" />}
                            <span>{isMicMuted ? 'Muted' : 'Unmuted'}</span>
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            className="notch-tile"
                            onClick={() => setIsMicMuted((m) => !m)}
                            style={{
                              width: '86px',
                              height: '86px',
                              borderRadius: '50%',
                              border: 'none',
                              backgroundColor: isMicMuted ? '#f04438' : '#30d158',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              cursor: 'pointer',
                              boxShadow: isMicMuted ? '0 8px 26px rgba(240, 68, 56, 0.4)' : '0 8px 26px rgba(48, 209, 88, 0.4)'
                            }}
                          >
                            {isMicMuted ? <MicOffIcon size={34} color="#ffffff" /> : <MicIcon size={34} color="#ffffff" />}
                          </button>
                          <div style={{ textAlign: 'center', lineHeight: 1.3 }}>
                            <div style={{ fontSize: '14px', fontWeight: 700, color: isMicMuted ? '#f04438' : '#30d158' }}>
                              {isMicMuted ? 'Muted' : 'Live Mic'}
                            </div>
                            <div style={{ fontSize: '12px', fontWeight: 600, color: 'rgba(255,255,255,0.52)' }}>
                              {isMicMuted ? 'Click to talk' : 'Click to mute'}
                            </div>
                          </div>
                        </>
                      )}
                    </div>

                    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', height: '100%' }}>
                      <div>
                        <div style={{ fontSize: '17px', fontWeight: 700, color: '#ffffff', lineHeight: 1.2 }}>Ready for calls</div>
                        <div style={{ fontSize: '12px', color: 'rgba(255,255,255,0.55)', marginTop: '2px' }}>
                          Test your mic and speaker before you join.
                        </div>
                      </div>

                      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                        <div
                          style={{
                            height: '38px',
                            borderRadius: '12px',
                            backgroundColor: 'rgba(255,255,255,0.07)',
                            position: 'relative',
                            overflow: 'hidden',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            padding: '0 6px 0 12px'
                          }}
                        >
                          <div
                            style={{
                              position: 'absolute',
                              left: 0,
                              top: 0,
                              bottom: 0,
                              width: `${speakerLevel}%`,
                              backgroundColor: 'rgba(56, 152, 204, 0.34)',
                              borderBottom: '2.5px solid #5ac8fa',
                              transition: 'width 0.2s ease',
                              pointerEvents: 'none'
                            }}
                          />
                          <button
                            onClick={() => setOutIdx((i) => (i + 1) % audioOutputs.length)}
                            style={{ position: 'relative', zIndex: 2, background: 'none', border: 'none', color: '#ffffff', fontSize: '13px', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '7px', cursor: 'pointer', padding: 0 }}
                          >
                            <HeadphoneIcon size={15} color="#e5e5ea" />
                            <span>{audioOutputs[outIdx] || 'Headphones'}</span>
                            <ChevronDownIcon size={12} color="rgba(255,255,255,0.6)" />
                          </button>
                          <button
                            className="notch-tile"
                            onClick={playSpeakerTestTone}
                            style={{ position: 'relative', zIndex: 2, height: '26px', padding: '0 12px', borderRadius: '8px', border: 'none', backgroundColor: 'rgba(255,255,255,0.12)', color: '#ffffff', fontSize: '12px', fontWeight: 700, cursor: 'pointer' }}
                          >
                            Test
                          </button>
                        </div>

                        <div
                          style={{
                            height: '38px',
                            borderRadius: '12px',
                            backgroundColor: 'rgba(255,255,255,0.07)',
                            position: 'relative',
                            overflow: 'hidden',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            padding: '0 6px 0 12px'
                          }}
                        >
                          <div
                            style={{
                              position: 'absolute',
                              left: 0,
                              top: 0,
                              bottom: 0,
                              width: `${micLevel}%`,
                              backgroundColor: 'rgba(48, 209, 88, 0.3)',
                              borderBottom: micLevel > 2 ? '2.5px solid #30d158' : 'none',
                              transition: 'width 0.08s linear',
                              pointerEvents: 'none'
                            }}
                          />
                          <button
                            onClick={() => setInIdx((i) => (i + 1) % audioInputs.length)}
                            style={{ position: 'relative', zIndex: 2, background: 'none', border: 'none', color: '#ffffff', fontSize: '13px', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '7px', cursor: 'pointer', padding: 0 }}
                          >
                            {isMicMuted ? <MicOffIcon size={15} color="rgba(255,255,255,0.75)" /> : <MicIcon size={15} color="#30d158" />}
                            <span>{audioInputs[inIdx] || 'Virtual Mic'}</span>
                            <ChevronDownIcon size={12} color="rgba(255,255,255,0.6)" />
                          </button>
                          <button
                            className="notch-tile"
                            onClick={() => setIsTestingMic((t) => !t)}
                            style={{ position: 'relative', zIndex: 2, height: '26px', padding: '0 12px', borderRadius: '8px', border: 'none', backgroundColor: isTestingMic ? '#30d158' : 'rgba(255,255,255,0.12)', color: isTestingMic ? '#000' : '#ffffff', fontSize: '12px', fontWeight: 700, cursor: 'pointer' }}
                          >
                            {isTestingMic ? 'Stop' : 'Test'}
                          </button>
                        </div>

                        <button
                          className="notch-tile"
                          onClick={() => setIsCameraOn((c) => !c)}
                          style={{
                            alignSelf: 'flex-start',
                            height: '36px',
                            padding: '0 16px',
                            borderRadius: '999px',
                            border: 'none',
                            backgroundColor: isCameraOn ? '#efeee8' : 'rgba(255,255,255,0.12)',
                            color: isCameraOn ? '#1c1c1e' : '#ffffff',
                            fontSize: '13px',
                            fontWeight: 700,
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '8px'
                          }}
                        >
                          <CameraIcon size={15} color={isCameraOn ? '#1c1c1e' : '#ffffff'} />
                          <span>{isCameraOn ? 'Camera on' : 'Check camera'}</span>
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {/* 11. SETTINGS TAB */}
                {activeTab === 'settings' && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', height: '100%', justifyContent: 'space-between' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.06)', borderRadius: '13px', padding: '10px 14px' }}>
                        <div>
                          <div style={{ fontSize: '12.5px', fontWeight: 700, color: '#fff' }}>Dynamic Album Cover Tint</div>
                          <div style={{ fontSize: '10.5px', color: 'rgba(255,255,255,0.5)' }}>Warm ambient backdrop behind Music notch</div>
                        </div>
                        <button
                          className="notch-tile"
                          onClick={() => setUseAlbumTint((v) => !v)}
                          style={{ padding: '5px 14px', borderRadius: '999px', border: 'none', backgroundColor: useAlbumTint ? '#30d158' : 'rgba(255,255,255,0.14)', color: useAlbumTint ? '#000' : '#fff', fontWeight: 800, fontSize: '11px', cursor: 'pointer' }}
                        >
                          {useAlbumTint ? 'ON' : 'OFF'}
                        </button>
                      </div>

                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.06)', borderRadius: '13px', padding: '10px 14px' }}>
                        <div>
                          <div style={{ fontSize: '12.5px', fontWeight: 700, color: '#fff' }}>Tap Outside to Collapse</div>
                          <div style={{ fontSize: '10.5px', color: 'rgba(255,255,255,0.5)' }}>Automatically closes notch when tapping dashboard</div>
                        </div>
                        <button
                          className="notch-tile"
                          onClick={() => setAutoCollapse((v) => !v)}
                          style={{ padding: '5px 14px', borderRadius: '999px', border: 'none', backgroundColor: autoCollapse ? '#30d158' : 'rgba(255,255,255,0.14)', color: autoCollapse ? '#000' : '#fff', fontWeight: 800, fontSize: '11px', cursor: 'pointer' }}
                        >
                          {autoCollapse ? 'ON' : 'OFF'}
                        </button>
                      </div>
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                      <div style={{ display: 'flex', gap: '8px' }}>
                        <button
                          className="notch-tile"
                          onClick={() => {
                            setIsExpanded(false);
                            onOpenStudio?.('island');
                          }}
                          style={{ padding: '7px 14px', borderRadius: '10px', border: 'none', backgroundColor: '#efeee8', color: '#141416', fontWeight: 800, fontSize: '11.5px', cursor: 'pointer' }}
                        >
                          Open AuraBar Studio
                        </button>
                        <button
                          className="notch-tile"
                          onClick={() => setIsExpanded(false)}
                          style={{ padding: '7px 14px', borderRadius: '10px', border: 'none', backgroundColor: 'rgba(255,255,255,0.12)', color: '#fff', fontWeight: 700, fontSize: '11.5px', cursor: 'pointer' }}
                        >
                          Collapse
                        </button>
                      </div>
                      <button
                        className="notch-tile"
                        onClick={() => window.electronAPI?.exitApp?.()}
                        style={{ padding: '7px 16px', borderRadius: '10px', border: 'none', backgroundColor: 'rgba(240,68,56,0.25)', color: '#ff6961', fontWeight: 700, fontSize: '11.5px', cursor: 'pointer' }}
                      >
                        Quit AuraBar
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
}