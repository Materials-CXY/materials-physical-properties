/* ============================================================
   四象体验增强层（奇迹模式）
   - 顶部滑动导航胶囊
   - 全局「闪一题」快考盲盒（连击 / 错题回炉 / 彩带庆祝 / 记入总进度）
   - 首页「四象修炼星核」雷达 + 70 天学习热力图 + 智能下一步
   - 3D 实验卡片实时微缩预览 + 知识长卷内嵌实验管理器 + 星点高光交互
   ============================================================ */
(function () {
  'use strict';
  let deps = null;
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
  function fmtDay(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }

  /* ---------- 顶部滑动胶囊 ---------- */
  function moveNavPill(name) {
    const nav = document.getElementById('topnav'); if (!nav) return;
    let glider = nav.querySelector('.nav-glider');
    if (!glider) { glider = document.createElement('span'); glider.className = 'nav-glider'; nav.insertBefore(glider, nav.firstChild); }
    const a = nav.querySelector('a.active') || nav.querySelector(`a[href="#/${name}"]`);
    if (!a) { glider.style.opacity = '0'; return; }
    glider.style.opacity = '1';
    glider.style.width = a.offsetWidth + 'px';
    glider.style.top = a.offsetTop + 'px';
    glider.style.height = a.offsetHeight + 'px';
    glider.style.transform = `translateX(${a.offsetLeft}px)`;
  }

  /* ---------- 全局闪考盲盒 ---------- */
  const flash = { open: false, ch: 0, sec: '', q: null, answered: false, chosen: -1, streak: 0, mask: null, opts: null };

  function getJudgmentPool() {
    const QUIZ = deps.QUIZ || [];
    return QUIZ.filter(q => q.type === 'tf');
  }
  function poolForFlash() {
    const pool = getJudgmentPool();
    let list = pool;
    if (flash.sec) {
      const inSec = pool.filter(q => String(q.src) === String(flash.sec));
      if (inSec.length) list = inSec;
      else if (flash.ch) list = pool.filter(q => q.ch === flash.ch);
    } else if (flash.ch) list = pool.filter(q => q.ch === flash.ch);
    if (!list.length) list = pool;
    return list;
  }
  function pickNextQ() {
    const list = poolForFlash();
    const store = deps.store();
    let candidates = list.filter(q => q.id !== (flash.q && flash.q.id));
    if (!candidates.length) candidates = list;
    // 35% 概率优先抽取错题本内的题（若该范围内有）
    const wrongIds = (store.q && store.q.wrong) || [];
    const wrongIn = candidates.filter(q => wrongIds.includes(q.id));
    const fromWrong = wrongIn.length && Math.random() < 0.35;
    const src = fromWrong ? wrongIn : candidates;
    const q = src[Math.floor(Math.random() * src.length)];
    return { q, fromWrong };
  }

  function openFlash(opts) {
    opts = opts || {};
    if (!deps) return;
    if (flash.mask) closeFlash();
    flash.open = true; flash.ch = opts.ch || 0; flash.sec = opts.sec || '';
    flash.answered = false; flash.chosen = -1; flash.streak = 0; flash.lastFromWrong = false;
    const mask = document.createElement('div');
    mask.className = 'flash-mask'; mask.id = 'flashMask';
    flash.mask = mask;
    document.body.appendChild(mask);
    document.documentElement.classList.add('flash-lock');
    mask.addEventListener('mousedown', e => { if (e.target === mask) closeFlash(); });
    renderFlashShell();
    nextFlashQ();
  }

  function renderFlashShell() {
    const m = flash.mask; if (!m) return;
    const chips = [{ c: 0, label: '全册混合' }, { c: 1, label: '热' }, { c: 2, label: '电' }, { c: 3, label: '磁' }, { c: 4, label: '光' }];
    m.innerHTML =
      `<div class="flash-dialog" role="dialog" aria-modal="true" aria-label="闪考盲盒">
         <div class="flash-glowbar"></div>
         <header class="flash-head">
           <div class="flash-title">
             <span class="flash-bolt"><svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" style="display:block;color:#fff"><path d="M13.2 2.2 4.6 13.4h6.1L9.6 21.8l8.6-11.3h-6.2l1.2-8.3z"/></svg></span>
             <div><b>闪考盲盒</b><small>判断快答 · 自动判分 · 错题自动进错题本</small></div>
           </div>
           <div class="flash-streaks">
             <span class="fl-streak" title="连续答对">🔥 连对 <b id="flStreak">0</b></span>
             <span class="fl-best">最佳 <b id="flBest">${(deps.store().flash && deps.store().flash.bestStreak) || 0}</b></span>
           </div>
           <button type="button" class="flash-x" aria-label="关闭闪考">×</button>
         </header>
         <div class="flash-subbar">
           <div class="fl-chips">${chips.map(c => `<button type="button" data-fl-ch="${c.c}" class="${flash.ch === c.c ? 'on' : ''}">${c.label}</button>`).join('')}</div>
           <span class="fl-range-note" id="flRangeNote"></span>
         </div>
         <div class="flash-body" id="flBody"></div>
         <footer class="flash-foot">
           <span class="fl-kbd"><kbd>1</kbd>–<kbd>2</kbd> 选答案 <kbd>Enter</kbd> 下一题 <kbd>Esc</kbd> 退出</span>
           <div class="fl-foot-btns">
             <a href="#/quiz" class="fl-link-quiz">进入五类考前练习 →</a>
             <button type="button" class="btn btn-primary fl-next-btn" id="flNextBtn" disabled>答完这题就能下一题</button>
           </div>
         </footer>
       </div>`;
    m.querySelector('.flash-x').addEventListener('click', closeFlash);
    m.querySelector('#flNextBtn').addEventListener('click', nextFlashQ);
    m.querySelector('.fl-link-quiz').addEventListener('click', closeFlash);
    m.querySelectorAll('[data-fl-ch]').forEach(b => b.addEventListener('click', () => {
      flash.ch = Number(b.dataset.flCh); flash.sec = '';
      m.querySelectorAll('[data-fl-ch]').forEach(x => x.classList.toggle('on', x === b));
      nextFlashQ();
    }));
  }

  function nextFlashQ() {
    if (!flash.open) return;
    const pick = pickNextQ();
    flash.q = pick.q; flash.lastFromWrong = pick.fromWrong;
    flash.answered = false; flash.chosen = -1;
    renderFlashBody();
  }

  function renderFlashBody() {
    const body = flash.mask && flash.mask.querySelector('#flBody'); if (!body || !flash.q) return;
    const q = flash.q, store = deps.store();
    const chShort = (deps.CHAPTERS[q.ch - 1] && deps.CHAPTERS[q.ch - 1].short) || '';
    const chColor = ['#e86a33', '#2884c7', '#6d5bd0', '#d5961e'][q.ch - 1] || '#e86a33';
    const typeName = '判断题';
    const noteEl = flash.mask.querySelector('#flRangeNote');
    if (noteEl) noteEl.textContent = (flash.sec ? '范围：§' + flash.sec + '（题库不足时扩展至本章）' : flash.ch ? `范围：第${flash.ch}章 ${chShort}` : '范围：热·电·磁·光随机掉落') + (flash.lastFromWrong ? ' · ♻ 错题本回炉' : '');
    const opts = (q.opts || []).map((op, i) => {
      let cls = 'fl-opt';
      if (flash.answered) {
        if (i === q.a) cls += ' correct';
        else if (i === flash.chosen) cls += ' wrong';
        else cls += ' dim';
      }
      return `<button type="button" class="${cls}" data-fl-opt="${i}" ${flash.answered ? 'disabled' : ''}>
          <span class="fl-key">${i + 1}</span><div class="fl-opt-txt">${deps.renderInline(String(op).replace(/^\d+[\.、]\s*/, ''))}</div>
        </button>`;
    }).join('');
    let expHtml = '';
    if (flash.answered) {
      const ok = flash.chosen === q.a;
      expHtml = `<div class="fl-exp ${ok ? 'ok' : 'no'}">
          <div class="fl-exp-head"><b>${ok ? '✓ 答对了！星核能量 +1' : '✗ 这题掉进陷阱了，已收进错题本'}</b><span>正确答案：${String.fromCharCode(65 + (q.a || 0))}</span></div>
          ${q.exp ? `<div class="fl-exp-txt">${deps.renderInline(q.exp)}</div>` : ''}
        </div>`;
    }
    body.innerHTML =
      `<div class="fl-qcard ${flash.answered ? (flash.chosen === q.a ? 'was-ok' : 'was-no') : ''}">
         <div class="fl-qmeta"><span class="fl-ch-badge" style="--cc:${chColor}">第${q.ch}章 · ${esc(chShort)}</span><span>${typeName}${q.src ? ' · 对应 §' + esc(q.src) : ''}</span>${flash.lastFromWrong ? '<span class="fl-wrong-tag">错题回炉</span>' : ''}</div>
         <h3 class="fl-stem">${deps.renderInline(q.q)}</h3>
         <div class="fl-opts">${opts}</div>
         ${expHtml}
       </div>`;
    body.querySelectorAll('[data-fl-opt]').forEach(b => b.addEventListener('click', () => answerFlash(Number(b.dataset.flOpt))));
    const btn = flash.mask.querySelector('#flNextBtn');
    if (flash.answered) { btn.disabled = false; btn.textContent = '下一题 → (Enter)'; } else { btn.disabled = true; btn.textContent = '点选答案立即判分'; }
    const stEl = flash.mask.querySelector('#flStreak'); if (stEl) stEl.textContent = flash.streak;
    const bestEl = flash.mask.querySelector('#flBest'); if (bestEl) bestEl.textContent = (store.flash && store.flash.bestStreak) || 0;
  }

  function answerFlash(idx) {
    if (!flash.open || flash.answered || !flash.q) return;
    const q = flash.q;
    if (idx < 0 || idx >= (q.opts || []).length) return;
    const ok = idx === q.a;
    flash.answered = true; flash.chosen = idx;
    flash.streak = ok ? flash.streak + 1 : 0;
    const st = deps.store();
    st.flash = st.flash || { bestStreak: 0, total: 0 };
    st.flash.total = (st.flash.total || 0) + 1;
    if (flash.streak > (st.flash.bestStreak || 0)) st.flash.bestStreak = flash.streak;
    deps.recordResult(q, ok); // 内部已 save()
    deps.bumpActivity(1);
    deps.save();
    renderFlashBody();
    if (ok && flash.streak > 0 && flash.streak % 5 === 0) spawnConfetti();
  }

  function closeFlash() {
    if (!flash.mask) return;
    flash.open = false;
    flash.mask.remove(); flash.mask = null;
    document.documentElement.classList.remove('flash-lock');
  }

  function spawnConfetti() {
    const wrap = document.createElement('div'); wrap.className = 'confetti-layer';
    const colors = ['#f47a3c', '#38bdf8', '#8b7cff', '#f5b83d', '#4ade80'];
    for (let i = 0; i < 36; i++) {
      const p = document.createElement('i');
      p.style.left = (40 + Math.random() * 20) + '%';
      p.style.background = colors[i % colors.length];
      p.style.setProperty('--dx', ((Math.random() - 0.5) * 560).toFixed(0) + 'px');
      p.style.setProperty('--dy', (160 + Math.random() * 320).toFixed(0) + 'px');
      p.style.setProperty('--rot', ((Math.random() - 0.5) * 900).toFixed(0) + 'deg');
      p.style.animationDelay = (Math.random() * 0.12).toFixed(2) + 's';
      wrap.appendChild(p);
    }
    document.body.appendChild(wrap);
    setTimeout(() => wrap.remove(), 1600);
  }

  /* ---------- 首页「四象修炼星核」 ---------- */
  function renderHomeCoreHTML() {
    if (!deps) return '';
    const st = deps.store(), DATA = window.MPP_DATA, SIMS = window.MPP_SIMS || {};
    const sims = Object.values(SIMS).filter(s => s && s.mount);
    const CHC = ['#e86a33', '#2884c7', '#6d5bd0', '#d5961e'];
    const chapters = DATA.chapters;
    const mastered = st.terms ? (st.terms.mastered || []) : [];
    const read = st.read || {};
    const axes = chapters.map(c => {
      const secs = c.sections, totalSec = secs.length || 1;
      const rCnt = secs.filter(s => read[s.id] || read[c.id + '/' + s.id]).length;
      const readPct = rCnt / totalSec * 100;
      const bc = (st.q && st.q.byCh && st.q.byCh[c.id]) || { a: 0, c: 0 };
      const acc = bc.a ? bc.c / bc.a * 100 : 0;
      const tList = DATA.terms.filter(t => t.chapter === c.id);
      const mCnt = tList.filter(t => mastered.includes(t.id)).length;
      const termPct = tList.length ? mCnt / tList.length * 100 : 0;
      const cSims = sims.filter(s => s.ch === c.id);
      const played = cSims.filter(s => st.labs && st.labs[s.id]).length;
      const labPct = cSims.length ? played / cSims.length * 100 : 0;
      const score = Math.round(readPct * 0.40 + acc * 0.30 + termPct * 0.20 + labPct * 0.10);
      return { ch: c.id, short: c.short, title: c.title, score, readPct, rCnt, totalSec, acc, bcA: bc.a, termPct, labPct, played, simN: cSims.length };
    });

    // 罗盘式四象雷达（上热 / 右电 / 下磁 / 左光）
    const cx = 150, cy = 150, R = 100;
    const dirs = [[0, -1], [1, 0], [0, 1], [-1, 0]];
    const ringPts = k => dirs.map(d => `${(cx + d[0] * R * k).toFixed(1)},${(cy + d[1] * R * k).toFixed(1)}`).join(' ');
    // 内圈 28% 为“星核底座”视觉半径，外推对应完成度
    const visR = s => 0.26 + s / 100 * 0.74;
    const poly = axes.map(a => visR(a.score)).map((k, i) => `${(cx + dirs[i][0] * R * k).toFixed(1)},${(cy + dirs[i][1] * R * k).toFixed(1)}`).join(' ');
    const labelPos = [[cx, cy - R - 16], [cx + R + 22, cy - 10], [cx, cy + R + 24], [cx - R - 22, cy - 10]];
    const svg = `<svg viewBox="0 0 300 300" class="core-radar" role="img" aria-label="四象能力雷达图">
      <defs>
        <linearGradient id="coreGrad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#f47a3c" stop-opacity=".75"/><stop offset="50%" stop-color="#8b7cff" stop-opacity=".55"/><stop offset="100%" stop-color="#38bdf8" stop-opacity=".7"/>
        </linearGradient>
        <filter id="coreGlow" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="4" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
      </defs>
      <circle cx="${cx}" cy="${cy}" r="${R + 12}" fill="none" stroke="currentColor" stroke-opacity=".06"/>
      ${[0.25, 0.5, 0.75, 1].map(k => `<polygon points="${ringPts(k)}" fill="none" stroke="currentColor" stroke-opacity="${k === 1 ? '.24' : '.12'}" stroke-width="1"/>`).join('')}
      ${dirs.map(d => `<line x1="${cx}" y1="${cy}" x2="${cx + d[0] * R}" y2="${cy + d[1] * R}" stroke="currentColor" stroke-opacity=".15" stroke-dasharray="3 4"/>`).join('')}
      <circle cx="${cx}" cy="${cy}" r="${R * 0.26}" fill="currentColor" fill-opacity=".04" stroke="currentColor" stroke-opacity=".14" stroke-dasharray="2 3"/>
      <polygon points="${poly}" fill="url(#coreGrad)" fill-opacity=".38" stroke="url(#coreGrad)" stroke-width="2.4" stroke-linejoin="round" filter="url(#coreGlow)"/>
      ${axes.map((a, i) => {
        const k = visR(a.score), vx = cx + dirs[i][0] * R * k, vy = cy + dirs[i][1] * R * k;
        return `<circle cx="${vx}" cy="${vy}" r="5" fill="${CHC[i]}" stroke="#fff" stroke-width="1.6"/>`;
      }).join('')}
      ${axes.map((a, i) => {
        const [lx, ly] = labelPos[i], anc = 'middle';
        return `<text x="${lx}" y="${ly}" text-anchor="${anc}" class="cr-name" fill="${CHC[i]}">${a.short}</text>
          <text x="${lx}" y="${ly + 16}" text-anchor="${anc}" class="cr-score">${a.score}<tspan class="cr-unit">分</tspan></text>`;
      }).join('')}
      <circle cx="${cx}" cy="${cy}" r="5" fill="#f5b83d"/>
    </svg>`;

    // 70 天热力图（10 周 × 7 天）
    const activity = st.activity || {};
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const dayOfWeek = (today.getDay() + 6) % 7; // 周一为 0
    const endOfThisWeek = new Date(today); endOfThisWeek.setDate(today.getDate() + (6 - dayOfWeek));
    const cells = [];
    for (let w = 9; w >= 0; w--) {
      for (let d = 0; d < 7; d++) {
        const cellDate = new Date(endOfThisWeek); cellDate.setDate(endOfThisWeek.getDate() - (w * 7 + (6 - d)));
        const key = fmtDay(cellDate), v = activity[key] || 0, future = cellDate > today;
        const lvl = future ? -1 : v === 0 ? 0 : v < 3 ? 1 : v < 8 ? 2 : v < 16 ? 3 : 4;
        const isToday = key === fmtDay(today);
        cells.push({ x: (9 - w) * 15, y: d * 15, lvl, key, v, isToday });
      }
    }
    let streakDays = 0;
    for (let i = 0; i < 120; i++) {
      const d = new Date(today); d.setDate(today.getDate() - i);
      const v = activity[fmtDay(d)] || 0;
      if (v > 0) streakDays++;
      else if (i === 0) continue; // 今天还没学不打断连续记录
      else break;
    }

    // 智能下一步推荐（找综合分最低的一章 + 未玩的 3D 模型）
    const weakest = axes.slice().sort((a, b) => a.score - b.score)[0];
    const wCh = chapters[weakest.ch - 1];
    const unplayed3D = sims.filter(s => s.is3D && !(st.labs && st.labs[s.id]));
    let recTitle, recDesc, recHref, recLabel;
    if (weakest.rCnt === 0) {
      recTitle = `去点亮第${wCh.id}章「${wCh.short}」的第一节`;
      recDesc = `这章修炼分目前 ${weakest.score} 分，从一节原文开始比直接硬背公式更稳。`;
      recHref = `#/learn/${wCh.id}`; recLabel = '去读本章 →';
    } else if (weakest.played < weakest.simN && unplayed3D.length) {
      const recSim = unplayed3D[Math.floor(Math.random() * unplayed3D.length)];
      recTitle = '拨一拨还没玩过的 3D：' + recSim.title;
      recDesc = `它属于第${recSim.ch}章，拖动滑块把抽象的物理量变成眼前的现象，再去自测记得最牢。`;
      recHref = `#/lab/${recSim.id}`; recLabel = '进入 3D 实验 →';
    } else {
      recTitle = `回炉第${wCh.id}章「${wCh.short}」的题库`;
      recDesc = weakest.bcA ? `本章答题正确率 ${Math.round(weakest.acc)}%，去错题本或题型靶场把薄弱题型补上。` : '本章还没开考，先刷一组客观题摸摸底。';
      recHref = '#/quiz'; recLabel = '去自测中心 →';
    }

    return `<section class="home-sec core-sec">
      <div class="section-head core-sec-head">
        <div><div class="eyebrow">YOUR QUADRANT CORE · 个人修炼星核</div><h2>你的四象，修炼到哪一象了？</h2></div>
        <p class="core-hint">数据全部来自你本机的阅读勾选、实验探索与自测记录，离线自动更新，绝不上传。</p>
      </div>
      <div class="core-grid">
        <div class="core-card core-radar-card">
          <div class="core-card-h"><b>四象能力罗盘</b><span>满分 100 / 象</span></div>
          <div class="core-radar-wrap">${svg}</div>
          <div class="core-legend-row">${axes.map(a => `<span title="阅读${Math.round(a.readPct)}% · 正确率${Math.round(a.acc)}% · 名词${Math.round(a.termPct)}% · 实验${Math.round(a.labPct)}%"><i style="background:${CHC[a.ch - 1]}"></i>${a.short}<b>${a.score}</b></span>`).join('')}</div>
          <p class="core-formula-note">计分构成：阅读勾选 40% · 自测正确率 30% · 名词掌握 20% · 实验探索 10%</p>
        </div>
        <div class="core-card core-heat-card">
          <div class="core-card-h"><b>学习星轨热力</b><span>近 70 天</span></div>
          <div class="core-streak-line"><b>${streakDays}</b><span>连续活跃天数</span><em>${streakDays > 0 ? (streakDays >= 3 ? '火种正旺，继续保持！' : '每天来碰一下物理就会变强') : '今天来闪一道题，点燃今天的火种'}</em></div>
          <div class="core-heat-scroll">
            <svg viewBox="0 0 148 108" class="core-heat" role="img" aria-label="近 70 天学习活跃热力图">
              ${cells.map(c => `<rect x="${c.x}" y="${c.y}" width="11.5" height="11.5" rx="3" class="hcell lv${c.lvl}" ${c.isToday ? 'stroke="#f5b83d" stroke-width="1.4"' : ''}><title>${c.key}：${c.lvl < 0 ? '未来' : c.v + ' 次学习动作'}</title></rect>`).join('')}
            </svg>
          </div>
          <div class="core-heat-foot"><span>10 周前 → 今天</span><span class="core-scale">少 <i class="lv0"></i><i class="lv1"></i><i class="lv2"></i><i class="lv3"></i><i class="lv4"></i> 多</span></div>
          <div class="core-mini-stats">
            <div><b>${Object.keys(st.labs || {}).length}</b><span>已探索模型 / ${sims.length}</span></div>
            <div><b>${(st.flash && st.flash.bestStreak) || 0}</b><span>闪考最佳连对</span></div>
          </div>
        </div>
        <div class="core-card core-rec-card">
          <div class="core-card-h"><b>下一步，咬这一口最划算</b><span class="rec-pulse">AI 本地策略</span></div>
          <div class="rec-beacon"><i></i><span>当前最该补强：第 ${weakest.ch} 象 · ${weakest.title}</span></div>
          <h3>${esc(recTitle)}</h3>
          <p>${esc(recDesc)}</p>
          <div class="rec-ch-bars">
            ${axes.map(a => `<div class="rcb-row"><span>${a.short}</span><div class="rcb-track"><i style="width:${Math.max(3, a.score)}%;background:${CHC[a.ch - 1]}"></i></div><b>${a.score}</b></div>`).join('')}
          </div>
          <div class="rec-btns">
            <a href="${recHref}" class="btn btn-primary">${esc(recLabel)}</a>
            <button type="button" class="btn btn-ghost" data-open-flash="1">⚡ 先闪一题</button>
          </div>
        </div>
      </div>
    </section>`;
  }

  /* ---------- 3D 实验卡片微缩实时预览 ---------- */
  const thumbAnims = {};
  function makeThumbDrawer(kind) {
    const TAU = Math.PI * 2;
    function P(x, y, z, yaw, pitch, s) {
      s = s || 18;
      const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
      const x1 = x * cy + z * sy, z1 = -x * sy + z * cy;
      const y2 = y * cp - z1 * sp;
      const f = 140 / (140 + z1 * s);
      return [x1 * s * f, -y2 * s * f];
    }
    function seg(ctx, a, b, col, w, al) {
      ctx.strokeStyle = col; ctx.globalAlpha = al == null ? 0.6 : al; ctx.lineWidth = w || 1.2;
      ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); ctx.globalAlpha = 1;
    }
    return function (ctx, W, H, t) {
      ctx.clearRect(0, 0, W, H);
      const sc = Math.min(W / 275, H / 142);
      ctx.save(); ctx.translate(W / 2, H / 2 + 4); ctx.scale(sc, sc);
      const yaw = t * 0.55, pitch = 0.38;
      if (kind === 'lattice3d') {
        const pts = [];
        for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) for (let z = -1; z <= 1; z++) {
          const p = [x * 1.3 + Math.sin(t * 6 + z) * 0.18, y * 1.3 + Math.cos(t * 7 + x) * 0.18, z * 1.3];
          pts.push(P(p[0], p[1], p[2], yaw, pitch));
        }
        for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) if (Math.hypot(pts[i][0] - pts[j][0], pts[i][1] - pts[j][1]) < 42) seg(ctx, pts[i], pts[j], '#ff9b54', 1, 0.32);
        pts.forEach(p => { ctx.fillStyle = '#ff9452'; ctx.beginPath(); ctx.arc(p[0], p[1], 3, 0, TAU); ctx.fill(); });
      } else if (kind === 'flash3d') {
        for (let i = 0; i < 16; i++) for (let j = -2; j <= 2; j++) {
          const x = (i / 15 - 0.5) * 5.5, wave = (x + 3) / 6, pos = (t * 0.4) % 1;
          const heat = Math.exp(-Math.pow((wave - pos) * 3.2, 2)) * (1 - Math.abs(j) * 0.12);
          const p = P(x, j * 0.48, j * 0.3, yaw * 0.7, pitch);
          ctx.fillStyle = `rgb(${Math.round(45 + heat * 210)},${Math.round(110 + heat * 50)},${Math.round(225 - heat * 190)})`;
          ctx.beginPath(); ctx.arc(p[0], p[1], 3.1, 0, TAU); ctx.fill();
        }
      } else if (kind === 'fermi3d') {
        const kB = 2.2, cube = [[-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1], [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]].map(p => P(p[0] * kB, p[1] * kB, p[2] * kB, yaw, pitch));
        const ed = [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]];
        ed.forEach(e => seg(ctx, cube[e[0]], cube[e[1]], '#7dd3fc', 1.3, 0.7));
        for (let i = 0; i < 90; i++) {
          const u = (i * 2.39996), yy = 1 - (i / 89) * 2, rr = Math.sqrt(Math.max(0, 1 - yy * yy)), r = 2.1 + Math.sin(t * 1.2) * 0.35;
          const p = P(Math.cos(u) * rr * r, yy * r, Math.sin(u) * rr * r, yaw, pitch);
          ctx.fillStyle = r > kB && (Math.abs(Math.cos(u) * rr * r) > kB) ? '#ff5d3b' : '#38bdf8';
          ctx.beginPath(); ctx.arc(p[0], p[1], 2.1, 0, TAU); ctx.fill();
        }
      } else if (kind === 'meissner3d') {
        for (let k = -3; k <= 3; k++) {
          ctx.beginPath();
          for (let i = 0; i <= 24; i++) {
            const x = (i / 24 - 0.5) * 6.4, y0 = k * 0.42, bend = (y0 >= 0 ? 1 : -1) * Math.max(0, 1.7 - Math.abs(x)) * Math.exp(-y0 * y0) * 0.95;
            const p = P(x, y0 + bend, k * 0.25, yaw * 0.4, 0.25);
            if (i === 0) ctx.moveTo(p[0], p[1]); else ctx.lineTo(p[0], p[1]);
          }
          ctx.strokeStyle = '#38bdf8'; ctx.globalAlpha = 0.65; ctx.lineWidth = 1.2; ctx.stroke(); ctx.globalAlpha = 1;
        }
        const c = P(0, 0, 0, yaw * 0.4, 0.25);
        ctx.fillStyle = '#7dd3fc'; ctx.shadowColor = '#38bdf8'; ctx.shadowBlur = 12; ctx.beginPath(); ctx.arc(c[0], c[1], 11, 0, TAU); ctx.fill(); ctx.shadowBlur = 0;
      } else if (kind === 'ising3d') {
        for (let x = -2; x <= 2; x++) for (let y = -2; y <= 2; y++) for (let z = -1; z <= 1; z++) {
          const s = (x < Math.sin(t * 1.5) * 1.8) ? 1 : -1, p = P(x * 0.85, y * 0.85, z * 0.9, yaw, pitch);
          ctx.fillStyle = s > 0 ? '#ff5d73' : '#8b7cff';
          ctx.beginPath(); ctx.arc(p[0], p[1], 3.4, 0, TAU); ctx.fill();
        }
      } else if (kind === 'shape3d') {
        for (let a = 0; a < 48; a++) for (let b = 1; b < 10; b++) {
          const u = a / 48 * TAU, v = b / 10 * Math.PI - Math.PI / 2;
          const p = P(Math.cos(v) * Math.cos(u) * 2.2, Math.sin(v) * 0.8, Math.cos(v) * Math.sin(u) * 2.2, yaw, pitch);
          ctx.fillStyle = '#b7d3f5'; ctx.beginPath(); ctx.arc(p[0], p[1], 1.8, 0, TAU); ctx.fill();
        }
        seg(ctx, [0, 0], P(Math.cos(t * 2) * 3.2, Math.sin(t * 2) * 1.5, 0, yaw, pitch), '#ffd166', 3, 1);
      } else if (kind === 'bire3d') {
        ctx.strokeStyle = 'rgba(220,240,255,.4)'; ctx.lineWidth = 1.4; ctx.strokeRect(-24, -38, 48, 76);
        seg(ctx, [-115, -16], [-24, 0], '#ffffff', 3, 0.95);
        seg(ctx, [-24, 0], [24, -6], '#38bdf8', 3.2, 1);
        seg(ctx, [-24, 0], [24, -26], '#ffb340', 3.2, 1);
        seg(ctx, [24, -6], [115, -12], '#38bdf8', 2.5, 0.85);
        seg(ctx, [24, -26], [115, -36], '#ffb340', 2.5, 0.85);
      } else {
        seg(ctx, [-120, 0], [-18, 0], '#ff3b47', 5, 0.95);
        seg(ctx, [-18, 0], [22, 0], '#39e75f', 5, 0.9);
        seg(ctx, [22, 0], [120, 0], '#39e75f', 6, 0.85);
        for (let i = 0; i < 20; i++) {
          const fx = -120 + ((t * 90 + i * 14) % 240);
          ctx.fillStyle = fx < -18 ? '#ff8a8a' : '#b2ffbf';
          ctx.beginPath(); ctx.arc(fx, Math.sin(i + t * 10) * 3, fx < -18 ? 2 : 2.5, 0, TAU); ctx.fill();
        }
      }
      ctx.restore();
    };
  }

  function initLabThumbs(scope) {
    const els = Array.from((scope || document).querySelectorAll('canvas.lab3d-thumb[data-thumb]'));
    if (!els.length) return function () {};
    const items = els.map(el => {
      const d = makeThumbDrawer(el.dataset.thumb);
      return { el, ctx: el.getContext('2d'), draw: d, visible: true };
    });
    const io = 'IntersectionObserver' in window ? new IntersectionObserver(entries => {
      entries.forEach(en => { const it = items.find(x => x.el === en.target); if (it) it.visible = en.isIntersecting; });
    }, { rootMargin: '80px' }) : null;
    items.forEach(it => { if (io) io.observe(it.el); it.draw(it.ctx, it.el.width, it.el.height, 0.3); });
    let raf = 0, destroyed = false;
    function loop(now) {
      if (destroyed) return;
      raf = requestAnimationFrame(loop);
      if (document.hidden) return;
      const t = now / 1000;
      items.forEach(it => { if (it.visible && it.el.isConnected) it.draw(it.ctx, it.el.width, it.el.height, t); });
    }
    raf = requestAnimationFrame(loop);
    return function cleanup() { destroyed = true; cancelAnimationFrame(raf); if (io) io.disconnect(); };
  }

  /* ---------- 知识长卷内嵌 3D 模型管理（一次最多展开 1 个，保护轻薄本） ---------- */
  const inlineMounts = new Map();
  function cleanupInline(resetUI) {
    inlineMounts.forEach(c => { try { c(); } catch (_) {} });
    inlineMounts.clear();
    if (resetUI !== false) {
      document.querySelectorAll('.sld-body').forEach(b => { if (!b.hidden || b.innerHTML) { b.hidden = true; b.innerHTML = ''; } });
      document.querySelectorAll('.sec-lab-dock.expanded').forEach(d => d.classList.remove('expanded'));
      document.querySelectorAll('[data-sld-toggle]').forEach(b => { b.textContent = '在本页展开拨一拨'; b.classList.remove('on'); });
    }
  }
  function toggleInline(btn, simId) {
    const body = document.getElementById('sld-body-' + simId); if (!body || !window.MPP_SIMS) return;
    const already = inlineMounts.has(simId);
    cleanupInline(true);
    if (already) return;
    const sim = window.MPP_SIMS[simId]; if (!sim || !sim.mount) return;
    body.hidden = false;
    let cleanup = null;
    try { cleanup = sim.mount(body, { compact: true }); } catch (err) {
      body.hidden = true; body.innerHTML = ''; body.hidden = false;
      body.innerHTML = '<p style="padding:14px;font-size:12.5px;color:var(--muted)">模型暂未能加载，请点击右侧「打开全屏独立页」体验。</p>';
      return;
    }
    inlineMounts.set(simId, typeof cleanup === 'function' ? cleanup : () => {});
    btn.textContent = '收起内嵌模型'; btn.classList.add('on');
    const dock = btn.closest('.sec-lab-dock'); if (dock) dock.classList.add('expanded');
    if (deps && deps.bumpActivity) deps.bumpActivity(1);
  }

  /* ---------- 初始化与全局绑定 ---------- */
  function init(d) {
    deps = d;
    // 在顶栏注入闪一题快捷入口
    const topActions = document.querySelector('.top-actions');
    if (topActions && !document.getElementById('flashBtn')) {
      const btn = document.createElement('button');
      btn.type = 'button'; btn.id = 'flashBtn'; btn.className = 'flash-btn-top';
      btn.title = '闪一题：随机抽题秒答（快捷键 Q）';
      btn.innerHTML = '<span class="fl-bolt">⚡</span><span class="fl-btn-txt">闪一题</span>';
      btn.addEventListener('click', () => openFlash({}));
      topActions.insertBefore(btn, topActions.firstChild);
    }
    moveNavPill(location.hash.replace('#/', '').split('/')[0] || 'home');

    // 全局事件委托
    document.addEventListener('click', e => {
      const openF = e.target.closest('[data-open-flash]');
      if (openF) { openFlash({}); return; }
      const sld = e.target.closest('[data-sld-toggle]');
      if (sld) { toggleInline(sld, sld.dataset.sldToggle); return; }
    });
    window.addEventListener('hashchange', () => { cleanupInline(); closeFlash(); });
    window.addEventListener('resize', () => moveNavPill(location.hash.replace('#/', '').split('/')[0] || 'home'));

    // 卡片星点高光
    const finePointer = window.matchMedia && window.matchMedia('(pointer:fine)').matches;
    if (finePointer) {
      document.addEventListener('pointermove', e => {
        const card = e.target.closest('.ch-card, .lab-card, .lab3d-card, .exam-card, .type-card, .core-card, .f-card');
        if (!card) return;
        const r = card.getBoundingClientRect();
        card.style.setProperty('--mx', ((e.clientX - r.left) / r.width * 100).toFixed(1) + '%');
        card.style.setProperty('--my', ((e.clientY - r.top) / r.height * 100).toFixed(1) + '%');
      }, { passive: true });
    }

    // 快捷键 Q 唤起闪考（不干扰输入框、搜索框、图片灯箱和已打开的闪考）
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape') {
        if (flash.open) { e.preventDefault(); e.stopImmediatePropagation(); closeFlash(); }
        return;
      }
      if (flash.open) {
        if (isTyping(e)) return;
        if (e.key >= '1' && e.key <= '6') { e.preventDefault(); answerFlash(Number(e.key) - 1); }
        else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (flash.answered) nextFlashQ(); }
        return;
      }
      const pal = document.getElementById('palette');
      const lb = document.getElementById('lightbox');
      const palOpen = pal && !pal.hidden, lbOpen = lb && !lb.hidden;
      if (palOpen || lbOpen || isTyping(e) || e.ctrlKey || e.metaKey || e.altKey) return;
      if ((e.key === 'q' || e.key === 'Q') && !document.querySelector('.s3d-theater')) {
        e.preventDefault(); openFlash({});
      }
    });
  }
  function isTyping(e) { const t = e.target; return t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable); }

  window.MPP_EX = {
    init, moveNavPill, openFlash, closeFlash, renderHomeCoreHTML, initLabThumbs, cleanupInline,
    isFlashOpen: () => flash.open
  };
})();
