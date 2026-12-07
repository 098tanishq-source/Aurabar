import { useState, useEffect, useCallback } from 'react';

const CACHE_KEY = 'aurabar_weather_cache_v1';
const CACHE_TTL_MS = 30 * 60 * 1000; // 30 minutes
const DEFAULT_COORDS = { lat: 28.6139, lon: 77.2090, city: 'Delhi' };

const FALLBACK_WEATHER = {
  city: 'Delhi',
  temp: 23,
  high: 28,
  low: 17,
  code: 0,
  label: 'Clear',
  isNight: false,
  isOffline: true,
  updatedAt: null,
  hourly: [
    { time: 'Now', temp: 23, code: 0, isNight: false },
    { time: '+1h', temp: 24, code: 0, isNight: false },
    { time: '+2h', temp: 25, code: 1, isNight: false },
    { time: '+3h', temp: 26, code: 1, isNight: false },
    { time: '+4h', temp: 24, code: 2, isNight: false },
    { time: '+5h', temp: 22, code: 2, isNight: true }
  ]
};

export function mapWmoCodeToLabel(code) {
  if (code === 0) return 'Clear';
  if (code === 1) return 'Mostly Clear';
  if (code === 2) return 'Partly Cloudy';
  if (code === 3) return 'Overcast';
  if (code === 45 || code === 48) return 'Fog';
  if (code >= 51 && code <= 57) return 'Drizzle';
  if (code >= 61 && code <= 67) return 'Rain';
  if (code >= 71 && code <= 77) return 'Snow';
  if (code >= 80 && code <= 82) return 'Showers';
  if (code >= 95) return 'Thunderstorm';
  return 'Clear';
}

function readCache() {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed.temp === 'number' && Array.isArray(parsed.hourly)) {
      return parsed;
    }
  } catch {}
  return null;
}

function writeCache(payload) {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(payload));
  } catch {}
}

function formatHourLabel(isoString, index) {
  if (index === 0) return 'Now';
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return `+${index}h`;
  const h = d.getHours();
  if (h === 0) return '12 am';
  if (h < 12) return `${h} am`;
  if (h === 12) return '12 pm';
  return `${h - 12} pm`;
}

export default function useLiveWeather(coords = DEFAULT_COORDS) {
  const [weather, setWeather] = useState(() => {
    const cached = readCache();
    if (!cached) return FALLBACK_WEATHER;
    const isStale = !cached.updatedAt || Date.now() - cached.updatedAt > CACHE_TTL_MS;
    return { ...cached, isOffline: isStale && !navigator.onLine };
  });

  const fetchWeather = useCallback(async (force = false) => {
    const cached = readCache();
    const isFresh = cached?.updatedAt && Date.now() - cached.updatedAt < CACHE_TTL_MS;
    if (!force && isFresh) {
      setWeather({ ...cached, isOffline: false });
      return;
    }

    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setWeather((prev) => ({ ...(cached || prev), isOffline: true }));
      return;
    }

    try {
      const url =
        `https://api.open-meteo.com/v1/forecast` +
        `?latitude=${coords.lat}&longitude=${coords.lon}` +
        `&current=temperature_2m,weather_code,is_day` +
        `&hourly=temperature_2m,weather_code,is_day` +
        `&daily=temperature_2m_max,temperature_2m_min` +
        `&timezone=auto&forecast_days=2`;

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 8000);
      const res = await fetch(url, { signal: controller.signal });
      clearTimeout(timeoutId);

      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      if (!data?.current) throw new Error('Invalid Open-Meteo payload');

      const nowMs = Date.now();
      const times = data.hourly?.time || [];
      let startIdx = times.findIndex((t) => new Date(t).getTime() >= nowMs - 3600000);
      if (startIdx < 0) startIdx = new Date().getHours();

      const hourly = Array.from({ length: 6 }, (_, i) => {
        const idx = startIdx + i;
        const iso = times[idx];
        const tempVal = data.hourly?.temperature_2m?.[idx] ?? data.current.temperature_2m;
        const codeVal = data.hourly?.weather_code?.[idx] ?? data.current.weather_code;
        const isDayVal = data.hourly?.is_day?.[idx];
        return {
          time: formatHourLabel(iso, i),
          temp: Math.round(tempVal),
          code: codeVal,
          isNight: typeof isDayVal === 'number' ? isDayVal === 0 : false
        };
      });

      const nextPayload = {
        city: coords.city || DEFAULT_COORDS.city,
        temp: Math.round(data.current.temperature_2m),
        high: Math.round(data.daily?.temperature_2m_max?.[0] ?? data.current.temperature_2m + 4),
        low: Math.round(data.daily?.temperature_2m_min?.[0] ?? data.current.temperature_2m - 4),
        code: data.current.weather_code ?? 0,
        label: mapWmoCodeToLabel(data.current.weather_code ?? 0),
        isNight: data.current.is_day === 0,
        isOffline: false,
        updatedAt: Date.now(),
        hourly
      };

      writeCache(nextPayload);
      setWeather(nextPayload);
    } catch {
      setWeather((prev) => ({ ...(cached || prev), isOffline: true }));
    }
  }, [coords.lat, coords.lon, coords.city]);

  useEffect(() => {
    fetchWeather(false);
    const intervalId = setInterval(() => fetchWeather(true), CACHE_TTL_MS);
    const handleOnline = () => fetchWeather(true);
    window.addEventListener('online', handleOnline);

    return () => {
      clearInterval(intervalId);
      window.removeEventListener('online', handleOnline);
    };
  }, [fetchWeather]);

  return { weather, refreshWeather: () => fetchWeather(true) };
}