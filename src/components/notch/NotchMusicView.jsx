import React, { useState, useRef } from 'react';
import { RewindIcon, ForwardIcon, PlayIcon, PauseIcon, ChatLyricsIcon, MusicIcon } from './NotchIcons';

const WAVE_HEIGHTS = [
  4, 4, 6, 8, 12, 10, 14, 10, 18, 12, 15, 9, 13, 19, 14, 11,
  8, 13, 17, 12, 9, 16, 20, 14, 18, 11, 15, 19, 12, 16, 10, 14,
  18, 12, 9, 15, 19, 13, 11, 16, 14, 10, 17, 13, 8, 12, 16, 11,
  9, 14, 17, 12, 10, 13, 9, 6, 8, 6, 5, 4, 5, 4, 4, 4
];

function formatTime(sec) {
  if (!sec || isNaN(sec) || sec < 0) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

export default function NotchMusicView({ media, onControl, onSeek, onOpenDeck, accentTint, batterySaver = false }) {
  const [dragPct, setDragPct] = useState(null);
  const waveRef = useRef(null);

  const isPlaying = Boolean(media?.isPlaying || media?.status === 'Playing');
  const duration = media?.duration && media.duration > 0 ? media.duration : 210;
  const livePos = media?.position || 0;
  const displayPos = dragPct !== null ? Math.round((dragPct / 100) * duration) : livePos;
  const progressPct = dragPct !== null ? dragPct : Math.min(100, Math.max(0, (livePos / duration) * 100));
  const remainingSec = Math.max(0, duration - displayPos);
  const coverSrc = media?.albumCover || 'https://images.unsplash.com/photo-1508700115892-45ecd05ae2ad?w=200';

  const calcPercentFromPointer = (clientX) => {
    if (!waveRef.current) return 0;
    const rect = waveRef.current.getBoundingClientRect();
    return Math.min(100, Math.max(0, ((clientX - rect.left) / rect.width) * 100));
  };

  const handleWavePointerDown = (e) => {
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragPct(calcPercentFromPointer(e.clientX));
  };

  const handleWavePointerMove = (e) => {
    if (dragPct === null) return;
    setDragPct(calcPercentFromPointer(e.clientX));
  };

  const handleWavePointerUp = (e) => {
    if (dragPct === null) return;
    const pct = calcPercentFromPointer(e.clientX);
    setDragPct(null);
    onSeek?.(Math.round((pct / 100) * duration));
  };

  const barFillColor = accentTint || '#e0ccb8';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', justifyContent: 'space-between' }}>
      <style>{`
        @keyframes notchWavePulse {
          0%, 100% { transform: scaleY(0.84); }
          50% { transform: scaleY(1.16); }
        }
        .notch-touch-btn {
          transition: transform 0.12s ease, opacity 0.12s ease;
          touch-action: manipulation;
        }
        .notch-touch-btn:active {
          transform: scale(0.88);
          opacity: 0.75;
        }
      `}</style>

      {/* Main Row: Squircle Art + Title/Artist + Solid White Transport */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginTop: '2px' }}>
        <div
          onClick={onOpenDeck}
          className="notch-touch-btn"
          style={{
            position: 'relative',
            width: '76px',
            height: '76px',
            flexShrink: 0,
            cursor: 'pointer'
          }}
        >
          <img
            src={coverSrc}
            alt=""
            style={{
              width: '100%',
              height: '100%',
              borderRadius: '16px',
              objectFit: 'cover',
              boxShadow: '0 8px 22px rgba(0, 0, 0, 0.55)'
            }}
          />

          {/* Bottom-Right Overlapping Squircle Note Badge */}
          <div
            style={{
              position: 'absolute',
              bottom: '-6px',
              right: '-6px',
              width: '30px',
              height: '30px',
              borderRadius: '10px',
              backgroundColor: barFillColor,
              border: '3px solid #161311',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 3px 10px rgba(0, 0, 0, 0.7)'
            }}
          >
            <MusicIcon size={14} color="#161311" />
          </div>
        </div>

        {/* Title & Artist */}
        <div style={{ flex: 1, minWidth: 0, paddingLeft: '4px' }}>
          <div
            onClick={onOpenDeck}
            style={{
              fontSize: '20px',
              fontWeight: 800,
              color: '#ffffff',
              letterSpacing: '-0.025em',
              lineHeight: 1.2,
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              cursor: 'pointer'
            }}
          >
            {media?.title || 'Nothing Playing'}
          </div>
          <div
            style={{
              fontSize: '14px',
              fontWeight: 500,
              color: 'rgba(255, 255, 255, 0.68)',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              marginTop: '3px'
            }}
          >
            {media?.artist || 'Ready for playback'}
          </div>
        </div>

        {/* Touch-Sized Transport Controls */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexShrink: 0 }}>
          <button
            className="notch-touch-btn"
            onClick={() => onControl?.('prev')}
            style={{
              width: '40px',
              height: '40px',
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            <RewindIcon size={20} color="#ffffff" />
          </button>

          <button
            className="notch-touch-btn"
            onClick={() => onControl?.('play-pause')}
            style={{
              width: '44px',
              height: '44px',
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            {isPlaying ? <PauseIcon size={24} color="#ffffff" /> : <PlayIcon size={22} color="#ffffff" />}
          </button>

          <button
            className="notch-touch-btn"
            onClick={() => onControl?.('next')}
            style={{
              width: '40px',
              height: '40px',
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            <ForwardIcon size={20} color="#ffffff" />
          </button>
        </div>
      </div>

      {/* Touch-Draggable Dotted/Pill Audio Waveform Scrubber */}
      <div
        ref={waveRef}
        onPointerDown={handleWavePointerDown}
        onPointerMove={handleWavePointerMove}
        onPointerUp={handleWavePointerUp}
        onPointerCancel={handleWavePointerUp}
        style={{
          width: '100%',
          height: '32px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          cursor: 'pointer',
          touchAction: 'none',
          padding: '4px 0',
          boxSizing: 'border-box'
        }}
      >
        {WAVE_HEIGHTS.map((h, idx) => {
          const barPct = (idx / (WAVE_HEIGHTS.length - 1)) * 100;
          const isFilled = barPct <= progressPct;
          const isHead = Math.abs(barPct - progressPct) < 1.8;

          return (
            <div
              key={idx}
              style={{
                width: '3px',
                height: `${isHead && dragPct !== null ? Math.min(24, h + 5) : h}px`,
                borderRadius: '999px',
                backgroundColor: isFilled ? barFillColor : 'rgba(255, 255, 255, 0.24)',
                animation: !batterySaver && isPlaying && isFilled && h > 8 ? `notchWavePulse ${0.85 + (idx % 5) * 0.14}s ease-in-out infinite` : 'none',
                transition: 'background-color 0.15s ease'
              }}
            />
          );
        })}
      </div>

      {/* Footer: Elapsed Time | Lyrics Chat Button | Remaining Time */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          fontSize: '13px',
          fontWeight: 700,
          fontVariantNumeric: 'tabular-nums',
          color: 'rgba(255, 255, 255, 0.65)',
          paddingBottom: '2px'
        }}
      >
        <span>{formatTime(displayPos)}</span>

        <button
          className="notch-touch-btn"
          onClick={onOpenDeck}
          title="Open Lyrics & Deck"
          style={{
            background: 'none',
            border: 'none',
            color: 'rgba(255, 255, 255, 0.78)',
            cursor: 'pointer',
            padding: '4px 12px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}
        >
          <ChatLyricsIcon size={17} />
        </button>

        <span>-{formatTime(remainingSec)}</span>
      </div>
    </div>
  );
}