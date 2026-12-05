const { app, BrowserWindow, ipcMain, dialog, shell } = require('electron');
const path = require('path');

let win = null;

function createWindow() {
  win = new BrowserWindow({
    width: 1240,
    height: 820,
    minWidth: 980,
    minHeight: 640,
    title: '云音音乐',
    backgroundColor: '#14181f',
    autoHideMenuBar: true,
    icon: path.join(__dirname, '..', 'icon.png'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      spellcheck: false
    }
  });

  win.loadFile(path.join(__dirname, '..', 'index.html'));
  win.setMenuBarVisibility(false);

  // 防止页面标题覆盖窗口名
  win.on('page-title-updated', (e) => e.preventDefault());
}

app.whenReady().then(() => {
  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

// 选择本地音频文件
ipcMain.handle('choose-audio-files', async () => {
  const result = await dialog.showOpenDialog(win, {
    title: '添加本地音乐',
    filters: [
      { name: '音频文件', extensions: ['mp3', 'flac', 'm4a', 'wav', 'ogg', 'aac', 'ape'] }
    ],
    properties: ['openFile', 'multiSelections']
  });
  if (result.canceled) return [];
  return result.filePaths.map((p) => ({
    path: p,
    url: 'file:///' + p.replace(/\\/g, '/'),
    name: path.basename(p, path.extname(p)),
    ext: path.extname(p).slice(1)
  }));
});

// 为本地文件选择同名歌词（.lrc）
ipcMain.handle('find-local-lyric', async (_e, audioPath) => {
  const lrc = audioPath.replace(/\.[^.]+$/, '.lrc');
  try {
    const fs = require('fs');
    if (fs.existsSync(lrc)) return fs.readFileSync(lrc, 'utf-8');
  } catch (err) { /* ignore */ }
  return null;
});

// 自定义窗口控制（最小化/最大化/关闭）
ipcMain.handle('win-control', (_e, action) => {
  const win = BrowserWindow.getAllWindows()[0];
  if (!win) return;
  if (action === 'minimize') win.minimize();
  else if (action === 'maximize') win.isMaximized() ? win.unmaximize() : win.maximize();
  else if (action === 'close') win.close();
});
