import React, { useState, useEffect } from 'react';

export default function AnimatedAnalogClock({
  size = 142,
  variant = 'sweeping', // 'sweeping' | 'minimal'
  accentColor = '#ff3b30',
  textColor = '#ffffff',
  batterySaver = false
}) {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    if (batterySaver) {
      setNow(new Date());
      const id = setInterval(() => setNow(new Date()), 1000);
      return () => clearInterval(id);
    }

    let rafId;
    const tick = () => {
      setNow(new Date());
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [batterySaver]);

  const ms = batterySaver ? 0 : now.getMilliseconds();
  const sec = now.getSeconds() + ms / 1000;
  const min = now.getMinutes() + sec / 60;
  const hr = (now.getHours() % 12) + min / 60;

  const secDeg = sec * 6;
  const minDeg = min * 6;
  const hrDeg = hr * 30;
  const isMinimal = variant === 'minimal';

  return (
    <div
      style={{
        width: `${size}px`,
        height: `${size}px`,
        position: 'relative',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
        userSelect: 'none'
      }}
    >
      <svg width={size} height={size} viewBox="0 0 100 100" style={{ overflow: 'visible' }}>
        <defs>
          <filter id="auraHandShadow" x="-20%" y="-20%" width="140%" height="140%">
            <feDropShadow dx="0" dy="1" stdDeviation="1.1" floodColor="#000000" floodOpacity="0.45" />
          </filter>
        </defs>

        {/* Outer Hairline Ring for Minimal Watch */}
        {isMinimal && (
          <circle
            cx="50"
            cy="50"
            r="44.5"
            fill="none"
            stroke={textColor}
            strokeOpacity="0.18"
            strokeWidth="0.9"
          />
        )}

        {/* Dial Ticks: 60 Precision Ticks (Minimal) or 12 Bold Apple Watch Markers (Sweeping) */}
        {Array.from({ length: isMinimal ? 60 : 12 }).map((_, i) => {
          const isHour = isMinimal ? i % 5 === 0 : true;
          const isCardinal = isMinimal ? i % 15 === 0 : i % 3 === 0;
          const deg = isMinimal ? i * 6 : i * 30;
          return (
            <line
              key={i}
              x1="50"
              y1={isCardinal ? '7' : isHour ? '9' : '10.5'}
              x2="50"
              y2={isCardinal ? '15.5' : isHour ? '13.5' : '12.2'}
              stroke={textColor}
              strokeOpacity={isCardinal ? 0.95 : isHour ? 0.62 : 0.25}
              strokeWidth={isCardinal ? '2.5' : isHour ? '1.45' : '0.8'}
              strokeLinecap="round"
              transform={`rotate(${deg} 50 50)`}
            />
          );
        })}

        {/* Hour Hand */}
        <line
          x1="50"
          y1="50"
          x2="50"
          y2={isMinimal ? '28' : '25.5'}
          stroke={textColor}
          strokeWidth={isMinimal ? '2.8' : '3.9'}
          strokeLinecap="round"
          filter="url(#auraHandShadow)"
          transform={`rotate(${hrDeg} 50 50)`}
        />

        {/* Minute Hand */}
        <line
          x1="50"
          y1="50"
          x2="50"
          y2={isMinimal ? '15.5' : '16.5'}
          stroke={textColor}
          strokeOpacity="0.9"
          strokeWidth={isMinimal ? '1.85' : '2.5'}
          strokeLinecap="round"
          filter="url(#auraHandShadow)"
          transform={`rotate(${minDeg} 50 50)`}
        />

        {/* 60 FPS Sweeping Second Hand + Counterweight */}
        <g transform={`rotate(${secDeg} 50 50)`}>
          <line
            x1="50"
            y1={isMinimal ? '59' : '63'}
            x2="50"
            y2="12"
            stroke={accentColor}
            strokeWidth={isMinimal ? '1.15' : '1.5'}
            strokeLinecap="round"
          />
          {!isMinimal && <circle cx="50" cy="61" r="1.8" fill={accentColor} />}
        </g>

        {/* Center Pivot Pin */}
        <circle cx="50" cy="50" r={isMinimal ? '2.8' : '3.5'} fill={accentColor} />
        <circle cx="50" cy="50" r="1.25" fill="#ffffff" />
      </svg>
    </div>
  );
}