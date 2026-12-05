import React, { useState, useEffect } from 'react';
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
  // null | 'spotify' | 'ytmusic'
  const [activeDeck, setActiveDeck] = useState(null);
  const [openedApps, setOpenedApps] = useState([]);
  const [volume, setVolume] = useState(74);

  const [media, setMedia] = useState(IDLE_SPOTIFY);
  const [spotifyMedia, setSpotifyMedia] = useState(IDLE_SPOTIFY);
  const [ytMusicMedia, setYtMusicMedia] = useState(IDLE_YTMUSIC);
  const [ytmQueue, setYtmQueue] = useState({ connected: false, items: [] });

  const [telemetry, setTelemetry] = useState({
    cpu: 18,
    cpuGhz: '2.60',
    cpuTemp: 25,
    ramUsed: '11.4',
    ramTotal: '15.7',
    ramPercent: 58
  });

  const [currentTime, setCurrentTime] = useState('21:23');
  const [calendarInfo, setCalendarInfo] = useState({
    year: '2026',
    monthNum: '12',
    monthFull: 'DECEMBER',
    dayNum: 5
  });

  useEffect(() => {
    const updateDateTime = () => {
      const now = new Date();
      setCurrentTime(`${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`);
      setCalendarInfo({
        year: String(now.getFullYear()),
        monthNum: String(now.getMonth() + 1).padStart(2, '0'),
        monthFull: now.toLocaleString('en-US', { month: 'long' }).toUpperCase(),
        dayNum: now.getDate()
      });
    };
    updateDateTime();
    const timer = setInterval(updateDateTime, 5000);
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

  const openSmartDeck = () => {
    const src = classifySource(media);
    if (src === 'ytmusic') {
      setOpenedApps((prev) => (prev.includes('YT Music') ? prev : [...prev, 'YT Music']));
      setActiveDeck('ytmusic');
    } else {
      setOpenedApps((prev) => (prev.includes('Spotify') ? prev : [...prev, 'Spotify']));
      setActiveDeck('spotify');
    }
  };

  const handleVolumeChange = (newVol) => {
    const clamped = Math.min(100, Math.max(0, newVol));
    setVolume(clamped);
    window.electronAPI?.setVolumeStep?.(newVol > volume ? 'up' : 'down');
  };

  const handleMediaControl = (action) => {
    if (action === 'play-pause') {
      const flip = (m) => {
        const nextPlaying = m.status !== 'Playing';
        return { ...m, status: nextPlaying ? 'Playing' : 'Paused', isPlaying: nextPlaying };
      };
      setMedia(flip);
      if (activeDeck === 'spotify') setSpotifyMedia(flip);
      if (activeDeck === 'ytmusic') setYtMusicMedia(flip);
    }
    window.electronAPI?.sendKey?.(action);
  };

  const handleSeek = (sec) => {
    setMedia((m) => ({ ...m, position: sec }));
    if (activeDeck === 'spotify') setSpotifyMedia((m) => ({ ...m, position: sec }));
    if (activeDeck === 'ytmusic') setYtMusicMedia((m) => ({ ...m, position: sec }));
    window.electronAPI?.seekMedia?.(sec);
  };

  const handleLaunchApp = (appConfig) => {
    const appName = appConfig?.name || '';
    const lower = appName.toLowerCase();

    if (appName) {
      setOpenedApps((prev) => (prev.includes(appName) ? prev : [...prev, appName]));
    }

    if (lower === 'spotify') {
      setActiveDeck('spotify');
      return;
    }

    if (lower === 'yt music' || lower === 'youtube music') {
      setActiveDeck('ytmusic');
      return;
    }

    window.electronAPI?.launchApp?.(appConfig);
  };

  return (
    <div style={{ width: '100vw', height: '100vh', position: 'relative', overflow: 'hidden', userSelect: 'none' }}>
      {activeDeck === 'spotify' && (
        <SpotifyCarThing
          media={spotifyMedia}
          onClose={() => setActiveDeck(null)}
          onControl={handleMediaControl}
          onSeek={handleSeek}
          volume={volume}
          onVolumeChange={handleVolumeChange}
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
        currentTime={currentTime}
        calendarInfo={calendarInfo}
        telemetry={telemetry}
        media={media}
        openedApps={openedApps}
        onControl={handleMediaControl}
        onOpenSpotifyDeck={openSmartDeck}
        onLaunchApp={handleLaunchApp}
      />

      {!activeDeck && (
        <DynamicNotch
          media={media}
          telemetry={telemetry}
          onControl={handleMediaControl}
          onSeek={handleSeek}
          onLaunchApp={handleLaunchApp}
          onOpenDeck={openSmartDeck}
        />
      )}
    </div>
  );
}