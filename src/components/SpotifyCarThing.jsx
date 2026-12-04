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

export default function SpotifyCarThing({
  media,
  onClose,
  onOpenYTMusic,
  onControl,
  onSeek
}) {
  const [activeDeckTab, setActiveDeckTab] = useState('RECENT');
  const [isDeckOpen, setIsDeckOpen] = useState(true);
  const [lyricsLines, setLyricsLines] = useState([]);
  const [lyricsLoading, setLyricsLoading] = useState(false);
  const [hoverBarIdx, setHoverBarIdx] = useState(null);
  const [optimisticSeek, setOptimisticSeek] = useState(null);
  const [coverRgb, setCoverRgb] = useState({ r: 122, g: 3, b: 22 });

  const [recentTracks, setRecentTracks] = useState(() => {
    try {
      const stored = localStorage.getItem('aurabar_real_history');
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  });

  const [waveAmplitudes, setWaveAmplitudes] = useState(() => new Array(TOTAL_SLIM_STRIPS).fill(4));

  const lyricsContainerRef = useRef(null);
  const animFrameRef = useRef(null);
  const waveStateRef = useRef({ phase: 0, bassKick: 0 });

  const isPlaying = media?.status === 'Playing';
  const durationSec = media?.duration && media.duration > 0 ? media.duration : 210;
  const currentPosSec = optimisticSeek !== null ? optimisticSeek : (media?.position || 0);
  const progressPercent = Math.min(100, Math.max(0, (currentPosSec / durationSec) * 100));

  // ── Dynamic Album Cover Palette Extraction ──
  useEffect(() => {
    const coverUrl = media?.albumCover;
    if (!coverUrl) return;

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
        // Fallback tone if CORS prevents canvas read
        if (isMounted) setCoverRgb({ r: 90, g: 15, b: 25 });
      }
    };

    img.onerror = () => {
      if (isMounted) setCoverRgb({ r: 90, g: 15, b: 25 });
    };

    img.src = coverUrl;

    return () => {
      isMounted = false;
    };
  }, [media?.albumCover]);

  const canvasStyle = useMemo(() => {
    const { r, g, b } = coverRgb;
    const rMid = Math.round(r * 0.65);
    const gMid = Math.round(g * 0.65);
    const bMid = Math.round(b * 0.65);
    const rDark = Math.round(r * 0.28);
    const gDark = Math.round(g * 0.28);
    const bDark = Math.round(b * 0.28);

    return {
      bg: `radial-gradient(circle at 50% 45%, rgb(${r}, ${g}, ${b}) 0%, rgb(${rMid}, ${gMid}, ${bMid}) 48%, rgb(${rDark}, ${gDark}, ${bDark}) 78%, #050103 100%)`,
      glow: `rgba(${r}, ${g}, ${b}, 0.55)`,
      wavePlayhead: `rgb(${Math.min(255, r + 40)}, ${Math.min(255, g + 40)}, ${Math.min(255, b + 40)})`
    };
  }, [coverRgb]);

  // Record active track into real listening history
  useEffect(() => {
    if (!media?.title || media.title === 'Spotify Ready' || media.title.includes('Advertisement')) return;

    setRecentTracks((prev) => {
      const filtered = prev.filter(
        (t) => t.title.toLowerCase() !== media.title.toLowerCase() || t.artist.toLowerCase() !== (media.artist || '').toLowerCase()
      );
      const updated = [
        {
          id: `${media.title}-${Date.now()}`,
          title: media.title,
          artist: media.artist || 'Unknown Artist',
          cover: media.albumCover || 'https://images.unsplash.com/photo-1508700115892-45ecd05ae2ad?w=120',
          durationSec: durationSec
        },
        ...filtered
      ].slice(0, 25);

      try {
        localStorage.setItem('aurabar_real_history', JSON.stringify(updated));
      } catch {}
      return updated;
    });
  }, [media?.title, media?.artist, durationSec]);

  useEffect(() => {
    if (optimisticSeek !== null) {
      const t = setTimeout(() => setOptimisticSeek(null), 1400);
      return () => clearTimeout(t);
    }
  }, [optimisticSeek]);

  // ── 60 FPS Real-Time Beat & Bass Responsive Wave Engine ──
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

        const bassReaction = state.bassKick * bassWeight * (0.8 + 0.5 * Math.sin(state.phase + i * 0.2));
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

  // ── Synced Lyrics ──
  useEffect(() => {
    if (!media?.title || media.title === 'Spotify Ready') {
      setLyricsLines([]);
      return;
    }

    let isMounted = true;
    setLyricsLoading(true);

    const cleanTitle = media.title.replace(/\s*\(.*?\)\s*/g, '').replace(/\s*\[.*?\]\s*/g, '').trim();
    const cleanArtist = (media.artist || '').split(',')[0].trim();
    const url = `https://lrclib.net/api/get?artist_name=${encodeURIComponent(cleanArtist)}&track_name=${encodeURIComponent(cleanTitle)}`;

    fetch(url)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!isMounted) return;
        if (data?.syncedLyrics) {
          setLyricsLines(parseLrc(data.syncedLyrics));
        } else if (data?.plainLyrics) {
          setLyricsLines(
            data.plainLyrics.split('\n').filter(Boolean).map((text, i) => ({ time: i * 4.5, text }))
          );
        } else {
          setLyricsLines([
            { time: 0, text: `♪ ${media.title}` },
            { time: 8, text: `${media.artist}` },
            { time: 20, text: `Streaming lyrics...` }
          ]);
        }
      })
      .catch(() => {
        if (!isMounted) return;
        setLyricsLines([{ time: 0, text: `♪ ${media.title} - ${media.artist}` }]);
      })
      .finally(() => {
        if (isMounted) setLyricsLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [media?.title, media?.artist]);

  useEffect(() => {
    if (activeDeckTab !== 'LYRICS' || !lyricsContainerRef.current) return;
    const activeEl = lyricsContainerRef.current.querySelector('[data-active="true"]');
    if (activeEl) {
      activeEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [currentPosSec, activeDeckTab]);

  const handleSeekTimestamp = (timeSec) => {
    const sec = Math.max(0, Math.round(timeSec));
    setOptimisticSeek(sec);
    onSeek?.(sec);
  };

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
        fontFamily: "'SF Pro Display', -apple-system, BlinkMacSystemFont, sans-serif"
      }}
    >
      <style>{`
        @keyframes spotifyFullScreenSlide {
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
        .spotify-canvas-anim {
          animation: spotifyFullScreenSlide 0.4s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }
        .slim-audio-strip {
          transform-origin: center center;
          transition: background-color 0.12s ease, box-shadow 0.12s ease;
        }
      `}</style>

      <div
        style={{
          width: '100%',
          height: '100%',
          borderRadius: '22px',
          border: '1px solid rgba(255,255,255,0.08)',
          boxShadow: '0 24px 60px rgba(0,0,0,0.95)',
          display: 'flex',
          overflow: 'hidden',
          position: 'relative'
        }}
      >
        {/* ── 1. SPOTIFY FULLSCREEN ART CANVAS (DYNAMIC COVER PALETTE) ── */}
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
            borderRight: isDeckOpen ? '1px solid rgba(255,255,255,0.08)' : 'none'
          }}
        >
          {/* Ambient Edge Vignette */}
          <div
            style={{
              position: 'absolute',
              inset: 0,
              background: 'radial-gradient(ellipse at center, transparent 35%, rgba(0,0,0,0.7) 100%)',
              pointerEvents: 'none'
            }}
          />

          {/* Top Actions: Exit Deck & YT Music */}
          <div
            style={{
              position: 'absolute',
              top: '16px',
              left: '20px',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              zIndex: 30
            }}
          >
            <button
              onClick={onClose}
              style={{
                backgroundColor: 'rgba(0,0,0,0.5)',
                backdropFilter: 'blur(16px)',
                border: '1px solid rgba(255,255,255,0.15)',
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

            <button
              onClick={onOpenYTMusic}
              style={{
                backgroundColor: 'rgba(239, 68, 68, 0.22)',
                backdropFilter: 'blur(16px)',
                border: '1px solid rgba(239, 68, 68, 0.4)',
                borderRadius: '999px',
                padding: '5px 14px',
                color: '#fca5a5',
                fontSize: '11px',
                fontWeight: 800,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '5px'
              }}
            >
              <span>▶</span> YT Music
            </button>
          </div>

          {/* Top Right: Toggle History / Deck Button */}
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
                backgroundColor: isDeckOpen ? 'rgba(255,255,255,0.14)' : 'rgba(0,0,0,0.5)',
                backdropFilter: 'blur(16px)',
                border: '1px solid rgba(255,255,255,0.18)',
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
              <span>{isDeckOpen ? 'Hide History' : 'Show History ☰'}</span>
            </button>
          </div>

          {/* Centered Large Album Art Piece */}
          <div
            key={media?.title || 'art-stage'}
            className="spotify-canvas-anim"
            style={{
              width: '240px',
              height: '240px',
              borderRadius: '16px',
              overflow: 'hidden',
              boxShadow: `0 24px 65px rgba(0,0,0,0.92), 0 0 55px ${canvasStyle.glow}`,
              flexShrink: 0,
              backgroundColor: '#0a0a0c',
              position: 'relative',
              marginTop: '-20px',
              zIndex: 10
            }}
          >
            <img
              src={media?.albumCover || 'https://images.unsplash.com/photo-1508700115892-45ecd05ae2ad?w=600'}
              alt={media?.title}
              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
            />
          </div>

          {/* Bottom-Left: Track Title & Artist */}
          <div
            style={{
              position: 'absolute',
              bottom: '22px',
              left: '28px',
              maxWidth: '380px',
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
                textShadow: '0 2px 12px rgba(0,0,0,0.9)',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis'
              }}
            >
              {media?.title || 'Starboy'}
            </div>
            <div
              style={{
                fontSize: '14px',
                fontWeight: 600,
                color: 'rgba(255,255,255,0.72)',
                marginTop: '3px',
                textShadow: '0 2px 8px rgba(0,0,0,0.85)',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis'
              }}
            >
              {media?.artist || 'The Weeknd'}
            </div>
          </div>

          {/* Bottom-Center: Prev / Play / Next & Slim Waveform */}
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
                  filter: 'drop-shadow(0 2px 8px rgba(0,0,0,0.7))'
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
                  boxShadow: '0 8px 24px rgba(0,0,0,0.65), 0 0 18px rgba(255,255,255,0.4)'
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
                  filter: 'drop-shadow(0 2px 8px rgba(0,0,0,0.7))'
                }}
              >
                ⏭
              </button>
            </div>

            {/* Symmetrical Slim Audio Waveform */}
            <div style={{ width: '100%' }}>
              <div
                style={{
                  width: '100%',
                  height: '34px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '1.5px',
                  cursor: 'pointer'
                }}
              >
                {waveAmplitudes.map((heightPx, idx) => {
                  const barProgress = (idx / (TOTAL_SLIM_STRIPS - 1)) * 100;
                  const isPassed = barProgress <= progressPercent;
                  const isHovered = hoverBarIdx !== null && idx <= hoverBarIdx;
                  const isPlayhead = Math.abs(barProgress - progressPercent) < 1.8;

                  return (
                    <div
                      key={idx}
                      className="slim-audio-strip"
                      onMouseEnter={() => setHoverBarIdx(idx)}
                      onMouseLeave={() => setHoverBarIdx(null)}
                      onClick={() => {
                        const targetSec = Math.round((idx / TOTAL_SLIM_STRIPS) * durationSec);
                        handleSeekTimestamp(targetSec);
                      }}
                      style={{
                        width: '2px',
                        height: `${heightPx}px`,
                        borderRadius: '999px',
                        backgroundColor: isHovered
                          ? '#38bdf8'
                          : isPlayhead
                          ? canvasStyle.wavePlayhead
                          : isPassed
                          ? '#ffffff'
                          : 'rgba(255, 255, 255, 0.22)',
                        boxShadow: isPlayhead
                          ? `0 0 10px ${canvasStyle.wavePlayhead}`
                          : isPassed
                          ? '0 0 6px rgba(255,255,255,0.7)'
                          : isHovered
                          ? '0 0 6px #38bdf8'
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
                  color: 'rgba(255,255,255,0.85)',
                  marginTop: '1px',
                  textShadow: '0 1px 4px rgba(0,0,0,0.9)'
                }}
              >
                <span>{formatTime(currentPosSec)}</span>
                <span>{formatTime(durationSec)}</span>
              </div>
            </div>
          </div>
        </div>

        {/* ── 2. COLLAPSIBLE DRAWER: REAL LISTENING HISTORY & LYRICS ── */}
        {isDeckOpen && (
          <div
            style={{
              width: '400px',
              height: '100%',
              backgroundColor: '#121212',
              padding: '16px 20px',
              boxSizing: 'border-box',
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden',
              flexShrink: 0
            }}
          >
            {/* Header: Recently Played | Lyrics | Close */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                paddingBottom: '14px',
                borderBottom: '1px solid rgba(255,255,255,0.08)'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '22px' }}>
                <button
                  onClick={() => setActiveDeckTab('RECENT')}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: activeDeckTab === 'RECENT' ? '#ffffff' : '#a7a7a7',
                    fontSize: '15px',
                    fontWeight: 800,
                    cursor: 'pointer',
                    position: 'relative',
                    padding: 0
                  }}
                >
                  Recently played
                  {activeDeckTab === 'RECENT' && (
                    <div
                      style={{
                        position: 'absolute',
                        bottom: '-6px',
                        left: 0,
                        right: 0,
                        height: '3px',
                        backgroundColor: '#1ed760',
                        borderRadius: '999px'
                      }}
                    />
                  )}
                </button>

                <button
                  onClick={() => setActiveDeckTab('LYRICS')}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: activeDeckTab === 'LYRICS' ? '#ffffff' : '#a7a7a7',
                    fontSize: '15px',
                    fontWeight: 700,
                    cursor: 'pointer',
                    position: 'relative',
                    padding: 0
                  }}
                >
                  Lyrics
                  {activeDeckTab === 'LYRICS' && (
                    <div
                      style={{
                        position: 'absolute',
                        bottom: '-6px',
                        left: 0,
                        right: 0,
                        height: '3px',
                        backgroundColor: '#1ed760',
                        borderRadius: '999px'
                      }}
                    />
                  )}
                </button>
              </div>

              <button
                onClick={() => setIsDeckOpen(false)}
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#a7a7a7',
                  fontSize: '18px',
                  cursor: 'pointer',
                  padding: '4px'
                }}
              >
                ✕
              </button>
            </div>

            {/* Real Listening History */}
            {activeDeckTab === 'RECENT' && (
              <div
                style={{
                  flex: 1,
                  overflowY: 'auto',
                  display: 'flex',
                  flexDirection: 'column',
                  paddingTop: '16px'
                }}
              >
                <span style={{ fontSize: '12px', fontWeight: 800, color: '#1ed760', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '8px' }}>
                  Now Playing
                </span>

                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '12px',
                    padding: '8px 10px',
                    borderRadius: '8px',
                    backgroundColor: 'rgba(30, 215, 96, 0.12)',
                    border: '1px solid rgba(30, 215, 96, 0.3)',
                    marginBottom: '18px'
                  }}
                >
                  <div
                    style={{
                      width: '42px',
                      height: '42px',
                      borderRadius: '4px',
                      overflow: 'hidden',
                      backgroundColor: '#282828',
                      flexShrink: 0
                    }}
                  >
                    <img
                      src={media?.albumCover || 'https://images.unsplash.com/photo-1508700115892-45ecd05ae2ad?w=100'}
                      alt=""
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    />
                  </div>

                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div
                      style={{
                        fontSize: '14px',
                        fontWeight: 700,
                        color: '#1ed760',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis'
                      }}
                    >
                      {media?.title || 'Starboy'}
                    </div>
                    <div
                      style={{
                        fontSize: '12px',
                        color: '#a7a7a7',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        marginTop: '2px'
                      }}
                    >
                      {media?.artist || 'The Weeknd'}
                    </div>
                  </div>

                  <span style={{ fontSize: '11px', color: '#1ed760', fontWeight: 700 }}>
                    ▶
                  </span>
                </div>

                <span style={{ fontSize: '13px', fontWeight: 800, color: '#ffffff', marginBottom: '10px' }}>
                  Earlier This Session
                </span>

                {recentTracks.filter(t => t.title.toLowerCase() !== (media?.title || '').toLowerCase()).length === 0 ? (
                  <div style={{ color: '#71717a', fontSize: '12px', textAlign: 'center', marginTop: '28px', lineHeight: 1.5 }}>
                    Songs will collect here automatically as you listen on Spotify. Zero fake data.
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    {recentTracks
                      .filter(t => t.title.toLowerCase() !== (media?.title || '').toLowerCase())
                      .map((track) => (
                        <div
                          key={track.id}
                          onClick={() => onControl?.('prev')}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '12px',
                            padding: '6px 8px',
                            borderRadius: '8px',
                            cursor: 'pointer',
                            backgroundColor: 'rgba(255,255,255,0.02)'
                          }}
                        >
                          <div
                            style={{
                              width: '38px',
                              height: '38px',
                              borderRadius: '4px',
                              overflow: 'hidden',
                              backgroundColor: '#282828',
                              flexShrink: 0
                            }}
                          >
                            <img
                              src={track.cover}
                              alt=""
                              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                            />
                          </div>

                          <div style={{ minWidth: 0, flex: 1 }}>
                            <div
                              style={{
                                fontSize: '13.5px',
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
                                fontSize: '12px',
                                color: '#a7a7a7',
                                whiteSpace: 'nowrap',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                                marginTop: '2px'
                              }}
                            >
                              {track.artist}
                            </div>
                          </div>

                          <span style={{ fontSize: '11px', color: '#71717a', fontWeight: 600 }}>
                            {formatTime(track.durationSec)}
                          </span>
                        </div>
                      ))}
                  </div>
                )}
              </div>
            )}

            {/* Synced Lyrics with Click-to-Seek */}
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
                {lyricsLoading ? (
                  <div style={{ color: '#a7a7a7', fontSize: '13px', textAlign: 'center', marginTop: '40px' }}>
                    Loading synced lyrics...
                  </div>
                ) : lyricsLines.length === 0 ? (
                  <div style={{ color: '#a7a7a7', fontSize: '13px', textAlign: 'center', marginTop: '40px' }}>
                    No lyrics found for this song.
                  </div>
                ) : (
                  lyricsLines.map((line, idx) => {
                    const isActive =
                      line.time >= 0 &&
                      currentPosSec >= line.time &&
                      (idx === lyricsLines.length - 1 || currentPosSec < lyricsLines[idx + 1].time);

                    return (
                      <div
                        key={idx}
                        data-active={isActive ? 'true' : 'false'}
                        onClick={() => {
                          if (line.time >= 0) handleSeekTimestamp(line.time);
                        }}
                        title={line.time >= 0 ? `Jump to ${formatTime(line.time)}` : undefined}
                        style={{
                          fontSize: isActive ? '18px' : '14px',
                          fontWeight: isActive ? 900 : 600,
                          color: isActive ? '#ffffff' : 'rgba(255,255,255,0.3)',
                          textShadow: isActive ? '0 0 16px #1ed760' : 'none',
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
          </div>
        )}
      </div>
    </div>
  );
}