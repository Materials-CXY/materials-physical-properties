/* ============================================================
   四象知识星图 · 全册力导向星系（离线 Canvas 2D）
   节点：章星核 / 小节 / 实验(3D特别标记) / 公式 / 名词
   连线：归属轨道 + 实验验证 + 跨章因果星桥
   ============================================================ */
(function () {
  'use strict';
  const CH_COLORS = { 1: '#f47a3c', 2: '#38bdf8', 3: '#8b7cff', 4: '#f5b83d' };
  const CH_RGB = { 1: '244,122,60', 2: '56,189,248', 3: '139,124,255', 4: '245,184,61' };
  const TYPE_LABEL = { ch: '章星核', sec: '小节', lab: '实验', formula: '公式', term: '名词' };
  const CH_POS = { 1: [-430, -250], 2: [430, -250], 3: [430, 250], 4: [-430, 250] };
  const CONCEPT_TAGS = [
    '热容', '热导率', '热扩散', '热膨胀', '热应力', '热震', '声子', '简谐', '非谐', '爱因斯坦', '德拜', '黑体', '辐射',
    '极化', '介电', '弛豫', '德拜弛豫', '洛伦兹', '共振', '吸收', '色散', '有效质量', '能带', '禁带', '费米', '波矢', '电子', '电导', '载流子', '杂质', '缺陷',
    '超导', '迈斯纳', '临界磁场', '铁磁', '反铁磁', '亚铁磁', '顺磁', '抗磁', '居里', '磁畴', '畴壁', '磁化', '矫顽力', '磁滞', '各向异性', '退磁', '磁晶', '磁致伸缩',
    '折射', '反射', '双折射', '偏振', '光轴', '激光', '受激', '自发辐射', '非线性', '倍频', '拉曼', '散射', '布拉格', '布里渊', '旋光', '发光', '色心', '跃迁', '振子'
  ];

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
  function stripMd(s) { return String(s || '').replace(/\$([^$]+)\$/g, '$1').replace(/\*\*/g, '').replace(/\\/g, '').replace(/\s+/g, ' ').trim(); }

  function mount(root, ctx) {
    const DATA = window.MPP_DATA, SIMS = window.MPP_SIMS || {};
    const renderInline = ctx.renderInline || (s => esc(s));
    const renderMath = ctx.renderMath || (t => '<code>' + esc(t) + '</code>');
    const sims = Object.values(SIMS).filter(s => s && s.mount);
    const secMap = {};
    DATA.chapters.forEach(c => c.sections.forEach(s => { secMap[s.id] = Object.assign({ ch: c.id, chShort: c.short }, s); }));

    const nodes = [], byId = new Map(), edges = [];
    function addNode(n) {
      if (byId.has(n.id)) return byId.get(n.id);
      const cp = CH_POS[n.ch] || [0, 0];
      const jitterA = (nodes.length * 2.39996), jitterR = 35 + (nodes.length % 11) * 11;
      const baseR = n.type === 'ch' ? 28 : n.type === 'lab' ? 12 : n.type === 'sec' ? 9.5 : n.type === 'formula' ? 7.5 : 6;
      n.r = baseR;
      n.x = cp[0] + Math.cos(jitterA) * jitterR * (n.type === 'ch' ? 0.01 : 2.4);
      n.y = cp[1] + Math.sin(jitterA) * jitterR * (n.type === 'ch' ? 0.01 : 2.4);
      n.vx = 0; n.vy = 0; n.color = CH_COLORS[n.ch] || '#fff'; n.rgb = CH_RGB[n.ch] || '255,255,255';
      n.degree = 0;
      nodes.push(n); byId.set(n.id, n); return n;
    }
    function link(a, b, type, w) {
      const na = byId.get(a), nb = byId.get(b);
      if (!na || !nb || na === nb) return;
      edges.push({ a: na, b: nb, type: type || 'belong', rest: w || (type === 'bridge' ? 240 : type === 'lab' ? 115 : 88) });
      na.degree++; nb.degree++;
    }

    DATA.chapters.forEach(c => addNode({ id: 'ch' + c.id, type: 'ch', ch: c.id, title: c.title, short: c.short, sub: c.sub || c.en, secId: null }));
    DATA.chapters.forEach(c => {
      c.sections.forEach(s => {
        addNode({ id: 'sec' + s.id, type: 'sec', ch: c.id, title: s.title, secId: s.id, secNum: s.num, desc: s.plain || s.text || '' });
        link('ch' + c.id, 'sec' + s.id, 'belong', 102);
      });
    });
    // 每节挑一条代表公式
    const firstFormulaPerSec = {};
    DATA.formulas.forEach(f => {
      if (!firstFormulaPerSec[f.secId]) firstFormulaPerSec[f.secId] = f;
      else if (!firstFormulaPerSec[f.secId].label && f.label) firstFormulaPerSec[f.secId] = f;
    });
    DATA.formulas.forEach(f => {
      if (firstFormulaPerSec[f.secId] !== f) return;
      const secObj = secMap[f.secId]; if (!secObj) return;
      addNode({ id: 'form' + f.id, type: 'formula', ch: f.chapter, title: f.label || (secObj.title + ' · 公式'), tex: f.tex, sub: f.context, secId: f.secId });
      link('sec' + f.secId, 'form' + f.id, 'formula', 72);
    });
    DATA.terms.forEach(t => {
      if (!secMap[t.secId]) return;
      addNode({ id: 'term' + t.id, type: 'term', ch: t.chapter, title: t.term, sub: t.def, secId: t.secId });
      link('sec' + t.secId, 'term' + t.id, 'term', 76);
    });
    sims.forEach(s => {
      const n = addNode({ id: 'lab' + s.id, type: 'lab', ch: s.ch, title: s.title, sub: s.subtitle || s.desc, simId: s.id, is3D: !!s.is3D, secId: s.sec });
      if (byId.has('sec' + s.sec)) link('sec' + s.sec, 'lab' + s.id, 'lab', 112);
      else {
        // 找同章最近小节挂接
        const chSecs = DATA.chapters[s.ch - 1].sections;
        if (chSecs.length) link('sec' + chSecs[0].id, 'lab' + s.id, 'lab', 120);
      }
    });

    // 跨章因果星桥：概念标签反查 + 人工精选桥梁
    const tagIndex = new Map();
    DATA.chapters.forEach(c => c.sections.forEach(s => {
      const txt = s.title + ' ' + (s.blocks || []).slice(0, 5).map(b => (b.text || '') + (b.tex || '')).join(' ');
      CONCEPT_TAGS.forEach(tag => {
        if (txt.includes(tag)) {
          if (!tagIndex.has(tag)) tagIndex.set(tag, []);
          tagIndex.get(tag).push(s.id);
        }
      });
    }));
    const bridgeSet = new Set();
    const edgeKey = (a, b) => a < b ? a + '|' + b : b + '|' + a;
    edges.forEach(e => bridgeSet.add(edgeKey(e.a.id, e.b.id)));
    tagIndex.forEach(list => {
      const uniq = Array.from(new Set(list));
      if (uniq.length < 2 || uniq.length > 7) return;
      for (let i = 0; i < uniq.length; i++) for (let j = i + 1; j < uniq.length; j++) {
        const a = byId.get('sec' + uniq[i]), b = byId.get('sec' + uniq[j]);
        if (!a || !b || a.ch === b.ch) continue;
        const key = edgeKey(a.id, b.id);
        if (bridgeSet.has(key)) continue;
        bridgeSet.add(key);
        link(a.id, b.id, 'bridge', 250);
      }
    });
    // 精选高价值跨章因果链（确保语义最硬的桥梁存在）
    const curated = [['sec1-12', 'sec1-13'], ['sec2-17', 'sec4-5'], ['sec2-6', 'sec3-7'], ['sec4-3', 'sec3-11'], ['sec2-13', 'sec4-15'], ['sec1-5', 'sec2-3']];
    curated.forEach(pair => {
      if (!byId.has(pair[0]) || !byId.has(pair[1])) return;
      const key = edgeKey(pair[0], pair[1]);
      if (bridgeSet.has(key)) return;
      bridgeSet.add(key);
      link(pair[0], pair[1], 'bridge', 220);
    });

    // 邻接表（用于 hover 高亮与详情页关联跳转）
    const adj = new Map(nodes.map(n => [n.id, []]));
    edges.forEach(e => { adj.get(e.a.id).push({ node: e.b, edge: e }); adj.get(e.b.id).push({ node: e.a, edge: e }); });

    // 预松弛 260 步，让初始星图稳定优美
    function stepPhysics(alpha) {
      const vis = visibleFilter;
      for (let i = 0; i < nodes.length; i++) {
        const a = nodes[i]; if (!a.visible) continue;
        for (let j = i + 1; j < nodes.length; j++) {
          const b = nodes[j]; if (!b.visible) continue;
          const dx = a.x - b.x, dy = a.y - b.y, d2 = dx * dx + dy * dy + 40, d = Math.sqrt(d2);
          if (d > 360) continue;
          let f = (1900 + (a.r + b.r) * 80) / d2 * alpha;
          const minD = a.r + b.r + 16;
          if (d < minD) f += (minD - d) * 0.08 * alpha;
          const fx = dx / d * f, fy = dy / d * f;
          a.vx += fx; a.vy += fy; b.vx -= fx; b.vy -= fy;
        }
      }
      edges.forEach(e => {
        if (!e.a.visible || !e.b.visible) return;
        const dx = e.b.x - e.a.x, dy = e.b.y - e.a.y, d = Math.hypot(dx, dy) || 1;
        const k = e.type === 'bridge' ? 0.0018 : 0.012;
        const f = (d - e.rest) * k * alpha;
        const fx = dx / d * f, fy = dy / d * f;
        e.a.vx += fx; e.a.vy += fy; e.b.vx -= fx; e.b.vy -= fy;
      });
      nodes.forEach(n => {
        if (!n.visible) return;
        const c = CH_POS[n.ch] || [0, 0];
        const g = n.type === 'ch' ? 0.025 : 0.0035;
        n.vx += (c[0] - n.x) * g * alpha; n.vy += (c[1] - n.y) * g * alpha;
        n.vx *= 0.78; n.vy *= 0.78;
        if (!n.dragging) { n.x += n.vx; n.y += n.vy; }
      });
    }

    const S = {
      chFilter: 0, showSec: true, showLab: true, showTerm: true, showFormula: true, showBridge: true,
      hover: null, selected: null, query: '', highlight3D: false,
      cam: { x: 0, y: 0, zoom: 0.85 }, fly: null,
      destroy: null
    };
    nodes.forEach(n => { n.visible = true; });
    function visibleFilter() {
      nodes.forEach(n => {
        let v = true;
        if (n.type === 'sec') v = S.showSec;
        else if (n.type === 'lab') v = S.showLab;
        else if (n.type === 'term') v = S.showTerm;
        else if (n.type === 'formula') v = S.showFormula;
        n.visible = v;
      });
    }
    for (let k = 0; k < 260; k++) stepPhysics(1);
    nodes.forEach(n => { n.vx = n.vy = 0; });

    // DOM 骨架
    root.innerHTML =
      `<section class="gx-page">
         <div class="gx-head">
           <div>
             <span class="kicker">KNOWLEDGE CONSTELLATION · 跨章知识星系</span>
             <h1>四象星图 · 全册物理关系宇宙</h1>
             <p class="gx-lead">把热、电、磁、光的 <b>${DATA.chapters.reduce((a, c) => a + c.sections.length, 0)}</b> 个小节、<b>${sims.length}</b> 个实验、公式与名词连成一片星系。金色细线是跨章“因果星桥”——拖拽任意星体扯动整个知识网络，双击飞入它的轨道。</p>
           </div>
           <div class="gx-head-actions">
             <button type="button" class="btn btn-primary" data-gx="roam">✦ 随机漫游</button>
             <button type="button" class="btn btn-ghost" data-gx="focus3d">◈ 点亮 3D 剧场</button>
           </div>
         </div>
         <div class="gx-toolbar">
           <div class="gx-chips" data-role="chips">
             <button type="button" class="gx-chip on" data-chf="0">全星域</button>
             <button type="button" class="gx-chip" data-chf="1" style="--c:#f47a3c"><i></i>热</button>
             <button type="button" class="gx-chip" data-chf="2" style="--c:#38bdf8"><i></i>电</button>
             <button type="button" class="gx-chip" data-chf="3" style="--c:#8b7cff"><i></i>磁</button>
             <button type="button" class="gx-chip" data-chf="4" style="--c:#f5b83d"><i></i>光</button>
           </div>
           <div class="gx-types" data-role="types">
             <label><input type="checkbox" data-t="sec" checked>小节</label>
             <label><input type="checkbox" data-t="lab" checked>实验</label>
             <label><input type="checkbox" data-t="formula" checked>公式</label>
             <label><input type="checkbox" data-t="term" checked>名词</label>
             <label><input type="checkbox" data-t="bridge" checked>跨章星桥</label>
           </div>
           <div class="gx-search-wrap">
             <input type="search" class="gx-search" placeholder="搜索星体：磁畴、双折射、德拜…回车直飞" aria-label="搜索星图节点">
             <div class="gx-suggest" hidden></div>
           </div>
         </div>
         <div class="gx-stage-wrap">
           <div class="gx-canvas-box">
             <canvas class="gx-canvas" tabindex="0" aria-label="四象知识星图画布"></canvas>
             <div class="gx-legend">
               <span><i class="lg-dot" style="width:12px;height:12px"></i>章核</span>
               <span><i class="lg-dot" style="width:8px;height:8px"></i>小节</span>
               <span><i class="lg-dia"></i>实验（带 3D 光环为三维模型）</span>
               <span><i class="lg-sq"></i>公式</span>
               <span><i class="lg-dot" style="width:5px;height:5px"></i>名词</span>
               <span class="gx-bridge-key"><i></i>跨章星桥</span>
             </div>
             <div class="gx-float-hint">滚轮缩放 · 拖背景平移 · 拖星体拉扯网络 · 双击飞入</div>
             <div class="gx-tip" hidden></div>
             <button type="button" class="gx-reset-btn" data-gx="resetView">复位星系视角</button>
           </div>
           <aside class="gx-inspector" data-role="inspector">
             <div class="gx-ins-empty">
               <div class="gx-orb"></div>
               <h3>点击一颗星，读取它的物理档案</h3>
               <p>每一颗星都挂着教材原文、公式、名词或交互实验。你可以顺藤摸瓜点它的邻居，或去它所属的章节刷题。</p>
               <div class="gx-quick-picks">
                 <button type="button" data-pick="sec3-10">磁畴与技术磁化</button>
                 <button type="button" data-pick="labmeissner3d">3D 迈斯纳效应</button>
                 <button type="button" data-pick="sec4-15">非线性二倍频</button>
                 <button type="button" data-pick="sec1-12">非谐热膨胀</button>
               </div>
             </div>
           </aside>
         </div>
       </section>`;

    const canvas = root.querySelector('.gx-canvas');
    const box = canvas.parentElement;
    const ctx2d = canvas.getContext('2d');
    const tipEl = root.querySelector('.gx-tip');
    const insEl = root.querySelector('[data-role="inspector"]');
    const searchEl = root.querySelector('.gx-search');
    const suggestEl = root.querySelector('.gx-suggest');

    let W = 900, H = 620, dpr = 1, raf = 0, destroyed = false, lastT = performance.now(), liveEnergy = 0.12;
    const starsBg = [];
    for (let i = 0; i < 170; i++) starsBg.push({ x: Math.random(), y: Math.random(), r: 0.5 + Math.random() * 1.2, ph: Math.random() * 6.28, depth: 0.2 + Math.random() * 0.5 });

    function fitZoom() {
      if (W < 640) return Math.max(0.22, W / 1480);
      return Math.min(1, Math.max(0.5, Math.min(W / 1320, H / 960)));
    }
    function resize() {
      const r = box.getBoundingClientRect();
      W = Math.max(260, r.width); H = Math.max(420, r.height);
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    }
    const ro = new ResizeObserver(resize); ro.observe(box); resize();
    // 初始视角适配容器
    S.cam.zoom = fitZoom();
    S.cam.x = 0; S.cam.y = 0;

    function toScreen(wx, wy) { return [(wx - S.cam.x) * S.cam.zoom + W / 2, (wy - S.cam.y) * S.cam.zoom + H / 2]; }
    function toWorld(sx, sy) { return [(sx - W / 2) / S.cam.zoom + S.cam.x, (sy - H / 2) / S.cam.zoom + S.cam.y]; }

    function flyTo(x, y, zoom, dur) {
      S.fly = { x0: S.cam.x, y0: S.cam.y, z0: S.cam.zoom, x1: x, y1: y, z1: zoom, t: 0, dur: dur || 0.75 };
    }

    function nodeMatchesFilter(n) {
      if (S.chFilter && n.ch !== S.chFilter) return 0.13;
      if (S.highlight3D && !(n.type === 'lab' && n.is3D) && n.type !== 'ch') {
        // 关联小节保留半亮
        return n.type === 'sec' ? 0.55 : 0.12;
      }
      if (S.query) {
        const q = S.query.toLowerCase();
        const hit = (n.title + ' ' + (n.sub || '') + ' ' + (n.tex || '')).toLowerCase().includes(q);
        if (!hit && n.type !== 'ch') return 0.16;
      }
      return 1;
    }

    function draw(now) {
      ctx2d.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx2d.clearRect(0, 0, W, H);
      // 深空底色与四大星云团
      const bg = ctx2d.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, '#070d19'); bg.addColorStop(0.5, '#0b1222'); bg.addColorStop(1, '#080d18');
      ctx2d.fillStyle = bg; ctx2d.fillRect(0, 0, W, H);
      [1, 2, 3, 4].forEach(ch => {
        const p = toScreen(CH_POS[ch][0], CH_POS[ch][1]);
        const rad = 380 * S.cam.zoom;
        const g = ctx2d.createRadialGradient(p[0], p[1], 10, p[0], p[1], rad);
        g.addColorStop(0, `rgba(${CH_RGB[ch]},${S.chFilter && S.chFilter !== ch ? 0.03 : 0.12})`);
        g.addColorStop(1, `rgba(${CH_RGB[ch]},0)`);
        ctx2d.fillStyle = g; ctx2d.beginPath(); ctx2d.arc(p[0], p[1], rad, 0, 6.283); ctx2d.fill();
      });
      // 远景视差星点
      const t = now / 1000;
      starsBg.forEach(s => {
        const x = ((s.x * W - S.cam.x * s.depth * 0.12) % W + W) % W;
        const y = ((s.y * H - S.cam.y * s.depth * 0.12) % H + H) % H;
        const a = 0.2 + 0.45 * (0.5 + 0.5 * Math.sin(t * 1.5 + s.ph));
        ctx2d.fillStyle = `rgba(210,228,255,${a})`;
        ctx2d.beginPath(); ctx2d.arc(x, y, s.r, 0, 6.28); ctx2d.fill();
      });

      const hoverN = S.hover, selN = S.selected;
      const focusSet = new Set();
      const focusNode = hoverN || selN;
      if (focusNode) {
        focusSet.add(focusNode.id);
        adj.get(focusNode.id).forEach(l => focusSet.add(l.node.id));
      }

      // 连线
      edges.forEach(e => {
        if (!e.a.visible || !e.b.visible) return;
        if (e.type === 'bridge' && !S.showBridge) return;
        const pa = toScreen(e.a.x, e.a.y), pb = toScreen(e.b.x, e.b.y);
        let alpha = e.type === 'belong' ? 0.2 : e.type === 'lab' ? 0.48 : e.type === 'bridge' ? 0.24 : 0.14;
        let color = `rgba(${e.a.rgb},${alpha})`, width = 1;
        if (focusNode) {
          const isIncident = e.a === focusNode || e.b === focusNode;
          if (isIncident) { alpha = 0.92; width = e.type === 'bridge' ? 2.2 : 1.8; color = `rgba(${focusNode.rgb},${alpha})`; }
          else alpha = 0.035;
        } else if (e.type === 'bridge') color = `rgba(255,210,120,${alpha})`;
        ctx2d.strokeStyle = color; ctx2d.lineWidth = width;
        if (e.type === 'bridge') ctx2d.setLineDash([5, 5]); else if (e.type === 'lab') ctx2d.setLineDash([3, 3]); else ctx2d.setLineDash([]);
        ctx2d.beginPath(); ctx2d.moveTo(pa[0], pa[1]); ctx2d.lineTo(pb[0], pb[1]); ctx2d.stroke();
      });
      ctx2d.setLineDash([]);

      // 节点（先画普通星体，再画星域核心，保证核心不被遮挡）
      const labelQueue = [];
      const sortedNodes = nodes.slice().sort((a, b) => (a.type === 'ch' ? 1 : 0) - (b.type === 'ch' ? 1 : 0));
      sortedNodes.forEach(n => {
        if (!n.visible) return;
        const p = toScreen(n.x, n.y), r = Math.max(2.2, n.r * Math.sqrt(S.cam.zoom));
        let alpha = nodeMatchesFilter(n);
        if (focusNode && !focusSet.has(n.id)) alpha *= 0.18;
        ctx2d.save(); ctx2d.globalAlpha = alpha;

        // 3D 光环 / 脉冲环
        if (n.type === 'lab' && n.is3D) {
          ctx2d.strokeStyle = `rgba(${n.rgb},${0.35 + 0.25 * Math.sin(t * 3 + n.x)})`; ctx2d.lineWidth = 1.4;
          ctx2d.beginPath(); ctx2d.arc(p[0], p[1], r + 5 + Math.sin(t * 2.5 + n.y) * 1.4, 0, 6.283); ctx2d.stroke();
        }
        if (n === focusNode || n.type === 'ch' || (n.type === 'lab')) {
          const g = ctx2d.createRadialGradient(p[0], p[1], r * 0.3, p[0], p[1], r * 3.6);
          g.addColorStop(0, `rgba(${n.rgb},0.42)`); g.addColorStop(1, `rgba(${n.rgb},0)`);
          ctx2d.fillStyle = g; ctx2d.beginPath(); ctx2d.arc(p[0], p[1], r * 3.6, 0, 6.28); ctx2d.fill();
        }

        if (n.type === 'lab') {
          // 菱形实验星（局部变换用独立 save/restore，绝不污染后续坐标系）
          ctx2d.save();
          ctx2d.translate(p[0], p[1]); ctx2d.rotate(Math.PI / 4);
          ctx2d.fillStyle = n.is3D ? n.color : '#0d1728'; ctx2d.strokeStyle = n.color; ctx2d.lineWidth = 2;
          const sz = r * 0.92;
          ctx2d.beginPath(); ctx2d.rect(-sz, -sz, sz * 2, sz * 2); ctx2d.fill(); ctx2d.stroke();
          ctx2d.restore();
        } else if (n.type === 'formula') {
          ctx2d.fillStyle = '#111c30'; ctx2d.strokeStyle = n.color; ctx2d.lineWidth = 1.6;
          ctx2d.beginPath(); ctx2d.rect(p[0] - r * 0.8, p[1] - r * 0.8, r * 1.6, r * 1.6); ctx2d.fill(); ctx2d.stroke();
        } else {
          ctx2d.fillStyle = n.type === 'ch' ? n.color : (n.type === 'term' ? '#1a2942' : n.color);
          ctx2d.beginPath(); ctx2d.arc(p[0], p[1], r, 0, 6.283); ctx2d.fill();
          if (n.type === 'term') { ctx2d.strokeStyle = `rgba(${n.rgb},.8)`; ctx2d.lineWidth = 1.2; ctx2d.stroke(); }
          if (n.type === 'ch') {
            ctx2d.fillStyle = '#08101e'; ctx2d.font = '800 16px "Noto Serif SC","Songti SC",serif'; ctx2d.textAlign = 'center'; ctx2d.textBaseline = 'middle';
            ctx2d.fillText(n.short, p[0], p[1]);
          }
        }
        ctx2d.restore();
        labelQueue.push({ n, p, r, alpha });
      });

      // 标签防碰撞：按优先级放置，重叠的低优先级标签自动隐藏，保持星图干净
      const prio = n => n.type === 'ch' ? 0 : (n === focusNode ? 1 : focusSet.has(n.id) ? 2 : n.type === 'lab' ? 3 : n.type === 'sec' ? 4 : 5);
      labelQueue.sort((a, b) => prio(a.n) - prio(b.n));
      const placed = [];
      labelQueue.forEach(({ n, p, r, alpha }) => {
        if (alpha < 0.2) return;
        const showLabel = n.type === 'ch' || n === focusNode || focusSet.has(n.id) || (n.type === 'lab' && S.cam.zoom > 0.5) || (n.type === 'sec' && S.cam.zoom > 0.62) || (n.type !== 'sec' && S.cam.zoom > 1.25 && S.chFilter === n.ch);
        if (!showLabel) return;
        const text = n.type === 'ch' ? (S.cam.zoom < 0.45 ? (n.short || n.title) : n.title + '星域') : (n.title.length > 15 ? n.title.slice(0, 14) + '…' : n.title);
        const fs = n.type === 'ch' ? (S.cam.zoom < 0.45 ? 12 : 15) : Math.max(10, Math.min(13, 11.5 * Math.sqrt(S.cam.zoom)));
        ctx2d.font = `${n.type === 'ch' ? 700 : n.type === 'lab' ? 600 : 500} ${fs}px "Noto Serif SC","Noto Sans SC","Microsoft YaHei",serif`;
        const tw = ctx2d.measureText(text).width;
        const ly = n.type === 'ch' ? p[1] - r - 8 - 15 : p[1] + r + 6;
        const box = [p[0] - tw / 2 - 5, ly - 2, tw + 10, fs + 8];
        if (n.type !== 'ch' && n !== focusNode) {
          for (const b of placed) {
            if (box[0] < b[0] + b[2] && box[0] + box[2] > b[0] && box[1] < b[1] + b[3] && box[1] + box[3] > b[1]) return;
          }
        }
        placed.push(box);
        ctx2d.save();
        ctx2d.textAlign = 'center'; ctx2d.textBaseline = 'top';
        ctx2d.fillStyle = 'rgba(4,10,20,.74)';
        ctx2d.beginPath(); if (ctx2d.roundRect) ctx2d.roundRect(box[0], ly - 2, box[2], fs + 6, 4); else ctx2d.rect(box[0], ly - 2, box[2], fs + 6); ctx2d.fill();
        ctx2d.fillStyle = n.type === 'ch' ? n.color : n.type === 'lab' ? n.color : 'rgba(225,237,255,.9)';
        ctx2d.fillText(text, p[0], n.type === 'ch' ? ly : p[1] + r + 8);
        ctx2d.restore();
      });
    }

    function loop(now) {
      if (destroyed) return;
      raf = requestAnimationFrame(loop);
      const dt = Math.min(0.04, (now - lastT) / 1000); lastT = now;
      // 拖动或能量未散时跑轻微物理演化
      if (liveEnergy > 0.01) {
        stepPhysics(liveEnergy);
        liveEnergy *= 0.96;
      }
      if (S.fly) {
        S.fly.t += dt;
        const k = Math.min(1, S.fly.t / S.fly.dur), e = 1 - Math.pow(1 - k, 3);
        S.cam.x = S.fly.x0 + (S.fly.x1 - S.fly.x0) * e;
        S.cam.y = S.fly.y0 + (S.fly.y1 - S.fly.y0) * e;
        S.cam.zoom = S.fly.z0 + (S.fly.z1 - S.fly.z0) * e;
        if (k >= 1) S.fly = null;
      }
      draw(now);
    }
    raf = requestAnimationFrame(loop);

    // 指针交互
    const pointers = new Map();
    let dragMode = null, dragNode = null, downPos = [0, 0], moved = 0, lastPt = [0, 0], pinchD = 0;
    function localPos(e) { const r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }
    function pickNode(sx, sy) {
      const [wx, wy] = toWorld(sx, sy);
      let best = null, bestD = Infinity;
      for (const n of nodes) {
        if (!n.visible) continue;
        const d = Math.hypot(n.x - wx, n.y - wy);
        const hitR = Math.max(11 / S.cam.zoom, n.r + 5 / S.cam.zoom);
        if (d < hitR && d < bestD) { best = n; bestD = d; }
      }
      return best;
    }
    canvas.addEventListener('pointerdown', e => {
      canvas.setPointerCapture(e.pointerId);
      pointers.set(e.pointerId, localPos(e));
      S.fly = null;
      if (pointers.size === 2) {
        const p = Array.from(pointers.values());
        pinchD = Math.hypot(p[0][0] - p[1][0], p[0][1] - p[1][1]);
        dragMode = 'pinch'; return;
      }
      const pos = localPos(e), n = pickNode(pos[0], pos[1]);
      downPos = pos; lastPt = pos; moved = 0;
      if (n) { dragMode = 'node'; dragNode = n; n.dragging = true; liveEnergy = Math.max(liveEnergy, 0.55); }
      else dragMode = 'pan';
    });
    canvas.addEventListener('pointermove', e => {
      const pos = localPos(e);
      if (pointers.has(e.pointerId)) pointers.set(e.pointerId, pos);
      if (dragMode === 'pinch' && pointers.size >= 2) {
        const p = Array.from(pointers.values());
        const nd = Math.hypot(p[0][0] - p[1][0], p[0][1] - p[1][1]);
        if (pinchD > 0) S.cam.zoom = clampZoom(S.cam.zoom * nd / pinchD);
        pinchD = nd; return;
      }
      if (dragMode === 'node' && dragNode) {
        const dx = pos[0] - lastPt[0], dy = pos[1] - lastPt[1];
        moved += Math.abs(dx) + Math.abs(dy);
        dragNode.x += dx / S.cam.zoom; dragNode.y += dy / S.cam.zoom;
        lastPt = pos; liveEnergy = Math.max(liveEnergy, 0.45);
        return;
      }
      if (dragMode === 'pan') {
        const dx = pos[0] - lastPt[0], dy = pos[1] - lastPt[1];
        moved += Math.abs(dx) + Math.abs(dy);
        S.cam.x -= dx / S.cam.zoom; S.cam.y -= dy / S.cam.zoom; lastPt = pos;
        return;
      }
      const n = pickNode(pos[0], pos[1]);
      S.hover = n;
      canvas.style.cursor = n ? 'pointer' : 'grab';
      if (n) {
        tipEl.hidden = false;
        tipEl.style.left = Math.min(W - 210, pos[0] + 14) + 'px';
        tipEl.style.top = Math.max(10, pos[1] - 46) + 'px';
        tipEl.innerHTML = `<b style="color:${n.color}">${TYPE_LABEL[n.type]}${n.is3D ? ' · 3D' : ''}</b><span>${esc(n.title)}</span>`;
      } else tipEl.hidden = true;
    });
    function endPointer(e) {
      pointers.delete(e.pointerId);
      if (dragNode) { dragNode.dragging = false; dragNode = null; }
      if (moved < 6 && e.type === 'pointerup') {
        const pos = localPos(e), n = pickNode(pos[0], pos[1]);
        if (n) selectNode(n); else if (dragMode === 'pan') { /* click background keeps inspector */ }
      }
      if (pointers.size === 0) dragMode = null;
      pinchD = 0;
    }
    canvas.addEventListener('pointerup', endPointer);
    canvas.addEventListener('pointercancel', endPointer);
    canvas.addEventListener('pointerleave', () => { if (!dragMode) { S.hover = null; tipEl.hidden = true; } });
    canvas.addEventListener('dblclick', e => {
      const pos = localPos(e), n = pickNode(pos[0], pos[1]);
      if (n) { selectNode(n); flyTo(n.x, n.y, Math.max(1.35, S.cam.zoom), 0.75); }
    });
    canvas.addEventListener('wheel', e => {
      e.preventDefault();
      const pos = localPos(e), [wx, wy] = toWorld(pos[0], pos[1]);
      const nz = clampZoom(S.cam.zoom * Math.exp(-e.deltaY * 0.0012));
      S.cam.zoom = nz;
      S.cam.x = wx - (pos[0] - W / 2) / nz; S.cam.y = wy - (pos[1] - H / 2) / nz;
      S.fly = null;
    }, { passive: false });
    function clampZoom(z) { return Math.max(0.2, Math.min(3.2, z)); }

    function selectNode(n) {
      S.selected = n; liveEnergy = Math.max(liveEnergy, 0.16);
      const neighbors = adj.get(n.id).slice().sort((a, b) => b.node.r - a.node.r);
      let body = '', actions = '', extraClass = n.is3D ? ' is-3d' : '';
      if (n.type === 'ch') {
        const chData = DATA.chapters[n.ch - 1];
        const secs = chData.sections;
        body = `<p class="gx-p">${esc(chData.lead || chData.desc || n.sub || '')}</p>
          <div class="gx-kv"><span>全章小节</span><b>${secs.length} 节</b></div>`;
        actions = `<a class="btn btn-primary gx-full" href="#/learn/${n.ch}">进入第${n.ch}章知识长卷</a>`;
      } else if (n.type === 'sec') {
        const sObj = secMap[n.secId];
        const firstP = ((sObj.blocks || []).find(b => b.t === 'p' && b.text) || {}).text || '';
        body = `<div class="gx-meta-line">第 ${n.ch} 章 · §${esc(sObj.id)} · ${esc(sObj.title)}</div>
          <div class="gx-rich">${firstP ? renderInline(firstP.slice(0, 360)) : esc(stripMd(n.sub).slice(0, 260))}</div>`;
        actions = `<a class="btn btn-primary gx-full" href="#/learn/${n.ch}/${n.secId}">阅读原文 §${esc(n.secId)}</a>
          <button type="button" class="btn btn-ghost gx-full" data-flash-ch="${n.ch}" data-flash-sec="${esc(n.secId)}">⚡ 闪考本章相关题</button>`;
      } else if (n.type === 'lab') {
        const s = SIMS[n.simId];
        body = `<div class="gx-formula-box">${renderMath(s.formula, true)}</div>
          <p class="gx-p">${esc(s.desc)}</p>`;
        actions = `<a class="btn btn-primary gx-full" href="#/lab/${n.simId}">进入${n.is3D ? ' 3D 微观剧场' : '交互实验'}</a>` + (s.sec && secMap[s.sec] ? `<a class="btn btn-ghost gx-full" href="#/learn/${s.ch}/${s.sec}">联动阅读 §${esc(s.sec)}</a>` : '');
      } else if (n.type === 'formula') {
        body = `<div class="gx-formula-box">${renderMath(n.tex, true)}</div><p class="gx-p">${renderInline(n.sub || '')}</p>`;
        actions = `<a class="btn btn-primary gx-full" href="#/learn/${n.ch}/${n.secId}">去对应小节 §${esc(n.secId)} 看推导</a>`;
      } else {
        body = `<div class="gx-rich">${renderInline(n.sub || '')}</div>`;
        actions = `<a class="btn btn-primary gx-full" href="#/learn/${n.ch}/${n.secId}">去 §${esc(n.secId)} 阅读原文</a>
          <a class="btn btn-ghost gx-full" href="#/terms">去名词翻牌卡复习</a>`;
      }
      const nbHtml = neighbors.slice(0, 9).map(l => `<button type="button" class="gx-nb" data-nbid="${esc(l.node.id)}"><i style="background:${l.node.color}"></i><span>${esc(l.node.title)}</span><small>${TYPE_LABEL[l.node.type]}</small></button>`).join('');
      insEl.innerHTML =
        `<div class="gx-card${extraClass}">
           <div class="gx-card-top"><span class="gx-badge" style="--c:${n.color}">${TYPE_LABEL[n.type]}${n.is3D ? ' · 3D 实时' : ''}</span><span class="gx-ch-dot" style="color:${n.color}">第 ${n.ch} 章</span></div>
           <h3>${esc(n.title)}</h3>
           ${body}
           <div class="gx-actions">${actions}</div>
           <div class="gx-nbs"><h4>相邻星体（${neighbors.length} 条引力连线）</h4><div class="gx-nb-list">${nbHtml || '<span class="gx-none">暂无邻近星体</span>'}</div></div>
         </div>`;
    }

    // 事件委托（筛选 / 随机 / 3D 聚焦 / 关联跳转 / 闪考）
    root.addEventListener('click', e => {
      const chBtn = e.target.closest('[data-chf]');
      if (chBtn) {
        S.chFilter = Number(chBtn.dataset.chf);
        root.querySelectorAll('[data-chf]').forEach(b => b.classList.toggle('on', b === chBtn));
        return;
      }
      const act = e.target.closest('[data-gx]');
      if (act) {
        const k = act.dataset.gx;
        if (k === 'roam') {
          const pool = nodes.filter(n => (n.type === 'sec' || n.type === 'lab') && n.visible);
          const n = pool[Math.floor(Math.random() * pool.length)];
          selectNode(n); flyTo(n.x, n.y, 1.35, 0.9);
        } else if (k === 'focus3d') {
          S.highlight3D = !S.highlight3D; act.classList.toggle('on', S.highlight3D);
          flyTo(0, 0, fitZoom(), 0.8);
        } else if (k === 'resetView') {
          S.cam.x = 0; S.cam.y = 0; flyTo(0, 0, fitZoom(), 0.6);
        }
        return;
      }
      const pk = e.target.closest('[data-pick]');
      if (pk) { const n = byId.get(pk.dataset.pick); if (n) { selectNode(n); flyTo(n.x, n.y, 1.3, 0.85); } return; }
      const nb = e.target.closest('[data-nbid]');
      if (nb) { const n = byId.get(nb.dataset.nbid); if (n) { selectNode(n); flyTo(n.x, n.y, Math.max(1.15, S.cam.zoom), 0.7); } return; }
      const fl = e.target.closest('[data-flash-ch]');
      if (fl && window.MPP_EX) {
        window.MPP_EX.openFlash({ ch: Number(fl.dataset.flashCh), sec: fl.dataset.flashSec || '' });
      }
    });
    root.addEventListener('change', e => {
      const cb = e.target.closest('input[data-t]'); if (!cb) return;
      const k = cb.dataset.t;
      if (k === 'sec') S.showSec = cb.checked;
      if (k === 'lab') S.showLab = cb.checked;
      if (k === 'formula') S.showFormula = cb.checked;
      if (k === 'term') S.showTerm = cb.checked;
      if (k === 'bridge') S.showBridge = cb.checked;
      visibleFilter(); liveEnergy = 0.25;
    });

    function searchMatches(q) {
      q = q.trim().toLowerCase(); if (!q) return [];
      return nodes.filter(n => n.type !== 'ch' && (n.title.toLowerCase().includes(q) || (n.sub || '').toLowerCase().includes(q) || (n.tex || '').toLowerCase().includes(q)))
        .sort((a, b) => (b.title.toLowerCase().startsWith(q) ? 1 : 0) - (a.title.toLowerCase().startsWith(q) ? 1 : 0)).slice(0, 8);
    }
    searchEl.addEventListener('input', () => {
      S.query = searchEl.value.trim();
      const list = searchMatches(S.query);
      suggestEl.hidden = !list.length;
      suggestEl.innerHTML = list.map(n => `<button type="button" data-sug="${esc(n.id)}"><i style="background:${n.color}"></i><span>${esc(n.title)}</span><small>${TYPE_LABEL[n.type]}</small></button>`).join('');
    });
    searchEl.addEventListener('keydown', e => {
      if (e.key === 'Enter') {
        const list = searchMatches(S.query);
        if (list.length) { const n = list[0]; selectNode(n); flyTo(n.x, n.y, 1.4, 0.85); suggestEl.hidden = true; searchEl.blur(); }
      } else if (e.key === 'Escape') { searchEl.value = ''; S.query = ''; suggestEl.hidden = true; }
    });
    suggestEl.addEventListener('click', e => {
      const b = e.target.closest('[data-sug]'); if (!b) return;
      const n = byId.get(b.dataset.sug); if (n) { selectNode(n); flyTo(n.x, n.y, 1.4, 0.85); }
      suggestEl.hidden = true; searchEl.blur();
    });

    return function cleanup() {
      destroyed = true; cancelAnimationFrame(raf); ro.disconnect();
    };
  }

  window.MPP_GALAXY = { mount };
})();
