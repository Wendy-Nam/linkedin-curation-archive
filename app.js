/* =============================================================
 *  Wendy's LinkedIn Curation — app.js
 *  Home · BUILD/GROW/CONNECT · KO/EN (EN = full archive) · sort · resume
 * ============================================================= */
(function () {
  "use strict";

  const { profile, worlds, categories, posts, resume } = window.SITE;
  const catMap   = Object.fromEntries(categories.map((c) => [c.id, c]));
  const worldMap = Object.fromEntries(worlds.map((w) => [w.id, w]));
  const HOT = 100;

  const EXT = '<svg class="ic-ext" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17 17 7M9 7h8v8"/></svg>';
  const CHEV = '<svg class="tree-chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>';
  const wic = (p) => `<svg class="tree-world-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
  const WORLD_ICONS = {
    build:   wic('<polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/>'),
    grow:    wic('<path d="M7 20h10"/><path d="M12 20c0-7 2-9 7-9-1 5-3 7-7 7z"/><path d="M12 16C12 10 9 8 4 8c1 5 3 7 8 7z"/>'),
    connect: wic('<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.6" y1="13.5" x2="15.4" y2="17.5"/><line x1="15.4" y1="6.5" x2="8.6" y2="10.5"/>'),
  };
  const SUB_EN = {
    "딸깍 시리즈": "One-Click Series", "RAG·콘텐츠 자동화": "RAG & Content", "세일즈": "Sales", "시장 이해": "Market",
    "성장 과정": "Growth", "글로벌 도전기": "Going Global", "실패와 전환점": "Failures & Pivots",
    "언급 & 응원": "Mentions & Cheers", "커뮤니티": "Community",
    "설치·세팅": "Setup", "업무 자동화": "Automation", "리서치·발굴": "Research & Prospecting", "커리어": "Career", "추천·소개": "Recommendations",
  };

  /* state */
  let view     = { kind: "home", world: "", cat: "", sub: "" };
  let query    = "";
  let lang     = localStorage.getItem("lang") || "ko";
  let sortMode = localStorage.getItem("sort") || "popular";

  const $ = (id) => document.getElementById(id);
  const els = {
    sidebar: $("sidebar"), overlay: $("sidebar-overlay"), menuBtn: $("mobile-menu-btn"),
    catTree: $("cat-tree"),
    year: $("sidebar-year"),
    mainControls: document.querySelector(".main-controls"),
    sectionTitle: $("section-title"), postCount: $("post-count"),
    postList: $("post-list"), empty: $("empty-state"), emptyMsg: $("empty-msg"),
    clearSearch: $("clear-search"), search: $("search"), sortToggle: $("sort-toggle"),
    themeD: $("theme-toggle"), themeM: $("theme-toggle-m"), langD: $("lang-toggle"), langM: $("lang-toggle-m"),
    modal: $("resume-modal"), modalClose: $("resume-close"), resumeLang: $("resume-lang"),
    resumeVer: $("resume-version"), resumePreview: $("resume-preview"),
    resumeDl: $("resume-download"),
  };

  /* helpers */
  // 붙어 있는 중간점(·)은 양옆에 얇은 공백(U+2009)을 넣어 표시 — "데이터·AI" → "데이터 · AI"
  // escAttr: 속성값(href, data-*, value)용 — 원본 그대로 이스케이프만
  const escAttr = (s) => String(s).replace(/[&<>"']/g, (m) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m]));
  // esc: 화면 표시용 — 붙어 있는 중간점(·) 양옆에 얇은 공백(U+2009). 속성값에는 쓰지 말 것 (필터 값이 바뀜)
  const dots = (s) => String(s).replace(/(\S)·(?=\S)/g, "$1\u2009·\u2009");
  const esc = (s) => escAttr(dots(s));
  const isEn = () => lang === "en";
  const isHot = (p) => (p.reactions || 0) >= HOT;
  const visiblePosts = () => (isEn() ? posts : posts.filter((p) => p.avail !== "en"));
  const pTitle = (p) => (isEn() ? p.title_en || p.title : p.title);
  const pSum = (p) => (isEn() ? p.summary_en || p.summary : p.summary);
  const catLabel = (c) => (isEn() ? c.label_en || c.label : c.label);
  const worldLabel = (w) => (isEn() ? w.label_en || w.label : w.label);
  const worldTag = (w) => (isEn() ? w.tagline_en || w.tagline : w.tagline);
  const subLabel = (s) => (isEn() ? (SUB_EN[s] || s) : s);

  const T = {
    home: () => (isEn() ? "Home" : "홈"),
    all: () => (isEn() ? "All posts" : "전체 글"),
    popular: () => (isEn() ? "Popular" : "인기 글"),
    recent: () => (isEn() ? "Recent" : "최근 글"),
    allThemes: () => (isEn() ? "All" : "전체"),
    kudosIntro: () => (isEn()
      ? "What actually changed after setting up an AI agent together — in their own words, linked to the original posts."
      : "AI 에이전트를 함께 셋업한 뒤 실제로 무엇이 달라졌는지, 직접 남긴 원문과 링크입니다."),
    kudosNote: () => (isEn() ? "Quotes are taken from posts the authors published publicly." : "※ 인용문은 본인들이 공개 게시한 원문에서 그대로 옮겼습니다."),
    kudosHome: () => (isEn() ? "What people say" : "#남서아_미담"),
    seeAll: () => (isEn() ? "See all" : "전체 보기"),
    li: () => (isEn() ? "Original post" : "원문 보기"),
    search: () => (isEn() ? "Search…" : "글 검색…"),
    read: () => (isEn() ? "Open" : "원문"),
    empty: () => (isEn() ? "No results." : "검색 결과가 없습니다."),
    showAll: () => (isEn() ? "Show all" : "전체 보기"),
    hot: () => (isEn() ? "Hot" : "인기"),
    resume: () => (isEn() ? "Resume" : "이력서"),
    posts: (n) => (isEn() ? `${n} posts` : `${n}개`),
    sortPop: () => (isEn() ? "Popular" : "인기순"),
    sortNew: () => (isEn() ? "Recent" : "최신순"),
    curated: () => (isEn() ? "Featured" : "대표 글"),
    browse: () => (isEn() ? "Browse all posts" : "전체 글 둘러보기"),
  };

  const countAll = () => visiblePosts().length;
  const countPopular = () => visiblePosts().filter(isHot).length;
  const RECENT_N = 12;
  const recentPosts = () => [...visiblePosts()].filter((p) => p.date && p.cat !== "kudos" && p.cat !== "network").sort((a, b) => b.date.localeCompare(a.date)).slice(0, RECENT_N);
  const pWho = (p) => (isEn() ? p.who_en || p.who : p.who) || "";
  const pRole = (p) => (isEn() ? p.role_en || p.role : p.role) || "";
  const pMetric = (p) => (isEn() ? p.metric_en || p.metric : p.metric) || "";
  const pUrl = (p) => (isEn() && p.url_en) ? p.url_en : p.url;
  const countWorld = (w) => visiblePosts().filter((p) => w.cats.includes(p.cat)).length;
  const countCat = (id) => visiblePosts().filter((p) => p.cat === id).length;
  const countSub = (id, s) => visiblePosts().filter((p) => p.cat === id && p.sub === s).length;
  const SUB_ORDER = ["설치·세팅", "업무 자동화", "리서치·발굴", "커리어", "추천·소개"];
  const subRank = (x) => { const i = SUB_ORDER.indexOf(x); return i < 0 ? 99 : i; };
  const subsOf = (id) => [...new Set(visiblePosts().filter((p) => p.cat === id && p.sub).map((p) => p.sub))].sort((a, b) => subRank(a) - subRank(b));

  /* theme / lang */
  const isDark = () => document.documentElement.getAttribute("data-theme") === "dark";
  function applyTheme(dark) {
    document.documentElement.setAttribute("data-theme", dark ? "dark" : "light");
    localStorage.setItem("theme", dark ? "dark" : "light");
    [els.themeD, els.themeM].forEach((b) => { if (!b) return; b.querySelector(".icon-sun").style.display = dark ? "" : "none"; b.querySelector(".icon-moon").style.display = dark ? "none" : ""; });
  }
  function applyLang(l) {
    lang = l; localStorage.setItem("lang", lang);
    document.documentElement.setAttribute("data-lang", lang);
    [els.langD, els.langM].forEach((c) => { if (c) c.querySelectorAll("button").forEach((b) => b.classList.toggle("active", b.dataset.lang === lang)); });
    els.search.placeholder = T.search();
    els.clearSearch.textContent = T.showAll();
    els.emptyMsg.textContent = T.empty();
    els.sortToggle.querySelector('[data-sort="popular"]').textContent = T.sortPop();
    els.sortToggle.querySelector('[data-sort="recent"]').textContent = T.sortNew();
    view = { kind: "home", world: "", cat: "", sub: "" };
    query = ""; els.search.value = "";
    renderTree(); render(); renderProfileMini();
  }

  /* ── sidebar tree (text only, minimal) ── */
  function row(opts) {
    const b = document.createElement("button");
    b.className = "tree-row " + (opts.cls || "") + (opts.active ? " active" : "");
    b.innerHTML = `<span class="tree-label">${esc(opts.label)}</span>` + (opts.count != null ? `<span class="tree-count">${opts.count}</span>` : "");
    if (opts.onClick) b.addEventListener("click", opts.onClick);
    return b;
  }
  function renderTree() {
    const t = els.catTree; t.innerHTML = "";
    t.appendChild(row({ cls: "tree-top", label: T.home(), active: view.kind === "home", onClick: () => navigate({ kind: "home" }) }));
    t.appendChild(row({ cls: "tree-top", label: T.all(), count: countAll(), active: view.kind === "all", onClick: () => navigate({ kind: "all" }) }));
    t.appendChild(row({ cls: "tree-top", label: T.recent(), active: view.kind === "recent", onClick: () => navigate({ kind: "recent" }) }));

    worlds.forEach((w) => {
      if (countWorld(w) === 0) return;
      const wActive = view.kind === "world" && view.world === w.id;
      const open = true; // 카테고리는 항상 펼쳐 둠 — 클릭 한 번 덜
      const wrap = document.createElement("div"); wrap.className = "tree-world-wrap" + (open ? " open" : "");
      const head = document.createElement("button");
      head.className = "tree-world" + (open ? " open" : "") + (wActive ? " active" : "");
      head.innerHTML = `<span class="tree-world-text"><span class="tree-world-label">${esc(worldLabel(w))}</span></span><span class="tree-count">${countWorld(w)}</span>`;
      head.title = worldTag(w);
      head.addEventListener("click", () => navigate({ kind: "world", world: w.id }));
      wrap.appendChild(head);

      if (open) w.cats.forEach((cid) => {
        const cat = catMap[cid]; if (!cat || countCat(cid) === 0) return;
        const subs = subsOf(cid);
        const catActive = view.kind === "cat" && view.cat === cid;
        const cb = row({ cls: "tree-cat" + (subs.length ? " has-subs" : ""), label: catLabel(cat), count: countCat(cid), active: catActive && !view.sub, onClick: () => navigate({ kind: "cat", cat: cid, sub: "" }) });
        if (subs.length) cb.classList.toggle("expanded", catActive);
        wrap.appendChild(cb);
        if (subs.length && catActive) {
          const sw = document.createElement("div"); sw.className = "tree-subs open";
          subs.forEach((s) => {
            const sb = document.createElement("button");
            sb.className = "tree-sub" + (view.sub === s ? " active" : "");
            sb.innerHTML = `<span class="tree-label">${esc(subLabel(s))}</span><span class="tree-count">${countSub(cid, s)}</span>`;
            sb.addEventListener("click", (e) => { e.stopPropagation(); navigate({ kind: "cat", cat: cid, sub: s }); });
            sw.appendChild(sb);
          });
          wrap.appendChild(sw);
        }
      });
      t.appendChild(wrap);
    });
  }

  function navigate(v) {
    view = { kind: v.kind, world: v.world || "", cat: v.cat || "", sub: v.sub || "" };
    query = ""; els.search.value = "";
    closeSidebar(); renderTree(); render();
  }

  /* ── filtering + sort ── */
  function currentList() {
    let list = visiblePosts();
    if (view.kind === "recent") return recentPosts();
    if (view.kind === "popular") list = list.filter(isHot);
    else if (view.kind === "world") { const w = worldMap[view.world]; if (w) list = list.filter((p) => w.cats.includes(p.cat)); }
    else if (view.kind === "cat") { list = list.filter((p) => p.cat === view.cat); if (view.sub) list = list.filter((p) => p.sub === view.sub); }
    const q = query.trim().toLowerCase();
    if (q) list = list.filter((p) => [p.title, p.title_en, p.summary, p.summary_en, p.sub].filter(Boolean).some((t) => t.toLowerCase().includes(q)));
    if (view.kind === "cat" && (view.cat === "kudos" || view.cat === "build")) return [...list].sort((a, b) => (b.date || "").localeCompare(a.date || ""));
    return sortList(list);
  }
  function sortList(list) {
    const byDate = (a, b) => (b.date || "").localeCompare(a.date || "");
    return sortMode === "popular"
      ? [...list].sort((a, b) => (b.reactions || 0) - (a.reactions || 0) || byDate(a, b))
      : [...list].sort(byDate);
  }

  /* ── row ── */
  function rowHTML(p, opt) {
    const cat = catMap[p.cat] || { label: p.cat };
    const tags = [];
    if (opt.showCat) tags.push(`<span class="row-tag">${esc(catLabel(cat))}</span>`);
    if (p.who) tags.push(`<span class="row-tag">${esc(pWho(p))}</span>`);
    if (opt.showSub && p.sub) tags.push(`<span class="row-tag row-tag-sub">${esc(subLabel(p.sub))}</span>`);
    return `
      <a class="post-row" href="${escAttr((isEn() && p.url_en) ? p.url_en : p.url)}" target="_blank" rel="noopener noreferrer" role="listitem">
        <div class="post-row-main">
          ${(tags.length || p.date) ? `<div class="post-row-tags">${tags.join("")}${p.date ? `<span class="row-date">${esc(p.date)}</span>` : ""}</div>` : ""}
          <div class="post-row-title">${esc(pTitle(p))}${isHot(p) ? `<span class="row-hot">${esc(T.hot())}</span>` : ""}</div>
          <div class="post-row-summary">${esc(pSum(p))}</div>
        </div>
        <span class="row-go" aria-hidden="true">${EXT}</span>
      </a>`;
  }

  /* ── 남서아 미담: 인용 카드 / 행 ── */
  const AVA = '<span class="k-ava" aria-hidden="true"><svg viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="9" r="4"/><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7z"/></svg></span>';
  function kPerson(p) {
    return `<div class="k-person">${AVA}<div class="k-person-text"><div class="k-name">${esc(pWho(p))}</div>${pRole(p) ? `<div class="k-role">${esc(pRole(p))}</div>` : ""}<a class="k-link" href="${escAttr(pUrl(p))}" target="_blank" rel="noopener noreferrer">${esc(T.li())}${EXT}</a></div></div>`;
  }
  function kCardHTML(p) {
    return `<article class="k-card">
        <span class="k-mark" aria-hidden="true">“</span>
        <div class="k-card-quote">“${esc(pSum(p) || pTitle(p))}”</div>
        <div class="k-card-head">${esc(pTitle(p))}</div>
        ${kPerson(p)}
      </article>`;
  }
  function kRowHTML(p) {
    return `<article class="k-row" role="listitem">
        ${kPerson(p)}
        <div class="k-body">
          <div class="k-meta">${p.sub ? `<span class="k-theme">${esc(subLabel(p.sub))}</span>` : ""}${p.date ? `<span class="k-date">${esc(p.date)}</span>` : ""}</div>
          <div class="k-head">${esc(pTitle(p))}</div>
          ${pSum(p) ? `<p class="k-quote">“${esc(pSum(p))}”</p>` : ""}
        </div>
      </article>`;
  }
  function kudosHTML(list) {
    const subs = subsOf("kudos");
    const chips = `<div class="chips" role="group">
        <button class="chip${view.sub ? "" : " active"}" data-sub="">${esc(T.allThemes())} <span>${countCat("kudos")}</span></button>
        ${subs.map((s) => `<button class="chip${view.sub === s ? " active" : ""}" data-sub="${escAttr(s)}">${esc(subLabel(s))} <span>${countSub("kudos", s)}</span></button>`).join("")}
      </div>`;
    const pins = view.sub ? [] : list.filter((p) => p.pin).sort((a, b) => a.pin - b.pin);
    const rest = list.filter((p) => !pins.includes(p));
    return `<p class="k-intro">${esc(T.kudosIntro())}</p>${chips}
      ${pins.length ? `<div class="k-cards">${pins.map(kCardHTML).join("")}</div>` : ""}
      <div class="k-rows">${rest.map(kRowHTML).join("")}</div>
      <p class="k-note">${esc(T.kudosNote())}</p>`;
  }

  /* ── 만든 것: 포트폴리오 카드 ── */
  function buildHTML(list) {
    return `<div class="b-grid">${list.map((p) => `
      <article class="b-card">
        ${pMetric(p) ? `<div class="b-metric">${esc(pMetric(p))}</div>` : ""}
        <h3 class="b-title">${esc(pTitle(p))}</h3>
        <p class="b-sum">${esc(pSum(p))}</p>
        ${p.stack ? `<div class="b-stack">${p.stack.map((x) => `<span>${esc(x)}</span>`).join("")}</div>` : ""}
        <div class="b-links">
          ${(p.links || []).map((l) => `<a class="b-link b-link-primary" href="${escAttr(l.url)}" target="_blank" rel="noopener noreferrer">${esc(l.label)}${EXT}</a>`).join("")}
          <a class="b-link" href="${escAttr(pUrl(p))}" target="_blank" rel="noopener noreferrer">${esc(isEn() ? "LinkedIn post" : "링크드인 글")}${EXT}</a>
        </div>
      </article>`).join("")}</div>`;
  }

  /* ── home ── */
  function homeHTML() {
    const feat = visiblePosts().filter((p) => p.featured).sort((a, b) => a.featured - b.featured);
    const hot = feat.length ? feat : sortList(visiblePosts().filter(isHot)).slice(0, 6);
    const kudosN = countCat("kudos");
    const kudosPins = visiblePosts().filter((p) => p.cat === "kudos" && p.pin).sort((a, b) => a.pin - b.pin);
    const ava = profile.photo;
    return `
      <section class="home">
        <div class="home-hero">
          <div class="home-avatar" id="home-avatar">${esc(profile.initials || "·")}</div>
          <h1 class="home-name">${esc(isEn() ? (profile.name_en || profile.name) : profile.name)}</h1>
          ${(isEn() ? profile.tagline_en : profile.tagline) ? `<p class="home-tagline">${esc(isEn() ? profile.tagline_en : profile.tagline)}</p>` : ""}
          <div class="home-stats">
            <span><b>${countAll() - countCat("kudos") - countCat("network")}</b>${esc(isEn() ? " posts" : " 편의 글")}</span>
            <span><b>${kudosN}</b>${esc(isEn() ? " testimonials" : " 편의 후기")}</span>
            ${profile.followers ? `<span><b>${Math.floor(profile.followers / 1000).toLocaleString()},000+</b>${esc(isEn() ? " followers" : " 팔로워")}</span>` : ""}
          </div>
          ${(isEn() ? profile.bio_en : profile.bio) ? `<p class="home-bio">${esc(isEn() ? profile.bio_en : profile.bio)}</p>` : ""}
          <div class="home-actions">
            <a class="hbtn hbtn-primary" href="${escAttr(profile.linkedin)}" target="_blank" rel="noopener noreferrer"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/></svg>LinkedIn</a>
            ${profile.github ? `<a class="hbtn" href="${escAttr(profile.github)}" target="_blank" rel="noopener noreferrer"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 8.98 8.205 10.018.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12"/></svg>GitHub</a>` : ""}
            ${(isEn() && profile.medium) ? `<a class="hbtn" href="${escAttr(profile.medium)}" target="_blank" rel="noopener noreferrer"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M13.54 12a6.8 6.8 0 01-6.77 6.82A6.8 6.8 0 010 12a6.8 6.8 0 016.77-6.82A6.8 6.8 0 0113.54 12zM20.96 12c0 3.54-1.51 6.42-3.38 6.42-1.87 0-3.39-2.88-3.39-6.42s1.52-6.42 3.39-6.42 3.38 2.88 3.38 6.42M24 12c0 3.17-.53 5.75-1.19 5.75-.66 0-1.19-2.58-1.19-5.75s.53-5.75 1.19-5.75C23.47 6.25 24 8.83 24 12z"/></svg>Medium</a>` : ""}
            <button class="hbtn" id="home-resume" type="button"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>${esc(T.resume())}</button>
          </div>
          ${kudosN ? `<button class="home-kudos" id="home-kudos" type="button"><span class="home-kudos-tag">#남서아_미담</span><span>${esc(isEn() ? `${kudosN} AI agent setup testimonials` : `AI 에이전트 셋업 후기 ${kudosN}편`)}</span>${EXT}</button>` : ""}
        </div>
        <nav class="home-chips" aria-label="categories">${categories.filter((c) => countCat(c.id)).map((c) => `<button class="chip" type="button" data-cat="${escAttr(c.id)}">${esc(catLabel(c))} <span>${countCat(c.id)}</span></button>`).join("")}</nav>
        <div class="home-section-head">
          <span class="home-section-title">${esc(T.curated())}</span>
          <button class="home-browse" id="home-browse" type="button">${esc(T.browse())} ${EXT}</button>
        </div>
        <div class="home-list">${hot.map((p) => rowHTML(p, { showCat: true, showSub: false })).join("")}</div>
        ${kudosPins.length ? `<div class="home-section-head">
          <span class="home-section-title">${esc(T.kudosHome())}</span>
          <button class="home-browse" type="button" data-cat="kudos">${esc(T.seeAll())} ${EXT}</button>
        </div>
        <div class="k-cards">${kudosPins.map(kCardHTML).join("")}</div>` : ""}
      </section>`;
  }

  /* ── render ── */
  function render() {
    const home = view.kind === "home";
    document.querySelector(".main-top").style.display = home ? "none" : "";
    const plainList = view.kind === "recent" || (view.kind === "cat" && (view.cat === "kudos" || view.cat === "build"));
    els.sortToggle.style.display = plainList ? "none" : "";

    if (home) {
      els.empty.hidden = true;
      els.postList.hidden = false;
      els.postList.innerHTML = homeHTML();
      const av = els.postList.querySelector("#home-avatar");
      if (av) { const img = new Image(); img.onload = () => { av.textContent = ""; av.appendChild(img); }; img.src = profile.photo; }
      const rb = els.postList.querySelector("#home-resume"); if (rb) rb.addEventListener("click", openResume);
      const kb = els.postList.querySelector("#home-kudos"); if (kb) kb.addEventListener("click", () => navigate({ kind: "cat", cat: "kudos" }));
      els.postList.querySelectorAll("[data-cat]").forEach((b) => b.addEventListener("click", () => navigate({ kind: "cat", cat: b.dataset.cat })));
      const bb = els.postList.querySelector("#home-browse"); if (bb) bb.addEventListener("click", () => navigate({ kind: "all" }));
      return;
    }

    const list = currentList();
    const q = query.trim();
    let title = T.all();
    if (q) title = `"${q}"`;
    else if (view.kind === "popular") title = T.popular();
    else if (view.kind === "recent") title = T.recent();
    else if (view.kind === "world") { const w = worldMap[view.world]; title = w ? worldLabel(w) : ""; }
    else if (view.kind === "cat") { const c = catMap[view.cat]; title = c ? catLabel(c) : view.cat; if (view.sub) title += " · " + subLabel(view.sub); }
    els.sectionTitle.textContent = dots(title);
    els.postCount.textContent = T.posts(list.length);

    const empty = list.length === 0;
    els.empty.hidden = !empty; els.postList.hidden = empty;
    if (empty) { els.postList.innerHTML = ""; return; }

    if (view.kind === "all" && !q) {
      let html = "";
      worlds.forEach((w) => {
        const wp = list.filter((p) => w.cats.includes(p.cat)); if (!wp.length) return;
        html += `<div class="group-world"><span class="group-world-label">${esc(worldLabel(w))}</span><span class="group-world-tag">${esc(worldTag(w))}</span></div>`;
        w.cats.forEach((cid) => {
          const cp = wp.filter((p) => p.cat === cid); if (!cp.length) return;
          html += `<div class="group-cat"><span>${esc(catLabel(catMap[cid]))}</span><span class="group-cat-count">${cp.length}</span></div>`;
          html += cp.map((p) => rowHTML(p, { showCat: false, showSub: false })).join("");
        });
      });
      els.postList.innerHTML = html; return;
    }
    const inCat = view.kind === "cat";
    if (inCat && !q && view.cat === "kudos") {
      els.postList.innerHTML = kudosHTML(list);
      els.postList.querySelectorAll(".chip[data-sub]").forEach((b) => b.addEventListener("click", () => navigate({ kind: "cat", cat: "kudos", sub: b.dataset.sub })));
      return;
    }
    if (inCat && !q && view.cat === "build") { els.postList.innerHTML = buildHTML(list); return; }
    els.postList.innerHTML = list.map((p) => rowHTML(p, { showCat: !inCat, showSub: !(inCat && view.sub) })).join("");
  }

  /* ── mobile sidebar ── */
  function openSidebar() { els.sidebar.classList.add("open"); els.overlay.classList.add("visible"); els.overlay.style.display = "block"; els.menuBtn.setAttribute("aria-expanded", "true"); document.body.style.overflow = "hidden"; }
  function closeSidebar() { els.sidebar.classList.remove("open"); els.overlay.classList.remove("visible"); document.body.style.overflow = ""; if (els.menuBtn) els.menuBtn.setAttribute("aria-expanded", "false"); setTimeout(() => { els.overlay.style.display = ""; }, 220); }

  /* ── resume modal ── */
  let rLang = "ko";
  let curResumePath = "", curResumeName = "";
  const resumeFilesFor = (l) => (resume.files || []).filter((f) => f.lang === l);
  function populateResumeVersions() {
    const files = resumeFilesFor(rLang);
    els.resumeVer.innerHTML = files.length
      ? files.map((f) => `<option value="${escAttr(f.path)}">${esc(isEn() ? f.label_en || f.label : f.label)}</option>`).join("")
      : `<option value="">${isEn() ? "(no resume)" : "(이력서 없음)"}</option>`;
    els.resumeVer.disabled = !files.length;
  }
  function openResume() {
    rLang = resumeFilesFor(lang).length ? lang : ((resume.files[0] && resume.files[0].lang) || "ko");
    els.resumeLang.querySelectorAll("button").forEach((b) => b.classList.toggle("active", b.dataset.rlang === rLang));
    populateResumeVersions();
    const dlLabel = els.resumeDl.querySelector('.dl-label');
    if (dlLabel) dlLabel.textContent = isEn() ? "Download" : "다운로드";
    els.modal.hidden = false; document.body.style.overflow = "hidden"; updateResume();
  }
  function closeResume() { els.modal.hidden = true; document.body.style.overflow = ""; }
  function updateResume() {
    const pathPdf = els.resumeVer.value;
    const box = (msg) => { els.resumePreview.innerHTML = `<div class="resume-empty"><p>${msg}</p>${pathPdf ? `<p class="resume-empty-path">${esc(pathPdf)}</p>` : ""}</div>`; };
    if (!pathPdf) { curResumePath = ""; els.resumeDl.removeAttribute("href"); ph_disable(true); box(isEn() ? "No resume for this language yet." : "이 언어의 이력서가 아직 없습니다."); return; }
    els.resumeDl.href = pathPdf;
    const rf = (resume.files || []).find((f) => f.path === pathPdf);
    curResumePath = pathPdf;
    curResumeName = (rf && rf.dl) ? rf.dl : pathPdf.split("/").pop();
    els.resumeDl.setAttribute("download", curResumeName);
    ph_disable(false);
    const miss = () => box(isEn() ? "File not found. Add it under /assets/resume." : "파일을 찾지 못했어요. /assets/resume 에 넣어주세요.");
    fetch(pathPdf, { method: "HEAD" }).then((r) => { if (r.ok) els.resumePreview.innerHTML = `<iframe src="${escAttr(pathPdf)}" title="resume"></iframe>`; else miss(); }).catch(miss);
  }
  function ph_disable(d) { els.resumeDl.style.pointerEvents = d ? "none" : ""; els.resumeDl.style.opacity = d ? ".5" : ""; }

  /* ── init ── */
  function syncSort() { els.sortToggle.querySelectorAll("button").forEach((b) => b.classList.toggle("active", b.dataset.sort === sortMode)); }
  function renderProfileMini() {
    const el = document.getElementById("profile-mini"); if (!el) return;
    el.innerHTML = `<span class="mini-avatar">${esc(profile.initials || "·")}</span><span class="profile-mini-text"><span class="profile-mini-name">${esc(isEn() ? profile.name_en || profile.name : profile.name)}</span><span class="profile-mini-role">${esc(isEn() ? profile.tagline_en || profile.tagline : profile.tagline)}</span></span>`;
    const img = new Image(); img.alt = ""; img.onload = () => { const a = el.querySelector(".mini-avatar"); a.textContent = ""; a.appendChild(img); }; img.src = profile.photo;
    el.onclick = () => navigate({ kind: "home" });
  }
  function init() {
    els.year.textContent = new Date().getFullYear();
    applyTheme(isDark());
    [els.themeD, els.themeM].forEach((b) => b && b.addEventListener("click", () => applyTheme(!isDark())));
    [els.langD, els.langM].forEach((c) => c && c.querySelectorAll("button").forEach((b) => b.addEventListener("click", () => applyLang(b.dataset.lang))));
    applyLang(lang);
    syncSort();
    els.sortToggle.querySelectorAll("button").forEach((b) => b.addEventListener("click", () => { sortMode = b.dataset.sort; localStorage.setItem("sort", sortMode); syncSort(); render(); }));
    els.search.addEventListener("input", (e) => { query = e.target.value; if (view.kind === "home") view = { kind: "all", world: "", cat: "", sub: "" }; render(); renderTree(); });
    els.clearSearch.addEventListener("click", () => navigate({ kind: "all" }));
    if (els.menuBtn) els.menuBtn.addEventListener("click", () => els.sidebar.classList.contains("open") ? closeSidebar() : openSidebar());
    els.overlay.addEventListener("click", closeSidebar);
    els.modalClose.addEventListener("click", closeResume);
    els.modal.addEventListener("click", (e) => { if (e.target === els.modal) closeResume(); });
    els.resumeVer.addEventListener("change", updateResume);
    // Blob download: bypasses Vercel's Content-Disposition so the dl filename always applies
    els.resumeDl.addEventListener("click", async (e) => {
      e.preventDefault();
      if (!curResumePath) return;
      try {
        const res = await fetch(curResumePath);
        if (!res.ok) throw new Error("fetch failed");
        const url = URL.createObjectURL(await res.blob());
        const a = document.createElement("a");
        a.href = url; a.download = curResumeName || "resume.pdf";
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1500);
      } catch (_) { window.open(curResumePath, "_blank"); }
    });
    els.resumeLang.querySelectorAll("button").forEach((b) => b.addEventListener("click", () => { rLang = b.dataset.rlang; els.resumeLang.querySelectorAll("button").forEach((x) => x.classList.toggle("active", x === b)); populateResumeVersions(); updateResume(); }));
    document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !els.modal.hidden) closeResume(); });
    const HASH_ALIAS = { ai: "tips", market: "sales" }; // 예전 링크 호환
    const onHash = () => {
      let h = decodeURIComponent((location.hash || "").slice(1)); h = HASH_ALIAS[h] || h;
      if (!h || h === "home") navigate({ kind: "home" });
      else if (h === "all") navigate({ kind: "all" });
      else if (h === "popular") navigate({ kind: "popular" });
      else if (h === "recent") navigate({ kind: "recent" });
      else if (catMap[h]) navigate({ kind: "cat", cat: h });
      else if (worldMap[h]) navigate({ kind: "world", world: h });
    };
    window.addEventListener("hashchange", onHash);
    if (location.hash) onHash();
  }
  init();

  // GA — data.js의 ga 필드에 ID가 있을 때만 로드
  (function() {
    const id = window.SITE && window.SITE.ga;
    if (!id) return;
    window.dataLayer = window.dataLayer || [];
    function gtag(){dataLayer.push(arguments);}
    window.gtag = gtag;
    gtag('js', new Date());
    gtag('config', id);
    const s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtag/js?id=' + id;
    document.head.appendChild(s);
  })();
})();
