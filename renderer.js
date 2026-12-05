/* ===== 云音音乐 渲染进程逻辑 ===== */

// ---------- 内置歌单 ----------
const SH = "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-";
const BUILTIN_SONGS = [
  {
    name: "晨光漫步", artist: "SoundHelix", album: "示例专辑 · 电子",
    src: "music/song1.mp3", remote: SH + "1.mp3",
    lyricText: "[00:00.00]云音音乐 · 示例曲目\n[00:12.00]晨光洒在窗台\n[00:24.00]微风轻轻吹过来\n[00:36.00]脚步跟着节拍\n[00:48.00]慢慢走进新的一天\n[01:00.00]这旋律 是清晨的问候\n[01:12.00]每一拍 都是自由的理由\n[01:24.00]晨光漫步 别停下脚步\n[01:36.00]让音乐陪着你走\n[02:00.00]云音音乐 · 享受此刻"
  },
  {
    name: "城市夜色", artist: "SoundHelix", album: "示例专辑 · 电子",
    src: "music/song2.mp3", remote: SH + "2.mp3",
    lyricText: "[00:00.00]云音音乐 · 示例曲目\n[00:14.00]霓虹点亮了街口\n[00:28.00]夜色温柔地流动\n[00:42.00]车窗外的风景\n[00:56.00]一帧一帧地闪过\n[01:10.00]这旋律 是夜晚的呼吸\n[01:24.00]每一拍 都是心跳的痕迹\n[01:38.00]城市夜色 别急着回家\n[01:52.00]让音乐陪着你飘\n[02:20.00]云音音乐 · 享受此刻"
  },
  {
    name: "云端之约", artist: "SoundHelix", album: "示例专辑 · 氛围",
    src: "music/song3.mp3", remote: SH + "3.mp3",
    lyricText: "[00:00.00]云音音乐 · 示例曲目\n[00:16.00]穿过云层的缝隙\n[00:32.00]阳光落满了阶梯\n[00:48.00]风把约定吹成诗\n[01:04.00]写在高高的天际\n[01:20.00]这旋律 是云端的心情\n[01:36.00]每一拍 都是最轻的飞行\n[01:52.00]云端之约 别忘了抬头\n[02:08.00]让音乐陪着你飞\n[02:40.00]云音音乐 · 享受此刻"
  },
  {
    name: "雨后街道", artist: "SoundHelix", album: "示例专辑 · 氛围",
    src: "music/song4.mp3", remote: SH + "4.mp3",
    lyricText: "[00:00.00]云音音乐 · 示例曲目\n[00:13.00]雨停后的街道\n[00:26.00]倒映着天空的蓝\n[00:39.00]水洼踩出小水花\n[00:52.00]像回到小时候\n[01:05.00]这旋律 是雨后的清爽\n[01:18.00]每一拍 都是潮湿的芬芳\n[01:31.00]雨后街道 慢慢地走吧\n[01:44.00]让音乐陪着你逛\n[02:10.00]云音音乐 · 享受此刻"
  },
  {
    name: "星河入梦", artist: "SoundHelix", album: "示例专辑 · 轻音乐",
    src: "music/song5.mp3", remote: SH + "5.mp3",
    lyricText: "[00:00.00]云音音乐 · 示例曲目\n[00:18.00]关掉房间的灯\n[00:36.00]星河缓缓地降落\n[00:54.00]梦开始了航行\n[01:12.00]穿过银河的角落\n[01:30.00]这旋律 是睡前的心事\n[01:48.00]每一拍 都是温柔的包裹\n[02:06.00]星河入梦 晚安啦\n[02:24.00]让音乐陪着你睡\n[03:00.00]云音音乐 · 晚安"
  },
];

// 桌面端(Electron)用内置本地文件；网页版用在线音源
const IS_DESKTOP = !!window.desktop;

let SONGS = [];            // 当前歌库（内置 + 本地）
let queue = [];            // 播放队列（下标引用 song 对象）
let qIndex = -1;           // 当前播放位置
let currentSong = null;
let playMode = "loop";     // loop | one | random
let liked = new Set();     // 收藏 key: name|artist
let recent = [];           // 最近播放 key 数组
let currentView = "recommend";
let lyrics = [];           // [{t, line}]
let isDragging = false;

const $ = (id) => document.getElementById(id);
const audio = $("audio");
const songKey = (s) => s.name + "|" + s.artist;

// ---------- 持久化 ----------
try {
  liked = new Set(JSON.parse(localStorage.getItem("yy_liked") || "[]"));
  recent = JSON.parse(localStorage.getItem("yy_recent") || "[]");
  playMode = localStorage.getItem("yy_mode") || "loop";
} catch (e) { /* ignore */ }
function persist() {
  localStorage.setItem("yy_liked", JSON.stringify([...liked]));
  localStorage.setItem("yy_recent", JSON.stringify(recent.slice(0, 100)));
  localStorage.setItem("yy_mode", playMode);
}

// ---------- 工具 ----------
function fmt(sec) {
  if (!isFinite(sec)) return "00:00";
  const m = Math.floor(sec / 60), s = Math.floor(sec % 60);
  return String(m).padStart(2, "0") + ":" + String(s).padStart(2, "0");
}

// ---------- 歌词 ----------
function parseLRC(text) {
  const lines = [];
  text.split(/\r?\n/).forEach((raw) => {
    const matches = [...raw.matchAll(/\[(\d+):(\d+(?:\.\d+)?)\]/g)];
    const content = raw.replace(/\[[^\]]*\]/g, "").trim();
    if (matches.length && content) {
      matches.forEach((mt) => {
        lines.push({ t: parseInt(mt[1]) * 60 + parseFloat(mt[2]), line: content });
      });
    }
  });
  return lines.sort((a, b) => a.t - b.t);
}
async function loadLyric(song) {
  lyrics = [];
  const box = $("np-lyrics");
  try {
    let text = null;
    if (song.lyricText) {
      text = song.lyricText;
    } else if (song.localPath && window.desktop) {
      text = await window.desktop.findLocalLyric(song.localPath);
    }
    if (text) lyrics = parseLRC(text);
  } catch (e) { /* ignore */ }
  if (!lyrics.length) {
    box.innerHTML = '<div class="lyric-line current">纯音乐，请欣赏</div>';
  } else {
    box.innerHTML = lyrics.map((l) => `<div class="lyric-line">${l.line}</div>`).join("");
  }
}
function updateLyricPosition(cur) {
  if (!lyrics.length) return;
  let idx = -1;
  for (let i = 0; i < lyrics.length; i++) {
    if (lyrics[i].t <= cur) idx = i; else break;
  }
  const nodes = $("np-lyrics").querySelectorAll(".lyric-line");
  nodes.forEach((n, i) => n.classList.toggle("current", i === idx));
  if (idx >= 0 && nodes[idx]) {
    const box = $("np-lyrics");
    const target = nodes[idx].offsetTop - box.clientHeight / 2 + nodes[idx].offsetHeight / 2;
    box.scrollTo({ top: Math.max(0, target), behavior: "smooth" });
  }
}

// ---------- 播放控制 ----------
function playSong(song) {
  if (!song) return;
  currentSong = song;
  audio.src = song.url;
  audio.play().catch(() => {});
  $("btn-play").textContent = "⏸";
  $("pb-name").textContent = song.name;
  $("pb-artist").textContent = song.artist;
  $("np-name").textContent = song.name;
  $("np-artist").textContent = song.artist + " · " + song.album;
  $("np-cover").classList.add("spin");
  updateLikeBtn();
  const k = songKey(song);
  if (!recent.includes(k)) recent.unshift(k);
  else { recent = recent.filter((x) => x !== k); recent.unshift(k); }
  persist();
  loadLyric(song);
  renderList();
  renderQueue();
}
function togglePlay() {
  if (!currentSong) { if (queue.length) playSong(queue[0]); return; }
  if (audio.paused) { audio.play().catch(() => {}); $("btn-play").textContent = "⏸"; }
  else { audio.pause(); $("btn-play").textContent = "▶"; }
}
function nextSong(auto = false) {
  if (!queue.length) return;
  let ni;
  if (playMode === "one" && auto) ni = qIndex;
  else if (playMode === "random") ni = Math.floor(Math.random() * queue.length);
  else ni = (qIndex + 1) % queue.length;
  qIndex = ni;
  playSong(queue[qIndex]);
}
function prevSong() {
  if (!queue.length) return;
  qIndex = (qIndex - 1 + queue.length) % queue.length;
  playSong(queue[qIndex]);
}
function setQueueByList(list, startSong) {
  queue = list.slice();
  const i = queue.findIndex((s) => s === startSong);
  qIndex = i >= 0 ? i : 0;
  playSong(queue[qIndex]);
}

// ---------- 视图 ----------
const VIEW_META = {
  recommend: { title: "个性推荐", sub: "为你精心挑选的音乐", list: () => SONGS.filter((s) => !s.localPath), banner: true },
  rank: { title: "排行榜", sub: "热歌飙升榜 · 示例榜单", list: () => SONGS, banner: false },
  local: { title: "本地与下载", sub: "本地音乐文件", list: () => SONGS.filter((s) => s.localPath), banner: false },
  like: { title: "我喜欢", sub: "收藏的歌曲", list: () => SONGS.filter((s) => liked.has(songKey(s))), banner: false },
  recent: { title: "最近播放", sub: "你最近听过的歌", list: () => { const m = new Map(SONGS.map((s) => [songKey(s), s])); return recent.map((k) => m.get(k)).filter(Boolean); }, banner: false },
};
function switchView(v) {
  currentView = v;
  document.querySelectorAll(".nav-item").forEach((n) => n.classList.toggle("active", n.dataset.view === v));
  const meta = VIEW_META[v];
  $("view-title").textContent = meta.title;
  $("view-sub").textContent = meta.sub;
  $("banner").style.display = meta.banner ? "flex" : "none";
  renderList();
}

function filteredBySearch(list) {
  const kw = $("search-input").value.trim().toLowerCase();
  if (!kw) return list;
  return list.filter((s) => (s.name + s.artist + s.album).toLowerCase().includes(kw));
}

function renderList() {
  const meta = VIEW_META[currentView];
  const list = filteredBySearch(meta.list());
  const box = $("song-list");
  $("song-count").textContent = "共 " + list.length + " 首";
  $("empty-tip").style.display = list.length ? "none" : "block";
  box.innerHTML = "";
  list.forEach((s, i) => {
    const row = document.createElement("div");
    row.className = "song-row" + (currentSong && currentSong === s ? " playing" : "");
    const playingMark = currentSong === s ? '<span class="playing-anim">▶</span>' : "";
    const isLiked = liked.has(songKey(s));
    row.innerHTML =
      '<span class="col idx">' + (i + 1) + "</span>" +
      '<span class="col name"><span class="s-name">' + playingMark + escapeHtml(s.name) + "</span></span>" +
      '<span class="col artist"><span class="s-artist">' + escapeHtml(s.artist) + "</span></span>" +
      '<span class="col album"><span class="s-album">' + escapeHtml(s.album) + "</span></span>" +
      '<span class="col dur">' + fmt(s.dur) +
      '<button class="row-like' + (isLiked ? " liked" : "") + '" title="我喜欢">♥</button></span>';
    row.querySelector(".row-like").addEventListener("click", (e) => {
      e.stopPropagation();
      const k = songKey(s);
      if (liked.has(k)) liked.delete(k); else liked.add(k);
      persist();
      updateLikeBtn();
      renderList();
    });
    row.addEventListener("click", (e) => {
      if (e.target.closest(".row-like")) return;
      setQueueByList(list, s);
    });
    box.appendChild(row);
  });
}

function escapeHtml(t) {
  return String(t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

// ---------- 播放队列抽屉 ----------
function renderQueue() {
  const box = $("queue-list");
  $("queue-count").textContent = "(" + queue.length + ")";
  box.innerHTML = "";
  queue.forEach((s, i) => {
    const div = document.createElement("div");
    div.className = "queue-item" + (i === qIndex ? " playing" : "");
    div.innerHTML =
      (i === qIndex ? "♪ " : i + 1 + ". ") + escapeHtml(s.name) +
      '<span class="q-artist">' + escapeHtml(s.artist) + "</span>" +
      '<span class="q-del" title="移除">✕</span>';
    div.addEventListener("click", (e) => {
      if (e.target.classList.contains("q-del")) {
        queue.splice(i, 1);
        if (i < qIndex) qIndex--;
        else if (i === qIndex) { qIndex = Math.min(qIndex, queue.length - 1); }
        renderQueue(); renderList();
        return;
      }
      qIndex = i;
      playSong(s);
    });
    box.appendChild(div);
  });
}

// ---------- 收藏按钮 ----------
function updateLikeBtn() {
  const on = currentSong && liked.has(songKey(currentSong));
  $("btn-like").classList.toggle("liked", !!on);
}

// ---------- 本地导入 ----------
async function importLocal() {
  // 浏览器环境：用隐藏的文件选择器
  if (!window.desktop) { $("file-input").click(); return; }
  const files = await window.desktop.chooseAudioFiles();
  if (!files.length) return;
  for (const f of files) {
    if (SONGS.some((s) => s.localPath === f.path)) continue;
    SONGS.push({
      name: f.name, artist: "本地音乐", album: "本地文件 (" + f.ext.toUpperCase() + ")",
      dur: 0, url: f.url, localPath: f.path,
    });
  }
  if (currentView !== "local") switchView("local");
  renderList();
}

// ---------- 拖拽导入 ----------
function addLocalFile(f) {
  // f: Electron 文件对象(有 path) 或浏览器 File 对象
  const isBrowser = !f.path;
  const p = isBrowser ? null : f.path;
  const url = isBrowser ? URL.createObjectURL(f) : "file:///" + p.replace(/\\/g, "/");
  const name = f.name.replace(/\.[^.]+$/, "");
  if (SONGS.some((s) => (isBrowser ? s.browserName === f.name : s.localPath === p))) return;
  SONGS.push({
    name, artist: "本地音乐", album: "本地文件",
    dur: 0, url, localPath: p, browserName: isBrowser ? f.name : undefined,
  });
}
function setupDrag() {
  document.addEventListener("dragover", (e) => { e.preventDefault(); });
  document.addEventListener("drop", (e) => {
    e.preventDefault();
    for (const f of e.dataTransfer.files) {
      if (!/\.(mp3|flac|m4a|wav|ogg|aac|ape)$/i.test(f.name)) continue;
      addLocalFile(f);
    }
    switchView("local"); renderList();
  });
  // 浏览器文件选择器
  const input = $("file-input");
  if (input) input.addEventListener("change", () => {
    for (const f of input.files) {
      if (!/\.(mp3|flac|m4a|wav|ogg|aac|ape)$/i.test(f.name)) continue;
      addLocalFile(f);
    }
    input.value = "";
    switchView("local"); renderList();
  });
}

// ---------- 事件绑定 ----------
function bindEvents() {
  document.querySelectorAll(".nav-item").forEach((n) =>
    n.addEventListener("click", () => switchView(n.dataset.view))
  );
  $("btn-import").addEventListener("click", importLocal);
  $("btn-play-all").addEventListener("click", () => {
    const list = filteredBySearch(VIEW_META[currentView].list());
    if (list.length) setQueueByList(list, list[0]);
  });
  $("search-input").addEventListener("input", renderList);
  $("btn-play").addEventListener("click", togglePlay);
  $("btn-next").addEventListener("click", () => nextSong(false));
  $("btn-prev").addEventListener("click", prevSong);

  // 播放模式
  const MODES = { loop: ["🔁", "列表循环"], one: ["🔂", "单曲循环"], random: ["🔀", "随机播放"] };
  function refreshModeBtn() {
    $("btn-mode").textContent = MODES[playMode][0];
    $("btn-mode").title = MODES[playMode][1];
    $("btn-mode").classList.add("active");
  }
  $("btn-mode").addEventListener("click", () => {
    playMode = playMode === "loop" ? "one" : playMode === "one" ? "random" : "loop";
    refreshModeBtn(); persist();
  });
  refreshModeBtn();

  // 喜欢
  $("btn-like").addEventListener("click", () => {
    if (!currentSong) return;
    const k = songKey(currentSong);
    if (liked.has(k)) liked.delete(k); else liked.add(k);
    persist(); updateLikeBtn(); renderList();
  });

  // 进度条
  audio.addEventListener("timeupdate", () => {
    if (!isDragging && audio.duration) {
      const pct = (audio.currentTime / audio.duration) * 100;
      $("progress-bar").style.width = pct + "%";
      $("time-cur").textContent = fmt(audio.currentTime);
    }
    updateLyricPosition(audio.currentTime);
    if (currentSong && currentSong.localPath && !currentSong.dur && audio.duration) {
      currentSong.dur = audio.duration;
    }
  });
  audio.addEventListener("ended", () => nextSong(true));
  const pWrap = $("progress-wrap");
  function seek(e) {
    if (!audio.duration) return;
    const rect = pWrap.getBoundingClientRect();
    const pct = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
    audio.currentTime = pct * audio.duration;
    $("progress-bar").style.width = pct * 100 + "%";
  }
  pWrap.addEventListener("mousedown", (e) => { isDragging = true; seek(e); });
  window.addEventListener("mousemove", (e) => { if (isDragging) seek(e); });
  window.addEventListener("mouseup", () => { isDragging = false; });

  // 音量
  $("volume").addEventListener("input", (e) => { audio.volume = e.target.value / 100; });
  audio.volume = 0.8;

  // 队列
  $("btn-queue").addEventListener("click", () => $("queue-drawer").classList.toggle("open"));
  $("queue-clear").addEventListener("click", () => {
    queue = []; qIndex = -1; renderQueue();
  });

  // 歌词页
  $("btn-lyric").addEventListener("click", () => {
    $("now-playing").classList.toggle("open");
    $("pb-left").style.visibility = "hidden";
    setTimeout(() => { $("pb-left").style.visibility = "visible"; }, 100);
  });
  $("pb-left").addEventListener("dblclick", () => $("now-playing").classList.add("open"));
  $("pb-cover").addEventListener("click", () => $("now-playing").classList.toggle("open"));
  $("np-close").addEventListener("click", () => $("now-playing").classList.remove("open"));

  // 键盘
  window.addEventListener("keydown", (e) => {
    if (e.target.tagName === "INPUT") return;
    if (e.code === "Space") { e.preventDefault(); togglePlay(); }
    if (e.code === "ArrowRight") audio.currentTime += 5;
    if (e.code === "ArrowLeft") audio.currentTime -= 5;
  });

  setupDrag();
}

// ---------- 初始化 ----------
function init() {
  SONGS = BUILTIN_SONGS.map((s) => ({
    ...s,
    url: IS_DESKTOP ? s.src : s.remote,
    dur: BUILTIN_DUR[s.name] || 0,
  }));
  bindEvents();
  switchView("recommend");
  renderQueue();
}

// 内置曲目时长（秒），加载后由 audio 元数据校准不必需
const BUILTIN_DUR = {};
init();
