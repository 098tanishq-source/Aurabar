import { useState, useEffect, useCallback } from 'react';

const STORAGE_KEY = 'aurabar_studio_settings_v2';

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
  { id: 'sweeping', label: 'Sweeping Analog' },
  { id: 'minimal', label: 'Minimal Watch' },
  { id: 'tall', label: 'Tall Lock-Screen' },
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

export const WIDGET_CATALOG = [
  {
    type: 'clock',
    label: 'Clock',
    desc: '4 faces • 60fps sweep',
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
    clockStyle: 'sweeping',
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
      clockStyle: 'sweeping',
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

const DEFAULT_VISIBLE_PANELS = NOTCH_PANELS.reduce((acc, p) => {
  acc[p.id] = true;
  return acc;
}, {});

export function buildDefaultSettings() {
  const legacyWall = getLegacyValue(
    'aurabar_custom_wallpaper',
    'https://images.unsplash.com/photo-1635863138275-d9b33299680b?w=1920'
  );
  const legacyPosX = Number(getLegacyValue('aurabar_wallpaper_pos_x', '50'));
  const legacyPosY = Number(getLegacyValue('aurabar_wallpaper_pos_y', '50'));
  const legacyScale = Number(getLegacyValue('aurabar_wallpaper_scale', '100'));

  return {
    widgets: buildDefaultWidgets(),
    island: {
      idleDisplay: 'island', // 'island' | 'clock' | 'telemetry' | 'pet'
      pet: 'none', // 'none' | 'cat' | 'dog' | 'bunny'
      restingSize: 100, // 75..130
      openSize: 100, // 80..125
      motion: 'fluid', // 'fluid' | 'balanced' | 'saver'
      dynamicTint: true,
      tapOutsideCollapse: true,
      visiblePanels: { ...DEFAULT_VISIBLE_PANELS }
    },
    dock: {
      style: 'liquid', // 'liquid' | 'dark' | 'oled' | 'floating' | 'minimal'
      scale: 100, // 75..120
      opacity: 84, // 20..100
      blur: 36, // 0..48
      spacing: 'normal', // 'compact' | 'normal' | 'wide'
      magnify: true,
      showDots: true
    },
    theme: {
      accentColor: '#f47292',
      cornerRadius: 'squircle', // 'sharp' | 'rounded' | 'squircle' | 'pill'
      globalBlur: 30, // 0..48
      oledHighContrast: false
    },
    wallpaper: {
      url: legacyWall,
      posX: Number.isFinite(legacyPosX) ? legacyPosX : 50,
      posY: Number.isFinite(legacyPosY) ? legacyPosY : 50,
      zoom: Number.isFinite(legacyScale) ? legacyScale : 100,
      brightness: 100,
      blur: 0
    }
  };
}

function mergeSettings(raw) {
  const defaults = buildDefaultSettings();
  if (!raw || typeof raw !== 'object') return defaults;

  return {
    widgets: Array.isArray(raw.widgets) ? raw.widgets : defaults.widgets,
    island: {
      ...defaults.island,
      ...(raw.island || {}),
      visiblePanels: {
        ...DEFAULT_VISIBLE_PANELS,
        ...(raw.island?.visiblePanels || {}),
        settings: true
      }
    },
    dock: {
      ...defaults.dock,
      ...(raw.dock || {})
    },
    theme: {
      ...defaults.theme,
      ...(raw.theme || {})
    },
    wallpaper: {
      ...defaults.wallpaper,
      ...(raw.wallpaper || {})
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

  // Automatic localStorage persistence
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    } catch {}
  }, [settings]);

  // Apply Global Theme CSS Custom Properties
  useEffect(() => {
    const root = document.documentElement;
    const { accentColor, cornerRadius, globalBlur, oledHighContrast } = settings.theme;
    root.style.setProperty('--aura-accent', accentColor || '#f47292');
    root.style.setProperty('--aura-radius', CORNER_RADII[cornerRadius] || '30px');
    root.style.setProperty('--aura-blur', `${globalBlur ?? 30}px`);
    document.body.classList.toggle('aura-oled', Boolean(oledHighContrast));
  }, [settings.theme]);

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
    setSettings((prev) => ({ ...prev, widgets: buildDefaultWidgets() }));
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
    addWidget,
    removeWidget,
    updateWidget,
    clearWidgets,
    resetLayout,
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