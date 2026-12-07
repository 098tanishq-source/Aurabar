import { useState, useEffect, useCallback } from 'react';

const STORAGE_KEY = 'aurabar_studio_settings_v2';
const FALLBACK_WALLPAPER = 'https://images.unsplash.com/photo-1635863138275-d9b33299680b?w=1920';

export const NOTCH_PANELS = [
  { id: 'music', label: 'Music' },
  { id: 'web', label: 'Web' },
  { id: 'notifications', label: 'Alerts' },
  { id: 'shelf', label: 'Shelf' },
  { id: 'clipboard', label: 'Clipboard' },
  { id: 'widgets', label: 'Telemetry' },
  { id: 'controls', label: 'Controls' },
  { id: 'apps', label: 'Apps' },
  { id: 'phone', label: 'System' },
  { id: 'calls', label: 'Calls' },
  { id: 'settings', label: 'Settings' }
];

export const CLOCK_STYLES = [
  { id: 'classic', label: 'Digital Sweep' },
  { id: 'mond', label: 'Mond' },
  { id: 'sweeping', label: 'Analog' },
  { id: 'minimal', label: 'Minimal' },
  { id: 'tall', label: 'Tall Lock' },
  { id: 'glass', label: 'Liquid Glass' }
];

export const SURFACE_STYLES = [
  { id: 'liquid', label: 'Liquid Glass' },
  { id: 'dark', label: 'Dark Frosted' },
  { id: 'oled', label: 'Pure OLED' },
  { id: 'minimal', label: 'Minimal' }
];

export const CORNER_RADII = {
  sharp: '14px',
  rounded: '22px',
  squircle: '30px',
  pill: '38px'
};

export const LAYOUT_PRESETS = [
  { id: 'balanced', label: 'Balanced', desc: 'Clock, Photo, Weather, Calendar, Media' },
  { id: 'focus', label: 'Focus', desc: 'Mond Clock, Study Timer, Schedule' },
  { id: 'media', label: 'Media', desc: 'Media Card, Clock, Weather' },
  { id: 'telemetry', label: 'Stats', desc: '4-Ring Telemetry, Clock, Weather, Media' },
  { id: 'minimal', label: 'Minimal', desc: 'Mond Clock only on clean wallpaper' }
];

export const WIDGET_CATALOG = [
  {
    type: 'clock',
    label: 'Clock',
    desc: '6 faces • Mond + 60fps sweep',
    baseWidth: 150,
    baseHeight: 150,
    defaultPos: { x: 26, y: 46 }
  },
  {
    type: 'photo',
    label: 'Photo Frame',
    desc: 'Pinned custom image',
    baseWidth: 148,
    baseHeight: 148,
    defaultPos: { x: 192, y: 46 }
  },
  {
    type: 'weather',
    label: 'Weather',
    desc: 'Animated live Delhi forecast',
    baseWidth: 308,
    baseHeight: 148,
    defaultPos: { x: 26, y: 214 }
  },
  {
    type: 'calendar',
    label: 'Calendar',
    desc: 'Monthly liquid-glass grid',
    baseWidth: 314,
    baseHeight: 148,
    defaultPos: { x: 1580, y: 46 }
  },
  {
    type: 'media',
    label: 'Media Card',
    desc: 'Live YT Music / Spotify',
    baseWidth: 314,
    baseHeight: 148,
    defaultPos: { x: 1580, y: 214 }
  },
  {
    type: 'telemetry',
    label: '4-Ring Stats',
    desc: 'CPU • GPU • RAM • Bat/Temp',
    baseWidth: 154,
    baseHeight: 148,
    defaultPos: { x: 1408, y: 46 }
  },
  {
    type: 'study',
    label: 'Study Timer',
    desc: '25:00 focus + presets',
    baseWidth: 164,
    baseHeight: 148,
    defaultPos: { x: 1398, y: 214 }
  },
  {
    type: 'agenda',
    label: 'Schedule',
    desc: 'Today & Tomorrow timeline',
    baseWidth: 276,
    baseHeight: 148,
    defaultPos: { x: 356, y: 214 }
  }
];

export const DEFAULT_DOCK_APPS = [
  { id: 'app-vscode', name: 'VS Code', key: 'vscode', profileKey: 'coding' },
  { id: 'app-spotify', name: 'Spotify', key: 'spotify', profileKey: 'media' },
  { id: 'app-ytmusic', name: 'YT Music', key: 'ytmusic', profileKey: 'media' },
  { id: 'app-valo', name: 'Valorant', key: 'valo', profileKey: 'gaming' },
  { id: 'app-discord', name: 'Discord', key: 'discord' },
  { id: 'app-brave', name: 'Brave', key: 'brave', profileKey: 'media' },
  { id: 'app-obs', name: 'OBS Studio', key: 'obs', profileKey: 'gaming' },
  { id: 'app-steam', name: 'Steam', key: 'steam', profileKey: 'gaming' }
];

export const DEFAULT_NOTCH_APPS = [
  { id: 'n-code', name: 'VS Code' },
  { id: 'n-brave', name: 'Brave' },
  { id: 'n-discord', name: 'Discord' },
  { id: 'n-steam', name: 'Steam' },
  { id: 'n-valorant', name: 'Valorant' },
  { id: 'n-terminal', name: 'Terminal' }
];

function hexToRgbTriplet(hex = '#f47292') {
  const clean = hex.replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return '244, 114, 146';
  return `${(num >> 16) & 255}, ${(num >> 8) & 255}, ${num & 255}`;
}

function getLegacyValue(key, fallback) {
  try {
    const val = localStorage.getItem(key);
    return val !== null ? val : fallback;
  } catch {
    return fallback;
  }
}

export function createWidgetItem(type, overrides = {}) {
  const meta = WIDGET_CATALOG.find((item) => item.type === type) || WIDGET_CATALOG[0];
  return {
    id: `${type}-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
    type: meta.type,
    x: meta.defaultPos.x,
    y: meta.defaultPos.y,
    sizePreset: 'M',
    scale: 100,
    surface: 'liquid',
    opacity: 84,
    blur: 30,
    accentColor: '#f47292',
    textColor: '#ffffff',
    clockStyle: 'classic',
    clock24h: true,
    showDateBadge: true,
    photoUrl: type === 'photo' ? getLegacyValue('aurabar_widget_card_img', '') : '',
    ...overrides
  };
}

export function buildDefaultWidgets() {
  return [
    createWidgetItem('clock', {
      id: 'w-clock-default',
      x: 26,
      y: 46,
      surface: 'liquid',
      clockStyle: 'classic',
      accentColor: '#ff3b30',
      textColor: '#ffffff'
    }),
    createWidgetItem('photo', {
      id: 'w-photo-default',
      x: 192,
      y: 46,
      surface: 'liquid',
      photoUrl: getLegacyValue('aurabar_widget_card_img', '')
    }),
    createWidgetItem('weather', {
      id: 'w-weather-default',
      x: 26,
      y: 214,
      surface: 'liquid'
    }),
    createWidgetItem('calendar', {
      id: 'w-calendar-default',
      x: 1580,
      y: 46,
      surface: 'liquid',
      accentColor: '#ff453a'
    }),
    createWidgetItem('media', {
      id: 'w-media-default',
      x: 1580,
      y: 214,
      surface: 'dark'
    })
  ];
}

export function buildPresetWidgets(presetId) {
  if (presetId === 'focus' || presetId === 'coding') {
    return [
      createWidgetItem('clock', { id: 'w-focus-clock', x: 28, y: 48, clockStyle: 'mond', surface: 'minimal' }),
      createWidgetItem('study', { id: 'w-focus-study', x: 1410, y: 48, surface: 'liquid' }),
      createWidgetItem('agenda', { id: 'w-focus-agenda', x: 1596, y: 48, surface: 'dark' })
    ];
  }
  if (presetId === 'media') {
    return [
      createWidgetItem('clock', { id: 'w-media-clock', x: 28, y: 48, clockStyle: 'classic', surface: 'liquid' }),
      createWidgetItem('weather', { id: 'w-media-weather', x: 28, y: 214, surface: 'liquid' }),
      createWidgetItem('media', { id: 'w-media-card', x: 1580, y: 128, scale: 112, sizePreset: 'L', surface: 'dark' })
    ];
  }
  if (presetId === 'telemetry' || presetId === 'gaming') {
    return [
      createWidgetItem('clock', { id: 'w-stat-clock', x: 28, y: 48, clockStyle: 'glass', surface: 'oled' }),
      createWidgetItem('telemetry', { id: 'w-stat-rings', x: 226, y: 48, surface: 'oled' }),
      createWidgetItem('media', { id: 'w-stat-media', x: 1580, y: 214, surface: 'oled' })
    ];
  }
  if (presetId === 'minimal') {
    return [
      createWidgetItem('clock', { id: 'w-min-clock', x: 816, y: 126, clockStyle: 'mond', surface: 'minimal', scale: 115 })
    ];
  }
  return buildDefaultWidgets();
}

const DEFAULT_VISIBLE_PANELS = NOTCH_PANELS.reduce((acc, p) => {
  acc[p.id] = true;
  return acc;
}, {});

export function buildDefaultSettings() {
  return {
    profileLock: 'auto', // 'auto' | 'coding' | 'gaming' | 'media' | 'default'
    widgets: buildDefaultWidgets(),
    island: {
      idleDisplay: 'island',
      pet: 'none',
      restingSize: 100,
      openSize: 100,
      motion: 'fluid',
      dynamicTint: true,
      tapOutsideCollapse: true,
      visiblePanels: { ...DEFAULT_VISIBLE_PANELS },
      apps: DEFAULT_NOTCH_APPS
    },
    dock: {
      style: 'liquid',
      scale: 100,
      opacity: 84,
      blur: 36,
      spacing: 'normal',
      magnify: true,
      showDots: true,
      apps: DEFAULT_DOCK_APPS
    },
    theme: {
      accentColor: '#f47292',
      accentGlow: 55,
      notchOpacity: 92,
      notchBlur: 42,
      cornerRadius: 'squircle',
      globalBlur: 30,
      oledHighContrast: false,
      activePreset: 'balanced'
    },
    wallpaper: {
      source: 'windows',
      url: FALLBACK_WALLPAPER,
      posX: 50,
      posY: 50,
      zoom: 100,
      brightness: 100,
      blur: 0
    }
  };
}

function mergeSettings(raw) {
  const defaults = buildDefaultSettings();
  if (!raw || typeof raw !== 'object') return defaults;

  const incomingWall = raw.wallpaper || {};
  const isOldFallback = !incomingWall.source && (!incomingWall.url || incomingWall.url === FALLBACK_WALLPAPER);

  return {
    profileLock: raw.profileLock || 'auto',
    widgets: Array.isArray(raw.widgets) ? raw.widgets : defaults.widgets,
    island: {
      ...defaults.island,
      ...(raw.island || {}),
      apps: Array.isArray(raw.island?.apps) ? raw.island.apps : DEFAULT_NOTCH_APPS,
      visiblePanels: {
        ...DEFAULT_VISIBLE_PANELS,
        ...(raw.island?.visiblePanels || {}),
        settings: true
      }
    },
    dock: {
      ...defaults.dock,
      ...(raw.dock || {}),
      apps: Array.isArray(raw.dock?.apps) ? raw.dock.apps : DEFAULT_DOCK_APPS
    },
    theme: {
      ...defaults.theme,
      ...(raw.theme || {})
    },
    wallpaper: {
      ...defaults.wallpaper,
      ...incomingWall,
      source: isOldFallback ? 'windows' : (incomingWall.source || 'custom')
    }
  };
}

export default function useAuraSettings() {
  const [settings, setSettings] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? mergeSettings(JSON.parse(saved)) : buildDefaultSettings();
    } catch {
      return buildDefaultSettings();
    }
  });

  useEffect(() => {
    if (settings.wallpaper.source !== 'windows') return;
    let alive = true;
    window.electronAPI?.getWindowsWallpaper?.().then((res) => {
      if (alive && res?.dataUrl) {
        setSettings((prev) => {
          if (prev.wallpaper.source !== 'windows' || prev.wallpaper.url === res.dataUrl) return prev;
          return {
            ...prev,
            wallpaper: { ...prev.wallpaper, url: res.dataUrl }
          };
        });
      }
    }).catch(() => {});
    return () => { alive = false; };
  }, [settings.wallpaper.source]);

  useEffect(() => {
    try {
      const toSave = settings.wallpaper.source === 'windows'
        ? { ...settings, wallpaper: { ...settings.wallpaper, url: FALLBACK_WALLPAPER } }
        : settings;
      localStorage.setItem(STORAGE_KEY, JSON.stringify(toSave));
    } catch {}
  }, [settings]);

  useEffect(() => {
    const root = document.documentElement;
    const {
      accentColor = '#f47292',
      accentGlow = 55,
      notchOpacity = 92,
      notchBlur = 42,
      cornerRadius = 'squircle',
      globalBlur = 30,
      oledHighContrast = false
    } = settings.theme;

    const rgb = hexToRgbTriplet(accentColor);
    const glowAlpha = ((accentGlow ?? 55) / 100).toFixed(2);
    const notchAlpha = Math.min(1, Math.max(0.35, (notchOpacity ?? 92) / 100)).toFixed(2);

    root.style.setProperty('--aura-accent', accentColor);
    root.style.setProperty('--aura-accent-rgb', rgb);
    root.style.setProperty('--aura-accent-glow', `rgba(${rgb}, ${glowAlpha})`);
    root.style.setProperty('--aura-notch-opacity', notchAlpha);
    root.style.setProperty('--aura-notch-blur', `${notchBlur ?? 42}px`);
    root.style.setProperty('--aura-radius', CORNER_RADII[cornerRadius] || '30px');
    root.style.setProperty('--aura-blur', `${globalBlur ?? 30}px`);
    document.body.classList.toggle('aura-oled', Boolean(oledHighContrast));
  }, [settings.theme]);

  const setProfileLock = useCallback((lock) => {
    setSettings((prev) => ({ ...prev, profileLock: lock }));
  }, []);

  // ── Dock Apps Management ──
  const addDockApp = useCallback((appItem) => {
    setSettings((prev) => {
      const existing = prev.dock?.apps || DEFAULT_DOCK_APPS;
      const cleanName = appItem.name || 'App';
      const key = (appItem.key || cleanName.toLowerCase().replace(/\s+/g, '')).replace(/[^a-z0-9]/g, '');
      const newEntry = {
        id: `dock-${Date.now()}`,
        name: cleanName,
        target: appItem.target || '',
        key,
        profileKey: appItem.profileKey || 'default'
      };
      return {
        ...prev,
        dock: { ...prev.dock, apps: [...existing, newEntry] }
      };
    });
  }, []);

  const removeDockApp = useCallback((id) => {
    setSettings((prev) => ({
      ...prev,
      dock: {
        ...prev.dock,
        apps: (prev.dock?.apps || DEFAULT_DOCK_APPS).filter((a) => a.id !== id)
      }
    }));
  }, []);

  // ── Notch Apps Management ──
  const addNotchApp = useCallback((appItem) => {
    setSettings((prev) => {
      const existing = prev.island?.apps || DEFAULT_NOTCH_APPS;
      const newEntry = {
        id: `notch-${Date.now()}`,
        name: appItem.name || 'App',
        target: appItem.target || ''
      };
      return {
        ...prev,
        island: { ...prev.island, apps: [...existing, newEntry] }
      };
    });
  }, []);

  const removeNotchApp = useCallback((id) => {
    setSettings((prev) => ({
      ...prev,
      island: {
        ...prev.island,
        apps: (prev.island?.apps || DEFAULT_NOTCH_APPS).filter((a) => a.id !== id)
      }
    }));
  }, []);

  const addWidget = useCallback((type) => {
    const item = createWidgetItem(type, {
      accentColor: settings.theme.accentColor,
      blur: settings.theme.globalBlur
    });
    setSettings((prev) => {
      const count = prev.widgets.length;
      const x = Math.min(1600, Math.max(20, item.x + (count % 5) * 18));
      const y = Math.min(230, Math.max(44, item.y + (count % 3) * 12));
      return {
        ...prev,
        widgets: [...prev.widgets, { ...item, x, y }]
      };
    });
    return item.id;
  }, [settings.theme.accentColor, settings.theme.globalBlur]);

  const removeWidget = useCallback((id) => {
    setSettings((prev) => ({
      ...prev,
      widgets: prev.widgets.filter((w) => w.id !== id)
    }));
  }, []);

  const updateWidget = useCallback((id, patch) => {
    setSettings((prev) => ({
      ...prev,
      widgets: prev.widgets.map((w) => (w.id === id ? { ...w, ...patch } : w))
    }));
  }, []);

  const clearWidgets = useCallback(() => {
    setSettings((prev) => ({ ...prev, widgets: [] }));
  }, []);

  const resetLayout = useCallback(() => {
    setSettings((prev) => ({
      ...prev,
      widgets: buildDefaultWidgets(),
      theme: { ...prev.theme, activePreset: 'balanced' }
    }));
  }, []);

  const applyLayoutPreset = useCallback((presetId) => {
    setSettings((prev) => ({
      ...prev,
      widgets: buildPresetWidgets(presetId),
      theme: { ...prev.theme, activePreset: presetId }
    }));
  }, []);

  const resetAllSettings = useCallback(() => {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {}
    setSettings(buildDefaultSettings());
  }, []);

  const updateIsland = useCallback((patch) => {
    setSettings((prev) => ({
      ...prev,
      island: { ...prev.island, ...patch }
    }));
  }, []);

  const toggleIslandPanel = useCallback((panelId) => {
    if (panelId === 'settings') return;
    setSettings((prev) => ({
      ...prev,
      island: {
        ...prev.island,
        visiblePanels: {
          ...prev.island.visiblePanels,
          [panelId]: prev.island.visiblePanels[panelId] === false ? true : false
        }
      }
    }));
  }, []);

  const updateDock = useCallback((patch) => {
    setSettings((prev) => ({
      ...prev,
      dock: { ...prev.dock, ...patch }
    }));
  }, []);

  const updateTheme = useCallback((patch) => {
    setSettings((prev) => ({
      ...prev,
      theme: { ...prev.theme, ...patch }
    }));
  }, []);

  const updateWallpaper = useCallback((patch) => {
    setSettings((prev) => ({
      ...prev,
      wallpaper: { ...prev.wallpaper, ...patch }
    }));
  }, []);

  const exportConfigJson = useCallback(() => {
    return JSON.stringify(settings, null, 2);
  }, [settings]);

  const importConfigJson = useCallback((jsonText) => {
    try {
      const parsed = JSON.parse(jsonText);
      setSettings(mergeSettings(parsed));
      return { ok: true };
    } catch (err) {
      return { ok: false, error: err.message };
    }
  }, []);

  return {
    settings,
    setProfileLock,
    addDockApp,
    removeDockApp,
    addNotchApp,
    removeNotchApp,
    addWidget,
    removeWidget,
    updateWidget,
    clearWidgets,
    resetLayout,
    applyLayoutPreset,
    resetAllSettings,
    updateIsland,
    toggleIslandPanel,
    updateDock,
    updateTheme,
    updateWallpaper,
    exportConfigJson,
    importConfigJson
  };
}