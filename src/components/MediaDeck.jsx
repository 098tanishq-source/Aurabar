import React, { useState, useEffect, useRef, useCallback } from 'react';
import { PlayIcon, PauseIcon, RewindIcon, ForwardIcon, SpeakerIcon } from './notch/NotchIcons';

const WAVE_PROFILE = [
  18, 28, 42, 34, 58, 72, 50, 38, 66, 86, 62, 44,
  30, 52, 78, 94, 68, 46, 34, 60, 82, 70, 48, 36,
  54, 88, 96, 74, 52, 38, 64, 80, 56, 42, 30, 58,
  76, 90, 66, 48, 36, 52, 68, 46, 34, 26, 22, 18
];

const SPOTIFY_TOKEN_KEY = 'aurabar_spotify_token_v1';

function formatTime(sec) {
  if (!sec || Number.isNaN(sec) || sec < 0) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

function parseLrc(lrcText) {
  if (!lrcText) return [];
  const timeExp = /\[(\d{2}):(\d{2})\.(\d{2,3})\]/;
  return lrcText
    .split('\n')
    .map((line) => {
      const match = timeExp.exec(line);
      if (!match) return null;
      const time = Number(match[1]) * 60 + Number(match[2]) + Number(match[3].padEnd(3, '0').slice(0, 3)) / 1000;
      const text = line.replace(timeExp, '').trim();
      return text ? { time, text } : null;
    })
    .filter(Boolean);
}

export default function MediaDeck({
  source = 'spotify',
  media,
  queue = { connected: false, items: [] },
  onClose,
  onControl,
  onSeek,
  onPlayQueueIndex
}) {
  const isYTM = source === 'ytmusic';
  const storageKey = isYTM ? 'aurabar_ytm_history' : 'aurabar_spotify_history';
  const brandLabel = isYTM ? 'YouTube Music' : 'Spotify';
  const brandColor = isYTM ? 'var(--aura-ytm)' : 'var(--aura-spotify)';
  const defaultRgb = isYTM ? '255, 58, 82' : '30, 215, 96';

  const [panelTab, setPanelTab] = useState('lyrics');
  const [lyrics, setLyrics] = useState([]);
  const [lyricsLoading, setLyricsLoading] = useState(false);
  const [deckRgb, setDeckRgb] = useState(defaultRgb);
  const [dragPct, setDragPct] = useState(null);

  const [spotifyToken, setSpotifyToken] = useState(() => {
    try { return localStorage.getItem(SPOTIFY_TOKEN_KEY) || ''; } catch { return ''; }
  });
  const [tokenDraft, setTokenDraft] = useState('');
  const [showTokenInput, setShowTokenInput] = useState(false);
  const [spotifyQueue, setSpotifyQueue] = useState([]);
  const [spotifyQueueError, setSpotifyQueueError] = useState('');

  const [recentTracks, setRecentTracks] = useState(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      return saved ? JSON.parse(saved) : [];
    } catch (err) {
      console.warn('[AuraBar] Failed to read media history:', err.message);
      return [];
    }
  });

  const lyricsBoxRef = useRef(null);
  const waveRef = useRef(null);

  const hasTrack = Boolean(media?.title && media?.source === source);
  const isPlaying = hasTrack && (media.status === 'Playing' || Boolean(media.isPlaying));
  const duration = hasTrack && media.duration > 0 ? media.duration : 0;
  const livePosition = hasTrack ? Math.min(duration || 9999, Math.max(0, media.position || 0)) : 0;
  const displayPos = dragPct !== null && duration > 0 ? Math.round((dragPct / 100) * duration) : livePosition;
  const progressPct = dragPct !== null ? dragPct : duration > 0 ? Math.min(100, (livePosition / duration) * 100) : 0;

  // Extract vibrant accent color from album artwork
  useEffect(() => {
    if (!hasTrack || !media?.albumCover) {
      setDeckRgb(defaultRgb);
      return undefined;
    }
    let alive = true;
    const img = new Image();
    if (!media.albumCover.startsWith('data:')) img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const c = document.createElement('canvas');
        c.width = 20;
        c.height = 20;
        const ctx = c.getContext('2d');
        ctx.drawImage(img, 0, 0, 20, 20);
        const data = ctx.getImageData(0, 0, 20, 20).data;
        let rSum = 0; let gSum = 0; let bSum = 0; let wSum = 0;
        for (let i = 0; i < data.length; i += 4) {
          const r = data[i]; const g = data[i + 1]; const b = data[i + 2];
          const max = Math.max(r, g, b);
          const min = Math.min(r, g, b);
          const luma = (r * 299 + g * 587 + b * 114) / 1000;
          if (luma < 30 || luma > 235) continue;
          const sat = max > 0 ? (max - min) / max : 0;
          const w = 0.2 + sat * sat * 3;
          rSum += r * w; gSum += g * w; bSum += b * w; wSum += w;
        }
        if (alive && wSum > 0) {
          const r = Math.min(255, Math.round(rSum / wSum + 24));
          const g = Math.min(255, Math.round(gSum / wSum + 24));
          const b = Math.min(255, Math.round(bSum / wSum + 24));
          setDeckRgb(`${r}, ${g}, ${b}`);
        }
      } catch (err) {
        console.warn('[AuraBar] Cover tint skipped:', err.message);
      }
    };
    img.src = media.albumCover;
    return () => { alive = false; };
  }, [hasTrack, media?.albumCover, defaultRgb]);

  // Save track history
  useEffect(() => {
    if (!hasTrack) return;
    setRecentTracks((prev) => {
      const filtered = prev.filter((t) => !(t.title === media.title && t.artist === media.artist));
      const next = [{ title: media.title, artist: media.artist, albumCover: media.albumCover }, ...filtered].slice(0, 15);
      try {
        localStorage.setItem(storageKey, JSON.stringify(next));
      } catch (err) {
        console.warn('[AuraBar] Failed to save media history:', err.message);
      }
      return next;
    });
  }, [hasTrack, media?.title, media?.artist, media?.albumCover, storageKey]);

  // Spotify live queue sync (when token provided)
  const fetchSpotifyQueue = useCallback(async () => {
    if (isYTM || !spotifyToken.trim()) return;
    try {
      const res = await fetch('https://api.spotify.com/v1/me/player/queue', {
        headers: { Authorization: `Bearer ${spotifyToken.trim()}` }
      });
      if (res.status === 401) {
        setSpotifyQueueError('Token expired. Paste a fresh bearer token.');
        return;
      }
      if (!res.ok) {
        setSpotifyQueueError(`Spotify API returned ${res.status}`);
        return;
      }
      const data = await res.json();
      setSpotifyQueueError('');
      setSpotifyQueue(
        (data.queue || []).slice(0, 20).map((track, idx) => ({
          index: idx,
          title: track.name,
          artist: (track.artists || []).map((a) => a.name).join(', '),
          duration: formatTime(Math.round((track.duration_ms || 0) / 1000)),
          cover: track.album?.images?.[2]?.url || track.album?.images?.[0]?.url || ''
        }))
      );
    } catch (err) {
      setSpotifyQueueError(err.message);
    }
  }, [isYTM, spotifyToken]);

  useEffect(() => {
    if (isYTM || !spotifyToken) return undefined;
    fetchSpotifyQueue();
    const id = setInterval(fetchSpotifyQueue, 8000);
    return () => clearInterval(id);
  }, [isYTM, spotifyToken, media?.title, fetchSpotifyQueue]);

  // Synced lyrics via LRCLIB
  useEffect(() => {
    if (!hasTrack) {
      setLyrics([]);
      return undefined;
    }
    const controller = new AbortController();
    setLyricsLoading(true);
    const q = encodeURIComponent(`${media.title} ${media.artist || ''}`.trim());

    fetch(`https://lrclib.net/api/search?q=${q}`, { signal: controller.signal })
      .then((res) => (res.ok ? res.json() : []))
      .then((list) => {
        const hit = Array.isArray(list) ? list.find((item) => item.syncedLyrics || item.plainLyrics) : null;
        if (hit?.syncedLyrics) {
          setLyrics(parseLrc(hit.syncedLyrics));
        } else if (hit?.plainLyrics) {
          setLyrics(hit.plainLyrics.split('\n').filter(Boolean).map((text, i) => ({ time: -1, id: i, text })));
        } else {
          setLyrics([]);
        }
      })
      .catch((err) => {
        if (err.name !== 'AbortError') console.warn('[AuraBar] Lyrics fetch failed:', err.message);
      })
      .finally(() => setLyricsLoading(false));

    return () => controller.abort();
  }, [hasTrack, media?.title, media?.artist]);

  const activeLyricIdx = lyrics.reduce((best, line, idx) => (line.time >= 0 && line.time <= displayPos ? idx : best), -1);

  useEffect(() => {
    if (panelTab !== 'lyrics') return;
    const el = lyricsBoxRef.current?.children?.[activeLyricIdx];
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, [activeLyricIdx, panelTab]);

  const calcWavePct = (clientX) => {
    if (!waveRef.current) return 0;
    const rect = waveRef.current.getBoundingClientRect();
    return Math.min(100, Math.max(0, ((clientX - rect.left) / rect.width) * 100));
  };

  const handleSaveSpotifyToken = (e) => {
    e.preventDefault();
    const clean = tokenDraft.trim();
    setSpotifyToken(clean);
    try {
      if (clean) localStorage.setItem(SPOTIFY_TOKEN_KEY, clean);
      else localStorage.removeItem(SPOTIFY_TOKEN_KEY);
    } catch (err) {
      console.warn('[AuraBar] Token save skipped:', err.message);
    }
    setTokenDraft('');
    setShowTokenInput(false);
  };

  const jumpSeconds = (delta) => {
    if (!duration) return;
    onSeek?.(Math.min(duration, Math.max(0, Math.round(livePosition + delta))));
  };

  return (
    <div className="aura-deck aura-no-drag" style={{ '--deck-rgb': deckRgb }}>
      {hasTrack && media.albumCover && (
        <img src={media.albumCover} alt="" aria-hidden="true" className="aura-deck-ambient" />
      )}
      <div className="aura-deck-scrim" aria-hidden="true" />

      {/* Left Console Stage */}
      <div className="aura-deck-left">
        {/* Top bar */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <span style={{ fontSize: '13.5px', fontWeight: 700, color: brandColor }}>{brandLabel}</span>
            <span style={{ fontSize: '12px', color: 'var(--aura-text-muted)' }}>
              {isPlaying ? 'Playing' : hasTrack ? 'Paused' : 'Standby'}
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <button
              type="button"
              className="aura-btn"
              aria-label="Volume down"
              onClick={() => window.electronAPI?.setVolumeStep?.('down')}
              style={{ height: '30px', padding: '0 9px', fontSize: '12px', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: '4px' }}
            >
              <SpeakerIcon size={13} color="var(--aura-text-muted)" />
              <span>−</span>
            </button>
            <button
              type="button"
              className="aura-btn"
              aria-label="Volume up"
              onClick={() => window.electronAPI?.setVolumeStep?.('up')}
              style={{ height: '30px', padding: '0 9px', fontSize: '12px', fontWeight: 700 }}
            >
              +
            </button>
            <button
              type="button"
              className="aura-btn"
              onClick={onClose}
              style={{ height: '30px', padding: '0 13px', fontSize: '12px', fontWeight: 700 }}
            >
              Back
            </button>
          </div>
        </div>

        {/* Cover Art + Vinyl Peek + Track Identity */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '26px', minWidth: 0 }}>
          <button
            type="button"
            className="aura-deck-cover-wrap"
            onClick={() => onControl?.('play-pause')}
            aria-label={isPlaying ? 'Pause track' : 'Play track'}
            title="Tap artwork to play or pause"
          >
            <div className={`aura-deck-vinyl${isPlaying ? ' is-playing' : ''}`} aria-hidden="true" />
            <div className="aura-deck-cover">
              {hasTrack && media.albumCover ? (
                <img src={media.albumCover} alt={media.title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              ) : (
                <div style={{ width: '100%', height: '100%', display: 'grid', placeItems: 'center', color: 'var(--aura-text-muted)', fontSize: '12px' }}>
                  No artwork
                </div>
              )}
            </div>
          </button>

          <div style={{ minWidth: 0, flex: 1 }}>
            <h1 className="aura-deck-title">{hasTrack ? media.title : `Open ${brandLabel}`}</h1>
            <p style={{ fontSize: '14.5px', color: 'var(--aura-text-muted)', marginTop: '5px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {hasTrack ? media.artist || 'Unknown artist' : 'Start playing a track to sync controls'}
            </p>
            {hasTrack && media.album && (
              <p style={{ fontSize: '12px', color: 'var(--aura-text-muted)', opacity: 0.72, marginTop: '2px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {media.album}
              </p>
            )}
          </div>
        </div>

        {/* Interactive Waveform Scrubber + Tactile Transport */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            <div
              ref={waveRef}
              role="slider"
              tabIndex={0}
              aria-label="Track progress"
              aria-valuemin={0}
              aria-valuemax={duration || 100}
              aria-valuenow={displayPos}
              className="aura-waveform"
              onKeyDown={(e) => {
                if (e.key === 'ArrowRight') jumpSeconds(5);
                if (e.key === 'ArrowLeft') jumpSeconds(-5);
              }}
              onPointerDown={(e) => {
                if (!duration) return;
                e.currentTarget.setPointerCapture(e.pointerId);
                setDragPct(calcWavePct(e.clientX));
              }}
              onPointerMove={(e) => {
                if (dragPct === null) return;
                setDragPct(calcWavePct(e.clientX));
              }}
              onPointerUp={(e) => {
                if (dragPct === null) return;
                const pct = calcWavePct(e.clientX);
                setDragPct(null);
                onSeek?.(Math.round((pct / 100) * duration));
              }}
              onPointerCancel={() => setDragPct(null)}
            >
              {WAVE_PROFILE.map((heightPct, idx) => {
                const barPct = (idx / (WAVE_PROFILE.length - 1)) * 100;
                const filled = barPct <= progressPct;
                const isLive = isPlaying && filled && dragPct === null && heightPct > 45;
                return (
                  <span
                    key={idx}
                    className={`aura-waveform-bar${filled ? ' is-filled' : ''}${isLive ? ' is-live' : ''}`}
                    style={{
                      height: `${Math.round((heightPct / 100) * 32)}px`,
                      animationDelay: isLive ? `${(idx % 6) * 0.11}s` : undefined
                    }}
                  />
                );
              })}
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11.5px', color: 'var(--aura-text-muted)', fontVariantNumeric: 'tabular-nums' }}>
              <span>{formatTime(displayPos)}</span>
              <span>-{formatTime(Math.max(0, duration - displayPos))}</span>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px' }}>
            <button
              type="button"
              className="aura-btn"
              onClick={() => jumpSeconds(-10)}
              style={{ height: '38px', padding: '0 10px', fontSize: '11.5px', fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}
            >
              -10s
            </button>
            <button
              type="button"
              className="aura-btn"
              aria-label="Previous track"
              onClick={() => onControl?.('prev')}
              style={{ width: '44px', height: '44px', display: 'grid', placeItems: 'center' }}
            >
              <RewindIcon size={18} color="var(--aura-text)" />
            </button>
            <button
              type="button"
              className="aura-btn-primary"
              aria-label={isPlaying ? 'Pause' : 'Play'}
              onClick={() => onControl?.('play-pause')}
              style={{ width: '54px', height: '54px', display: 'grid', placeItems: 'center', boxShadow: '0 8px 24px rgba(0, 0, 0, 0.45)' }}
            >
              {isPlaying ? <PauseIcon size={21} color="var(--aura-text-inverse)" /> : <PlayIcon size={19} color="var(--aura-text-inverse)" />}
            </button>
            <button
              type="button"
              className="aura-btn"
              aria-label="Next track"
              onClick={() => onControl?.('next')}
              style={{ width: '44px', height: '44px', display: 'grid', placeItems: 'center' }}
            >
              <ForwardIcon size={18} color="var(--aura-text)" />
            </button>
            <button
              type="button"
              className="aura-btn"
              onClick={() => jumpSeconds(10)}
              style={{ height: '38px', padding: '0 10px', fontSize: '11.5px', fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}
            >
              +10s
            </button>
          </div>
        </div>
      </div>

      {/* Right Panel: Segmented Switcher + Clean Hairline Lists */}
      <div className="aura-deck-right">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
          <div className="aura-segmented" role="tablist" aria-label="Deck view">
            {[
              { id: 'lyrics', label: 'Lyrics' },
              { id: 'queue', label: 'Queue' },
              { id: 'recent', label: 'Recent' }
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={panelTab === t.id}
                onClick={() => setPanelTab(t.id)}
              >
                {t.label}
              </button>
            ))}
          </div>

          {!isYTM && panelTab === 'queue' && (
            <button
              type="button"
              className="aura-btn"
              onClick={() => setShowTokenInput((v) => !v)}
              style={{ padding: '5px 10px', fontSize: '11px' }}
            >
              {spotifyToken ? 'Token' : 'Sync API'}
            </button>
          )}
        </div>

        <div ref={lyricsBoxRef} className="aura-scroll" style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '4px', paddingRight: '4px' }}>
          {/* LYRICS */}
          {panelTab === 'lyrics' && (
            lyricsLoading ? (
              <p style={{ fontSize: '13px', color: 'var(--aura-text-muted)', marginTop: '14px' }}>Finding synced lyrics...</p>
            ) : lyrics.length > 0 ? (
              lyrics.map((line, idx) => {
                const isActive = idx === activeLyricIdx;
                return (
                  <button
                    key={line.id ?? `${line.time}-${idx}`}
                    type="button"
                    onClick={() => line.time >= 0 && onSeek?.(line.time)}
                    style={{
                      border: 'none',
                      background: 'none',
                      textAlign: 'left',
                      padding: '4px 2px',
                      fontSize: isActive ? '16px' : '13px',
                      fontWeight: isActive ? 800 : 500,
                      color: isActive ? 'var(--aura-text)' : 'var(--aura-text-muted)',
                      opacity: isActive ? 1 : 0.72,
                      cursor: line.time >= 0 ? 'pointer' : 'default',
                      lineHeight: 1.4,
                      transition: 'opacity 0.18s ease, color 0.18s ease'
                    }}
                  >
                    {line.text}
                  </button>
                );
              })
            ) : (
              <p style={{ fontSize: '13px', color: 'var(--aura-text-muted)', marginTop: '14px' }}>
                No synced lyrics available for this track.
              </p>
            )
          )}

          {/* QUEUE */}
          {panelTab === 'queue' && (
            isYTM ? (
              queue.items?.length > 0 ? (
                queue.items.map((item, idx) => (
                  <button
                    key={`${item.title}-${idx}`}
                    type="button"
                    className={`aura-deck-row${item.selected ? ' is-selected' : ''}`}
                    onClick={() => onPlayQueueIndex?.(item.index ?? idx)}
                  >
                    {item.cover && (
                      <img src={item.cover} alt="" style={{ width: '34px', height: '34px', borderRadius: '7px', objectFit: 'cover', flexShrink: 0 }} />
                    )}
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div style={{ fontSize: '12.5px', fontWeight: 700, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{item.title}</div>
                      <div style={{ fontSize: '11px', color: 'var(--aura-text-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{item.artist}</div>
                    </div>
                    {item.duration && <span style={{ fontSize: '11px', color: 'var(--aura-text-muted)', fontVariantNumeric: 'tabular-nums' }}>{item.duration}</span>}
                  </button>
                ))
              ) : (
                <div style={{ padding: '10px 2px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <div style={{ fontSize: '13.5px', fontWeight: 700 }}>
                    {queue.connected ? 'Queue is empty on YouTube Music' : 'Connect YouTube Music queue'}
                  </div>
                  <p style={{ fontSize: '12.5px', color: 'var(--aura-text-muted)', lineHeight: 1.5 }}>
                    {queue.connected
                      ? 'Start a playlist or radio mix in Brave to populate Up Next here.'
                      : 'Open brave://extensions, enable Developer mode, and load your ytm-queue-bridge folder.'}
                  </p>
                  <button
                    type="button"
                    className="aura-btn"
                    onClick={() => window.electronAPI?.launchApp?.({ name: 'YT Music', url: 'https://music.youtube.com' })}
                    style={{ alignSelf: 'flex-start', padding: '7px 14px', fontSize: '12px', fontWeight: 600 }}
                  >
                    Open YouTube Music
                  </button>
                </div>
              )
            ) : (
              <>
                {showTokenInput && (
                  <form onSubmit={handleSaveSpotifyToken} style={{ display: 'flex', gap: '6px', marginBottom: '6px' }}>
                    <input
                      value={tokenDraft}
                      onChange={(e) => setTokenDraft(e.target.value)}
                      placeholder="Paste Spotify OAuth bearer token"
                      style={{ flex: 1, height: '34px', borderRadius: '9px', border: '1px solid var(--aura-border)', backgroundColor: 'var(--aura-surface-soft)', padding: '0 10px', fontSize: '12px' }}
                    />
                    <button type="submit" className="aura-btn-primary" style={{ height: '34px', padding: '0 12px', fontSize: '11.5px' }}>
                      Save
                    </button>
                  </form>
                )}

                {spotifyQueueError && <p style={{ fontSize: '12px', color: 'var(--aura-danger)' }}>{spotifyQueueError}</p>}

                {spotifyQueue.length > 0 ? (
                  spotifyQueue.map((item, idx) => (
                    <button
                      key={`${item.title}-${idx}`}
                      type="button"
                      className="aura-deck-row"
                      onClick={() => onControl?.('next')}
                    >
                      {item.cover && <img src={item.cover} alt="" style={{ width: '34px', height: '34px', borderRadius: '7px', objectFit: 'cover', flexShrink: 0 }} />}
                      <div style={{ minWidth: 0, flex: 1 }}>
                        <div style={{ fontSize: '12.5px', fontWeight: 700, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{item.title}</div>
                        <div style={{ fontSize: '11px', color: 'var(--aura-text-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{item.artist}</div>
                      </div>
                      <span style={{ fontSize: '11px', color: 'var(--aura-text-muted)', fontVariantNumeric: 'tabular-nums' }}>{item.duration}</span>
                    </button>
                  ))
                ) : (
                  <div style={{ padding: '10px 2px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    <div style={{ fontSize: '13.5px', fontWeight: 700 }}>Spotify Up Next</div>
                    <p style={{ fontSize: '12.5px', color: 'var(--aura-text-muted)', lineHeight: 1.5 }}>
                      Click Sync API above to load your live Spotify queue, or switch to Recent for tracks played this session.
                    </p>
                  </div>
                )}
              </>
            )
          )}

          {/* RECENT */}
          {panelTab === 'recent' && (
            recentTracks.length > 0 ? (
              recentTracks.map((item, idx) => (
                <div key={`${item.title}-${idx}`} className="aura-deck-row" style={{ cursor: 'default' }}>
                  {item.albumCover && <img src={item.albumCover} alt="" style={{ width: '32px', height: '32px', borderRadius: '7px', objectFit: 'cover', flexShrink: 0 }} />}
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div style={{ fontSize: '12.5px', fontWeight: 700, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{item.title}</div>
                    <div style={{ fontSize: '11px', color: 'var(--aura-text-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{item.artist}</div>
                  </div>
                </div>
              ))
            ) : (
              <p style={{ fontSize: '13px', color: 'var(--aura-text-muted)', marginTop: '14px' }}>No recent tracks yet.</p>
            )
          )}
        </div>
      </div>
    </div>
  );
}