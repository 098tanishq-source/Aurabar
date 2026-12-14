import React, { useState, useEffect } from 'react';
import { PlayIcon, PauseIcon } from '../NotchIcons';

function formatNetSpeed(bps) {
  const n = Number(bps) || 0;
  if (n >= 1048576) return `${(n / 1048576).toFixed(1)} MB/s`;
  if (n >= 1024) return `${Math.round(n / 1024)} KB/s`;
  return `${Math.round(n)} B/s`;
}

function getISOWeek(date) {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  return Math.ceil(((d - yearStart) / 86400000 + 1) / 7);
}

function Sparkline({ data, color, width = 128, height = 16 }) {
  const safe = data.length > 1 ? data : [0, 0];
  const points = safe
    .map((val, i) => {
      const x = (i / (safe.length - 1)) * width;
      const y = height - (Math.min(100, Math.max(0, val)) / 100) * (height - 2) - 1;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} aria-hidden="true" style={{ overflow: 'visible', flexShrink: 0 }}>
      <polyline fill="none" stroke={color} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" points={points} />
    </svg>
  );
}

const DAY_LETTERS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

export default function TelemetryTab({
  telemetry,
  focusMinutes,
  timerSec,
  timerRunning,
  onToggleTimer,
  onAdjustMinutes
}) {
  const [cpuHist, setCpuHist] = useState([12, 14, 16, 15, 18, 14]);
  const [gpuHist, setGpuHist] = useState([15, 18, 16, 20, 18, 16]);
  const [ramHist, setRamHist] = useState([54, 55, 55, 56, 56, 56]);

  useEffect(() => {
    if (typeof telemetry?.cpu === 'number') setCpuHist((p) => [...p.slice(-23), telemetry.cpu]);
    if (typeof telemetry?.gpu === 'number') setGpuHist((p) => [...p.slice(-23), telemetry.gpu]);
    if (typeof telemetry?.ramPercent === 'number') setRamHist((p) => [...p.slice(-23), telemetry.ramPercent]);
  }, [telemetry?.cpu, telemetry?.gpu, telemetry?.ramPercent]);

  const now = new Date();
  const todayIdx = now.getDay();
  const weekStart = new Date(now);
  weekStart.setDate(now.getDate() - todayIdx);
  const weekDates = DAY_LETTERS.map((_, i) => {
    const d = new Date(weekStart);
    d.setDate(weekStart.getDate() + i);
    return d.getDate();
  });

  const formatTimer = (sec) => `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;
  const ringCirc = 2 * Math.PI * 22;
  const progress = focusMinutes > 0 ? timerSec / (focusMinutes * 60) : 0;

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gridTemplateRows: '1fr 1fr', gap: '8px', height: '100%' }}>
      {/* Week calendar (lives here instead of duplicating on home screen) */}
      <div className="aura-card" style={{ padding: '8px 11px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <span style={{ fontSize: '22px', fontWeight: 800, lineHeight: 1 }}>{now.getDate()}</span>
            <span style={{ fontSize: '11px', color: 'var(--aura-text-muted)' }}>
              {now.toLocaleString('en-US', { weekday: 'short', month: 'short' })}
            </span>
          </div>
          <span style={{ fontSize: '10.5px', color: 'var(--aura-text-muted)' }}>Week {getISOWeek(now)}</span>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', textAlign: 'center' }}>
          {DAY_LETTERS.map((letter, idx) => {
            const isToday = idx === todayIdx;
            return (
              <div
                key={idx}
                style={{
                  padding: '2px 0',
                  borderRadius: '7px',
                  backgroundColor: isToday ? 'var(--aura-surface-hover)' : 'transparent'
                }}
              >
                <div style={{ fontSize: '9px', color: isToday ? 'var(--aura-text)' : 'var(--aura-text-muted)' }}>{letter}</div>
                <div style={{ fontSize: '10.5px', fontWeight: isToday ? 800 : 600 }}>{weekDates[idx]}</div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Focus timer */}
      <div className="aura-card" style={{ padding: '8px 11px', display: 'flex', alignItems: 'center', gap: '10px' }}>
        <div style={{ position: 'relative', width: '50px', height: '50px', flexShrink: 0, display: 'grid', placeItems: 'center' }}>
          <svg width="50" height="50" viewBox="0 0 52 52" aria-hidden="true" style={{ transform: 'rotate(-90deg)' }}>
            <circle cx="26" cy="26" r="22" fill="none" stroke="var(--aura-border)" strokeWidth="3.2" />
            <circle
              cx="26"
              cy="26"
              r="22"
              fill="none"
              stroke={timerRunning ? 'var(--aura-accent)' : 'var(--aura-text-muted)'}
              strokeWidth="3.2"
              strokeLinecap="round"
              strokeDasharray={ringCirc}
              strokeDashoffset={ringCirc * (1 - progress)}
            />
          </svg>
          <span style={{ position: 'absolute', fontSize: '11px', fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>
            {formatTimer(timerSec)}
          </span>
        </div>

        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: '12px', fontWeight: 700 }}>Focus timer</div>
          <div style={{ fontSize: '10.5px', color: 'var(--aura-text-muted)', marginBottom: '5px' }}>{focusMinutes} min</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <button
              type="button"
              className="aura-btn-primary"
              aria-label={timerRunning ? 'Pause timer' : 'Start timer'}
              onClick={onToggleTimer}
              style={{ width: '28px', height: '28px', display: 'grid', placeItems: 'center' }}
            >
              {timerRunning ? <PauseIcon size={12} color="var(--aura-text-inverse)" /> : <PlayIcon size={11} color="var(--aura-text-inverse)" />}
            </button>
            <button type="button" className="aura-btn" aria-label="Decrease 5 minutes" onClick={() => onAdjustMinutes(-5)} style={{ width: '26px', height: '26px' }}>
              −
            </button>
            <button type="button" className="aura-btn" aria-label="Increase 5 minutes" onClick={() => onAdjustMinutes(5)} style={{ width: '26px', height: '26px' }}>
              +
            </button>
          </div>
        </div>
      </div>

      {/* Full-width live hardware telemetry (Weather stays on Home screen) */}
      <div
        className="aura-card"
        style={{
          gridColumn: '1 / -1',
          padding: '8px 14px',
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          columnGap: '18px',
          rowGap: '4px',
          alignItems: 'center',
          fontVariantNumeric: 'tabular-nums'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '11px' }}>
          <span style={{ width: '32px', color: 'var(--aura-text-muted)' }}>CPU</span>
          <Sparkline data={cpuHist} color="var(--aura-accent)" />
          <span style={{ width: '64px', textAlign: 'right', fontWeight: 700 }}>{telemetry?.cpu ?? 0}% {telemetry?.cpuTemp ?? 0}°</span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '11px' }}>
          <span style={{ width: '32px', color: 'var(--aura-text-muted)' }}>GPU</span>
          <Sparkline data={gpuHist} color="var(--aura-info)" />
          <span style={{ width: '64px', textAlign: 'right', fontWeight: 700 }}>{telemetry?.gpu ?? 0}% {telemetry?.gpuTemp ?? 0}°</span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '11px' }}>
          <span style={{ width: '32px', color: 'var(--aura-text-muted)' }}>RAM</span>
          <Sparkline data={ramHist} color="var(--aura-warn)" />
          <span style={{ width: '64px', textAlign: 'right', fontWeight: 700 }}>{telemetry?.ramPercent ?? 0}%</span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '11px', color: 'var(--aura-text-muted)' }}>
          <span>Down <strong style={{ color: 'var(--aura-positive)' }}>{formatNetSpeed(telemetry?.netDownBps)}</strong></span>
          <span>Up <strong style={{ color: 'var(--aura-accent)' }}>{formatNetSpeed(telemetry?.netUpBps)}</strong></span>
        </div>
      </div>
    </div>
  );
}