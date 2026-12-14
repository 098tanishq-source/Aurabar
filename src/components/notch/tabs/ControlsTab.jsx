import React, { useRef, useState, useEffect } from 'react';
import {
  SunIcon,
  SpeakerIcon,
  SpeakerOffIcon,
  WifiIcon,
  BluetoothIcon,
  MoonIcon,
  BellOffIcon,
  BatteryIcon
} from '../NotchIcons';

function VerticalTouchSlider({ label, value, onChange, onCommit, icon }) {
  const trackRef = useRef(null);
  const draggingRef = useRef(false);
  const lastSentRef = useRef(0);

  const readPercent = (clientY) => {
    if (!trackRef.current) return value;
    const rect = trackRef.current.getBoundingClientRect();
    return Math.round(Math.min(100, Math.max(0, (1 - (clientY - rect.top) / rect.height) * 100)));
  };

  const emitThrottled = (nextVal, force = false) => {
    onChange(nextVal);
    const now = performance.now();
    if (force || now - lastSentRef.current >= 35) {
      lastSentRef.current = now;
      onCommit(nextVal);
    }
  };

  return (
    <div
      ref={trackRef}
      role="slider"
      tabIndex={0}
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={value}
      onKeyDown={(e) => {
        if (e.key === 'ArrowUp') emitThrottled(Math.min(100, value + 5), true);
        if (e.key === 'ArrowDown') emitThrottled(Math.max(0, value - 5), true);
      }}
      onPointerDown={(e) => {
        e.stopPropagation();
        draggingRef.current = true;
        e.currentTarget.setPointerCapture(e.pointerId);
        emitThrottled(readPercent(e.clientY), true);
      }}
      onPointerMove={(e) => {
        if (!draggingRef.current) return;
        emitThrottled(readPercent(e.clientY), false);
      }}
      onPointerUp={(e) => {
        if (!draggingRef.current) return;
        draggingRef.current = false;
        emitThrottled(readPercent(e.clientY), true);
      }}
      onPointerCancel={() => { draggingRef.current = false; }}
      style={{
        width: '64px',
        height: '130px',
        borderRadius: '18px',
        backgroundColor: 'var(--aura-surface-soft)',
        border: '1px solid var(--aura-border)',
        position: 'relative',
        overflow: 'hidden',
        cursor: 'pointer',
        touchAction: 'none',
        flexShrink: 0
      }}
    >
      <div
        style={{
          position: 'absolute',
          inset: 0,
          transformOrigin: 'bottom center',
          transform: `scaleY(${Math.min(100, Math.max(0, value)) / 100})`,
          backgroundColor: 'var(--aura-pill-light)',
          transition: draggingRef.current ? 'none' : 'transform 0.14s cubic-bezier(0.22, 1, 0.36, 1)'
        }}
      />
      <div
        style={{
          position: 'absolute',
          top: '9px',
          insetInline: 0,
          textAlign: 'center',
          fontSize: '11.5px',
          fontWeight: 700,
          fontVariantNumeric: 'tabular-nums',
          color: value > 80 ? 'var(--aura-text-inverse)' : 'var(--aura-text)',
          pointerEvents: 'none'
        }}
      >
        {value}%
      </div>
      <div style={{ position: 'absolute', bottom: '10px', insetInline: 0, display: 'flex', justifyContent: 'center', pointerEvents: 'none' }}>
        {icon}
      </div>
    </div>
  );
}

const POWER_MODES = [
  { id: 'battery', label: 'Battery' },
  { id: 'balanced', label: 'Balanced' },
  { id: 'performance', label: 'Performance' }
];

export default function ControlsTab({ telemetry, onNotify }) {
  const [brightness, setBrightness] = useState(90);
  const [volume, setVolume] = useState(80);
  const [sysMuted, setSysMuted] = useState(false);
  const [wifiOn, setWifiOn] = useState(true);
  const [btOn, setBtOn] = useState(true);
  const [nightLight, setNightLight] = useState(false);
  const [focusMode, setFocusMode] = useState(false);
  const [powerPlan, setPowerPlan] = useState('balanced');

  useEffect(() => {
    if (typeof telemetry?.brightness === 'number' && telemetry.brightness >= 0) {
      setBrightness((prev) => (Math.abs(prev - telemetry.brightness) > 3 ? telemetry.brightness : prev));
    }
    if (typeof telemetry?.powerPlan === 'string') setPowerPlan(telemetry.powerPlan);
  }, [telemetry?.brightness, telemetry?.powerPlan]);

  const tiles = [
    {
      label: 'Wi-Fi',
      sub: wifiOn ? 'On' : 'Off',
      active: wifiOn,
      tint: 'rgba(56, 189, 248, 0.2)',
      icon: <WifiIcon size={14} color="var(--aura-text)" />,
      onClick: () => { setWifiOn((v) => !v); window.electronAPI?.systemAction?.('wifi'); }
    },
    {
      label: 'Bluetooth',
      sub: btOn ? 'On' : 'Off',
      active: btOn,
      tint: 'rgba(56, 189, 248, 0.2)',
      icon: <BluetoothIcon size={14} color="var(--aura-text)" />,
      onClick: () => { setBtOn((v) => !v); window.electronAPI?.systemAction?.('bluetooth'); }
    },
    {
      label: 'Night light',
      sub: nightLight ? 'On' : 'Off',
      active: nightLight,
      tint: 'rgba(245, 158, 11, 0.22)',
      icon: <MoonIcon size={14} color="var(--aura-text)" />,
      onClick: () => { setNightLight((v) => !v); window.electronAPI?.systemAction?.('nightlight'); }
    },
    {
      label: 'Focus',
      sub: focusMode ? 'On' : 'Off',
      active: focusMode,
      tint: 'rgba(var(--aura-accent-rgb), 0.22)',
      icon: <BellOffIcon size={14} color="var(--aura-text)" />,
      onClick: () => { setFocusMode((v) => !v); window.electronAPI?.systemAction?.('focus'); }
    },
    {
      label: 'Mute',
      sub: sysMuted ? 'Muted' : 'Sound on',
      active: sysMuted,
      tint: 'rgba(240, 68, 56, 0.24)',
      icon: sysMuted ? <SpeakerOffIcon size={14} color="var(--aura-text)" /> : <SpeakerIcon size={14} color="var(--aura-text)" />,
      onClick: () => {
        const next = !sysMuted;
        setSysMuted(next);
        window.electronAPI?.toggleMute?.(next);
      }
    }
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', justifyContent: 'space-between', gap: '8px' }}>
      <div style={{ display: 'flex', gap: '10px', height: '130px' }}>
        <VerticalTouchSlider
          label="Display brightness"
          value={brightness}
          onChange={setBrightness}
          onCommit={(val) => window.electronAPI?.setBrightness?.(val)}
          icon={<SunIcon size={18} color={brightness > 20 ? 'var(--aura-text-inverse)' : 'var(--aura-text)'} />}
        />

        <VerticalTouchSlider
          label="System volume"
          value={sysMuted ? 0 : volume}
          onChange={(val) => {
            setVolume(val);
            setSysMuted(val === 0);
          }}
          onCommit={(val) => window.electronAPI?.setVolume?.(val)}
          icon={
            sysMuted ? (
              <SpeakerOffIcon size={17} color="var(--aura-text)" />
            ) : (
              <SpeakerIcon size={17} color={volume > 20 ? 'var(--aura-text-inverse)' : 'var(--aura-text)'} />
            )
          }
        />

        <div style={{ flex: 1, display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gridTemplateRows: 'repeat(2, 1fr)', gap: '7px' }}>
          {tiles.map((tile) => (
            <button
              key={tile.label}
              type="button"
              className="aura-btn"
              onClick={tile.onClick}
              style={{
                backgroundColor: tile.active ? tile.tint : 'var(--aura-surface-soft)',
                padding: '7px 9px',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                textAlign: 'left'
              }}
            >
              {tile.icon}
              <div>
                <div style={{ fontSize: '11.5px', fontWeight: 700, lineHeight: 1.1 }}>{tile.label}</div>
                <div style={{ fontSize: '10px', color: 'var(--aura-text-muted)' }}>{tile.sub}</div>
              </div>
            </button>
          ))}

          <div className="aura-card" style={{ padding: '7px 9px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
            <BatteryIcon size={15} color="var(--aura-positive)" />
            <div>
              <div style={{ fontSize: '11.5px', fontWeight: 700, lineHeight: 1.1, fontVariantNumeric: 'tabular-nums' }}>
                {telemetry?.batteryPercent ?? 100}%
              </div>
              <div style={{ fontSize: '10px', color: 'var(--aura-text-muted)' }}>
                {telemetry?.batteryCharging ? 'Charging' : 'Battery'}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div
        role="radiogroup"
        aria-label="Power plan"
        style={{
          height: '34px',
          borderRadius: '12px',
          backgroundColor: 'var(--aura-surface-soft)',
          padding: '3px',
          display: 'grid',
          gridTemplateColumns: 'repeat(3, 1fr)',
          gap: '4px'
        }}
      >
        {POWER_MODES.map((mode) => {
          const active = powerPlan === mode.id;
          return (
            <button
              key={mode.id}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => {
                setPowerPlan(mode.id);
                window.electronAPI?.setPowerPlan?.(mode.id);
                onNotify?.('Power mode', `Switched to ${mode.label}`);
              }}
              style={{
                border: 'none',
                borderRadius: '9px',
                backgroundColor: active ? 'var(--aura-pill-light)' : 'transparent',
                color: active ? 'var(--aura-text-inverse)' : 'var(--aura-text-muted)',
                fontSize: '12px',
                fontWeight: 700,
                cursor: 'pointer'
              }}
            >
              {mode.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}