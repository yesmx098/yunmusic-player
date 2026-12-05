/* ===== 云音音乐 渲染进程逻辑（仿 QQ 音乐浅色 UI） ===== */

// ---------- 内置歌单 ----------
const SH = "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-";
const BUILTIN_SONGS = [
  {
    name: "晨光漫步", artist: "SoundHelix", album: "示例专辑 · 电子",
    src: "music/song1.mp3", remote: SH + "1.mp3", badge: "独家",
    lyricText: "[00:00.00]云音音乐 · 示例曲目\n[00:12.00]晨光洒在窗台\n[00:24.00]微风轻轻吹过来\n[00:36.00]脚步跟着节拍\n[00:48.00]慢慢走进新的一天\n[01:00.00]这旋律 是清晨的问候\n[01:12.00]每一拍 都是自由的理由\n[01:24.00]晨光漫步 别停下脚步\n[01:36.00]让音乐陪着你走\n[02:00.00]云音音乐 · 享受此刻"
  },
  {
    name: "城市夜色", artist: "SoundHelix", album: "示例专辑 · 电子",
    src: "music/song2.mp3", remote: SH + "2.mp3", badge: "VIP",
    lyricText: "[00:00.00]云音音乐 · 示例曲目\n[00:14.00]霓虹点亮了街口\n[00:28.00]夜色温柔地流动\n[00:42.00]车窗外的风景\n[00:56.00]一帧一帧地闪过\n[01:10.00]这旋律 是夜晚的呼吸\n[01:24.00]每一拍 都是心跳的痕迹\n[01:38.00]城市夜色 别急着回家\n[01:52.00]让音乐陪着你飘\n[02:20.00]云音音乐 · 享受此刻"
  },
  {
    name: "云端之约", artist: "SoundHelix", album: "示例专辑 · 氛围",
    src: "music/song3.mp3", remote: SH + "3.mp3",
    lyricText: "[00:00.00]云音音乐 · 示例曲目\n[00:16.00]穿过云层的缝隙\n[00:32.00]阳光落满了阶梯\n[00:48.00]风把约定吹成诗\n[01:04.00]写在高高的天际\n[01:20.00]这旋律 是云端的心情\n[01:36.00]每一拍 都是最轻的飞行\n[01:52.00]云端之约 别忘了抬头\n[02:08.00]让音乐陪着你飞\n[02:40.00]云音音乐 · 享受此刻"
  },
  {
    name: "雨后街道", artist: "SoundHelix", album: "示例专辑 · 氛围",
    src: "music/song4.mp3", remote: SH + "4.mp3", badge: "VIP",
    lyricText: "[00:00.00]云音音乐 · 示例曲目\n[00:13.00]雨停后的街道\n[00:26.00]倒映着天空的蓝\n[00:39.00]水洼踩出小水花\n[00:52.00]像回到小时候\n[01:05.00]这旋律 是雨后的清爽\n[01:18.00]每一拍 都是潮湿的芬芳\n[01:31.00]雨后街道 慢慢地走吧\n[01:44.00]让音乐陪着你逛\n[02:10.00]云音音乐 · 享受此刻"
  },
  {
    name: "星河入梦", artist: "SoundHelix", album: "示例专辑 · 轻音乐",
    src: "music/song5.mp3", remote: SH + "5.mp3", badge: "独家",
    lyricText: "[00:00.00]云音音乐 · 示例曲目\n[00:18.00]关掉房间的灯\n[00:36.00]星河缓缓地降落\n[00:54.00]梦开始了航行\n[01:12.00]穿过银河的角落\n[01:30.00]这旋律 是睡前的心事\n[01:48.00]每一拍 都是温柔的包裹\n[02:06.00]星河入梦 晚安啦\n[02:24.00]让音乐陪着你睡\n[03:00.00]云音音乐 · 晚安"
  },
];

// 侧边栏歌单（视觉还原截图里的 2026/2025/Eason Chan/2024）
const PLAYLISTS = [
  { id: "p2026", name: "2026", grad: "linear-gradient(135deg,#8bb2f0,#5a7fd0)", songs: [0, 1] },
  { id: "p2025", name: "2025", grad: "linear-gradient(135deg,#f0b3c8,#cf6a8c)", songs: [2] },
  { id: "peason", name: "Eason Chan", grad: "linear-gradient(135deg,#2f3443,#565d70)", songs: [3] },
  { id: "p2024", name: "2024", grad: "linear-gradient(135deg,#f2d193,#d3a04e)", songs: [4] },
];

// 桌面端(Electron)用内置本地文件；网页版用在线音源
const IS_DESKTOP = !!window.desktop;
if (!IS_DESKTOP) document.body.classList.add("web");

let SONGS = [];            // 当前歌库（内置 + 本地）
let queue = [];            // 播放队列
let qIndex = -1;
let currentSong = null;
let playMode = "loop";     // loop | one | random
let liked = new Set();
let recent = [];
let currentView = "recommend";
let lyrics = [];
let isDragging = false;

const $ = (id) => document.getElementById(id);
const audio = $("audio");
const songKey = (s) => s.name + "|" + s.artist;
const COVER_GRADS = [
  "linear-gradient(135deg,#f6a4bc,#c94f72)",
  "linear-gradient(135deg,#7f9cf5,#4c6fd6)",
  "linear-gradient(135deg,#55d6be,#2ba58a)",
  "linear-gradient(135deg,#f2c94c,#d58a34)",
  "linear-gradient(135deg,#b39cf4,#7050c9)",
  "linear-gradient(135deg,#f2927f,#c25045)",
];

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
function escapeHtml(t) {
  return String(t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}
function coverStyle(song) {
  const i = song.coverIdx != null ? song.coverIdx : (songKey(song).length % COVER_GRADS.length);
  return "background:" + COVER_GRADS[i % COVER_GRADS.length];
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
    box.innerHTML = lyrics.map((l) => `<div class="lyric-line">${escapeHtml(l.line)}</div>`).join("");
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
  $("pb-vip").style.display = song.badge ? "" : "none";
  $("np-name").textContent = song.name;
  $("np-artist").textContent = song.artist + " · " + song.album;
  $("np-cover").classList.add("spin");
  updateLikeBtn();
  const k = songKey(song);
  if (!recent.includes(k)) recent.unshift(k);
  else { recent = recent.filter((x) => x !== k); recent.unshift(k); }
  persist();
  loadLyric(song);
  renderGrids();
  renderQueue();
  updateCounts();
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
function viewList(view) {
  if (view === "recommend") return SONGS;
  if (view === "rank") return SONGS.slice().sort((a, b) => (b.playCount || 0) - (a.playCount || 0));
  if (view === "like") return SONGS.filter((s) => liked.has(songKey(s)));
  if (view === "local") return SONGS.filter((s) => s.localPath || s.browserName);
  if (view === "listen") return SONGS.filter((s) => !s.localPath && !s.browserName).slice(0, 3);
  const pl = PLAYLISTS.find((p) => p.id === view);
  if (pl) return pl.songs.map((i) => SONGS[i]).filter(Boolean);
  return SONGS;
}
function viewMeta(view) {
  const titles = {
    recommend: null, rank: "排行榜", like: "我喜欢的音乐", recent: "最近播放",
    local: "本地和下载", listen: "试听列表",
  };
  if (titles[view] !== undefined) return titles[view];
  const pl = PLAYLISTS.find((p) => p.id === view);
  return pl ? "歌单 · " + pl.name : "歌单";
}

function switchView(v) {
  currentView = v;
  document.querySelectorAll(".nav-item, .quick-btn").forEach((n) =>
    n.classList.toggle("active", n.dataset.view === v)
  );
  document.querySelectorAll(".pl-item").forEach((n) =>
    n.classList.toggle("active", n.dataset.view === v)
  );
  const isRecommend = v === "recommend";
  $("page-recommend").style.display = isRecommend ? "" : "none";
  $("page-list").style.display = isRecommend ? "none" : "";
  if (!isRecommend) {
    $("list-title").textContent = viewMeta(v);
    $("list-sub").textContent = "";
  }
  renderGrids();
}

function filteredBySearch(list) {
  const kw = $("search-input").value.trim().toLowerCase();
  if (!kw) return list;
  return list.filter((s) => (s.name + s.artist + s.album).toLowerCase().includes(kw));
}

function renderGrid(gridEl, list) {
  gridEl.innerHTML = "";
  list.forEach((s, i) => {
    const card = document.createElement("div");
    card.className = "song-card" + (currentSong === s ? " playing" : "");
    const isLiked = liked.has(songKey(s));
    card.innerHTML =
      '<div class="card-cover" style="' + coverStyle(s) + '">' + escapeHtml(s.name[0]) +
      '<button class="cover-play" title="播放">▶</button></div>' +
      '<div class="card-meta">' +
        '<div class="card-name"><span class="t">' + escapeHtml(s.name) + "</span>" +
        (s.badge ? '<span class="badge">' + s.badge + "</span>" : "") + "</div>" +
        '<div class="card-artist">' + escapeHtml(s.artist) + "</div>" +
      "</div>" +
      '<button class="card-like' + (isLiked ? " liked" : "") + '" title="我喜欢">♥</button>';
    card.querySelector(".card-like").addEventListener("click", (e) => {
      e.stopPropagation();
      const k = songKey(s);
      if (liked.has(k)) liked.delete(k); else liked.add(k);
      persist(); updateLikeBtn(); renderGrids(); updateCounts();
    });
    card.addEventListener("click", (e) => {
      if (e.target.closest(".card-like")) return;
      setQueueByList(list, s);
    });
    gridEl.appendChild(card);
  });
}
function renderGrids() {
  renderGrid($("song-grid-recommend"), filteredBySearch(SONGS));
  if (currentView !== "recommend") {
    const list = filteredBySearch(viewList(currentView));
    renderGrid($("song-grid-list"), list);
    $("empty-tip").style.display = list.length ? "none" : "block";
  }
}

// ---------- 侧边栏 ----------
function renderPlList() {
  const box = $("pl-list");
  box.innerHTML = "";
  PLAYLISTS.forEach((p) => {
    const div = document.createElement("div");
    div.className = "pl-item" + (currentView === p.id ? " active" : "");
    div.dataset.view = p.id;
    div.innerHTML = '<div class="pl-cover" style="background:' + p.grad + '">' + escapeHtml(p.name[0]) + '</div><span class="pl-name">' + escapeHtml(p.name) + "</span>";
    div.addEventListener("click", () => switchView(p.id));
    box.appendChild(div);
  });
}
function updateCounts() {
  $("cnt-like").textContent = SONGS.filter((s) => liked.has(songKey(s))).length;
  $("cnt-recent").textContent = recent.length;
  $("cnt-listen").textContent = SONGS.filter((s) => !s.localPath && !s.browserName).length;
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
        renderQueue(); renderGrids();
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
function addLocalFile(f) {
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
async function importLocal() {
  if (!window.desktop) { $("file-input").click(); return; }
  const files = await window.desktop.chooseAudioFiles();
  for (const f of files) addLocalFile(f);
  if (files.length) switchView("local");
  renderGrids();
}

// ---------- 拖拽导入 ----------
function setupDrag() {
  document.addEventListener("dragover", (e) => { e.preventDefault(); });
  document.addEventListener("drop", (e) => {
    e.preventDefault();
    let added = false;
    for (const f of e.dataTransfer.files) {
      if (!/\.(mp3|flac|m4a|wav|ogg|aac|ape)$/i.test(f.name)) continue;
      addLocalFile(f);
      added = true;
    }
    if (added) switchView("local");
    renderGrids();
  });
  const input = $("file-input");
  if (input) input.addEventListener("change", () => {
    let added = false;
    for (const f of input.files) {
      if (!/\.(mp3|flac|m4a|wav|ogg|aac|ape)$/i.test(f.name)) continue;
      addLocalFile(f);
      added = true;
    }
    input.value = "";
    if (added) switchView("local");
    renderGrids();
  });
}

// ---------- 事件绑定 ----------
function bindEvents() {
  document.querySelectorAll(".nav-item, .quick-btn").forEach((n) =>
    n.addEventListener("click", () => switchView(n.dataset.view))
  );
  $("btn-add-pl").addEventListener("click", importLocal);
  $("btn-play-all").addEventListener("click", () => {
    const list = filteredBySearch(SONGS);
    if (list.length) setQueueByList(list, list[0]);
  });
  $("btn-play-all2").addEventListener("click", () => {
    const list = filteredBySearch(viewList(currentView));
    if (list.length) setQueueByList(list, list[0]);
  });
  document.querySelectorAll("#banner-row [data-play]").forEach((el) =>
    el.addEventListener("click", () => {
      const list = filteredBySearch(SONGS);
      if (list.length) setQueueByList(list, list[0]);
    })
  );
  $("btn-refresh").addEventListener("click", () => location.reload());
  $("search-input").addEventListener("input", renderGrids);
  $("btn-play").addEventListener("click", togglePlay);
  $("btn-next").addEventListener("click", () => nextSong(false));
  $("btn-prev").addEventListener("click", prevSong);

  // 播放模式
  const MODES = { loop: ["🔁", "列表循环"], one: ["🔂", "单曲循环"], random: ["🔀", "随机播放"] };
  function refreshModeBtn() {
    $("btn-mode").textContent = MODES[playMode][0];
    $("btn-mode").title = MODES[playMode][1];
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
    persist(); updateLikeBtn(); renderGrids(); updateCounts();
  });

  // 进度条
  audio.addEventListener("timeupdate", () => {
    if (!isDragging && audio.duration) {
      const pct = (audio.currentTime / audio.duration) * 100;
      $("progress-bar").style.width = pct + "%";
      $("time-cur").textContent = fmt(audio.currentTime);
    }
    updateLyricPosition(audio.currentTime);
    if (currentSong && !currentSong.dur && audio.duration) {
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
    const np = $("now-playing");
    np.classList.toggle("open");
    $("btn-lyric").classList.toggle("active", np.classList.contains("open"));
  });
  $("pb-cover").addEventListener("click", () => $("now-playing").classList.toggle("open"));
  $("np-close").addEventListener("click", () => {
    $("now-playing").classList.remove("open");
    $("btn-lyric").classList.remove("active");
  });

  // 桌面端窗口控制
  if (IS_DESKTOP && window.desktop.win) {
    $("win-min").addEventListener("click", () => window.desktop.win("minimize"));
    $("win-max").addEventListener("click", () => window.desktop.win("maximize"));
    $("win-close").addEventListener("click", () => window.desktop.win("close"));
  }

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
const BUILTIN_DUR = {};
function init() {
  SONGS = BUILTIN_SONGS.map((s, i) => ({
    ...s,
    url: IS_DESKTOP ? s.src : s.remote,
    dur: BUILTIN_DUR[s.name] || 0,
    coverIdx: i,
  }));
  bindEvents();
  renderPlList();
  updateCounts();
  switchView("recommend");
  renderQueue();
}
init();
