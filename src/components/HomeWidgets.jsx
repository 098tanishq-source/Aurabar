import React, { useState, useEffect, useRef, memo } from 'react';
import AnimatedAnalogClock from './AnimatedAnalogClock';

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

function getWidgetSurfaceStyle(widget, theme) {
  const alpha = Math.min(1, Math.max(0.16, (widget.opacity ?? 86) / 100));
  const blurPx = widget.blur ?? theme.globalBlur ?? 20;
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
      background: `rgba(6, 7, 10, ${Math.min(1, alpha + 0.1).toFixed(2)})`,
      border: oled ? '1px solid var(--aura-border-strong)' : '1px solid var(--aura-border)',
      boxShadow: '0 10px 26px rgba(0, 0, 0, 0.78)',
      backdropFilter: `blur(${Math.min(14, blurPx)}px)`,
      WebkitBackdropFilter: `blur(${Math.min(14, blurPx)}px)`
    };
  }
  if (surface === 'dark') {
    return {
      background: `rgba(18, 20, 28, ${(0.88 * alpha).toFixed(2)})`,
      border: oled ? '1px solid var(--aura-border-strong)' : '1px solid var(--aura-border)',
      boxShadow: '0 12px 28px rgba(0, 0, 0, 0.5)',
      backdropFilter: `blur(${blurPx}px) saturate(165%)`,
      WebkitBackdropFilter: `blur(${blurPx}px) saturate(165%)`
    };
  }
  return {
    background: `rgba(255, 255, 255, ${(0.16 * alpha).toFixed(2)})`,
    border: oled ? '1px solid var(--aura-border-strong)' : '1px solid var(--aura-border)',
    boxShadow: '0 10px 26px rgba(0, 0, 0, 0.34), inset 0 1px 0 rgba(255, 255, 255, 0.28)',
    backdropFilter: `blur(${blurPx}px) saturate(175%)`,
    WebkitBackdropFilter: `blur(${blurPx}px) saturate(175%)`
  };
}

function WeatherIcon({ code = 0, isNight = false, size = 18, color = 'var(--aura-text)' }) {
  const svgUrl = resolveWeatherSvg(code, isNight);
  if (svgUrl) {
    return (
      <img
        src={svgUrl}
        alt=""
        aria-hidden="true"
        style={{ width: `${size}px`, height: `${size}px`, objectFit: 'contain', pointerEvents: 'none' }}
      />
    );
  }
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" aria-hidden="true">
      <circle cx="12" cy="12" r="4.5" />
    </svg>
  );
}

function DigitalSweepClock({ accent, textCol, clock24h, batterySaver, surfaceStyle }) {
  const [liveNow, setLiveNow] = useState(() => new Date());

  useEffect(() => {
    if (batterySaver) {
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
  const hours = String(clock24h ? rawHr : rawHr % 12 || 12).padStart(2, '0');
  const minutes = String(liveNow.getMinutes()).padStart(2, '0');
  const secExact = liveNow.getSeconds() + (batterySaver ? 0 : liveNow.getMilliseconds() / 1000);
  const secAngle = secExact * 6;
  const activeTickIdx = Math.floor((secExact / 60) * 36) % 36;

  return (
    <div style={{ width: '116px', height: '116px', borderRadius: 'var(--aura-radius)', ...surfaceStyle, position: 'relative', display: 'grid', placeItems: 'center', overflow: 'hidden' }}>
      <div style={{ position: 'absolute', inset: '5px', pointerEvents: 'none' }}>
        {Array.from({ length: 36 }, (_, t) => {
          const isQuarter = t % 9 === 0;
          const isActive = t === activeTickIdx;
          return (
            <div
              key={t}
              style={{
                position: 'absolute',
                top: 0,
                left: '50%',
                width: isActive ? '2px' : '1.2px',
                height: isActive ? '7px' : isQuarter ? '6px' : '3.5px',
                borderRadius: '999px',
                backgroundColor: isActive ? accent : isQuarter ? textCol : 'rgba(255, 255, 255, 0.28)',
                transformOrigin: '50% 53px',
                transform: `translateX(-50%) rotate(${(t / 36) * 360}deg)`
              }}
            />
          );
        })}
      </div>

      <div style={{ fontSize: '30px', fontWeight: 800, color: textCol, letterSpacing: '-0.04em', fontVariantNumeric: 'tabular-nums', zIndex: 2 }}>
        {hours}:{minutes}
      </div>

      <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 3, transform: `rotate(${secAngle}deg)` }}>
        <div style={{ position: 'absolute', left: '50%', top: '11px', width: '1.8px', height: '56px', backgroundColor: accent, borderRadius: '999px', transform: 'translateX(-50%)' }} />
      </div>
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
  const hh = String(is24h ? rawHr : rawHr % 12 || 12).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  const ss = String(now.getSeconds()).padStart(2, '0');
  const ampm = rawHr >= 12 ? 'PM' : 'AM';
  const accent = widget.accentColor || theme.accentColor || 'var(--aura-accent)';
  const textCol = widget.textColor || 'var(--aura-text)';
  const styleId = widget.clockStyle || 'mond';

  if (styleId === 'classic') {
    return <DigitalSweepClock accent={accent} textCol={textCol} clock24h={is24h} batterySaver={batterySaver} surfaceStyle={surfaceStyle} />;
  }

  if (styleId === 'sweeping' || styleId === 'minimal') {
    return (
      <div style={{ width: '116px', height: '116px', borderRadius: 'var(--aura-radius)', ...surfaceStyle, display: 'grid', placeItems: 'center' }}>
        <AnimatedAnalogClock size={108} variant={styleId} accentColor={accent} textColor={textCol} batterySaver={batterySaver} />
      </div>
    );
  }

  if (styleId === 'glass') {
    return (
      <div style={{ width: '154px', height: '112px', borderRadius: 'var(--aura-radius)', ...surfaceStyle, padding: '11px 13px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontSize: '11px', fontWeight: 700, color: textCol, opacity: 0.78 }}>
            {now.toLocaleDateString('en-US', { weekday: 'short' })}
          </span>
          <span style={{ fontSize: '10.5px', fontWeight: 700, color: accent, fontVariantNumeric: 'tabular-nums' }}>{ss}s</span>
        </div>
        <div style={{ fontSize: '36px', fontWeight: 800, color: textCol, letterSpacing: '-0.04em', lineHeight: 1, fontVariantNumeric: 'tabular-nums' }}>
          {hh}:{mm}
        </div>
        <div style={{ fontSize: '11px', color: textCol, opacity: 0.7 }}>
          {now.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
        </div>
      </div>
    );
  }

  const weekday = now.toLocaleDateString('en-US', { weekday: 'long' }).toUpperCase();
  const dateLine = `${now.getDate()} ${now.toLocaleDateString('en-US', { month: 'long' }).toUpperCase()}, ${now.getFullYear()}`;

  return (
    <div style={{ width: '216px', height: '112px', borderRadius: 'var(--aura-radius)', ...surfaceStyle, padding: '10px 12px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '5px', textAlign: 'center' }}>
      <div style={{ fontSize: weekday.length > 7 ? '19px' : '22px', fontWeight: 800, color: textCol, letterSpacing: '0.2em', paddingLeft: '0.2em', lineHeight: 1.05, textShadow: '0 2px 12px rgba(0,0,0,0.45)' }}>
        {weekday}
      </div>
      <div style={{ fontSize: '10.5px', fontWeight: 600, color: textCol, opacity: 0.85, letterSpacing: '0.12em', textShadow: '0 2px 8px rgba(0,0,0,0.45)' }}>
        {dateLine}
      </div>
      <div style={{ fontSize: '13px', fontWeight: 700, color: textCol, letterSpacing: '0.14em', fontVariantNumeric: 'tabular-nums', textShadow: '0 2px 8px rgba(0,0,0,0.45)' }}>
        {hh}:{mm}{!is24h ? ` ${ampm}` : ''}
      </div>
    </div>
  );
}

function StudyTimerCard({ widget, theme, surfaceStyle }) {
  const [presetMin, setPresetMin] = useState(25);
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    if (!running) return undefined;
    const id = setInterval(() => {
      setSecondsLeft((prev) => (prev <= 1 ? (setRunning(false), 0) : prev - 1));
    }, 1000);
    return () => clearInterval(id);
  }, [running]);

  const accent = widget.accentColor || theme.accentColor || 'var(--aura-accent)';
  const textCol = widget.textColor || 'var(--aura-text)';
  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const ss = String(secondsLeft % 60).padStart(2, '0');

  return (
    <div style={{ width: '138px', height: '116px', borderRadius: 'var(--aura-radius)', ...surfaceStyle, padding: '10px 11px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <span style={{ fontSize: '11px', fontWeight: 700, color: textCol, opacity: 0.85 }}>Focus</span>
        <div style={{ display: 'flex', gap: '3px' }}>
          {[15, 25, 45].map((m) => (
            <button
              key={m}
              type="button"
              className="aura-no-drag"
              onClick={(e) => {
                e.stopPropagation();
                setPresetMin(m);
                setSecondsLeft(m * 60);
                setRunning(false);
              }}
              style={{
                border: 'none',
                borderRadius: '5px',
                padding: '2px 4px',
                fontSize: '9px',
                fontWeight: 700,
                cursor: 'pointer',
                backgroundColor: presetMin === m ? accent : 'var(--aura-surface-hover)',
                color: 'var(--aura-text)'
              }}
            >
              {m}m
            </button>
          ))}
        </div>
      </div>

      <div style={{ fontSize: '28px', fontWeight: 800, color: textCol, letterSpacing: '-0.03em', lineHeight: 1, fontVariantNumeric: 'tabular-nums' }}>
        {mm}:{ss}
      </div>

      <div style={{ display: 'flex', gap: '5px' }}>
        <button
          type="button"
          className="aura-no-drag"
          onClick={(e) => {
            e.stopPropagation();
            if (secondsLeft === 0) setSecondsLeft(presetMin * 60);
            setRunning((r) => !r);
          }}
          style={{ flex: 1, height: '27px', borderRadius: '999px', border: 'none', backgroundColor: running ? accent : 'var(--aura-surface-hover)', color: 'var(--aura-text)', fontSize: '11px', fontWeight: 700, cursor: 'pointer' }}
        >
          {running ? 'Pause' : 'Start'}
        </button>
        <button
          type="button"
          className="aura-no-drag"
          aria-label="Reset timer"
          onClick={(e) => {
            e.stopPropagation();
            setRunning(false);
            setSecondsLeft(presetMin * 60);
          }}
          style={{ width: '27px', height: '27px', borderRadius: '50%', border: '1px solid var(--aura-border)', backgroundColor: 'transparent', color: textCol, fontSize: '12px', cursor: 'pointer' }}
        >
          ↺
        </button>
      </div>
    </div>
  );
}

function TelemetryRingsCard({ widget, theme, telemetry, surfaceStyle }) {
  const accent = widget.accentColor || theme.accentColor || 'var(--aura-accent)';
  const textCol = widget.textColor || 'var(--aura-text)';
  const rings = [
    { label: 'CPU', val: telemetry?.cpu ?? 0, display: `${telemetry?.cpu ?? 0}%`, color: accent },
    { label: 'GPU', val: telemetry?.gpu ?? 0, display: `${telemetry?.gpu ?? 0}%`, color: 'var(--aura-info)' },
    { label: 'RAM', val: telemetry?.ramPercent ?? 0, display: `${telemetry?.ramPercent ?? 0}%`, color: 'var(--aura-warn)' },
    { label: 'Bat', val: telemetry?.batteryPercent ?? 100, display: `${telemetry?.batteryPercent ?? 100}%`, color: 'var(--aura-positive)' }
  ];
  const r = 17;
  const circ = 2 * Math.PI * r;

  return (
    <div style={{ width: '126px', height: '116px', borderRadius: 'var(--aura-radius)', ...surfaceStyle, padding: '8px', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '4px', placeItems: 'center' }}>
      {rings.map((ring) => (
        <div key={ring.label} style={{ position: 'relative', width: '46px', height: '46px', display: 'grid', placeItems: 'center' }}>
          <svg width="46" height="46" viewBox="0 0 46 46" aria-hidden="true" style={{ transform: 'rotate(-90deg)' }}>
            <circle cx="23" cy="23" r={r} fill="none" stroke="var(--aura-border)" strokeWidth="3.6" />
            <circle
              cx="23"
              cy="23"
              r={r}
              fill="none"
              stroke={ring.color}
              strokeWidth="3.6"
              strokeLinecap="round"
              strokeDasharray={circ}
              strokeDashoffset={circ * (1 - Math.min(100, Math.max(0, ring.val)) / 100)}
            />
          </svg>
          <div style={{ position: 'absolute', textAlign: 'center', lineHeight: 1.05 }}>
            <div style={{ fontSize: '7.5px', color: textCol, opacity: 0.65 }}>{ring.label}</div>
            <div style={{ fontSize: '9px', fontWeight: 800, color: textCol, fontVariantNumeric: 'tabular-nums' }}>{ring.display}</div>
          </div>
        </div>
      ))}
    </div>
  );
}

function ScheduleAgendaCard({ widget, theme, surfaceStyle }) {
  const [items, setItems] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('aurabar_schedule_items_v1') || 'null');
      if (Array.isArray(saved)) return saved;
    } catch (err) {
      console.warn('[AuraBar] Failed to read schedule items:', err.message);
    }
    return [
      { id: 1, time: '06:00 PM', title: 'Physics practice', done: false },
      { id: 2, time: '08:30 PM', title: 'AuraBar review', done: false }
    ];
  });
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState('');

  const persist = (next) => {
    setItems(next);
    try {
      localStorage.setItem('aurabar_schedule_items_v1', JSON.stringify(next));
    } catch (err) {
      console.warn('[AuraBar] Failed to save schedule items:', err.message);
    }
  };

  const accent = widget.accentColor || theme.accentColor || 'var(--aura-accent)';
  const textCol = widget.textColor || 'var(--aura-text)';

  return (
    <div style={{ width: '224px', height: '116px', borderRadius: 'var(--aura-radius)', ...surfaceStyle, padding: '10px 12px', display: 'flex', flexDirection: 'column', gap: '6px', color: textCol }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <span style={{ fontSize: '11.5px', fontWeight: 700 }}>Schedule</span>
        <button
          type="button"
          className="aura-no-drag"
          aria-label={adding ? 'Close task input' : 'Add task'}
          onClick={(e) => { e.stopPropagation(); setAdding((v) => !v); }}
          style={{ width: '22px', height: '22px', borderRadius: '50%', border: 'none', backgroundColor: 'var(--aura-surface-hover)', color: textCol, fontSize: '13px', cursor: 'pointer' }}
        >
          {adding ? '×' : '+'}
        </button>
      </div>

      {adding ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!draft.trim()) return;
            persist([{ id: Date.now(), time: 'Today', title: draft.trim(), done: false }, ...items].slice(0, 6));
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
            placeholder="Add task..."
            className="aura-no-drag"
            style={{ flex: 1, height: '28px', borderRadius: '8px', border: '1px solid var(--aura-border)', backgroundColor: 'var(--aura-surface)', color: 'var(--aura-text)', padding: '0 8px', fontSize: '11px' }}
          />
          <button type="submit" className="aura-no-drag" style={{ height: '28px', padding: '0 10px', borderRadius: '8px', border: 'none', backgroundColor: accent, color: 'var(--aura-text)', fontSize: '11px', fontWeight: 700, cursor: 'pointer' }}>
            Add
          </button>
        </form>
      ) : (
        <div className="aura-scroll" style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '4px' }}>
          {items.map((ev) => (
            <button
              key={ev.id}
              type="button"
              className="aura-no-drag"
              onClick={(e) => { e.stopPropagation(); persist(items.map((x) => (x.id === ev.id ? { ...x, done: !x.done } : x))); }}
              style={{
                border: 'none',
                borderLeft: `2.5px solid ${ev.done ? 'var(--aura-positive)' : accent}`,
                backgroundColor: 'var(--aura-surface-soft)',
                borderRadius: '0 7px 7px 0',
                padding: '4px 7px',
                cursor: 'pointer',
                textAlign: 'left',
                opacity: ev.done ? 0.55 : 1,
                display: 'flex',
                justifyContent: 'space-between',
                gap: '6px'
              }}
            >
              <span style={{ fontSize: '10.5px', fontWeight: 600, textDecoration: ev.done ? 'line-through' : 'none', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {ev.title}
              </span>
              <span style={{ fontSize: '9.5px', opacity: 0.65, flexShrink: 0 }}>{ev.time}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

const HomeWidget = memo(function HomeWidget({
  widget,
  theme,
  batterySaver,
  editMode,
  settingsOpen,
  isSelected,
  isDragging,
  telemetry,
  weather,
  onRefreshWeather,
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
  const textCol = widget.textColor || 'var(--aura-text)';
  const accent = widget.accentColor || theme.accentColor || 'var(--aura-accent)';
  const isNightNow = new Date().getHours() < 6 || new Date().getHours() >= 19;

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
    longPressTimer.current = setTimeout(() => onEnterEditMode?.(widget.id), 440);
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
            title={weather?.isOffline ? 'Offline — cached forecast (tap to retry)' : 'Live Open-Meteo forecast (tap to refresh)'}
            style={{
              width: '244px',
              height: '116px',
              borderRadius: 'var(--aura-radius)',
              ...surfaceStyle,
              padding: '10px 13px',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              color: textCol,
              cursor: editMode ? 'grab' : 'pointer'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div>
                <div style={{ fontSize: '10.5px', fontWeight: 600, opacity: 0.88 }}>
                  {weather?.city || 'Delhi'}{weather?.isOffline ? ' (cached)' : ''}
                </div>
                <div style={{ fontSize: '28px', fontWeight: 800, lineHeight: 1.05, fontVariantNumeric: 'tabular-nums' }}>
                  {weather?.temp ?? 23}°
                </div>
              </div>
              <div style={{ textAlign: 'right', display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <WeatherIcon code={weather?.code ?? 0} isNight={weather?.isNight ?? isNightNow} size={18} color={textCol} />
                  <span style={{ fontSize: '10.5px', fontWeight: 600 }}>{weather?.label ?? 'Clear'}</span>
                </div>
                <span style={{ fontSize: '9.5px', opacity: 0.72, fontVariantNumeric: 'tabular-nums' }}>
                  L:{weather?.low ?? 17}° H:{weather?.high ?? 28}°
                </span>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, minmax(0, 1fr))', borderTop: '1px solid var(--aura-border)', paddingTop: '4px', textAlign: 'center' }}>
              {(weather?.hourly || []).slice(0, 6).map((slot, idx) => (
                <div key={idx} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1px' }}>
                  <span style={{ fontSize: '8px', opacity: 0.75 }}>{slot.time}</span>
                  <WeatherIcon code={slot.code} isNight={slot.isNight} size={14} color={textCol} />
                  <span style={{ fontSize: '9px', fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>{slot.temp}°</span>
                </div>
              ))}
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
            title="Tap to pick photo"
            style={{ width: '116px', height: '116px', borderRadius: 'var(--aura-radius)', ...surfaceStyle, overflow: 'hidden', position: 'relative', cursor: editMode ? 'grab' : 'pointer', display: 'grid', placeItems: 'center' }}
          >
            <input ref={fileInputRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={(e) => e.target.files?.[0] && onPhotoUpload?.(widget.id, e.target.files[0])} />
            {widget.photoUrl ? (
              <img src={widget.photoUrl} alt="Pinned" style={{ width: '100%', height: '100%', objectFit: 'cover', pointerEvents: 'none' }} />
            ) : (
              <span style={{ fontSize: '11px', color: 'var(--aura-text-muted)' }}>Tap to add photo</span>
            )}
          </div>
        );

      default:
        return null;
    }
  };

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
        transform: `translate3d(${widget.x}px, ${widget.y}px, 0) scale(${isDragging ? scale * 1.03 : scale})`,
        transformOrigin: 'top left',
        zIndex: isDragging ? 92 : isSelected ? 56 : editMode ? 45 : 12,
        touchAction: editMode ? 'none' : 'manipulation',
        cursor: editMode ? (isDragging ? 'grabbing' : 'grab') : 'default',
        transition: isDragging || batterySaver ? 'none' : 'transform 0.2s cubic-bezier(0.22, 1, 0.36, 1)',
        willChange: 'transform'
      }}
    >
      {editMode && (
        <div style={{ position: 'absolute', top: '-10px', left: '-8px', right: '-8px', display: 'flex', justifyContent: 'space-between', zIndex: 60, pointerEvents: 'none' }}>
          <button
            type="button"
            className="aura-no-drag"
            aria-label="Remove widget"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => { e.stopPropagation(); onRemove?.(widget.id); }}
            style={{ pointerEvents: 'auto', width: '24px', height: '24px', borderRadius: '50%', border: 'none', backgroundColor: 'var(--aura-danger)', color: 'var(--aura-text)', fontSize: '14px', fontWeight: 800, cursor: 'pointer', display: 'grid', placeItems: 'center' }}
          >
            ×
          </button>
          <button
            type="button"
            className="aura-no-drag"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => { e.stopPropagation(); onCyclePreset?.(widget.id); }}
            style={{ pointerEvents: 'auto', height: '24px', padding: '0 8px', borderRadius: '999px', border: '1px solid var(--aura-border)', backgroundColor: isSelected ? accent : 'var(--aura-surface-strong)', color: 'var(--aura-text)', fontSize: '10px', fontWeight: 700, cursor: 'pointer' }}
          >
            {widget.sizePreset || 'M'}
          </button>
        </div>
      )}

      <div style={{ borderRadius: 'var(--aura-radius)', outline: editMode ? `2px ${isSelected ? 'solid' : 'dashed'} ${isSelected ? accent : 'var(--aura-border-strong)'}` : 'none', outlineOffset: '2px' }}>
        {renderBody()}
      </div>
    </div>
  );
});

export default HomeWidget;