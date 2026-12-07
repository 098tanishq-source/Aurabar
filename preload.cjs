const { contextBridge, ipcRenderer } = require('electron');

const api = {
  sendKey: (action) => ipcRenderer.send('send-key', action),
  seekMedia: (seconds) => ipcRenderer.send('seek-media', seconds),
  getLiveMedia: () => ipcRenderer.invoke('get-live-media'),
  onLiveMediaData: (callback) => {
    const handler = (_, data) => callback(data);
    ipcRenderer.on('live-media-data', handler);
    return () => ipcRenderer.removeListener('live-media-data', handler);
  },
  getYTMQueue: () => ipcRenderer.invoke('get-ytm-queue'),
  onYTMQueueData: (callback) => {
    const handler = (_, data) => callback(data);
    ipcRenderer.on('ytm-queue-data', handler);
    return () => ipcRenderer.removeListener('ytm-queue-data', handler);
  },
  playYTMQueueIndex: (index) => ipcRenderer.send('ytm-play-queue-index', index),
  onTelemetryData: (callback) => {
    const handler = (_, data) => callback(data);
    ipcRenderer.on('telemetry-data', handler);
    return () => ipcRenderer.removeListener('telemetry-data', handler);
  },
  onOpenSpotifyDeck: (callback) => {
    const handler = () => callback();
    ipcRenderer.on('open-spotify-deck', handler);
    return () => ipcRenderer.removeListener('open-spotify-deck', handler);
  },
  // Touch Control Center & System Controls
  setBrightness: (percent) => ipcRenderer.send('set-brightness', percent),
  setVolume: (percent) => ipcRenderer.send('set-volume', percent),
  toggleMute: (muted) => ipcRenderer.send('toggle-mute', muted),
  setPowerPlan: (mode) => ipcRenderer.send('set-power-plan', mode),
  systemAction: (action) => ipcRenderer.send('system-action', action),
  // Windows Main Screen Wallpaper Sync
  getWindowsWallpaper: () => ipcRenderer.invoke('get-windows-wallpaper'),
  // Clipboard & File Shelf
  getClipboardHistory: () => ipcRenderer.invoke('get-clipboard-history'),
  onClipboardHistory: (callback) => {
    const handler = (_, data) => callback(data);
    ipcRenderer.on('clipboard-history', handler);
    return () => ipcRenderer.removeListener('clipboard-history', handler);
  },
  copyText: (text) => ipcRenderer.send('copy-text', text),
  selectShelfFile: () => ipcRenderer.invoke('select-shelf-file'),
  openFilePath: (filePath) => ipcRenderer.send('open-file-path', filePath),
  // Active Window & App Morphing Profiles
  getActiveWindow: () => ipcRenderer.invoke('get-active-window'),
  onActiveWindowContext: (callback) => {
    const handler = (_, data) => callback(data);
    ipcRenderer.on('active-window-context', handler);
    return () => ipcRenderer.removeListener('active-window-context', handler);
  },
  triggerMacro: (action) => ipcRenderer.send('trigger-macro', action),
  // App Launcher
  launchApp: (config) => ipcRenderer.send('launch-app-target', config),
  launchAppTarget: (config) => ipcRenderer.send('launch-app-target', config),
  setVolumeStep: (dir) => ipcRenderer.send('set-volume-step', dir),
  selectExecutable: () => ipcRenderer.invoke('select-executable-file'),
  exitApp: () => ipcRenderer.send('exit-app')
};

contextBridge.exposeInMainWorld('electronAPI', api);
contextBridge.exposeInMainWorld('api', api);