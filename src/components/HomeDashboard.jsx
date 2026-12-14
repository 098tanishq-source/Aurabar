import React, { useState, useRef, useEffect, useCallback } from 'react';
import HomeWidget from './HomeWidgets';
import SettingsDock from './SettingsDock';
import { WIDGET_CATALOG, DEFAULT_DOCK_APPS } from '../store/useAuraSettings';
import useLiveWeather from '../hooks/useLiveWeather';
import useViewportScale from '../hooks/useViewportScale';
import { PlayIcon, PauseIcon, RewindIcon, ForwardIcon, SettingsIcon } from './notch/NotchIcons';

const localAssets = import.meta.glob('../assets/*.{jpg,jpeg,png,svg}', { eager: true, import: 'default' });

const FALLBACK_ICONS = {
  spotify: 'https://upload.wikimedia.org/wikipedia/commons/1/19/Spotify_logo_without_text.svg',
  ytmusic: 'https://upload.wikimedia.org/wikipedia/commons/6/6a/Youtube_Music_icon.svg',
  valo: 'https://upload.wikimedia.org/wikipedia/commons/f/fc/Valorant_logo_-_pink_color_version.svg',
  discord: 'https://assets-global.website-files.com/6257adef93867e50d84d30e2/636e0a6a49cf127bf92de1e2_icon_clyde_blurple_RGB.png',
  brave: 'https://brave.com/static-assets/images/brave-logo-sans-text.svg',
  obs: 'https://upload.wikimedia.org/wikipedia/commons/d/d3/OBS_Studio_Logo.svg',
  steam: 'https://upload.wikimedia.org/wikipedia/commons/8/83/Steam_icon_logo.svg',
  vscode: 'https://upload.wikimedia.org/wikipedia/commons/9/9a/Visual_Studio_Code_1.35_icon.svg'
};

const CODING_MACROS = [
  { label: 'git status', action: 'git-status', tone: 'var(--aura-text)' },
  { label: 'git pull', action: 'git-pull', tone: 'var(--aura-text)' },
  { label: 'npm run dev', action: 'npm-dev', tone: 'var(--aura-positive)' },
  { label: 'npm run build', action: 'npm-build', tone: 'var(--aura-accent)' }
];

function formatNetSpeed(bps) {
  const n = Number(bps) || 0;
  if (n >= 1048576) return `${(n / 1048576).toFixed(1)} MB/s`;
  if (n >= 1024) return `${Math.round(n / 1024)} KB/s`;
  return `${Math.round(n)} B/s`;
}

function resolveIcon(appKey, searchTerms = []) {
  for (const path in localAssets) {
    const lower = path.toLowerCase();
    if (searchTerms.some((term) => lower.includes(term.toLowerCase()))) return localAssets[path];
  }
  return FALLBACK_ICONS[appKey] || null;
}

function getDockChrome(dock, oled) {
  const alpha = Math.min(1, Math.max(0.2, (dock.opacity ?? 86) / 100));
  const blur = dock.blur ?? 22;

  if (dock.style === 'minimal') {
    return {
      backgroundColor: 'transparent',
      border: '1px solid transparent',
      boxShadow: 'none',
      backdropFilter: 'none',
      borderRadius: '16px'
    };
  }
  if (dock.style === 'oled' || oled) {
    return {
      backgroundColor: `rgba(8, 9, 12, ${Math.min(1, alpha + 0.08).toFixed(2)})`,
      border: '1px solid var(--aura-border)',
      boxShadow: '0 10px 28px rgba(0, 0, 0, 0.85)',
      backdropFilter: `blur(${Math.min(16, blur)}px)`,
      borderRadius: '16px'
    };
  }
  return {
    backgroundColor:
      dock.style === 'dark'
        ? `rgba(16, 18, 24, ${(0.88 * alpha).toFixed(2)})`
        : `rgba(20, 22, 30, ${(0.72 * alpha).toFixed(2)})`,
    border: '1px solid var(--aura-border)',
    boxShadow: '0 12px 30px rgba(0, 0, 0, 0.52)',
    backdropFilter: `blur(${blur}px) saturate(170%)`,
    borderRadius: dock.style === 'floating' ? '999px' : '16px'
  };
}

function GamingTelemetryHUD({ telemetry, activeProcess }) {
  const metrics = [
    { label: 'CPU', value: `${telemetry?.cpu ?? 0}%`, sub: `${telemetry?.cpuTemp ?? 0}°C`, pct: telemetry?.cpu ?? 0, color: 'var(--aura-accent)' },
    { label: 'GPU', value: `${telemetry?.gpu ?? 0}%`, sub: `${telemetry?.gpuTemp ?? 0}°C`, pct: telemetry?.gpu ?? 0, color: 'var(--aura-info)' },
    { label: 'RAM', value: `${telemetry?.ramPercent ?? 0}%`, sub: `${telemetry?.ramUsed ?? '0.0'} / ${telemetry?.ramTotal ?? '0.0'} GB`, pct: telemetry?.ramPercent ?? 0, color: 'var(--aura-warn)' },
    { label: 'Battery', value: `${telemetry?.batteryPercent ?? 100}%`, sub: telemetry?.batteryCharging ? 'Charging' : 'On battery', pct: telemetry?.batteryPercent ?? 100, color: 'var(--aura-positive)' }
  ];

  return (
    <div
      className="aura-no-drag"
      style={{
        position: 'absolute',
        inset: '46px 20px 66px',
        zIndex: 20,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        gap: '12px',
        maxWidth: '720px',
        margin: '0 auto'
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
        <span style={{ fontSize: '14px', fontWeight: 700, color: 'var(--aura-text)' }}>
          Gaming telemetry{activeProcess ? ` (${activeProcess}.exe)` : ''}
        </span>
        <span style={{ fontSize: '12px', color: 'var(--aura-text-muted)', fontVariantNumeric: 'tabular-nums' }}>
          Down {formatNetSpeed(telemetry?.netDownBps)} / Up {formatNetSpeed(telemetry?.netUpBps)}
        </span>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: '10px' }}>
        {metrics.map((m) => (
          <div
            key={m.label}
            style={{
              backgroundColor: 'rgba(10, 11, 16, 0.88)',
              border: '1px solid var(--aura-border)',
              borderRadius: '14px',
              padding: '12px 14px',
              display: 'flex',
              flexDirection: 'column',
              gap: '8px'
            }}
          >
            <span style={{ fontSize: '12px', fontWeight: 600, color: 'var(--aura-text-muted)' }}>{m.label}</span>
            <span style={{ fontSize: '26px', fontWeight: 800, lineHeight: 1, fontVariantNumeric: 'tabular-nums', color: 'var(--aura-text)' }}>
              {m.value}
            </span>
            <div style={{ height: '4px', borderRadius: '999px', backgroundColor: 'var(--aura-surface-hover)', overflow: 'hidden' }}>
              <div
                style={{
                  width: '100%',
                  height: '100%',
                  backgroundColor: m.color,
                  transformOrigin: 'left center',
                  transform: `scaleX(${Math.min(100, Math.max(0, m.pct)) / 100})`,
                  transition: 'transform 0.35s ease'
                }}
              />
            </div>
            <span style={{ fontSize: '11px', color: 'var(--aura-text-muted)', fontVariantNumeric: 'tabular-nums' }}>{m.sub}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function HomeDashboard({
  telemetry = {},
  media = {},
  spotifyPlaying = false,
  ytMusicPlaying = false,
  store,
  settingsOpen,
  settingsTab,
  onOpenSettings,
  onCloseSettings,
  onControl = () => {},
  onOpenSpotifyDeck = () => {},
  onLaunchApp = () => {}
}) {
  const { settings } = store;
  const viewport = useViewportScale();
  const { weather, refreshWeather } = useLiveWeather();

  const [editMode, setEditMode] = useState(false);
  const [selectedWidgetId, setSelectedWidgetId] = useState(null);
  const [draggingId, setDraggingId] = useState(null);
  const [isAdjustWallpaper, setIsAdjustWallpaper] = useState(false);
  const [mousePos, setMousePos] = useState(null);
  const [profileFlyoutOpen, setProfileFlyoutOpen] = useState(false);
  const [activeWindow, setActiveWindow] = useState({ process: '', title: '', profile: 'default' });

  const stageRef = useRef(null);
  const dockRef = useRef(null);
  const dragRef = useRef(null);

  useEffect(() => {
    window.electronAPI?.getActiveWindow?.().then((win) => win?.profile && setActiveWindow(win));
    return window.electronAPI?.onActiveWindowContext?.((win) => win?.profile && setActiveWindow(win));
  }, []);

  const batterySaver = settings.island.motion === 'saver';
  const effectiveProfile = settings.profileLock && settings.profileLock !== 'auto'
    ? settings.profileLock
    : activeWindow.profile;
  const isGaming = effectiveProfile === 'gaming';

  const cycleProfileLock = () => {
    const order = ['auto', 'gaming', 'coding', 'default'];
    const next = order[(order.indexOf(settings.profileLock || 'auto') + 1) % order.length];
    store.setProfileLock(next);
  };

  const dockReservedBottom = Math.round(58 * Math.min(1.2, Math.max(0.95, viewport.scale)));

  const resolveWidgetPixels = useCallback((widget) => {
    const meta = WIDGET_CATALOG.find((c) => c.type === widget.type) || { baseWidth: 140, baseHeight: 116 };
    const effectiveScale = ((widget.scale ?? 100) / 100) * viewport.scale;
    const widthPx = meta.baseWidth * effectiveScale;
    const heightPx = meta.baseHeight * effectiveScale;

    const rawX = typeof widget.xPct === 'number' ? (widget.xPct / 100) * viewport.width : (widget.x ?? 16);
    const rawY = typeof widget.yPct === 'number' ? (widget.yPct / 100) * viewport.height : (widget.y ?? 42);

    const maxX = Math.max(10, viewport.width - widthPx - 10);
    const maxY = Math.max(40, viewport.height - heightPx - dockReservedBottom);

    return {
      x: Math.round(Math.min(maxX, Math.max(10, rawX))),
      y: Math.round(Math.min(maxY, Math.max(40, rawY))),
      effectiveScale
    };
  }, [viewport, dockReservedBottom]);

  const handleWidgetDragStart = useCallback((e, widget) => {
    const pos = resolveWidgetPixels(widget);
    setDraggingId(widget.id);
    dragRef.current = {
      kind: 'widget',
      id: widget.id,
      startX: e.clientX,
      startY: e.clientY,
      origX: pos.x,
      origY: pos.y
    };
  }, [resolveWidgetPixels]);

  useEffect(() => {
    const onPointerMove = (e) => {
      const d = dragRef.current;
      if (!d) return;

      if (d.kind === 'wallpaper') {
        store.updateWallpaper({
          posX: Math.min(100, Math.max(0, Math.round(d.origX - (e.clientX - d.startX) * 0.25))),
          posY: Math.min(100, Math.max(0, Math.round(d.origY - (e.clientY - d.startY) * 0.25)))
        });
        return;
      }

      if (d.kind === 'widget') {
        const nextX = d.origX + (e.clientX - d.startX);
        const nextY = d.origY + (e.clientY - d.startY);
        const xPct = Number(Math.min(92, Math.max(1, (nextX / viewport.width) * 100)).toFixed(2));
        const yPct = Number(Math.min(80, Math.max(9, (nextY / viewport.height) * 100)).toFixed(2));
        store.updateWidget(d.id, { xPct, yPct, x: Math.round(nextX), y: Math.round(nextY) });
      }
    };

    const onPointerUp = () => {
      if (dragRef.current?.kind === 'widget') setDraggingId(null);
      dragRef.current = null;
    };

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
    };
  }, [store, viewport.width, viewport.height]);

  const isPlaying = media?.status === 'Playing' || Boolean(media?.isPlaying);

  const dockApps = (settings.dock?.apps || DEFAULT_DOCK_APPS).map((app) => {
    const key = app.key || app.name.toLowerCase().replace(/\s+/g, '');
    return {
      ...app,
      key,
      img: resolveIcon(key, [key, app.name]),
      action: () => onLaunchApp({ name: app.name, target: app.target })
    };
  });

  const iconSize = Math.round(36 * Math.min(1.2, Math.max(0.9, viewport.scale)));
  const dockGap = settings.dock.spacing === 'compact' ? 5 : settings.dock.spacing === 'wide' ? 10 : 7;
  const dockPadX = 9;
  const dockChrome = getDockChrome(settings.dock, settings.theme.oledHighContrast || isGaming);
  const dockUserScale = (settings.dock.scale ?? 100) / 100;

  const getDockWave = (iconCenter) => {
    if (!settings.dock.magnify || batterySaver || mousePos === null) return { sc: 1, ty: 0 };
    const dist = Math.abs(mousePos - iconCenter);
    if (dist >= 64) return { sc: 1, ty: 0 };
    const factor = Math.cos((dist / 64) * (Math.PI / 2));
    return { sc: 1 + factor * 0.14, ty: -factor * 3 };
  };

  const profileCenter = dockPadX + dockApps.length * (iconSize + dockGap) + 6 + iconSize / 2;
  const settingsCenter = profileCenter + iconSize + dockGap;
  const profileWave = getDockWave(profileCenter);
  const settingsWave = getDockWave(settingsCenter);

  return (
    <div
      ref={stageRef}
      onPointerDown={() => {
        if (editMode) setSelectedWidgetId(null);
        setProfileFlyoutOpen(false);
      }}
      onWheel={(e) => {
        if (!isAdjustWallpaper) return;
        e.preventDefault();
        store.updateWallpaper({ zoom: Math.min(260, Math.max(40, settings.wallpaper.zoom + (e.deltaY > 0 ? -6 : 6))) });
      }}
      style={{
        width: '100%',
        height: '100%',
        backgroundColor: 'var(--aura-bg)',
        position: 'relative',
        overflow: 'hidden',
        cursor: isAdjustWallpaper ? 'grab' : 'default'
      }}
    >
      {/* Wallpaper */}
      {settings.wallpaper.url && (
        <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', zIndex: 0, pointerEvents: 'none' }}>
          <img
            src={settings.wallpaper.url}
            alt=""
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              objectPosition: `${settings.wallpaper.posX}% ${settings.wallpaper.posY}%`,
              transform: `scale(${settings.wallpaper.zoom / 100})`,
              transformOrigin: `${settings.wallpaper.posX}% ${settings.wallpaper.posY}%`,
              filter: `brightness(${isGaming ? 32 : settings.wallpaper.brightness}%) blur(${isGaming ? 8 : settings.wallpaper.blur}px)`,
              transition: dragRef.current?.kind === 'wallpaper' ? 'none' : 'transform 0.18s ease, filter 0.25s ease'
            }}
          />
        </div>
      )}

      {/* Wallpaper Reframe Mode */}
      {isAdjustWallpaper && (
        <>
          <div
            className="aura-no-drag"
            onPointerDown={(e) => {
              e.stopPropagation();
              dragRef.current = {
                kind: 'wallpaper',
                startX: e.clientX,
                startY: e.clientY,
                origX: settings.wallpaper.posX,
                origY: settings.wallpaper.posY
              };
            }}
            style={{ position: 'absolute', inset: 0, zIndex: 35, cursor: 'grabbing', backgroundColor: 'rgba(0,0,0,0.2)', touchAction: 'none' }}
          />
          <div
            className="aura-no-drag"
            style={{
              position: 'fixed',
              bottom: '12px',
              left: '50%',
              transform: 'translateX(-50%)',
              zIndex: 90,
              backgroundColor: 'var(--aura-surface-strong)',
              border: '1px solid var(--aura-border)',
              borderRadius: '999px',
              padding: '6px 14px',
              display: 'flex',
              alignItems: 'center',
              gap: '10px'
            }}
          >
            <span style={{ fontSize: '12px', fontWeight: 600 }}>Drag to frame (zoom {settings.wallpaper.zoom}%)</span>
            <button type="button" className="aura-btn" onClick={() => store.updateWallpaper({ posX: 50, posY: 50, zoom: 100 })} style={{ padding: '4px 10px', fontSize: '11px' }}>
              Reset
            </button>
            <button type="button" className="aura-btn-primary" onClick={() => setIsAdjustWallpaper(false)} style={{ padding: '5px 14px', fontSize: '11.5px' }}>
              Done
            </button>
          </div>
        </>
      )}

      {/* Gaming Mode = Telemetry Only | Normal Mode = Home Widgets */}
      {isGaming ? (
        <GamingTelemetryHUD telemetry={telemetry} activeProcess={activeWindow.process} />
      ) : (
        settings.widgets.map((widget) => {
          const resolved = resolveWidgetPixels(widget);
          return (
            <HomeWidget
              key={widget.id}
              widget={{ ...widget, x: resolved.x, y: resolved.y, scale: Math.round(resolved.effectiveScale * 100) }}
              theme={settings.theme}
              batterySaver={batterySaver}
              editMode={editMode}
              settingsOpen={settingsOpen}
              isSelected={selectedWidgetId === widget.id}
              isDragging={draggingId === widget.id}
              telemetry={telemetry}
              weather={weather}
              onRefreshWeather={refreshWeather}
              onSelect={(id) => {
                setSelectedWidgetId(id);
                if (id) onOpenSettings?.('widgets');
              }}
              onEnterEditMode={(id) => {
                setEditMode(true);
                setSelectedWidgetId(id);
                onOpenSettings?.('widgets');
              }}
              onRemove={store.removeWidget}
              onCyclePreset={(id) => {
                const w = settings.widgets.find((item) => item.id === id);
                if (!w) return;
                const cycle = [{ p: 'S', s: 84 }, { p: 'M', s: 100 }, { p: 'L', s: 116 }];
                const next = cycle[(cycle.findIndex((c) => c.p === (w.sizePreset || 'M')) + 1) % cycle.length];
                store.updateWidget(id, { sizePreset: next.p, scale: next.s });
              }}
              onDragStart={handleWidgetDragStart}
              onPhotoUpload={(id, file) => {
                const reader = new FileReader();
                reader.onload = (ev) => typeof ev.target?.result === 'string' && store.updateWidget(id, { photoUrl: ev.target.result });
                reader.readAsDataURL(file);
              }}
            />
          );
        })
      )}

      {/* Profile Popover */}
      {profileFlyoutOpen && (
        <div
          className="aura-no-drag"
          onPointerDown={(e) => e.stopPropagation()}
          style={{
            position: 'fixed',
            bottom: `${iconSize + 20}px`,
            right: '16px',
            width: 'min(290px, calc(100% - 32px))',
            backgroundColor: 'var(--aura-surface-strong)',
            backdropFilter: 'blur(20px)',
            borderRadius: '16px',
            border: '1px solid var(--aura-border)',
            boxShadow: 'var(--aura-shadow)',
            padding: '12px',
            zIndex: 85,
            display: 'flex',
            flexDirection: 'column',
            gap: '9px'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: '12.5px', fontWeight: 700, textTransform: 'capitalize' }}>
              {effectiveProfile} profile
            </span>
            <button type="button" className="aura-btn" onClick={cycleProfileLock} style={{ padding: '4px 10px', fontSize: '11px', fontWeight: 600 }}>
              {settings.profileLock !== 'auto' ? 'Locked' : 'Auto'}
            </button>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '5px' }}>
            {[
              { id: 'auto', label: 'Auto' },
              { id: 'gaming', label: 'Gaming' },
              { id: 'coding', label: 'Coding' }
            ].map((opt) => (
              <button
                key={opt.id}
                type="button"
                className={settings.profileLock === opt.id ? 'aura-btn-primary' : 'aura-btn'}
                onClick={() => store.setProfileLock(opt.id)}
                style={{ height: '30px', fontSize: '11.5px' }}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {effectiveProfile === 'coding' && (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px' }}>
              {CODING_MACROS.map((cmd) => (
                <button
                  key={cmd.action}
                  type="button"
                  className="aura-btn"
                  onClick={() => {
                    window.electronAPI?.triggerMacro?.(cmd.action);
                    setProfileFlyoutOpen(false);
                  }}
                  style={{
                    minHeight: '34px',
                    color: cmd.tone,
                    fontSize: '11px',
                    fontWeight: 600,
                    textAlign: 'left',
                    padding: '0 8px',
                    fontFamily: 'var(--font-mono)'
                  }}
                >
                  $ {cmd.label}
                </button>
              ))}
            </div>
          )}

          {isGaming && (
            <div style={{ fontSize: '11.5px', color: 'var(--aura-text-muted)', lineHeight: 1.4 }}>
              Widgets hidden. Showing live system telemetry only.
            </div>
          )}
        </div>
      )}

      {/* Bottom Row: App Dock + Right-Side Media Control Pill */}
      <div
        className="aura-no-drag"
        style={{
          position: 'fixed',
          bottom: '6px',
          left: '50%',
          transform: `translate3d(-50%, ${settingsOpen || isAdjustWallpaper ? '90px' : '0px'}, 0) scale(${dockUserScale})`,
          transformOrigin: 'bottom center',
          transition: batterySaver ? 'none' : 'transform 0.24s cubic-bezier(0.22, 1, 0.36, 1)',
          zIndex: 60,
          maxWidth: 'calc(100% - 16px)',
          display: 'flex',
          alignItems: 'flex-end',
          gap: '8px',
          pointerEvents: settingsOpen || isAdjustWallpaper ? 'none' : 'auto'
        }}
      >
        {/* App Dock */}
        <div
          ref={dockRef}
          onMouseMove={(e) => {
            if (settings.dock.magnify && !batterySaver && dockRef.current) {
              setMousePos((e.clientX - dockRef.current.getBoundingClientRect().left) / dockUserScale);
            }
          }}
          onMouseLeave={() => setMousePos(null)}
          style={{
            height: `${iconSize + 10}px`,
            backgroundColor: dockChrome.backgroundColor,
            backdropFilter: dockChrome.backdropFilter,
            WebkitBackdropFilter: dockChrome.backdropFilter,
            borderRadius: dockChrome.borderRadius,
            border: dockChrome.border,
            boxShadow: dockChrome.boxShadow,
            display: 'flex',
            alignItems: 'flex-end',
            gap: `${dockGap}px`,
            padding: `4px ${dockPadX}px`
          }}
        >
          {dockApps.map((app, idx) => {
            const center = dockPadX + idx * (iconSize + dockGap) + iconSize / 2;
            const wave = getDockWave(center);
            const isOpen =
              (app.key === 'ytmusic' && ytMusicPlaying) ||
              (app.key === 'brave' && ytMusicPlaying) ||
              (app.key === 'spotify' && spotifyPlaying);
            const isProfileMatch = app.profileKey && app.profileKey === effectiveProfile;

            return (
              <button
                key={app.id}
                type="button"
                onClick={app.action}
                title={app.name}
                aria-label={app.name}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  background: 'none',
                  border: 'none',
                  padding: 0,
                  transform: `translate3d(0, ${wave.ty}px, 0) scale(${wave.sc})`,
                  transformOrigin: 'bottom center',
                  transition: mousePos === null ? 'transform 0.18s ease' : 'none',
                  cursor: 'pointer'
                }}
              >
                <div
                  style={{
                    width: `${iconSize}px`,
                    height: `${iconSize}px`,
                    borderRadius: '10px',
                    overflow: 'hidden',
                    backgroundColor: 'var(--aura-surface)',
                    border: isProfileMatch ? '1.5px solid var(--aura-accent)' : '1px solid var(--aura-border)',
                    display: 'grid',
                    placeItems: 'center'
                  }}
                >
                  {app.img ? (
                    <img src={app.img} alt={app.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  ) : (
                    <span style={{ fontSize: '11px', fontWeight: 700 }}>{app.name.slice(0, 2).toUpperCase()}</span>
                  )}
                </div>
                <span
                  style={{
                    width: '3.5px',
                    height: '3.5px',
                    borderRadius: '50%',
                    marginTop: '2px',
                    backgroundColor: settings.dock.showDots && (isOpen || isProfileMatch) ? 'var(--aura-text)' : 'transparent'
                  }}
                />
              </button>
            );
          })}

          <div style={{ width: '1px', height: `${Math.round(iconSize * 0.65)}px`, backgroundColor: 'var(--aura-border)', alignSelf: 'center' }} />

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setProfileFlyoutOpen((v) => !v);
            }}
            title="Profile mode"
            aria-label="Profile mode"
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              background: 'none',
              border: 'none',
              padding: 0,
              cursor: 'pointer',
              transform: `translate3d(0, ${profileWave.ty}px, 0) scale(${profileWave.sc})`,
              transformOrigin: 'bottom center'
            }}
          >
            <div
              style={{
                width: `${iconSize}px`,
                height: `${iconSize}px`,
                borderRadius: '10px',
                backgroundColor: isGaming || profileFlyoutOpen ? 'var(--aura-accent)' : 'var(--aura-surface-soft)',
                border: '1px solid var(--aura-border)',
                display: 'grid',
                placeItems: 'center',
                fontSize: '10px',
                fontWeight: 800
              }}
            >
              {isGaming ? 'GAM' : effectiveProfile === 'coding' ? 'DEV' : 'STD'}
            </div>
            <span style={{ width: '3.5px', height: '3.5px', marginTop: '2px' }} />
          </button>

          <button
            type="button"
            onClick={() => {
              setProfileFlyoutOpen(false);
              onOpenSettings?.('widgets');
            }}
            title="AuraBar settings"
            aria-label="AuraBar settings"
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              background: 'none',
              border: 'none',
              padding: 0,
              cursor: 'pointer',
              transform: `translate3d(0, ${settingsWave.ty}px, 0) scale(${settingsWave.sc})`,
              transformOrigin: 'bottom center'
            }}
          >
            <div
              style={{
                width: `${iconSize}px`,
                height: `${iconSize}px`,
                borderRadius: '10px',
                backgroundColor: 'var(--aura-surface-soft)',
                border: '1px solid var(--aura-border)',
                display: 'grid',
                placeItems: 'center'
              }}
            >
              <SettingsIcon size={17} color="var(--aura-text)" />
            </div>
            <span style={{ width: '3.5px', height: '3.5px', marginTop: '2px' }} />
          </button>
        </div>

        {/* Right-Side Media Control Pill */}
        <div
          style={{
            height: `${iconSize + 10}px`,
            backgroundColor: dockChrome.backgroundColor,
            backdropFilter: dockChrome.backdropFilter,
            WebkitBackdropFilter: dockChrome.backdropFilter,
            borderRadius: dockChrome.borderRadius,
            border: dockChrome.border,
            boxShadow: dockChrome.boxShadow,
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            padding: '0 9px'
          }}
        >
          <button
            type="button"
            onClick={onOpenSpotifyDeck}
            title={media?.title ? `${media.title} — Open deck` : 'Open media deck'}
            aria-label="Open media deck"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '7px',
              background: 'none',
              border: 'none',
              padding: 0,
              cursor: 'pointer',
              maxWidth: '112px'
            }}
          >
            <div
              style={{
                width: `${iconSize - 4}px`,
                height: `${iconSize - 4}px`,
                borderRadius: '8px',
                overflow: 'hidden',
                backgroundColor: 'var(--aura-surface)',
                border: '1px solid var(--aura-border)',
                flexShrink: 0,
                display: 'grid',
                placeItems: 'center'
              }}
            >
              {media?.albumCover ? (
                <img src={media.albumCover} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              ) : (
                <PlayIcon size={12} color="var(--aura-text-muted)" />
              )}
            </div>
            <div style={{ minWidth: 0, textAlign: 'left' }}>
              <div style={{ fontSize: '11px', fontWeight: 700, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {media?.title || 'Idle'}
              </div>
              <div style={{ fontSize: '9.5px', color: 'var(--aura-text-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {media?.artist || 'No track'}
              </div>
            </div>
          </button>

          <div style={{ width: '1px', height: `${Math.round(iconSize * 0.55)}px`, backgroundColor: 'var(--aura-border)' }} />

          <button
            type="button"
            className="aura-btn"
            aria-label="Previous track"
            onClick={() => onControl('prev')}
            style={{ width: '28px', height: '28px', borderRadius: '8px', display: 'grid', placeItems: 'center', border: 'none' }}
          >
            <RewindIcon size={13} color="var(--aura-text)" />
          </button>

          <button
            type="button"
            className="aura-btn-primary"
            aria-label={isPlaying ? 'Pause' : 'Play'}
            onClick={() => onControl('play-pause')}
            style={{ width: '32px', height: '32px', display: 'grid', placeItems: 'center' }}
          >
            {isPlaying ? <PauseIcon size={13} color="var(--aura-text-inverse)" /> : <PlayIcon size={12} color="var(--aura-text-inverse)" />}
          </button>

          <button
            type="button"
            className="aura-btn"
            aria-label="Next track"
            onClick={() => onControl('next')}
            style={{ width: '28px', height: '28px', borderRadius: '8px', display: 'grid', placeItems: 'center', border: 'none' }}
          >
            <ForwardIcon size={13} color="var(--aura-text)" />
          </button>
        </div>
      </div>

      {/* Settings Studio */}
      {settingsOpen && (
        <SettingsDock
          initialTab={settingsTab}
          settings={settings}
          selectedWidgetId={selectedWidgetId}
          onSelectWidget={setSelectedWidgetId}
          editMode={editMode}
          onToggleEditMode={() => {
            setEditMode((m) => {
              if (m) setSelectedWidgetId(null);
              return !m;
            });
          }}
          onAddWidget={store.addWidget}
          onRemoveWidget={store.removeWidget}
          onUpdateWidget={store.updateWidget}
          onClearWidgets={store.clearWidgets}
          onResetLayout={store.resetLayout}
          onApplyLayoutPreset={store.applyLayoutPreset}
          onAddDockApp={store.addDockApp}
          onRemoveDockApp={store.removeDockApp}
          onAddNotchApp={store.addNotchApp}
          onRemoveNotchApp={store.removeNotchApp}
          onResetAll={store.resetAllSettings}
          onUpdateIsland={store.updateIsland}
          onToggleIslandPanel={store.toggleIslandPanel}
          onUpdateDock={store.updateDock}
          onUpdateTheme={store.updateTheme}
          onUpdateWallpaper={store.updateWallpaper}
          onStartWallpaperDrag={() => {
            setEditMode(false);
            onCloseSettings?.();
            setIsAdjustWallpaper(true);
          }}
          onExportJson={store.exportConfigJson}
          onImportJson={store.importConfigJson}
          onClose={() => {
            setEditMode(false);
            setSelectedWidgetId(null);
            onCloseSettings?.();
          }}
        />
      )}
    </div>
  );
}