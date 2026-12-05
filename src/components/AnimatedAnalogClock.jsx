import React, { useState, useEffect } from 'react';

export default function AnimatedAnalogClock({ size = 144 }) {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    let rafId;
    const tick = () => {
      setNow(new Date());
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const ms = now.getMilliseconds();
  const sec = now.getSeconds() + ms / 1000;
  const min = now.getMinutes() + sec / 60;
  const hr = (now.getHours() % 12) + min / 60;

  const secDeg = sec * 6;
  const minDeg = min * 6;
  const hrDeg = hr * 30;

  return (
    <div
      style={{
        width: `${size}px`,
        height: `${size}px`,
        backgroundColor: '#ffffff',
        borderRadius: '32px',
        boxShadow: '0 16px 36px rgba(0,0,0,0.5), inset 0 0 0 1px rgba(0,0,0,0.06)',
        position: 'relative',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
        userSelect: 'none'
      }}
    >
      <svg width={size} height={size} viewBox="0 0 100 100">
        {Array.from({ length: 12 }).map((_, i) => {
          const isCardinal = i % 3 === 0;
          return (
            <line
              key={i}
              x1="50"
              y1={isCardinal ? '8' : '10'}
              x2="50"
              y2={isCardinal ? '16' : '14'}
              stroke={isCardinal ? '#0f172a' : '#94a3b8'}
              strokeWidth={isCardinal ? '2.6' : '1.6'}
              strokeLinecap="round"
              transform={`rotate(${i * 30} 50 50)`}
            />
          );
        })}

        <line
          x1="50"
          y1="50"
          x2="50"
          y2="27"
          stroke="#0f172a"
          strokeWidth="3.6"
          strokeLinecap="round"
          transform={`rotate(${hrDeg} 50 50)`}
        />

        <line
          x1="50"
          y1="50"
          x2="50"
          y2="17"
          stroke="#1e293b"
          strokeWidth="2.4"
          strokeLinecap="round"
          transform={`rotate(${minDeg} 50 50)`}
        />

        <line
          x1="50"
          y1="61"
          x2="50"
          y2="13"
          stroke="#ff3b30"
          strokeWidth="1.5"
          strokeLinecap="round"
          transform={`rotate(${secDeg} 50 50)`}
        />

        <circle cx="50" cy="50" r="3.4" fill="#ff3b30" />
        <circle cx="50" cy="50" r="1.3" fill="#ffffff" />
      </svg>
    </div>
  );
}