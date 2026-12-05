# 云音音乐 (YunMusic) 🎵

仿 QQ 音乐风格的在线音乐播放器 —— 深色 UI + 标志性绿色主题，纯前端实现，无需安装。

## ✨ 功能

- **播放控制**：播放/暂停、上/下一首、进度条拖拽、音量调节、空格键快捷播放
- **播放模式**：列表循环 / 单曲循环 / 随机播放
- **歌词页**：LRC 歌词解析 + 自动滚动高亮
- **播放队列**：抽屉式队列管理，切歌、移除、清空
- **本地音乐**：点击"＋添加本地音乐"或直接拖拽音频文件进窗口（mp3/flac/m4a/wav 等），浏览器本地播放，不上传服务器
- **我的音乐**：我喜欢（红心收藏）、最近播放，localStorage 持久化
- **搜索**：按歌曲/歌手/专辑实时过滤
- **个性推荐 / 排行榜**视图与推荐横幅

## 🎧 内置示例曲目

内置 5 首来自 [SoundHelix](https://www.soundhelix.com) 的免费示例纯音乐（M. Schürger 作曲生成），并附演示歌词。

## 🚀 运行

### 网页版
直接用浏览器打开部署页面即可（音频来自在线音源）。

### 桌面版（可选）
仓库同时保留了 Electron 桌面端代码（`electron/` 目录），本地打包 exe 后使用内置音乐文件：

```bash
cd electron
npm install
npx electron-packager . YunMusic --platform=win32 --arch=x64 --out=dist --overwrite
```

## 🛠️ 技术栈

原生 HTML / CSS / JavaScript，无任何框架与构建依赖；桌面端基于 Electron 33。

## 📄 许可

代码 MIT；示例音乐版权归 SoundHelix（M. Schürger）所有，可免费使用。
