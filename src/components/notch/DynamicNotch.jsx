import React, { useState, useRef, useEffect } from 'react';
import NotchMusicView from './NotchMusicView';
import AppsTab from './tabs/AppsTab';
import CallsTab from './tabs/CallsTab';
import ControlsTab from './tabs/ControlsTab';
import TelemetryTab from './tabs/TelemetryTab';
import {
  MusicIcon,
  GlobeIcon,
  BellIcon,
  FolderIcon,
  ClipboardIcon,
  GridIcon,
  SlidersIcon,
  AppsIcon,
  PhoneIcon,
  HeadphoneIcon,
  SettingsIcon,
  PaletteIcon,
  PlayIcon
} from './NotchIcons';

const DEFAULT_WEB_SITES = [
  { name: 'YT Music', domain: 'music.youtube.com', accent: 'var(--aura-ytm)' },
  { name: 'YouTube', domain: 'youtube.com', url: 'https://www.youtube.com', accent: 'var(--aura-ytm)' },
  { name: 'Spotify', domain: 'open.spotify.com', accent: 'var(--aura-spotify)' }
];

const SYSTEM_SHORTCUTS = [
  { label: 'Task Manager', sub: 'Processes', act: 'taskmgr' },
  { label: 'Sound settings', sub: 'Audio devices', act: 'sound' },
  { label: 'Display setup', sub: 'Screens', act: 'display' },
  { label: 'Terminal', sub: 'Windows Terminal', launch: 'Terminal' },
  { label: 'Settings', sub: 'Windows 11', launch: 'Settings' },
  { label: 'Lock PC', sub: 'Secure screen', act: 'lock' }
];

const NAV_TABS = [
  { id: 'music', Icon: MusicIcon, label: 'Music' },
  { id: 'web', Icon: GlobeIcon, label: 'Web' },
  { id: 'notifications', Icon: BellIcon, label: 'Notifications' },
  { id: 'shelf', Icon: FolderIcon, label: 'File shelf' },
  { id: 'clipboard', Icon: ClipboardIcon, label: 'Clipboard' },
  { id: 'widgets', Icon: GridIcon, label: 'Telemetry' },
  { id: 'controls', Icon: SlidersIcon, label: 'Controls' },
  { id: 'apps', Icon: AppsIcon, label: 'Apps' },
  { id: 'phone', Icon: PhoneIcon, label: 'System' },
  { id: 'calls', Icon: HeadphoneIcon, label: 'Calls' }
];

function playChime() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(523.25, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(783.99, ctx.currentTime + 0.16);
    gain.gain.setValueAtTime(0.14, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.34);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.36);
  } catch (err) {
    console.warn('[AuraBar] Test tone failed:', err.message);
  }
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
  const [pillClockNow, setPillClockNow] = useState(() => new Date());
  const [focusMinutes, setFocusMinutes] = useState(25);
  const [timerSec, setTimerSec] = useState(25 * 60);
  const [timerRunning, setTimerRunning] = useState(false);
  const [clipHistory, setClipHistory] = useState([]);
  const [copiedId, setCopiedId] = useState(null);
  const [isAddingSite, setIsAddingSite] = useState(false);
  const [siteInput, setSiteInput] = useState('');
  const [notifications, setNotifications] = useState([
    { id: 1, title: 'AuraBar ready', desc: 'Touch notch and live telemetry connected.', time: 'Now' }
  ]);

  const [customSites, setCustomSites] = useState(() => {
    try {
      const saved = localStorage.getItem('aurabar_notch_sites');
      return saved ? JSON.parse(saved) : [];
    } catch (err) {
      console.warn('[AuraBar] Failed to read custom sites:', err.message);
      return [];
    }
  });

  const [shelfFiles, setShelfFiles] = useState(() => {
    try {
      const saved = localStorage.getItem('aurabar_shelf_files');
      return saved ? JSON.parse(saved) : [];
    } catch (err) {
      console.warn('[AuraBar] Failed to read shelf files:', err.message);
      return [];
    }
  });

  const notchRef = useRef(null);

  const useAlbumTint = islandSettings.dynamicTint !== false;
  const autoCollapse = islandSettings.tapOutsideCollapse !== false;
  const isBatterySaver = islandSettings.motion === 'saver';
  const idleDisplay = islandSettings.idleDisplay || 'island';
  const restingScale = (islandSettings.restingSize ?? 100) / 100;
  const openScale = (islandSettings.openSize ?? 100) / 100;
  const visiblePanels = islandSettings.visiblePanels || {};
  const visibleTabs = NAV_TABS.filter((t) => visiblePanels[t.id] !== false);
  const isPlaying = Boolean(media?.isPlaying || media?.status === 'Playing');

  const springTiming = isBatterySaver
    ? '0.08s ease'
    : isExpanded
    ? '0.42s cubic-bezier(0.26, 1.14, 0.38, 1)'
    : '0.28s cubic-bezier(0.32, 0.96, 0.42, 1)';

  const pushNotif = (title, desc) => {
    const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    setNotifications((prev) => [{ id: Date.now(), title, desc, time }, ...prev].slice(0, 8));
  };

  useEffect(() => {
    if (idleDisplay !== 'clock' && !isExpanded) return undefined;
    const id = setInterval(() => setPillClockNow(new Date()), isBatterySaver ? 15000 : 1000);
    return () => clearInterval(id);
  }, [idleDisplay, isExpanded, isBatterySaver]);

  useEffect(() => {
    window.electronAPI?.getClipboardHistory?.().then((list) => Array.isArray(list) && setClipHistory(list));
    return window.electronAPI?.onClipboardHistory?.((list) => Array.isArray(list) && setClipHistory(list));
  }, []);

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
    if (!timerRunning) return undefined;
    const id = setInterval(() => {
      setTimerSec((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          playChime();
          pushNotif('Focus complete', `${focusMinutes} minute focus block finished.`);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [timerRunning, focusMinutes]);

  const handleAddSite = (e) => {
    e.preventDefault();
    const raw = siteInput.trim();
    if (!raw) return;
    const url = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
    const domain = raw.replace(/^https?:\/\//i, '').split('/')[0];
    const name = domain.replace(/^www\./i, '').split('.')[0];
    const next = [...customSites, { name: name.charAt(0).toUpperCase() + name.slice(1), domain, url }].slice(0, 5);
    setCustomSites(next);
    try {
      localStorage.setItem('aurabar_notch_sites', JSON.stringify(next));
    } catch (err) {
      console.warn('[AuraBar] Could not save sites:', err.message);
    }
    setSiteInput('');
    setIsAddingSite(false);
  };

  const handlePinFile = async () => {
    try {
      const picked = await window.electronAPI?.selectShelfFile?.();
      if (!picked?.path) return;
      const next = [picked, ...shelfFiles.filter((f) => f.path !== picked.path)].slice(0, 6);
      setShelfFiles(next);
      localStorage.setItem('aurabar_shelf_files', JSON.stringify(next));
    } catch (err) {
      console.warn('[AuraBar] Could not pin file:', err.message);
    }
  };

  const formatTimer = (sec) => `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;

  return (
    <div
      ref={notchRef}
      className="aura-no-drag"
      style={{
        position: 'fixed',
        top: 0,
        left: '50%',
        transform: `translate3d(-50%, 0, 0) scale(${isExpanded ? openScale : restingScale})`,
        transformOrigin: 'top center',
        transition: `transform ${springTiming}`,
        zIndex: 999,
        width: 'min(548px, calc(100% - 24px))',
        height: '234px',
        pointerEvents: 'none'
      }}
    >
      {/* Borderless morphing shell so clip-path never slices an outline */}
      <div
        onClick={() => !isExpanded && setIsExpanded(true)}
        style={{
          width: '100%',
          height: '100%',
          pointerEvents: 'auto',
          clipPath: isExpanded
            ? 'inset(0px 0px 0px 0px round 0px 0px 24px 24px)'
            : 'inset(0px calc(50% - 140px) 198px calc(50% - 140px) round 0px 0px 18px 18px)',
          backgroundColor: 'rgba(16, 17, 22, var(--aura-notch-opacity, 0.94))',
          backdropFilter: 'blur(var(--aura-notch-blur, 26px)) saturate(185%)',
          WebkitBackdropFilter: 'blur(var(--aura-notch-blur, 26px)) saturate(185%)',
          boxShadow: '0 18px 46px rgba(0, 0, 0, 0.72)',
          transition: `clip-path ${springTiming}`,
          cursor: isExpanded ? 'default' : 'pointer',
          position: 'relative',
          overflow: 'hidden',
          willChange: 'clip-path, transform'
        }}
      >
        {useAlbumTint && media?.albumCover && ((isExpanded && activeTab === 'music') || (!isExpanded && isPlaying)) && (
          <img
            src={media.albumCover}
            alt=""
            aria-hidden="true"
            style={{
              position: 'absolute',
              inset: '-16px',
              width: 'calc(100% + 32px)',
              height: 'calc(100% + 32px)',
              objectFit: 'cover',
              filter: 'blur(28px) saturate(170%) brightness(0.42)',
              opacity: isExpanded ? 0.75 : 0.58,
              transition: 'opacity 0.25s ease',
              pointerEvents: 'none',
              zIndex: 0
            }}
          />
        )}

        {/* Collapsed Pill Layer */}
        <div
          style={{
            position: 'absolute',
            top: 0,
            left: '50%',
            transform: `translate3d(-50%, ${isExpanded ? '-6px' : '0px'}, 0) scale(${isExpanded ? 0.94 : 1})`,
            width: '280px',
            height: '36px',
            padding: '0 14px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '10px',
            opacity: isExpanded ? 0 : 1,
            pointerEvents: isExpanded ? 'none' : 'auto',
            transition: 'opacity 0.16s ease, transform 0.24s cubic-bezier(0.22, 1, 0.36, 1)',
            zIndex: 2
          }}
        >
          {isPlaying ? (
            <>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0, flex: 1 }}>
                {media?.albumCover && (
                  <img src={media.albumCover} alt="" style={{ width: '20px', height: '20px', borderRadius: '6px', objectFit: 'cover', flexShrink: 0 }} />
                )}
                <span style={{ fontSize: '12px', fontWeight: 700, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {media.title}
                </span>
              </div>
              <span style={{ fontSize: '11px', color: 'var(--aura-text-muted)', flexShrink: 0 }}>{media.artist?.slice(0, 14)}</span>
            </>
          ) : timerRunning ? (
            <div style={{ width: '100%', display: 'flex', justifyContent: 'space-between', fontSize: '12px', fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>
              <span style={{ color: accentColor }}>Focus</span>
              <span>{formatTimer(timerSec)}</span>
            </div>
          ) : idleDisplay === 'clock' ? (
            <div style={{ width: '100%', display: 'flex', justifyContent: 'space-between', fontSize: '12px', fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>
              <span>{pillClockNow.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
              <span style={{ color: 'var(--aura-text-muted)' }}>
                {pillClockNow.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
              </span>
            </div>
          ) : idleDisplay === 'telemetry' ? (
            <div style={{ width: '100%', display: 'flex', justifyContent: 'space-between', fontSize: '11px', fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>
              <span>CPU {telemetry?.cpu ?? 0}%</span>
              <span>GPU {telemetry?.gpu ?? 0}%</span>
              <span>RAM {telemetry?.ramPercent ?? 0}%</span>
            </div>
          ) : (
            <div style={{ width: '42px', height: '4px', borderRadius: '999px', backgroundColor: 'var(--aura-border-strong)', margin: '0 auto' }} />
          )}
        </div>

        {/* Expanded Tray Layer */}
        <div
          onClick={(e) => e.stopPropagation()}
          style={{
            position: 'relative',
            zIndex: 2,
            display: 'flex',
            flexDirection: 'column',
            height: '100%',
            opacity: isExpanded ? 1 : 0,
            transform: `translate3d(0, ${isExpanded ? '0px' : '-10px'}, 0) scale(${isExpanded ? 1 : 0.96})`,
            transformOrigin: 'top center',
            pointerEvents: isExpanded ? 'auto' : 'none',
            transition: isExpanded
              ? 'opacity 0.24s ease 0.08s, transform 0.38s cubic-bezier(0.24, 1.1, 0.36, 1) 0.04s'
              : 'opacity 0.14s ease, transform 0.2s ease'
          }}
        >
          {/* Top tab strip */}
          <div style={{ height: '40px', padding: '4px 12px 0', display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative', flexShrink: 0 }}>
            <div role="tablist" aria-label="Notch panels" style={{ display: 'flex', alignItems: 'center', gap: '2px' }}>
              {visibleTabs.map(({ id, Icon, label }) => {
                const active = activeTab === id;
                return (
                  <button
                    key={id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    aria-label={label}
                    title={label}
                    onClick={() => setActiveTab(id)}
                    style={{
                      width: '34px',
                      height: '32px',
                      border: 'none',
                      borderRadius: '9px',
                      backgroundColor: active ? 'var(--aura-surface-hover)' : 'transparent',
                      display: 'grid',
                      placeItems: 'center',
                      cursor: 'pointer',
                      transition: 'background-color 0.15s ease'
                    }}
                  >
                    <Icon size={16} color={active ? 'var(--aura-text)' : 'var(--aura-text-muted)'} />
                  </button>
                );
              })}

              <div style={{ width: '1px', height: '14px', backgroundColor: 'var(--aura-border)', margin: '0 4px' }} />

              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'settings'}
                aria-label="Notch settings"
                onClick={() => setActiveTab('settings')}
                style={{
                  width: '34px',
                  height: '32px',
                  border: 'none',
                  borderRadius: '9px',
                  backgroundColor: activeTab === 'settings' ? 'var(--aura-surface-hover)' : 'transparent',
                  display: 'grid',
                  placeItems: 'center',
                  cursor: 'pointer'
                }}
              >
                <SettingsIcon size={16} color={activeTab === 'settings' ? 'var(--aura-text)' : 'var(--aura-text-muted)'} />
              </button>
            </div>

            {activeTab === 'music' && (
              <button
                type="button"
                className="aura-btn"
                aria-label="Toggle album artwork tint"
                onClick={() => onUpdateIsland?.({ dynamicTint: !useAlbumTint })}
                style={{ position: 'absolute', right: '14px', width: '30px', height: '30px', display: 'grid', placeItems: 'center' }}
              >
                <PaletteIcon size={15} color="var(--aura-text)" />
              </button>
            )}
          </div>

          {/* Active tab body */}
          <div style={{ flex: 1, padding: '8px 16px 12px', minHeight: 0, overflow: 'hidden' }}>
            {activeTab === 'music' && (
              <NotchMusicView
                media={media}
                onControl={onControl}
                onSeek={onSeek}
                accentTint="var(--aura-pill-light)"
                batterySaver={isBatterySaver}
                onOpenDeck={() => {
                  setIsExpanded(false);
                  onOpenDeck?.();
                }}
              />
            )}

            {activeTab === 'web' && (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '8px', alignContent: 'start' }}>
                {[...DEFAULT_WEB_SITES, ...customSites].map((site, idx) => (
                  <button
                    key={`${site.name}-${idx}`}
                    type="button"
                    className="aura-btn"
                    onClick={() => {
                      setIsExpanded(false);
                      onLaunchApp?.({ name: site.name, url: site.url });
                    }}
                    style={{ height: '52px', padding: '0 10px', display: 'flex', alignItems: 'center', gap: '8px', textAlign: 'left' }}
                  >
                    <span style={{ width: '26px', height: '26px', borderRadius: '8px', backgroundColor: site.accent || 'var(--aura-info)', display: 'grid', placeItems: 'center', flexShrink: 0 }}>
                      <PlayIcon size={11} color="var(--aura-text)" />
                    </span>
                    <span style={{ minWidth: 0 }}>
                      <span style={{ display: 'block', fontSize: '12px', fontWeight: 700, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{site.name}</span>
                      <span style={{ display: 'block', fontSize: '10px', color: 'var(--aura-text-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{site.domain}</span>
                    </span>
                  </button>
                ))}

                {!isAddingSite ? (
                  <button type="button" className="aura-btn" onClick={() => setIsAddingSite(true)} style={{ height: '52px', border: '1px dashed var(--aura-border-strong)', fontSize: '12px', color: 'var(--aura-text-muted)' }}>
                    + Add site
                  </button>
                ) : (
                  <form onSubmit={handleAddSite} style={{ gridColumn: 'span 2', display: 'flex', gap: '6px', alignItems: 'center' }}>
                    <input
                      autoFocus
                      value={siteInput}
                      onChange={(e) => setSiteInput(e.target.value)}
                      placeholder="github.com"
                      style={{ flex: 1, height: '38px', borderRadius: '10px', border: '1px solid var(--aura-border)', backgroundColor: 'var(--aura-surface-soft)', padding: '0 10px', fontSize: '12px' }}
                    />
                    <button type="submit" className="aura-btn-primary" style={{ height: '38px', padding: '0 14px', fontSize: '12px' }}>
                      Add
                    </button>
                  </form>
                )}
              </div>
            )}

            {activeTab === 'notifications' && (
              <div style={{ display: 'flex', flexDirection: 'column', height: '100%', gap: '8px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '12.5px', fontWeight: 700 }}>Notifications</span>
                  <button type="button" className="aura-btn" onClick={() => setNotifications([])} style={{ padding: '4px 10px', fontSize: '11px' }}>
                    Clear all
                  </button>
                </div>
                <div className="aura-scroll" style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  {notifications.length === 0 ? (
                    <p style={{ fontSize: '12px', color: 'var(--aura-text-muted)', margin: 'auto' }}>No new notifications</p>
                  ) : (
                    notifications.map((n) => (
                      <div key={n.id} className="aura-card" style={{ padding: '8px 11px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div>
                          <div style={{ fontSize: '12px', fontWeight: 700 }}>{n.title}</div>
                          <div style={{ fontSize: '11px', color: 'var(--aura-text-muted)' }}>{n.desc}</div>
                        </div>
                        <span style={{ fontSize: '10.5px', color: 'var(--aura-text-muted)' }}>{n.time}</span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            {activeTab === 'shelf' && (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '8px', alignContent: 'start' }}>
                {shelfFiles.map((file) => (
                  <button
                    key={file.path}
                    type="button"
                    className="aura-btn"
                    onClick={() => window.electronAPI?.openFilePath?.(file.path)}
                    style={{ height: '54px', padding: '0 10px', display: 'flex', alignItems: 'center', gap: '8px', textAlign: 'left' }}
                  >
                    <span style={{ fontSize: '10px', fontWeight: 700, color: 'var(--aura-info)' }}>{file.ext}</span>
                    <span style={{ fontSize: '11.5px', fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{file.name}</span>
                  </button>
                ))}
                <button type="button" className="aura-btn" onClick={handlePinFile} style={{ height: '54px', border: '1px dashed var(--aura-border-strong)', fontSize: '12px', color: 'var(--aura-text-muted)' }}>
                  + Pin file
                </button>
              </div>
            )}

            {activeTab === 'clipboard' && (
              <div className="aura-scroll" style={{ height: '100%', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                {clipHistory.length === 0 ? (
                  <p style={{ fontSize: '12px', color: 'var(--aura-text-muted)', margin: 'auto' }}>Copy text anywhere to save it here.</p>
                ) : (
                  clipHistory.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      className="aura-btn"
                      onClick={() => {
                        window.electronAPI?.copyText?.(item.text);
                        setCopiedId(item.id);
                        setTimeout(() => setCopiedId(null), 1200);
                      }}
                      style={{ padding: '8px 11px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px', textAlign: 'left' }}
                    >
                      <span style={{ fontSize: '12px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', flex: 1 }}>{item.text}</span>
                      <span style={{ fontSize: '10.5px', color: copiedId === item.id ? 'var(--aura-positive)' : 'var(--aura-text-muted)' }}>
                        {copiedId === item.id ? 'Copied' : item.time}
                      </span>
                    </button>
                  ))
                )}
              </div>
            )}

            {activeTab === 'widgets' && (
              <TelemetryTab
                telemetry={telemetry}
                focusMinutes={focusMinutes}
                timerSec={timerSec}
                timerRunning={timerRunning}
                onToggleTimer={() => setTimerRunning((r) => !r)}
                onAdjustMinutes={(delta) => {
                  const nextM = Math.min(90, Math.max(5, focusMinutes + delta));
                  setFocusMinutes(nextM);
                  setTimerSec(nextM * 60);
                  setTimerRunning(false);
                }}
              />
            )}

            {activeTab === 'controls' && <ControlsTab telemetry={telemetry} onNotify={pushNotif} />}

            {activeTab === 'apps' && (
              <AppsTab
                apps={islandSettings.apps}
                onUpdateApps={(apps) => onUpdateIsland?.({ apps })}
                onLaunchApp={onLaunchApp}
                onCollapse={() => setIsExpanded(false)}
              />
            )}

            {activeTab === 'phone' && (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '8px', height: '100%' }}>
                {SYSTEM_SHORTCUTS.map((tile) => (
                  <button
                    key={tile.label}
                    type="button"
                    className="aura-btn"
                    onClick={() => (tile.act ? window.electronAPI?.systemAction?.(tile.act) : onLaunchApp?.({ name: tile.launch }))}
                    style={{ padding: '10px 12px', textAlign: 'left', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}
                  >
                    <span style={{ fontSize: '12px', fontWeight: 700 }}>{tile.label}</span>
                    <span style={{ fontSize: '10.5px', color: 'var(--aura-text-muted)' }}>{tile.sub}</span>
                  </button>
                ))}
              </div>
            )}

            {activeTab === 'calls' && <CallsTab isActive={isExpanded && activeTab === 'calls'} playTestTone={playChime} />}

            {activeTab === 'settings' && (
              <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', height: '100%', gap: '8px' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <div className="aura-card" style={{ padding: '9px 12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                      <div style={{ fontSize: '12.5px', fontWeight: 700 }}>Album cover tint</div>
                      <div style={{ fontSize: '11px', color: 'var(--aura-text-muted)' }}>Ambient artwork glow in Music view</div>
                    </div>
                    <button
                      type="button"
                      className={useAlbumTint ? 'aura-btn-primary' : 'aura-btn'}
                      onClick={() => onUpdateIsland?.({ dynamicTint: !useAlbumTint })}
                      style={{ padding: '5px 14px', fontSize: '11.5px' }}
                    >
                      {useAlbumTint ? 'On' : 'Off'}
                    </button>
                  </div>

                  <div className="aura-card" style={{ padding: '9px 12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                      <div style={{ fontSize: '12.5px', fontWeight: 700 }}>Tap outside to collapse</div>
                      <div style={{ fontSize: '11px', color: 'var(--aura-text-muted)' }}>Closes notch when tapping the dashboard</div>
                    </div>
                    <button
                      type="button"
                      className={autoCollapse ? 'aura-btn-primary' : 'aura-btn'}
                      onClick={() => onUpdateIsland?.({ tapOutsideCollapse: !autoCollapse })}
                      style={{ padding: '5px 14px', fontSize: '11.5px' }}
                    >
                      {autoCollapse ? 'On' : 'Off'}
                    </button>
                  </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px' }}>
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <button
                      type="button"
                      className="aura-btn-primary"
                      onClick={() => {
                        setIsExpanded(false);
                        onOpenStudio?.('island');
                      }}
                      style={{ padding: '7px 14px', fontSize: '12px' }}
                    >
                      Open Studio
                    </button>
                    <button type="button" className="aura-btn" onClick={() => setIsExpanded(false)} style={{ padding: '7px 14px', fontSize: '12px' }}>
                      Collapse
                    </button>
                  </div>
                  <button
                    type="button"
                    className="aura-btn"
                    onClick={() => window.electronAPI?.exitApp?.()}
                    style={{ padding: '7px 14px', fontSize: '12px', color: 'var(--aura-danger)' }}
                  >
                    Quit AuraBar
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}