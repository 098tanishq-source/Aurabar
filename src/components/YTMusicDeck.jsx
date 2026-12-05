import React, { useState, useEffect, useRef, useMemo } from 'react';

function formatTime(sec) {
  if (!sec || isNaN(sec) || sec < 0) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

const TOTAL_SLIM_STRIPS = 88;

const BASE_WAVE_CONTOUR = [
  3, 3, 3, 5, 8, 12, 16, 22, 26, 20, 14, 8, 4, 3, 3, 6, 12, 18, 24, 28,
  22, 16, 9, 4, 3, 3, 5, 10, 16, 24, 30, 24, 16, 10, 4, 3, 3, 6, 14, 22,
  26, 20, 14, 7, 3, 3, 3, 6, 12, 18, 24, 28, 22, 16, 10, 4, 3, 3, 6, 12,
  18, 24, 18, 12, 6, 3, 3, 3, 5, 10, 16, 22, 26, 20, 14, 8, 4, 3, 3, 3,
  5, 9, 14, 10, 6, 3, 3, 3
];

function parseLrc(lrcText) {
  if (!lrcText) return [];
  const lines = lrcText.split('\n');
  const result = [];
  const timeExp = /\[(\d{2}):(\d{2})\.(\d{2,3})\]/;

  for (const line of lines) {
    const match = timeExp.exec(line);
    if (match) {
      const minutes = parseInt(match[1], 10);
      const seconds = parseInt(match[2], 10);
      const ms = parseInt(match[3].padEnd(3, '0').slice(0, 3), 10);
      const time = minutes * 60 + seconds + ms / 1000;
      const text = line.replace(timeExp, '').trim();
      if (text) result.push({ time, text });
    }
  }
  return result;
}

export default function YTMusicDeck({
  media,
  queue,
  onClose,
  onControl,
  onSeek,
  onPlayQueueIndex
}) {
  const [activeDeckTab, setActiveDeckTab] = useState('QUEUE');
  const [isDeckOpen, setIsDeckOpen] = useState(true);
  const [lyricsLines, setLyricsLines] = useState([]);
  const [lyricsLoading, setLyricsLoading] = useState(false);
  const [hoverBarIdx, setHoverBarIdx] = useState(null);
  const [optimisticSeek, setOptimisticSeek] = useState(null);
  const [coverRgb, setCoverRgb] = useState({ r: 120, g: 14, b: 26 });

  const [recentTracks, setRecentTracks] = useState(() => {
    try {
      const stored = localStorage.getItem('aurabar_ytmusic_history');
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  });

  const [waveAmplitudes, setWaveAmplitudes] = useState(() =>
    new Array(TOTAL_SLIM_STRIPS).fill(4)
  );

  const lyricsContainerRef = useRef(null);
  const animFrameRef = useRef(null);
  const waveStateRef = useRef({ phase: 0, bassKick: 0 });

  // Strict YT Music-only guard: never render Spotify desktop playback here
  const hasYTMTrack = Boolean(media?.title && media?.source === 'ytmusic');
  const isPlaying =
    hasYTMTrack &&
    (media?.status === 'Playing' || Boolean(media?.isPlaying));
  const durationSec =
    hasYTMTrack && media?.duration > 0 ? media.duration : 210;
  const currentPosSec = hasYTMTrack
    ? optimisticSeek !== null
      ? optimisticSeek
      : media?.position || 0
    : 0;
  const progressPercent = Math.min(
    100,
    Math.max(0, (currentPosSec / durationSec) * 100)
  );

  const queueItems = Array.isArray(queue?.items) ? queue.items : [];
  const queueConnected = Boolean(queue?.connected);

  // ── 1. Dynamic Album Cover Palette Extraction ──
  useEffect(() => {
    if (!hasYTMTrack || !media?.albumCover) {
      setCoverRgb({ r: 120, g: 14, b: 26 });
      return;
    }

    let isMounted = true;
    const img = new Image();
    img.crossOrigin = 'Anonymous';

    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = 16;
        canvas.height = 16;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        ctx.drawImage(img, 0, 0, 16, 16);
        const data = ctx.getImageData(0, 0, 16, 16).data;

        let totalR = 0;
        let totalG = 0;
        let totalB = 0;
        let counted = 0;

        for (let i = 0; i < data.length; i += 4) {
          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];
          const brightness = (r * 299 + g * 587 + b * 114) / 1000;
          if (brightness > 18 && brightness < 240) {
            totalR += r;
            totalG += g;
            totalB += b;
            counted++;
          }
        }

        if (counted > 0 && isMounted) {
          setCoverRgb({
            r: Math.round(totalR / counted),
            g: Math.round(totalG / counted),
            b: Math.round(totalB / counted)
          });
        }
      } catch {
        if (isMounted) setCoverRgb({ r: 120, g: 14, b: 26 });
      }
    };

    img.onerror = () => {
      if (isMounted) setCoverRgb({ r: 120, g: 14, b: 26 });
    };

    img.src = media.albumCover;

    return () => {
      isMounted = false;
    };
  }, [hasYTMTrack, media?.albumCover]);

  const canvasStyle = useMemo(() => {
    const { r, g, b } = coverRgb;
    const rMid = Math.round(r * 0.62);
    const gMid = Math.round(g * 0.62);
    const bMid = Math.round(b * 0.62);
    const rDark = Math.round(r * 0.25);
    const gDark = Math.round(g * 0.25);
    const bDark = Math.round(b * 0.25);

    return {
      bg: `radial-gradient(circle at 50% 45%, rgb(${r}, ${g}, ${b}) 0%, rgb(${rMid}, ${gMid}, ${bMid}) 48%, rgb(${rDark}, ${gDark}, ${bDark}) 78%, #050103 100%)`,
      glow: `rgba(${r}, ${g}, ${b}, 0.58)`
    };
  }, [coverRgb]);

  // ── 2. Record YT Music Session History ──
  useEffect(() => {
    if (!hasYTMTrack || media.title.includes('Advertisement')) return;

    setRecentTracks((prev) => {
      const filtered = prev.filter(
        (t) =>
          t.title.toLowerCase() !== media.title.toLowerCase() ||
          t.artist.toLowerCase() !== (media.artist || '').toLowerCase()
      );
      const updated = [
        {
          id: `${media.title}-${Date.now()}`,
          title: media.title,
          artist: media.artist || 'YouTube Music',
          cover: media.albumCover || '',
          durationSec
        },
        ...filtered
      ].slice(0, 25);

      try {
        localStorage.setItem('aurabar_ytmusic_history', JSON.stringify(updated));
      } catch {}
      return updated;
    });
  }, [hasYTMTrack, media?.title, media?.artist, durationSec]);

  useEffect(() => {
    if (optimisticSeek !== null) {
      const t = setTimeout(() => setOptimisticSeek(null), 1400);
      return () => clearTimeout(t);
    }
  }, [optimisticSeek]);

  // ── 3. 60 FPS Beat & Bass Responsive Wave Engine ──
  useEffect(() => {
    if (!isPlaying) {
      setWaveAmplitudes(BASE_WAVE_CONTOUR);
      return;
    }

    let lastTime = performance.now();

    const updateWavePhysics = (now) => {
      const delta = (now - lastTime) / 1000;
      lastTime = now;

      const state = waveStateRef.current;
      state.phase += delta * 5.2;

      const beatPeriod = 60 / 126;
      const beatTime = (now / 1000) % beatPeriod;
      const kickEnvelope = Math.exp(-beatTime * 14);
      state.bassKick = kickEnvelope * 18;

      const newAmps = new Array(TOTAL_SLIM_STRIPS);
      for (let i = 0; i < TOTAL_SLIM_STRIPS; i++) {
        const norm = i / TOTAL_SLIM_STRIPS;
        const baseH = BASE_WAVE_CONTOUR[i] || 4;

        if (baseH <= 4) {
          newAmps[i] = 3;
          continue;
        }

        const bassWeight = Math.max(0, 1 - norm * 2.5);
        const midWeight = Math.sin(norm * Math.PI);

        const bassReaction =
          state.bassKick * bassWeight * (0.8 + 0.5 * Math.sin(state.phase + i * 0.2));
        const midHarmonic = Math.sin(state.phase * 2.2 + i * 0.45) * 8 * midWeight;
        const dynamicH = Math.max(4, Math.min(32, baseH + bassReaction + midHarmonic));

        newAmps[i] = Math.round(dynamicH);
      }

      setWaveAmplitudes(newAmps);
      animFrameRef.current = requestAnimationFrame(updateWavePhysics);
    };

    animFrameRef.current = requestAnimationFrame(updateWavePhysics);
    return () => {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    };
  }, [isPlaying]);

  // ── 4. Synced Lyrics via LRCLIB ──
  useEffect(() => {
    if (!hasYTMTrack) {
      setLyricsLines([]);
      return;
    }

    let isMounted = true;
    setLyricsLoading(true);

    const cleanTitle = media.title
      .replace(/\s*\(.*?\)\s*/g, '')
      .replace(/\s*\[.*?\]\s*/g, '')
      .trim();
    const cleanArtist = (media.artist || '')
      .split(',')[0]
      .split('&')[0]
      .trim();
    const url = `https://lrclib.net/api/get?artist_name=${encodeURIComponent(
      cleanArtist
    )}&track_name=${encodeURIComponent(cleanTitle)}`;

    fetch(url)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!isMounted) return;
        if (data?.syncedLyrics) {
          setLyricsLines(parseLrc(data.syncedLyrics));
        } else if (data?.plainLyrics) {
          setLyricsLines(
            data.plainLyrics
              .split('\n')
              .filter(Boolean)
              .map((text, i) => ({ time: i * 4.5, text }))
          );
        } else {
          setLyricsLines([{ time: 0, text: 'No synced lyrics found for this track.' }]);
        }
      })
      .catch(() => {
        if (isMounted) setLyricsLines([]);
      })
      .finally(() => {
        if (isMounted) setLyricsLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [hasYTMTrack, media?.title, media?.artist]);

  useEffect(() => {
    if (activeDeckTab !== 'LYRICS' || !lyricsContainerRef.current) return;
    const activeEl = lyricsContainerRef.current.querySelector('[data-active="true"]');
    if (activeEl) {
      activeEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [currentPosSec, activeDeckTab]);

  const handleSeekTimestamp = (timeSec) => {
    if (!hasYTMTrack) return;
    const sec = Math.max(0, Math.round(timeSec));
    setOptimisticSeek(sec);
    onSeek?.(sec);
  };

  const filteredHistory = recentTracks.filter(
    (t) => !hasYTMTrack || t.title.toLowerCase() !== media.title.toLowerCase()
  );

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 100,
        width: '100vw',
        height: '100vh',
        backgroundColor: '#000000',
        padding: '6px',
        boxSizing: 'border-box',
        display: 'flex',
        userSelect: 'none',
        WebkitAppRegion: 'no-drag',
        fontFamily: "'SF Pro Display', -apple-system, BlinkMacSystemFont, sans-serif"
      }}
    >
      <style>{`
        @keyframes ytmCanvasSlide {
          0% {
            opacity: 0;
            transform: scale(0.97);
            filter: blur(8px);
          }
          100% {
            opacity: 1;
            transform: scale(1);
            filter: blur(0px);
          }
        }
        @keyframes ytmEq1 { 0%, 100% { height: 4px; } 50% { height: 14px; } }
        @keyframes ytmEq2 { 0%, 100% { height: 13px; } 50% { height: 5px; } }
        @keyframes ytmEq3 { 0%, 100% { height: 6px; } 50% { height: 15px; } }
        .ytm-canvas-anim {
          animation: ytmCanvasSlide 0.4s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }
        .ytm-audio-strip {
          transform-origin: center center;
          transition: background-color 0.12s ease, box-shadow 0.12s ease;
        }
        .ytm-row:hover {
          background-color: rgba(255, 255, 255, 0.08) !important;
        }
      `}</style>

      <div
        style={{
          width: '100%',
          height: '100%',
          borderRadius: '22px',
          border: '1px solid rgba(255, 255, 255, 0.08)',
          boxShadow: '0 24px 60px rgba(0, 0, 0, 0.95)',
          display: 'flex',
          overflow: 'hidden',
          position: 'relative'
        }}
      >
        {/* ── 1. YOUTUBE MUSIC FULLSCREEN ART CANVAS ── */}
        <div
          style={{
            flex: 1,
            height: '100%',
            background: canvasStyle.bg,
            transition: 'background 0.8s ease',
            position: 'relative',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            alignItems: 'center',
            overflow: 'hidden',
            borderRight: isDeckOpen ? '1px solid rgba(255, 255, 255, 0.08)' : 'none'
          }}
        >
          {/* Ambient Edge Vignette */}
          <div
            style={{
              position: 'absolute',
              inset: 0,
              background:
                'radial-gradient(ellipse at center, transparent 35%, rgba(0, 0, 0, 0.72) 100%)',
              pointerEvents: 'none'
            }}
          />

          {/* Top Left: Exit Only */}
          <div
            style={{
              position: 'absolute',
              top: '16px',
              left: '20px',
              display: 'flex',
              alignItems: 'center',
              zIndex: 30
            }}
          >
            <button
              onClick={onClose}
              style={{
                backgroundColor: 'rgba(0, 0, 0, 0.52)',
                backdropFilter: 'blur(16px)',
                border: '1px solid rgba(255, 255, 255, 0.15)',
                borderRadius: '999px',
                padding: '5px 14px',
                color: '#ffffff',
                fontSize: '11px',
                fontWeight: 800,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '5px'
              }}
            >
              <span>✕</span> Exit
            </button>
          </div>

          {/* Top Right: Toggle Queue Drawer */}
          <div
            style={{
              position: 'absolute',
              top: '16px',
              right: '20px',
              zIndex: 30
            }}
          >
            <button
              onClick={() => setIsDeckOpen(!isDeckOpen)}
              style={{
                backgroundColor: isDeckOpen
                  ? 'rgba(255, 255, 255, 0.14)'
                  : 'rgba(0, 0, 0, 0.52)',
                backdropFilter: 'blur(16px)',
                border: '1px solid rgba(255, 255, 255, 0.18)',
                borderRadius: '999px',
                padding: '5px 14px',
                color: '#ffffff',
                fontSize: '11px',
                fontWeight: 700,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '6px'
              }}
            >
              <span>{isDeckOpen ? 'Hide Queue' : 'Show Queue ☰'}</span>
            </button>
          </div>

          {/* Centered Large Album Art / Idle State */}
          <div
            key={hasYTMTrack ? media.title : 'ytm-idle'}
            className="ytm-canvas-anim"
            style={{
              width: '240px',
              height: '240px',
              borderRadius: '18px',
              overflow: 'hidden',
              boxShadow: `0 24px 65px rgba(0, 0, 0, 0.92), 0 0 55px ${canvasStyle.glow}`,
              flexShrink: 0,
              backgroundColor: '#160c0f',
              position: 'relative',
              marginTop: '-20px',
              zIndex: 10,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            {hasYTMTrack && media?.albumCover ? (
              <img
                src={media.albumCover}
                alt={media.title}
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              />
            ) : (
              <div style={{ textAlign: 'center', padding: '20px' }}>
                <div
                  style={{
                    width: '50px',
                    height: '50px',
                    borderRadius: '50%',
                    backgroundColor: '#ff0033',
                    margin: '0 auto 12px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    boxShadow: '0 0 24px rgba(255, 0, 51, 0.45)'
                  }}
                >
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="#ffffff">
                    <polygon points="8,5 19,12 8,19" />
                  </svg>
                </div>
                <div style={{ fontSize: '14px', fontWeight: 800, color: '#ffffff' }}>
                  YouTube Music Idle
                </div>
                <div
                  style={{
                    fontSize: '11px',
                    color: 'rgba(255, 255, 255, 0.55)',
                    marginTop: '4px'
                  }}
                >
                  Play a track in Brave YT Music
                </div>
              </div>
            )}
          </div>

          {/* Bottom-Left: Track Title & Artist */}
          <div
            style={{
              position: 'absolute',
              bottom: '22px',
              left: '28px',
              maxWidth: '360px',
              zIndex: 20
            }}
          >
            <div
              style={{
                fontSize: '22px',
                fontWeight: 900,
                color: '#ffffff',
                letterSpacing: '-0.025em',
                lineHeight: 1.15,
                textShadow: '0 2px 12px rgba(0, 0, 0, 0.9)',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis'
              }}
            >
              {hasYTMTrack ? media.title : 'Nothing Playing'}
            </div>
            <div
              style={{
                fontSize: '14px',
                fontWeight: 600,
                color: 'rgba(255, 255, 255, 0.74)',
                marginTop: '3px',
                textShadow: '0 2px 8px rgba(0, 0, 0, 0.85)',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis'
              }}
            >
              {hasYTMTrack ? media.artist : 'YouTube Music'}
            </div>
          </div>

          {/* Bottom-Center: Controls & 88-Strip Slim Waveform */}
          <div
            style={{
              position: 'absolute',
              bottom: '12px',
              left: '50%',
              transform: 'translateX(-50%)',
              width: '580px',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '6px',
              zIndex: 20
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '22px' }}>
              <button
                onClick={() => onControl?.('prev')}
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#ffffff',
                  fontSize: '22px',
                  cursor: 'pointer',
                  filter: 'drop-shadow(0 2px 8px rgba(0, 0, 0, 0.7))'
                }}
              >
                ⏮
              </button>

              <button
                onClick={() => onControl?.('play-pause')}
                style={{
                  width: '50px',
                  height: '50px',
                  borderRadius: '50%',
                  backgroundColor: '#ffffff',
                  border: 'none',
                  color: '#000000',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  fontSize: '20px',
                  boxShadow:
                    '0 8px 24px rgba(0, 0, 0, 0.65), 0 0 18px rgba(255, 0, 51, 0.35)'
                }}
              >
                {isPlaying ? '⏸' : '▶'}
              </button>

              <button
                onClick={() => onControl?.('next')}
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#ffffff',
                  fontSize: '22px',
                  cursor: 'pointer',
                  filter: 'drop-shadow(0 2px 8px rgba(0, 0, 0, 0.7))'
                }}
              >
                ⏭
              </button>
            </div>

            <div style={{ width: '100%' }}>
              <div
                style={{
                  width: '100%',
                  height: '34px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '1.5px',
                  cursor: hasYTMTrack ? 'pointer' : 'default'
                }}
              >
                {waveAmplitudes.map((heightPx, idx) => {
                  const barProgress = (idx / (TOTAL_SLIM_STRIPS - 1)) * 100;
                  const isPassed = hasYTMTrack && barProgress <= progressPercent;
                  const isHovered =
                    hasYTMTrack && hoverBarIdx !== null && idx <= hoverBarIdx;
                  const isPlayhead =
                    hasYTMTrack && Math.abs(barProgress - progressPercent) < 1.8;

                  return (
                    <div
                      key={idx}
                      className="ytm-audio-strip"
                      onMouseEnter={() => setHoverBarIdx(idx)}
                      onMouseLeave={() => setHoverBarIdx(null)}
                      onClick={() => {
                        const targetSec = Math.round(
                          (idx / TOTAL_SLIM_STRIPS) * durationSec
                        );
                        handleSeekTimestamp(targetSec);
                      }}
                      style={{
                        width: '2px',
                        height: `${heightPx}px`,
                        borderRadius: '999px',
                        backgroundColor: isHovered
                          ? '#ff4d6d'
                          : isPlayhead
                          ? '#ff0033'
                          : isPassed
                          ? '#ffffff'
                          : 'rgba(255, 255, 255, 0.22)',
                        boxShadow: isPlayhead
                          ? '0 0 12px #ff0033'
                          : isPassed
                          ? '0 0 6px rgba(255, 255, 255, 0.7)'
                          : isHovered
                          ? '0 0 6px #ff4d6d'
                          : 'none'
                      }}
                    />
                  );
                })}
              </div>

              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  fontSize: '11px',
                  fontWeight: 800,
                  color: 'rgba(255, 255, 255, 0.85)',
                  marginTop: '1px',
                  textShadow: '0 1px 4px rgba(0, 0, 0, 0.9)'
                }}
              >
                <span>{formatTime(currentPosSec)}</span>
                <span>{formatTime(hasYTMTrack ? durationSec : 0)}</span>
              </div>
            </div>
          </div>
        </div>

        {/* ── 2. COLLAPSIBLE DRAWER: REAL UP NEXT QUEUE | LYRICS | HISTORY ── */}
        {isDeckOpen && (
          <div
            style={{
              width: '410px',
              height: '100%',
              backgroundColor: '#0b0b0d',
              padding: '16px 20px',
              boxSizing: 'border-box',
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden',
              flexShrink: 0
            }}
          >
            {/* Header Tabs */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                paddingBottom: '14px',
                borderBottom: '1px solid rgba(255, 255, 255, 0.08)'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
                {[
                  { id: 'QUEUE', label: 'Up Next' },
                  { id: 'LYRICS', label: 'Lyrics' },
                  { id: 'RECENT', label: 'History' }
                ].map((tab) => {
                  const active = activeDeckTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      onClick={() => setActiveDeckTab(tab.id)}
                      style={{
                        background: 'none',
                        border: 'none',
                        color: active ? '#ffffff' : '#9ca3af',
                        fontSize: '14.5px',
                        fontWeight: active ? 800 : 600,
                        cursor: 'pointer',
                        position: 'relative',
                        padding: 0
                      }}
                    >
                      {tab.label}
                      {active && (
                        <div
                          style={{
                            position: 'absolute',
                            bottom: '-7px',
                            left: 0,
                            right: 0,
                            height: '3px',
                            backgroundColor: '#ff0033',
                            borderRadius: '999px'
                          }}
                        />
                      )}
                    </button>
                  );
                })}
              </div>

              <button
                onClick={() => setIsDeckOpen(false)}
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#9ca3af',
                  fontSize: '18px',
                  cursor: 'pointer',
                  padding: '4px'
                }}
              >
                ✕
              </button>
            </div>

            {/* TAB 1: Real Up Next Queue from Brave YT Music */}
            {activeDeckTab === 'QUEUE' && (
              <div
                style={{
                  flex: 1,
                  overflowY: 'auto',
                  display: 'flex',
                  flexDirection: 'column',
                  paddingTop: '14px',
                  gap: '6px'
                }}
              >
                {queueConnected && queueItems.length > 0 ? (
                  queueItems.map((item) => (
                    <div
                      key={`${item.index}-${item.title}`}
                      className="ytm-row"
                      onClick={() => onPlayQueueIndex?.(item.index)}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '10px',
                        padding: '7px 9px',
                        borderRadius: '9px',
                        cursor: 'pointer',
                        backgroundColor: item.selected
                          ? 'rgba(255, 0, 51, 0.16)'
                          : 'rgba(255, 255, 255, 0.02)',
                        border: item.selected
                          ? '1px solid rgba(255, 0, 51, 0.38)'
                          : '1px solid transparent'
                      }}
                    >
                      <div
                        style={{
                          width: '38px',
                          height: '38px',
                          borderRadius: '5px',
                          overflow: 'hidden',
                          backgroundColor: '#1f1f24',
                          flexShrink: 0
                        }}
                      >
                        {item.cover && (
                          <img
                            src={item.cover}
                            alt=""
                            style={{
                              width: '100%',
                              height: '100%',
                              objectFit: 'cover'
                            }}
                          />
                        )}
                      </div>

                      <div style={{ minWidth: 0, flex: 1 }}>
                        <div
                          style={{
                            fontSize: '13px',
                            fontWeight: item.selected ? 800 : 700,
                            color: item.selected ? '#ff4d6d' : '#ffffff',
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis'
                          }}
                        >
                          {item.title}
                        </div>
                        <div
                          style={{
                            fontSize: '11.5px',
                            color: '#9ca3af',
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            marginTop: '2px'
                          }}
                        >
                          {item.artist}
                        </div>
                      </div>

                      {item.selected ? (
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'flex-end',
                            gap: '2px',
                            height: '14px',
                            paddingRight: '2px'
                          }}
                        >
                          <span
                            style={{
                              width: '2.5px',
                              borderRadius: '99px',
                              backgroundColor: '#ff0033',
                              height: isPlaying ? undefined : '4px',
                              animation: isPlaying ? 'ytmEq1 0.7s infinite' : 'none'
                            }}
                          />
                          <span
                            style={{
                              width: '2.5px',
                              borderRadius: '99px',
                              backgroundColor: '#ff0033',
                              height: isPlaying ? undefined : '8px',
                              animation: isPlaying ? 'ytmEq2 0.85s infinite' : 'none'
                            }}
                          />
                          <span
                            style={{
                              width: '2.5px',
                              borderRadius: '99px',
                              backgroundColor: '#ff0033',
                              height: isPlaying ? undefined : '5px',
                              animation: isPlaying ? 'ytmEq3 0.65s infinite' : 'none'
                            }}
                          />
                        </div>
                      ) : (
                        <span
                          style={{
                            fontSize: '11px',
                            color: '#71717a',
                            fontWeight: 600
                          }}
                        >
                          {item.duration}
                        </span>
                      )}
                    </div>
                  ))
                ) : (
                  <div
                    style={{
                      marginTop: '24px',
                      padding: '16px',
                      borderRadius: '14px',
                      backgroundColor: 'rgba(255, 255, 255, 0.04)',
                      border: '1px solid rgba(255, 255, 255, 0.08)',
                      color: '#d4d4d8',
                      fontSize: '12px',
                      lineHeight: 1.6
                    }}
                  >
                    <div
                      style={{
                        fontWeight: 800,
                        color: '#ffffff',
                        marginBottom: '6px'
                      }}
                    >
                      Connect Real Brave Queue
                    </div>
                    Windows GSMTC only reports the active song. Load the bridge
                    extension once to stream your true Up Next queue:
                    <ol
                      style={{
                        margin: '8px 0 0 18px',
                        padding: 0,
                        color: '#a1a1aa'
                      }}
                    >
                      <li>
                        Open <strong style={{ color: '#ffffff' }}>brave://extensions</strong>
                      </li>
                      <li>
                        Enable <strong style={{ color: '#ffffff' }}>Developer mode</strong>
                      </li>
                      <li>
                        Click <strong style={{ color: '#ffffff' }}>Load unpacked</strong> → select{' '}
                        <strong style={{ color: '#ffffff' }}>ytm-queue-bridge</strong>
                      </li>
                      <li>Refresh your YouTube Music tab</li>
                    </ol>
                  </div>
                )}
              </div>
            )}

            {/* TAB 2: Synced Lyrics */}
            {activeDeckTab === 'LYRICS' && (
              <div
                ref={lyricsContainerRef}
                style={{
                  flex: 1,
                  overflowY: 'auto',
                  padding: '16px 4px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '16px'
                }}
              >
                {!hasYTMTrack ? (
                  <div
                    style={{
                      color: '#9ca3af',
                      fontSize: '13px',
                      textAlign: 'center',
                      marginTop: '40px'
                    }}
                  >
                    Play a song on YT Music to view lyrics.
                  </div>
                ) : lyricsLoading ? (
                  <div
                    style={{
                      color: '#9ca3af',
                      fontSize: '13px',
                      textAlign: 'center',
                      marginTop: '40px'
                    }}
                  >
                    Loading synced lyrics...
                  </div>
                ) : lyricsLines.length === 0 ? (
                  <div
                    style={{
                      color: '#9ca3af',
                      fontSize: '13px',
                      textAlign: 'center',
                      marginTop: '40px'
                    }}
                  >
                    No lyrics found for this song.
                  </div>
                ) : (
                  lyricsLines.map((line, idx) => {
                    const isActive =
                      line.time >= 0 &&
                      currentPosSec >= line.time &&
                      (idx === lyricsLines.length - 1 ||
                        currentPosSec < lyricsLines[idx + 1].time);

                    return (
                      <div
                        key={idx}
                        data-active={isActive ? 'true' : 'false'}
                        onClick={() => {
                          if (line.time >= 0) handleSeekTimestamp(line.time);
                        }}
                        title={
                          line.time >= 0
                            ? `Jump to ${formatTime(line.time)}`
                            : undefined
                        }
                        style={{
                          fontSize: isActive ? '18px' : '14px',
                          fontWeight: isActive ? 900 : 600,
                          color: isActive
                            ? '#ffffff'
                            : 'rgba(255, 255, 255, 0.32)',
                          textShadow: isActive
                            ? '0 0 18px rgba(255, 0, 51, 0.85)'
                            : 'none',
                          cursor: line.time >= 0 ? 'pointer' : 'default',
                          transition: 'all 0.2s cubic-bezier(0.16, 1, 0.3, 1)',
                          lineHeight: 1.35
                        }}
                      >
                        {line.text}
                      </div>
                    );
                  })
                )}
              </div>
            )}

            {/* TAB 3: Session History */}
            {activeDeckTab === 'RECENT' && (
              <div
                style={{
                  flex: 1,
                  overflowY: 'auto',
                  display: 'flex',
                  flexDirection: 'column',
                  paddingTop: '14px'
                }}
              >
                <span
                  style={{
                    fontSize: '12px',
                    fontWeight: 800,
                    color: '#ffffff',
                    marginBottom: '10px'
                  }}
                >
                  Played This Session
                </span>

                {filteredHistory.length === 0 ? (
                  <div
                    style={{
                      color: '#71717a',
                      fontSize: '12px',
                      textAlign: 'center',
                      marginTop: '28px',
                      lineHeight: 1.5
                    }}
                  >
                    Tracks played on YouTube Music will appear here automatically.
                  </div>
                ) : (
                  <div
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '8px'
                    }}
                  >
                    {filteredHistory.map((track) => (
                      <div
                        key={track.id}
                        className="ytm-row"
                        onClick={() => onControl?.('prev')}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '12px',
                          padding: '6px 8px',
                          borderRadius: '8px',
                          cursor: 'pointer',
                          backgroundColor: 'rgba(255, 255, 255, 0.02)'
                        }}
                      >
                        <div
                          style={{
                            width: '38px',
                            height: '38px',
                            borderRadius: '5px',
                            overflow: 'hidden',
                            backgroundColor: '#1f1f24',
                            flexShrink: 0
                          }}
                        >
                          {track.cover && (
                            <img
                              src={track.cover}
                              alt=""
                              style={{
                                width: '100%',
                                height: '100%',
                                objectFit: 'cover'
                              }}
                            />
                          )}
                        </div>

                        <div style={{ minWidth: 0, flex: 1 }}>
                          <div
                            style={{
                              fontSize: '13px',
                              fontWeight: 700,
                              color: '#ffffff',
                              whiteSpace: 'nowrap',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis'
                            }}
                          >
                            {track.title}
                          </div>
                          <div
                            style={{
                              fontSize: '11.5px',
                              color: '#9ca3af',
                              whiteSpace: 'nowrap',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              marginTop: '2px'
                            }}
                          >
                            {track.artist}
                          </div>
                        </div>

                        <span
                          style={{
                            fontSize: '11px',
                            color: '#71717a',
                            fontWeight: 600
                          }}
                        >
                          {formatTime(track.durationSec)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}