import React, { useState, useRef, useEffect, useCallback } from 'react';
import HomeWidget from './HomeWidgets';
import SettingsDock from './SettingsDock';
import { WIDGET_CATALOG, DEFAULT_DOCK_APPS } from '../store/useAuraSettings';
import useLiveWeather from '../hooks/useLiveWeather';

const localAssets = import.meta.glob('../assets/*.{jpg,jpeg,png,svg}', {
  eager: true,
  import: 'default'
});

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

function resolveIcon(appKey, searchTerms = []) {
  for (const p in localAssets) {
    const lower = p.toLowerCase();
    for (const term of searchTerms) {
      if (lower.includes(term.toLowerCase())) return localAssets[p];
    }
  }
  return FALLBACK_ICONS[appKey] || null;
}

function getDockChrome(dock, oled) {
  const alpha = Math.min(1, Math.max(0.15, (dock.opacity ?? 84) / 100));
  const blur = dock.blur ?? 36;
  const style = dock.style || 'liquid';

  if (style === 'minimal') {
    return {
      backgroundColor: 'transparent',
      border: '1px solid transparent',
      boxShadow: 'none',
      backdropFilter: 'none',
      borderRadius: '20px'
    };
  }
  if (style === 'oled') {
    return {
      backgroundColor: `rgba(0, 0, 0, ${Math.min(1, alpha + 0.1).toFixed(2)})`,
      border: oled ? '1px solid rgba(255, 255, 255, 0.38)' : '1px solid rgba(255, 255, 255, 0.15)',
      boxShadow: '0 20px 54px rgba(0, 0, 0, 0.94)',
      backdropFilter: `blur(${Math.min(16, blur)}px)`,
      borderRadius: '22px'
    };
  }
  if (style === 'dark') {
    return {
      backgroundColor: `rgba(16, 17, 24, ${(0.84 * alpha).toFixed(2)})`,
      border: '1px solid rgba(255, 255, 255, 0.18)',
      boxShadow: '0 22px 54px rgba(0, 0, 0, 0.75), inset 0 1px 1px rgba(255,255,255,0.18)',
      backdropFilter: `blur(${blur}px) saturate(200%)`,
      borderRadius: '22px'
    };
  }
  if (style === 'floating') {
    return {
      backgroundColor: `rgba(255, 255, 255, ${(0.18 * alpha).toFixed(2)})`,
      border: '1px solid rgba(255, 255, 255, 0.34)',
      boxShadow: '0 24px 60px rgba(0, 0, 0, 0.7), inset 0 1.5px 1.5px rgba(255, 255, 255, 0.45)',
      backdropFilter: `blur(${blur}px) saturate(220%)`,
      borderRadius: '999px'
    };
  }
  return {
    backgroundColor: `rgba(255, 255, 255, ${(0.16 * alpha).toFixed(2)})`,
    border: '1px solid rgba(255, 255, 255, 0.32)',
    boxShadow: '0 24px 60px rgba(0, 0, 0, 0.7), inset 0 1.5px 1.5px rgba(255, 255, 255, 0.44)',
    backdropFilter: `blur(${blur}px) saturate(220%)`,
    borderRadius: '22px'
  };
}

export default function HomeDashboard({
  calendarInfo = {},
  telemetry = {},
  media = {},
  openedApps = [],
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
  const [editMode, setEditMode] = useState(false);
  const [selectedWidgetId, setSelectedWidgetId] = useState(null);
  const [draggingId, setDraggingId] = useState(null);
  const [isAdjustWallpaper, setIsAdjustWallpaper] = useState(false);
  const [mousePos, setMousePos] = useState(null);
  const [profileFlyoutOpen, setProfileFlyoutOpen] = useState(false);

  // Active Window & Auto-Detection Context
  const [activeWindow, setActiveWindow] = useState({ process: '', title: '', profile: 'default' });

  useEffect(() => {
    window.electronAPI?.getActiveWindow?.().then((win) => {
      if (win?.profile) setActiveWindow(win);
    });
    return window.electronAPI?.onActiveWindowContext?.((win) => {
      if (win?.profile) setActiveWindow(win);
    });
  }, []);

  const { weather, refreshWeather } = useLiveWeather();

  const stageRef = useRef(null);
  const dockRef = useRef(null);
  const widgetDragRef = useRef(null);
  const wallDragRef = useRef(null);
  const dragRafRef = useRef(null);
  const pendingDragPosRef = useRef(null);

  const batterySaver = settings.island.motion === 'saver';

  // Resolved Profile (Manual Lock takes precedence over active window)
  const effectiveProfile = settings.profileLock && settings.profileLock !== 'auto'
    ? settings.profileLock
    : activeWindow.profile;

  const cycleProfileLock = () => {
    const list = ['auto', 'coding', 'gaming', 'media', 'default'];
    const idx = list.indexOf(settings.profileLock || 'auto');
    const next = list[(idx + 1) % list.length];
    store.setProfileLock(next);
  };

  const handleWidgetDragStart = useCallback((e, widget) => {
    if (!stageRef.current) return;
    const rect = stageRef.current.getBoundingClientRect();
    const meta = WIDGET_CATALOG.find((c) => c.type === widget.type) || { baseWidth: 160, baseHeight: 150 };
    const sc = (widget.scale ?? 100) / 100;
    const wPx = meta.baseWidth * sc;
    const hPx = meta.baseHeight * sc;
    setDraggingId(widget.id);
    widgetDragRef.current = {
      id: widget.id,
      startX: e.clientX,
      startY: e.clientY,
      origX: widget.x,
      origY: widget.y,
      minX: 12,
      minY: 42,
      maxX: Math.max(12, rect.width - wPx - 12),
      maxY: Math.max(44, rect.height - 74 - hPx)
    };
  }, []);

  useEffect(() => {
    const flushPendingDrag = () => {
      dragRafRef.current = null;
      const pending = pendingDragPosRef.current;
      if (!pending) return;
      pendingDragPosRef.current = null;
      if (pending.kind === 'widget') {
        store.updateWidget(pending.id, { x: pending.x, y: pending.y });
      } else if (pending.kind === 'wallpaper') {
        store.updateWallpaper({ posX: pending.posX, posY: pending.posY });
      }
    };

    const onPointerMove = (e) => {
      if (wallDragRef.current) {
        const d = wallDragRef.current;
        pendingDragPosRef.current = {
          kind: 'wallpaper',
          posX: Math.min(100, Math.max(0, Math.round(d.origX - (e.clientX - d.startX) * 0.25))),
          posY: Math.min(100, Math.max(0, Math.round(d.origY - (e.clientY - d.startY) * 0.25)))
        };
        if (!dragRafRef.current) dragRafRef.current = requestAnimationFrame(flushPendingDrag);
        return;
      }

      if (widgetDragRef.current) {
        const d = widgetDragRef.current;
        const x = Math.round(Math.min(d.maxX, Math.max(d.minX, d.origX + (e.clientX - d.startX))));
        const y = Math.round(Math.min(d.maxY, Math.max(d.minY, d.origY + (e.clientY - d.startY))));
        pendingDragPosRef.current = { kind: 'widget', id: d.id, x, y };
        if (!dragRafRef.current) dragRafRef.current = requestAnimationFrame(flushPendingDrag);
      }
    };

    const onPointerUp = () => {
      if (dragRafRef.current) {
        cancelAnimationFrame(dragRafRef.current);
        flushPendingDrag();
      }
      wallDragRef.current = null;
      if (widgetDragRef.current) {
        widgetDragRef.current = null;
        setDraggingId(null);
      }
    };

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
    return () => {
      if (dragRafRef.current) cancelAnimationFrame(dragRafRef.current);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
    };
  }, [store]);

  const handleEnterEditMode = useCallback((widgetId) => {
    setEditMode(true);
    setSelectedWidgetId(widgetId);
    onOpenSettings?.('widgets');
  }, [onOpenSettings]);

  const handleSelectWidget = useCallback((widgetId) => {
    setSelectedWidgetId(widgetId);
    if (widgetId) onOpenSettings?.('widgets');
  }, [onOpenSettings]);

  const handleCyclePreset = useCallback((id) => {
    const w = settings.widgets.find((item) => item.id === id);
    if (!w) return;
    const cycle = [
      { p: 'S', s: 78 },
      { p: 'M', s: 100 },
      { p: 'L', s: 124 }
    ];
    const idx = cycle.findIndex((c) => c.p === (w.sizePreset || 'M'));
    const next = cycle[(idx + 1) % cycle.length];
    store.updateWidget(id, { sizePreset: next.p, scale: next.s });
  }, [settings.widgets, store]);

  const handlePhotoUpload = useCallback((id, file) => {
    const reader = new FileReader();
    reader.onload = (ev) => {
      if (typeof ev.target?.result === 'string') {
        store.updateWidget(id, { photoUrl: ev.target.result });
      }
    };
    reader.readAsDataURL(file);
  }, [store]);

  const isPlaying = media?.status === 'Playing' || Boolean(media?.isPlaying);
  const appIdLower = (media?.appId || '').toLowerCase();
  const isYTMusic = media?.source === 'ytmusic' || appIdLower.includes('brave') || appIdLower.includes('chrome');
  const isSpotifyActive = !isYTMusic && (media?.source === 'spotify' || appIdLower.includes('spotify'));

  const dockApps = (settings.dock?.apps || DEFAULT_DOCK_APPS).map((app) => {
    const key = app.key || app.name.toLowerCase().replace(/\s+/g, '');
    const img = resolveIcon(key, [key, app.name]) || null;
    return {
      ...app,
      img,
      action: () => onLaunchApp({ name: app.name, target: app.target })
    };
  });

  const dockChrome = getDockChrome(settings.dock, settings.theme.oledHighContrast || effectiveProfile === 'gaming');
  const dockScale = (settings.dock.scale ?? 100) / 100;
  const dockGap = settings.dock.spacing === 'compact' ? 6 : settings.dock.spacing === 'wide' ? 16 : 10;

  const getDockWave = (iconCenter) => {
    if (!settings.dock.magnify || batterySaver || mousePos === null) {
      return { sc: 1, ty: 0 };
    }
    const dist = Math.abs(mousePos - iconCenter);
    if (dist < 82) {
      const factor = Math.cos((dist / 82) * (Math.PI / 2));
      return {
        sc: 1 + factor * 0.18,
        ty: -factor * 5
      };
    }
    return { sc: 1, ty: 0 };
  };

  // Profile icon & Settings icon positions on dock
  const profileIconCenter = 14 + dockApps.length * (44 + dockGap) + 5 + 22;
  const profileWave = getDockWave(profileIconCenter);

  const settingsIconCenter = profileIconCenter + 44 + dockGap;
  const settingsWave = getDockWave(settingsIconCenter);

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
        width: '100vw',
        height: '100vh',
        backgroundColor: '#050608',
        position: 'relative',
        overflow: 'hidden',
        userSelect: 'none',
        cursor: isAdjustWallpaper ? 'grab' : 'default'
      }}
    >
      {/* ── WALLPAPER LAYER ── */}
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
            filter: `brightness(${effectiveProfile === 'gaming' ? Math.min(65, settings.wallpaper.brightness) : settings.wallpaper.brightness}%) blur(${settings.wallpaper.blur}px)`,
            transition: wallDragRef.current ? 'none' : 'transform 0.18s ease, filter 0.28s ease'
          }}
        />
      </div>

      {/* ── WALLPAPER DRAG-TO-REFRAME SURFACE ── */}
      {isAdjustWallpaper && (
        <>
          <div
            className="aura-no-drag"
            onPointerDown={(e) => {
              e.stopPropagation();
              wallDragRef.current = {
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
              bottom: '20px',
              left: '50%',
              transform: 'translateX(-50%)',
              zIndex: 90,
              backgroundColor: 'rgba(15, 23, 42, 0.94)',
              backdropFilter: 'blur(30px)',
              border: '1px solid rgba(255, 255, 255, 0.24)',
              borderRadius: '999px',
              padding: '8px 18px',
              display: 'flex',
              alignItems: 'center',
              gap: '14px',
              boxShadow: '0 16px 40px rgba(0, 0, 0, 0.78)'
            }}
          >
            <span style={{ fontSize: '12px', fontWeight: 700, color: '#f8fafc' }}>
              Drag to frame • Scroll to zoom ({settings.wallpaper.zoom}%)
            </span>
            <button
              className="aura-no-drag"
              onClick={() => store.updateWallpaper({ posX: 50, posY: 50, zoom: 100 })}
              style={{ backgroundColor: 'rgba(255,255,255,0.14)', border: 'none', borderRadius: '999px', padding: '5px 12px', color: '#fff', fontSize: '11px', fontWeight: 700, cursor: 'pointer' }}
            >
              Reset
            </button>
            <button
              className="aura-no-drag"
              onClick={() => setIsAdjustWallpaper(false)}
              style={{ backgroundColor: '#10b981', border: 'none', borderRadius: '999px', padding: '5px 16px', color: '#000', fontSize: '11.5px', fontWeight: 900, cursor: 'pointer' }}
            >
              ✓ Set Wallpaper
            </button>
          </div>
        </>
      )}

      {/* ── MODULAR WIDGET LAYER ── */}
      {settings.widgets.map((widget) => (
        <HomeWidget
          key={widget.id}
          widget={widget}
          theme={settings.theme}
          batterySaver={batterySaver}
          editMode={editMode}
          settingsOpen={settingsOpen}
          isSelected={selectedWidgetId === widget.id}
          isDragging={draggingId === widget.id}
          media={media}
          telemetry={telemetry}
          calendarInfo={calendarInfo}
          weather={weather}
          onRefreshWeather={refreshWeather}
          onControl={onControl}
          onOpenDeck={onOpenSpotifyDeck}
          onSelect={handleSelectWidget}
          onEnterEditMode={handleEnterEditMode}
          onRemove={store.removeWidget}
          onCyclePreset={handleCyclePreset}
          onDragStart={handleWidgetDragStart}
          onPhotoUpload={handlePhotoUpload}
        />
      ))}

      {/* ── REALISTIC PROFILE COMMAND FLYOUT (Anchored Right Above Profile Dock Icon) ── */}
      {profileFlyoutOpen && (
        <div
          className="aura-no-drag"
          onPointerDown={(e) => e.stopPropagation()}
          style={{
            position: 'fixed',
            bottom: '74px',
            left: '50%',
            transform: 'translateX(80px)',
            width: '320px',
            backgroundColor: 'rgba(18, 19, 26, 0.94)',
            backdropFilter: 'blur(48px) saturate(210%)',
            WebkitBackdropFilter: 'blur(48px) saturate(210%)',
            borderRadius: '20px',
            border: '1px solid rgba(255, 255, 255, 0.16)',
            boxShadow: '0 24px 60px rgba(0,0,0,0.85), inset 0 1px 0 rgba(255,255,255,0.18)',
            padding: '13px 14px',
            zIndex: 85,
            display: 'flex',
            flexDirection: 'column',
            gap: '10px'
          }}
        >
          {/* Header & Lock Mode Toggle */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
              <span
                style={{
                  width: '9px',
                  height: '9px',
                  borderRadius: '50%',
                  backgroundColor:
                    effectiveProfile === 'coding' ? '#38bdf8' :
                    effectiveProfile === 'gaming' ? '#ef4444' :
                    effectiveProfile === 'media' ? '#c084fc' : '#34d399',
                  boxShadow: '0 0 10px currentColor'
                }}
              />
              <span style={{ fontSize: '13px', fontWeight: 900, color: '#ffffff', letterSpacing: '0.02em', textTransform: 'uppercase' }}>
                {effectiveProfile} Profile
              </span>
            </div>

            <button
              onClick={cycleProfileLock}
              title="Toggle Auto or Lock to a profile"
              style={{
                border: '1px solid rgba(255,255,255,0.18)',
                borderRadius: '999px',
                padding: '3px 9px',
                backgroundColor: settings.profileLock !== 'auto' ? 'rgba(56, 189, 248, 0.22)' : 'rgba(255,255,255,0.08)',
                color: settings.profileLock !== 'auto' ? '#7dd3fc' : 'rgba(255,255,255,0.7)',
                fontSize: '10px',
                fontWeight: 800,
                cursor: 'pointer'
              }}
            >
              {settings.profileLock !== 'auto' ? `🔒 Locked` : `⚡ Auto`}
            </button>
          </div>

          {activeWindow.process && (
            <div style={{ fontSize: '10.5px', color: 'rgba(255,255,255,0.5)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              Window: <span style={{ color: '#fff' }}>{activeWindow.process}.exe</span> {activeWindow.title ? `· ${activeWindow.title}` : ''}
            </div>
          )}

          {/* Quick-Click Command Grid: Zero Typing Required */}
          {effectiveProfile === 'coding' ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <span style={{ fontSize: '10px', fontWeight: 800, color: '#38bdf8', letterSpacing: '0.06em' }}>
                TAP TO RUN COMMAND
              </span>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px' }}>
                {[
                  { label: 'git status', act: 'git-status', color: '#ffffff' },
                  { label: 'git pull', act: 'git-pull', color: '#ffffff' },
                  { label: 'npm run dev', act: 'npm-dev', color: '#4ade80' },
                  { label: 'npm run build', act: 'npm-build', color: '#f47292' }
                ].map((cmd) => (
                  <button
                    key={cmd.label}
                    onClick={() => {
                      window.electronAPI?.triggerMacro?.(cmd.act);
                      setProfileFlyoutOpen(false);
                    }}
                    style={{
                      height: '34px',
                      borderRadius: '10px',
                      border: '1px solid rgba(255,255,255,0.1)',
                      backgroundColor: 'rgba(255,255,255,0.06)',
                      color: cmd.color,
                      fontSize: '11.5px',
                      fontWeight: 800,
                      cursor: 'pointer',
                      textAlign: 'left',
                      padding: '0 10px',
                      fontFamily: 'Consolas, monospace'
                    }}
                  >
                    $ {cmd.label}
                  </button>
                ))}
              </div>
            </div>
          ) : effectiveProfile === 'gaming' ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <span style={{ fontSize: '10px', fontWeight: 800, color: '#ef4444', letterSpacing: '0.06em' }}>
                GAME MODE ACTIVE
              </span>
              <div style={{ backgroundColor: 'rgba(0,0,0,0.4)', borderRadius: '10px', padding: '10px', display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: '#fff' }}>
                <span>GPU: <b style={{ color: '#38bdf8' }}>{telemetry?.gpu ?? 0}%</b> ({telemetry?.gpuTemp ?? 42}°C)</span>
                <span>CPU: <b style={{ color: '#f47292' }}>{telemetry?.cpu ?? 0}%</b></span>
              </div>
              <div style={{ fontSize: '10.5px', color: 'rgba(255,255,255,0.5)', lineHeight: 1.35 }}>
                Distraction-free OLED mode active. Audio &amp; mic toggles are available directly in your Dynamic Notch above.
              </div>
            </div>
          ) : effectiveProfile === 'media' ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <span style={{ fontSize: '10px', fontWeight: 800, color: '#c084fc', letterSpacing: '0.06em' }}>
                MEDIA CONTROLS
              </span>
              <div style={{ display: 'flex', gap: '6px' }}>
                <button
                  onClick={() => onControl('prev')}
                  style={{ flex: 1, height: '34px', borderRadius: '10px', border: 'none', backgroundColor: 'rgba(255,255,255,0.08)', color: '#fff', cursor: 'pointer', fontSize: '13px' }}
                >
                  ⏮
                </button>
                <button
                  onClick={() => onControl('play-pause')}
                  style={{ flex: 1.5, height: '34px', borderRadius: '10px', border: 'none', backgroundColor: '#a855f7', color: '#fff', fontWeight: 800, cursor: 'pointer', fontSize: '11px' }}
                >
                  {isPlaying ? 'PAUSE' : 'PLAY'}
                </button>
                <button
                  onClick={() => onControl('next')}
                  style={{ flex: 1, height: '34px', borderRadius: '10px', border: 'none', backgroundColor: 'rgba(255,255,255,0.08)', color: '#fff', cursor: 'pointer', fontSize: '13px' }}
                >
                  ⏭
                </button>
                <button
                  onClick={() => { setProfileFlyoutOpen(false); onOpenSpotifyDeck(); }}
                  style={{ flex: 1.8, height: '34px', borderRadius: '10px', border: '1px solid rgba(255,255,255,0.14)', backgroundColor: 'rgba(255,255,255,0.08)', color: '#fff', fontWeight: 700, cursor: 'pointer', fontSize: '11px' }}
                >
                  Deck
                </button>
              </div>
            </div>
          ) : (
            <div style={{ fontSize: '11px', color: 'rgba(255,255,255,0.6)' }}>
              Standard desktop mode. AuraBar will automatically morph when you focus VS Code, a game, or media.
            </div>
          )}
        </div>
      )}

      {/* ── PERMANENT BOTTOM DOCK ── */}
      <div
        className="aura-no-drag"
        style={{
          position: 'fixed',
          bottom: '8px',
          left: '50%',
          transform: `translate3d(-50%, ${settingsOpen || isAdjustWallpaper ? '96px' : '0px'}, 0) scale(${dockScale})`,
          transformOrigin: 'bottom center',
          transition: batterySaver ? 'none' : 'transform 0.32s cubic-bezier(0.22, 1, 0.36, 1)',
          zIndex: 60,
          pointerEvents: settingsOpen || isAdjustWallpaper ? 'none' : 'auto',
          willChange: 'transform'
        }}
      >
        <div
          ref={dockRef}
          onMouseMove={(e) => {
            if (settings.dock.magnify && !batterySaver && dockRef.current) {
              setMousePos((e.clientX - dockRef.current.getBoundingClientRect().left) / dockScale);
            }
          }}
          onMouseLeave={() => setMousePos(null)}
          style={{
            height: '56px',
            backgroundColor: dockChrome.backgroundColor,
            backdropFilter: dockChrome.backdropFilter,
            WebkitBackdropFilter: dockChrome.backdropFilter,
            borderRadius: dockChrome.borderRadius,
            border: dockChrome.border,
            boxShadow: dockChrome.boxShadow,
            display: 'flex',
            alignItems: 'flex-end',
            gap: `${dockGap}px`,
            padding: '6px 14px'
          }}
        >
          {dockApps.map((app, index) => {
            const center = 14 + index * (44 + dockGap) + 22;
            const { sc, ty } = getDockWave(center);

            const isAppOpen =
              openedApps.includes(app.name) ||
              (app.id === 'app-ytmusic' && isYTMusic && isPlaying) ||
              (app.id === 'app-brave' && isYTMusic && isPlaying) ||
              (app.id === 'app-spotify' && isSpotifyActive && isPlaying);

            const isProfileMatch = app.profileKey && app.profileKey === effectiveProfile;

            return (
              <div
                key={app.id}
                className="aura-no-drag"
                onClick={app.action}
                title={app.name}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  transform: `translate3d(0, ${ty}px, 0) scale(${sc})`,
                  transformOrigin: 'bottom center',
                  transition: mousePos === null ? 'transform 0.24s cubic-bezier(0.22, 1, 0.36, 1)' : 'none',
                  cursor: 'pointer'
                }}
              >
                <div
                  style={{
                    width: '44px',
                    height: '44px',
                    borderRadius: '12px',
                    overflow: 'hidden',
                    backgroundColor: '#181b24',
                    boxShadow: isProfileMatch ? '0 0 16px rgba(56, 189, 248, 0.65)' : '0 8px 18px rgba(0,0,0,0.5)',
                    border: isProfileMatch ? '2px solid #38bdf8' : '1px solid rgba(255,255,255,0.22)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                  }}
                >
                  {app.img ? (
                    <img src={app.img} alt={app.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  ) : (
                    <span style={{ fontSize: '13px', fontWeight: 900, color: '#ffffff' }}>
                      {app.name.slice(0, 2).toUpperCase()}
                    </span>
                  )}
                </div>
                <div
                  style={{
                    width: '4px',
                    height: '4px',
                    borderRadius: '50%',
                    marginTop: '3px',
                    backgroundColor: settings.dock.showDots && (isAppOpen || isProfileMatch) ? 'rgba(255,255,255,0.95)' : 'transparent',
                    boxShadow: settings.dock.showDots && (isAppOpen || isProfileMatch) ? '0 0 6px rgba(255,255,255,0.9)' : 'none'
                  }}
                />
              </div>
            );
          })}

          <div style={{ width: '1px', height: '32px', backgroundColor: 'rgba(255,255,255,0.22)', alignSelf: 'center', margin: '0 2px' }} />

          {/* ── PROFILE BUTTON (Sits Right Beside Settings) ── */}
          <button
            className="aura-no-drag"
            onClick={() => setProfileFlyoutOpen((v) => !v)}
            title="Open Profile Commands"
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              background: 'none',
              border: 'none',
              padding: 0,
              cursor: 'pointer',
              transform: `translate3d(0, ${profileWave.ty}px, 0) scale(${profileWave.sc})`,
              transformOrigin: 'bottom center',
              transition: mousePos === null ? 'transform 0.24s cubic-bezier(0.22, 1, 0.36, 1)' : 'none'
            }}
          >
            <div
              style={{
                width: '44px',
                height: '44px',
                borderRadius: '12px',
                background: profileFlyoutOpen
                  ? 'linear-gradient(145deg, #0284c7 0%, #0369a1 100%)'
                  : 'linear-gradient(145deg, #27272a 0%, #18181b 100%)',
                border: profileFlyoutOpen ? '1.5px solid #38bdf8' : '1px solid rgba(255,255,255,0.24)',
                boxShadow: '0 8px 18px rgba(0,0,0,0.5)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#ffffff',
                fontSize: '15px'
              }}
            >
              {effectiveProfile === 'coding' ? '⌨' : effectiveProfile === 'gaming' ? '🎮' : effectiveProfile === 'media' ? '🎵' : '⚡'}
            </div>
            <div style={{ width: '4px', height: '4px', marginTop: '3px' }} />
          </button>

          {/* ── SETTINGS GEAR BUTTON ── */}
          <button
            className="aura-no-drag"
            onClick={() => {
              setProfileFlyoutOpen(false);
              onOpenSettings?.('widgets');
            }}
            title="Open AuraBar Studio"
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              background: 'none',
              border: 'none',
              padding: 0,
              cursor: 'pointer',
              transform: `translate3d(0, ${settingsWave.ty}px, 0) scale(${settingsWave.sc})`,
              transformOrigin: 'bottom center',
              transition: mousePos === null ? 'transform 0.24s cubic-bezier(0.22, 1, 0.36, 1)' : 'none'
            }}
          >
            <div
              style={{
                width: '44px',
                height: '44px',
                borderRadius: '12px',
                background: 'linear-gradient(145deg, #3c3c44 0%, #1c1c22 100%)',
                border: '1px solid rgba(255,255,255,0.24)',
                boxShadow: '0 8px 18px rgba(0,0,0,0.5)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
            >
              <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="3" />
                <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
              </svg>
            </div>
            <div style={{ width: '4px', height: '4px', marginTop: '3px' }} />
          </button>
        </div>
      </div>

      {/* ── SPATIAL SETTINGS STUDIO ── */}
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