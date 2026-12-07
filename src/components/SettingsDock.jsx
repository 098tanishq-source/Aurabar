import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  WIDGET_CATALOG,
  CLOCK_STYLES,
  SURFACE_STYLES,
  NOTCH_PANELS,
  LAYOUT_PRESETS
} from '../store/useAuraSettings';

const rawWallpapers = import.meta.glob('../assets/wallpapers/**/*.{jpg,jpeg,png,webp,avif,JPG,JPEG,PNG,WEBP}', {
  eager: true,
  import: 'default'
});

const BUILTIN_WALLPAPERS = Object.entries(rawWallpapers).map(([filePath, url]) => {
  const parts = filePath.split('/wallpapers/')[1]?.split('/') || [];
  const category = parts.length > 1 ? parts[0] : 'Built-in';
  const fileName = (parts[parts.length - 1] || 'Wallpaper').replace(/\.[^/.]+$/, '');
  const label = fileName
    .replace(/[_-]+/g, ' ')
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
  return { id: filePath, url, label, category };
});

const DEFAULT_ACCENTS = ['#f47292', '#38bdf8', '#ffffff'];
const DEFAULT_TEXTS = ['#ffffff', '#fef08a', '#0f172a'];

const NAV_TABS = [
  { id: 'widgets', label: 'Widgets', badgeBg: 'linear-gradient(135deg, #38bdf8, #2563eb)' },
  { id: 'island', label: 'Island', badgeBg: 'linear-gradient(135deg, #f47292, #e11d48)' },
  { id: 'dock', label: 'Dock', badgeBg: 'linear-gradient(135deg, #34d399, #059669)' },
  { id: 'appearance', label: 'Appearance', badgeBg: 'linear-gradient(135deg, #c084fc, #7c3aed)' },
  { id: 'wallpaper', label: 'Wallpaper', badgeBg: 'linear-gradient(135deg, #fbbf24, #ea580c)' },
  { id: 'general', label: 'General', badgeBg: 'linear-gradient(135deg, #94a3b8, #475569)' }
];

function TabIcon({ id }) {
  const props = { width: 13, height: 13, viewBox: '0 0 24 24', fill: 'none', stroke: '#ffffff', strokeWidth: 2.1, strokeLinecap: 'round', strokeLinejoin: 'round' };
  if (id === 'widgets') {
    return (
      <svg {...props}>
        <rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" />
        <rect x="14" y="14" width="7" height="7" rx="1.5" /><rect x="3" y="14" width="7" height="7" rx="1.5" />
      </svg>
    );
  }
  if (id === 'island') {
    return (
      <svg {...props}>
        <rect x="2" y="6.5" width="20" height="11" rx="5.5" />
        <circle cx="8.5" cy="12" r="1.4" fill="#ffffff" />
      </svg>
    );
  }
  if (id === 'dock') {
    return (
      <svg {...props}>
        <rect x="2" y="13" width="20" height="7" rx="3.5" />
        <circle cx="8" cy="16.5" r="1" fill="#ffffff" /><circle cx="12" cy="16.5" r="1" fill="#ffffff" /><circle cx="16" cy="16.5" r="1" fill="#ffffff" />
      </svg>
    );
  }
  if (id === 'appearance') {
    return (
      <svg {...props}>
        <circle cx="12" cy="12" r="9" /><path d="M12 3a9 9 0 0 0 0 18z" fill="#ffffff" />
      </svg>
    );
  }
  if (id === 'wallpaper') {
    return (
      <svg {...props}>
        <rect x="3" y="3" width="18" height="18" rx="3" />
        <circle cx="8.5" cy="8.5" r="1.5" /><path d="M21 15l-5-5L5 21" />
      </svg>
    );
  }
  return (
    <svg {...props}>
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
    </svg>
  );
}

function BentoCard({ title, subtitle, children, style = {} }) {
  return (
    <div
      style={{
        background: 'linear-gradient(155deg, rgba(255,255,255,0.068) 0%, rgba(255,255,255,0.024) 100%)',
        border: '1px solid rgba(255,255,255,0.1)',
        borderRadius: '18px',
        padding: '12px 14px',
        boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.08)',
        display: 'flex',
        flexDirection: 'column',
        gap: '10px',
        ...style
      }}
    >
      {(title || subtitle) && (
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: '8px' }}>
          {title && <span style={{ fontSize: '12px', fontWeight: 800, color: '#ffffff', letterSpacing: '0.01em' }}>{title}</span>}
          {subtitle && <span style={{ fontSize: '10.5px', color: 'rgba(255,255,255,0.48)' }}>{subtitle}</span>}
        </div>
      )}
      {children}
    </div>
  );
}

function PillSelector({ options, value, onChange, compact = false }) {
  return (
    <div style={{ display: 'inline-flex', backgroundColor: 'rgba(0,0,0,0.34)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '11px', padding: '3px', gap: '2px', flexShrink: 0, flexWrap: 'wrap' }}>
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            className="aura-no-drag"
            onClick={() => onChange(opt.value)}
            style={{
              border: 'none',
              borderRadius: '8px',
              padding: compact ? '4px 8px' : '5px 11px',
              backgroundColor: active ? '#f2f1eb' : 'transparent',
              color: active ? '#121216' : 'rgba(255,255,255,0.72)',
              fontSize: compact ? '10.5px' : '11px',
              fontWeight: 700,
              cursor: 'pointer',
              whiteSpace: 'nowrap',
              boxShadow: active ? '0 2px 8px rgba(0,0,0,0.35)' : 'none',
              transition: 'background-color 0.16s ease, color 0.16s ease'
            }}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

function ColorSwatchRow({ label, value, defaults, onChange, large = false }) {
  const safeVal = value || defaults[0];
  const isCustom = !defaults.includes(safeVal.toLowerCase());
  const size = large ? '28px' : '22px';

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
      {label && (
        <span style={{ fontSize: '10.5px', fontWeight: 700, color: 'rgba(255,255,255,0.7)', width: '40px', flexShrink: 0 }}>
          {label}
        </span>
      )}
      {defaults.map((hex) => {
        const active = safeVal.toLowerCase() === hex.toLowerCase();
        return (
          <button
            key={hex}
            className="aura-no-drag"
            onClick={() => onChange(hex)}
            title={hex}
            style={{
              width: size,
              height: size,
              borderRadius: '50%',
              backgroundColor: hex,
              border: active ? '2.5px solid #30d158' : '1px solid rgba(255,255,255,0.32)',
              boxShadow: active ? `0 0 10px ${hex}` : 'none',
              cursor: 'pointer',
              flexShrink: 0
            }}
          />
        );
      })}

      <label
        className="aura-no-drag"
        title="Pick custom RGB color"
        style={{
          position: 'relative',
          height: size,
          padding: '0 9px 0 5px',
          borderRadius: '999px',
          backgroundColor: isCustom ? 'rgba(255,255,255,0.16)' : 'rgba(255,255,255,0.08)',
          border: isCustom ? '1.5px solid #30d158' : '1px solid rgba(255,255,255,0.2)',
          display: 'inline-flex',
          alignItems: 'center',
          gap: '5px',
          cursor: 'pointer',
          flexShrink: 0
        }}
      >
        <span
          style={{
            width: large ? '16px' : '13px',
            height: large ? '16px' : '13px',
            borderRadius: '50%',
            background: isCustom
              ? safeVal
              : 'conic-gradient(#ff3b30, #facc15, #30d158, #38bdf8, #a78bfa, #f47292, #ff3b30)',
            border: '1px solid rgba(255,255,255,0.45)',
            flexShrink: 0
          }}
        />
        <span style={{ fontSize: '10px', fontWeight: 800, color: '#ffffff', letterSpacing: '0.02em' }}>
          {isCustom ? safeVal.toUpperCase() : 'RGB'}
        </span>
        <input
          type="color"
          value={safeVal}
          onChange={(e) => onChange(e.target.value)}
          className="aura-no-drag"
          style={{
            position: 'absolute',
            inset: 0,
            opacity: 0,
            width: '100%',
            height: '100%',
            cursor: 'pointer'
          }}
        />
      </label>
    </div>
  );
}

function SliderControl({ label, value, min, max, suffix = '%', onChange }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
      <span style={{ fontSize: '11px', fontWeight: 600, color: 'rgba(255,255,255,0.76)', width: '78px', flexShrink: 0 }}>{label}</span>
      <input
        type="range"
        min={min}
        max={max}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="aura-no-drag aura-slider"
        style={{ flex: 1 }}
      />
      <span
        style={{
          fontSize: '10.5px',
          fontWeight: 800,
          color: '#ffffff',
          backgroundColor: 'rgba(255,255,255,0.08)',
          borderRadius: '7px',
          padding: '2px 6px',
          minWidth: '42px',
          textAlign: 'center',
          fontVariantNumeric: 'tabular-nums',
          flexShrink: 0
        }}
      >
        {value}{suffix}
      </span>
    </div>
  );
}

function ToggleRow({ label, hint, checked, onChange }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px' }}>
      <div style={{ minWidth: 0 }}>
        <div style={{ fontSize: '12px', fontWeight: 700, color: '#ffffff' }}>{label}</div>
        {hint && <div style={{ fontSize: '10px', color: 'rgba(255,255,255,0.48)', marginTop: '1px' }}>{hint}</div>}
      </div>
      <button
        className="aura-no-drag"
        onClick={() => onChange(!checked)}
        style={{
          width: '42px',
          height: '24px',
          borderRadius: '999px',
          border: 'none',
          padding: '3px',
          backgroundColor: checked ? '#30d158' : 'rgba(255,255,255,0.16)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: checked ? 'flex-end' : 'flex-start',
          cursor: 'pointer',
          flexShrink: 0,
          transition: 'background-color 0.18s ease'
        }}
      >
        <span style={{ width: '18px', height: '18px', borderRadius: '50%', backgroundColor: '#ffffff', boxShadow: '0 2px 5px rgba(0,0,0,0.45)' }} />
      </button>
    </div>
  );
}

export default function SettingsDock({
  initialTab = 'widgets',
  settings,
  selectedWidgetId,
  onSelectWidget,
  editMode,
  onToggleEditMode,
  onAddWidget,
  onRemoveWidget,
  onUpdateWidget,
  onClearWidgets,
  onResetLayout,
  onApplyLayoutPreset,
  onAddDockApp,
  onRemoveDockApp,
  onAddNotchApp,
  onRemoveNotchApp,
  onResetAll,
  onUpdateIsland,
  onToggleIslandPanel,
  onUpdateDock,
  onUpdateTheme,
  onUpdateWallpaper,
  onStartWallpaperDrag,
  onExportJson,
  onImportJson,
  onClose
}) {
  const [tab, setTab] = useState(initialTab);
  const [mounted, setMounted] = useState(false);
  const [compactMode, setCompactMode] = useState(false);
  const [toast, setToast] = useState('');
  const [wallCategory, setWallCategory] = useState('All');
  const [windowsWallPreview, setWindowsWallPreview] = useState('');

  const importRef = useRef(null);
  const uploadWallRef = useRef(null);
  const uploadPhotoRef = useRef(null);

  useEffect(() => { setTab(initialTab); }, [initialTab]);
  useEffect(() => {
    const id = requestAnimationFrame(() => setMounted(true));
    return () => cancelAnimationFrame(id);
  }, []);

  useEffect(() => {
    if (editMode || selectedWidgetId) setCompactMode(true);
  }, [editMode, selectedWidgetId]);

  useEffect(() => {
    if (tab !== 'wallpaper' || windowsWallPreview) return;
    window.electronAPI?.getWindowsWallpaper?.().then((res) => {
      if (res?.dataUrl) setWindowsWallPreview(res.dataUrl);
    }).catch(() => {});
  }, [tab, windowsWallPreview]);

  const categories = useMemo(() => {
    const cats = [...new Set(BUILTIN_WALLPAPERS.map((w) => w.category))];
    return cats.length > 1 ? ['All', ...cats] : ['All'];
  }, []);

  const visibleWallpapers = useMemo(() => {
    if (wallCategory === 'All') return BUILTIN_WALLPAPERS;
    return BUILTIN_WALLPAPERS.filter((w) => w.category === wallCategory);
  }, [wallCategory]);

  const selectedWidget = settings.widgets.find((w) => w.id === selectedWidgetId) || null;
  const flash = (msg) => { setToast(msg); setTimeout(() => setToast(''), 2200); };

  const handleSyncWindowsWallpaper = async () => {
    const res = await window.electronAPI?.getWindowsWallpaper?.();
    if (res?.dataUrl) {
      setWindowsWallPreview(res.dataUrl);
      onUpdateWallpaper({ source: 'windows', url: res.dataUrl, posX: 50, posY: 50, zoom: 100 });
      flash('Synced main screen wallpaper');
    } else {
      flash('Could not read Windows wallpaper');
    }
  };

  const handleUploadWallpaper = (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      if (typeof ev.target?.result === 'string') {
        onUpdateWallpaper({ source: 'custom', url: ev.target.result, posX: 50, posY: 50, zoom: 100 });
        onStartWallpaperDrag?.();
      }
    };
    reader.readAsDataURL(f);
  };

  const handleUploadWidgetPhoto = (e) => {
    const f = e.target.files?.[0];
    if (!f || !selectedWidget) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      if (typeof ev.target?.result === 'string') {
        onUpdateWidget(selectedWidget.id, { photoUrl: ev.target.result });
      }
    };
    reader.readAsDataURL(f);
  };

  const handleExport = () => {
    const blob = new Blob([onExportJson()], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'aurabar-studio-config.json';
    a.click();
    URL.revokeObjectURL(url);
    flash('Exported config JSON');
  };

  const handleImport = (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const res = onImportJson(String(ev.target?.result || ''));
      flash(res.ok ? 'Imported config' : `Error: ${res.error}`);
    };
    reader.readAsText(f);
  };

  const studioHeight = compactMode ? 176 : 356;

  return (
    <div
      className="aura-no-drag"
      onPointerDown={(e) => e.stopPropagation()}
      style={{
        position: 'fixed',
        bottom: '10px',
        left: '50%',
        transform: `translate3d(-50%, ${mounted ? '0px' : '380px'}, 0)`,
        opacity: mounted ? 1 : 0,
        transition: 'transform 0.34s cubic-bezier(0.22, 1, 0.36, 1), height 0.28s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.22s ease',
        width: 'min(1480px, 95vw)',
        height: `${studioHeight}px`,
        zIndex: 85,
        background: 'linear-gradient(165deg, rgba(28, 29, 36, 0.9) 0%, rgba(15, 16, 21, 0.96) 100%)',
        backdropFilter: 'blur(52px) saturate(215%)',
        WebkitBackdropFilter: 'blur(52px) saturate(215%)',
        borderRadius: '28px',
        border: '1px solid rgba(255, 255, 255, 0.18)',
        boxShadow: '0 28px 80px rgba(0, 0, 0, 0.9), inset 0 1.2px 0 rgba(255, 255, 255, 0.22)',
        display: 'flex',
        overflow: 'hidden'
      }}
    >
      {/* ── LEFT SPATIAL SIDEBAR RAIL ── */}
      <div
        style={{
          width: '172px',
          height: '100%',
          borderRight: '1px solid rgba(255, 255, 255, 0.09)',
          background: 'linear-gradient(180deg, rgba(255,255,255,0.04) 0%, rgba(0,0,0,0.16) 100%)',
          padding: compactMode ? '8px' : '14px 10px',
          display: 'flex',
          flexDirection: 'column',
          gap: compactMode ? '3px' : '5px',
          flexShrink: 0
        }}
      >
        {!compactMode && (
          <div style={{ padding: '2px 8px 10px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <div
              style={{
                width: '24px',
                height: '24px',
                borderRadius: '8px',
                background: `linear-gradient(135deg, ${settings.theme.accentColor}, #38bdf8)`,
                boxShadow: `0 4px 12px ${settings.theme.accentColor}55`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '11px',
                fontWeight: 900,
                color: '#ffffff'
              }}
            >
              A
            </div>
            <div>
              <div style={{ fontSize: '12.5px', fontWeight: 900, color: '#ffffff', lineHeight: 1.1 }}>AuraBar</div>
              <div style={{ fontSize: '9.5px', fontWeight: 600, color: 'rgba(255,255,255,0.48)' }}>Studio OS</div>
            </div>
          </div>
        )}

        <div style={{ display: 'flex', flexDirection: 'column', gap: compactMode ? '2px' : '4px', flex: 1, justifyContent: compactMode ? 'space-between' : 'flex-start' }}>
          {NAV_TABS.map((t) => {
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                className="aura-no-drag"
                onClick={() => {
                  setTab(t.id);
                  if (t.id !== 'widgets' && compactMode && !editMode) setCompactMode(false);
                }}
                style={{
                  height: compactMode ? '24px' : '36px',
                  borderRadius: compactMode ? '8px' : '11px',
                  border: active ? '1px solid rgba(255,255,255,0.16)' : '1px solid transparent',
                  padding: compactMode ? '0 8px' : '0 10px',
                  backgroundColor: active ? 'rgba(255, 255, 255, 0.14)' : 'transparent',
                  color: active ? '#ffffff' : 'rgba(255, 255, 255, 0.7)',
                  fontSize: compactMode ? '11px' : '12px',
                  fontWeight: active ? 800 : 600,
                  display: 'flex',
                  alignItems: 'center',
                  gap: '9px',
                  cursor: 'pointer',
                  transition: 'background-color 0.15s ease'
                }}
              >
                <span
                  style={{
                    width: compactMode ? '18px' : '22px',
                    height: compactMode ? '18px' : '22px',
                    borderRadius: '7px',
                    background: t.badgeBg,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                    boxShadow: active ? '0 3px 10px rgba(0,0,0,0.4)' : 'none'
                  }}
                >
                  <TabIcon id={t.id} />
                </span>
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* ── RIGHT WORKSPACE ── */}
      <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', height: '100%' }}>
        {/* Header Bar */}
        <div
          style={{
            height: compactMode ? '38px' : '48px',
            padding: '0 18px',
            borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexShrink: 0
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <span style={{ fontSize: compactMode ? '12.5px' : '14.5px', fontWeight: 900, color: '#ffffff', letterSpacing: '-0.01em' }}>
              {selectedWidget && tab === 'widgets'
                ? `${selectedWidget.type.charAt(0).toUpperCase() + selectedWidget.type.slice(1)} Inspector`
                : NAV_TABS.find((t) => t.id === tab)?.label}
            </span>
            {toast && (
              <span style={{ fontSize: '11px', fontWeight: 800, color: '#4ade80', backgroundColor: 'rgba(48,209,88,0.18)', border: '1px solid rgba(48,209,88,0.35)', padding: '2px 10px', borderRadius: '999px' }}>
                ✓ {toast}
              </span>
            )}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <button
              className="aura-no-drag"
              onClick={() => setCompactMode((c) => !c)}
              style={{
                border: '1px solid rgba(255,255,255,0.14)',
                borderRadius: '999px',
                padding: '5px 12px',
                backgroundColor: 'rgba(255,255,255,0.07)',
                color: '#e2e8f0',
                fontSize: '11px',
                fontWeight: 700,
                cursor: 'pointer'
              }}
            >
              {compactMode ? '⤢ Expand Studio' : '⤡ Compact Bar'}
            </button>
            <button
              className="aura-no-drag"
              onClick={onToggleEditMode}
              style={{
                border: editMode ? '1px solid #30d158' : '1px solid rgba(255,255,255,0.16)',
                borderRadius: '999px',
                padding: '5px 13px',
                backgroundColor: editMode ? 'rgba(48, 209, 88, 0.22)' : 'rgba(255,255,255,0.07)',
                color: editMode ? '#4ade80' : '#ffffff',
                fontSize: '11px',
                fontWeight: 700,
                cursor: 'pointer'
              }}
            >
              {editMode ? '✓ Editing Home' : 'Edit Home'}
            </button>
            <button
              className="aura-no-drag"
              onClick={onClose}
              style={{
                border: 'none',
                borderRadius: '999px',
                padding: '6px 16px',
                backgroundColor: '#f2f1eb',
                color: '#121216',
                fontSize: '11.5px',
                fontWeight: 800,
                cursor: 'pointer'
              }}
            >
              Done
            </button>
          </div>
        </div>

        {/* Scrollable Content Stage */}
        <div
          className="aura-scroll"
          style={{
            flex: 1,
            padding: compactMode ? '10px 14px' : '14px 18px',
            overflowX: compactMode ? 'auto' : 'hidden',
            overflowY: compactMode ? 'hidden' : 'auto',
            display: 'flex',
            alignItems: compactMode ? 'center' : 'stretch'
          }}
        >
          {/* ── 1. WIDGETS TAB ── */}
          {tab === 'widgets' && (
            selectedWidget ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', width: '100%' }}>
                <BentoCard style={{ width: '146px', padding: '9px 10px', gap: '7px', flexShrink: 0 }}>
                  <div style={{ display: 'flex', gap: '4px' }}>
                    {[{ p: 'S', s: 78 }, { p: 'M', s: 100 }, { p: 'L', s: 124 }].map(({ p, s }) => (
                      <button
                        key={p}
                        className="aura-no-drag"
                        onClick={() => onUpdateWidget(selectedWidget.id, { sizePreset: p, scale: s })}
                        style={{
                          flex: 1,
                          height: '27px',
                          borderRadius: '8px',
                          border: 'none',
                          backgroundColor: selectedWidget.sizePreset === p ? '#f2f1eb' : 'rgba(255,255,255,0.1)',
                          color: selectedWidget.sizePreset === p ? '#121216' : '#ffffff',
                          fontSize: '11px',
                          fontWeight: 800,
                          cursor: 'pointer'
                        }}
                      >
                        {p}
                      </button>
                    ))}
                  </div>
                  <div style={{ display: 'flex', gap: '5px' }}>
                    <button
                      className="aura-no-drag"
                      onClick={() => onSelectWidget(null)}
                      style={{ flex: 1, height: '27px', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.14)', backgroundColor: 'rgba(255,255,255,0.06)', color: '#fff', fontSize: '10.5px', fontWeight: 700, cursor: 'pointer' }}
                    >
                      ← Back
                    </button>
                    <button
                      className="aura-no-drag"
                      onClick={() => { onRemoveWidget(selectedWidget.id); onSelectWidget(null); }}
                      style={{ height: '27px', padding: '0 9px', borderRadius: '8px', border: 'none', backgroundColor: 'rgba(239,68,68,0.24)', color: '#fca5a5', fontSize: '10.5px', fontWeight: 700, cursor: 'pointer' }}
                    >
                      Delete
                    </button>
                  </div>
                </BentoCard>

                <BentoCard style={{ padding: '9px 11px', gap: '7px', flexShrink: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
                    <span style={{ fontSize: '10.5px', fontWeight: 700, color: 'rgba(255,255,255,0.7)', width: '44px' }}>Surface</span>
                    <PillSelector
                      compact
                      value={selectedWidget.surface}
                      onChange={(surface) => onUpdateWidget(selectedWidget.id, { surface })}
                      options={SURFACE_STYLES.map((s) => ({ value: s.id, label: s.label }))}
                    />
                  </div>
                  {selectedWidget.type === 'clock' && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
                      <span style={{ fontSize: '10.5px', fontWeight: 700, color: 'rgba(255,255,255,0.7)', width: '44px' }}>Face</span>
                      <PillSelector
                        compact
                        value={selectedWidget.clockStyle}
                        onChange={(clockStyle) => onUpdateWidget(selectedWidget.id, { clockStyle })}
                        options={CLOCK_STYLES.map((c) => ({ value: c.id, label: c.label }))}
                      />
                      <button
                        className="aura-no-drag"
                        onClick={() => onUpdateWidget(selectedWidget.id, { clock24h: selectedWidget.clock24h === false })}
                        style={{ height: '25px', padding: '0 8px', borderRadius: '7px', border: 'none', backgroundColor: 'rgba(255,255,255,0.12)', color: '#fff', fontSize: '10.5px', fontWeight: 700, cursor: 'pointer' }}
                      >
                        {selectedWidget.clock24h !== false ? '24h' : '12h'}
                      </button>
                    </div>
                  )}
                  {selectedWidget.type === 'photo' && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                      <button
                        className="aura-no-drag"
                        onClick={() => uploadPhotoRef.current?.click()}
                        style={{ height: '27px', padding: '0 12px', borderRadius: '8px', border: 'none', backgroundColor: '#f2f1eb', color: '#121216', fontSize: '11px', fontWeight: 800, cursor: 'pointer' }}
                      >
                        Choose Photo
                      </button>
                      <input ref={uploadPhotoRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={handleUploadWidgetPhoto} />
                      <ToggleRow
                        label="Date Badge"
                        checked={selectedWidget.showDateBadge !== false}
                        onChange={(showDateBadge) => onUpdateWidget(selectedWidget.id, { showDateBadge })}
                      />
                    </div>
                  )}
                </BentoCard>

                <BentoCard style={{ width: '234px', padding: '9px 11px', gap: '5px', flexShrink: 0 }}>
                  <SliderControl label="Scale" value={selectedWidget.scale ?? 100} min={70} max={140} onChange={(scale) => onUpdateWidget(selectedWidget.id, { scale })} />
                  <SliderControl label="Opacity" value={selectedWidget.opacity ?? 84} min={15} max={100} onChange={(opacity) => onUpdateWidget(selectedWidget.id, { opacity })} />
                  <SliderControl label="Blur" value={selectedWidget.blur ?? 30} min={0} max={48} suffix="px" onChange={(blur) => onUpdateWidget(selectedWidget.id, { blur })} />
                </BentoCard>

                <BentoCard style={{ padding: '9px 11px', gap: '8px', flexShrink: 0 }}>
                  <ColorSwatchRow
                    label="Accent"
                    value={selectedWidget.accentColor || settings.theme.accentColor}
                    defaults={DEFAULT_ACCENTS}
                    onChange={(accentColor) => onUpdateWidget(selectedWidget.id, { accentColor })}
                  />
                  <ColorSwatchRow
                    label="Text"
                    value={selectedWidget.textColor || '#ffffff'}
                    defaults={DEFAULT_TEXTS}
                    onChange={(textColor) => onUpdateWidget(selectedWidget.id, { textColor })}
                  />
                </BentoCard>
              </div>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: compactMode ? `repeat(${WIDGET_CATALOG.length}, 130px) 170px` : '1fr 220px', gap: '12px', width: '100%' }}>
                <div style={{ display: 'grid', gridTemplateColumns: compactMode ? `repeat(${WIDGET_CATALOG.length}, 130px)` : 'repeat(4, minmax(0, 1fr))', gap: '10px' }}>
                  {WIDGET_CATALOG.map((item) => {
                    const count = settings.widgets.filter((w) => w.type === item.type).length;
                    return (
                      <button
                        key={item.type}
                        className="aura-no-drag"
                        onClick={() => {
                          const id = onAddWidget(item.type);
                          onSelectWidget(id);
                        }}
                        style={{
                          height: compactMode ? '106px' : '124px',
                          borderRadius: '18px',
                          border: count > 0 ? '1px solid rgba(48, 209, 88, 0.5)' : '1px solid rgba(255, 255, 255, 0.12)',
                          background: count > 0
                            ? 'linear-gradient(145deg, rgba(48,209,88,0.16) 0%, rgba(16,185,129,0.05) 100%)'
                            : 'linear-gradient(145deg, rgba(255,255,255,0.07) 0%, rgba(255,255,255,0.025) 100%)',
                          padding: '12px 13px',
                          textAlign: 'left',
                          display: 'flex',
                          flexDirection: 'column',
                          justifyContent: 'space-between',
                          cursor: 'pointer'
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
                          <span style={{ fontSize: '13px', fontWeight: 800, color: '#ffffff' }}>{item.label}</span>
                          <span
                            style={{
                              fontSize: '10.5px',
                              fontWeight: 800,
                              padding: '2px 7px',
                              borderRadius: '999px',
                              backgroundColor: count > 0 ? 'rgba(48,209,88,0.22)' : 'rgba(255,255,255,0.1)',
                              color: count > 0 ? '#4ade80' : '#cbd5e1'
                            }}
                          >
                            {count > 0 ? `${count} on` : '+ Add'}
                          </span>
                        </div>
                        <span style={{ fontSize: '10.5px', color: 'rgba(255,255,255,0.58)', lineHeight: 1.35 }}>{item.desc}</span>
                        <span style={{ fontSize: '10px', fontWeight: 700, color: '#7dd3fc' }}>Tap to add &amp; style →</span>
                      </button>
                    );
                  })}
                </div>

                <BentoCard title="Canvas Actions" subtitle="Quick layout tools" style={{ justifyContent: 'space-between' }}>
                  <p style={{ fontSize: '11px', color: 'rgba(255,255,255,0.55)', lineHeight: 1.45 }}>
                    Tap any widget on your dashboard to inspect its glass surface, colors, and scale live.
                  </p>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '7px' }}>
                    <button
                      className="aura-no-drag"
                      onClick={onResetLayout}
                      style={{ height: '34px', borderRadius: '11px', border: '1px solid rgba(255,255,255,0.15)', backgroundColor: 'rgba(255,255,255,0.09)', color: '#ffffff', fontSize: '11.5px', fontWeight: 700, cursor: 'pointer' }}
                    >
                      Restore Default Layout
                    </button>
                    <button
                      className="aura-no-drag"
                      onClick={onClearWidgets}
                      style={{ height: '34px', borderRadius: '11px', border: '1px solid rgba(248,113,113,0.35)', backgroundColor: 'rgba(239,68,68,0.16)', color: '#fca5a5', fontSize: '11.5px', fontWeight: 700, cursor: 'pointer' }}
                    >
                      Clear to Bare Wallpaper
                    </button>
                  </div>
                </BentoCard>
              </div>
            )
          )}

          {/* ── 2. ISLAND TAB (Configure Notch Settings + Notch Apps) ── */}
          {tab === 'island' && (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1.15fr', gap: '12px', width: '100%', minWidth: compactMode ? '1120px' : 0 }}>
              <BentoCard title="Idle Behavior & Pet" subtitle="Resting pill state">
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                  <span style={{ fontSize: '11.5px', fontWeight: 600, color: 'rgba(255,255,255,0.78)' }}>Idle Display</span>
                  <select
                    className="aura-no-drag"
                    value={settings.island.idleDisplay}
                    onChange={(e) => onUpdateIsland({ idleDisplay: e.target.value })}
                    style={{ backgroundColor: '#1f2027', color: '#ffffff', fontSize: '11.5px', fontWeight: 600, borderRadius: '9px', padding: '6px 10px', border: '1px solid rgba(255,255,255,0.16)', outline: 'none', cursor: 'pointer' }}
                  >
                    <option value="island">Nothing, just the island</option>
                    <option value="clock">Clock</option>
                    <option value="telemetry">Telemetry</option>
                    <option value="pet">Pet</option>
                  </select>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  <span style={{ fontSize: '11px', fontWeight: 600, color: 'rgba(255,255,255,0.65)' }}>Resting Island Pet</span>
                  <PillSelector
                    value={settings.island.pet}
                    onChange={(pet) => onUpdateIsland({ pet, idleDisplay: pet === 'none' ? 'island' : 'pet' })}
                    options={[{ value: 'none', label: 'None' }, { value: 'cat', label: 'Cat' }, { value: 'dog', label: 'Dog' }, { value: 'bunny', label: 'Bunny' }]}
                  />
                </div>
                <div style={{ borderTop: '1px solid rgba(255,255,255,0.08)', paddingTop: '10px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  <ToggleRow label="Album Cover Art Glow" hint="Blurred cover backdrop behind Music notch" checked={settings.island.dynamicTint} onChange={(dynamicTint) => onUpdateIsland({ dynamicTint })} />
                  <ToggleRow label="Tap Outside to Collapse" hint="Auto-hide expanded tray on outside tap" checked={settings.island.tapOutsideCollapse} onChange={(tapOutsideCollapse) => onUpdateIsland({ tapOutsideCollapse })} />
                </div>
              </BentoCard>

              <BentoCard title="Apps in Dynamic Notch" subtitle="Independent from Dock">
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', maxHeight: '180px', overflowY: 'auto' }}>
                  {(settings.island?.apps || []).map((appItem) => (
                    <div
                      key={appItem.id || appItem.name}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        backgroundColor: 'rgba(255,255,255,0.06)',
                        padding: '6px 10px',
                        borderRadius: '9px'
                      }}
                    >
                      <span style={{ fontSize: '11.5px', fontWeight: 700, color: '#fff' }}>{appItem.name}</span>
                      <button
                        onClick={() => onRemoveNotchApp(appItem.id)}
                        style={{ border: 'none', backgroundColor: 'transparent', color: '#f87171', fontWeight: 900, cursor: 'pointer', fontSize: '13px' }}
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
                <button
                  onClick={async () => {
                    const picked = await window.electronAPI?.selectExecutable?.();
                    if (picked?.fileName) {
                      onAddNotchApp({ name: picked.fileName, target: picked.filePath });
                    }
                  }}
                  style={{
                    height: '32px',
                    borderRadius: '9px',
                    border: '1.5px dashed rgba(255,255,255,0.22)',
                    backgroundColor: 'rgba(255,255,255,0.04)',
                    color: '#fff',
                    fontSize: '11px',
                    fontWeight: 700,
                    cursor: 'pointer'
                  }}
                >
                  + Add Notch App (.exe)
                </button>
              </BentoCard>

              <BentoCard title="Visible Notch Panels" subtitle="11 modular trays">
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '6px' }}>
                  {NOTCH_PANELS.map((p) => {
                    const on = settings.island.visiblePanels?.[p.id] !== false;
                    return (
                      <button
                        key={p.id}
                        className="aura-no-drag"
                        onClick={() => onToggleIslandPanel(p.id)}
                        style={{
                          height: '30px',
                          borderRadius: '9px',
                          fontSize: '10.5px',
                          fontWeight: 700,
                          cursor: p.id === 'settings' ? 'default' : 'pointer',
                          border: on ? '1px solid rgba(48,209,88,0.5)' : '1px solid rgba(255,255,255,0.1)',
                          backgroundColor: on ? 'rgba(48,209,88,0.16)' : 'rgba(255,255,255,0.04)',
                          color: on ? '#bbf7d0' : 'rgba(255,255,255,0.45)'
                        }}
                      >
                        {p.label}
                      </button>
                    );
                  })}
                </div>
              </BentoCard>
            </div>
          )}

          {/* ── 3. DOCK TAB (Configure Surface + Manage Apps on Dock) ── */}
          {tab === 'dock' && (
            <div style={{ display: 'grid', gridTemplateColumns: '1.1fr 1fr 1.15fr', gap: '12px', width: '100%', minWidth: compactMode ? '1020px' : 0 }}>
              <BentoCard title="Dock Surface Style" subtitle="5 materials">
                <PillSelector
                  value={settings.dock.style}
                  onChange={(style) => onUpdateDock({ style })}
                  options={[
                    { value: 'liquid', label: 'Liquid Glass' },
                    { value: 'dark', label: 'Frosted Dark' },
                    { value: 'oled', label: 'Pure OLED' },
                    { value: 'floating', label: 'Floating Pill' },
                    { value: 'minimal', label: 'Minimal' }
                  ]}
                />
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', marginTop: '6px' }}>
                  <span style={{ fontSize: '11px', fontWeight: 600, color: 'rgba(255,255,255,0.65)' }}>Icon Spacing</span>
                  <PillSelector
                    value={settings.dock.spacing}
                    onChange={(spacing) => onUpdateDock({ spacing })}
                    options={[{ value: 'compact', label: 'Compact' }, { value: 'normal', label: 'Normal' }, { value: 'wide', label: 'Wide' }]}
                  />
                </div>
                <SliderControl label="Dock Scale" value={settings.dock.scale} min={75} max={120} onChange={(scale) => onUpdateDock({ scale })} />
              </BentoCard>

              <BentoCard title="Dock Glass & Behavior" subtitle="Interaction tuning">
                <SliderControl label="Opacity" value={settings.dock.opacity} min={20} max={100} onChange={(opacity) => onUpdateDock({ opacity })} />
                <SliderControl label="Glass Blur" value={settings.dock.blur} min={0} max={48} suffix="px" onChange={(blur) => onUpdateDock({ blur })} />
                <ToggleRow label="Hover Magnification" hint="Smooth wave zoom on cursor hover" checked={settings.dock.magnify} onChange={(magnify) => onUpdateDock({ magnify })} />
                <ToggleRow label="Active App Dots" hint="Show indicator dot under running apps" checked={settings.dock.showDots} onChange={(showDots) => onUpdateDock({ showDots })} />
              </BentoCard>

              {/* Editable Apps on Dock */}
              <BentoCard title="Apps on Bottom Dock" subtitle="Independent from Notch">
                <div style={{ display: 'flex', flexDirection: 'column', gap: '5px', maxHeight: '180px', overflowY: 'auto' }}>
                  {(settings.dock?.apps || []).map((appItem) => (
                    <div
                      key={appItem.id || appItem.name}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        backgroundColor: 'rgba(255,255,255,0.06)',
                        padding: '6px 10px',
                        borderRadius: '9px'
                      }}
                    >
                      <span style={{ fontSize: '11.5px', fontWeight: 700, color: '#fff' }}>{appItem.name}</span>
                      <button
                        onClick={() => onRemoveDockApp(appItem.id)}
                        style={{ border: 'none', backgroundColor: 'transparent', color: '#f87171', fontWeight: 900, cursor: 'pointer', fontSize: '13px' }}
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
                <button
                  onClick={async () => {
                    const picked = await window.electronAPI?.selectExecutable?.();
                    if (picked?.fileName) {
                      onAddDockApp({ name: picked.fileName, target: picked.filePath });
                    }
                  }}
                  style={{
                    height: '32px',
                    borderRadius: '9px',
                    border: '1.5px dashed rgba(255,255,255,0.22)',
                    backgroundColor: 'rgba(255,255,255,0.04)',
                    color: '#fff',
                    fontSize: '11px',
                    fontWeight: 700,
                    cursor: 'pointer'
                  }}
                >
                  + Add Dock App (.exe)
                </button>
              </BentoCard>
            </div>
          )}

          {/* ── 4. APPEARANCE TAB ── */}
          {tab === 'appearance' && (
            <div style={{ display: 'grid', gridTemplateColumns: '1.1fr 1.15fr 1fr', gap: '12px', width: '100%', minWidth: compactMode ? '1060px' : 0 }}>
              <BentoCard title="Accent & Glow" subtitle="Live CSS variables">
                <ColorSwatchRow
                  large
                  value={settings.theme.accentColor}
                  defaults={DEFAULT_ACCENTS}
                  onChange={(accentColor) => onUpdateTheme({ accentColor })}
                />
                <SliderControl
                  label="Glow"
                  value={settings.theme.accentGlow ?? 55}
                  min={0}
                  max={100}
                  onChange={(accentGlow) => onUpdateTheme({ accentGlow })}
                />
                <ToggleRow
                  label="OLED High-Contrast"
                  hint="Crisper borders & deeper shadow contrast"
                  checked={settings.theme.oledHighContrast}
                  onChange={(oledHighContrast) => onUpdateTheme({ oledHighContrast })}
                />
              </BentoCard>

              <BentoCard title="Dynamic Notch & Glass" subtitle="Real-time glassmorphism">
                <SliderControl
                  label="Notch Opacity"
                  value={settings.theme.notchOpacity ?? 92}
                  min={35}
                  max={100}
                  onChange={(notchOpacity) => onUpdateTheme({ notchOpacity })}
                />
                <SliderControl
                  label="Notch Blur"
                  value={settings.theme.notchBlur ?? 42}
                  min={0}
                  max={60}
                  suffix="px"
                  onChange={(notchBlur) => onUpdateTheme({ notchBlur })}
                />
                <SliderControl
                  label="Widget Blur"
                  value={settings.theme.globalBlur ?? 30}
                  min={0}
                  max={48}
                  suffix="px"
                  onChange={(globalBlur) => onUpdateTheme({ globalBlur })}
                />
              </BentoCard>

              <BentoCard title="Layout & Geometry" subtitle="One-tap presets">
                <PillSelector
                  compact
                  value={settings.theme.activePreset || 'balanced'}
                  onChange={(presetId) => {
                    onApplyLayoutPreset?.(presetId);
                    flash(`Applied ${presetId} layout`);
                  }}
                  options={LAYOUT_PRESETS.map((p) => ({ value: p.id, label: p.label }))}
                />
                <div style={{ display: 'flex', flexDirection: 'column', gap: '5px', marginTop: '4px' }}>
                  <span style={{ fontSize: '10.5px', fontWeight: 700, color: 'rgba(255,255,255,0.65)' }}>Corner Radius</span>
                  <PillSelector
                    compact
                    value={settings.theme.cornerRadius}
                    onChange={(cornerRadius) => onUpdateTheme({ cornerRadius })}
                    options={[
                      { value: 'sharp', label: 'Sharp' },
                      { value: 'rounded', label: 'Rounded' },
                      { value: 'squircle', label: 'Squircle' },
                      { value: 'pill', label: 'Pill' }
                    ]}
                  />
                </div>
              </BentoCard>
            </div>
          )}

          {/* ── 5. WALLPAPER TAB ── */}
          {tab === 'wallpaper' && (
            <div style={{ display: 'grid', gridTemplateColumns: '1.65fr 1fr', gap: '14px', width: '100%', minWidth: compactMode ? '1060px' : 0 }}>
              <BentoCard
                title="Wallpaper Library"
                subtitle={categories.length > 1 ? 'Filter by folder' : 'src/assets/wallpapers/'}
                style={{ minHeight: 0 }}
              >
                {categories.length > 1 && (
                  <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                    {categories.map((cat) => (
                      <button
                        key={cat}
                        className="aura-no-drag"
                        onClick={() => setWallCategory(cat)}
                        style={{
                          border: 'none',
                          borderRadius: '999px',
                          padding: '4px 11px',
                          backgroundColor: wallCategory === cat ? '#f2f1eb' : 'rgba(255,255,255,0.09)',
                          color: wallCategory === cat ? '#121216' : 'rgba(255,255,255,0.75)',
                          fontSize: '10.5px',
                          fontWeight: 700,
                          cursor: 'pointer'
                        }}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                )}

                <div
                  className="aura-scroll"
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fill, minmax(146px, 1fr))',
                    gap: '10px',
                    maxHeight: compactMode ? '92px' : '210px',
                    overflowY: 'auto',
                    paddingRight: '4px'
                  }}
                >
                  <button
                    className="aura-no-drag"
                    onClick={handleSyncWindowsWallpaper}
                    style={{
                      height: '86px',
                      borderRadius: '14px',
                      overflow: 'hidden',
                      position: 'relative',
                      padding: 0,
                      cursor: 'pointer',
                      border: settings.wallpaper.source === 'windows' ? `2.5px solid ${settings.theme.accentColor}` : '1px solid rgba(255,255,255,0.18)',
                      backgroundColor: '#11131a'
                    }}
                  >
                    {(windowsWallPreview || (settings.wallpaper.source === 'windows' && settings.wallpaper.url)) && (
                      <img
                        src={windowsWallPreview || settings.wallpaper.url}
                        alt=""
                        style={{ width: '100%', height: '100%', objectFit: 'cover', opacity: 0.85 }}
                      />
                    )}
                    <div
                      style={{
                        position: 'absolute',
                        inset: 0,
                        background: 'linear-gradient(180deg, rgba(0,0,0,0.15) 0%, rgba(0,0,0,0.82) 100%)',
                        padding: '8px 10px',
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'space-between',
                        textAlign: 'left'
                      }}
                    >
                      <span style={{ alignSelf: 'flex-start', fontSize: '9px', fontWeight: 800, backgroundColor: '#0a84ff', color: '#fff', padding: '2px 7px', borderRadius: '999px' }}>
                        DEFAULT
                      </span>
                      <div>
                        <div style={{ fontSize: '11.5px', fontWeight: 800, color: '#ffffff' }}>Main PC Screen</div>
                        <div style={{ fontSize: '9.5px', color: 'rgba(255,255,255,0.7)' }}>Tap to sync Windows</div>
                      </div>
                    </div>
                  </button>

                  <button
                    className="aura-no-drag"
                    onClick={() => uploadWallRef.current?.click()}
                    style={{
                      height: '86px',
                      borderRadius: '14px',
                      border: '1.5px dashed rgba(255,255,255,0.28)',
                      backgroundColor: 'rgba(255,255,255,0.04)',
                      color: '#ffffff',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '4px',
                      cursor: 'pointer'
                    }}
                  >
                    <span style={{ fontSize: '20px', fontWeight: 700, lineHeight: 1 }}>+</span>
                    <span style={{ fontSize: '11px', fontWeight: 700 }}>Upload Image</span>
                    <span style={{ fontSize: '9.5px', color: 'rgba(255,255,255,0.5)' }}>JPG / PNG / WebP</span>
                  </button>
                  <input ref={uploadWallRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={handleUploadWallpaper} />

                  {visibleWallpapers.map((wp) => {
                    const active = settings.wallpaper.source === 'builtin' && settings.wallpaper.url === wp.url;
                    return (
                      <button
                        key={wp.id}
                        className="aura-no-drag"
                        onClick={() => {
                          onUpdateWallpaper({ source: 'builtin', url: wp.url, posX: 50, posY: 50, zoom: 100 });
                          flash(`Applied ${wp.label}`);
                        }}
                        style={{
                          height: '86px',
                          borderRadius: '14px',
                          overflow: 'hidden',
                          position: 'relative',
                          padding: 0,
                          cursor: 'pointer',
                          border: active ? `2.5px solid ${settings.theme.accentColor}` : '1px solid rgba(255,255,255,0.14)',
                          backgroundColor: '#11131a'
                        }}
                      >
                        <img src={wp.url} alt={wp.label} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                      </button>
                    );
                  })}
                </div>
              </BentoCard>

              <BentoCard title="Framing & Adjustments" subtitle="1920 × 480 crop">
                <div style={{ display: 'flex', gap: '8px' }}>
                  <button
                    className="aura-no-drag"
                    onClick={onStartWallpaperDrag}
                    style={{
                      flex: 1,
                      height: '36px',
                      borderRadius: '11px',
                      border: 'none',
                      background: 'linear-gradient(135deg, #34d399, #10b981)',
                      color: '#04120b',
                      fontSize: '12px',
                      fontWeight: 900,
                      cursor: 'pointer'
                    }}
                  >
                    ✋ Drag-to-Reframe
                  </button>
                  <button
                    className="aura-no-drag"
                    onClick={() => onUpdateWallpaper({ posX: 50, posY: 50, zoom: 100, brightness: 100, blur: 0 })}
                    style={{ height: '36px', padding: '0 13px', borderRadius: '11px', border: '1px solid rgba(255,255,255,0.14)', backgroundColor: 'rgba(255,255,255,0.08)', color: '#ffffff', fontSize: '11.5px', fontWeight: 700, cursor: 'pointer' }}
                  >
                    Reset
                  </button>
                </div>

                <SliderControl label="Zoom" value={settings.wallpaper.zoom} min={40} max={260} onChange={(zoom) => onUpdateWallpaper({ zoom })} />
                <SliderControl label="Brightness" value={settings.wallpaper.brightness} min={30} max={140} onChange={(brightness) => onUpdateWallpaper({ brightness })} />
                <SliderControl label="BG Blur" value={settings.wallpaper.blur} min={0} max={24} suffix="px" onChange={(blur) => onUpdateWallpaper({ blur })} />
                {!compactMode && (
                  <>
                    <SliderControl label="Pan X" value={settings.wallpaper.posX} min={0} max={100} onChange={(posX) => onUpdateWallpaper({ posX })} />
                    <SliderControl label="Pan Y" value={settings.wallpaper.posY} min={0} max={100} onChange={(posY) => onUpdateWallpaper({ posY })} />
                  </>
                )}
              </BentoCard>
            </div>
          )}

          {/* ── 6. GENERAL TAB ── */}
          {tab === 'general' && (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px', width: '100%', minWidth: compactMode ? '780px' : 0 }}>
              <BentoCard title="Backup & Restore" subtitle="JSON configuration">
                <p style={{ fontSize: '11.5px', color: 'rgba(255,255,255,0.58)', lineHeight: 1.45 }}>
                  Export your entire AuraBar layout, custom dock apps, notch apps, widget styles, and preferences.
                </p>
                <div style={{ display: 'flex', gap: '10px' }}>
                  <button
                    className="aura-no-drag"
                    onClick={handleExport}
                    style={{ flex: 1, height: '42px', borderRadius: '12px', border: '1px solid rgba(56,189,248,0.4)', backgroundColor: 'rgba(14,165,233,0.18)', color: '#bae6fd', fontSize: '12px', fontWeight: 800, cursor: 'pointer' }}
                  >
                    Export JSON Config
                  </button>
                  <button
                    className="aura-no-drag"
                    onClick={() => importRef.current?.click()}
                    style={{ flex: 1, height: '42px', borderRadius: '12px', border: '1px solid rgba(52,211,153,0.4)', backgroundColor: 'rgba(16,185,129,0.18)', color: '#a7f3d0', fontSize: '12px', fontWeight: 800, cursor: 'pointer' }}
                  >
                    Import JSON Config
                  </button>
                  <input ref={importRef} type="file" accept="application/json" style={{ display: 'none' }} onChange={handleImport} />
                </div>
              </BentoCard>

              <BentoCard title="Reset Options" subtitle="Factory defaults">
                <p style={{ fontSize: '11.5px', color: 'rgba(255,255,255,0.58)', lineHeight: 1.45 }}>
                  Reset your home screen widgets or restore all Studio settings and apps to defaults.
                </p>
                <div style={{ display: 'flex', gap: '10px' }}>
                  <button
                    className="aura-no-drag"
                    onClick={() => { onResetLayout(); flash('Layout reset to default'); }}
                    style={{ flex: 1, height: '42px', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.16)', backgroundColor: 'rgba(255,255,255,0.09)', color: '#ffffff', fontSize: '12px', fontWeight: 800, cursor: 'pointer' }}
                  >
                    Reset Layout
                  </button>
                  <button
                    className="aura-no-drag"
                    onClick={() => { onResetAll(); flash('All settings restored'); }}
                    style={{ flex: 1, height: '42px', borderRadius: '12px', border: '1px solid rgba(248,113,113,0.4)', backgroundColor: 'rgba(239,68,68,0.18)', color: '#fecaca', fontSize: '12px', fontWeight: 800, cursor: 'pointer' }}
                  >
                    Reset All Settings
                  </button>
                </div>
              </BentoCard>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}