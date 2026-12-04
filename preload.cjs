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
  onTelemetryData: (callback) => {
    const handler = (_, data) => callback(data);
    ipcRenderer.on('telemetry-data', handler);
    return () => ipcRenderer.removeListener('telemetry-data', handler);
  },
  launchApp: (config) => ipcRenderer.send('launch-app-target', config),
  setVolumeStep: (dir) => ipcRenderer.send('set-volume-step', dir),
  selectExecutable: () => ipcRenderer.invoke('select-executable-file'),
  exitApp: () => ipcRenderer.send('exit-app')
};

contextBridge.exposeInMainWorld('electronAPI', api);
contextBridge.exposeInMainWorld('api', api);