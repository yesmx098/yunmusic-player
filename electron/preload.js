const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('desktop', {
  chooseAudioFiles: () => ipcRenderer.invoke('choose-audio-files'),
  findLocalLyric: (p) => ipcRenderer.invoke('find-local-lyric', p),
  win: (action) => ipcRenderer.invoke('win-control', action)
});
