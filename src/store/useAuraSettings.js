import { useState, useEffect, useCallback } from 'react';

const STORAGE_KEY = 'aurabar_config_v5';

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
  { id: 'calls', label: 'Calls' }
];

export const CLOCK_STYLES = [
  { id: 'classic', label: 'Sweep' },
  { id: 'mond', label: 'Mond' },
  { id: 'sweeping', label: 'Analog' },
  { id: 'minimal', label: 'Minimal' },
  { id: 'glass', label: 'Glass' }
];

export const SURFACE_STYLES = [
  { id: 'liquid', label: 'Glass' },
  { id: 'dark', label: 'Dark' },
  { id: 'oled', label: 'OLED' },
  { id: 'minimal', label: 'Minimal' }
];

export const CORNER_RADII = {
  sharp: '10px',
  rounded: '14px',
  squircle: '18px',
  pill: '24px'
};

export const LAYOUT_PRESETS = [
  { id: 'balanced', label: 'Balanced' },
  { id: 'focus', label: 'Focus' },
  { id: 'telemetry', label: 'Stats' },
  { id: 'minimal', label: 'Minimal' }
];

// Calendar lives in Notch, Media lives in Notch + Taskbar Pill — zero duplicate cards
export const WIDGET_CATALOG = [
  { type: 'clock', label: 'Clock', desc: '5 faces, Mond + sweep', baseWidth: 216, baseHeight: 112, defaultPct: { x: 3, y: 14 } },
  { type: 'weather', label: 'Weather', desc: 'Live cached forecast', baseWidth: 244, baseHeight: 116, defaultPct: { x: 67, y: 14 } },
  { type: 'telemetry', label: 'Stats', desc: 'CPU, GPU, RAM, Battery', baseWidth: 126, baseHeight: 116, defaultPct: { x: 3, y: 48 } },
  { type: 'study', label: 'Timer', desc: 'Focus countdown', baseWidth: 138, baseHeight: 116, defaultPct: { x: 48, y: 48 } },
  { type: 'agenda', label: 'Schedule', desc: 'Today & tomorrow', baseWidth: 224, baseHeight: 116, defaultPct: { x: 67, y: 48 } },
  { type: 'photo', label: 'Photo', desc: 'Pinned image frame', baseWidth: 116, baseHeight: 116, defaultPct: { x: 22, y: 48 } }
];

export const DEFAULT_DOCK_APPS = [
  { id: 'app-vscode', name: 'VS Code', key: 'vscode', profileKey: 'coding' },
  { id: 'app-spotify', name: 'Spotify', key: 'spotify' },
  { id: 'app-ytmusic', name: 'YT Music', key: 'ytmusic' },
  { id: 'app-discord', name: 'Discord', key: 'discord' },
  { id: 'app-brave', name: 'Brave', key: 'brave' },
  { id: 'app-steam', name: 'Steam', key: 'steam', profileKey: 'gaming' }
];

export const DEFAULT_NOTCH_APPS = [
  { id: 'n-code', name: 'VS Code' },
  { id: 'n-brave', name: 'Brave' },
  { id: 'n-discord', name: 'Discord' },
  { id: 'n-terminal', name: 'Terminal' }
];

function hexToRgbTriplet(hex = '#f47292') {
  const clean = hex.replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return '244, 114, 146';
  return `${(num >> 16) & 255}, ${(num >> 8) & 255}, ${num & 255}`;
}

export function createWidgetItem(type, overrides = {}) {
  const meta = WIDGET_CATALOG.find((item) => item.type === type) || WIDGET_CATALOG[0];
  return {
    id: `${type}-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    type: meta.type,
    xPct: meta.defaultPct.x,
    yPct: meta.defaultPct.y,
    sizePreset: 'M',
    scale: 100,
    surface: 'liquid',
    opacity: 86,
    blur: 20,
    accentColor: '#f47292',
    textColor: '#ffffff',
    clockStyle: 'classic',
    clock24h: true,
    showDateBadge: true,
    photoUrl: '',
    ...overrides
  };
}

export function buildDefaultWidgets() {
  return [
    createWidgetItem('clock', { id: 'w-clock', xPct: 3, yPct: 14, clockStyle: 'mond', surface: 'minimal' }),
    createWidgetItem('weather', { id: 'w-weather', xPct: 67, yPct: 14, surface: 'liquid' })
  ];
}

export function buildPresetWidgets(presetId) {
  if (presetId === 'focus') {
    return [
      createWidgetItem('clock', { id: 'w-focus-clock', xPct: 3, yPct: 14, clockStyle: 'mond', surface: 'minimal' }),
      createWidgetItem('study', { id: 'w-focus-study', xPct: 48, yPct: 14, surface: 'liquid' }),
      createWidgetItem('agenda', { id: 'w-focus-agenda', xPct: 68, yPct: 14, surface: 'dark' })
    ];
  }
  if (presetId === 'telemetry') {
    return [
      createWidgetItem('clock', { id: 'w-stat-clock', xPct: 3, yPct: 14, clockStyle: 'glass', surface: 'oled' }),
      createWidgetItem('telemetry', { id: 'w-stat-rings', xPct: 26, yPct: 14, surface: 'oled' }),
      createWidgetItem('weather', { id: 'w-stat-weather', xPct: 67, yPct: 14, surface: 'dark' })
    ];
  }
  if (presetId === 'minimal') {
    return [
      createWidgetItem('clock', { id: 'w-min-clock', xPct: 36, yPct: 28, clockStyle: 'mond', surface: 'minimal', scale: 110 })
    ];
  }
  return buildDefaultWidgets();
}

const DEFAULT_VISIBLE_PANELS = Object.fromEntries(NOTCH_PANELS.map((p) => [p.id, true]));

export function buildDefaultSettings() {
  return {
    profileLock: 'auto',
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
      opacity: 86,
      blur: 22,
      spacing: 'normal',
      magnify: true,
      showDots: true,
      apps: DEFAULT_DOCK_APPS
    },
    theme: {
      accentColor: '#f47292',
      accentGlow: 40,
      notchOpacity: 92,
      notchBlur: 24,
      cornerRadius: 'squircle',
      globalBlur: 20,
      oledHighContrast: false,
      activePreset: 'balanced'
    },
    wallpaper: {
      source: 'windows',
      url: '',
      posX: 50,
      posY: 50,
      zoom: 100,
      brightness: 95,
      blur: 0
    }
  };
}

function mergeSettings(raw) {
  const defaults = buildDefaultSettings();
  if (!raw || typeof raw !== 'object') return defaults;

  const validLocks = ['auto', 'gaming', 'coding', 'default'];
  const validTypes = new Set(WIDGET_CATALOG.map((w) => w.type));
  const cleanWidgets = Array.isArray(raw.widgets)
    ? raw.widgets.filter((w) => validTypes.has(w?.type))
    : defaults.widgets;

  return {
    profileLock: validLocks.includes(raw.profileLock) ? raw.profileLock : 'auto',
    widgets: cleanWidgets,
    island: {
      ...defaults.island,
      ...(raw.island || {}),
      apps: Array.isArray(raw.island?.apps) ? raw.island.apps : DEFAULT_NOTCH_APPS,
      visiblePanels: { ...DEFAULT_VISIBLE_PANELS, ...(raw.island?.visiblePanels || {}) }
    },
    dock: {
      ...defaults.dock,
      ...(raw.dock || {}),
      apps: Array.isArray(raw.dock?.apps) ? raw.dock.apps : DEFAULT_DOCK_APPS
    },
    theme: { ...defaults.theme, ...(raw.theme || {}) },
    wallpaper: { ...defaults.wallpaper, ...(raw.wallpaper || {}) }
  };
}

export default function useAuraSettings() {
  const [settings, setSettings] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? mergeSettings(JSON.parse(saved)) : buildDefaultSettings();
    } catch (err) {
      console.warn('[AuraBar] Failed to parse saved settings:', err.message);
      return buildDefaultSettings();
    }
  });

  useEffect(() => {
    if (settings.wallpaper.source !== 'windows') return;
    let active = true;

    window.electronAPI?.getWindowsWallpaper?.()
      .then((res) => {
        if (active && res?.dataUrl) {
          setSettings((prev) =>
            prev.wallpaper.source === 'windows' && prev.wallpaper.url !== res.dataUrl
              ? { ...prev, wallpaper: { ...prev.wallpaper, url: res.dataUrl } }
              : prev
          );
        }
      })
      .catch((err) => console.warn('[AuraBar] Windows wallpaper sync unavailable:', err.message));

    return () => { active = false; };
  }, [settings.wallpaper.source]);

  useEffect(() => {
    try {
      const serializable = settings.wallpaper.source === 'windows'
        ? { ...settings, wallpaper: { ...settings.wallpaper, url: '' } }
        : settings;
      localStorage.setItem(STORAGE_KEY, JSON.stringify(serializable));
    } catch (err) {
      console.warn('[AuraBar] Settings persistence skipped:', err.message);
    }
  }, [settings]);

  useEffect(() => {
    const root = document.documentElement;
    const { accentColor, accentGlow, notchOpacity, notchBlur, cornerRadius, globalBlur, oledHighContrast } = settings.theme;
    const rgb = hexToRgbTriplet(accentColor);

    root.style.setProperty('--aura-accent', accentColor);
    root.style.setProperty('--aura-accent-rgb', rgb);
    root.style.setProperty('--aura-accent-glow', `rgba(${rgb}, ${((accentGlow ?? 40) / 100).toFixed(2)})`);
    root.style.setProperty('--aura-notch-opacity', Math.min(1, Math.max(0.35, (notchOpacity ?? 92) / 100)).toFixed(2));
    root.style.setProperty('--aura-notch-blur', `${notchBlur ?? 24}px`);
    root.style.setProperty('--aura-radius', CORNER_RADII[cornerRadius] || '18px');
    root.style.setProperty('--aura-blur', `${globalBlur ?? 20}px`);
    document.body.classList.toggle('aura-oled', Boolean(oledHighContrast));
  }, [settings.theme]);

  const setProfileLock = useCallback((profileLock) => setSettings((p) => ({ ...p, profileLock })), []);
  const updateIsland = useCallback((patch) => setSettings((p) => ({ ...p, island: { ...p.island, ...patch } })), []);
  const updateDock = useCallback((patch) => setSettings((p) => ({ ...p, dock: { ...p.dock, ...patch } })), []);
  const updateTheme = useCallback((patch) => setSettings((p) => ({ ...p, theme: { ...p.theme, ...patch } })), []);
  const updateWallpaper = useCallback((patch) => setSettings((p) => ({ ...p, wallpaper: { ...p.wallpaper, ...patch } })), []);

  const addDockApp = useCallback((appItem) => {
    setSettings((prev) => {
      const name = appItem.name || 'App';
      const key = (appItem.key || name.toLowerCase().replace(/\s+/g, '')).replace(/[^a-z0-9]/g, '');
      const next = { id: `dock-${Date.now()}`, name, target: appItem.target || '', key, profileKey: appItem.profileKey || 'default' };
      return { ...prev, dock: { ...prev.dock, apps: [...(prev.dock?.apps || []), next] } };
    });
  }, []);

  const removeDockApp = useCallback((id) => {
    setSettings((prev) => ({
      ...prev,
      dock: { ...prev.dock, apps: (prev.dock?.apps || []).filter((a) => a.id !== id) }
    }));
  }, []);

  const addNotchApp = useCallback((appItem) => {
    setSettings((prev) => {
      const next = { id: `notch-${Date.now()}`, name: appItem.name || 'App', target: appItem.target || '' };
      return { ...prev, island: { ...prev.island, apps: [...(prev.island?.apps || []), next] } };
    });
  }, []);

  const removeNotchApp = useCallback((id) => {
    setSettings((prev) => ({
      ...prev,
      island: { ...prev.island, apps: (prev.island?.apps || []).filter((a) => a.id !== id) }
    }));
  }, []);

  const addWidget = useCallback((type) => {
    const item = createWidgetItem(type, { accentColor: settings.theme.accentColor, blur: settings.theme.globalBlur });
    setSettings((prev) => {
      const offset = (prev.widgets.length % 4) * 3;
      return {
        ...prev,
        widgets: [...prev.widgets, { ...item, xPct: Math.min(68, item.xPct + offset), yPct: Math.min(50, item.yPct + offset) }]
      };
    });
    return item.id;
  }, [settings.theme.accentColor, settings.theme.globalBlur]);

  const removeWidget = useCallback((id) => {
    setSettings((prev) => ({ ...prev, widgets: prev.widgets.filter((w) => w.id !== id) }));
  }, []);

  const updateWidget = useCallback((id, patch) => {
    setSettings((prev) => ({ ...prev, widgets: prev.widgets.map((w) => (w.id === id ? { ...w, ...patch } : w)) }));
  }, []);

  const clearWidgets = useCallback(() => setSettings((p) => ({ ...p, widgets: [] })), []);
  const resetLayout = useCallback(() => setSettings((p) => ({ ...p, widgets: buildDefaultWidgets(), theme: { ...p.theme, activePreset: 'balanced' } })), []);
  const applyLayoutPreset = useCallback((presetId) => setSettings((p) => ({ ...p, widgets: buildPresetWidgets(presetId), theme: { ...p.theme, activePreset: presetId } })), []);

  const resetAllSettings = useCallback(() => {
    try { localStorage.removeItem(STORAGE_KEY); } catch {}
    setSettings(buildDefaultSettings());
  }, []);

  const toggleIslandPanel = useCallback((panelId) => {
    setSettings((prev) => ({
      ...prev,
      island: {
        ...prev.island,
        visiblePanels: { ...prev.island.visiblePanels, [panelId]: prev.island.visiblePanels[panelId] === false }
      }
    }));
  }, []);

  const exportConfigJson = useCallback(() => JSON.stringify(settings, null, 2), [settings]);
  const importConfigJson = useCallback((jsonText) => {
    try {
      setSettings(mergeSettings(JSON.parse(jsonText)));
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