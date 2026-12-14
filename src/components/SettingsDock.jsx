import React, { useState, useEffect, useRef } from 'react';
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
  const fileName = (filePath.split('/').pop() || 'Wallpaper').replace(/\.[^/.]+$/, '');
  return { id: filePath, url, label: fileName.replace(/[_-]+/g, ' ') };
});

const DEFAULT_ACCENTS = ['#f47292', '#38bdf8', '#ffffff'];
const DEFAULT_TEXTS = ['#ffffff', '#fef08a', '#0f172a'];

const NAV_TABS = [
  { id: 'widgets', label: 'Widgets' },
  { id: 'island', label: 'Notch' },
  { id: 'dock', label: 'Dock' },
  { id: 'appearance', label: 'Appearance' },
  { id: 'wallpaper', label: 'Wallpaper' },
  { id: 'general', label: 'General' }
];

function SectionCard({ title, children, style = {} }) {
  return (
    <div className="aura-card" style={{ padding: '10px 12px', display: 'flex', flexDirection: 'column', gap: '8px', minWidth: 0, ...style }}>
      {title && <div style={{ fontSize: '12px', fontWeight: 700 }}>{title}</div>}
      {children}
    </div>
  );
}

function SegmentedControl({ options, value, onChange }) {
  return (
    <div style={{ display: 'inline-flex', flexWrap: 'wrap', gap: '3px', backgroundColor: 'rgba(0,0,0,0.28)', borderRadius: '9px', padding: '3px' }}>
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            className="aura-no-drag"
            onClick={() => onChange(opt.value)}
            style={{
              border: 'none',
              borderRadius: '7px',
              padding: '4px 9px',
              backgroundColor: active ? 'var(--aura-pill-light)' : 'transparent',
              color: active ? 'var(--aura-text-inverse)' : 'var(--aura-text-muted)',
              fontSize: '11px',
              fontWeight: 700,
              cursor: 'pointer'
            }}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

function SliderRow({ label, value, min, max, suffix = '%', onChange }) {
  return (
    <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '11px' }}>
      <span style={{ width: '74px', color: 'var(--aura-text-muted)', flexShrink: 0 }}>{label}</span>
      <input
        type="range"
        min={min}
        max={max}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="aura-no-drag aura-slider"
        style={{ flex: 1, minWidth: 0 }}
      />
      <span style={{ width: '38px', textAlign: 'right', fontWeight: 700, fontVariantNumeric: 'tabular-nums', flexShrink: 0 }}>
        {value}{suffix}
      </span>
    </label>
  );
}

function ToggleRow({ label, checked, onChange }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
      <span style={{ fontSize: '11.5px', fontWeight: 600 }}>{label}</span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        className="aura-no-drag"
        onClick={() => onChange(!checked)}
        style={{
          width: '38px',
          height: '22px',
          borderRadius: '999px',
          border: 'none',
          padding: '2px',
          backgroundColor: checked ? 'var(--aura-positive)' : 'var(--aura-surface-hover)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: checked ? 'flex-end' : 'flex-start',
          cursor: 'pointer',
          flexShrink: 0
        }}
      >
        <span style={{ width: '18px', height: '18px', borderRadius: '50%', backgroundColor: 'var(--aura-text)' }} />
      </button>
    </div>
  );
}

function ColorRow({ label, value, defaults, onChange }) {
  const safeVal = value || defaults[0];
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
      {label && <span style={{ fontSize: '11px', color: 'var(--aura-text-muted)', width: '44px' }}>{label}</span>}
      {defaults.map((hex) => (
        <button
          key={hex}
          type="button"
          aria-label={`Select color ${hex}`}
          onClick={() => onChange(hex)}
          style={{
            width: '22px',
            height: '22px',
            borderRadius: '50%',
            backgroundColor: hex,
            border: safeVal.toLowerCase() === hex.toLowerCase() ? '2px solid var(--aura-positive)' : '1px solid var(--aura-border-strong)',
            cursor: 'pointer'
          }}
        />
      ))}
      <label className="aura-btn" style={{ position: 'relative', height: '24px', padding: '0 8px', display: 'inline-flex', alignItems: 'center', fontSize: '10.5px', fontWeight: 700 }}>
        Custom
        <input type="color" value={safeVal} onChange={(e) => onChange(e.target.value)} style={{ position: 'absolute', inset: 0, opacity: 0, cursor: 'pointer' }} />
      </label>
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
  const [compactMode, setCompactMode] = useState(false);
  const [toast, setToast] = useState('');
  const [windowsWallPreview, setWindowsWallPreview] = useState('');

  const importRef = useRef(null);
  const uploadWallRef = useRef(null);
  const uploadPhotoRef = useRef(null);

  useEffect(() => { setTab(initialTab); }, [initialTab]);
  useEffect(() => { if (editMode || selectedWidgetId) setCompactMode(true); }, [editMode, selectedWidgetId]);

  useEffect(() => {
    if (tab !== 'wallpaper' || windowsWallPreview) return;
    window.electronAPI?.getWindowsWallpaper?.()
      .then((res) => res?.dataUrl && setWindowsWallPreview(res.dataUrl))
      .catch((err) => console.warn('[AuraBar] Wallpaper preview failed:', err.message));
  }, [tab, windowsWallPreview]);

  const selectedWidget = settings.widgets.find((w) => w.id === selectedWidgetId) || null;
  const flash = (msg) => { setToast(msg); setTimeout(() => setToast(''), 2000); };

  const handleSyncWindowsWallpaper = async () => {
    try {
      const res = await window.electronAPI?.getWindowsWallpaper?.();
      if (res?.dataUrl) {
        setWindowsWallPreview(res.dataUrl);
        onUpdateWallpaper({ source: 'windows', url: res.dataUrl, posX: 50, posY: 50, zoom: 100 });
        flash('Synced Windows wallpaper');
      }
    } catch (err) {
      console.warn('[AuraBar] Wallpaper sync error:', err.message);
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

  const handleExport = () => {
    const blob = new Blob([onExportJson()], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'aurabar-config.json';
    a.click();
    URL.revokeObjectURL(url);
    flash('Exported config');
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

  const pickApp = async (onAdd) => {
    try {
      const picked = await window.electronAPI?.selectExecutable?.();
      if (picked?.fileName) onAdd({ name: picked.fileName, target: picked.filePath });
    } catch (err) {
      console.warn('[AuraBar] App picker failed:', err.message);
    }
  };

  return (
    <div
      className="aura-no-drag"
      onPointerDown={(e) => e.stopPropagation()}
      style={{
        position: 'fixed',
        bottom: '8px',
        left: '50%',
        transform: 'translateX(-50%)',
        width: 'min(920px, calc(100% - 20px))',
        height: compactMode ? '164px' : 'min(324px, calc(100vh - 50px))',
        zIndex: 85,
        backgroundColor: 'var(--aura-surface-strong)',
        backdropFilter: 'blur(26px)',
        WebkitBackdropFilter: 'blur(26px)',
        borderRadius: '20px',
        border: '1px solid var(--aura-border)',
        boxShadow: 'var(--aura-shadow)',
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden'
      }}
    >
      {/* Top Bar: Tabs + Actions (Replaces cramped left sidebar) */}
      <div
        style={{
          minHeight: '42px',
          padding: '6px 12px',
          borderBottom: '1px solid var(--aura-border)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '8px',
          flexShrink: 0
        }}
      >
        <div role="tablist" aria-label="Settings sections" style={{ display: 'flex', gap: '4px', overflowX: 'auto' }}>
          {NAV_TABS.map((t) => {
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setTab(t.id);
                  if (t.id !== 'widgets' && compactMode && !editMode) setCompactMode(false);
                }}
                style={{
                  border: 'none',
                  borderRadius: '8px',
                  padding: '5px 10px',
                  backgroundColor: active ? 'var(--aura-surface-hover)' : 'transparent',
                  color: active ? 'var(--aura-text)' : 'var(--aura-text-muted)',
                  fontSize: '12px',
                  fontWeight: active ? 700 : 600,
                  cursor: 'pointer',
                  whiteSpace: 'nowrap'
                }}
              >
                {t.label}
              </button>
            );
          })}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexShrink: 0 }}>
          {toast && <span style={{ fontSize: '11px', fontWeight: 700, color: 'var(--aura-positive)' }}>{toast}</span>}
          <button type="button" className="aura-btn" onClick={() => setCompactMode((c) => !c)} style={{ padding: '5px 10px', fontSize: '11px', fontWeight: 600 }}>
            {compactMode ? 'Expand' : 'Compact'}
          </button>
          <button
            type="button"
            className="aura-btn"
            onClick={onToggleEditMode}
            style={{
              padding: '5px 10px',
              fontSize: '11px',
              fontWeight: 600,
              borderColor: editMode ? 'var(--aura-positive)' : undefined,
              color: editMode ? 'var(--aura-positive)' : undefined
            }}
          >
            {editMode ? 'Editing' : 'Edit home'}
          </button>
          <button type="button" className="aura-btn-primary" onClick={onClose} style={{ padding: '5px 13px', fontSize: '11.5px' }}>
            Done
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="aura-scroll" style={{ flex: 1, padding: '10px 12px', overflowY: 'auto', minHeight: 0 }}>
        {/* 1. WIDGETS */}
        {tab === 'widgets' && (
          selectedWidget ? (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: '10px' }}>
              <SectionCard title={`${selectedWidget.type} layout`}>
                <div style={{ display: 'flex', gap: '5px' }}>
                  {[{ p: 'S', s: 84 }, { p: 'M', s: 100 }, { p: 'L', s: 116 }].map(({ p, s }) => (
                    <button
                      key={p}
                      type="button"
                      className={selectedWidget.sizePreset === p ? 'aura-btn-primary' : 'aura-btn'}
                      onClick={() => onUpdateWidget(selectedWidget.id, { sizePreset: p, scale: s })}
                      style={{ flex: 1, height: '28px', fontSize: '11px' }}
                    >
                      {p}
                    </button>
                  ))}
                </div>
                <div style={{ display: 'flex', gap: '6px' }}>
                  <button type="button" className="aura-btn" onClick={() => onSelectWidget(null)} style={{ flex: 1, height: '28px', fontSize: '11px' }}>
                    All widgets
                  </button>
                  <button
                    type="button"
                    className="aura-btn"
                    onClick={() => { onRemoveWidget(selectedWidget.id); onSelectWidget(null); }}
                    style={{ height: '28px', padding: '0 10px', fontSize: '11px', color: 'var(--aura-danger)' }}
                  >
                    Delete
                  </button>
                </div>
              </SectionCard>

              <SectionCard title="Surface & style">
                <SegmentedControl
                  value={selectedWidget.surface}
                  onChange={(surface) => onUpdateWidget(selectedWidget.id, { surface })}
                  options={SURFACE_STYLES.map((s) => ({ value: s.id, label: s.label }))}
                />
                {selectedWidget.type === 'clock' && (
                  <SegmentedControl
                    value={selectedWidget.clockStyle}
                    onChange={(clockStyle) => onUpdateWidget(selectedWidget.id, { clockStyle })}
                    options={CLOCK_STYLES.map((c) => ({ value: c.id, label: c.label }))}
                  />
                )}
                {selectedWidget.type === 'photo' && (
                  <>
                    <button type="button" className="aura-btn-primary" onClick={() => uploadPhotoRef.current?.click()} style={{ height: '28px', fontSize: '11px' }}>
                      Choose photo
                    </button>
                    <input
                      ref={uploadPhotoRef}
                      type="file"
                      accept="image/*"
                      style={{ display: 'none' }}
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (!f) return;
                        const reader = new FileReader();
                        reader.onload = (ev) => typeof ev.target?.result === 'string' && onUpdateWidget(selectedWidget.id, { photoUrl: ev.target.result });
                        reader.readAsDataURL(f);
                      }}
                    />
                  </>
                )}
              </SectionCard>

              <SectionCard title="Tuning & color">
                <SliderRow label="Scale" value={selectedWidget.scale ?? 100} min={75} max={130} onChange={(scale) => onUpdateWidget(selectedWidget.id, { scale })} />
                <SliderRow label="Opacity" value={selectedWidget.opacity ?? 86} min={20} max={100} onChange={(opacity) => onUpdateWidget(selectedWidget.id, { opacity })} />
                <ColorRow label="Accent" value={selectedWidget.accentColor || settings.theme.accentColor} defaults={DEFAULT_ACCENTS} onChange={(accentColor) => onUpdateWidget(selectedWidget.id, { accentColor })} />
                <ColorRow label="Text" value={selectedWidget.textColor || '#ffffff'} defaults={DEFAULT_TEXTS} onChange={(textColor) => onUpdateWidget(selectedWidget.id, { textColor })} />
              </SectionCard>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: '8px' }}>
                {WIDGET_CATALOG.map((item) => {
                  const count = settings.widgets.filter((w) => w.type === item.type).length;
                  return (
                    <button
                      key={item.type}
                      type="button"
                      className="aura-btn"
                      onClick={() => onSelectWidget(onAddWidget(item.type))}
                      style={{
                        padding: '10px 11px',
                        textAlign: 'left',
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'space-between',
                        gap: '6px',
                        borderColor: count > 0 ? 'rgba(48, 209, 88, 0.45)' : undefined
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '6px' }}>
                        <span style={{ fontSize: '12.5px', fontWeight: 700 }}>{item.label}</span>
                        <span style={{ fontSize: '10.5px', fontWeight: 700, color: count > 0 ? 'var(--aura-positive)' : 'var(--aura-text-muted)' }}>
                          {count > 0 ? `${count} on` : '+ Add'}
                        </span>
                      </div>
                      <span style={{ fontSize: '10.5px', color: 'var(--aura-text-muted)', lineHeight: 1.3 }}>{item.desc}</span>
                    </button>
                  );
                })}
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                <span style={{ fontSize: '11px', color: 'var(--aura-text-muted)' }}>
                  Tap any widget on your home screen to resize or restyle it.
                </span>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <button type="button" className="aura-btn" onClick={onResetLayout} style={{ padding: '6px 12px', fontSize: '11.5px', fontWeight: 600 }}>
                    Restore defaults
                  </button>
                  <button type="button" className="aura-btn" onClick={onClearWidgets} style={{ padding: '6px 12px', fontSize: '11.5px', fontWeight: 600, color: 'var(--aura-danger)' }}>
                    Clear all
                  </button>
                </div>
              </div>
            </div>
          )
        )}

        {/* 2. NOTCH */}
        {tab === 'island' && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '10px' }}>
            <SectionCard title="Behavior">
              <label style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '11.5px' }}>
                <span style={{ color: 'var(--aura-text-muted)' }}>Idle pill</span>
                <select
                  value={settings.island.idleDisplay}
                  onChange={(e) => onUpdateIsland({ idleDisplay: e.target.value })}
                  style={{ backgroundColor: 'var(--aura-surface)', border: '1px solid var(--aura-border)', borderRadius: '8px', padding: '4px 8px', fontSize: '11px' }}
                >
                  <option value="island">Minimal bar</option>
                  <option value="clock">Clock</option>
                  <option value="telemetry">Telemetry</option>
                </select>
              </label>
              <ToggleRow label="Album artwork tint" checked={settings.island.dynamicTint} onChange={(dynamicTint) => onUpdateIsland({ dynamicTint })} />
              <ToggleRow label="Tap outside to close" checked={settings.island.tapOutsideCollapse} onChange={(tapOutsideCollapse) => onUpdateIsland({ tapOutsideCollapse })} />
            </SectionCard>

            <SectionCard title="Notch apps">
              <div className="aura-scroll" style={{ display: 'flex', flexDirection: 'column', gap: '4px', maxHeight: '140px', overflowY: 'auto' }}>
                {(settings.island?.apps || []).map((appItem) => (
                  <div key={appItem.id || appItem.name} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', backgroundColor: 'var(--aura-surface-soft)', padding: '5px 8px', borderRadius: '8px' }}>
                    <span style={{ fontSize: '11.5px', fontWeight: 600 }}>{appItem.name}</span>
                    <button type="button" aria-label={`Remove ${appItem.name}`} onClick={() => onRemoveNotchApp(appItem.id)} style={{ border: 'none', background: 'none', color: 'var(--aura-danger)', fontWeight: 800, cursor: 'pointer' }}>
                      ×
                    </button>
                  </div>
                ))}
              </div>
              <button type="button" className="aura-btn" onClick={() => pickApp(onAddNotchApp)} style={{ height: '30px', borderStyle: 'dashed', fontSize: '11px' }}>
                + Add notch app (.exe)
              </button>
            </SectionCard>

            <SectionCard title="Visible panels">
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '5px' }}>
                {NOTCH_PANELS.map((p) => {
                  const on = settings.island.visiblePanels?.[p.id] !== false;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      className="aura-btn"
                      onClick={() => onToggleIslandPanel(p.id)}
                      style={{
                        height: '28px',
                        fontSize: '11px',
                        borderColor: on ? 'rgba(48, 209, 88, 0.5)' : undefined,
                        color: on ? 'var(--aura-text)' : 'var(--aura-text-muted)'
                      }}
                    >
                      {p.label}
                    </button>
                  );
                })}
              </div>
            </SectionCard>
          </div>
        )}

        {/* 3. DOCK */}
        {tab === 'dock' && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '10px' }}>
            <SectionCard title="Surface & spacing">
              <SegmentedControl
                value={settings.dock.style}
                onChange={(style) => onUpdateDock({ style })}
                options={[{ value: 'liquid', label: 'Glass' }, { value: 'dark', label: 'Dark' }, { value: 'oled', label: 'OLED' }, { value: 'floating', label: 'Pill' }]}
              />
              <SegmentedControl
                value={settings.dock.spacing}
                onChange={(spacing) => onUpdateDock({ spacing })}
                options={[{ value: 'compact', label: 'Compact' }, { value: 'normal', label: 'Normal' }, { value: 'wide', label: 'Wide' }]}
              />
              <SliderRow label="Scale" value={settings.dock.scale} min={80} max={115} onChange={(scale) => onUpdateDock({ scale })} />
            </SectionCard>

            <SectionCard title="Glass & behavior">
              <SliderRow label="Opacity" value={settings.dock.opacity} min={25} max={100} onChange={(opacity) => onUpdateDock({ opacity })} />
              <SliderRow label="Blur" value={settings.dock.blur} min={0} max={40} suffix="px" onChange={(blur) => onUpdateDock({ blur })} />
              <ToggleRow label="Hover wave" checked={settings.dock.magnify} onChange={(magnify) => onUpdateDock({ magnify })} />
              <ToggleRow label="Running dots" checked={settings.dock.showDots} onChange={(showDots) => onUpdateDock({ showDots })} />
            </SectionCard>

            <SectionCard title="Dock apps">
              <div className="aura-scroll" style={{ display: 'flex', flexDirection: 'column', gap: '4px', maxHeight: '140px', overflowY: 'auto' }}>
                {(settings.dock?.apps || []).map((appItem) => (
                  <div key={appItem.id || appItem.name} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', backgroundColor: 'var(--aura-surface-soft)', padding: '5px 8px', borderRadius: '8px' }}>
                    <span style={{ fontSize: '11.5px', fontWeight: 600 }}>{appItem.name}</span>
                    <button type="button" aria-label={`Remove ${appItem.name}`} onClick={() => onRemoveDockApp(appItem.id)} style={{ border: 'none', background: 'none', color: 'var(--aura-danger)', fontWeight: 800, cursor: 'pointer' }}>
                      ×
                    </button>
                  </div>
                ))}
              </div>
              <button type="button" className="aura-btn" onClick={() => pickApp(onAddDockApp)} style={{ height: '30px', borderStyle: 'dashed', fontSize: '11px' }}>
                + Add dock app (.exe)
              </button>
            </SectionCard>
          </div>
        )}

        {/* 4. APPEARANCE */}
        {tab === 'appearance' && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '10px' }}>
            <SectionCard title="Accent & contrast">
              <ColorRow value={settings.theme.accentColor} defaults={DEFAULT_ACCENTS} onChange={(accentColor) => onUpdateTheme({ accentColor })} />
              <SliderRow label="Glow" value={settings.theme.accentGlow ?? 40} min={0} max={100} onChange={(accentGlow) => onUpdateTheme({ accentGlow })} />
              <ToggleRow label="OLED contrast" checked={settings.theme.oledHighContrast} onChange={(oledHighContrast) => onUpdateTheme({ oledHighContrast })} />
            </SectionCard>

            <SectionCard title="Notch & glass">
              <SliderRow label="Notch opacity" value={settings.theme.notchOpacity ?? 92} min={35} max={100} onChange={(notchOpacity) => onUpdateTheme({ notchOpacity })} />
              <SliderRow label="Notch blur" value={settings.theme.notchBlur ?? 24} min={0} max={48} suffix="px" onChange={(notchBlur) => onUpdateTheme({ notchBlur })} />
              <SliderRow label="Widget blur" value={settings.theme.globalBlur ?? 20} min={0} max={40} suffix="px" onChange={(globalBlur) => onUpdateTheme({ globalBlur })} />
            </SectionCard>

            <SectionCard title="Layout & corners">
              <SegmentedControl
                value={settings.theme.activePreset || 'balanced'}
                onChange={(presetId) => {
                  onApplyLayoutPreset?.(presetId);
                  flash(`Applied ${presetId}`);
                }}
                options={LAYOUT_PRESETS.map((p) => ({ value: p.id, label: p.label }))}
              />
              <SegmentedControl
                value={settings.theme.cornerRadius}
                onChange={(cornerRadius) => onUpdateTheme({ cornerRadius })}
                options={[{ value: 'sharp', label: 'Sharp' }, { value: 'rounded', label: 'Rounded' }, { value: 'squircle', label: 'Squircle' }, { value: 'pill', label: 'Pill' }]}
              />
            </SectionCard>
          </div>
        )}

        {/* 5. WALLPAPER */}
        {tab === 'wallpaper' && (
          <div style={{ display: 'grid', gridTemplateColumns: '1.5fr 1fr', gap: '10px' }}>
            <SectionCard title="Wallpapers">
              <div className="aura-scroll" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(112px, 1fr))', gap: '8px', maxHeight: '190px', overflowY: 'auto' }}>
                <button
                  type="button"
                  onClick={handleSyncWindowsWallpaper}
                  style={{
                    height: '68px',
                    borderRadius: '11px',
                    overflow: 'hidden',
                    position: 'relative',
                    padding: 0,
                    cursor: 'pointer',
                    border: settings.wallpaper.source === 'windows' ? '2px solid var(--aura-accent)' : '1px solid var(--aura-border)',
                    backgroundColor: 'var(--aura-bg)'
                  }}
                >
                  {(windowsWallPreview || (settings.wallpaper.source === 'windows' && settings.wallpaper.url)) && (
                    <img src={windowsWallPreview || settings.wallpaper.url} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', opacity: 0.75 }} />
                  )}
                  <span style={{ position: 'absolute', bottom: '6px', left: '8px', fontSize: '10.5px', fontWeight: 700, textShadow: '0 1px 6px #000' }}>
                    Windows PC
                  </span>
                </button>

                <button type="button" className="aura-btn" onClick={() => uploadWallRef.current?.click()} style={{ height: '68px', borderStyle: 'dashed', fontSize: '11px' }}>
                  + Upload
                </button>
                <input ref={uploadWallRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={handleUploadWallpaper} />

                {BUILTIN_WALLPAPERS.map((wp) => (
                  <button
                    key={wp.id}
                    type="button"
                    onClick={() => {
                      onUpdateWallpaper({ source: 'builtin', url: wp.url, posX: 50, posY: 50, zoom: 100 });
                      flash('Wallpaper applied');
                    }}
                    style={{
                      height: '68px',
                      borderRadius: '11px',
                      overflow: 'hidden',
                      padding: 0,
                      cursor: 'pointer',
                      border: settings.wallpaper.url === wp.url ? '2px solid var(--aura-accent)' : '1px solid var(--aura-border)'
                    }}
                  >
                    <img src={wp.url} alt={wp.label} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  </button>
                ))}
              </div>
            </SectionCard>

            <SectionCard title="Framing">
              <div style={{ display: 'flex', gap: '6px' }}>
                <button type="button" className="aura-btn-primary" onClick={onStartWallpaperDrag} style={{ flex: 1, height: '30px', fontSize: '11.5px' }}>
                  Drag to frame
                </button>
                <button type="button" className="aura-btn" onClick={() => onUpdateWallpaper({ posX: 50, posY: 50, zoom: 100, brightness: 95, blur: 0 })} style={{ height: '30px', padding: '0 10px', fontSize: '11px' }}>
                  Reset
                </button>
              </div>
              <SliderRow label="Zoom" value={settings.wallpaper.zoom} min={40} max={240} onChange={(zoom) => onUpdateWallpaper({ zoom })} />
              <SliderRow label="Brightness" value={settings.wallpaper.brightness} min={30} max={130} onChange={(brightness) => onUpdateWallpaper({ brightness })} />
              <SliderRow label="Blur" value={settings.wallpaper.blur} min={0} max={24} suffix="px" onChange={(blur) => onUpdateWallpaper({ blur })} />
            </SectionCard>
          </div>
        )}

        {/* 6. GENERAL */}
        {tab === 'general' && (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
            <SectionCard title="Backup & restore">
              <div style={{ display: 'flex', gap: '8px' }}>
                <button type="button" className="aura-btn" onClick={handleExport} style={{ flex: 1, height: '36px', fontSize: '12px', fontWeight: 600 }}>
                  Export JSON
                </button>
                <button type="button" className="aura-btn" onClick={() => importRef.current?.click()} style={{ flex: 1, height: '36px', fontSize: '12px', fontWeight: 600 }}>
                  Import JSON
                </button>
                <input ref={importRef} type="file" accept="application/json" style={{ display: 'none' }} onChange={handleImport} />
              </div>
            </SectionCard>

            <SectionCard title="Reset">
              <div style={{ display: 'flex', gap: '8px' }}>
                <button type="button" className="aura-btn" onClick={() => { onResetLayout(); flash('Layout reset'); }} style={{ flex: 1, height: '36px', fontSize: '12px', fontWeight: 600 }}>
                  Reset layout
                </button>
                <button type="button" className="aura-btn" onClick={() => { onResetAll(); flash('All settings reset'); }} style={{ flex: 1, height: '36px', fontSize: '12px', fontWeight: 600, color: 'var(--aura-danger)' }}>
                  Factory reset
                </button>
              </div>
            </SectionCard>
          </div>
        )}
      </div>
    </div>
  );
}