/* ============================================================
   四象实验室 · 应用逻辑（hash 路由 SPA，无构建工具）
   ============================================================ */
(function () {
  'use strict';

  const DATA = window.MPP_DATA, SIMS = window.MPP_SIMS;
  const CHAPTERS = DATA.chapters, FORMULAS = DATA.formulas, TERMS = DATA.terms, QUIZ = DATA.quiz;
  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));

  const STORE_KEY = 'mpp_sixiang_v1';
  const CHAPTER_TAGS = {
    1: ['热容', '热传导', '热辐射', '热膨胀', '抗热震'],
    2: ['电导', '能带', '电介质', '超导', '热电'],
    3: ['磁化', '磁畴', '磁滞回线', '磁谱'],
    4: ['发光', '激光', '散射', '非线性']
  };
  const NAV = [
    { id: 'home', href: '#/home', label: '总览', icon: 'home' },
    { id: 'learn', href: '#/learn', label: '知识长卷', icon: 'book' },
    { id: 'lab', href: '#/lab', label: '交互实验', icon: 'lab' },
    { id: 'galaxy', href: '#/galaxy', label: '星图', icon: 'orbit' },
    { id: 'atlas', href: '#/atlas', label: '公式图鉴', icon: 'sigma' },
    { id: 'terms', href: '#/terms', label: '名词卡', icon: 'cards' },
    { id: 'quiz', href: '#/quiz', label: '自测', icon: 'quiz' }
  ];
  const ICON = {
    home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 11.5 12 4l8 7.5"/><path d="M6.5 10v9h11v-9"/><path d="M10 19v-5h4v5"/></svg>',
    book: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5.5c2.8-1 5.3-.4 8 1.2 2.7-1.6 5.2-2.2 8-1.2v12.6c-2.8-1-5.3-.4-8 1.2-2.7-1.6-5.2-2.2-8-1.2z"/><path d="M12 6.7v12.6"/></svg>',
    lab: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M9 3.5h6"/><path d="M10 3.5v5.2L5.2 18a2 2 0 0 0 1.8 2.9h10a2 2 0 0 0 1.8-2.9L14 8.7V3.5"/><path d="M7.6 14.5h8.8"/></svg>',
    sigma: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M18 5H6l6 7-6 7h12"/></svg>',
    cards: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="6" width="12" height="15" rx="2.2"/><path d="M8 3h10a2 2 0 0 1 2 2v12"/></svg>',
    quiz: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8.5"/><path d="m8 12.3 2.7 2.7 5.3-5.6"/></svg>',
    orbit: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><circle cx="12" cy="12" r="3.2"/><ellipse cx="12" cy="12" rx="10" ry="4.4" transform="rotate(-30 12 12)"/><ellipse cx="12" cy="12" rx="10" ry="4.4" transform="rotate(30 12 12)"/></svg>',
    arrow: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14"/><path d="m13 6 6 6-6 6"/></svg>',
    back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5"/><path d="m11 6-6 6 6 6"/></svg>',
    search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.2 4.2"/></svg>',
    sun: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><circle cx="12" cy="12" r="3.7"/><path d="M12 2.8v2M12 19.2v2M4.6 4.6 6 6M18 18l1.4 1.4M2.8 12h2M19.2 12h2M4.6 19.4 6 18M18 6l1.4-1.4"/></svg>',
    moon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M20 14.5A8.2 8.2 0 0 1 9.5 4a8.3 8.3 0 1 0 10.5 10.5z"/></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12.5 4.2 4.2L19 6.6"/></svg>',
    x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>',
    spark: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l2.2 6.2L20 12l-5.8 2.8L12 21l-2.2-6.2L4 12l5.8-2.8z"/></svg>',
    flip: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12a8 8 0 0 1 13.7-5.6L20 8.5"/><path d="M20 3.5v5h-5"/><path d="M20 12a8 8 0 0 1-13.7 5.6L4 15.5"/><path d="M4 20.5v-5h5"/></svg>'
  };

  /* ============================================================
     store
     ============================================================ */
  function defaultStore() {
    return { v: 1, theme: 'light', fs: 1, lastChapter: 1, read: {}, labs: {}, activity: {}, flash: { bestStreak: 0, total: 0, streak: 0 }, q: { wrong: [], answered: 0, correct: 0, byCh: {}, byType: {}, best: 0 }, terms: { mastered: [] } };
  }
  function dayKey(d) { d = d || new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  let store;
  try {
    const raw = localStorage.getItem(STORE_KEY);
    store = raw ? JSON.parse(raw) : defaultStore();
  } catch (e) { store = defaultStore(); }
  store = Object.assign(defaultStore(), store || {});
  store.read = store.read || {};
  if (typeof store.fs !== 'number' || !(store.fs >= 0.9 && store.fs <= 1.5)) store.fs = 1;
  store.q = Object.assign({ wrong: [], answered: 0, correct: 0, byCh: {}, byType: {}, best: 0 }, store.q || {});
  store.q.wrong = Array.isArray(store.q.wrong) ? store.q.wrong : [];
  store.q.byCh = store.q.byCh || {};
  store.q.byType = store.q.byType || {};
  store.terms = Object.assign({ mastered: [] }, store.terms || {});
  store.terms.mastered = Array.isArray(store.terms.mastered) ? store.terms.mastered : [];
  store.labs = store.labs && typeof store.labs === 'object' ? store.labs : {};
  store.activity = store.activity && typeof store.activity === 'object' ? store.activity : {};
  store.flash = Object.assign({ bestStreak: 0, total: 0, streak: 0 }, store.flash || {});
  function save() { try { localStorage.setItem(STORE_KEY, JSON.stringify(store)); } catch (e) {} }
  function bumpActivity(n) { const k = dayKey(); store.activity[k] = (store.activity[k] || 0) + (n || 1); }

  /* ============================================================
     utils
     ============================================================ */
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
  }
  function hexA(hex, a) {
    let h = String(hex || '').trim().replace('#', '');
    if (h.length === 3) h = h.split('').map(c => c + c).join('');
    if (h.length < 6) return hex;
    const n = parseInt(h.slice(0, 6), 16);
    return 'rgba(' + ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')';
  }
  function reduceMotion() { return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches; }

  // 路由切换 / 换题时瞬时回顶（html 设了 scroll-behavior:smooth，需临时覆盖）
  function toTop() {
    const root = document.documentElement, prev = root.style.scrollBehavior;
    root.style.scrollBehavior = 'auto';
    window.scrollTo(0, 0);
    root.style.scrollBehavior = prev;
  }

  function easeOutCubic(t) { return 1 - Math.pow(1 - t, 3); }
  function easeInOut(t) { return t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }
  function shuffle(arr) { for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; } return arr; }
  function chapterById(id) { return CHAPTERS.find(c => c.id === Number(id)) || CHAPTERS[0]; }
  const SEC_TITLE = {};
  CHAPTERS.forEach(c => c.sections.forEach(s => { SEC_TITLE[s.id] = s; }));
  const CH_STATS = {};
  CHAPTERS.forEach(c => {
    let figs = 0, formulas = 0;
    c.sections.forEach(s => s.blocks.forEach(b => {
      if (b.t === 'fig') figs++; if (b.t === 'figrow') figs += b.items.length; if (b.t === 'math') formulas++;
    }));
    CH_STATS[c.id] = { sections: c.sections.length, figs, formulas };
  });
  function countRead() { let n = 0; CHAPTERS.forEach(c => c.sections.forEach(s => { if (store.read[s.id]) n++; })); return n; }
  function chReadCount(ch) { let n = 0; ch.sections.forEach(s => { if (store.read[s.id]) n++; }); return n; }
  function updateGlobalProgress() {
    const total = CHAPTERS.reduce((n, c) => n + c.sections.length, 0);
    const pct = total ? Math.round(countRead() / total * 100) : 0;
    const el = $('#globalProgress'); if (el) el.style.width = pct + '%';
  }
  let toastTimer = 0;
  function toast(msg) {
    const t = $('#toast'); if (!t) return;
    t.textContent = msg; t.classList.add('show');
    clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), 2200);
  }
  function setHashSilently(hash) { try { history.replaceState(null, '', hash); } catch (e) {} }

  /* ============================================================
     math + inline markdown
     ============================================================ */
  const mathCache = new Map();
  function renderMath(tex, display) {
    const key = (display ? 'D' : 'I') + tex;
    if (mathCache.has(key)) return mathCache.get(key);
    let html;
    try {
      html = window.katex.renderToString(tex, { displayMode: !!display, throwOnError: false, strict: 'ignore', trust: false });
    } catch (e) { html = '<code>' + esc(tex) + '</code>'; }
    mathCache.set(key, html);
    return html;
  }
  function renderInline(text) {
    if (!text) return '';
    let out = '', i = 0; const n = text.length;
    while (i < n) {
      if (text.startsWith('**', i)) {
        const j = text.indexOf('**', i + 2);
        if (j > i) {
          const inner = text.slice(i + 2, j);
          const tm = inner.match(/^【([^】]+)】$/);
          if (tm) out += '<strong class="term">' + esc(tm[1]) + '</strong>';
          else out += '<strong>' + renderInline(inner) + '</strong>';
          i = j + 2; continue;
        }
      }
      if (text[i] === '$') {
        const j = text.indexOf('$', i + 1);
        if (j > i) {
          const tex = text.slice(i + 1, j);
          if (tex.trim()) { out += renderMath(tex, false); i = j + 1; continue; }
        }
      }
      let j = i + 1;
      while (j < n && text[j] !== '$' && !text.startsWith('**', j)) j++;
      out += esc(text.slice(i, j)); i = j;
    }
    return out.replace(/说人话：/g, '<span class="plain-talk">说人话</span>');
  }
  function stripLead(t) { return String(t).replace(/^（[一二三四五六七八九十]+）\s*/, ''); }
  function hl(text, q) {
    const s = String(text || ''); const qq = String(q || '').trim();
    if (!qq) return esc(s);
    const idx = s.toLowerCase().indexOf(qq.toLowerCase());
    if (idx < 0) return esc(s);
    return esc(s.slice(0, idx)) + '<mark>' + esc(s.slice(idx, idx + qq.length)) + '</mark>' + esc(s.slice(idx + qq.length));
  }
  function plainText(s) {
    return String(s || '').replace(/\$([^$]+)\$/g, '$1').replace(/\*\*([^*]+)\*\*/g, '$1').replace(/\\[a-zA-Z]+/g, ' ').replace(/[{}\^_]/g, ' ').replace(/\s+/g, ' ').trim();
  }

  /* ============================================================
     route
     ============================================================ */
  let currentCleanup = null;
  let currentRoute = 'home';
  let quizSession = null;
  let quizFilter = 'all';
  let pendingQuizCh = null;

  function parseRoute() {
    const raw = (location.hash || '').replace(/^#\/?/, '');
    const parts = raw.split('/').filter(Boolean).map(p => { try { return decodeURIComponent(p); } catch (e) { return p; } });
    return { name: parts[0] || 'home', parts: parts.slice(1) };
  }
  function onRoute() {
    const r = parseRoute();
    const name = ['home', 'learn', 'lab', 'galaxy', 'atlas', 'terms', 'quiz'].includes(r.name) ? r.name : 'home';
    if (currentCleanup) { try { currentCleanup(); } catch (e) {} currentCleanup = null; }
    if (window.MPP_EX) MPP_EX.cleanupInline();
    const prevRoute = currentRoute;
    currentRoute = name;
    if (name !== 'quiz') quizSession = null;
    // 从其它页面进入自测时默认全量范围；章末“开始本章自测”由 pendingQuizCh 直接开考
    if (name === 'quiz' && prevRoute !== 'quiz' && !pendingQuizCh) {
      quizFilter = 'all';
    }
    updateNav(name);
    closeLightbox(); closePalette();
    toTop();
    const app = $('#app');
    switch (name) {
      case 'home': renderHome(app); break;
      case 'learn': renderLearn(app, r.parts); break;
      case 'lab': renderLab(app, r.parts); break;
      case 'galaxy': renderGalaxy(app); break;
      case 'atlas': renderAtlas(app); break;
      case 'terms': renderTerms(app); break;
      case 'quiz': renderQuiz(app, r.parts); break;
    }
    updateGlobalProgress();
    window.MPP_GALAXY?.returnLink(name);
  }
  function updateNav(name) {
    $$('#topnav a, #mobileNav a').forEach(a => a.classList.toggle('active', a.dataset.nav === name));
    if (window.MPP_EX) { MPP_EX.moveNavPill(name); requestAnimationFrame(() => MPP_EX.moveNavPill(name)); }
  }
  function renderGalaxy(app) {
    if (!window.MPP_GALAXY) { renderNotFound(app, '星图模块尚未就绪'); return; }
    app.innerHTML = '<div class="view-enter" id="galaxyHost"></div>';
    const host = $('#galaxyHost');
    currentCleanup = window.MPP_GALAXY.mount(host, { renderInline, renderMath, store, save, exam: EXAM_QUIZ, hasDerivation }) || null;
  }

  /* ============================================================
     theme / nav / topbar
     ============================================================ */
  function applyTheme(t, silent) {
    t = t === 'dark' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', t);
    store.theme = t; save();
    const btn = $('#themeToggle');
    if (btn) { btn.innerHTML = t === 'dark' ? ICON.sun : ICON.moon; btn.title = t === 'dark' ? '切到浅色' : '切到深色'; }
    if (!silent) window.dispatchEvent(new Event('themechange'));
  }
  function applyFontScale(fs, silent) {
    fs = Number(fs);
    if (!(fs >= 0.9 && fs <= 1.5)) fs = 1;
    store.fs = fs;
    document.documentElement.style.setProperty('--fs-zoom', String(fs));
    document.documentElement.setAttribute('data-fs', String(fs));
    $$('#fsPop button[data-fs]').forEach(b => {
      const on = Math.abs(Number(b.dataset.fs) - fs) < 0.001;
      b.classList.toggle('on', on);
      b.setAttribute('aria-checked', on ? 'true' : 'false');
    });
    save();
    if (!silent) {
      window.dispatchEvent(new Event('resize'));
      toast('字号已调为 ' + Math.round(fs * 100) + '%');
    }
  }
  function buildNav() {
    const nav = $('#topnav'), mob = $('#mobileNav');
    if (nav) nav.innerHTML = NAV.map(n => `<a href="${n.href}" data-nav="${n.id}">${n.label}</a>`).join('');
    if (mob) mob.innerHTML = NAV.map(n => `<a href="${n.href}" data-nav="${n.id}">${ICON[n.icon]}<span>${n.id === 'learn' ? '长卷' : n.id === 'lab' ? '实验' : n.id === 'atlas' ? '公式' : n.label}</span></a>`).join('');
  }

  /* ============================================================
     HOME
     ============================================================ */
  function renderHome(app) {
    const st = DATA.meta.stats;
    const nSims = Object.values(SIMS).filter(s => s && s.mount).length;
    const totalRead = countRead();
    const lastCh = chapterById(store.lastChapter || 1);
    const ctaLabel = totalRead > 0 ? '继续学习 · ' + lastCh.short : '开始学习';
    const copy = SIMS.__heroCopy;
    const cards = CHAPTERS.map(ch => {
      const r = chReadCount(ch), total = ch.sections.length, pct = total ? Math.round(r / total * 100) : 0;
      const tags = (CHAPTER_TAGS[ch.id] || []).slice(0, 4).map(t => `<span>${t}</span>`).join('');
      return `<a class="ch-card ch-${ch.id}" href="#/learn/${ch.id}">
        <div class="ch-top"><span class="ch-num">0${ch.id}</span><span class="ch-glyph">${ch.glyph}</span></div>
        <div class="ch-en">${ch.en}</div>
        <h3>${ch.title}</h3>
        <p>${esc(ch.tagline)}</p>
        <div class="ch-tags">${tags}</div>
        <div class="ch-foot">
          <div class="ch-bar"><i style="width:${pct}%"></i></div>
          <div class="row"><span>${r > 0 ? '已读 ' + r + ' / ' + total + ' 节' : total + ' 节 · ' + CH_STATS[ch.id].figs + ' 张插图'}</span><b>进入 <span class="arrow">→</span></b></div>
        </div>
      </a>`;
    }).join('');

    const ribbon = [
      { ch: 1, href: '#/learn/1/1-4', tex: 'C_{Vm}=3R\\left(\\frac{\\theta_E}{T}\\right)^2\\frac{e^{\\theta_E/T}}{\\left(e^{\\theta_E/T}-1\\right)^2}', cap: '爱因斯坦模型：把能量量子化装进热容，低温下热容才能趋于零' },
      { ch: 2, href: '#/learn/2/2-1', tex: '\\sigma=\\frac{ne^2\\tau}{m^*}', cap: '金属电导率：载流子浓度、弛豫时间与有效质量，一个式子串起微观图像' },
      { ch: 3, href: '#/learn/3/3-6', tex: '\\chi=\\frac{C}{T}', cap: '居里定律：正常顺磁体的磁化率与热力学温度成反比' },
      { ch: 4, href: '#/learn/4/4-11', tex: 'I_s\\propto\\frac{1}{\\lambda^4}', cap: '瑞利散射：为什么天空是蓝的，而晚霞是红的' }
    ].map(f => `<a class="fr-card ch-${f.ch}" href="${f.href}">
        <div class="tag"><i></i>第${f.ch}章 · ${CHAPTERS[f.ch - 1].short}</div>
        <div class="math">${renderMath(f.tex, true)}</div>
        <div class="cap">${f.cap}</div>
      </a>`).join('');

    const examCards = EXAM_TYPES.map(k => {
      const m = TYPE_META[k];
      const n = EXAM_QUIZ.filter(q => qKind(q) === k).length;
      return `<a class="exam-card tq-${k}" href="#/quiz/${k}">
        <span class="exam-glyph">${m.glyph}</span>
        <span class="exam-copy"><b>${m.label}</b><span>${m.desc}</span></span>
        <span class="exam-go">${n} 题 · 去练 <i>→</i></span>
      </a>`;
    }).join('');

    app.innerHTML = `<div class="view-enter">
      <section class="hero">
        <div class="hero-copy">
          <div class="eyebrow"><span class="dots"><i></i><i></i><i></i><i></i></span> MATERIALS PHYSICS · 四象实验室</div>
          <h1>同一块材料，<br><span class="four"><i class="t">热</i><span>·</span><i class="e">电</i><span>·</span><i class="m">磁</i><span>·</span><i class="o">光</i></span><br>四种回答。</h1>
          <p class="lead">把整册《材料物理性能》复习资料，做成一个<b>可以读、可以拨、可以测</b>的实验室：四章知识长卷、${nSims} 个实时模型、${st.formulas} 条公式与 ${EXAM_QUIZ.length} 道课堂范围练习。</p>
          <div class="hero-cta">
            <a class="btn btn-primary" href="#/learn">${ctaLabel} ${ICON.arrow}</a>
            <a class="btn btn-ghost" href="#/lab">${ICON.lab} 3D 实验剧场</a>
            <a class="btn btn-ghost" href="#/galaxy">✦ 知识星图</a>
          </div>
          <div class="hero-note"><i></i>离线可用 · 公式与插图全部本地加载 · 学习记录只保存在这台设备</div>
        </div>
        <div class="hero-stage">
          <div class="stage-head"><span class="stage-dots"><i></i><i></i><i></i></span><span id="hero3dLabel">MICRO COSMOS · 三维晶格热运动</span><span class="stage-live" id="heroStageLive"><i></i>3D WEBGL</span></div>
          <div class="hero-3d-mount" id="heroStage3D" aria-label="可拖拽旋转的四象三维物理舞台"></div>
          <div class="hero-caption"><b id="heroGlyph" style="color:#ff8a4c">热</b><span id="heroModeText">${copy.thermal.text}</span></div>
          <div class="hero-ctl" id="hero3dCtl"></div>
          <div class="hero-tabs" id="heroTabs">
            <button type="button" data-mode="thermal" class="on"><i></i>热</button>
            <button type="button" data-mode="electric"><i></i>电</button>
            <button type="button" data-mode="magnetic"><i></i>磁</button>
            <button type="button" data-mode="optical"><i></i>光</button>
          </div>
        </div>
      </section>

      <nav class="lab-quick" aria-label="直达实验">
        <a href="#/lab/flash3d" style="--quick:var(--c-thermal)"><b>激光闪射</b><span aria-hidden="true">↗</span><small>发射脉冲，移动试样剖面</small></a>
        <a href="#/lab/fermi3d" style="--quick:var(--c-electric)"><b>费米球与区界</b><span aria-hidden="true">↗</span><small>对照区内、相切和越界</small></a>
        <a href="#/lab/bire3d" style="--quick:var(--c-optical)"><b>晶体双折射</b><span aria-hidden="true">↗</span><small>转动检偏器，观察两束出射光</small></a>
      </nav>

      <section class="stat-strip">
        <div class="stat-inner">
          <div class="stat"><b>${st.chapters}<em>章</em></b><span>热 · 电 · 磁 · 光</span></div>
          <div class="stat"><b>${st.sections}<em>节</em></b><span>正文与推导</span></div>
          <div class="stat"><b>${st.formulas}<em>条</em></b><span>公式图鉴</span></div>
          <div class="stat"><b>${st.figures}<em>图</em></b><span>重绘插图</span></div>
          <div class="stat"><b>${nSims}<em>个</em></b><span>可调参数模型</span></div>
          <div class="stat"><b>${EXAM_QUIZ.length}<em>题</em></b><span>章节自测</span></div>
        </div>
      </section>

      ${window.MPP_EX ? window.MPP_EX.renderHomeCoreHTML() : ''}

      <section class="home-sec">
        <div class="section-head">
          <div><div class="eyebrow">FOUR DOMAINS · 四象</div><h2>四章，一条因果的长链</h2><div class="sub">从一块材料被加热开始，到它在电场、磁场与光场里的回应——每一章都不是孤岛。</div></div>
          <a class="more" href="#/learn">打开知识长卷 ${ICON.arrow}</a>
        </div>
        <div class="ch-grid">${cards}</div>
      </section>

      <section class="home-sec">
        <div class="section-head">
          <div><div class="eyebrow">EXAM STUDIO · 老师说只考笔记</div><h2>按钟老师划的五种题型练</h2><div class="sub">判断、填空、名词解释、简答、综合。推导会考且不少，综合题内设分步推导。</div></div>
          <a class="more" href="#/quiz">进入题型靶场 ${ICON.arrow}</a>
        </div>
        <div class="exam-grid">${examCards}</div>
      </section>

      <section class="home-sec">
        <div class="section-head">
          <div><div class="eyebrow">FORMULA GLANCE · 式子里的性格</div><h2>四个式子，四种性格</h2></div>
          <a class="more" href="#/atlas">全部 ${st.formulas} 条公式 ${ICON.arrow}</a>
        </div>
        <div class="formula-ribbon">${ribbon}</div>
      </section>

      <section class="home-sec">
        <div class="feature">
          <div class="feature-copy">
            <div class="eyebrow">LIVE EXPERIMENT · 先拨一下</div>
            <h2>把黑体炉，<br>拨到 5000 K</h2>
            <p>不用死背“温度越高，峰值越靠短波”。拖动温度，亲眼看着谱线整体抬高、峰值从 9.7 μm 的红外一路滑到 0.48 μm 的可见光，而曲线下的总辐射按 T 的四次方增长。</p>
            <ul>
              <li>竖直虚线标出峰值波长，温度越高越靠左</li>
              <li>曲线下面积对应斯特藩-玻尔兹曼定律 M = σT⁴</li>
              <li>5000 K 附近，峰值正好落在可见光波段</li>
            </ul>
            <a class="btn btn-primary" href="#/lab/planck">打开完整实验 ${ICON.arrow}</a>
          </div>
          <div class="feature-sim ch-1" id="homePlanck"></div>
        </div>
      </section>

      <section class="home-sec">
        <div class="section-head">
          <div><div class="eyebrow">HOW TO USE · 三步</div><h2>读一卷，拨一拨，测一测</h2></div>
        </div>
        <div class="steps">
          <div class="step"><b>01 / READ</b><h3>读一卷</h3><p>${st.sections} 节正文按底稿重排，${st.formulas} 条公式与 ${st.figures} 张重绘插图一一就位；目录跟着你走，读过的节自动打勾。</p><a href="#/learn">进入知识长卷 →</a></div>
          <div class="step"><b>02 / PLAY</b><h3>拨一拨</h3><p>${nSims} 个实时模型，从爱因斯坦热容到拉曼光谱：每个滑块都能拖，每条曲线都会回应，旁边写着它对应的公式与原文。</p><a href="#/lab">进入交互实验 →</a></div>
          <div class="step"><b>03 / TEST</b><h3>测一测</h3><p>按五种题型练，逐题看解析、回查课堂笔记，错题进错题本。</p><a href="#/quiz">进入题型靶场 →</a></div>
        </div>
      </section>
    </div>`;

    const cleanups = [];
    const hm = $('#heroStage3D');
    if (hm && window.MPP_3D) cleanups.push(initHero3D(hm, $('#hero3dCtl')));
    else if (cvFallback()) cleanups.push(initHero($('#heroCanvas')));
    function cvFallback() { return !!document.getElementById('heroCanvas'); }
    const hp = $('#homePlanck');
    if (hp && SIMS.planck) cleanups.push(SIMS.planck.mount(hp, { compact: true }));
    currentCleanup = () => cleanups.forEach(f => { try { f(); } catch (e) {} });
  }

  function initHero3D(mountEl, ctlEl) {
    const META = {
      thermal: { glyph: '热', color: '#ff8a4c', label: 'MICRO COSMOS · 三维晶格热运动', text: '拖动温度滑块或点击右上角「剧场」：实时观察晶格点阵的非谐振动、热波在三维格点间穿行——升高温度，平均位移增大正是热膨胀的微观起点。' },
      electric: { glyph: '电', color: '#4cc3f0', label: 'MICRO COSMOS · 三维电偶极矩取向', text: '红蓝成对的是电偶极子。拖动外电场强度滑块，偶极子在力矩作用下逐渐转向外场方向——外场越强排列越整齐，这就是电介质取向极化。' },
      magnetic: { glyph: '磁', color: '#b58cff', label: 'MICRO COSMOS · 三维磁畴与外场', text: '四种颜色代表取向各异的磁畴。拖动外磁场强度 H：磁畴内的自旋逐渐向外场方向偏转，宏观磁化强度随之爬升，对应磁化曲线与磁滞本质。' },
      optical: { glyph: '光', color: '#ffd166', label: 'MICRO COSMOS · 三维光波与偶极响应', text: '金色电场 E 与蓝色磁场 B 互相垂直、同步振荡向前传播；调节频率滑块观察下方偶极振子的受迫响应——接近固有频率时共振振幅骤增。' }
    };
    const h = window.MPP_3D.mountHero(mountEl, ctlEl, (ch, val) => {
      const txt = $('#heroModeText');
      if (!txt || typeof val !== 'number' || !isFinite(val)) return;
      let msg = '';
      if (ch === 'thermal') {
        const k = Math.max(0, Math.min(1, (val - 60) / 1140));
        msg = `温度 ${Math.round(val)} K（点阵膨胀示意 +${(k * 11).toFixed(1)}%）——` + (val < 280 ? '低温下原子在平衡位置附近轻微热振动，量子效应逐渐显现。' : val < 750 ? '随温度升高，晶格非谐振动加剧、热波在三维点阵中传播，平均间距逐渐拉大。' : '高温下原子振幅显著增大，对称破缺的势能曲线让“平均位置”持续右移，这就是热膨胀。');
      } else if (ch === 'electric') {
        msg = `外电场 E = ${(val * 10).toFixed(1)} ×10⁵ V/m（取向度 ${(val * 100).toFixed(0)}%）——` + (val < 0.2 ? '外场微弱，热运动占主导，红蓝电偶极子朝向杂乱。' : val < 0.65 ? '外场力矩驱动电偶极子向电场方向转动，取向极化随 E 增强而增强。' : '强电场下偶极子高度整齐排列，介质极化逐渐趋于饱和。');
      } else if (ch === 'magnetic') {
        msg = `外磁场 H = ${(val * 8).toFixed(1)} ×10⁵ A/m（磁化进度 ${(val * 100).toFixed(0)}%）——` + (val < 0.2 ? '退磁态：紫、金、青三种颜色的磁畴朝向各异，宏观总磁矩接近零。' : val < 0.75 ? '外磁场增强：畴壁移动与磁畴磁矩转动同时进行，宏观磁化强度快速上升。' : '接近磁饱和：绝大多数自旋已沿外场方向排列，继续增大 H 磁化增长趋缓。');
      } else {
        msg = `光场强幅占比 ${(val * 100).toFixed(0)}% —— 金色电场矢 E 与蓝色磁场矢 B 相位同步、彼此正交，驱动下方晶格中的电荷振子做横向受迫振动。`;
      }
      if (txt.textContent !== msg) { delete txt.dataset.live; txt.textContent = msg; }
    });
    let cur = 'thermal';
    if (h && h.isSoftware && h.isSoftware()) {
      const badge = $('#heroStageLive');
      if (badge) { badge.classList.add('soft'); badge.innerHTML = '<i></i>2D 软渲染'; }
    }
    const apply = m => {
      if (!META[m]) return;
      cur = m;
      const mt = META[m];
      $$('#heroTabs button').forEach(b => b.classList.toggle('on', b.dataset.mode === m));
      const g = $('#heroGlyph'), txt = $('#heroModeText'), lab = $('#hero3dLabel');
      if (g) { g.textContent = mt.glyph; g.style.color = mt.color; }
      if (txt) { delete txt.dataset.live; txt.textContent = mt.text; }
      if (lab) lab.textContent = mt.label;
      h.setChapter(m);
      const stage = mountEl.closest('.hero-stage'); if (stage) stage.style.setProperty('--acc', mt.color);
      bumpActivity(1); save();
    };
    const tabs = $('#heroTabs');
    const onTab = e => { const b = e.target.closest('button[data-mode]'); if (b) apply(b.dataset.mode); };
    if (tabs) tabs.addEventListener('click', onTab);
    apply('thermal');
    const r0 = ctlEl && ctlEl.querySelector('input');
    if (r0) r0.dispatchEvent(new Event('input'));
    return () => { if (tabs) tabs.removeEventListener('click', onTab); h.destroy(); };
  }

  /* ---------- hero lattice animation ---------- */
  function initHero(canvas) {
    const ctx = canvas.getContext('2d');
    const modes = ['thermal', 'electric', 'magnetic', 'optical'];
    const cols = { thermal: '#ff8a4c', electric: '#4cc3f0', magnetic: '#b58cff', optical: '#ffd166' };
    const copy = SIMS.__heroCopy;
    const FONT = '"Microsoft YaHei UI","Microsoft YaHei",sans-serif';
    let mode = 'thermal', modeStart = performance.now(), raf = 0, running = true, W = 300, H = 260, dpr = 1;
    const ptr = { x: 0, y: 0, tx: 0, ty: 0 };
    const COLS = 11, ROWS = 8;
    const rnd = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
    const seeds = []; for (let i = 0; i < COLS * ROWS; i++) seeds.push(rnd(i + 1));
    const electrons = []; for (let i = 0; i < 26; i++) electrons.push({ row: Math.floor(rnd(i + 50) * ROWS), prog: rnd(i + 80), sp: .55 + rnd(i + 120) * .65, len: 12 + rnd(i + 140) * 18 });
    const spins = []; for (let i = 0; i < COLS * ROWS; i++) spins.push((rnd(i + 300) * 2 - 1) * Math.PI * .95);

    function resize() {
      const r = canvas.getBoundingClientRect();
      W = Math.max(10, r.width); H = Math.max(10, r.height); dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    }
    function setMode(m) {
      if (!copy[m]) return;
      mode = m; modeStart = performance.now();
      $$('#heroTabs button').forEach(b => b.classList.toggle('on', b.dataset.mode === m));
      const glyph = $('#heroGlyph'), txt = $('#heroModeText');
      if (glyph) { glyph.textContent = copy[m].glyph; glyph.style.color = copy[m].color; }
      if (txt) txt.textContent = copy[m].text;
    }
    function cLabel(text, x, y, color, align, font) {
      ctx.save(); ctx.fillStyle = color; ctx.font = font || '11px ' + FONT; ctx.textAlign = align || 'left'; ctx.textBaseline = 'middle'; ctx.fillText(text, x, y); ctx.restore();
    }
    function draw(now) {
      const t = (now || 0) / 1000;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
      const col = cols[mode];
      let g = ctx.createRadialGradient(W * .56, H * .44, 0, W * .56, H * .44, Math.max(W, H) * .62);
      g.addColorStop(0, hexA(col, .15)); g.addColorStop(1, hexA(col, 0)); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);

      const mx = W * .075, my = H * .14;
      const dx = (W - 2 * mx) / (COLS - 1), dy = (H - 2 * my) / (ROWS - 1);
      const pos = [];
      for (let r = 0; r < ROWS; r++) {
        pos.push([]);
        for (let c = 0; c < COLS; c++) {
          const idx = r * COLS + c;
          let x = mx + c * dx + (r % 2 ? dx * .5 : 0) - dx * .25 + (r - (ROWS - 1) / 2) * ptr.x * 7;
          let y = my + r * dy + (c - (COLS - 1) / 2) * ptr.y * 3;
          if (mode === 'thermal') {
            const amp = 1.9 + 3.4 * (.55 + .45 * Math.sin(t * .7 + idx * .05));
            x += Math.sin(t * 4.6 + idx * 1.7) * amp; y += Math.cos(t * 3.9 + idx * 2.3) * amp * .8;
          } else if (mode === 'optical') {
            const ph = c * .62 - t * 2.6 + r * .2;
            y += Math.sin(ph) * 4.4; x += Math.sin(ph) * 1.1;
          } else if (mode === 'electric') {
            x += Math.sin(t * 1.8 + idx) * .7; y += Math.cos(t * 1.5 + idx * 1.3) * .7;
          } else if (mode === 'magnetic') {
            x += Math.sin(t * 1.2 + idx) * .5;
          }
          pos[r].push({ x, y });
        }
      }
      // bonds
      ctx.save(); ctx.strokeStyle = hexA(col, mode === 'thermal' ? .25 : .15); ctx.lineWidth = 1;
      for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
        const a = pos[r][c];
        if (c + 1 < COLS) { const b = pos[r][c + 1]; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
        if (r + 1 < ROWS) for (let c2 = 0; c2 < COLS; c2++) {
          const b = pos[r + 1][c2];
          if (Math.abs(b.x - a.x) <= dx * .62) { ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
        }
      }
      ctx.restore();

      if (mode === 'electric') {
        ctx.save(); ctx.fillStyle = hexA(col, .2); ctx.fillRect(mx * .22, my * .5, 3, H - my); ctx.fillRect(W - mx * .22 - 3, my * .5, 3, H - my); ctx.restore();
        cLabel('−', mx * .22 + 1.5, my * .32, hexA(col, .85), 'center', '600 15px ' + FONT);
        cLabel('+', W - mx * .22 - 1.5, my * .32, hexA(col, .85), 'center', '600 15px ' + FONT);
        for (const e of electrons) {
          const p = (e.prog + t * .15 * e.sp) % 1;
          const y = pos[e.row][0].y + Math.sin(t * 4 + e.prog * 20) * 2;
          const x = mx + p * (W - 2 * mx);
          const gr = ctx.createLinearGradient(x - e.len, 0, x, 0);
          gr.addColorStop(0, hexA('#bff0ff', 0)); gr.addColorStop(1, hexA('#d9f7ff', .9));
          ctx.save(); ctx.strokeStyle = gr; ctx.lineWidth = 1.6; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x - e.len, y); ctx.lineTo(x, y); ctx.stroke(); ctx.restore();
          ctx.save(); ctx.globalAlpha = .25; ctx.fillStyle = '#bff0ff'; ctx.beginPath(); ctx.arc(x, y, 5, 0, Math.PI * 2); ctx.fill(); ctx.restore();
          ctx.fillStyle = '#e6fbff'; ctx.beginPath(); ctx.arc(x, y, 1.9, 0, Math.PI * 2); ctx.fill();
        }
      }

      if (mode === 'magnetic') {
        const p = (t % 8) / 8; let al;
        if (p < .5) al = easeOutCubic(p / .5); else if (p < .78) al = 1; else al = 1 - easeInOut((p - .78) / .22);
        for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
          const idx = r * COLS + c, a = pos[r][c];
          const base = spins[idx], target = -Math.PI / 2 + (rnd(idx + 900) - .5) * .3;
          let d = target - base; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
          const ang = base + d * al, len = 8.5;
          const ex = a.x + Math.cos(ang) * len, ey = a.y + Math.sin(ang) * len;
          ctx.save(); ctx.strokeStyle = hexA(col, .5 + .45 * al); ctx.lineWidth = 1.9; ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(ex, ey); ctx.stroke();
          ctx.fillStyle = hexA(col, .6 + .4 * al); ctx.beginPath(); ctx.arc(ex, ey, 1.8, 0, Math.PI * 2); ctx.fill(); ctx.restore();
        }
      }

      // atoms
      for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
        const a = pos[r][c], idx = r * COLS + c;
        const rad = 2.5 + .5 * seeds[idx];
        ctx.save(); ctx.globalAlpha = mode === 'thermal' ? .17 + .12 * Math.sin(t * 3 + idx) : .11; ctx.fillStyle = col;
        ctx.beginPath(); ctx.arc(a.x, a.y, rad * 2.6, 0, Math.PI * 2); ctx.fill(); ctx.restore();
        ctx.fillStyle = hexA(col, mode === 'electric' ? .55 : .92);
        ctx.beginPath(); ctx.arc(a.x, a.y, rad, 0, Math.PI * 2); ctx.fill();
        if (mode === 'thermal') { ctx.fillStyle = 'rgba(255,228,208,.85)'; ctx.beginPath(); ctx.arc(a.x - .6, a.y - .6, rad * .36, 0, Math.PI * 2); ctx.fill(); }
      }

      if (mode === 'optical') {
        const y0 = H * .5, amp = Math.min(20, H * .055), k = 2 * Math.PI / (dx * 2.2);
        const wg = ctx.createLinearGradient(0, 0, W, 0);
        wg.addColorStop(0, hexA(col, 0)); wg.addColorStop(.25, hexA(col, .55)); wg.addColorStop(.75, hexA(col, .55)); wg.addColorStop(1, hexA(col, 0));
        ctx.save(); ctx.strokeStyle = wg; ctx.lineWidth = 1.6; ctx.beginPath();
        for (let x = 0; x <= W; x += 4) { const y = y0 + Math.sin(k * x - t * 3.0) * amp * Math.exp(-Math.pow((x - W / 2) / (W * .62), 2)); if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); }
        ctx.stroke(); ctx.restore();
        for (let i = 0; i < 12; i++) {
          const p = (rnd(i + 200) + t * .05) % 1, x = p * W;
          const y = y0 + Math.sin(k * x - t * 3.0) * amp * Math.exp(-Math.pow((x - W / 2) / (W * .62), 2));
          ctx.fillStyle = 'rgba(255,245,205,.9)'; ctx.beginPath(); ctx.arc(x, y, 1.5, 0, Math.PI * 2); ctx.fill();
        }
      }
    }
    function loop(now) {
      if (!running) return;
      if (now - modeStart > 6800) { const i = modes.indexOf(mode); setMode(modes[(i + 1) % modes.length]); }
      ptr.x += (ptr.tx - ptr.x) * .055; ptr.y += (ptr.ty - ptr.y) * .055;
      draw(now); raf = requestAnimationFrame(loop);
    }
    const ro = new ResizeObserver(resize); ro.observe(canvas); resize();
    const onMove = e => { const r = canvas.getBoundingClientRect(); ptr.tx = ((e.clientX - r.left) / r.width) * 2 - 1; ptr.ty = ((e.clientY - r.top) / r.height) * 2 - 1; };
    const onLeave = () => { ptr.tx = 0; ptr.ty = 0; };
    canvas.addEventListener('pointermove', onMove); canvas.addEventListener('pointerleave', onLeave);
    const tabs = $('#heroTabs');
    const onTab = e => { const b = e.target.closest('button[data-mode]'); if (b) setMode(b.dataset.mode); };
    if (tabs) tabs.addEventListener('click', onTab);
    setMode('thermal');
    if (reduceMotion()) draw(performance.now()); else raf = requestAnimationFrame(loop);
    return () => {
      running = false; cancelAnimationFrame(raf); ro.disconnect();
      canvas.removeEventListener('pointermove', onMove); canvas.removeEventListener('pointerleave', onLeave);
      if (tabs) tabs.removeEventListener('click', onTab);
    };
  }

  /* ============================================================
     LEARN
     ============================================================ */
  function renderBlocks(blocks) {
    let html = '';
    for (const b of blocks) {
      if (b.t === 'li') {
        const mark = b.ord ? `<span class="li-mark">${b.num || '·'}</span>` : `<span class="li-mark">${b.depth === 0 ? '•' : b.depth === 1 ? '◦' : '–'}</span>`;
        html += `<div class="li d${b.depth}${b.ord ? ' ord' : ''}">${mark}<div class="li-text">${renderInline(b.text)}</div></div>`;
      } else if (b.t === 'p') {
        const note = /^(式中|其中)/.test(b.text);
        html += `<p class="${note ? 'p-note' : ''}">${renderInline(b.text)}</p>`;
      } else if (b.t === 'h4') {
        html += `<h4 class="sub-title" id="${b.id}">${esc(b.text)}</h4>`;
      } else if (b.t === 'math') {
        html += `<div class="math-block">${renderMath(b.tex, true)}</div>`;
      } else if (b.t === 'fig') {
        const dim = (b.w && b.h) ? ` width="${b.w}" height="${b.h}"` : '';
        html += `<figure class="fig"><img data-zoom src="assets/figs/${encodeURIComponent(b.src)}" alt="${esc(b.cap)}" data-cap="${esc(b.cap)}"${dim} loading="lazy"><figcaption>${esc(b.cap)}</figcaption></figure>`;
      } else if (b.t === 'figrow') {
        const cols = b.items.length >= 3 ? ' cols-3' : '';
        const items = b.items.map(it => {
          const dim = (it.w && it.h) ? ` width="${it.w}" height="${it.h}"` : '';
          const cap = (b.cap + ' · ' + it.sub).replace(/^ · /, '');
          return `<figure><img data-zoom src="assets/figs/${encodeURIComponent(it.src)}" alt="${esc(it.sub)}" data-cap="${esc(cap)}"${dim} loading="lazy"><span class="subcap">${esc(it.sub)}</span></figure>`;
        }).join('');
        html += `<figure class="figrow"><div class="figrow-grid${cols}">${items}</div><figcaption>${esc(b.cap)}</figcaption></figure>`;
      } else if (b.t === 'table') {
        const nCols = b.head ? b.head.length : ((b.rows[0] || []).length);
        let colgroup = '';
        if (Array.isArray(b.widths) && b.widths.length === nCols) {
          const sum = b.widths.reduce((a, x) => a + x, 0) || 1;
          colgroup = `<colgroup>${b.widths.map(w => `<col style="width:${(w / sum * 100).toFixed(1)}%">`).join('')}</colgroup>`;
        }
        const head = b.head ? `<thead><tr>${b.head.map(c => `<th>${renderInline(c)}</th>`).join('')}</tr></thead>` : '';
        const body = b.rows.map(r => `<tr>${r.map(c => `<td>${renderInline(c)}</td>`).join('')}</tr>`).join('');
        html += `<div class="table-wrap"><table>${colgroup}${head}<tbody>${body}</tbody></table></div>`;
      }
    }
    return html;
  }

  function renderLearn(app, parts) {
    let chId = parseInt(parts[0], 10);
    if (!chId) chId = Number(store.lastChapter) || 1;
    const ch = chapterById(chId); chId = ch.id;
    store.lastChapter = chId; save();
    if (!parts[0]) setHashSilently('#/learn/' + chId);
    const targetSec = parts[1] || null, targetSub = parts[2] || null;

    // chapter switch
    const sw = CHAPTERS.map(c => `<a href="#/learn/${c.id}" class="${c.id === chId ? 'on' : ''}"><i></i>0${c.id} ${c.short}</a>`).join('');
    const readN = chReadCount(ch), totalS = ch.sections.length, pct = Math.round(readN / totalS * 100);

    // toc
    const allSims = Object.values(SIMS).filter(s => s && s.mount);
    const simsBySec = {};
    allSims.forEach(s => { if (s.sec) (simsBySec[s.sec] || (simsBySec[s.sec] = [])).push(s); });
    let toc = `<div class="toc-head"><b>本章目录</b><span id="tocProg">${readN} / ${totalS}</span></div>`;
    ch.sections.forEach(s => {
      const done = store.read[s.id] ? ' done' : '';
      toc += `<a class="toc-item${done}" data-sec="${s.id}" href="#/learn/${ch.id}/${s.id}"><span class="n">${esc(String(s.num).replace(/[（）()]/g, ''))}</span><span class="t">${esc(s.title)}</span>${simsBySec[s.id] ? '<i class="toc-sim-dot" title="本节带可展开交互模型">◈</i>' : ''}<span class="dot"></span></a>`;
      if (s.toc.length) {
        toc += `<div class="toc-subs" data-subs="${s.id}">` + s.toc.map(t => `<a class="toc-sub" data-sub="${t.id}" href="#/learn/${ch.id}/${s.id}/${t.id}">${esc(stripLead(t.text))}</a>`).join('') + `</div>`;
      }
    });

    // article（把匹配的原生+3D模型内嵌到对应小节末尾）
    const intro = ch.intro.map(p => `<p>${renderInline(p)}</p>`).join('');
    const kps = ch.keyPoints ? ch.keyPoints.split(/[；;]/).map(x => x.trim()).filter(Boolean).map(x => `<li>${esc(x)}</li>`).join('') : '';
    const dockHTML = secId => (simsBySec[secId] || []).map(sim => {
      const is3d = !!sim.is3D;
    const chc = ['#ff8a4c', '#38bdf8', '#a78bfa', '#ffd166'][sim.ch - 1];
      return `<div class="sec-lab-dock${is3d ? ' is-3d' : ''}" style="--acc:${chc}">
        <div class="sld-head"><span class="sld-badge">${is3d ? '🧊 3D 剧场模型' : '⚡ 交互实验'}</span><b>${esc(sim.title)}</b><p>${esc(sim.subtitle || sim.desc)}</p></div>
        <div class="sld-actions">
          <button type="button" class="sld-toggle" data-sld-toggle="${sim.id}">在本页展开拨一拨</button>
          <a href="#/lab/${sim.id}">打开全屏独立页 ↗</a>
        </div>
        <div class="sld-body" id="sld-body-${sim.id}" hidden></div>
      </div>`;
    }).join('');
    const sections = ch.sections.map(s => `<section class="sec" id="s-${s.id}" data-sec="${s.id}">
        <h3 class="sec-title"><span class="sec-num">${s.num}</span><span>${esc(s.title)}</span></h3>
        ${renderBlocks(s.blocks)}
        ${simsBySec[s.id] ? `<div class="sec-lab-docks">${dockHTML(s.id)}</div>` : ''}
      </section>`).join('');

    const idx = CHAPTERS.findIndex(c => c.id === chId);
    const prev = CHAPTERS[idx - 1], next = CHAPTERS[idx + 1];
    const pager = `<div class="pager">
        ${prev ? `<a href="#/learn/${prev.id}"><small>上一章</small><b>← ${prev.num} ${prev.title}</b></a>` : `<span></span>`}
        ${next ? `<a class="next" href="#/learn/${next.id}"><small>下一章</small><b>${next.num} ${next.title} →</b></a>` : ''}
      </div>`;

    app.innerHTML = `<div class="view-enter">
      <header class="learn-head ch-${ch.id}">
        <div class="learn-head-inner">
          <div class="head-row">
            <div class="ch-switch">${sw}</div>
            <div class="eyebrow">KNOWLEDGE SCROLL · 知识长卷</div>
          </div>
          <div class="learn-title">
            <div class="lt-main">
              <div class="chapter-no">CHAPTER 0${ch.id} · ${ch.en}</div>
              <h1>${ch.title}</h1>
              <p class="tagline">${esc(ch.tagline)}</p>
              <div class="question">${esc(ch.question)}</div>
              <div class="learn-meta">
                <span>${CH_STATS[ch.id].sections} 节 · ${CH_STATS[ch.id].formulas} 条公式 · ${CH_STATS[ch.id].figs} 张插图</span>
                <span class="lbar"><i id="learnBar" style="width:${pct}%"></i></span>
                <span id="learnProg">${readN} / ${totalS} 节已读</span>
              </div>
            </div>
            <div class="learn-glyph" aria-hidden="true">${ch.glyph}</div>
          </div>
        </div>
      </header>
      <div class="learn-layout">
        <aside class="toc" id="toc" aria-label="本章目录">${toc}</aside>
        <article class="article" id="article">
          <div class="chapter-intro">${intro}</div>
          ${kps ? `<div class="keypoints"><h3>${ICON.spark} 本章重点</h3><ul>${kps}</ul></div>` : ''}
          ${sections}
          <div class="chapter-end">
            <div><h3>读完这一章了</h3><p>去自测里检验一下：${EXAM_QUIZ.filter(q => q.ch === ch.id).length} 道题，即时解析，错题自动进错题本。</p></div>
            <div class="btns">
              <a class="btn btn-primary" href="#/quiz" data-quiz-start="${ch.id}">开始本章自测 ${ICON.arrow}</a>
              <a class="btn btn-ghost" href="#/lab">去实验台</a>
            </div>
          </div>
          ${pager}
        </article>
      </div>
    </div>`;

    currentCleanup = initReader(ch, targetSec, targetSub);
  }

  function initReader(ch, targetSec, targetSub) {
    const cleanups = [];
    const toc = $('#toc'), article = $('#article');
    if (!toc || !article) return () => {};
    const items = $$('.toc-item', toc), subs = $$('.toc-sub', toc);
    const secEls = $$('.sec', article), subEls = $$('.sub-title', article);
    const tocProg = $('#tocProg'), headBar = $('#learnBar'), headProg = $('#learnProg');
    let activeSec = null, activeSub = null, dwell = null, ticking = false;

    function markRead(secId) {
      if (store.read[secId]) return;
      store.read[secId] = Date.now(); save();
      const it = items.find(x => x.dataset.sec === secId); if (it) it.classList.add('done');
      const n = chReadCount(ch);
      if (tocProg) tocProg.textContent = n + ' / ' + ch.sections.length;
      const p = Math.round(n / ch.sections.length * 100);
      if (headBar) headBar.style.width = p + '%';
      if (headProg) headProg.textContent = n + ' / ' + ch.sections.length + ' 节已读';
      updateGlobalProgress();
    }
    function refreshActive() {
      let cur = secEls.length ? secEls[0].dataset.sec : null;
      for (const s of secEls) { if (s.getBoundingClientRect().top <= 150) cur = s.dataset.sec; else break; }
      if (cur !== activeSec) {
        activeSec = cur;
        items.forEach(a => a.classList.toggle('active', a.dataset.sec === cur));
        $$('.toc-subs', toc).forEach(d => d.classList.toggle('open', d.dataset.subs === cur));
        clearTimeout(dwell);
        if (cur) dwell = setTimeout(() => markRead(cur), 900);
      }
      let cs = null;
      for (const h of subEls) { if (h.getBoundingClientRect().top <= 185) cs = h.id; else break; }
      if (cs !== activeSub) {
        activeSub = cs;
        subs.forEach(a => a.classList.toggle('active', a.dataset.sub === cs));
      }
    }
    function onScroll() {
      if (ticking) return; ticking = true;
      requestAnimationFrame(() => { ticking = false; refreshActive(); });
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    cleanups.push(() => window.removeEventListener('scroll', onScroll));

    function jumpTo(el, href) {
      if (!el) return;
      const top = el.getBoundingClientRect().top + window.scrollY - 78;
      window.scrollTo({ top: Math.max(0, top), behavior: reduceMotion() ? 'auto' : 'smooth' });
      setHashSilently(href);
    }
    const onTocClick = e => {
      const a = e.target.closest('.toc-item, .toc-sub'); if (!a) return;
      e.preventDefault();
      if (a.dataset.sec) jumpTo(document.getElementById('s-' + a.dataset.sec), a.getAttribute('href'));
      else if (a.dataset.sub) jumpTo(document.getElementById(a.dataset.sub), a.getAttribute('href'));
    };
    toc.addEventListener('click', onTocClick);
    cleanups.push(() => toc.removeEventListener('click', onTocClick));

    // initial jump
    function doJump() {
      const el = targetSub ? document.getElementById(targetSub) : (targetSec ? document.getElementById('s-' + targetSec) : null);
      if (el) el.scrollIntoView({ block: 'start', behavior: 'instant' });
      refreshActive();
    }
    requestAnimationFrame(doJump);
    const t1 = setTimeout(doJump, 320);
    cleanups.push(() => { clearTimeout(t1); clearTimeout(dwell); });

    // keyboard paging: PageDown/Up default; nothing custom
    return () => { cleanups.forEach(f => { try { f(); } catch (e) {} }); if (window.MPP_EX) MPP_EX.cleanupInline(); };
  }

  /* ============================================================
     LAB
     ============================================================ */
  function sparkPoints(spark) {
    if (!spark || !spark.length) return '';
    return spark.map(([x, y]) => (3 + x * 94).toFixed(1) + ',' + (40 - Math.max(0, Math.min(1, y)) * 34).toFixed(1)).join(' ');
  }
  const LAB_3D_IDS = ['lattice3d', 'flash3d', 'fermi3d', 'meissner3d', 'ising3d', 'shape3d', 'bire3d', 'shg3d'];
  let labChFilter = 'all';
  function renderLab(app, parts) {
    if (parts[0]) { renderLabDetail(app, parts[0]); return; }
    const sims = Object.values(SIMS).filter(s => s && s.mount);
    const sim3d = LAB_3D_IDS.map(id => SIMS[id]).filter(s => s && s.mount);
    const pass = s => labChFilter === 'all' || Number(labChFilter) === s.ch;
    const classicSims = sims.filter(s => !s.is3D && pass(s));
    const cards3d = sim3d.filter(pass).map((s, i) => {
      const ch = CHAPTERS[s.ch - 1];
      const chc = ['#ff8a4c', '#38bdf8', '#a78bfa', '#ffd166'][s.ch - 1];
      return `<a class="lab3d-card" style="--acc:${chc}" href="#/lab/${s.id}">
        <div class="lab3d-thumb-wrap">
          <span class="lab3d-badge">◈ 3D 剧场 · ${['非谐晶格', '激光闪射', '费米球区', '迈斯纳球', '伊辛磁畴', '退磁椭球', '双折射仪', '二倍频光'][LAB_3D_IDS.indexOf(s.id)] || '三维模型'}</span>
          
          <canvas class="lab3d-thumb" data-thumb="${s.id}" width="520" height="268"></canvas>
        </div>
        <div class="lab3d-body">
          <div class="ch-line">第${ch.id}章 · ${ch.title} · §${s.sec}</div>
          <h3>${esc(s.title)}</h3>
          <p>${esc(s.subtitle || s.desc)}</p>
          <div class="lab3d-formula">${renderMath(s.formula, false)}</div>
          <div class="lab3d-foot"><span>可拖拽旋转 · 实时数值解</span><span class="go">进入剧场 →</span></div>
        </div>
      </a>`;
    }).join('');
    const cards = classicSims.map(s => {
      const ch = CHAPTERS[s.ch - 1];
      return `<a class="lab-card ch-${s.ch}" href="#/lab/${s.id}">
        <div class="lab-card-top">
          <span class="ch-tag">第${ch.id}章 · ${ch.short}</span>
          <svg class="lab-spark" viewBox="0 0 100 44" width="96" height="42" aria-hidden="true" style="color:var(--acc)"><polyline points="${sparkPoints(s.spark)}" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>
        </div>
        <h3>${s.title}</h3>
        <p>${esc(s.desc)}</p>
        <div class="sim-formula">${renderMath(s.formula, false)}</div>
        <div class="lab-card-foot"><span>可调参数 · 实时绘图</span><span class="go">打开实验 →</span></div>
      </a>`;
    }).join('');
    app.innerHTML = `<div class="view-enter">
      <header class="page-head">
        <div class="eyebrow"><span class="dots"><i></i><i></i><i></i><i></i></span> INTERACTIVE LAB · 交互实验</div>
        <h1>把公式，拨活。</h1>
        <p class="lead">${sims.length} 个实时物理模型（含 ${sim3d.length} 个三维实验）。在实验台调参数，暂停观察模型与曲线。</p>
        <div class="head-stats"><span><b>${sims.length}</b> 个模型</span><span><b>${sim3d.length}</b> 个 3D 剧场</span><span><b>4</b> 个章节</span><span><b>0</b> 个外部依赖</span></div>
      </header>
      <div class="atlas-wrap" style="padding-top:18px">
        <div class="lab-filter-bar">
          <div class="lab-filter-group">
            ${[['all', '全部章节'], ['1', '热 · 第一章'], ['2', '电 · 第二章'], ['3', '磁 · 第三章'], ['4', '光 · 第四章']].map(([k, lab]) => `<button type="button" class="lab-pill${String(labChFilter) === k ? ' on' : ''}" data-labf="${k}">${lab}</button>`).join('')}
          </div>
          <button type="button" class="btn btn-ghost btn-small" data-open-flash>⚡ 做完实验，闪一题检验</button>
        </div>
        ${cards3d ? `<section class="lab3d-section"><div class="lab3d-sec-head"><h2>🧊 三维物理剧场</h2><p>拖拽旋转 · 固定视角 · 暂停与单步 · 全屏保留控制台</p></div><div class="lab3d-grid">${cards3d}</div></section>` : ''}
        ${cards ? `<h2 class="lab-classic-head">经典曲线实验台</h2><div class="lab-grid">${cards}</div>` : ''}
      </div>
    </div>`;
    const fb = app.querySelector('.lab-filter-bar');
    const onF = e => { const b = e.target.closest('[data-labf]'); if (!b) return; labChFilter = b.dataset.labf; if (currentCleanup) { currentCleanup(); currentCleanup = null; } renderLab(app, []); };
    if (fb) fb.addEventListener('click', onF);
    const thumbsClean = window.MPP_EX ? window.MPP_EX.initLabThumbs(app) : null;
    currentCleanup = () => { if (thumbsClean) try { thumbsClean(); } catch (e) {} };
  }
  function renderLabDetail(app, id) {
    const sim = SIMS[id];
    if (!sim || !sim.mount) { renderNotFound(app, '没有找到这个实验'); return; }
    const ch = CHAPTERS[sim.ch - 1];
    const sec = SEC_TITLE[sim.sec];
    const pts = (sim.points || []).map(p => `<li>${renderInline(p)}</li>`).join('');
    const tries = (sim.tries || []).map(p => `<li>${renderInline(p)}</li>`).join('');
    app.innerHTML = `<div class="view-enter">
      <div class="lab-detail">
        <a class="lab-back" href="#/lab">${ICON.back} 全部实验</a>
        <header class="lab-head ch-${sim.ch}">
          <div class="eyebrow">INTERACTIVE MODEL · 第${ch.id}章 ${ch.short}</div>
          <h1>${sim.title}</h1>
          <p class="sub">${esc(sim.subtitle || sim.desc)}</p>
        </header>
        <div class="lab-body">
          <div class="lab-main">
            <div class="sim-panel ch-${sim.ch}" id="simStage"></div>
          </div>
          <aside class="lab-aside">
            <div class="side-panel ch-${sim.ch}">
              <h3>公式与要点</h3>
              <div class="side-formula">${renderMath(sim.formula, true)}</div>
              <ul>${pts}</ul>
              ${sec ? `<a class="to-sec" href="#/learn/${ch.id}/${sec.id}">回看原文 · §${sec.num} ${esc(sec.title)} ${ICON.arrow}</a>` : ''}
            </div>
            <div class="side-panel try ch-${sim.ch}">
              <h3>动手试试</h3>
              <ul>${tries}</ul>
            </div>
          </aside>
        </div>
      </div>
    </div>`;
    const simsAll = Object.values(SIMS).filter(s => s && s.mount);
    const idxSim = simsAll.findIndex(s => s.id === id);
    const prevSim = simsAll[(idxSim - 1 + simsAll.length) % simsAll.length], nextSim = simsAll[(idxSim + 1) % simsAll.length];
    const pnv = document.createElement('div');
    pnv.className = 'lab-prevnext';
    pnv.innerHTML = `${prevSim ? `<a href="#/lab/${prevSim.id}">← 上一个 · ${esc(prevSim.title)}</a>` : ''}${nextSim ? `<a class="next" href="#/lab/${nextSim.id}">下一个 · ${esc(nextSim.title)} →</a>` : ''}`;
    const ld = app.querySelector('.lab-detail'); if (ld) ld.appendChild(pnv);
    store.labs[id] = Date.now(); bumpActivity(1); save();
    const rootEl = $('#simStage');
    if (rootEl && sim.mount) {
      const cleanup = sim.mount(rootEl, { compact: false });
      currentCleanup = cleanup || null;
    }
    toTop();
  }

  /* ============================================================
     ATLAS
     ============================================================ */
  function renderAtlas(app) {
    let filter = 'all', q = '', shown = 48;
    const counts = { all: FORMULAS.length };
    CHAPTERS.forEach(c => { counts[c.id] = FORMULAS.filter(f => f.chapter === c.id).length; });
    const chips = [`<button type="button" class="on" data-f="all">全部 <span style="opacity:.55">${counts.all}</span></button>`]
      .concat(CHAPTERS.map(c => `<button type="button" data-f="${c.id}">${c.short} <span style="opacity:.55">${counts[c.id]}</span></button>`)).join('');
    app.innerHTML = `<div class="view-enter">
      <header class="page-head">
        <div class="eyebrow"><span class="dots"><i></i><i></i><i></i><i></i></span> FORMULA ATLAS · 公式图鉴</div>
        <h1>${FORMULAS.length} 条公式，一站查全</h1>
        <p class="lead">从热容的定义到光参量放大，按章节原样抽出，每条都标着出处与上下文。点右上角的小节名，直接回到推导现场。</p>
      </header>
      <div class="atlas-bar">
        <div class="atlas-bar-inner">
          <div class="pill-tabs" id="atlasChips">${chips}</div>
          <div class="atlas-search">${ICON.search}<input class="input" id="atlasSearch" type="search" placeholder="搜公式、名称或关键词…" autocomplete="off"></div>
          <div class="atlas-meta"><span id="atlasCount">显示 48 / ${FORMULAS.length} 条</span><span>公式按原文渲染 · KaTeX</span></div>
        </div>
      </div>
      <div class="atlas-wrap">
        <div class="formula-grid" id="atlasGrid"></div>
        <div class="empty" id="atlasEmpty" hidden><b>没有匹配的公式</b>换一个关键词，或者切回“全部”。</div>
        <div class="atlas-more"><button type="button" class="btn btn-ghost" id="atlasMore" hidden>加载更多 ↓</button></div>
      </div>
    </div>`;
    const grid = $('#atlasGrid'), countEl = $('#atlasCount'), moreEl = $('#atlasMore'), emptyEl = $('#atlasEmpty'), chipsEl = $('#atlasChips'), input = $('#atlasSearch');
    function currentList() {
      const words = q.trim().toLowerCase().split(/\s+/).filter(Boolean);
      return FORMULAS.filter(f => {
        if (filter !== 'all' && f.chapter !== filter) return false;
        if (!words.length) return true;
        const hay = (f.tex + ' ' + (f.label || '') + ' ' + (f.context || '') + ' ' + f.secTitle + ' ' + CHAPTERS[f.chapter - 1].title).toLowerCase();
        return words.every(w => hay.includes(w));
      });
    }
    function build() {
      const list = currentList();
      const slice = list.slice(0, shown);
      grid.innerHTML = slice.map(f => {
        const label = f.label || (CHAPTERS[f.chapter - 1].short + ' · ' + f.secTitle);
        return `<div class="f-card ch-${f.chapter}">
          <div class="f-head"><span class="f-label">${esc(label)}</span><a class="f-sec" href="#/learn/${f.chapter}/${f.secId}">§${esc(f.secTitle)} →</a></div>
          <div class="f-body">${renderMath(f.tex, true)}</div>
          ${f.context ? `<div class="f-ctx">${esc(f.context)}</div>` : ''}
        </div>`;
      }).join('');
      countEl.textContent = list.length ? `显示 ${slice.length} / ${list.length} 条` : '0 条';
      moreEl.hidden = slice.length >= list.length;
      emptyEl.hidden = list.length > 0;
    }
    chipsEl.addEventListener('click', e => {
      const b = e.target.closest('button[data-f]'); if (!b) return;
      filter = b.dataset.f === 'all' ? 'all' : Number(b.dataset.f);
      $$('button', chipsEl).forEach(x => x.classList.toggle('on', x === b));
      shown = 48; build();
    });
    let deb = 0;
    input.addEventListener('input', () => {
      clearTimeout(deb);
      deb = setTimeout(() => { q = input.value; shown = 48; build(); }, 120);
    });
    moreEl.addEventListener('click', () => { shown += 60; build(); });
    build();
    currentCleanup = null;
  }

  /* ============================================================
     TERMS
     ============================================================ */
  function renderTerms(app) {
    let filter = 'all', q = '';
    const chShort = id => CHAPTERS[id - 1].short;
    const counts = { all: TERMS.length };
    CHAPTERS.forEach(c => { counts[c.id] = TERMS.filter(t => t.chapter === c.id).length; });
    const chips = [`<button type="button" class="on" data-f="all">全部 ${counts.all}</button>`]
      .concat(CHAPTERS.map(c => `<button type="button" data-f="${c.id}">${c.short} ${counts[c.id]}</button>`)).join('');
    app.innerHTML = `<div class="view-enter">
      <header class="page-head">
        <div class="eyebrow"><span class="dots"><i></i><i></i><i></i><i></i></span> FLASH CARDS · 名词卡</div>
        <h1>${TERMS.length} 个名词，翻面即记</h1>
        <p class="lead">正面是名字，背面是定义与公式。点一下翻面；记住了就点右上角盖章。最后随机抽一张，能脱口而出才算掌握。</p>
      </header>
      <div class="atlas-wrap" style="padding-top:0">
        <div class="terms-bar">
          <div class="pill-tabs" id="termChips">${chips}</div>
          <div class="search-mini">${ICON.search}<input class="input" id="termSearch" type="search" placeholder="搜名词或定义…" autocomplete="off"></div>
          <button type="button" class="btn btn-ghost btn-small" id="termRandom">${ICON.flip} 随机抽一张</button>
        </div>
        <div class="term-progress"><span>已掌握 <b id="termMasteredN">0</b> / ${TERMS.length}</span><span class="bar"><i id="termMasteredBar" style="width:0%"></i></span><span id="termCount"></span></div>
        <div class="term-grid" id="termGrid"></div>
        <div class="empty" id="termEmpty" hidden><b>没有匹配的名词</b>换个关键词，或者切回“全部”。</div>
      </div>
    </div>`;
    const grid = $('#termGrid'), chipsEl = $('#termChips'), input = $('#termSearch'), countEl = $('#termCount'), emptyEl = $('#termEmpty');
    function filtered() {
      const words = q.trim().toLowerCase().split(/\s+/).filter(Boolean);
      return TERMS.filter(t => {
        if (filter !== 'all' && t.chapter !== filter) return false;
        if (!words.length) return true;
        const hay = (t.term + ' ' + t.def + ' ' + t.secTitle).toLowerCase();
        return words.every(w => hay.includes(w));
      });
    }
    function updateProgress() {
      const valid = new Set(TERMS.map(t => t.id));
      const n = store.terms.mastered.filter(id => valid.has(id)).length;
      const nEl = $('#termMasteredN'), barEl = $('#termMasteredBar');
      if (nEl) nEl.textContent = n;
      if (barEl) barEl.style.width = Math.round(n / TERMS.length * 100) + '%';
    }
    function build() {
      const list = filtered();
      grid.innerHTML = list.map(t => {
        const mastered = store.terms.mastered.includes(t.id);
        return `<div class="term-card ch-${t.chapter}${mastered ? ' mastered' : ''}" data-term="${t.id}" tabindex="0" role="button" aria-label="名词卡：${esc(t.term)}，点击翻面">
          <button type="button" class="master-btn" data-master="${t.id}" title="${mastered ? '取消已掌握' : '标记为已掌握'}" aria-label="标记掌握">${ICON.check}</button>
          <div class="term-inner">
            <div class="term-face term-front">
              <span class="t-ch">第${t.chapter}章 · ${chShort(t.chapter)}</span>
              <div class="t-term${t.term.length > 7 ? ' long' : ''}">${esc(t.term)}</div>
              <div class="t-hint">${ICON.flip} 点击翻面</div>
            </div>
            <div class="term-face term-back">
              <div class="t-term-sm">${esc(t.term)}</div>
              <div class="t-def">${renderInline(t.def)}</div>
              ${t.formula ? `<div class="t-formula">${renderMath(t.formula, true)}</div>` : ''}
              <a class="t-link" href="#/learn/${t.chapter}/${t.secId}">回看原文 · §${esc(t.secTitle)} →</a>
            </div>
          </div>
        </div>`;
      }).join('');
      countEl.textContent = `显示 ${list.length} / ${TERMS.length} 个名词`;
      emptyEl.hidden = list.length > 0;
      updateProgress();
    }
    grid.addEventListener('click', e => {
      const mb = e.target.closest('.master-btn');
      if (mb) {
        e.stopPropagation();
        const id = mb.dataset.master, card = mb.closest('.term-card');
        const k = store.terms.mastered.indexOf(id);
        if (k >= 0) { store.terms.mastered.splice(k, 1); card.classList.remove('mastered'); }
        else { store.terms.mastered.push(id); card.classList.add('mastered'); }
        save(); updateProgress();
        return;
      }
      if (e.target.closest('a')) return;
      const card = e.target.closest('.term-card'); if (!card) return;
      card.classList.toggle('flipped');
    });
    grid.addEventListener('keydown', e => {
      if (e.target.closest('.master-btn, a')) return;
      const card = e.target.closest('.term-card'); if (!card) return;
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); card.classList.toggle('flipped'); }
    });
    chipsEl.addEventListener('click', e => {
      const b = e.target.closest('button[data-f]'); if (!b) return;
      filter = b.dataset.f === 'all' ? 'all' : Number(b.dataset.f);
      $$('button', chipsEl).forEach(x => x.classList.toggle('on', x === b));
      build();
    });
    let deb = 0;
    input.addEventListener('input', () => { clearTimeout(deb); deb = setTimeout(() => { q = input.value; build(); }, 120); });
    $('#termRandom').addEventListener('click', () => {
      const list = filtered(); if (!list.length) return;
      const t = list[Math.floor(Math.random() * list.length)];
      const card = grid.querySelector('[data-term="' + t.id + '"]');
      if (!card) return;
      $$('.term-card.flipped', grid).forEach(c => { if (c !== card) c.classList.remove('flipped'); });
      card.classList.add('flipped');
      card.scrollIntoView({ behavior: reduceMotion() ? 'auto' : 'smooth', block: 'center' });
      toast('随机抽到：' + t.term);
    });
    build();
    currentCleanup = null;
  }

  /* ============================================================
     QUIZ
     ============================================================ */
  const EXAM_TYPES = ['tf', 'blank', 'term', 'short', 'comprehensive'];
  const TYPE_LABEL = { single: '单选热身', tf: '判断题', blank: '填空题', term: '名词解释', short: '简答题', derive: '综合题 · 推导', calc: '综合题 · 计算', comprehensive: '综合题' };
  const TYPE_META = {
    tf: { glyph: '判', label: '判断', desc: '辨析概念和公式的适用条件' },
    blank: { glyph: '填', label: '填空', desc: '填写关键术语、关系或数值，逐空判分' },
    term: { glyph: '名', label: '名词解释', desc: '用自己的话说明定义和关键特征' },
    short: { glyph: '简', label: '简答', desc: '分点说明原理、现象和原因' },
    comprehensive: { glyph: '综', label: '综合', desc: '分步推导、分析与计算' }
  };
  function isObjective(q) { return q.type === 'single' || q.type === 'tf'; }
  function qKind(q) { return q.type === 'derive' || q.type === 'calc' ? 'comprehensive' : q.type; }
  function kindLabel(k) { return TYPE_META[k]?.label || TYPE_LABEL[k] || k; }
  function hasDerivation(q) { return q.type === 'derive' || q.derivation === true; }
  const EXAM_QUIZ = QUIZ.filter(q => EXAM_TYPES.includes(qKind(q)));
  const QUIZ_BY_ID = new Map(QUIZ.map(q => [q.id, q]));
  function sampleExam(pool, perType) {
    return EXAM_TYPES.flatMap(kind => {
      const group = shuffle(pool.filter(q => qKind(q) === kind));
      const derivation = kind === 'comprehensive' && group.find(hasDerivation);
      const picked = derivation ? [derivation, ...group.filter(q => q !== derivation).slice(0, perType - 1)] : group.slice(0, perType);
      return picked.map(q => q.id);
    });
  }
  function routeQuizIds(part) {
    if (part.startsWith('section-')) return EXAM_QUIZ.filter(q => q.src === part.slice(8)).map(q => q.id);
    if (part.startsWith('question-')) return EXAM_QUIZ.filter(q => q.id === part.slice(9)).map(q => q.id);
    if (part === 'derivation') return EXAM_QUIZ.filter(hasDerivation).map(q => q.id);
    if (part === 'derive' || part === 'calc') return EXAM_QUIZ.filter(q => q.type === part).map(q => q.id);
    if (EXAM_TYPES.includes(part)) return EXAM_QUIZ.filter(q => qKind(q) === part).map(q => q.id);
    return [];
  }
  function fmtNum(x) {
    if (!isFinite(x)) return '—';
    const a = Math.abs(x);
    if (a !== 0 && (a >= 1e5 || a < 1e-2)) return x.toExponential(2);
    return String(Number(x.toPrecision(4)));
  }
  function quizStats() {
    const total = store.q.answered || 0, correct = store.q.correct || 0;
    const wrongN = store.q.wrong.filter(id => QUIZ_BY_ID.has(id)).length;
    return { total, correct, acc: total ? Math.round(correct / total * 100) : 0, wrongN, best: store.q.best || 0 };
  }
  function typeProgress(kind) {
    const keys = kind === 'comprehensive' ? [kind, 'derive', 'calc'] : [kind];
    const counts = keys.map(key => store.q.byType[key] || {});
    const a = counts.reduce((sum, b) => sum + (b.a || 0), 0);
    const c = counts.reduce((sum, b) => sum + (b.c || 0), 0);
    return { a, pct: a ? Math.round(c / a * 100) : 0 };
  }
  function recordResult(q, ok) {
    store.q.answered = (store.q.answered || 0) + 1;
    if (ok) store.q.correct = (store.q.correct || 0) + 1;
    const bc = store.q.byCh[q.ch] || (store.q.byCh[q.ch] = { a: 0, c: 0 });
    bc.a++; if (ok) bc.c++;
    const k = qKind(q);
    const bt = store.q.byType[k] || (store.q.byType[k] = { a: 0, c: 0 });
    bt.a++; if (ok) bt.c++;
    if (ok) store.q.wrong = store.q.wrong.filter(id => id !== q.id);
    else if (!store.q.wrong.includes(q.id)) store.q.wrong.push(q.id);
    bumpActivity(1);
    save();
  }
  function answeredCorrect(q, ans) {
    if (ans === undefined) return false;
    if (isObjective(q)) return ans === q.a;
    return !!(ans && ans.ok);
  }
  function keepScroll(fn) { const y = window.scrollY; fn(); window.scrollTo(0, y); }
  function renderQuiz(app, parts) {
    const part = parts && parts[0];
    if (part) {
      const ids = routeQuizIds(part);
      if (ids.length) {
        quizFilter = 'all'; pendingQuizCh = null;
        startQuiz(ids, false); return;
      }
    }
    if (!quizSession && pendingQuizCh) {
      const ch = Number(pendingQuizCh); pendingQuizCh = null;
      const ids = EXAM_QUIZ.filter(q => q.ch === ch).map(q => q.id);
      if (ids.length) { quizFilter = String(ch); startQuiz(ids, false); return; }
    }
    if (quizSession) { if (quizSession.done) renderQuizResult(app); else renderQuizQuestion(app); }
    else renderQuizHome(app);
  }
  function renderQuizHome(app) {
    const S = quizStats();
    const filter = ['all', '1', '2', '3', '4'].includes(String(quizFilter)) ? String(quizFilter) : 'all';
    const inCh = q => filter === 'all' || q.ch === Number(filter);
    const pool = EXAM_QUIZ.filter(inCh);
    const derivations = pool.filter(hasDerivation);
    const warmup = QUIZ.filter(q => q.type === 'single' && inCh(q));
    const wrongPool = store.q.wrong.map(id => QUIZ_BY_ID.get(id)).filter(Boolean).filter(inCh);
    const chips = [{ v: 'all', label: '全部', n: EXAM_QUIZ.length }].concat(CHAPTERS.map(c => ({ v: String(c.id), label: '0' + c.id + ' ' + c.short, n: EXAM_QUIZ.filter(q => q.ch === c.id).length })))
      .map(x => `<button type="button" data-f="${x.v}" class="${x.v === filter ? 'on' : ''}">${x.label} <span style="opacity:.55">${x.n}</span></button>`).join('');
    const ca = CHAPTERS.map(c => {
      const b = store.q.byCh[c.id] || { a: 0, c: 0 };
      const pct = b.a ? Math.round(b.c / b.a * 100) : 0;
      return `<div class="ca ch-${c.id}" data-ca="${c.id}" tabindex="0" role="button">
        <div class="ca-top"><b>${c.short}</b><span>${b.a ? pct + '%' : '—'}</span></div>
        <div class="bar"><i style="width:${pct}%"></i></div>
        <small>${b.a ? '已练 ' + b.a + ' 题 · 答对 ' + b.c : '还没有练习'}</small>
      </div>`;
    }).join('');
    const typeCards = EXAM_TYPES.map(k => {
      const m = TYPE_META[k];
      const n = pool.filter(q => qKind(q) === k).length;
      const tp = typeProgress(k);
      return `<button type="button" class="type-card tq-${k}" data-kind="${k}" ${n ? '' : 'disabled'}>
        <span class="type-glyph">${m.glyph}</span>
        <span class="type-main"><b>${m.label}</b><span class="type-desc">${m.desc}</span></span>
        <span class="type-foot"><span class="type-count"><b>${n}</b> 题</span><span class="type-bar"><i style="width:${tp.pct}%"></i></span><span class="type-prog">累计正确率 ${tp.a ? tp.pct + '%' : '—'} · 练过 ${tp.a} 次</span></span>
      </button>`;
    }).join('');
    app.innerHTML = `<div class="view-enter">
      <header class="page-head">
        <h1>材料物理性能 · 考前练习</h1>
        <p class="lead">判断、填空、名词解释、简答、综合。题目按课堂笔记编写，每题都能回查出处。综合题可以逐步展开解答。</p>
        <div class="head-stats"><span><b>${EXAM_QUIZ.length}</b> 道考试题型练习</span><span><b>${S.total}</b> 次作答</span><span><b>${S.acc}%</b> 历史正确率</span><span><b>${S.wrongN}</b> 道错题</span></div>
      </header>
      <div class="quiz-home">
        <blockquote class="teacher-quote"><span>钟老师</span>围绕上课讲的内容复习。讲过的都在考试范围内。推导题「考，且不少」。</blockquote>
        <div class="quiz-panel">
          <div class="quiz-setup">
            <div><h3>选章节，开始练习</h3><p>可以按章节练，也可以直接进入推导专项。</p></div>
            <div class="pill-tabs" id="quizChips">${chips}</div>
          </div>
          <div class="quiz-actions">
            <button type="button" class="btn btn-primary" id="quizStartSeq" ${pool.length ? '' : 'disabled'}>本范围全练（${pool.length} 题）${ICON.arrow}</button>
            <button type="button" class="btn btn-ghost" id="quizStartRand" ${pool.length ? '' : 'disabled'}>五类混练（${Math.min(10, pool.length)} 题）</button>
            <button type="button" class="btn btn-ghost" id="quizStartOne" ${pool.length ? '' : 'disabled'}>每类抽 1 题</button>
            <button type="button" class="btn btn-ghost" id="quizStartDerive" ${derivations.length ? '' : 'disabled'}>推导专项（${derivations.length} 题）</button>
            <button type="button" class="btn btn-ghost" id="quizStartWrong" ${wrongPool.length ? '' : 'disabled'} style="${wrongPool.length ? '' : 'opacity:.45;cursor:not-allowed'}">错题重练（${wrongPool.length}）</button>
          </div>
          <div class="type-grid">${typeCards}</div>
        </div>
        ${warmup.length ? `<div class="quiz-panel quiz-warmup"><button type="button" class="btn btn-ghost btn-small" id="quizStartWarmup">补充热身 · 单选（${warmup.length} 题）</button></div>` : ''}
        <div class="quiz-panel" style="margin-top:22px">
          <div class="quiz-setup"><div><h3>章节掌握度</h3><p>点章节卡片可以切换练习范围。</p></div></div>
          <div class="chapter-accuracy">${ca}</div>
        </div>
      </div>
    </div>`;
    $('#quizChips').addEventListener('click', e => {
      const b = e.target.closest('button[data-f]'); if (!b) return;
      quizFilter = b.dataset.f; renderQuizHome(app);
    });
    $$('.ca', app).forEach(el => {
      const go = () => { quizFilter = el.dataset.ca; renderQuizHome(app); };
      el.addEventListener('click', go);
      el.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
    });
    $$('.type-card', app).forEach(btn => btn.addEventListener('click', () => {
      const k = btn.dataset.kind;
      const ids = pool.filter(q => qKind(q) === k).map(q => q.id);
      if (ids.length) startQuiz(ids, false);
    }));
    $('#quizStartSeq').addEventListener('click', () => startQuiz(pool.map(q => q.id), false));
    $('#quizStartRand').addEventListener('click', () => startQuiz(sampleExam(pool, 2), false));
    $('#quizStartOne').addEventListener('click', () => startQuiz(sampleExam(pool, 1), false));
    $('#quizStartDerive').addEventListener('click', () => startQuiz(derivations.map(q => q.id), false));
    $('#quizStartWarmup')?.addEventListener('click', () => startQuiz(warmup.map(q => q.id), false));
    $('#quizStartWrong').addEventListener('click', () => { if (wrongPool.length) startQuiz(wrongPool.map(q => q.id), false); });
    currentCleanup = null;
  }
  function startQuiz(ids, shuffleIds) {
    if (!ids.length) return;
    const arr = shuffleIds ? shuffle(ids.slice()) : ids.slice();
    quizSession = { ids: arr, idx: 0, answers: {}, done: false, reveal: {}, marks: {}, steps: {}, scratch: {} };
    const app = $('#app'); toTop(); renderQuiz(app);
  }
  function currentQ() { return quizSession ? QUIZ_BY_ID.get(quizSession.ids[quizSession.idx]) : null; }
  function renderQuizQuestion(app) {
    const s = quizSession; if (!s) return renderQuizHome(app);
    const q = currentQ(); if (!q) { s.done = true; return renderQuizResult(app); }
    if (q.type === 'blank') return renderBlank(app, q, s);
    if (!isObjective(q)) return renderSubjective(app, q, s);
    const chosen = s.answers[q.id], answered = chosen !== undefined;
    const ch = CHAPTERS[q.ch - 1];
    const letters = q.type === 'tf' ? ['✓', '✕'] : ['A', 'B', 'C', 'D'];
    const opts = q.opts.map((o, i) => {
      let cls = '', mark = '';
      if (answered) {
        if (i === q.a) { cls = 'correct'; mark = i === chosen ? '✓ 答对了' : '✓ 正确答案'; }
        else if (i === chosen) { cls = 'wrong'; mark = '✕ 你的选择'; }
        else cls = 'dim';
      }
      return `<button type="button" class="q-opt ${cls}" data-opt="${i}" ${answered ? 'disabled' : ''}><span class="letter">${letters[i]}</span><span class="txt">${renderInline(o)}</span><span class="mark">${mark}</span></button>`;
    }).join('');
    const sec = SEC_TITLE[q.src];
    const ok = answered && chosen === q.a;
    const exp = answered ? `<div class="q-explain">
        <div class="verdict ${ok ? 'ok' : 'no'}">${ok ? ICON.check : ICON.x} ${ok ? '回答正确' : '答错了，正确答案是 ' + letters[q.a]}</div>
        <p>${renderInline(q.exp)}</p>
        <div class="exp-foot">
          ${sec ? `<a href="#/learn/${q.ch}/${q.src}">回看原文 · §${esc(sec.num)} ${esc(sec.title)} →</a>` : '<span></span>'}
          <button type="button" class="btn btn-primary btn-small" id="quizNext">${s.idx + 1 >= s.ids.length ? '查看结果' : '下一题'} ${ICON.arrow}</button>
        </div>
      </div>` : '';
    app.innerHTML = `<div class="view-enter quiz-stage">
      <div class="quiz-top">
        <button type="button" class="quiz-exit" id="quizExit">${ICON.back} 退出</button>
        <div class="quiz-count"><b>${s.idx + 1}</b> / ${s.ids.length}</div>
        <span class="chip ch-${q.ch}" style="color:var(--acc);background:var(--acc-soft);border-color:transparent">第${q.ch}章 · ${ch.short}</span>
      </div>
      <div class="quiz-progress"><i style="width:${Math.round((s.idx + (answered ? 1 : 0)) / s.ids.length * 100)}%"></i></div>
      <div class="q-card ch-${q.ch}">
        <div class="q-meta"><span class="chip">${TYPE_LABEL[q.type]}</span><span class="chip">${ch.title}</span></div>
        <div class="q-stem">${renderInline(q.q)}</div>
        <div class="q-opts">${opts}</div>
        ${exp}
      </div>
      <div class="q-keyhint"><span><kbd>1</kbd> – <kbd>${q.opts.length}</kbd> 选择答案</span><span><kbd>Enter</kbd> 下一题</span><span>答题记录自动保存在本机</span></div>
    </div>`;
    $$('.q-opt', app).forEach(btn => btn.addEventListener('click', () => chooseOption(Number(btn.dataset.opt))));
    const nx = $('#quizNext'); if (nx) nx.addEventListener('click', nextQuestion);
    $('#quizExit').addEventListener('click', exitQuiz);
  }
  function exitQuiz() {
    quizSession = null;
    setHashSilently('#/quiz');
    toTop();
    renderQuizHome($('#app'));
  }


  function normalizeBlank(input) {
    return input.normalize('NFKC').trim().replace(/\s+/g, '').replace(/−/g, '-').replace(/[。.!！;；]+$/, '');
  }

  function renderBlank(app, q, s) {
    const ans = s.answers[q.id];
    const sec = SEC_TITLE[q.src], ch = CHAPTERS[q.ch - 1];
    const parts = q.q.split('____');
    const prompt = parts.map((part, i) => renderInline(part) + (i < q.blanks.length ? `<span class="blank-slot">〔${i + 1}〕</span>` : '')).join('');
    const fields = q.blanks.map((blank, i) => {
      const note = ans ? `<small class="blank-feedback ${ans.matches[i] ? 'blank-ok' : 'blank-no'}">${ans.matches[i] ? '✓ 正确' : '正确答案 · ' + renderInline(blank.answers[0])}</small>` : '';
      return `<label class="blank-row"><span>第 ${i + 1} 空${blank.label ? ' · ' + esc(blank.label) : ''}</span><input type="text" class="blank-input" autocomplete="off" ${ans ? 'disabled' : ''} value="${esc(ans?.raw[i] || '')}">${note}</label>`;
    }).join('');
    app.innerHTML = `<div class="view-enter quiz-stage">
      <div class="quiz-top">
        <button type="button" class="quiz-exit" id="quizExit">${ICON.back} 退出</button>
        <div class="quiz-count"><b>${s.idx + 1}</b> / ${s.ids.length}</div>
        <span class="chip ch-${q.ch}" style="color:var(--acc);background:var(--acc-soft);border-color:transparent">第${q.ch}章 · ${ch.short}</span>
      </div>
      <div class="quiz-progress"><i style="width:${Math.round((s.idx + (ans ? 1 : 0)) / s.ids.length * 100)}%"></i></div>
      <div class="q-card q-sub ch-${q.ch}">
        <div class="q-meta"><span class="chip">填空题</span><span class="chip">${ch.title}</span></div>
        <div class="q-stem">${prompt}</div>
        <form id="blankForm">
          <div class="blank-fields">${fields}</div>
          ${ans ? '' : '<div class="sub-actions"><button type="submit" class="btn btn-primary">提交填空</button><button type="button" id="blankGiveUp" class="btn btn-ghost btn-small">查看答案</button></div>'}
        </form>
        ${ans ? `<div class="q-explain"><div class="verdict ${ans.ok ? 'ok' : 'no'}">答对 ${ans.matches.filter(Boolean).length} / ${q.blanks.length} 空</div>
          <p>${renderInline(q.exp)}</p>
          <div class="exp-foot"><a href="#/learn/${q.ch}/${q.src}">回看原文 · §${esc(sec.num)} ${esc(sec.title)} →</a>
          <button type="button" class="btn btn-primary btn-small" id="quizNext">${s.idx + 1 >= s.ids.length ? '查看结果' : '下一题'} ${ICON.arrow}</button></div></div>` : ''}
      </div>
    </div>`;
    $('#quizExit').addEventListener('click', exitQuiz);
    if (ans) { $('#quizNext').addEventListener('click', nextQuestion); return; }
    const inputs = $$('.blank-input', app);
    const submit = showAnswer => {
      if (s.answers[q.id]) return;
      const raw = inputs.map(input => input.value.trim());
      const normalized = raw.map(normalizeBlank);
      const firstEmpty = normalized.indexOf('');
      if (!showAnswer && firstEmpty >= 0) {
        toast('请填写第 ' + (firstEmpty + 1) + ' 空，或点「查看答案」');
        inputs[firstEmpty].focus();
        return;
      }
      const matches = q.blanks.map((blank, i) => normalized[i] !== '' && blank.answers.some(answer => normalizeBlank(answer) === normalized[i]));
      const ok = matches.every(Boolean);
      s.answers[q.id] = { raw, matches, ok };
      recordResult(q, ok);
      keepScroll(() => renderQuizQuestion(app));
      $('#quizNext').focus({ preventScroll: true });
    };
    $('#blankForm').addEventListener('submit', event => { event.preventDefault(); submit(false); });
    $('#blankGiveUp').addEventListener('click', () => submit(true));
  }

  function subMarksHtml(q, marked, answered, ans) {
    const sel = answered && ans ? (ans.marks || []) : marked;
    return `<div class="sub-marks">
      <div class="sub-marks-head"><span>给分要点</span><small>${answered ? '本次自评：' + ans.got + ' / ' + ans.total + ' 个要点' : '对照参考答案，勾选你答出来的要点'}</small></div>
      ${q.marks.map((m, i) => `<label class="sub-mark ${answered ? 'locked' : ''}"><input type="checkbox" data-mi="${i}" ${sel[i] ? 'checked' : ''} ${answered ? 'disabled' : ''}><span>${renderInline(m)}</span></label>`).join('')}
    </div>`;
  }
  function subFoot(q, s, ans, sec) {
    if (ans === undefined) return '';
    const ok = !!ans.ok;
    const detail = q.type === 'calc'
      ? (ok ? '算对了' : '没算对') + ' · 标准答案 ' + fmtNum(q.ans) + (q.unit ? ' ' + q.unit : '')
      : (ok ? '全部要点答出' : '还差 ' + (ans.total - ans.got) + ' 个要点');
    return `<div class="q-explain">
      <div class="verdict ${ok ? 'ok' : 'no'}">${ok ? ICON.check : ICON.x} ${detail}</div>
      <div class="exp-foot">
        ${sec ? `<a href="#/learn/${q.ch}/${q.src}">回看原文 · §${esc(sec.num)} ${esc(sec.title)} →</a>` : '<span></span>'}
        <button type="button" class="btn btn-primary btn-small" id="quizNext">${s.idx + 1 >= s.ids.length ? '查看结果' : '下一题'} ${ICON.arrow}</button>
      </div>
    </div>`;
  }
  function renderSubjective(app, q, s) {
    const ch = CHAPTERS[q.ch - 1];
    const kind = q.type;
    const ans = s.answers[q.id];
    const answered = ans !== undefined;
    const sec = SEC_TITLE[q.src];
    let inner = '';
    const scratch = `<div class="sub-scratch"><div class="sub-hint">${ICON.spark} 先自己在草稿上写一遍——写不出来再展开，记得更牢</div><textarea class="sub-textarea" id="subScratch" rows="3" aria-label="本题草稿" placeholder="草稿区（仅保留在本次练习）">${esc(s.scratch[q.id] || '')}</textarea></div>`;

    if (kind === 'term' || kind === 'short') {
      const revealed = answered || (s.reveal && s.reveal[q.id]);
      inner += scratch;
      if (!revealed) {
        inner += `<div class="sub-actions"><button type="button" class="btn btn-primary" id="subReveal">写好了，对照参考答案 ${ICON.arrow}</button></div>`;
      } else {
        inner += `<div class="sub-answer"><div class="sub-answer-head"><span>${ICON.book} 参考答案</span><small>答题不一定原话，意思说清即可</small></div>${q.ans.map(p => `<p>${renderInline(p)}</p>`).join('')}</div>`;
        inner += subMarksHtml(q, (s.marks && s.marks[q.id]) || [], answered, ans);
        if (!answered) inner += `<div class="sub-actions"><button type="button" class="btn btn-primary" id="subGrade">提交自评</button></div>`;
        inner += subFoot(q, s, ans, sec);
      }
    } else if (kind === 'derive' || kind === 'comprehensive') {
      const shown = answered ? q.steps.length : ((s.steps && s.steps[q.id]) || 0);
      inner += scratch;
      if (shown > 0) {
        inner += `<div class="sub-answer sub-derivation"><div class="sub-answer-head"><span>${ICON.book} ${hasDerivation(q) ? '推导与解答' : '参考解答'}</span><small>已展开 ${shown} / ${q.steps.length} 步</small></div>${q.steps.slice(0, shown).map((st, i) => `<div class="sub-step"><span class="step-no">${i + 1}</span><div>${renderInline(st)}</div></div>`).join('')}</div>`;
      }
      if (shown < q.steps.length) {
        inner += `<div class="sub-actions"><button type="button" class="btn btn-primary" id="subStep">${shown ? '看下一步' : '我推完了，逐步对照'} ${ICON.arrow}</button><button type="button" class="btn btn-ghost btn-small" id="subAllSteps">展开全部 ${q.steps.length} 步</button></div>`;
      } else {
        inner += subMarksHtml(q, (s.marks && s.marks[q.id]) || [], answered, ans);
        if (!answered) inner += `<div class="sub-actions"><button type="button" class="btn btn-primary" id="subGrade">提交自评</button></div>`;
        inner += subFoot(q, s, ans, sec);
      }
    } else if (kind === 'calc') {
      inner += `<div class="calc-box">
        <div class="calc-row">
          <input type="text" id="calcInput" class="calc-input" inputmode="decimal" autocomplete="off" placeholder="输入数值，如 1.6 或 1.6e-3" value="${answered ? esc(ans.raw || '') : ''}" ${answered ? 'disabled' : ''}>
          <span class="calc-unit">${esc(q.unit || '')}</span>
          ${answered ? '' : `<button type="button" class="btn btn-primary" id="calcSubmit">提交答案</button>`}
        </div>
        <div class="calc-tip">支持小数和科学计数法（如 1.6e-19）；相对误差在 ${Math.round((q.tol || 0.01) * 100)}% 以内算对。</div>
      </div>`;
      if (!answered) inner += `<div class="sub-actions"><button type="button" class="btn btn-ghost btn-small" id="calcGiveUp">不会，直接看解答</button></div>`;
      else inner += `<div class="sub-answer"><div class="sub-answer-head"><span>${ICON.book} 解答步骤</span><small>标准答案 ${fmtNum(q.ans)} ${esc(q.unit || '')}</small></div>${q.sol.map(p => `<p>${renderInline(p)}</p>`).join('')}</div>` + subFoot(q, s, ans, sec);
    }

    app.innerHTML = `<div class="view-enter quiz-stage">
      <div class="quiz-top">
        <button type="button" class="quiz-exit" id="quizExit">${ICON.back} 退出</button>
        <div class="quiz-count"><b>${s.idx + 1}</b> / ${s.ids.length}</div>
        <span class="chip ch-${q.ch}" style="color:var(--acc);background:var(--acc-soft);border-color:transparent">第${q.ch}章 · ${ch.short}</span>
      </div>
      <div class="quiz-progress"><i style="width:${Math.round((s.idx + (answered ? 1 : 0)) / s.ids.length * 100)}%"></i></div>
      <div class="q-card q-sub ch-${q.ch}">
        <div class="q-meta"><span class="chip">${TYPE_LABEL[q.type]}</span><span class="chip">${ch.title}</span></div>
        <div class="q-stem">${renderInline(q.q)}</div>
        ${inner}
      </div>
      <div class="q-keyhint"><span>${kind === 'calc' ? '算出数值后回车提交' : '先回忆，再对照'} · 答题记录自动保存在本机</span><span>参考答案依据《期末复习资料（修订版）》</span></div>
    </div>`;

    $('#quizExit').addEventListener('click', exitQuiz);
    const nx = $('#quizNext'); if (nx) nx.addEventListener('click', nextQuestion);
    $('#subScratch')?.addEventListener('input', e => { s.scratch[q.id] = e.target.value; });
    const rv = $('#subReveal'); if (rv) rv.addEventListener('click', () => { s.reveal = s.reveal || {}; s.reveal[q.id] = true; keepScroll(() => renderQuizQuestion($('#app'))); });
    const sg = $('#subGrade'); if (sg) sg.addEventListener('click', () => {
      const boxes = $$('.sub-mark input', app);
      const total = boxes.length;
      const marks = boxes.map(b => b.checked);
      const got = marks.filter(Boolean).length;
      const ok = got === total;
      s.answers[q.id] = { got, total, ok, marks };
      recordResult(q, ok);
      keepScroll(() => renderQuizQuestion($('#app')));
    });
    $$('.sub-mark input', app).forEach(b => b.addEventListener('change', () => {
      s.marks = s.marks || {};
      const arr = (s.marks[q.id] || q.marks.map(() => false)).slice();
      arr[Number(b.dataset.mi)] = b.checked;
      s.marks[q.id] = arr;
    }));
    const sb = $('#subStep'); if (sb) sb.addEventListener('click', () => { s.steps = s.steps || {}; s.steps[q.id] = Math.min(q.steps.length, ((s.steps[q.id] || 0) + 1)); keepScroll(() => renderQuizQuestion($('#app'))); });
    const sa = $('#subAllSteps'); if (sa) sa.addEventListener('click', () => { s.steps = s.steps || {}; s.steps[q.id] = q.steps.length; keepScroll(() => renderQuizQuestion($('#app'))); });
    const ci = $('#calcInput');
    const submitCalc = () => {
      if (!ci || answered) return;
      const raw = ci.value.trim();
      const num = Number(raw.replace(/[,，\s]/g, ''));
      if (raw === '' || !isFinite(num)) { toast('请输入一个数值，例如 1.6 或 1.6e-3'); ci.focus(); return; }
      const ok = Math.abs(num - q.ans) <= Math.abs(q.ans) * (q.tol || 0.01) + 1e-12;
      s.answers[q.id] = { raw, v: num, ok };
      recordResult(q, ok);
      keepScroll(() => renderQuizQuestion($('#app')));
    };
    const cs = $('#calcSubmit'); if (cs) cs.addEventListener('click', submitCalc);
    if (ci && !answered) ci.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); submitCalc(); } });
    const cg = $('#calcGiveUp'); if (cg) cg.addEventListener('click', () => {
      s.answers[q.id] = { raw: '', v: null, ok: false, gaveUp: true };
      recordResult(q, false);
      keepScroll(() => renderQuizQuestion($('#app')));
    });
  }
  function chooseOption(i) {
    const s = quizSession; if (!s) return;
    const q = currentQ(); if (!q || !isObjective(q) || s.answers[q.id] !== undefined) return;
    if (!(i >= 0 && i < q.opts.length)) return;
    s.answers[q.id] = i;
    recordResult(q, i === q.a);
    keepScroll(() => renderQuizQuestion($('#app')));
  }
  function nextQuestion() {
    const s = quizSession; if (!s) return;
    const q = currentQ(); if (!q || s.answers[q.id] === undefined) return;
    if (s.idx + 1 < s.ids.length) {
      s.idx++; toTop(); renderQuizQuestion($('#app'));
    } else {
      s.done = true;
      const qs = s.ids.map(id => QUIZ_BY_ID.get(id)).filter(Boolean);
      const pct = Math.round(qs.filter(x => answeredCorrect(x, s.answers[x.id])).length / qs.length * 100);
      if (pct > (store.q.best || 0)) store.q.best = pct;
      save(); toTop(); renderQuizResult($('#app'));
    }
  }
  function renderQuizResult(app) {
    const s = quizSession; if (!s) return renderQuizHome(app);
    const qs = s.ids.map(id => QUIZ.find(q => q.id === id)).filter(Boolean);
    const total = qs.length;
    const correct = qs.filter(q => answeredCorrect(q, s.answers[q.id])).length;
    const pct = total ? Math.round(correct / total * 100) : 0;
    const wrong = qs.filter(q => !answeredCorrect(q, s.answers[q.id]));
    const byCh = {}; qs.forEach(q => { const b = byCh[q.ch] || (byCh[q.ch] = { t: 0, c: 0 }); b.t++; if (answeredCorrect(q, s.answers[q.id])) b.c++; });
    const byType = {}; qs.forEach(q => { const k = qKind(q); const b = byType[k] || (byType[k] = { t: 0, c: 0 }); b.t++; if (answeredCorrect(q, s.answers[q.id])) b.c++; });
    const msg = pct >= 90 ? '漂亮，这一遍基本拿下了。' : pct >= 70 ? '不错，把错题回看一眼就稳了。' : pct >= 50 ? '基础还在，错的几道回原文对一对。' : '别急，先把错题对回原文，再来一遍。';
    const breakHtml = Object.keys(byCh).map(k => `<div class="rb"><b>第${k}章 ${CHAPTERS[k - 1].short}</b><span>${byCh[k].c} / ${byCh[k].t}</span></div>`).join('');
    const typeHtml = Object.keys(byType).map(k => `<span class="tb"><b>${kindLabel(k)}</b>${byType[k].c} / ${byType[k].t}</span>`).join('');
    const wrongHtml = wrong.length ? `<div class="wrong-list">${wrong.map(q => {
      const sec = SEC_TITLE[q.src];
      let detail;
      if (isObjective(q)) {
        const letters = q.type === 'tf' ? ['✓', '✕'] : ['A', 'B', 'C', 'D'];
        detail = '正确答案：' + letters[q.a] + ' · ' + renderInline(q.opts[q.a]);
      } else if (q.type === 'blank') {
        const ans = s.answers[q.id];
        detail = '答对 ' + ans.matches.filter(Boolean).length + ' / ' + q.blanks.length + ' 空 · 正确答案 ' + q.blanks.map(b => renderInline(b.answers[0])).join('、');
      } else if (q.type === 'calc') {
        detail = '标准答案：' + fmtNum(q.ans) + ' ' + esc(q.unit || '') + (s.answers[q.id] && s.answers[q.id].gaveUp ? '（未作答）' : '');
      } else {
        const a = s.answers[q.id];
        detail = '自评：' + (a ? a.got + ' / ' + a.total + ' 个要点' : '未作答');
      }
      return `<div class="wl"><b>${renderInline(q.q)}</b><span><em class="wl-type">${TYPE_LABEL[q.type]}</em>${detail}　${sec ? `<a href="#/learn/${q.ch}/${q.src}" style="color:var(--acc)">回看 §${esc(sec.title)} →</a>` : ''}</span></div>`;
    }).join('')}</div>` : '';
    app.innerHTML = `<div class="view-enter quiz-result">
      <div class="result-card">
        <div class="score-ring" style="--p:${pct}"><div class="inner">${pct}%<small>正确率</small></div></div>
        <h2>${pct >= 70 ? '这一遍，稳。' : '再练一遍，就稳了。'}</h2>
        <p class="res-sub">答对 ${correct} / ${total} 题 · ${msg}</p>
        <div class="res-break">${breakHtml}</div>
        <div class="res-types">${typeHtml}</div>
        ${wrongHtml}
        <div class="res-actions">
          ${wrong.length ? `<button type="button" class="btn btn-primary btn-small" id="resWrong">只练本次错题（${wrong.length}）${ICON.arrow}</button>` : ''}
          <button type="button" class="btn btn-ghost btn-small" id="resAgain">再练一遍这组题</button>
          <button type="button" class="btn btn-ghost btn-small" id="resRandom">五类混练</button>
          <button type="button" class="btn btn-ghost btn-small" id="resHome">返回自测首页</button>
        </div>
      </div>
    </div>`;
    const go = (ids, shuf) => { quizSession = null; startQuiz(ids, shuf); };
    const rw = $('#resWrong'); if (rw) rw.addEventListener('click', () => go(wrong.map(q => q.id), false));
    $('#resAgain').addEventListener('click', () => go(s.ids.slice(), false));
    $('#resRandom').addEventListener('click', () => go(sampleExam(EXAM_QUIZ.filter(q => quizFilter === 'all' || q.ch === Number(quizFilter)), 2), false));
    $('#resHome').addEventListener('click', exitQuiz);
  }

  /* ============================================================
     SEARCH PALETTE
     ============================================================ */
  let INDEX = null, paletteResults = [], paletteActive = -1, paletteQuery = '';
  function buildIndex() {
    const idx = [];
    CHAPTERS.forEach(ch => ch.sections.forEach(s => {
      idx.push({ type: '章节', title: `${ch.short} · ${s.num}、${s.title}`, titleText: `${s.title}`, sub: ch.title, hay: `${ch.title} ${ch.short} ${s.title} ${s.search || ''}`, href: `#/learn/${ch.id}/${s.id}`, rank: 3 });
      s.toc.forEach(t => idx.push({ type: '小节', title: `${ch.short} · ${stripLead(t.text)}`, titleText: stripLead(t.text), sub: `§${s.num} ${s.title}`, hay: `${stripLead(t.text)} ${ch.title} ${s.title}`, href: `#/learn/${ch.id}/${s.id}/${t.id}`, rank: 2 }));
    }));
    TERMS.forEach(t => idx.push({ type: '名词', title: t.term, titleText: t.term, sub: `第${t.chapter}章 · ${t.secTitle}`, hay: `${t.term} ${t.def} ${t.secTitle}`, href: `#/learn/${t.chapter}/${t.secId}`, rank: 2 }));
    FORMULAS.forEach(f => idx.push({ type: '公式', title: f.label || `§${f.secTitle} · 公式`, titleText: f.label || f.secTitle, sub: f.context || f.secTitle, hay: `${f.label || ''} ${f.context || ''} ${f.secTitle} ${f.tex}`, href: `#/learn/${f.chapter}/${f.secId}`, rank: 1 }));
    Object.values(SIMS).forEach(s => { if (s && s.mount) idx.push({ type: '实验', title: s.title, titleText: s.title, sub: `第${s.ch}章 · ${s.desc}`, hay: `${s.title} ${s.subtitle || ''} ${s.desc} ${(s.points || []).join(' ')}`, href: `#/lab/${s.id}`, rank: 2 }); });
    return idx;
  }
  function searchAll(query) {
    const q = query.trim().toLowerCase(); if (!q) return [];
    const words = q.split(/\s+/).filter(Boolean);
    const scored = [];
    for (const it of (INDEX || (INDEX = buildIndex()))) {
      const t = it.titleText.toLowerCase(), h = it.hay.toLowerCase();
      let score = 0;
      if (t === q) score = 130; else if (t.startsWith(q)) score = 95; else if (t.includes(q)) score = 70;
      if (h.includes(q)) score += 38;
      if (score && words.length > 1 && words.every(w => h.includes(w))) score += 18;
      if (score) scored.push({ it, score: score + it.rank * 2 });
    }
    scored.sort((a, b) => b.score - a.score || a.it.titleText.length - b.it.titleText.length);
    const counts = {}, out = [];
    for (const x of scored) {
      counts[x.it.type] = (counts[x.it.type] || 0) + 1;
      if (counts[x.it.type] > 5) continue;
      out.push(x.it);
      if (out.length >= 18) break;
    }
    return out;
  }
  function paletteSnippet(it, q) {
    if (it.type === '章节') {
      const low = it.hay.toLowerCase(), i = low.indexOf(q.toLowerCase());
      if (i > 0 && it.hay.length > 80) {
        const start = Math.max(0, i - 24);
        return (start > 0 ? '…' : '') + it.hay.slice(start, start + 68).replace(/\s+/g, ' ') + '…';
      }
      return it.sub;
    }
    return it.sub;
  }
  function renderPaletteResults() {
    const box = $('#paletteResults'); if (!box) return;
    const q = paletteQuery.trim();
    if (!q) {
      box.innerHTML = `<div class="pal-sugs"><p>奇迹快捷入口：</p><button type="button" class="sug" data-cmd="flash">⚡ 立即闪一题（Q）</button><button type="button" class="sug" data-cmd="galaxy">✦ 飞入知识星图</button><button type="button" class="sug" data-cmd="lab3d">🧊 打开 3D 实验剧场</button><p style="margin-top:10px">没有想好搜什么？试试这些：</p>${['居里定律', '马西森定律', '电滞回线', '介电损耗', '磁畴', '拉曼散射', '塞贝克效应'].map(s => `<button type="button" class="sug" data-sug="${s}">${s}</button>`).join('')}</div>`;
      paletteResults = []; paletteActive = -1; return;
    }
    const res = searchAll(q); paletteResults = res; paletteActive = res.length ? 0 : -1;
    if (!res.length) { box.innerHTML = `<div class="pal-empty">没有找到“${esc(q)}”。试试更短的词，比如“热容”“能带”“磁滞”。</div>`; return; }
    let html = '', lastType = '';
    res.forEach((it, i) => {
      if (it.type !== lastType) { html += `<div class="pal-group">${it.type}</div>`; lastType = it.type; }
      html += `<div class="pal-item${i === 0 ? ' on' : ''}" data-i="${i}"><span class="type">${it.type}</span><div class="body"><div class="title">${hl(it.title, q)}</div><div class="sub">${hl(paletteSnippet(it, q), q)}</div></div></div>`;
    });
    box.innerHTML = html;
  }
  function movePalette(delta) {
    if (!paletteResults.length) return;
    paletteActive = (paletteActive + delta + paletteResults.length) % paletteResults.length;
    $$('.pal-item').forEach(el => el.classList.toggle('on', Number(el.dataset.i) === paletteActive));
    const el = $(`.pal-item[data-i="${paletteActive}"]`); if (el) el.scrollIntoView({ block: 'nearest' });
  }
  function openPaletteResult(it) {
    if (!it) return;
    closePalette();
    if (location.hash === it.href) onRoute(); else location.hash = it.href;
  }
  function openPalette() {
    const el = $('#palette'); if (!el) return;
    el.hidden = false; document.body.style.overflow = 'hidden';
    el.innerHTML = `<div class="palette-box" role="dialog" aria-modal="true" aria-label="搜索">
        <div class="palette-input">${ICON.search}<input id="paletteInput" type="text" placeholder="搜索章节、名词、公式、实验…" autocomplete="off" spellcheck="false"><kbd>ESC</kbd></div>
        <div class="palette-results" id="paletteResults"></div>
        <div class="palette-foot"><span><kbd>↑</kbd><kbd>↓</kbd> 选择</span><span><kbd>Enter</kbd> 打开</span><span><kbd>/</kbd> 随时唤起</span></div>
      </div>`;
    paletteQuery = ''; paletteResults = []; paletteActive = -1;
    renderPaletteResults();
    const input = $('#paletteInput');
    input.addEventListener('input', () => { paletteQuery = input.value; renderPaletteResults(); });
    $('#paletteResults').addEventListener('click', e => {
      const cmd = e.target.closest('[data-cmd]');
      if (cmd) {
        const c = cmd.dataset.cmd; closePalette();
        if (c === 'flash' && window.MPP_EX) window.MPP_EX.openFlash({});
        else if (c === 'galaxy') location.hash = '#/galaxy';
        else if (c === 'lab3d') location.hash = '#/lab/lattice3d';
        return;
      }
      const sug = e.target.closest('.sug'); if (sug) { input.value = sug.dataset.sug; paletteQuery = input.value; renderPaletteResults(); input.focus(); return; }
      const item = e.target.closest('.pal-item'); if (item) openPaletteResult(paletteResults[Number(item.dataset.i)]);
    });
    setTimeout(() => input.focus(), 30);
  }
  function closePalette() {
    const el = $('#palette'); if (!el || el.hidden) return;
    el.hidden = true; el.innerHTML = ''; document.body.style.overflow = '';
  }

  /* ============================================================
     LIGHTBOX
     ============================================================ */
  function openLightbox(img) {
    const lb = $('#lightbox'); if (!lb) return;
    lb.innerHTML = `<button type="button" class="lb-close" aria-label="关闭">×</button><img src="${img.getAttribute('src')}" alt="${esc(img.getAttribute('alt') || '')}"><p>${esc(img.getAttribute('data-cap') || img.getAttribute('alt') || '')}</p>`;
    lb.hidden = false; document.body.style.overflow = 'hidden';
  }
  function closeLightbox() {
    const lb = $('#lightbox'); if (!lb || lb.hidden) return;
    lb.hidden = true; lb.innerHTML = ''; document.body.style.overflow = '';
  }

  /* ============================================================
     GLOBAL EVENTS / INIT
     ============================================================ */
  function isTyping(e) {
    const t = e.target; return t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable);
  }
  function bindGlobal() {
    window.addEventListener('hashchange', onRoute);

    const tt = $('#themeToggle');
    if (tt) tt.addEventListener('click', () => applyTheme(document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark', false));
    const st = $('#searchTrigger');
    if (st) st.addEventListener('click', openPalette);
    // 字号（全文缩放）按钮 + 弹出菜单
    const fsBtn = $('#fsToggle'), fsPop = $('#fsPop');
    const closeFs = () => { if (fsPop) fsPop.hidden = true; if (fsBtn) fsBtn.setAttribute('aria-expanded', 'false'); };
    if (fsBtn && fsPop) {
      fsBtn.addEventListener('click', e => {
        e.stopPropagation();
        const willOpen = fsPop.hidden;
        fsPop.hidden = !willOpen;
        fsBtn.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
      });
      fsPop.addEventListener('click', e => {
        const b = e.target.closest('button[data-fs]'); if (!b) return;
        applyFontScale(Number(b.dataset.fs), false);
        closeFs();
      });
    }

    const lb = $('#lightbox');
    if (lb) lb.addEventListener('click', e => { if (e.target.tagName !== 'IMG') closeLightbox(); });
    document.addEventListener('click', e => {
      const img = e.target.closest('img[data-zoom]');
      if (img) { openLightbox(img); return; }
      const qs = e.target.closest('[data-quiz-start]');
      if (qs) { quizFilter = String(qs.dataset.quizStart); quizSession = null; pendingQuizCh = String(qs.dataset.quizStart); }
      const item = e.target.closest('.pal-item'); // no-op
      if (fsPop && !fsPop.hidden && !e.target.closest('.fs-wrap')) closeFs();
    });
    const pal = $('#palette');
    if (pal) pal.addEventListener('mousedown', e => { if (e.target === pal) closePalette(); });
    const toTop = $('#toTop');
    if (toTop) toTop.addEventListener('click', () => window.scrollTo({ top: 0, behavior: reduceMotion() ? 'auto' : 'smooth' }));

    document.addEventListener('keydown', e => {
      // palette open: handle keys
      if (!pal.hidden) {
        if (e.key === 'Escape') { e.preventDefault(); closePalette(); return; }
        if (e.key === 'ArrowDown') { e.preventDefault(); movePalette(1); return; }
        if (e.key === 'ArrowUp') { e.preventDefault(); movePalette(-1); return; }
        if (e.key === 'Enter') {
          if (paletteActive >= 0 && paletteResults[paletteActive]) { e.preventDefault(); openPaletteResult(paletteResults[paletteActive]); }
          return;
        }
      }
      if (!lb.hidden) { if (e.key === 'Escape') { e.preventDefault(); closeLightbox(); } return; }
      // quiz keys
      if (currentRoute === 'quiz' && quizSession && !quizSession.done && !isTyping(e)) {
        const q = currentQ(); if (!q) return;
        const answered = quizSession.answers[q.id] !== undefined;
        if (!answered && isObjective(q)) {
          let pick = -1;
          if (/^[1-4]$/.test(e.key)) pick = Number(e.key) - 1;
          else if (/^[a-dA-D]$/.test(e.key) && q.type !== 'tf') pick = 'abcd'.indexOf(e.key.toLowerCase());
          if (pick >= 0 && pick < q.opts.length) { e.preventDefault(); chooseOption(pick); return; }
        } else if (answered && e.key === 'Enter') { e.preventDefault(); nextQuestion(); return; }
      }
      // open palette
      if (!isTyping(e) && (e.key === '/' || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k'))) {
        e.preventDefault(); openPalette();
      }
      if (e.key === 'Escape') { closeFs(); closeLightbox(); }
    });
  }

  function renderNotFound(app, msg) {
    app.innerHTML = `<div class="view-enter"><div class="empty" style="padding:120px 20px"><b>${esc(msg || '这一页走丢了')}</b>回到首页，或者从顶部导航重新选一个入口。<div style="margin-top:18px"><a class="btn btn-primary btn-small" href="#/home">回到总览</a></div></div></div>`;
    currentCleanup = null;
  }

  function init() {
    buildNav();
    applyTheme(store.theme || 'light', true);
    applyFontScale(store.fs || 1, true);
    bindGlobal();
    if (window.MPP_EX) MPP_EX.init({
      QUIZ, CHAPTERS, store: () => store, save, recordResult, bumpActivity: (n) => { bumpActivity(n); save(); }, renderInline, renderMath
    });
    if (!location.hash) setHashSilently('#/home');
    onRoute();
    updateGlobalProgress();
    setTimeout(() => { if (window.MPP_EX) MPP_EX.moveNavPill(currentRoute); }, 300);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

})();
