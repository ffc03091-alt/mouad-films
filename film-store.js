// Mouad Films — منطق الصفحة (البيانات في films-data.js)
const DATA = window.FILMS_DATA || { movies: [], tv: [] };
const ALL = [...DATA.movies, ...DATA.tv];

const SITE = "https://watchseries.bar";

function slug(text) {
  return String(text || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

const WATCH_URL = (item) =>
  SITE + (item.type === "movie" ? "/movie/" : "/tv/") + slug(item.title) + "/" + item.id;

const GENRE_AR = {
  Action: "أكشن", Adventure: "مغامرة", Animation: "أنيميشن", Comedy: "كوميديا", Crime: "جريمة",
  Documentary: "وثائقي", Drama: "دراما", Family: "عائلي", Fantasy: "فانتازيا", History: "تاريخي",
  Horror: "رعب", Music: "موسيقى", Mystery: "غموض", Romance: "رومانسي",
  "Science Fiction": "خيال علمي", "TV Movie": "تلفزيوني", Thriller: "إثارة", War: "حرب", Western: "غربي"
};

const genreAr = (g) => GENRE_AR[g] || g;
const typeAr = (t) => (t === "movie" ? "فيلم" : "مسلسل");

const state = { type: "all", genre: null, search: "", shown: 24 };

const grid = document.getElementById("grid");
const genresBar = document.getElementById("genres");
const searchInput = document.getElementById("search-input");
const loadMoreWrap = document.getElementById("load-more-wrap");
const modal = document.getElementById("modal");

function matches(item) {
  if (state.type !== "all" && item.type !== state.type) return false;
  if (state.genre && !(item.genres || []).includes(state.genre)) return false;
  if (state.search.trim()) {
    const q = state.search.trim().toLowerCase();
    const hay = [item.title, ...(item.genres || []).map(genreAr)].join(" ").toLowerCase();
    if (!hay.includes(q)) return false;
  }
  return true;
}

function cardHTML(item) {
  const poster = item.posterLocal
    ? `<img src="${item.posterLocal}" alt="${item.title}" loading="lazy" />`
    : '<span class="fallback">🎞️</span>';
  const stars = item.rating ? "★ " + item.rating.toFixed(1) : "—";
  return `
    <article class="movie-card" data-id="${item.type}:${item.id}">
      <div class="poster">
        <span class="quality">${item.type === "movie" ? "🎬 فيلم" : "📺 مسلسل"}</span>
        <span class="rating-badge">${stars}</span>
        ${poster}
      </div>
      <div class="movie-body">
        <h3>${item.title}</h3>
        <p class="meta">${item.year || "—"} • ${(item.genres || []).map(genreAr).slice(0, 2).join(" / ")}</p>
      </div>
    </article>`;
}

function render() {
  const visible = ALL.filter(matches);
  if (!visible.length) {
    grid.innerHTML = '<div class="empty-state">لا يوجد نتائج مطابقة. جرب بحثاً آخر.</div>';
    loadMoreWrap.style.display = "none";
    return;
  }
  grid.innerHTML = visible.slice(0, state.shown).map(cardHTML).join("");
  loadMoreWrap.style.display = visible.length > state.shown ? "block" : "none";
}

function renderGenres() {
  const counts = new Map();
  ALL.filter((i) => state.type === "all" || i.type === state.type).forEach((i) =>
    (i.genres || []).forEach((g) => counts.set(g, (counts.get(g) || 0) + 1))
  );
  const top = [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 9);
  genresBar.innerHTML =
    `<button class="chip ${state.genre === null ? "active" : ""}" data-genre="">كل التصنيفات</button>` +
    top.map(([g, n]) => `<button class="chip ${state.genre === g ? "active" : ""}" data-genre="${g}">${genreAr(g)} <span style="opacity:.6">${n}</span></button>`).join("");
}

genresBar.addEventListener("click", (event) => {
  const chip = event.target.closest(".chip");
  if (!chip) return;
  state.genre = chip.dataset.genre || null;
  state.shown = 24;
  renderGenres();
  render();
});

document.getElementById("tabs").addEventListener("click", (event) => {
  const btn = event.target.closest(".tab-btn");
  if (!btn) return;
  document.querySelectorAll(".tab-btn").forEach((b) => b.classList.toggle("active", b === btn));
  state.type = btn.dataset.type;
  state.genre = null;
  state.shown = 24;
  document.getElementById("grid-title").textContent =
    state.type === "movie" ? "الأفلام" : state.type === "tv" ? "المسلسلات" : "الأفلام والمسلسلات";
  renderGenres();
  render();
});

searchInput.addEventListener("input", (event) => {
  state.search = event.target.value;
  state.shown = 24;
  render();
});

document.getElementById("load-more").addEventListener("click", () => {
  state.shown += 24;
  render();
});

// ---- مشغّل الفيديو: مصادر الفيديو حسب الفيلم ----
// كل مصدر: { label, url, type, direct } — المستخدم يقدر يزيد روابط أفلامه هنا.
// {id} كايتبدل برقم TMDB، والـ type كايكون "movie" ولا "tv".
const SOURCES = [
  // سيرفرات WatchSeries الأصلية — كاتفتح داخل الموقع نفسو (iframe)
  { label: "WatchSeries VixSrc", direct: false, url: "https://vixsrc.to/{type}/{id}" },
  { label: "WatchSeries VidNest", direct: false, url: "https://vidnest.fun/{type}/{id}" },
  // فيديو مباشر (MP4) كايتشغّل فمشغّل الموقع
  // { label: "سيرفر 3", direct: true, url: "https://cdn.example.com/films/{id}.mp4" }
];

// ▶️ ملفات الفيديو المباشرة ديالك: كل مفتاح = رقم TMDB، والقيمة = رابط MP4 ولا HLS.
// مثال: const DIRECT = { "1588626": "https://cdn.mysite.com/films/shazam.mp4" };
const DIRECT = {};

function findDirect(url) {
  for (const key of Object.keys(DIRECT)) {
    if (url.includes("/" + key) || url.endsWith(String(key))) return DIRECT[key];
  }
  return "";
}

function sourcesFor(item) {
  return SOURCES.map((s) => ({
    ...s,
    url: String(s.url).replace(/\{id\}/g, item.id).replace(/\{type\}/g, item.type)
  }));
}

const player = document.getElementById("player");

// دعم ملفات HLS (.m3u8) فالمتصفحات اللي ماعندهاهاش (Chrome, Firefox)
let hls = null;
if (player.canPlayType("application/vnd.apple.mpegurl") === "" && location.protocol !== "file:") {
  const s = document.createElement("script");
  s.src = "https://cdn.jsdelivr.net/npm/hls.js@1/dist/hls.min.js";
  s.onload = () => {
    if (window.Hls && window.Hls.isSupported()) {
      hls = new window.Hls({ enableWorker: true });
      player._hls = hls;
    }
  };
  document.head.appendChild(s);
}
const playerMsg = document.getElementById("player-msg");
const sourceList = document.getElementById("player-sources");

function stopPlayer() {
  const frame = document.getElementById("embed-frame");
  if (frame) frame.remove();
  const bar = document.getElementById("player-bar");
  if (bar) bar.remove();
  try { player.pause(); } catch (e) {}
  if (hls) { try { hls.stopLoad(); } catch (e) {} }
  player.removeAttribute("src");
  player.load();
  player.dataset.empty = "1";
  sourceList.innerHTML = "";
}

function showMessage(text) {
  player.dataset.empty = "1";
  playerMsg.style.display = "block";
  playerMsg.textContent = text;
}

function playUrl(url, label) {
  if (!url) return;
  const frame = document.getElementById("embed-frame");
  if (frame) frame.remove();
  playerMsg.style.display = "none";
  player.dataset.empty = "0";
  player.src = url;
  player.dataset.source = label || "";
  const p = player.play();
  if (p && p.catch) p.catch(() => {});
}

// ▶️ المشغّل داخل الموقع: الفيديو كايتشغّل مباشرة فالمساحة ديالنا (iframe)
// وكاتبين فهاد النافذة حجب الإعلانات + منع النوافذ المنبثقة.
function playEmbed(url, label) {
  player.dataset.empty = "1";
  playerMsg.style.display = "none";
  const box = document.querySelector(".player-box");
  let frame = document.getElementById("embed-frame");
  if (!frame) {
    frame = document.createElement("iframe");
    frame.id = "embed-frame";
    frame.title = "مشغّل الفيلم";
    frame.allow = "autoplay; fullscreen; encrypted-media; picture-in-picture";
    frame.allowFullscreen = true;
    frame.setAttribute("referrerpolicy", "origin");
    box.appendChild(frame);
  }
  frame.style.display = "block";
  frame.src = url;
  frame.dataset.source = label || "";

  let bar = document.getElementById("player-bar");
  if (!bar) {
    bar = document.createElement("div");
    bar.id = "player-bar";
    bar.className = "player-bar";
    bar.innerHTML = "<span>🛡️ الإعلانات المنبثقة محجوبة</span>" +
      "<button type='button' class='btn btn-ghost' data-fullscreen>⛶ شاشة كاملة</button>";
    box.appendChild(bar);
    bar.querySelector("[data-fullscreen]").addEventListener("click", () => {
      if (box.requestFullscreen) box.requestFullscreen().catch(() => {});
    });
  }
}

// ⚽ قسم المباريات: الجدول + فتح البث المباشر داخل مشغّل الموقع (iframe محجوب الإعلانات)
(function initMatches() {
  const list = document.getElementById("match-list");
  const tabs = document.getElementById("match-days");
  const data = window.MATCHES_DATA;
  if (!list || !tabs || !data || !Array.isArray(data.days)) return;
  let currentDay = "today";

  const esc = (s) => String(s == null ? "" : s);

  function card(m) {
    const el = document.createElement("button");
    el.type = "button";
    el.className = "match-card" + (m.status === "live" ? " is-live" : "");
    const mid = m.status === "finished"
      ? "<b>" + esc(m.score || "—") + "</b><small>انتهت</small>"
      : m.status === "live"
        ? "<b>" + esc(m.score || "0 - 0") + "</b><span class='live-tag'>● مباشر</span>"
        : "<b>" + esc(m.time || "--:--") + "</b><small>" + esc(m.stat || "لم تبدأ بعد") + "</small>";
    el.innerHTML =
      "<div class='match-teams'>" +
        "<div class='match-team'><img alt='' loading='lazy' src='" + esc(m.homeLogo) + "'><span>" + esc(m.home) + "</span></div>" +
        "<div class='match-mid'>" + mid + "</div>" +
        "<div class='match-team'><img alt='' loading='lazy' src='" + esc(m.awayLogo) + "'><span>" + esc(m.away) + "</span></div>" +
      "</div>" +
      "<div class='match-foot'><span>" + esc(m.league || "مباراة") + "</span>" +
      "<span class='play-chip'>▶ " + (m.status === "soon" ? "صفحة البث" : "شاهد البث") + "</span></div>";
    el.addEventListener("click", () => openMatch(m));
    return el;
  }

  function render() {
    const day = data.days.find((d) => d.key === currentDay) || data.days[0];
    list.innerHTML = "";
    const items = (day && day.matches) || [];
    if (!items.length) {
      const p = document.createElement("p");
      p.className = "match-empty";
      p.textContent = "ماكايناش مباريات مسجّلة فهاد اليوم دابا.";
      list.appendChild(p);
      return;
    }
    for (const m of items) list.appendChild(card(m));
  }

  tabs.addEventListener("click", (e) => {
    const b = e.target.closest("button[data-day]");
    if (!b) return;
    currentDay = b.dataset.day;
    tabs.querySelectorAll("button[data-day]").forEach((x) => x.classList.toggle("active", x === b));
    render();
  });

  // فتح المباراة فالمشغّل: iframe مباشر بلا تفعيل إعلانات + باب ديال الرجوع
  function openMatch(m) {
    const modal = document.getElementById("modal");
    document.getElementById("modal-title").textContent = m.home + " 🆚 " + m.away;
    document.getElementById("modal-meta").innerHTML =
      "<span>⚽ " + esc(m.league || "مباراة") + "</span><span>" + esc(m.time || "") + "</span>" +
      "<span>" + (m.status === "live" ? "🔴 مباشر" : m.status === "finished" ? "انتهت" : "لم تبدأ بعد") + "</span>";
    document.getElementById("modal-desc").textContent =
      "تعرض المباراة داخل الموقع. الإعلانات والنوافذ المنبثقة محجوبة فالمشغّل.";
    document.getElementById("player-sources").innerHTML = "";
    modal.classList.add("open");
    document.body.style.overflow = "hidden";
    playEmbed(m.url, "بث مباشر");
  }

  render();
})();

// كاتمنع النقر الأيمن على الفيديو (بعض السيرفرات كاتستعملو للإعلانات)
document.addEventListener("contextmenu", (event) => {
  if (event.target.closest && event.target.closest(".player-box")) event.preventDefault();
});


player.addEventListener("error", () => {
  const code = player.error && player.error.code;
  const label = player.dataset.source || "المصدر";
  player.dataset.empty = "1";
  playerMsg.style.display = "block";
  playerMsg.textContent =
    "تعذّر تشغيل «" + label + "» (كود " + (code || "?") + "). جرب مصدرا آخر، ولا شغّل فيلما من جهازك.";
});

// فيديو تجريبي باش نتأكد أن المشغّل خدام
const SAMPLE = "https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4";

function openModal(item) {
  document.getElementById("modal-title").textContent = item.title;
  const meta = [
    item.rating ? `★ ${item.rating.toFixed(1)} (${item.votes || 0})` : null,
    item.year || null,
    typeAr(item.type),
    (item.genres || []).map(genreAr).join(" • ")
  ].filter(Boolean);
  document.getElementById("modal-meta").innerHTML = meta.map((m) => `<span>${m}</span>`).join("");
  document.getElementById("modal-desc").textContent = item.overview || "لا يوجد وصف متاح لهذا العنوان.";
  document.getElementById("source-link").href = WATCH_URL(item);

  stopPlayer();
  const list = sourcesFor(item);
  if (!list.length) {
    showMessage("لسا ماكاينش فيديو مرتبط بهاد العنوان. تقدر تشغّل فيلماً من جهازك، ولا تجرب الفيديو التجريبي.");
    sourceList.className = "source-list";
    sourceList.innerHTML = `<button type="button" id="play-sample">▶ تجربة المشغّل (فيديو تجريبي)</button>`;
  } else {
    sourceList.className = "source-list";
    sourceList.innerHTML = list
      .map((s, i) => `<button type="button" data-src="${i}">▶ ${s.label} <small>${s.direct ? "mp4" : "embed"}</small></button>`)
      .join("");
  }

  modal.classList.add("open");
}

// اختيار مصدر
sourceList.addEventListener("click", (event) => {
  const sample = event.target.closest("#play-sample");
  if (sample) { playUrl(SAMPLE, "sample"); return; }
  const btn = event.target.closest("[data-src]");
  if (!btn) return;
  const item = currentItem;
  if (!item) return;
  const src = sourcesFor(item)[Number(btn.dataset.src)];
  if (!src) return;
  if (src.direct) playUrl(src.url, src.label);
  else playEmbed(src.url, src.label);
});

// اختيار فيديو من الجهاز
document.getElementById("file-picker").addEventListener("change", (event) => {
  const file = event.target.files && event.target.files[0];
  if (!file) return;
  playUrl(URL.createObjectURL(file), file.name);
});

let currentItem = null;
grid.addEventListener("click", (event) => {
  const card = event.target.closest(".movie-card");
  if (!card) return;
  const item = ALL.find((m) => `${m.type}:${m.id}` === card.dataset.id);
  if (!item) return;
  currentItem = item;
  openModal(item);
});


function closeModal() {
  modal.classList.remove("open");
  stopPlayer();
}
document.getElementById("modal-close").addEventListener("click", closeModal);
modal.addEventListener("click", (event) => { if (event.target === modal) closeModal(); });
document.addEventListener("keydown", (event) => { if (event.key === "Escape") closeModal(); });

// ---- Hero: أفضل فيلم حسب التقييم × الشعبية ----
(function renderHero() {
  const score = (m) => (m.rating || 0) * Math.log10((m.votes || 0) + 10);
  const hero = DATA.movies.slice().sort((a, b) => score(b) - score(a))[0] || ALL[0];
  if (!hero) return;
  document.getElementById("hero-title").textContent = hero.title;
  document.getElementById("hero-meta").innerHTML = [
    hero.rating ? `<span class="rating">★ ${hero.rating.toFixed(1)}</span>` : "",
    hero.year || "",
    typeAr(hero.type),
    (hero.genres || []).map(genreAr).slice(0, 3).join(" • ")
  ].join("");
  document.getElementById("hero-desc").textContent = hero.overview || "";
  if (hero.backdrop) {
    document.getElementById("hero").style.background =
      `linear-gradient(90deg, rgba(11,15,23,0.95) 25%, rgba(11,15,23,0.55) 60%, rgba(11,15,23,0.15) 100%), url("${hero.backdrop}") center/cover no-repeat`;
  }
  document.getElementById("hero-play").addEventListener("click", () => { currentItem = hero; openModal(hero); });
  document.getElementById("hero-link").href = WATCH_URL(hero);
})();

renderGenres();
render();

/* ---------------- Anime (Anime3rb) ---------------- */
(function initAnime() {
  const data = (window.ANIME_DATA && window.ANIME_DATA.items) || [];
  const grid = document.getElementById("anime-grid");
  const genresBar = document.getElementById("anime-genres");
  const moreBtn = document.getElementById("anime-more");
  const countEl = document.getElementById("anime-count");
  if (!grid || !data.length) return;

  const state = { genre: "الكل", shown: 24 };

  const counts = new Map();
  data.forEach((a) => (a.genres || []).forEach((g) => counts.set(g, (counts.get(g) || 0) + 1)));
  const topGenres = [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 10).map((e) => e[0]);
  if (countEl) countEl.textContent = data.length + " عنوان";

  function card(a) {
    const img = a.posterLocal
      ? '<img src="' + a.posterLocal + '" alt="' + a.title + '" loading="lazy" />'
      : '<span class="fallback">🍥</span>';
    const link = "https://anime3rb.com/titles/" + a.slug;
    return (
      '<article class="movie-card anime-card" data-href="' + link + '">' +
      '<div class="poster"><span class="quality">🍥 أنمي</span>' + img + "</div>" +
      '<div class="movie-body"><h3>' + a.title + "</h3>" +
      '<p class="meta">' + (a.genres || []).slice(0, 2).join(" / ") + "</p></div></article>"
    );
  }

  function render() {
    const visible = state.genre === "الكل" ? data : data.filter((a) => (a.genres || []).includes(state.genre));
    grid.innerHTML = visible.slice(0, state.shown).map(card).join("");
    if (moreBtn) moreBtn.parentElement.style.display = visible.length > state.shown ? "block" : "none";
  }

  genresBar.innerHTML = ["الكل", ...topGenres]
    .map((g) => '<button type="button" data-genre="' + g + '" class="' + (g === state.genre ? "active" : "") + '">' + g + "</button>")
    .join("");

  genresBar.addEventListener("click", (e) => {
    const b = e.target.closest("button[data-genre]");
    if (!b) return;
    state.genre = b.dataset.genre;
    state.shown = 24;
    [...genresBar.children].forEach((n) => n.classList.toggle("active", n === b));
    render();
  });
  grid.addEventListener("click", (e) => {
    const c = e.target.closest(".anime-card");
    if (c && c.dataset.href) window.open(c.dataset.href, "_blank", "noopener");
  });
  if (moreBtn) moreBtn.addEventListener("click", () => { state.shown += 24; render(); });
  render();
})();
