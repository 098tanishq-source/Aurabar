import React, { useState, useEffect, useRef } from 'react';
import {
  WIDGET_CATALOG,
  CLOCK_STYLES,
  SURFACE_STYLES,
  NOTCH_PANELS
} from '../store/useAuraSettings';

const ACCENT_SWATCHES = ['#f47292', '#ff3b30', '#38bdf8', '#30d158', '#facc15', '#a78bfa', '#ffffff'];
const TEXT_SWATCHES = ['#ffffff', '#fef08a', '#bae6fd', '#bbf7d0', '#0f172a'];

function TabIcon({ id, active }) {
  const col = active ? '#141416' : 'rgba(255, 255, 255, 0.65)';
  if (id === 'widgets') {
    return (
      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke={col} strokeWidth="2">
        <rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" />
        <rect x="14" y="14" width="7" height="7" rx="1.5" /><rect x="3" y="14" width="7" height="7" rx="1.5" />
      </svg>
    );
  }
  if (id === 'island') {
    return (
      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke={col} strokeWidth="2">
        <rect x="3" y="6" width="18" height="12" rx="6" />
        <circle cx="9" cy="12" r="1.5" fill={col} />
      </svg>
    );
  }
  if (id === 'dock') {
    return (
      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke={col} strokeWidth="2">
        <rect x="2" y="13" width="20" height="7" rx="3.5" />
        <circle cx="8" cy="16.5" r="1" fill={col} /><circle cx="12" cy="16.5" r="1" fill={col} /><circle cx="16" cy="16.5" r="1" fill={col} />
      </svg>
    );
  }
  if (id === 'appearance') {
    return (
      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke={col} strokeWidth="2">
        <circle cx="12" cy="12" r="9" /><path d="M12 3a9 9 0 0 0 0 18z" fill={col} />
      </svg>
    );
  }
  if (id === 'wallpaper') {
    return (
      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke={col} strokeWidth="2">
        <rect x="3" y="3" width="18" height="18" rx="3" />
        <circle cx="8.5" cy="8.5" r="1.5" /><path d="M21 15l-5-5L5 21" />
      </svg>
    );
  }
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke={col} strokeWidth="2">
      <line x1="4" y1="6" x2="20" y2="6" /><line x1="4" y1="12" x2="20" y2="12" /><line x1="4" y1="18" x2="20" y2="18" />
    </svg>
  );
}

function PillSelector({ options, value, onChange }) {
  return (
    <div style={{ display: 'inline-flex', backgroundColor: 'rgba(255,255,255,0.08)', borderRadius: '10px', padding: '3px', gap: '3px', flexShrink: 0 }}>
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            className="aura-no-drag"
            onClick={() => onChange(opt.value)}
            style={{
              border: 'none',
              borderRadius: '7.5px',
              padding: '4px 10px',
              backgroundColor: active ? '#f0efe9' : 'transparent',
              color: active ? '#141416' : 'rgba(255,255,255,0.72)',
              fontSize: '11px',
              fontWeight: 700,
              cursor: 'pointer',
              whiteSpace: 'nowrap',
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

function SliderControl({ label, value, min, max, suffix = '%', onChange }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '9px' }}>
      <span style={{ fontSize: '11px', fontWeight: 600, color: 'rgba(255,255,255,0.7)', width: '74px', flexShrink: 0 }}>{label}</span>
      <input
        type="range"
        min={min}
        max={max}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="aura-no-drag aura-slider"
        style={{ flex: 1 }}
      />
      <span style={{ fontSize: '11px', fontWeight: 700, color: '#ffffff', width: '38px', textAlign: 'right', fontVariantNumeric: 'tabular-nums', flexShrink: 0 }}>
        {value}{suffix}
      </span>
    </div>
  );
}

function ToggleChip({ label, checked, onChange }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
      <span style={{ fontSize: '11px', fontWeight: 600, color: 'rgba(255,255,255,0.85)' }}>{label}</span>
      <button
        className="aura-no-drag"
        onClick={() => onChange(!checked)}
        style={{
          width: '40px',
          height: '22px',
          borderRadius: '999px',
          border: 'none',
          padding: '2px',
          backgroundColor: checked ? '#30d158' : 'rgba(255,255,255,0.16)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: checked ? 'flex-end' : 'flex-start',
          cursor: 'pointer',
          transition: 'background-color 0.18s ease'
        }}
      >
        <span style={{ width: '18px', height: '18px', borderRadius: '50%', backgroundColor: '#ffffff', boxShadow: '0 1px 4px rgba(0,0,0,0.45)' }} />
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
  const [toast, setToast] = useState('');
  const importRef = useRef(null);

  useEffect(() => { setTab(initialTab); }, [initialTab]);
  useEffect(() => {
    const id = requestAnimationFrame(() => setMounted(true));
    return () => cancelAnimationFrame(id);
  }, []);

  const selectedWidget = settings.widgets.find((w) => w.id === selectedWidgetId) || null;
  const flash = (msg) => { setToast(msg); setTimeout(() => setToast(''), 2200); };

  const navTabs = [
    { id: 'widgets', label: 'Widgets' },
    { id: 'island', label: 'Island' },
    { id: 'dock', label: 'Dock' },
    { id: 'appearance', label: 'Appearance' },
    { id: 'wallpaper', label: 'Wallpaper' },
    { id: 'general', label: 'General' }
  ];

  const handleUploadWallpaper = (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      if (typeof ev.target?.result === 'string') {
        onUpdateWallpaper({ url: ev.target.result });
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

  return (
    <div
      className="aura-no-drag"
      onPointerDown={(e) => e.stopPropagation()}
      style={{
        position: 'fixed',
        bottom: '6px',
        left: '50%',
        transform: `translate3d(-50%, ${mounted ? '0px' : '210px'}, 0)`,
        opacity: mounted ? 1 : 0,
        transition: 'transform 0.32s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.24s ease',
        width: 'min(1420px, 96vw)',
        height: '170px',
        zIndex: 85,
        background: 'linear-gradient(180deg, rgba(24, 24, 28, 0.93) 0%, rgba(15, 15, 19, 0.97) 100%)',
        backdropFilter: 'blur(44px) saturate(210%)',
        WebkitBackdropFilter: 'blur(44px) saturate(210%)',
        borderRadius: '24px',
        border: '1px solid rgba(255, 255, 255, 0.16)',
        boxShadow: '0 26px 68px rgba(0, 0, 0, 0.88), inset 0 1px 0 rgba(255, 255, 255, 0.16)',
        display: 'flex',
        overflow: 'hidden'
      }}
    >
      {/* Left Compact NotchPixel-Style Vertical Tab Rail */}
      <div
        style={{
          width: '138px',
          height: '100%',
          borderRight: '1px solid rgba(255, 255, 255, 0.08)',
          backgroundColor: 'rgba(255, 255, 255, 0.025)',
          padding: '8px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          flexShrink: 0
        }}
      >
        {navTabs.map((t) => {
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              className="aura-no-drag"
              onClick={() => setTab(t.id)}
              style={{
                height: '26px',
                borderRadius: '9px',
                border: 'none',
                padding: '0 10px',
                backgroundColor: active ? '#f0efe9' : 'transparent',
                color: active ? '#141416' : 'rgba(255, 255, 255, 0.74)',
                fontSize: '11.5px',
                fontWeight: active ? 800 : 600,
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                cursor: 'pointer',
                transition: 'background-color 0.16s ease'
              }}
            >
              <TabIcon id={t.id} active={active} />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* Right Main Studio Area */}
      <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', height: '100%' }}>
        {/* Slim Studio Header Bar */}
        <div
          style={{
            height: '38px',
            padding: '0 14px',
            borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexShrink: 0
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <span style={{ fontSize: '12px', fontWeight: 900, color: '#ffffff', letterSpacing: '0.02em' }}>
              AuraBar Studio
            </span>
            <span style={{ fontSize: '10.5px', color: 'rgba(255,255,255,0.48)' }}>
              {selectedWidget && tab === 'widgets'
                ? `Inspecting: ${selectedWidget.type.toUpperCase()} (${selectedWidget.x}px, ${selectedWidget.y}px)`
                : `${settings.widgets.length} widgets on home screen`}
            </span>
            {toast && (
              <span style={{ fontSize: '10.5px', fontWeight: 700, color: '#4ade80', backgroundColor: 'rgba(48,209,88,0.16)', padding: '2px 8px', borderRadius: '999px' }}>
                {toast}
              </span>
            )}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <button
              className="aura-no-drag"
              onClick={onToggleEditMode}
              style={{
                border: editMode ? '1px solid #30d158' : '1px solid rgba(255,255,255,0.18)',
                borderRadius: '999px',
                padding: '4px 12px',
                backgroundColor: editMode ? 'rgba(48, 209, 88, 0.22)' : 'rgba(255,255,255,0.07)',
                color: editMode ? '#4ade80' : '#ffffff',
                fontSize: '11px',
                fontWeight: 700,
                cursor: 'pointer'
              }}
            >
              {editMode ? '✓ Edit Home Active' : 'Edit Home'}
            </button>
            <button
              className="aura-no-drag"
              onClick={onClose}
              style={{
                border: 'none',
                borderRadius: '999px',
                padding: '5px 15px',
                backgroundColor: '#f0efe9',
                color: '#141416',
                fontSize: '11px',
                fontWeight: 800,
                cursor: 'pointer'
              }}
            >
              Done
            </button>
          </div>
        </div>

        {/* Horizontally Scrollable Controls Area */}
        <div
          className="aura-scroll"
          style={{
            flex: 1,
            padding: '10px 14px',
            overflowX: 'auto',
            overflowY: 'hidden',
            display: 'flex',
            alignItems: 'center',
            gap: '14px'
          }}
        >
          {/* ── 1. WIDGETS TAB (Catalog OR Selected Widget Live Inspector) ── */}
          {tab === 'widgets' && (
            selectedWidget ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: '14px', minWidth: '1140px', width: '100%' }}>
                {/* Left Identity & Size Presets */}
                <div style={{ width: '146px', display: 'flex', flexDirection: 'column', gap: '7px', flexShrink: 0 }}>
                  <div style={{ fontSize: '12.5px', fontWeight: 800, color: '#ffffff', textTransform: 'capitalize' }}>
                    {selectedWidget.type} Widget
                  </div>
                  <div style={{ display: 'flex', gap: '4px' }}>
                    {[{ p: 'S', s: 78 }, { p: 'M', s: 100 }, { p: 'L', s: 124 }].map(({ p, s }) => (
                      <button
                        key={p}
                        className="aura-no-drag"
                        onClick={() => onUpdateWidget(selectedWidget.id, { sizePreset: p, scale: s })}
                        style={{
                          flex: 1,
                          height: '28px',
                          borderRadius: '8px',
                          border: 'none',
                          backgroundColor: selectedWidget.sizePreset === p ? '#f0efe9' : 'rgba(255,255,255,0.1)',
                          color: selectedWidget.sizePreset === p ? '#141416' : '#ffffff',
                          fontSize: '11px',
                          fontWeight: 800,
                          cursor: 'pointer'
                        }}
                      >
                        {p}
                      </button>
                    ))}
                  </div>
                  <div style={{ display: 'flex', gap: '4px' }}>
                    <button
                      className="aura-no-drag"
                      onClick={() => onSelectWidget(null)}
                      style={{ flex: 1, height: '28px', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.16)', backgroundColor: 'rgba(255,255,255,0.06)', color: '#fff', fontSize: '10.5px', fontWeight: 700, cursor: 'pointer' }}
                    >
                      ← Catalog
                    </button>
                    <button
                      className="aura-no-drag"
                      onClick={() => { onRemoveWidget(selectedWidget.id); onSelectWidget(null); }}
                      style={{ height: '28px', padding: '0 9px', borderRadius: '8px', border: 'none', backgroundColor: 'rgba(239,68,68,0.24)', color: '#fca5a5', fontSize: '10.5px', fontWeight: 700, cursor: 'pointer' }}
                    >
                      Remove
                    </button>
                  </div>
                </div>

                {/* Surface & Widget-Specific Controls */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', borderLeft: '1px solid rgba(255,255,255,0.1)', paddingLeft: '14px', flexShrink: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span style={{ fontSize: '11px', fontWeight: 600, color: 'rgba(255,255,255,0.7)', width: '50px' }}>Surface</span>
                    <PillSelector
                      value={selectedWidget.surface}
                      onChange={(surface) => onUpdateWidget(selectedWidget.id, { surface })}
                      options={SURFACE_STYLES.map((s) => ({ value: s.id, label: s.label }))}
                    />
                  </div>

                  {selectedWidget.type === 'clock' && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span style={{ fontSize: '11px', fontWeight: 600, color: 'rgba(255,255,255,0.7)', width: '50px' }}>Face</span>
                      <PillSelector
                        value={selectedWidget.clockStyle}
                        onChange={(clockStyle) => onUpdateWidget(selectedWidget.id, { clockStyle })}
                        options={CLOCK_STYLES.map((c) => ({ value: c.id, label: c.label }))}
                      />
                      <button
                        className="aura-no-drag"
                        onClick={() => onUpdateWidget(selectedWidget.id, { clock24h: selectedWidget.clock24h === false })}
                        style={{ height: '26px', padding: '0 9px', borderRadius: '8px', border: 'none', backgroundColor: 'rgba(255,255,255,0.12)', color: '#fff', fontSize: '10.5px', fontWeight: 700, cursor: 'pointer' }}
                      >
                        {selectedWidget.clock24h !== false ? '24h' : '12h'}
                      </button>
                    </div>
                  )}

                  {selectedWidget.type === 'photo' && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <input type="file" accept="image/*" onChange={handleUploadWidgetPhoto} className="aura-no-drag" style={{ fontSize: '10.5px', color: '#cbd5e1', maxWidth: '185px' }} />
                      <ToggleChip
                        label="Date"
                        checked={selectedWidget.showDateBadge !== false}
                        onChange={(showDateBadge) => onUpdateWidget(selectedWidget.id, { showDateBadge })}
                      />
                    </div>
                  )}
                </div>

                {/* Scale / Opacity / Blur Sliders */}
                <div style={{ width: '250px', display: 'flex', flexDirection: 'column', gap: '7px', borderLeft: '1px solid rgba(255,255,255,0.1)', paddingLeft: '14px', flexShrink: 0 }}>
                  <SliderControl label="Scale" value={selectedWidget.scale ?? 100} min={70} max={140} onChange={(scale) => onUpdateWidget(selectedWidget.id, { scale })} />
                  <SliderControl label="Opacity" value={selectedWidget.opacity ?? 84} min={15} max={100} onChange={(opacity) => onUpdateWidget(selectedWidget.id, { opacity })} />
                  <SliderControl label="Blur" value={selectedWidget.blur ?? 30} min={0} max={48} suffix="px" onChange={(blur) => onUpdateWidget(selectedWidget.id, { blur })} />
                </div>

                {/* Accent & Text Colors */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '9px', borderLeft: '1px solid rgba(255,255,255,0.1)', paddingLeft: '14px', flexShrink: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <span style={{ fontSize: '10.5px', fontWeight: 600, color: 'rgba(255,255,255,0.7)', width: '42px' }}>Accent</span>
                    {ACCENT_SWATCHES.map((hex) => (
                      <button
                        key={hex}
                        className="aura-no-drag"
                        onClick={() => onUpdateWidget(selectedWidget.id, { accentColor: hex })}
                        style={{
                          width: '20px',
                          height: '20px',
                          borderRadius: '50%',
                          backgroundColor: hex,
                          border: selectedWidget.accentColor === hex ? '2.5px solid #ffffff' : '1px solid rgba(255,255,255,0.3)',
                          cursor: 'pointer'
                        }}
                      />
                    ))}
                    <input type="color" value={selectedWidget.accentColor || '#f47292'} onChange={(e) => onUpdateWidget(selectedWidget.id, { accentColor: e.target.value })} className="aura-no-drag" style={{ width: '22px', height: '22px', border: 'none', background: 'none', cursor: 'pointer' }} />
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <span style={{ fontSize: '10.5px', fontWeight: 600, color: 'rgba(255,255,255,0.7)', width: '42px' }}>Text</span>
                    {TEXT_SWATCHES.map((hex) => (
                      <button
                        key={hex}
                        className="aura-no-drag"
                        onClick={() => onUpdateWidget(selectedWidget.id, { textColor: hex })}
                        style={{
                          width: '20px',
                          height: '20px',
                          borderRadius: '50%',
                          backgroundColor: hex,
                          border: selectedWidget.textColor === hex ? '2.5px solid #30d158' : '1px solid rgba(255,255,255,0.3)',
                          cursor: 'pointer'
                        }}
                      />
                    ))}
                    <input type="color" value={selectedWidget.textColor || '#ffffff'} onChange={(e) => onUpdateWidget(selectedWidget.id, { textColor: e.target.value })} className="aura-no-drag" style={{ width: '22px', height: '22px', border: 'none', background: 'none', cursor: 'pointer' }} />
                  </div>
                </div>
              </div>
            ) : (
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', width: '100%' }}>
                <div style={{ display: 'flex', gap: '8px', flex: 1 }}>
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
                          minWidth: '116px',
                          height: '114px',
                          borderRadius: '15px',
                          border: count > 0 ? '1px solid rgba(48, 209, 88, 0.55)' : '1px dashed rgba(255, 255, 255, 0.24)',
                          backgroundColor: count > 0 ? 'rgba(48, 209, 88, 0.12)' : 'rgba(255, 255, 255, 0.04)',
                          padding: '10px',
                          textAlign: 'left',
                          display: 'flex',
                          flexDirection: 'column',
                          justifyContent: 'space-between',
                          cursor: 'pointer',
                          flexShrink: 0
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
                          <span style={{ fontSize: '12px', fontWeight: 800, color: '#ffffff' }}>{item.label}</span>
                          <span style={{ fontSize: '11px', fontWeight: 900, color: count > 0 ? '#4ade80' : '#94a3b8' }}>
                            {count > 0 ? `×${count}` : '+'}
                          </span>
                        </div>
                        <span style={{ fontSize: '10px', color: 'rgba(255,255,255,0.58)', lineHeight: 1.3 }}>{item.desc}</span>
                        <span style={{ fontSize: '9.5px', fontWeight: 700, color: '#7dd3fc' }}>+ Add widget</span>
                      </button>
                    );
                  })}
                </div>

                <div style={{ width: '156px', borderLeft: '1px solid rgba(255,255,255,0.1)', paddingLeft: '12px', display: 'flex', flexDirection: 'column', gap: '7px', flexShrink: 0 }}>
                  <span style={{ fontSize: '10px', color: 'rgba(255,255,255,0.5)', lineHeight: 1.3 }}>
                    Long-press any widget or use Edit Home to drag &amp; style.
                  </span>
                  <button
                    className="aura-no-drag"
                    onClick={onClearWidgets}
                    style={{ height: '30px', borderRadius: '9px', border: '1px solid rgba(248,113,113,0.35)', backgroundColor: 'rgba(239,68,68,0.16)', color: '#fca5a5', fontSize: '11px', fontWeight: 700, cursor: 'pointer' }}
                  >
                    Clear All Widgets
                  </button>
                  <button
                    className="aura-no-drag"
                    onClick={onResetLayout}
                    style={{ height: '30px', borderRadius: '9px', border: '1px solid rgba(255,255,255,0.14)', backgroundColor: 'rgba(255,255,255,0.08)', color: '#ffffff', fontSize: '11px', fontWeight: 700, cursor: 'pointer' }}
                  >
                    Default Layout
                  </button>
                </div>
              </div>
            )
          )}

          {/* ── 2. ISLAND (DYNAMIC NOTCH) TAB ── */}
          {tab === 'island' && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '16px', minWidth: '1160px', width: '100%' }}>
              <div style={{ width: '252px', display: 'flex', flexDirection: 'column', gap: '9px', flexShrink: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                  <span style={{ fontSize: '11px', fontWeight: 700, color: 'rgba(255,255,255,0.82)' }}>Idle Display</span>
                  <select
                    className="aura-no-drag"
                    value={settings.island.idleDisplay}
                    onChange={(e) => onUpdateIsland({ idleDisplay: e.target.value })}
                    style={{
                      backgroundColor: '#26262c',
                      color: '#ffffff',
                      fontSize: '11px',
                      fontWeight: 600,
                      borderRadius: '8px',
                      padding: '5px 8px',
                      border: '1px solid rgba(255,255,255,0.15)',
                      outline: 'none',
                      cursor: 'pointer'
                    }}
                  >
                    <option value="island">Nothing, just the island</option>
                    <option value="clock">Clock</option>
                    <option value="telemetry">Telemetry</option>
                    <option value="pet">Pet</option>
                  </select>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                  <span style={{ fontSize: '11px', fontWeight: 700, color: 'rgba(255,255,255,0.82)' }}>Idle Pet</span>
                  <PillSelector
                    value={settings.island.pet}
                    onChange={(pet) => onUpdateIsland({ pet, idleDisplay: pet === 'none' ? 'island' : 'pet' })}
                    options={[
                      { value: 'none', label: 'None' },
                      { value: 'cat', label: 'Cat' },
                      { value: 'dog', label: 'Dog' },
                      { value: 'bunny', label: 'Bunny' }
                    ]}
                  />
                </div>
              </div>

              <div style={{ width: '266px', display: 'flex', flexDirection: 'column', gap: '8px', borderLeft: '1px solid rgba(255,255,255,0.1)', paddingLeft: '14px', flexShrink: 0 }}>
                <SliderControl label="Resting Size" value={settings.island.restingSize} min={75} max={130} onChange={(restingSize) => onUpdateIsland({ restingSize })} />
                <SliderControl label="Open Size" value={settings.island.openSize} min={80} max={125} onChange={(openSize) => onUpdateIsland({ openSize })} />
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px' }}>
                  <span style={{ fontSize: '11px', fontWeight: 600, color: 'rgba(255,255,255,0.7)' }}>Motion</span>
                  <PillSelector
                    value={settings.island.motion}
                    onChange={(motion) => onUpdateIsland({ motion })}
                    options={[
                      { value: 'fluid', label: 'Fluid 60fps' },
                      { value: 'balanced', label: 'Balanced' },
                      { value: 'saver', label: 'Saver' }
                    ]}
                  />
                </div>
              </div>

              <div style={{ width: '205px', display: 'flex', flexDirection: 'column', gap: '10px', borderLeft: '1px solid rgba(255,255,255,0.1)', paddingLeft: '14px', flexShrink: 0 }}>
                <ToggleChip
                  label="Album Cover Tint"
                  checked={settings.island.dynamicTint}
                  onChange={(dynamicTint) => onUpdateIsland({ dynamicTint })}
                />
                <ToggleChip
                  label="Tap Outside Collapse"
                  checked={settings.island.tapOutsideCollapse}
                  onChange={(tapOutsideCollapse) => onUpdateIsland({ tapOutsideCollapse })}
                />
              </div>

              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '6px', borderLeft: '1px solid rgba(255,255,255,0.1)', paddingLeft: '14px' }}>
                <span style={{ fontSize: '10.5px', fontWeight: 700, color: 'rgba(255,255,255,0.62)' }}>Visible Notch Panels (11)</span>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '5px' }}>
                  {NOTCH_PANELS.map((p) => {
                    const on = settings.island.visiblePanels?.[p.id] !== false;
                    return (
                      <button
                        key={p.id}
                        className="aura-no-drag"
                        onClick={() => onToggleIslandPanel(p.id)}
                        style={{
                          borderRadius: '8px',
                          padding: '4px 8px',
                          fontSize: '10px',
                          fontWeight: 700,
                          cursor: p.id === 'settings' ? 'default' : 'pointer',
                          border: on ? '1px solid rgba(48, 209, 88, 0.5)' : '1px solid rgba(255,255,255,0.12)',
                          backgroundColor: on ? 'rgba(48, 209, 88, 0.16)' : 'rgba(255,255,255,0.04)',
                          color: on ? '#bbf7d0' : 'rgba(255,255,255,0.45)'
                        }}
                      >
                        {p.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* ── 3. DOCK TAB ── */}
          {tab === 'dock' && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '18px', minWidth: '1040px', width: '100%' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', flexShrink: 0 }}>
                <span style={{ fontSize: '11px', fontWeight: 700, color: 'rgba(255,255,255,0.75)' }}>Dock Style</span>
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
              </div>

              <div style={{ width: '270px', display: 'flex', flexDirection: 'column', gap: '7px', borderLeft: '1px solid rgba(255,255,255,0.1)', paddingLeft: '14px', flexShrink: 0 }}>
                <SliderControl label="Dock Scale" value={settings.dock.scale} min={75} max={120} onChange={(scale) => onUpdateDock({ scale })} />
                <SliderControl label="Opacity" value={settings.dock.opacity} min={20} max={100} onChange={(opacity) => onUpdateDock({ opacity })} />
                <SliderControl label="Blur" value={settings.dock.blur} min={0} max={48} suffix="px" onChange={(blur) => onUpdateDock({ blur })} />
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '9px', borderLeft: '1px solid rgba(255,255,255,0.1)', paddingLeft: '14px', flexShrink: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span style={{ fontSize: '11px', fontWeight: 700, color: 'rgba(255,255,255,0.75)' }}>Icon Spacing</span>
                  <PillSelector
                    value={settings.dock.spacing}
                    onChange={(spacing) => onUpdateDock({ spacing })}
                    options={[
                      { value: 'compact', label: 'Compact' },
                      { value: 'normal', label: 'Normal' },
                      { value: 'wide', label: 'Wide' }
                    ]}
                  />
                </div>
                <div style={{ display: 'flex', gap: '16px' }}>
                  <ToggleChip label="Magnify" checked={settings.dock.magnify} onChange={(magnify) => onUpdateDock({ magnify })} />
                  <ToggleChip label="Active Dots" checked={settings.dock.showDots} onChange={(showDots) => onUpdateDock({ showDots })} />
                </div>
              </div>
            </div>
          )}

          {/* ── 4. APPEARANCE (GLOBAL THEME) TAB ── */}
          {tab === 'appearance' && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '18px', minWidth: '1000px', width: '100%' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', flexShrink: 0 }}>
                <span style={{ fontSize: '11px', fontWeight: 700, color: 'rgba(255,255,255,0.78)' }}>Global Accent Color</span>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  {ACCENT_SWATCHES.map((hex) => (
                    <button
                      key={hex}
                      className="aura-no-drag"
                      onClick={() => onUpdateTheme({ accentColor: hex })}
                      style={{
                        width: '26px',
                        height: '26px',
                        borderRadius: '50%',
                        backgroundColor: hex,
                        border: settings.theme.accentColor === hex ? '3px solid #ffffff' : '1px solid rgba(255,255,255,0.28)',
                        boxShadow: settings.theme.accentColor === hex ? `0 0 12px ${hex}` : 'none',
                        cursor: 'pointer'
                      }}
                    />
                  ))}
                  <input
                    type="color"
                    value={settings.theme.accentColor}
                    onChange={(e) => onUpdateTheme({ accentColor: e.target.value })}
                    className="aura-no-drag"
                    style={{ width: '28px', height: '28px', border: 'none', background: 'none', cursor: 'pointer' }}
                  />
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', borderLeft: '1px solid rgba(255,255,255,0.1)', paddingLeft: '14px', flexShrink: 0 }}>
                <span style={{ fontSize: '11px', fontWeight: 700, color: 'rgba(255,255,255,0.78)' }}>Corner Radius</span>
                <PillSelector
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

              <div style={{ width: '265px', display: 'flex', flexDirection: 'column', gap: '10px', borderLeft: '1px solid rgba(255,255,255,0.1)', paddingLeft: '14px', flexShrink: 0 }}>
                <SliderControl label="Glass Blur" value={settings.theme.globalBlur} min={0} max={48} suffix="px" onChange={(globalBlur) => onUpdateTheme({ globalBlur })} />
                <ToggleChip
                  label="OLED High-Contrast"
                  checked={settings.theme.oledHighContrast}
                  onChange={(oledHighContrast) => onUpdateTheme({ oledHighContrast })}
                />
              </div>
            </div>
          )}

          {/* ── 5. WALLPAPER TAB ── */}
          {tab === 'wallpaper' && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '18px', minWidth: '960px', width: '100%' }}>
              <div style={{ width: '236px', display: 'flex', flexDirection: 'column', gap: '8px', flexShrink: 0 }}>
                <button
                  className="aura-no-drag"
                  onClick={onStartWallpaperDrag}
                  style={{ height: '36px', borderRadius: '11px', border: 'none', backgroundColor: '#10b981', color: '#000000', fontSize: '12px', fontWeight: 800, cursor: 'pointer' }}
                >
                  Drag-to-Reframe Wallpaper
                </button>
                <label style={{ fontSize: '10.5px', color: 'rgba(255,255,255,0.72)', display: 'flex', flexDirection: 'column', gap: '3px' }}>
                  <span>Upload Wallpaper Image</span>
                  <input type="file" accept="image/*" onChange={handleUploadWallpaper} className="aura-no-drag" style={{ fontSize: '10.5px', color: '#cbd5e1' }} />
                </label>
              </div>

              <div style={{ width: '276px', display: 'flex', flexDirection: 'column', gap: '7px', borderLeft: '1px solid rgba(255,255,255,0.1)', paddingLeft: '14px', flexShrink: 0 }}>
                <SliderControl label="Zoom" value={settings.wallpaper.zoom} min={40} max={260} onChange={(zoom) => onUpdateWallpaper({ zoom })} />
                <SliderControl label="Brightness" value={settings.wallpaper.brightness} min={30} max={140} onChange={(brightness) => onUpdateWallpaper({ brightness })} />
                <SliderControl label="BG Blur" value={settings.wallpaper.blur} min={0} max={24} suffix="px" onChange={(blur) => onUpdateWallpaper({ blur })} />
              </div>

              <div style={{ width: '248px', display: 'flex', flexDirection: 'column', gap: '7px', borderLeft: '1px solid rgba(255,255,255,0.1)', paddingLeft: '14px', flexShrink: 0 }}>
                <SliderControl label="Pan X" value={settings.wallpaper.posX} min={0} max={100} onChange={(posX) => onUpdateWallpaper({ posX })} />
                <SliderControl label="Pan Y" value={settings.wallpaper.posY} min={0} max={100} onChange={(posY) => onUpdateWallpaper({ posY })} />
                <button
                  className="aura-no-drag"
                  onClick={() => onUpdateWallpaper({ posX: 50, posY: 50, zoom: 100, brightness: 100, blur: 0 })}
                  style={{ height: '27px', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.14)', backgroundColor: 'rgba(255,255,255,0.08)', color: '#ffffff', fontSize: '11px', fontWeight: 700, cursor: 'pointer' }}
                >
                  Reset Framing
                </button>
              </div>
            </div>
          )}

          {/* ── 6. GENERAL TAB ── */}
          {tab === 'general' && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: '820px', width: '100%' }}>
              <button
                className="aura-no-drag"
                onClick={() => { onResetLayout(); flash('Layout reset to default'); }}
                style={{ height: '44px', padding: '0 18px', borderRadius: '13px', border: '1px solid rgba(255,255,255,0.16)', backgroundColor: 'rgba(255,255,255,0.09)', color: '#ffffff', fontSize: '12px', fontWeight: 700, cursor: 'pointer' }}
              >
                Reset Layout to Default
              </button>
              <button
                className="aura-no-drag"
                onClick={() => { onResetAll(); flash('All settings restored'); }}
                style={{ height: '44px', padding: '0 18px', borderRadius: '13px', border: '1px solid rgba(248,113,113,0.4)', backgroundColor: 'rgba(239,68,68,0.18)', color: '#fecaca', fontSize: '12px', fontWeight: 700, cursor: 'pointer' }}
              >
                Reset All Settings
              </button>
              <div style={{ width: '1px', height: '42px', backgroundColor: 'rgba(255,255,255,0.1)', margin: '0 4px' }} />
              <button
                className="aura-no-drag"
                onClick={handleExport}
                style={{ height: '44px', padding: '0 18px', borderRadius: '13px', border: '1px solid rgba(56,189,248,0.4)', backgroundColor: 'rgba(14,165,233,0.18)', color: '#bae6fd', fontSize: '12px', fontWeight: 700, cursor: 'pointer' }}
              >
                Export JSON Config
              </button>
              <button
                className="aura-no-drag"
                onClick={() => importRef.current?.click()}
                style={{ height: '44px', padding: '0 18px', borderRadius: '13px', border: '1px solid rgba(52,211,153,0.4)', backgroundColor: 'rgba(16,185,129,0.18)', color: '#a7f3d0', fontSize: '12px', fontWeight: 700, cursor: 'pointer' }}
              >
                Import JSON Config
              </button>
              <input ref={importRef} type="file" accept="application/json" style={{ display: 'none' }} onChange={handleImport} />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}