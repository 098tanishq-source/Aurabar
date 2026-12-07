import React, { useState, useEffect, useRef, memo } from 'react';
import AnimatedAnalogClock from './AnimatedAnalogClock';

// Auto-resolve the real animated weather SVGs bundled in src/weather/animated/
const animatedWeatherSvgs = import.meta.glob('../weather/animated/*.svg', {
  eager: true,
  import: 'default'
});

function resolveWeatherSvg(code, isNight = false) {
  const find = (needle) => {
    for (const p in animatedWeatherSvgs) {
      if (p.toLowerCase().includes(needle)) return animatedWeatherSvgs[p];
    }
    return null;
  };
  if (code >= 95) return find('thunder');
  if (code >= 71 && code <= 77) return find('snowy-3') || find('snowy-1');
  if (code >= 51 && code <= 82) return find('rainy-5') || find('rainy-2');
  if (code >= 1 && code <= 3) return isNight ? find('cloudy-night-2') : find('cloudy-day-2');
  return isNight ? find('night') : find('day');
}

const DEFAULT_PHOTO = 'https://images.unsplash.com/photo-1604200213928-ba3cf4fc8436?w=400';

function getWidgetSurfaceStyle(widget, theme) {
  const opacityRatio = Math.min(1, Math.max(0.12, (widget.opacity ?? 84) / 100));
  const blurPx = widget.blur ?? theme.globalBlur ?? 30;
  const oled = Boolean(theme.oledHighContrast);
  const surface = widget.surface || 'liquid';

  if (surface === 'minimal') {
    return {
      background: 'transparent',
      border: '1px solid transparent',
      boxShadow: 'none',
      backdropFilter: 'none',
      WebkitBackdropFilter: 'none'
    };
  }

  if (surface === 'oled') {
    return {
      background: `rgba(0, 0, 0, ${Math.min(1, opacityRatio + 0.12).toFixed(2)})`,
      border: oled ? '1px solid rgba(255, 255, 255, 0.38)' : '1px solid rgba(255, 255, 255, 0.14)',
      boxShadow: '0 18px 46px rgba(0, 0, 0, 0.92), inset 0 1px 0 rgba(255, 255, 255, 0.1)',
      backdropFilter: `blur(${Math.min(18, blurPx)}px)`,
      WebkitBackdropFilter: `blur(${Math.min(18, blurPx)}px)`
    };
  }

  if (surface === 'dark') {
    return {
      background: `linear-gradient(150deg, rgba(28, 30, 38, ${(0.84 * opacityRatio).toFixed(2)}) 0%, rgba(16, 18, 24, ${(0.88 * opacityRatio).toFixed(2)}) 100%)`,
      border: oled ? '1px solid rgba(255, 255, 255, 0.34)' : '1px solid rgba(255, 255, 255, 0.18)',
      boxShadow: '0 20px 48px rgba(0, 0, 0, 0.68), inset 0 1px 1.2px rgba(255, 255, 255, 0.22)',
      backdropFilter: `blur(${blurPx}px) saturate(200%)`,
      WebkitBackdropFilter: `blur(${blurPx}px) saturate(200%)`
    };
  }

  // Default: Liquid Glass (macOS Tahoe / VisionOS specular frosted rim)
  return {
    background: `linear-gradient(145deg, rgba(255, 255, 255, ${(0.24 * opacityRatio).toFixed(2)}) 0%, rgba(255, 255, 255, ${(0.1 * opacityRatio).toFixed(2)}) 58%, rgba(255, 255, 255, ${(0.15 * opacityRatio).toFixed(2)}) 100%)`,
    border: oled ? '1px solid rgba(255, 255, 255, 0.46)' : '1px solid rgba(255, 255, 255, 0.32)',
    boxShadow: '0 20px 46px rgba(0, 0, 0, 0.38), inset 0 1.5px 1.5px rgba(255, 255, 255, 0.48), inset 0 -1px 1px rgba(255, 255, 255, 0.12)',
    backdropFilter: `blur(${blurPx}px) saturate(195%)`,
    WebkitBackdropFilter: `blur(${blurPx}px) saturate(195%)`
  };
}

function FallbackWeatherGlyph({ code, color = '#ffffff', size = 16 }) {
  if (code >= 51 && code <= 82) {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round">
        <path d="M16 13a4 4 0 0 0-3.8-4 5 5 0 0 0-9.6 1.6A3.5 3.5 0 0 0 4 17h12a3 3 0 0 0 0-6z" />
        <line x1="8" y1="19" x2="7" y2="22" />
        <line x1="13" y1="19" x2="12" y2="22" />
      </svg>
    );
  }
  if (code > 0 && code <= 3) {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <path d="M17.5 19H7a5 5 0 0 1-1-9.9 6 6 0 0 1 11.8-1.6A4.5 4.5 0 0 1 17.5 19z" fill={color} fillOpacity="0.9" />
      </svg>
    );
  }
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round">
      <circle cx="12" cy="12" r="4.5" fill={color} fillOpacity="0.88" />
      <line x1="12" y1="2" x2="12" y2="4.5" />
      <line x1="12" y1="19.5" x2="12" y2="22" />
      <line x1="4.9" y1="4.9" x2="6.7" y2="6.7" />
      <line x1="17.3" y1="17.3" x2="19.1" y2="19.1" />
      <line x1="2" y1="12" x2="4.5" y2="12" />
      <line x1="19.5" y1="12" x2="22" y2="12" />
    </svg>
  );
}

function WeatherIcon({ code = 0, isNight = false, size = 22, color = '#ffffff' }) {
  const svgUrl = resolveWeatherSvg(code, isNight);
  if (svgUrl) {
    return (
      <img
        src={svgUrl}
        alt=""
        style={{
          width: `${size}px`,
          height: `${size}px`,
          objectFit: 'contain',
          pointerEvents: 'none',
          filter: 'drop-shadow(0 2px 6px rgba(0,0,0,0.35))'
        }}
      />
    );
  }
  return <FallbackWeatherGlyph code={code} color={color} size={Math.round(size * 0.72)} />;
}

// ── 1. CLOCK WIDGET (6 Selectable Faces — Includes Digital Sweep + Rainmeter Mond) ──
function DigitalSweepClock({ accent = '#ff3b30', textCol = '#ffffff', clock24h = true, batterySaver = false, surfaceStyle, isMinimalSurface = false }) {
  const [liveNow, setLiveNow] = useState(() => new Date());

  useEffect(() => {
    if (batterySaver) {
      setLiveNow(new Date());
      const id = setInterval(() => setLiveNow(new Date()), 1000);
      return () => clearInterval(id);
    }

    let frameId;
    const tick = () => {
      setLiveNow(new Date());
      frameId = requestAnimationFrame(tick);
    };
    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [batterySaver]);

  const rawHr = liveNow.getHours();
  const displayHr = clock24h ? rawHr : rawHr % 12 || 12;
  const hours = String(displayHr).padStart(2, '0');
  const minutes = String(liveNow.getMinutes()).padStart(2, '0');
  const seconds = liveNow.getSeconds();
  const millis = batterySaver ? 0 : liveNow.getMilliseconds();

  const secExact = seconds + millis / 1000;
  const secAngle = secExact * 6;
  const activeTickIdx = Math.floor((secExact / 60) * 48) % 48;
  const ticks = Array.from({ length: 48 }, (_, i) => i);

  return (
    <div
      style={{
        width: '148px',
        height: '148px',
        borderRadius: 'var(--aura-radius)',
        ...surfaceStyle,
        position: 'relative',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
        overflow: 'hidden'
      }}
    >
      {/* 48-Tick Outer Dial with Sweeping Active Highlight */}
      <div style={{ position: 'absolute', inset: '6px', pointerEvents: 'none', zIndex: 1 }}>
        {ticks.map((t) => {
          const angle = (t / 48) * 360;
          const isQuarter = t % 12 === 0;
          const isActiveTick = t === activeTickIdx;
          const isTrailTick = t === (activeTickIdx + 47) % 48 || t === (activeTickIdx + 46) % 48;
          return (
            <div
              key={t}
              style={{
                position: 'absolute',
                top: 0,
                left: '50%',
                width: isActiveTick ? '2.5px' : isQuarter ? '2px' : '1px',
                height: isActiveTick ? '9px' : isQuarter ? '7px' : '4px',
                borderRadius: '999px',
                backgroundColor: isActiveTick
                  ? accent
                  : isTrailTick
                  ? `${accent}73`
                  : isQuarter
                  ? textCol
                  : `${textCol}45`,
                transformOrigin: '50% 68px',
                transform: `translateX(-50%) rotate(${angle}deg)`
              }}
            />
          );
        })}
      </div>

      {/* Crisp Digital Time Centerpiece */}
      <div
        style={{
          display: 'flex',
          alignItems: 'baseline',
          fontSize: '42px',
          fontWeight: 900,
          color: textCol,
          letterSpacing: '-0.04em',
          fontVariantNumeric: 'tabular-nums',
          textShadow: isMinimalSurface ? '0 3px 14px rgba(0, 0, 0, 0.65)' : '0 2px 10px rgba(0, 0, 0, 0.25)',
          zIndex: 2
        }}
      >
        <span>{hours}</span>
        <span style={{ margin: '0 1px', opacity: batterySaver || seconds % 2 === 0 ? 0.9 : 0.45, transition: 'opacity 0.25s ease' }}>:</span>
        <span>{minutes}</span>
      </div>

      {/* 60 FPS Sweeping Seconds Hand */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          pointerEvents: 'none',
          zIndex: 4,
          transform: `rotate(${secAngle}deg)`
        }}
      >
        <div
          style={{
            position: 'absolute',
            left: '50%',
            top: '13px',
            width: '2px',
            height: '76px',
            backgroundColor: accent,
            borderRadius: '999px',
            transform: 'translateX(-50%)',
            boxShadow: `0 0 6px ${accent}80`
          }}
        />
        <div
          style={{
            position: 'absolute',
            left: '50%',
            top: '11px',
            width: '5px',
            height: '5px',
            borderRadius: '50%',
            backgroundColor: accent,
            transform: 'translateX(-50%)',
            boxShadow: `0 0 8px ${accent}b3`
          }}
        />
      </div>

      {/* Center Pivot Cap */}
      <div
        style={{
          position: 'absolute',
          width: '8px',
          height: '8px',
          borderRadius: '50%',
          backgroundColor: accent,
          border: '2px solid #ffffff',
          boxShadow: '0 1px 4px rgba(0, 0, 0, 0.35)',
          zIndex: 5,
          pointerEvents: 'none'
        }}
      />
    </div>
  );
}

function ClockFaceView({ widget, theme, batterySaver, surfaceStyle }) {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  const rawHr = now.getHours();
  const is24h = widget.clock24h !== false;
  const hr = is24h ? rawHr : rawHr % 12 || 12;
  const hh = String(hr).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  const ss = String(now.getSeconds()).padStart(2, '0');
  const ampm = rawHr >= 12 ? 'PM' : 'AM';
  const accent = widget.accentColor || theme.accentColor || '#ff3b30';
  const textCol = widget.textColor || '#ffffff';
  const dateLabel = now.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
  const styleId = widget.clockStyle || 'classic';

  if (styleId === 'classic') {
    return (
      <DigitalSweepClock
        accent={accent}
        textCol={textCol}
        clock24h={is24h}
        batterySaver={batterySaver}
        surfaceStyle={surfaceStyle}
        isMinimalSurface={widget.surface === 'minimal'}
      />
    );
  }

  // Rainmeter Mond Clock Face
  if (styleId === 'mond') {
    const weekdayUpper = now.toLocaleDateString('en-US', { weekday: 'long' }).toUpperCase();
    const dayNum = now.getDate();
    const monthUpper = now.toLocaleDateString('en-US', { month: 'long' }).toUpperCase();
    const yearNum = now.getFullYear();

    return (
      <div
        style={{
          width: '286px',
          height: '148px',
          borderRadius: 'var(--aura-radius)',
          ...surfaceStyle,
          padding: '14px 18px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '7px',
          textAlign: 'center',
          overflow: 'hidden'
        }}
      >
        <div
          style={{
            fontSize: weekdayUpper.length > 7 ? '24px' : '28px',
            fontWeight: 800,
            color: textCol,
            letterSpacing: '0.26em',
            paddingLeft: '0.26em',
            lineHeight: 1.05,
            whiteSpace: 'nowrap',
            textShadow: '0 4px 18px rgba(0, 0, 0, 0.55)'
          }}
        >
          {weekdayUpper}
        </div>

        <div
          style={{
            fontSize: '11.5px',
            fontWeight: 600,
            color: textCol,
            opacity: 0.84,
            letterSpacing: '0.18em',
            paddingLeft: '0.18em',
            textShadow: '0 2px 10px rgba(0, 0, 0, 0.5)'
          }}
        >
          {dayNum} {monthUpper}, {yearNum}
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            fontSize: '14px',
            fontWeight: 700,
            color: textCol,
            opacity: 0.92,
            letterSpacing: '0.16em',
            fontVariantNumeric: 'tabular-nums',
            textShadow: '0 2px 10px rgba(0, 0, 0, 0.5)'
          }}
        >
          <span style={{ color: accent, fontWeight: 900 }}>—</span>
          <span>
            {hh}
            <span style={{ opacity: batterySaver || now.getSeconds() % 2 === 0 ? 1 : 0.4, transition: 'opacity 0.2s ease' }}>:</span>
            {mm}
            {!is24h ? ` ${ampm}` : ''}
          </span>
          <span style={{ color: accent, fontWeight: 900 }}>—</span>
        </div>
      </div>
    );
  }

  if (styleId === 'sweeping' || styleId === 'minimal') {
    return (
      <div
        style={{
          width: '150px',
          height: '150px',
          borderRadius: 'var(--aura-radius)',
          ...surfaceStyle,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center'
        }}
      >
        <AnimatedAnalogClock
          size={140}
          variant={styleId}
          accentColor={accent}
          textColor={textCol}
          batterySaver={batterySaver}
        />
      </div>
    );
  }

  if (styleId === 'tall') {
    const tallColor = accent === '#ff3b30' ? '#fef08a' : accent;
    return (
      <div
        style={{
          width: '216px',
          height: '152px',
          borderRadius: 'var(--aura-radius)',
          ...surfaceStyle,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '6px 14px'
        }}
      >
        <div
          style={{
            fontSize: '12.5px',
            fontWeight: 700,
            color: tallColor,
            letterSpacing: '0.03em',
            textShadow: '0 2px 12px rgba(0, 0, 0, 0.65)',
            marginBottom: '2px'
          }}
        >
          {dateLabel}
        </div>
        <div style={{ display: 'flex', gap: '4px', marginBottom: '5px' }}>
          {[0, 1, 2, 3, 4].map((s) => (
            <svg key={s} width="9" height="9" viewBox="0 0 24 24" fill="#facc15" style={{ filter: 'drop-shadow(0 1px 4px rgba(0,0,0,0.65))' }}>
              <polygon points="12 2 15.1 8.3 22 9.3 17 14.1 18.2 21 12 17.7 5.8 21 7 14.1 2 9.3 8.9 8.3 12 2" />
            </svg>
          ))}
        </div>
        <div
          style={{
            fontSize: '74px',
            fontWeight: 900,
            lineHeight: 0.82,
            color: tallColor,
            letterSpacing: '-0.05em',
            transform: 'scaleY(1.34) scaleX(0.76)',
            textShadow: '0 8px 26px rgba(0, 0, 0, 0.58)',
            fontVariantNumeric: 'tabular-nums'
          }}
        >
          {hh}
          <span style={{ opacity: batterySaver || now.getSeconds() % 2 === 0 ? 1 : 0.42, transition: 'opacity 0.2s ease' }}>:</span>
          {mm}
        </div>
      </div>
    );
  }

  // Liquid Glass Digital
  return (
    <div
      style={{
        width: '182px',
        height: '148px',
        borderRadius: 'var(--aura-radius)',
        ...surfaceStyle,
        padding: '15px 17px',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between'
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <span style={{ fontSize: '11px', fontWeight: 800, color: textCol, opacity: 0.8, textTransform: 'uppercase', letterSpacing: '0.07em' }}>
          {now.toLocaleDateString('en-US', { weekday: 'short' })}
        </span>
        <span
          style={{
            fontSize: '10px',
            fontWeight: 800,
            color: '#ffffff',
            backgroundColor: accent,
            borderRadius: '999px',
            padding: '2px 8px',
            fontVariantNumeric: 'tabular-nums',
            boxShadow: `0 2px 10px ${accent}66`
          }}
        >
          {ss}s
        </span>
      </div>

      <div
        style={{
          fontSize: '46px',
          fontWeight: 900,
          color: textCol,
          letterSpacing: '-0.04em',
          lineHeight: 1,
          textShadow: '0 4px 16px rgba(0, 0, 0, 0.28)',
          fontVariantNumeric: 'tabular-nums'
        }}
      >
        {hh}:{mm}
      </div>

      <div style={{ fontSize: '11.5px', fontWeight: 600, color: textCol, opacity: 0.72 }}>
        {now.toLocaleDateString('en-US', { month: 'long', day: 'numeric' })}
      </div>
    </div>
  );
}

// ── 2. STUDY / FOCUS TIMER WIDGET ──
function StudyTimerCard({ widget, theme, surfaceStyle }) {
  const [presetMin, setPresetMin] = useState(25);
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => {
      setSecondsLeft((prev) => (prev <= 1 ? (setRunning(false), 0) : prev - 1));
    }, 1000);
    return () => clearInterval(id);
  }, [running]);

  const accent = widget.accentColor || theme.accentColor || '#f47292';
  const textCol = widget.textColor || '#ffffff';
  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const ss = String(secondsLeft % 60).padStart(2, '0');

  return (
    <div
      style={{
        width: '164px',
        height: '148px',
        borderRadius: 'var(--aura-radius)',
        ...surfaceStyle,
        padding: '13px 14px',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between'
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <span style={{ fontSize: '12.5px', fontWeight: 700, color: textCol, opacity: 0.88 }}>Study</span>
        <div style={{ display: 'flex', gap: '3px' }}>
          {[15, 25, 45].map((m) => (
            <button
              key={m}
              className="aura-no-drag"
              onClick={(e) => {
                e.stopPropagation();
                setPresetMin(m);
                setSecondsLeft(m * 60);
                setRunning(false);
              }}
              style={{
                border: 'none',
                borderRadius: '6px',
                padding: '2px 5px',
                fontSize: '9px',
                fontWeight: 800,
                cursor: 'pointer',
                backgroundColor: presetMin === m ? accent : 'rgba(255, 255, 255, 0.16)',
                color: '#ffffff'
              }}
            >
              {m}m
            </button>
          ))}
        </div>
      </div>

      <div
        style={{
          fontSize: '35px',
          fontWeight: 900,
          color: textCol,
          letterSpacing: '-0.03em',
          lineHeight: 1.05,
          textShadow: '0 3px 14px rgba(0, 0, 0, 0.25)',
          fontVariantNumeric: 'tabular-nums'
        }}
      >
        {mm}:{ss}
      </div>

      <div style={{ display: 'flex', gap: '6px' }}>
        <button
          className="aura-no-drag"
          onClick={(e) => {
            e.stopPropagation();
            if (secondsLeft === 0) setSecondsLeft(presetMin * 60);
            setRunning((r) => !r);
          }}
          style={{
            flex: 1,
            height: '33px',
            borderRadius: '999px',
            border: '1px solid rgba(255, 255, 255, 0.28)',
            backgroundColor: running ? accent : 'rgba(255, 255, 255, 0.22)',
            color: '#ffffff',
            fontSize: '12.5px',
            fontWeight: 700,
            cursor: 'pointer',
            boxShadow: 'inset 0 1px 0 rgba(255, 255, 255, 0.3)',
            transition: 'background-color 0.2s ease'
          }}
        >
          {running ? 'Pause' : 'Start'}
        </button>
        <button
          className="aura-no-drag"
          onClick={(e) => {
            e.stopPropagation();
            setRunning(false);
            setSecondsLeft(presetMin * 60);
          }}
          title="Reset Timer"
          style={{
            width: '33px',
            height: '33px',
            borderRadius: '50%',
            border: '1px solid rgba(255, 255, 255, 0.2)',
            backgroundColor: 'rgba(255, 255, 255, 0.14)',
            color: textCol,
            fontSize: '13px',
            fontWeight: 800,
            cursor: 'pointer'
          }}
        >
          ↺
        </button>
      </div>
    </div>
  );
}

// ── 3. 4-RING TELEMETRY WIDGET ──
function RingGlyph({ kind, color = '#ffffff' }) {
  if (kind === 'cpu') {
    return (
      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="4" width="18" height="12" rx="2" />
        <line x1="2" y1="20" x2="22" y2="20" />
      </svg>
    );
  }
  if (kind === 'gpu') {
    return (
      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
        <rect x="6" y="6" width="12" height="12" rx="2" />
        <line x1="9" y1="1" x2="9" y2="4" /><line x1="15" y1="1" x2="15" y2="4" />
        <line x1="9" y1="20" x2="9" y2="23" /><line x1="15" y1="20" x2="15" y2="23" />
        <line x1="1" y1="9" x2="4" y2="9" /><line x1="1" y1="15" x2="4" y2="15" />
        <line x1="20" y1="9" x2="23" y2="9" /><line x1="20" y1="15" x2="23" y2="15" />
      </svg>
    );
  }
  if (kind === 'ram') {
    return (
      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
        <rect x="2" y="7" width="20" height="10" rx="2" />
        <line x1="7" y1="11" x2="7" y2="13" /><line x1="12" y1="11" x2="12" y2="13" /><line x1="17" y1="11" x2="17" y2="13" />
      </svg>
    );
  }
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
      <rect x="2" y="7" width="17" height="10" rx="2" />
      <line x1="22" y1="11" x2="22" y2="13" />
    </svg>
  );
}

function TelemetryRingsCard({ widget, theme, telemetry, surfaceStyle }) {
  const accent = widget.accentColor || theme.accentColor || '#ffffff';
  const textCol = widget.textColor || '#ffffff';
  const hasBat = typeof telemetry?.batteryPercent === 'number';

  const rings = [
    { kind: 'cpu', label: 'CPU', val: telemetry?.cpu ?? 18, display: `${telemetry?.cpu ?? 18}%`, color: accent },
    { kind: 'gpu', label: 'GPU', val: telemetry?.gpu ?? 22, display: `${telemetry?.gpu ?? 22}%`, color: '#38bdf8' },
    { kind: 'ram', label: 'RAM', val: telemetry?.ramPercent ?? 58, display: `${telemetry?.ramPercent ?? 58}%`, color: '#facc15' },
    {
      kind: 'bat',
      label: hasBat ? 'BAT' : 'TMP',
      val: hasBat ? telemetry.batteryPercent : Math.min(100, telemetry?.cpuTemp ?? 42),
      display: hasBat ? `${telemetry.batteryPercent}%` : `${telemetry?.cpuTemp ?? 42}°`,
      color: '#30d158'
    }
  ];

  const r = 21;
  const circ = 2 * Math.PI * r;

  return (
    <div
      style={{
        width: '154px',
        height: '148px',
        borderRadius: 'var(--aura-radius)',
        ...surfaceStyle,
        padding: '10px',
        display: 'grid',
        gridTemplateColumns: '1fr 1fr',
        gridTemplateRows: '1fr 1fr',
        gap: '6px',
        placeItems: 'center'
      }}
    >
      {rings.map((ring) => {
        const pct = Math.min(100, Math.max(0, Number(ring.val) || 0));
        return (
          <div key={ring.label} style={{ position: 'relative', width: '56px', height: '56px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <svg width="56" height="56" viewBox="0 0 56 56" style={{ transform: 'rotate(-90deg)' }}>
              <circle cx="28" cy="28" r={r} fill="none" stroke="rgba(255, 255, 255, 0.18)" strokeWidth="4.4" />
              <circle
                cx="28"
                cy="28"
                r={r}
                fill="none"
                stroke={ring.color}
                strokeWidth="4.4"
                strokeLinecap="round"
                strokeDasharray={circ}
                strokeDashoffset={circ * (1 - pct / 100)}
                style={{ transition: 'stroke-dashoffset 0.55s cubic-bezier(0.22, 1, 0.36, 1)' }}
              />
            </svg>
            <div style={{ position: 'absolute', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1px' }}>
              <RingGlyph kind={ring.kind} color={textCol} />
              <span style={{ fontSize: '9px', fontWeight: 800, color: textCol, fontVariantNumeric: 'tabular-nums', lineHeight: 1 }}>
                {ring.display}
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ── 4. TWO-COLUMN SCHEDULE / AGENDA WIDGET ──
function ScheduleAgendaCard({ widget, theme, surfaceStyle }) {
  const [items, setItems] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('aurabar_schedule_items_v1') || 'null');
      if (Array.isArray(saved)) return saved;
    } catch {}
    return [
      { id: 1, day: 'today', time: '06:00 PM', title: 'Physics Practice', done: false },
      { id: 2, day: 'today', time: '08:30 PM', title: 'AuraBar Polish', done: false },
      { id: 3, day: 'tomorrow', time: '07:00 AM', title: 'Boxing Drills', done: false }
    ];
  });
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState('');

  const persist = (next) => {
    setItems(next);
    try { localStorage.setItem('aurabar_schedule_items_v1', JSON.stringify(next)); } catch {}
  };

  const accent = widget.accentColor || theme.accentColor || '#f47292';
  const textCol = widget.textColor || '#ffffff';
  const today = new Date();
  const todayItems = items.filter((i) => i.day === 'today');
  const tomorrowItems = items.filter((i) => i.day === 'tomorrow');

  return (
    <div
      style={{
        width: '276px',
        height: '148px',
        borderRadius: 'var(--aura-radius)',
        ...surfaceStyle,
        padding: '12px 14px',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        color: textCol
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: '6px' }}>
          <span style={{ fontSize: '9.5px', fontWeight: 800, color: accent, letterSpacing: '0.07em' }}>
            {today.toLocaleDateString('en-US', { weekday: 'long' }).toUpperCase()}
          </span>
          <span style={{ fontSize: '16px', fontWeight: 900, lineHeight: 1 }}>{today.getDate()}</span>
        </div>
        <button
          className="aura-no-drag"
          onClick={(e) => { e.stopPropagation(); setAdding((v) => !v); }}
          style={{
            width: '22px',
            height: '22px',
            borderRadius: '50%',
            border: 'none',
            backgroundColor: 'rgba(255, 255, 255, 0.16)',
            color: textCol,
            fontSize: '14px',
            fontWeight: 700,
            cursor: 'pointer',
            lineHeight: 1
          }}
        >
          {adding ? '×' : '+'}
        </button>
      </div>

      {adding ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!draft.trim()) return;
            persist([{ id: Date.now(), day: 'today', time: 'Today', title: draft.trim(), done: false }, ...items].slice(0, 8));
            setDraft('');
            setAdding(false);
          }}
          style={{ display: 'flex', gap: '6px', margin: 'auto 0' }}
        >
          <input
            autoFocus
            value={draft}
            onClick={(e) => e.stopPropagation()}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Add event or task..."
            className="aura-no-drag"
            style={{
              flex: 1,
              height: '32px',
              borderRadius: '10px',
              border: '1px solid rgba(255,255,255,0.22)',
              backgroundColor: 'rgba(0,0,0,0.28)',
              color: '#fff',
              padding: '0 10px',
              fontSize: '11.5px',
              outline: 'none'
            }}
          />
          <button
            type="submit"
            className="aura-no-drag"
            style={{ height: '32px', padding: '0 12px', borderRadius: '10px', border: 'none', backgroundColor: accent, color: '#fff', fontSize: '11px', fontWeight: 800, cursor: 'pointer' }}
          >
            Add
          </button>
        </form>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', flex: 1, marginTop: '6px', minHeight: 0 }}>
          <div className="aura-scroll" style={{ overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '5px' }}>
            {todayItems.length === 0 ? (
              <span style={{ fontSize: '10px', opacity: 0.55 }}>Free today</span>
            ) : todayItems.map((ev) => (
              <div
                key={ev.id}
                onClick={(e) => { e.stopPropagation(); persist(items.map((x) => (x.id === ev.id ? { ...x, done: !x.done } : x))); }}
                style={{
                  borderLeft: `2.5px solid ${ev.done ? '#30d158' : accent}`,
                  backgroundColor: 'rgba(255,255,255,0.1)',
                  borderRadius: '0 8px 8px 0',
                  padding: '4px 6px',
                  cursor: 'pointer',
                  opacity: ev.done ? 0.55 : 1
                }}
              >
                <div style={{ fontSize: '10.5px', fontWeight: 700, textDecoration: ev.done ? 'line-through' : 'none', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {ev.title}
                </div>
                <div style={{ fontSize: '8.5px', opacity: 0.65 }}>{ev.time}</div>
              </div>
            ))}
          </div>

          <div className="aura-scroll" style={{ overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '5px', borderLeft: '1px solid rgba(255,255,255,0.14)', paddingLeft: '8px' }}>
            <span style={{ fontSize: '8.5px', fontWeight: 800, opacity: 0.6, letterSpacing: '0.06em' }}>TOMORROW</span>
            {tomorrowItems.length === 0 ? (
              <span style={{ fontSize: '10px', opacity: 0.5 }}>No events</span>
            ) : tomorrowItems.map((ev) => (
              <div
                key={ev.id}
                onClick={(e) => { e.stopPropagation(); persist(items.filter((x) => x.id !== ev.id)); }}
                title="Tap to remove"
                style={{
                  borderLeft: '2.5px solid rgba(255,255,255,0.55)',
                  backgroundColor: 'rgba(255,255,255,0.08)',
                  borderRadius: '0 8px 8px 0',
                  padding: '4px 6px',
                  cursor: 'pointer'
                }}
              >
                <div style={{ fontSize: '10.5px', fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{ev.title}</div>
                <div style={{ fontSize: '8.5px', opacity: 0.65 }}>{ev.time}</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ── MAIN WIDGET WRAPPER WITH DIRECT TOUCH DRAG, LONG-PRESS & EDIT CHROME ──
const HomeWidget = memo(function HomeWidget({
  widget,
  theme,
  batterySaver,
  editMode,
  settingsOpen,
  isSelected,
  isDragging,
  media,
  telemetry,
  calendarInfo,
  weather,
  onRefreshWeather,
  onControl,
  onOpenDeck,
  onSelect,
  onEnterEditMode,
  onRemove,
  onCyclePreset,
  onDragStart,
  onPhotoUpload
}) {
  const longPressTimer = useRef(null);
  const fileInputRef = useRef(null);
  const surfaceStyle = getWidgetSurfaceStyle(widget, theme);
  const scale = (widget.scale ?? 100) / 100;
  const textCol = widget.textColor || '#ffffff';
  const accent = widget.accentColor || theme.accentColor || '#f47292';

  const now = new Date();
  const isNightNow = now.getHours() < 6 || now.getHours() >= 19;
  const year = calendarInfo?.year || String(now.getFullYear());
  const monthShort = now.toLocaleString('en-US', { month: 'short' });
  const monthFull = (calendarInfo?.monthFull || now.toLocaleString('en-US', { month: 'long' })).toUpperCase();
  const dayFull = now.toLocaleString('en-US', { weekday: 'long' }).toUpperCase();
  const dayNum = calendarInfo?.dayNum ? Number(calendarInfo.dayNum) : now.getDate();

  const firstDay = new Date(year, now.getMonth(), 1).getDay();
  const daysInMonth = new Date(year, now.getMonth() + 1, 0).getDate();
  const calCells = [];
  for (let i = 0; i < firstDay; i++) calCells.push(null);
  for (let d = 1; d <= daysInMonth; d++) calCells.push(d);

  const isPlaying = media?.status === 'Playing' || Boolean(media?.isPlaying);
  const appIdLower = (media?.appId || '').toLowerCase();
  const isYTMusic = media?.source === 'ytmusic' || appIdLower.includes('brave') || appIdLower.includes('chrome') || appIdLower.includes('edge');
  const songTitle = media?.title || 'Nothing Playing';
  const artistName = media?.artist || (isYTMusic ? 'YouTube Music' : 'Spotify');
  const coverUrl = media?.albumCover || 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=300';

  const clearLongPress = () => {
    if (longPressTimer.current) {
      clearTimeout(longPressTimer.current);
      longPressTimer.current = null;
    }
  };

  const handlePointerDown = (e) => {
    e.stopPropagation();
    if (editMode) {
      onSelect?.(widget.id);
      onDragStart?.(e, widget);
      return;
    }
    if (settingsOpen) {
      onSelect?.(widget.id);
      return;
    }
    longPressTimer.current = setTimeout(() => {
      onEnterEditMode?.(widget.id);
    }, 440);
  };

  const renderBody = () => {
    switch (widget.type) {
      case 'clock':
        return <ClockFaceView widget={widget} theme={theme} batterySaver={batterySaver} surfaceStyle={surfaceStyle} />;

      case 'weather':
        return (
          <div
            onClick={(e) => {
              if (!editMode) {
                e.stopPropagation();
                onRefreshWeather?.();
              }
            }}
            title={weather?.isOffline ? 'Offline — showing cached forecast (tap to retry)' : 'Live Open-Meteo forecast (tap to refresh)'}
            style={{
              width: '308px',
              height: '148px',
              borderRadius: 'var(--aura-radius)',
              ...surfaceStyle,
              padding: '13px 17px',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              color: textCol,
              cursor: editMode ? 'grab' : 'pointer'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '11.5px', fontWeight: 600, opacity: 0.9 }}>
                  <span>{weather?.city || 'Delhi'} ↗</span>
                  {weather?.isOffline && (
                    <span style={{ fontSize: '8.5px', fontWeight: 800, padding: '1px 6px', borderRadius: '999px', backgroundColor: 'rgba(250, 204, 21, 0.22)', color: '#fde047' }}>
                      CACHED
                    </span>
                  )}
                </div>
                <div style={{ fontSize: '36px', fontWeight: 700, lineHeight: 1, letterSpacing: '-0.03em', marginTop: '2px' }}>
                  {weather?.temp ?? 23}°
                </div>
              </div>
              <div style={{ textAlign: 'right', display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <WeatherIcon code={weather?.code ?? 0} isNight={weather?.isNight ?? isNightNow} size={24} color={textCol} />
                  <span style={{ fontSize: '11.5px', fontWeight: 600 }}>{weather?.label ?? 'Clear'}</span>
                </div>
                <span style={{ fontSize: '10px', opacity: 0.74, marginTop: '1px' }}>
                  L:{weather?.low ?? 17}°  H:{weather?.high ?? 28}°
                </span>
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px solid rgba(255, 255, 255, 0.16)', paddingTop: '5px' }}>
              {(weather?.hourly || []).map((slot, idx) => (
                <div key={idx} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '2px' }}>
                  <span style={{ fontSize: '8.8px', fontWeight: 600, opacity: 0.78 }}>{slot.time}</span>
                  <WeatherIcon code={slot.code} isNight={slot.isNight} size={18} color={textCol} />
                  <span style={{ fontSize: '10px', fontWeight: 700 }}>{slot.temp}°</span>
                </div>
              ))}
            </div>
          </div>
        );

      case 'calendar':
        return (
          <div
            style={{
              width: '314px',
              height: '148px',
              borderRadius: 'var(--aura-radius)',
              ...surfaceStyle,
              padding: '13px 17px',
              display: 'flex',
              gap: '14px',
              color: textCol
            }}
          >
            <div style={{ width: '38%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', borderRight: '1px solid rgba(255, 255, 255, 0.16)', paddingRight: '10px' }}>
              <div>
                <span style={{ fontSize: '10px', fontWeight: 800, color: accent, letterSpacing: '0.07em' }}>{dayFull}</span>
                <div style={{ fontSize: '44px', fontWeight: 900, lineHeight: 1.04, letterSpacing: '-0.04em' }}>{dayNum}</div>
              </div>
              <span style={{ fontSize: '10px', opacity: 0.68, fontWeight: 600 }}>Today</span>
            </div>

            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
              <span style={{ fontSize: '10px', fontWeight: 800, color: accent, letterSpacing: '0.08em' }}>{monthFull}</span>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', textAlign: 'center', fontSize: '8.5px', fontWeight: 700, opacity: 0.62 }}>
                {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => <span key={i}>{d}</span>)}
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '1px', textAlign: 'center', fontSize: '9.5px' }}>
                {calCells.slice(0, 35).map((d, idx) => {
                  const isToday = d === dayNum;
                  return (
                    <div
                      key={idx}
                      style={{
                        height: '16px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: isToday ? '#ffffff' : d ? textCol : 'transparent',
                        opacity: isToday ? 1 : 0.88,
                        backgroundColor: isToday ? accent : 'transparent',
                        borderRadius: '50%',
                        fontWeight: isToday ? 900 : 500,
                        boxShadow: isToday ? `0 0 10px ${accent}99` : 'none'
                      }}
                    >
                      {d || ''}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        );

      case 'telemetry':
        return <TelemetryRingsCard widget={widget} theme={theme} telemetry={telemetry} surfaceStyle={surfaceStyle} />;

      case 'study':
        return <StudyTimerCard widget={widget} theme={theme} surfaceStyle={surfaceStyle} />;

      case 'agenda':
        return <ScheduleAgendaCard widget={widget} theme={theme} surfaceStyle={surfaceStyle} />;

      case 'photo':
        return (
          <div
            onClick={(e) => {
              if (!editMode) {
                e.stopPropagation();
                fileInputRef.current?.click();
              }
            }}
            title="Tap to change photo"
            style={{
              width: '148px',
              height: '148px',
              borderRadius: 'var(--aura-radius)',
              ...surfaceStyle,
              overflow: 'hidden',
              position: 'relative',
              cursor: editMode ? 'grab' : 'pointer'
            }}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              style={{ display: 'none' }}
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) onPhotoUpload?.(widget.id, f);
              }}
            />
            <img src={widget.photoUrl || DEFAULT_PHOTO} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', pointerEvents: 'none' }} />
            {widget.showDateBadge !== false && (
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  background: 'linear-gradient(180deg, rgba(0,0,0,0.58) 0%, rgba(0,0,0,0.04) 55%, rgba(0,0,0,0.6) 100%)',
                  padding: '13px',
                  display: 'flex',
                  flexDirection: 'column'
                }}
              >
                <span style={{ fontSize: '14px', fontWeight: 900, color: '#4ade80', lineHeight: 1.1, textShadow: '0 2px 8px rgba(0,0,0,0.9)' }}>{dayFull}</span>
                <span style={{ fontSize: '12px', fontWeight: 800, color: '#facc15', marginTop: '2px', textShadow: '0 2px 8px rgba(0,0,0,0.9)' }}>{monthShort} {dayNum}</span>
              </div>
            )}
          </div>
        );

      case 'media':
        return (
          <div
            onClick={() => !editMode && onOpenDeck?.()}
            style={{
              width: '314px',
              height: '148px',
              borderRadius: 'var(--aura-radius)',
              ...surfaceStyle,
              padding: '15px',
              display: 'flex',
              alignItems: 'center',
              gap: '14px',
              cursor: editMode ? 'grab' : 'pointer',
              color: textCol
            }}
          >
            <div style={{ width: '96px', height: '96px', borderRadius: '18px', overflow: 'hidden', flexShrink: 0, backgroundColor: '#1e293b', boxShadow: '0 10px 22px rgba(0,0,0,0.38)' }}>
              <img src={coverUrl} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', pointerEvents: 'none' }} />
            </div>

            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '5px', marginBottom: '3px' }}>
                <span style={{ width: '6px', height: '6px', borderRadius: '50%', backgroundColor: isYTMusic ? '#ff0033' : '#1db954', boxShadow: isPlaying ? `0 0 6px ${isYTMusic ? '#ff0033' : '#1db954'}` : 'none' }} />
                <span style={{ fontSize: '9px', fontWeight: 800, letterSpacing: '0.06em', textTransform: 'uppercase', color: isYTMusic ? '#ff4d6d' : '#4ade80' }}>
                  {isYTMusic ? 'YT Music' : 'Spotify'}
                </span>
              </div>
              <div style={{ fontSize: '12px', fontWeight: 600, opacity: 0.78, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {songTitle}
              </div>
              <div style={{ fontSize: '16.5px', fontWeight: 900, marginTop: '2px', letterSpacing: '-0.02em', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {artistName}
              </div>
              <button
                className="aura-no-drag"
                onClick={(e) => {
                  e.stopPropagation();
                  if (!editMode) onControl?.('play-pause');
                }}
                style={{
                  marginTop: '9px',
                  padding: '5px 13px',
                  backgroundColor: accent,
                  border: 'none',
                  borderRadius: '999px',
                  color: '#ffffff',
                  fontSize: '10.5px',
                  fontWeight: 800,
                  cursor: 'pointer',
                  boxShadow: `0 4px 14px ${accent}55`
                }}
              >
                {isPlaying ? 'PAUSE ⏸' : 'PLAY ▶'}
              </button>
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  // Lift selected bottom-row widgets cleanly above SettingsDock during live preview
  const displayY = settingsOpen && isSelected && !isDragging
    ? Math.min(widget.y, Math.max(46, Math.round(288 - 152 * scale)))
    : widget.y;

  return (
    <div
      className="aura-no-drag"
      onPointerDown={handlePointerDown}
      onPointerUp={clearLongPress}
      onPointerCancel={clearLongPress}
      onPointerLeave={clearLongPress}
      style={{
        position: 'absolute',
        left: 0,
        top: 0,
        transform: `translate3d(${widget.x}px, ${displayY}px, 0) scale(${isDragging ? scale * 1.035 : scale})`,
        transformOrigin: 'top left',
        zIndex: isDragging ? 92 : isSelected && settingsOpen ? 90 : isSelected ? 56 : editMode ? 45 : 12,
        touchAction: editMode ? 'none' : 'manipulation',
        cursor: editMode ? (isDragging ? 'grabbing' : 'grab') : 'default',
        transition: isDragging || batterySaver ? 'none' : 'transform 0.24s cubic-bezier(0.22, 1, 0.36, 1)',
        filter: isDragging ? 'drop-shadow(0 26px 38px rgba(0, 0, 0, 0.72))' : 'none',
        willChange: 'transform'
      }}
    >
      {editMode && (
        <div
          style={{
            position: 'absolute',
            top: '-12px',
            left: '-10px',
            right: '-10px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            zIndex: 60,
            pointerEvents: 'none'
          }}
        >
          <button
            className="aura-no-drag"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              onRemove?.(widget.id);
            }}
            title="Remove Widget"
            style={{
              pointerEvents: 'auto',
              width: '28px',
              height: '28px',
              borderRadius: '50%',
              border: '1px solid rgba(255, 255, 255, 0.45)',
              backgroundColor: '#ef4444',
              color: '#ffffff',
              fontSize: '15px',
              fontWeight: 900,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 4px 12px rgba(0, 0, 0, 0.65)'
            }}
          >
            ×
          </button>

          <button
            className="aura-no-drag"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              onCyclePreset?.(widget.id);
            }}
            title="Cycle S / M / L Size"
            style={{
              pointerEvents: 'auto',
              height: '26px',
              padding: '0 10px',
              borderRadius: '999px',
              border: '1px solid rgba(255, 255, 255, 0.38)',
              backgroundColor: isSelected ? accent : 'rgba(15, 23, 42, 0.92)',
              color: '#ffffff',
              fontSize: '10.5px',
              fontWeight: 800,
              cursor: 'pointer',
              boxShadow: '0 4px 12px rgba(0, 0, 0, 0.65)'
            }}
          >
            {widget.sizePreset || 'M'} • {widget.scale ?? 100}%
          </button>
        </div>
      )}

      <div
        style={{
          borderRadius: 'var(--aura-radius)',
          outline: editMode ? `2px ${isSelected ? 'solid' : 'dashed'} ${isSelected ? accent : 'rgba(255, 255, 255, 0.68)'}` : 'none',
          outlineOffset: '3px',
          transition: 'outline-color 0.2s ease'
        }}
      >
        {renderBody()}
      </div>
    </div>
  );
});

export default HomeWidget;