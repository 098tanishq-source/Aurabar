import React, { useState, useEffect, useCallback } from 'react';
import useAuraSettings from './store/useAuraSettings';
import HomeDashboard from './components/HomeDashboard';
import SpotifyCarThing from './components/SpotifyCarThing';
import YTMusicDeck from './components/YTMusicDeck';
import DynamicNotch from './components/notch/DynamicNotch';

const IDLE_SPOTIFY = {
  title: '',
  artist: '',
  album: '',
  status: 'Paused',
  isPlaying: false,
  position: 0,
  duration: 0,
  appId: '',
  source: 'spotify',
  albumCover: ''
};

const IDLE_YTMUSIC = {
  title: '',
  artist: '',
  album: '',
  status: 'Paused',
  isPlaying: false,
  position: 0,
  duration: 0,
  appId: '',
  source: 'ytmusic',
  albumCover: ''
};

function classifySource(data) {
  if (data?.source === 'spotify' || data?.source === 'ytmusic') return data.source;
  const appId = (data?.appId || '').toLowerCase();
  if (appId.includes('spotify')) return 'spotify';
  if (appId.includes('brave') || appId.includes('chrome') || appId.includes('edge') || appId.includes('firefox')) {
    return 'ytmusic';
  }
  return 'other';
}

export default function App() {
  const store = useAuraSettings();
  const [activeDeck, setActiveDeck] = useState(null);
  const [openedApps, setOpenedApps] = useState([]);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settingsTab, setSettingsTab] = useState('widgets');

  const [media, setMedia] = useState(IDLE_SPOTIFY);
  const [spotifyMedia, setSpotifyMedia] = useState(IDLE_SPOTIFY);
  const [ytMusicMedia, setYtMusicMedia] = useState(IDLE_YTMUSIC);
  const [ytmQueue, setYtmQueue] = useState({ connected: false, items: [] });

  const [telemetry, setTelemetry] = useState({
    cpu: 18,
    cpuGhz: '2.60',
    cpuTemp: 42,
    gpu: 15,
    gpuTemp: 41,
    ramUsed: '10.2',
    ramTotal: '16.0',
    ramPercent: 58,
    netDownBps: 0,
    netUpBps: 0,
    batteryPercent: 82,
    batteryCharging: false
  });

  const [calendarInfo, setCalendarInfo] = useState(() => {
    const now = new Date();
    return {
      year: String(now.getFullYear()),
      monthNum: String(now.getMonth() + 1).padStart(2, '0'),
      monthFull: now.toLocaleString('en-US', { month: 'long' }).toUpperCase(),
      dayNum: now.getDate()
    };
  });

  useEffect(() => {
    const timer = setInterval(() => {
      const now = new Date();
      setCalendarInfo({
        year: String(now.getFullYear()),
        monthNum: String(now.getMonth() + 1).padStart(2, '0'),
        monthFull: now.toLocaleString('en-US', { month: 'long' }).toUpperCase(),
        dayNum: now.getDate()
      });
    }, 30000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!window.electronAPI) return;

    const applyIncomingMedia = (data) => {
      if (!data || !data.title) return;
      const src = classifySource(data);
      const normalized = {
        title: data.title,
        artist: data.artist || '',
        album: data.album || '',
        status: data.status || (data.isPlaying ? 'Playing' : 'Paused'),
        isPlaying: typeof data.isPlaying === 'boolean' ? data.isPlaying : data.status === 'Playing',
        position: typeof data.position === 'number' ? data.position : 0,
        duration: data.duration || 0,
        appId: data.appId || '',
        source: src,
        albumCover: data.albumCover || ''
      };

      setMedia(normalized);
      if (src === 'spotify') {
        setSpotifyMedia(normalized);
        if (normalized.isPlaying) {
          setYtMusicMedia((prev) => ({ ...prev, status: 'Paused', isPlaying: false }));
        }
      } else if (src === 'ytmusic') {
        setYtMusicMedia(normalized);
        if (normalized.isPlaying) {
          setSpotifyMedia((prev) => ({ ...prev, status: 'Paused', isPlaying: false }));
        }
      }
    };

    window.electronAPI.getLiveMedia?.().then(applyIncomingMedia);
    window.electronAPI.getYTMQueue?.().then((q) => {
      if (q && Array.isArray(q.items)) setYtmQueue(q);
    });

    const unsubs = [
      window.electronAPI.onOpenSpotifyDeck?.(() => {
        setOpenedApps((prev) => (prev.includes('Spotify') ? prev : [...prev, 'Spotify']));
        setActiveDeck('spotify');
      }),
      window.electronAPI.onLiveMediaData?.(applyIncomingMedia),
      window.electronAPI.onYTMQueueData?.((q) => {
        if (q && Array.isArray(q.items)) setYtmQueue(q);
      }),
      window.electronAPI.onTelemetryData?.((data) => {
        if (data && typeof data === 'object') setTelemetry((prev) => ({ ...prev, ...data }));
      })
    ];

    return () => unsubs.forEach((fn) => typeof fn === 'function' && fn());
  }, []);

  const openSmartDeck = useCallback(() => {
    const src = classifySource(media);
    if (src === 'ytmusic') {
      setOpenedApps((prev) => (prev.includes('YT Music') ? prev : [...prev, 'YT Music']));
      setActiveDeck('ytmusic');
    } else {
      setOpenedApps((prev) => (prev.includes('Spotify') ? prev : [...prev, 'Spotify']));
      setActiveDeck('spotify');
    }
  }, [media]);

  const handleMediaControl = useCallback((action) => {
    if (action === 'play-pause') {
      const flip = (m) => {
        const nextPlaying = m.status !== 'Playing';
        return { ...m, status: nextPlaying ? 'Playing' : 'Paused', isPlaying: nextPlaying };
      };
      setMedia(flip);
      setSpotifyMedia((m) => (activeDeck === 'spotify' ? flip(m) : m));
      setYtMusicMedia((m) => (activeDeck === 'ytmusic' ? flip(m) : m));
    }
    window.electronAPI?.sendKey?.(action);
  }, [activeDeck]);

  const handleSeek = useCallback((sec) => {
    setMedia((m) => ({ ...m, position: sec }));
    setSpotifyMedia((m) => (activeDeck === 'spotify' ? { ...m, position: sec } : m));
    setYtMusicMedia((m) => (activeDeck === 'ytmusic' ? { ...m, position: sec } : m));
    window.electronAPI?.seekMedia?.(sec);
  }, [activeDeck]);

  const handleLaunchApp = useCallback((appConfig) => {
    const appName = appConfig?.name || '';
    const lower = appName.toLowerCase();
    if (appName) setOpenedApps((prev) => (prev.includes(appName) ? prev : [...prev, appName]));
    if (lower === 'spotify') { setActiveDeck('spotify'); return; }
    if (lower === 'yt music' || lower === 'youtube music') { setActiveDeck('ytmusic'); return; }
    window.electronAPI?.launchApp?.(appConfig);
  }, []);

  const handleOpenStudio = useCallback((tab = 'widgets') => {
    setSettingsTab(tab);
    setSettingsOpen(true);
  }, []);

  return (
    <div style={{ width: '100vw', height: '100vh', position: 'relative', overflow: 'hidden', userSelect: 'none' }}>
      {activeDeck === 'spotify' && (
        <SpotifyCarThing
          media={spotifyMedia}
          onClose={() => setActiveDeck(null)}
          onControl={handleMediaControl}
          onSeek={handleSeek}
        />
      )}

      {activeDeck === 'ytmusic' && (
        <YTMusicDeck
          media={ytMusicMedia}
          queue={ytmQueue}
          onClose={() => setActiveDeck(null)}
          onControl={handleMediaControl}
          onSeek={handleSeek}
          onPlayQueueIndex={(idx) => window.electronAPI?.playYTMQueueIndex?.(idx)}
        />
      )}

      <HomeDashboard
        calendarInfo={calendarInfo}
        telemetry={telemetry}
        media={media}
        openedApps={openedApps}
        store={store}
        settingsOpen={settingsOpen}
        settingsTab={settingsTab}
        onOpenSettings={handleOpenStudio}
        onCloseSettings={() => setSettingsOpen(false)}
        onControl={handleMediaControl}
        onOpenSpotifyDeck={openSmartDeck}
        onLaunchApp={handleLaunchApp}
      />

      {!activeDeck && (
        <DynamicNotch
          media={media}
          telemetry={telemetry}
          islandSettings={store.settings.island}
          accentColor={store.settings.theme.accentColor}
          onUpdateIsland={store.updateIsland}
          onControl={handleMediaControl}
          onSeek={handleSeek}
          onLaunchApp={handleLaunchApp}
          onOpenDeck={openSmartDeck}
          onOpenStudio={handleOpenStudio}
        />
      )}
    </div>
  );
}