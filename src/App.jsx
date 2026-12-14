import React, { useState, useEffect, useCallback } from 'react';
import useAuraSettings from './store/useAuraSettings';
import HomeDashboard from './components/HomeDashboard';
import MediaDeck from './components/MediaDeck';
import DynamicNotch from './components/notch/DynamicNotch';

const makeIdleMedia = (source) => ({
  title: '',
  artist: '',
  album: '',
  status: 'Paused',
  isPlaying: false,
  position: 0,
  duration: 0,
  appId: '',
  source,
  albumCover: ''
});

function classifySource(data) {
  if (data?.source === 'spotify' || data?.source === 'ytmusic') return data.source;
  const appId = (data?.appId || '').toLowerCase();
  if (appId.includes('spotify')) return 'spotify';
  if (/(brave|chrome|msedge|edge|firefox|opera)/.test(appId)) return 'ytmusic';
  return 'other';
}

function getCalendarSnapshot() {
  const now = new Date();
  return {
    year: String(now.getFullYear()),
    monthNum: String(now.getMonth() + 1).padStart(2, '0'),
    monthFull: now.toLocaleString('en-US', { month: 'long' }),
    dayNum: now.getDate()
  };
}

export default function App() {
  const store = useAuraSettings();
  const [activeDeck, setActiveDeck] = useState(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settingsTab, setSettingsTab] = useState('widgets');

  const [media, setMedia] = useState(() => makeIdleMedia('spotify'));
  const [spotifyMedia, setSpotifyMedia] = useState(() => makeIdleMedia('spotify'));
  const [ytMusicMedia, setYtMusicMedia] = useState(() => makeIdleMedia('ytmusic'));
  const [ytmQueue, setYtmQueue] = useState({ connected: false, items: [] });

  const [telemetry, setTelemetry] = useState({
    cpu: 0,
    cpuGhz: '0.00',
    cpuTemp: 0,
    gpu: 0,
    gpuTemp: 0,
    ramUsed: '0.0',
    ramTotal: '0.0',
    ramPercent: 0,
    netDownBps: 0,
    netUpBps: 0,
    batteryPercent: 100,
    batteryCharging: false
  });

  const [calendarInfo, setCalendarInfo] = useState(getCalendarSnapshot);

  useEffect(() => {
    const timer = setInterval(() => setCalendarInfo(getCalendarSnapshot()), 30000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const api = window.electronAPI;
    if (!api) return undefined;

    const applyIncomingMedia = (data) => {
      if (!data) return;
      const src = classifySource(data);
      const isPlaying = typeof data.isPlaying === 'boolean' ? data.isPlaying : data.status === 'Playing';

      if (!data.title) {
        setMedia((prev) => ({ ...prev, status: 'Paused', isPlaying: false }));
        setSpotifyMedia((prev) => ({ ...prev, status: 'Paused', isPlaying: false }));
        setYtMusicMedia((prev) => ({ ...prev, status: 'Paused', isPlaying: false }));
        return;
      }

      const normalized = {
        title: data.title,
        artist: data.artist || '',
        album: data.album || '',
        status: isPlaying ? 'Playing' : 'Paused',
        isPlaying,
        position: typeof data.position === 'number' ? data.position : 0,
        duration: data.duration || 0,
        appId: data.appId || '',
        source: src,
        albumCover: data.albumCover || ''
      };

      setMedia(normalized);

      // Mutual exclusion: only one source can be actively Playing at a time
      if (src === 'spotify') {
        setSpotifyMedia(normalized);
        setYtMusicMedia((prev) => ({
          ...prev,
          status: 'Paused',
          isPlaying: data.ytmusicPlaying === true && !isPlaying
        }));
      } else if (src === 'ytmusic') {
        setYtMusicMedia(normalized);
        setSpotifyMedia((prev) => ({
          ...prev,
          status: 'Paused',
          isPlaying: data.spotifyPlaying === true && !isPlaying
        }));
      } else if (!isPlaying) {
        setSpotifyMedia((prev) => ({ ...prev, status: 'Paused', isPlaying: false }));
        setYtMusicMedia((prev) => ({ ...prev, status: 'Paused', isPlaying: false }));
      }
    };

    api.getLiveMedia?.().then(applyIncomingMedia);
    api.getYTMQueue?.().then((q) => Array.isArray(q?.items) && setYtmQueue(q));

    const unsubs = [
      api.onOpenSpotifyDeck?.(() => setActiveDeck('spotify')),
      api.onLiveMediaData?.(applyIncomingMedia),
      api.onYTMQueueData?.((q) => Array.isArray(q?.items) && setYtmQueue(q)),
      api.onTelemetryData?.((data) => data && typeof data === 'object' && setTelemetry((prev) => ({ ...prev, ...data })))
    ];

    return () => unsubs.forEach((fn) => typeof fn === 'function' && fn());
  }, []);

  const openSmartDeck = useCallback(() => {
    const src = classifySource(media);
    setActiveDeck(src === 'ytmusic' ? 'ytmusic' : 'spotify');
  }, [media]);

  const handleMediaControl = useCallback((action, targetSource = null) => {
    if (action === 'play-pause') {
      const target = targetSource || activeDeck || classifySource(media);
      const flip = (m) => {
        const nextPlaying = !m.isPlaying;
        return { ...m, status: nextPlaying ? 'Playing' : 'Paused', isPlaying: nextPlaying };
      };
      setMedia(flip);
      if (target === 'spotify') {
        setSpotifyMedia((m) => {
          const updated = flip(m);
          if (updated.isPlaying) setYtMusicMedia((yt) => ({ ...yt, status: 'Paused', isPlaying: false }));
          return updated;
        });
      } else if (target === 'ytmusic') {
        setYtMusicMedia((m) => {
          const updated = flip(m);
          if (updated.isPlaying) setSpotifyMedia((sp) => ({ ...sp, status: 'Paused', isPlaying: false }));
          return updated;
        });
      }
    }
    window.electronAPI?.sendKey?.(action);
  }, [activeDeck, media]);

  const handleSeek = useCallback((sec) => {
    setMedia((m) => ({ ...m, position: sec }));
    setSpotifyMedia((m) => (activeDeck === 'spotify' ? { ...m, position: sec } : m));
    setYtMusicMedia((m) => (activeDeck === 'ytmusic' ? { ...m, position: sec } : m));
    window.electronAPI?.seekMedia?.(sec);
  }, [activeDeck]);

  const handleLaunchApp = useCallback((appConfig) => {
    const lower = (appConfig?.name || '').toLowerCase();
    if (lower === 'spotify') { setActiveDeck('spotify'); return; }
    if (lower === 'yt music' || lower === 'youtube music') { setActiveDeck('ytmusic'); return; }
    window.electronAPI?.launchApp?.(appConfig);
  }, []);

  const handleOpenStudio = useCallback((tab = 'widgets') => {
    setSettingsTab(tab);
    setSettingsOpen(true);
  }, []);

  return (
    <div style={{ width: '100%', height: '100%', position: 'relative', overflow: 'hidden' }}>
      {activeDeck && (
        <MediaDeck
          source={activeDeck}
          media={activeDeck === 'spotify' ? spotifyMedia : ytMusicMedia}
          queue={ytmQueue}
          onClose={() => setActiveDeck(null)}
          onControl={(action) => handleMediaControl(action, activeDeck)}
          onSeek={handleSeek}
          onPlayQueueIndex={(idx) => window.electronAPI?.playYTMQueueIndex?.(idx)}
        />
      )}

      <HomeDashboard
        calendarInfo={calendarInfo}
        telemetry={telemetry}
        media={media}
        spotifyPlaying={Boolean(spotifyMedia.isPlaying)}
        ytMusicPlaying={Boolean(ytMusicMedia.isPlaying)}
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