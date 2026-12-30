/* ============================================================
   四象实验室 · 交互模型（Canvas 2D，无外部依赖）
   window.MPP_SIMS[ id ] = { ch, title, subtitle, desc, formula, points, tries, sec, spark, mount }
   mount(root, {compact}) -> cleanup()
   ============================================================ */
(function () {
  'use strict';
  const NS = window.MPP_SIMS = {};
  const FONT = '"Microsoft YaHei UI","Microsoft YaHei","PingFang SC","Noto Sans SC",sans-serif';

  /* ---------- palette ---------- */
  function hexToRgb(hex) {
    let h = String(hex || '').trim().replace('#', '');
    if (h.length === 3) h = h.split('').map(c => c + c).join('');
    if (h.length < 6) return null;
    const n = parseInt(h.slice(0, 6), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function withA(hex, a) {
    const rgb = hexToRgb(hex);
    if (!rgb) return hex;
    return 'rgba(' + rgb[0] + ',' + rgb[1] + ',' + rgb[2] + ',' + a + ')';
  }
  function pal() {
    const cs = getComputedStyle(document.documentElement);
    const g = n => cs.getPropertyValue(n).trim();
    return {
      ink: g('--ink'), ink2: g('--ink-2'), muted: g('--muted'), faint: g('--faint'),
      line: g('--line'), lineStrong: g('--line-strong'), surface: g('--surface'), surface2: g('--surface-2'), surface3: g('--surface-3'),
      thermal: g('--c-thermal'), electric: g('--c-electric'), magnetic: g('--c-magnetic'), optical: g('--c-optical'),
      good: g('--good'), bad: g('--bad')
    };
  }

  /* ---------- tiny DOM / canvas helpers ---------- */
  function el(tag, cls, html) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (html != null) n.innerHTML = html;
    return n;
  }
  function rr(ctx, x, y, w, h, r) {
    const rad = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.arcTo(x + w, y, x + w, y + h, rad);
    ctx.arcTo(x + w, y + h, x, y + h, rad);
    ctx.arcTo(x, y + h, x, y, rad);
    ctx.arcTo(x, y, x + w, y, rad);
    ctx.closePath();
  }
  function fmtTick(v) {
    if (Math.abs(v) >= 1000) return String(Math.round(v));
    const s = String(Math.round(v * 1000) / 1000);
    return s === '-0' ? '0' : s;
  }
  function niceTicks(min, max, count) {
    const span = max - min;
    if (!(span > 0)) return [min];
    const raw = span / Math.max(1, count || 5);
    const mag = Math.pow(10, Math.floor(Math.log10(raw)));
    const norm = raw / mag;
    let step = norm <= 1 ? 1 : norm <= 2 ? 2 : norm <= 2.5 ? 2.5 : norm <= 5 ? 5 : 10;
    step *= mag;
    const out = [];
    for (let v = Math.ceil(min / step - 1e-9) * step; v <= max + step * 1e-6; v += step) out.push(+v.toFixed(10));
    return out;
  }
  function dot(ctx, x, y, r, color, glow) {
    if (glow) {
      ctx.save(); ctx.globalAlpha = 0.22; ctx.fillStyle = color;
      ctx.beginPath(); ctx.arc(x, y, r * 3.2, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    }
    ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }
  function label(ctx, text, x, y, color, align, font) {
    ctx.save(); ctx.fillStyle = color; ctx.font = (font || '11px ' + FONT);
    ctx.textAlign = align || 'left'; ctx.textBaseline = 'middle'; ctx.fillText(text, x, y); ctx.restore();
  }
  function clipBox(ctx, box, fn) { ctx.save(); ctx.beginPath(); ctx.rect(box.x, box.y, box.w, box.h); ctx.clip(); fn(); ctx.restore(); }
  function polyline(ctx, pts, X, Y, color, width, dash) {
    ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = width || 2; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    if (dash) ctx.setLineDash(dash);
    ctx.beginPath();
    pts.forEach((p, i) => { const x = X(p[0]), y = Y(p[1]); if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); });
    ctx.stroke(); ctx.restore();
  }
  function axes(ctx, W, H, o) {
    const p = o.p || pal();
    const color = o.color || p.electric;
    const pad = Object.assign({ l: 58, r: 20, t: 24, b: 44 }, o.pad || {});
    const box = { x: pad.l, y: pad.t, w: W - pad.l - pad.r, h: H - pad.t - pad.b };
    const X = v => box.x + (v - o.xmin) / (o.xmax - o.xmin) * box.w;
    const Y = v => box.y + box.h - (v - o.ymin) / (o.ymax - o.ymin) * box.h;
    ctx.save();
    ctx.font = '11px ' + FONT; ctx.lineWidth = 1;
    const xt = (o.xticks || niceTicks(o.xmin, o.xmax, 6)).map(t => typeof t === 'object' ? t : { v: t });
    const yt = (o.yticks || niceTicks(o.ymin, o.ymax, 5)).map(t => typeof t === 'object' ? t : { v: t });
    for (const t of yt) {
      const yy = Y(t.v); if (yy < box.y - 1 || yy > box.y + box.h + 1) continue;
      ctx.strokeStyle = p.line; ctx.beginPath(); ctx.moveTo(box.x, yy); ctx.lineTo(box.x + box.w, yy); ctx.stroke();
      ctx.fillStyle = p.muted; ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
      ctx.fillText(t.label != null ? t.label : (o.yfmt ? o.yfmt(t.v) : fmtTick(t.v)), box.x - 8, yy);
    }
    for (const t of xt) {
      const xx = X(t.v); if (xx < box.x - 1 || xx > box.x + box.w + 1) continue;
      ctx.strokeStyle = p.line; ctx.beginPath(); ctx.moveTo(xx, box.y); ctx.lineTo(xx, box.y + box.h); ctx.stroke();
      ctx.fillStyle = p.muted; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
      ctx.fillText(t.label != null ? t.label : (o.xfmt ? o.xfmt(t.v) : fmtTick(t.v)), xx, box.y + box.h + 7);
    }
    ctx.strokeStyle = p.lineStrong; ctx.lineWidth = 1.2;
    if (o.ymin < 0 && o.ymax > 0) { const y0 = Y(0); ctx.beginPath(); ctx.moveTo(box.x, y0); ctx.lineTo(box.x + box.w, y0); ctx.stroke(); }
    if (o.xmin < 0 && o.xmax > 0) { const x0 = X(0); ctx.beginPath(); ctx.moveTo(x0, box.y); ctx.lineTo(x0, box.y + box.h); ctx.stroke(); }
    if (o.xlabel) { ctx.fillStyle = p.ink2; ctx.font = '11.5px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.fillText(o.xlabel, box.x + box.w / 2, H - 5); }
    if (o.ylabel) { ctx.save(); ctx.translate(13, box.y + box.h / 2); ctx.rotate(-Math.PI / 2); ctx.textAlign = 'center'; ctx.fillStyle = p.ink2; ctx.font = '11.5px ' + FONT; ctx.fillText(o.ylabel, 0, 0); ctx.restore(); }
    ctx.restore();
    return { box, X, Y, p, color };
  }

  /* ---------- base UI builder ---------- */
  function base(root, opts, onDrawReady) {
    opts = opts || {};
    const wrap = el('div', 'sim-wrap' + (opts.compact ? ' compact' : ''));
    const stage = el('div', 'sim-stage');
    const canvas = el('canvas', 'sim-canvas');
    stage.appendChild(canvas);
    const readouts = el('div', 'sim-readouts');
    const controls = el('div', 'sim-controls');
    wrap.appendChild(stage); wrap.appendChild(readouts); wrap.appendChild(controls);
    root.appendChild(wrap);
    let destroyed = false, drawFn = null;
    const disposers = [];

    function ctx2d() {
      const rect = canvas.getBoundingClientRect();
      const W = Math.max(10, Math.round(rect.width)), H = Math.max(10, Math.round(rect.height));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const pw = Math.round(W * dpr), ph = Math.round(H * dpr);
      if (canvas.width !== pw || canvas.height !== ph) { canvas.width = pw; canvas.height = ph; }
      const ctx = canvas.getContext('2d');
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      return { ctx, W, H };
    }
    function addRo(name, init) {
      const n = el('span', 'ro');
      n.appendChild(el('span', '', name));
      const b = el('b', '', init == null ? '—' : String(init));
      n.appendChild(b);
      readouts.appendChild(n);
      return function (v) { b.textContent = v; };
    }
    function addSlider(cfg) {
      const ctl = el('div', 'ctl');
      const head = el('div', 'ctl-head');
      const lb = el('label', '', cfg.label);
      const out = el('output', '');
      head.appendChild(lb); head.appendChild(out); ctl.appendChild(head);
      const inp = el('input');
      inp.type = 'range'; inp.min = cfg.min; inp.max = cfg.max; inp.step = cfg.step || 1; inp.value = cfg.value;
      inp.setAttribute('aria-label', cfg.label);
      ctl.appendChild(inp);
      let v = Number(cfg.value);
      const fmt = cfg.fmt || (x => (Math.abs(x) >= 100 ? String(Math.round(x * 10) / 10) : String(Math.round(x * 100) / 100)));
      function paint() {
        const pct = ((v - cfg.min) / (cfg.max - cfg.min)) * 100;
        inp.style.setProperty('--p', pct.toFixed(1) + '%');
        out.textContent = fmt(v) + (cfg.unit ? ' ' + cfg.unit : '');
      }
      inp.addEventListener('input', () => {
        v = parseFloat(inp.value); paint();
        if (cfg.onInput) cfg.onInput(v);
      });
      paint(); controls.appendChild(ctl);
      return {
        get() { return v; },
        set(nv) { v = Math.max(cfg.min, Math.min(cfg.max, nv)); inp.value = v; paint(); if (cfg.onInput) cfg.onInput(v); },
        el: ctl
      };
    }
    function addSeg(cfg) {
      const ctl = el('div', 'ctl');
      const head = el('div', 'ctl-head');
      head.appendChild(el('label', '', cfg.label));
      ctl.appendChild(head);
      const seg = el('div', 'seg');
      let cur = cfg.value;
      const btns = [];
      (cfg.options || []).forEach(op => {
        const b = el('button', '', op.label);
        b.type = 'button';
        if (op.v === cur) b.classList.add('on');
        b.addEventListener('click', () => {
          cur = op.v; btns.forEach(x => x.b.classList.toggle('on', x.v === cur));
          if (cfg.onChange) cfg.onChange(cur);
        });
        btns.push({ v: op.v, b }); seg.appendChild(b);
      });
      ctl.appendChild(seg); controls.appendChild(ctl);
      return {
        get() { return cur; },
        set(nv) { cur = nv; btns.forEach(x => x.b.classList.toggle('on', x.v === cur)); if (cfg.onChange) cfg.onChange(cur); },
        el: ctl
      };
    }
    const ro = new ResizeObserver(() => { if (!destroyed && drawFn) drawFn(); });
    ro.observe(stage); disposers.push(() => ro.disconnect());
    const onTheme = () => { if (!destroyed && drawFn) drawFn(); };
    window.addEventListener('themechange', onTheme); disposers.push(() => window.removeEventListener('themechange', onTheme));

    const api = {
      wrap, stage, canvas, readouts, controls, ctx: ctx2d, addRo, addSlider, addSeg,
      onDraw(fn) { drawFn = fn; ro.disconnect(); ro.observe(stage); },
      redraw() { if (!destroyed && drawFn) drawFn(); },
      destroy() { destroyed = true; drawFn = null; disposers.forEach(f => { try { f(); } catch (e) {} }); root.innerHTML = ''; }
    };
    return api;
  }

  /* ============================================================
     1 · 热学 · 爱因斯坦热容
     ============================================================ */
  function einsteinCv(T, th) {
    if (T <= 0) return 0;
    const x = th / T;
    if (x > 180) return 0;
    const ex = Math.exp(x);
    const d = ex - 1;
    return x * x * ex / (d * d);
  }
  NS.einstein = {
    id: 'einstein', ch: 1, title: '爱因斯坦热容', subtitle: '低温下，振子为什么“冻住”了',
    desc: '拨动爱因斯坦温度 θ_E 与温度 T，看定容摩尔热容如何从低温的指数衰减，走到高温的 3R 平台。',
    formula: 'C_{Vm}=3R\\left(\\frac{\\theta_E}{T}\\right)^2\\frac{e^{\\theta_E/T}}{\\left(e^{\\theta_E/T}-1\\right)^2}',
    points: ['温度远低于 θ_E 时，热运动能量远小于 hν，振子难以被激发，C_Vm 以指数形式趋于零。', '温度远高于 θ_E 时，量子化不再重要，C_Vm 回到杜隆-珀蒂定律的 3R。', 'θ_E 越大，曲线越向高温方向平移——键越“硬”，越难被激发。'],
    tries: ['把 θ_E 从 300 K 调到 800 K，观察曲线整体的平移。', '令 T = θ_E，看看热容恰好是 3R 的多少。', '把 T 拖到 50 K 附近，比较不同 θ_E 下的 C_Vm。'],
    sec: '1-4',
    spark: (() => { const a = []; for (let i = 0; i < 30; i++) a.push([i / 29, einsteinCv(i / 29 * 1000 + 1, 300)]); return a; })(),
    mount(root, opts) {
      const ui = base(root, opts);
      const roR = ui.addRo('C_Vm / 3R', '—');
      const roC = ui.addRo('定容摩尔热容', '—');
      let theta = 300, T = 300;
      ui.addSlider({ label: '爱因斯坦温度 θ_E', min: 100, max: 1000, step: 10, value: theta, unit: 'K', onInput: v => { theta = v; draw(); } });
      if (!opts.compact) {
        ui.addSlider({ label: '温度 T', min: 5, max: 1000, step: 1, value: T, unit: 'K', onInput: v => { T = v; draw(); } });
      } else {
        T = 300;
      }
      function draw() {
        const { ctx, W, H } = ui.ctx(); const p = pal(); const acc = p.thermal;
        const ax = axes(ctx, W, H, { xmin: 0, xmax: 1000, ymin: 0, ymax: 1.1, xticks: [0, 200, 400, 600, 800, 1000], yticks: [0, 0.25, 0.5, 0.75, 1], xlabel: '温度 T / K', ylabel: 'C_Vm / 3R', color: acc, p });
        const { box, X, Y } = ax;
        // Dulong-Petit line
        ctx.save(); ctx.strokeStyle = p.lineStrong; ctx.setLineDash([5, 5]); ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(box.x, Y(1)); ctx.lineTo(box.x + box.w, Y(1)); ctx.stroke(); ctx.restore();
        label(ctx, '杜隆-珀蒂 3R', box.x + box.w - 6, Y(1) - 10, p.muted, 'right');
        // curve
        const pts = []; const n = 240;
        for (let i = 0; i <= n; i++) { const t = 6 + (994 * i / n); pts.push([t, einsteinCv(t, theta)]); }
        const grad = ctx.createLinearGradient(0, box.y, 0, box.y + box.h);
        grad.addColorStop(0, withA(acc, 0.26)); grad.addColorStop(1, withA(acc, 0.02));
        ctx.save(); ctx.beginPath(); ctx.moveTo(X(pts[0][0]), Y(0));
        pts.forEach(q => ctx.lineTo(X(q[0]), Y(q[1])));
        ctx.lineTo(X(pts[pts.length - 1][0]), Y(0)); ctx.closePath(); ctx.fillStyle = grad; ctx.fill(); ctx.restore();
        polyline(ctx, pts, X, Y, acc, 2.6);
        // θ_E marker
        if (theta <= 1000) {
          const xt = X(theta);
          ctx.save(); ctx.strokeStyle = withA(acc, .45); ctx.setLineDash([3, 4]); ctx.beginPath(); ctx.moveTo(xt, box.y); ctx.lineTo(xt, box.y + box.h); ctx.stroke(); ctx.restore();
          ctx.fillStyle = acc; ctx.beginPath(); ctx.moveTo(xt, box.y + box.h + 2); ctx.lineTo(xt - 4, box.y + box.h + 8); ctx.lineTo(xt + 4, box.y + box.h + 8); ctx.closePath(); ctx.fill();
          label(ctx, 'θ_E', xt, box.y + 12, acc, 'center', 'italic 11px ' + FONT);
        }
        // current T point
        const cv = einsteinCv(T, theta);
        const px = X(Math.max(0, Math.min(1000, T))), py = Y(cv);
        ctx.save(); ctx.strokeStyle = withA(acc, .5); ctx.setLineDash([2, 4]); ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px, box.y + box.h); ctx.stroke(); ctx.restore();
        dot(ctx, px, py, 4.5, acc, true);
        const lbl = cv.toFixed(3);
        const placeRight = px < box.x + box.w - 90;
        ctx.save(); ctx.fillStyle = p.ink; ctx.font = '600 12px ' + FONT; ctx.textAlign = placeRight ? 'left' : 'right'; ctx.textBaseline = 'bottom';
        ctx.fillText('C_Vm/3R = ' + lbl, px + (placeRight ? 10 : -10), Math.max(box.y + 14, py - 8)); ctx.restore();
        roR(cv.toFixed(3)); roC((cv * 3 * 8.314).toFixed(1) + ' J/(mol·K)');
      }
      ui.onDraw(draw); ui.redraw();
      return () => ui.destroy();
    }
  };

  /* ============================================================
     2 · 热学 · 黑体辐射（普朗克炉）
     ============================================================ */
  const H_P = 6.62607015e-34, C0 = 2.99792458e8, K_B = 1.380649e-23, SIGMA = 5.670374419e-8;
  function planckLogM(lamUm, T) {
    const lam = lamUm * 1e-6;
    const x = H_P * C0 / (lam * K_B * T);
    const logC = Math.log10(2 * Math.PI * H_P * C0 * C0); // 2πhc²
    let logden;
    if (x > 40) logden = x / Math.LN10; else logden = Math.log10(Math.expm1(x));
    return logC - 5 * Math.log10(lam) - logden;
  }
  NS.planck = {
    id: 'planck', ch: 1, title: '黑体辐射炉', subtitle: '温度一升，谱线整体长高、峰值左移',
    desc: '拖动温度，看普朗克谱如何同时满足两条规律：峰值向短波移动，总辐射按 T 的四次方增长。',
    formula: 'M_{\\lambda}(T)=\\frac{2\\pi hc^{2}}{\\lambda^{5}}\\frac{1}{e^{hc/(\\lambda k_{B}T)}-1}',
    points: ['纵轴取对数：谱线整体抬高，同时峰值波长 λ_m 与 T 成反比向短波移动。', '曲线下面积（总辐射出射度）按 M = σT⁴ 增长：温度翻倍，辐射增大 16 倍。', '温度约 5000 K 时峰值落在可见光区，这正是白炽灯丝与太阳表面的量级。'],
    tries: ['从 300 K 拖到 6000 K，注意峰值从 9.7 μm 的红外一路移到 0.48 μm 的蓝绿光。', '停在 300 K：峰值波长在哪里？为什么室温物体不发光？', '记下 3000 K 与 6000 K 的总辐射，验证是不是 16 倍。'],
    sec: '1-11',
    spark: (() => { const a = []; for (let i = 0; i < 34; i++) { const lam = 0.12 + (i / 33) * 12; a.push([i / 33, (planckLogM(lam, 4200) - 4) / 11]); } return a; })(),
    mount(root, opts) {
      const ui = base(root, opts);
      const roPeak = ui.addRo('峰值波长 λ_m', '—');
      const roTot = ui.addRo('总辐射出射度 M', '—');
      const roBand = ui.addRo('峰值波段', '—');
      let T = opts.compact ? 5000 : 4200;
      ui.addSlider({ label: '温度 T', min: 300, max: 6000, step: 10, value: T, unit: 'K', onInput: v => { T = v; draw(); } });
      function draw() {
        const { ctx, W, H } = ui.ctx(); const p = pal(); const acc = p.thermal;
        const ax = axes(ctx, W, H, { xmin: 0, xmax: 20, ymin: 4, ymax: 15, xticks: [0, 2, 4, 6, 8, 10, 12, 14, 16, 18, 20], yticks: [4, 6, 8, 10, 12, 14], yfmt: v => String(v), xlabel: '波长 λ / μm', ylabel: 'log₁₀ ( M_λ / W·m⁻³ )', color: acc, p, pad: { l: 64, r: 18, t: 26, b: 42 } });
        const { box, X, Y } = ax;
        // visible band
        ctx.save(); ctx.fillStyle = withA('#f2b84b', 0.13); ctx.fillRect(X(0.38), box.y, X(0.78) - X(0.38), box.h); ctx.restore();
        label(ctx, '可见光', (X(0.38) + X(0.78)) / 2, box.y + 9, p.muted, 'center', '10px ' + FONT);
        // clip for curves
        clipBox(ctx, box, () => {
          // faint reference curves
          [1000, 3000, 6000].forEach(tc => {
            const pts = [];
            for (let lam = 0.1; lam <= 20.001; lam += (lam < 2 ? 0.02 : 0.12)) {
              pts.push([lam, Math.max(4, planckLogM(lam, tc))]);
            }
            polyline(ctx, pts, X, Y, withA(acc, 0.18), 1.3);
          });
          // current curve + area
          const pts = []; let peak = 4, peakLam = 0.1;
          for (let lam = 0.1; lam <= 20.001; lam += (lam < 3 ? 0.015 : 0.06)) {
            const y = planckLogM(lam, T); if (y > peak) { peak = y; peakLam = lam; }
            pts.push([lam, y]);
          }
          if (pts.length > 1) {
            const grad = ctx.createLinearGradient(0, box.y, 0, box.y + box.h);
            grad.addColorStop(0, withA(acc, 0.36)); grad.addColorStop(1, withA(acc, 0.015));
            ctx.save(); ctx.beginPath(); ctx.moveTo(X(0.1), Y(box.ymin || 4));
            pts.forEach(q => ctx.lineTo(X(q[0]), Y(Math.max(4, q[1]))));
            ctx.lineTo(X(20), Y(4)); ctx.closePath(); ctx.fillStyle = grad; ctx.fill(); ctx.restore();
            polyline(ctx, pts.map(q => [q[0], Math.max(4, q[1])]), X, Y, acc, 2.7);
          }
          // peak marker
          const lamM = 2897.771955 / T;
          const yPeak = planckLogM(lamM, T);
          ctx.save(); ctx.strokeStyle = withA(acc, .6); ctx.setLineDash([3, 4]); ctx.lineWidth = 1;
          ctx.beginPath(); ctx.moveTo(X(lamM), Y(yPeak)); ctx.lineTo(X(lamM), box.y + box.h); ctx.stroke(); ctx.restore();
          dot(ctx, X(lamM), Y(yPeak), 4.2, acc, true);
          const tx = X(lamM) + (lamM > 14 ? -10 : 9);
          label(ctx, 'λ_m = ' + (lamM >= 1 ? lamM.toFixed(2) : lamM.toFixed(3)) + ' μm', tx, Math.max(box.y + 14, Y(yPeak) - 12), p.ink, lamM > 14 ? 'right' : 'left', '600 11.5px ' + FONT);
        });
        // readouts
        const lamM = 2897.771955 / T;
        const M = SIGMA * Math.pow(T, 4);
        roPeak((lamM >= 1 ? lamM.toFixed(2) : lamM.toFixed(3)) + ' μm');
        roTot(M >= 1e6 ? (M / 1e6).toFixed(2) + ' MW/m²' : M >= 1e3 ? (M / 1e3).toFixed(1) + ' kW/m²' : M.toFixed(0) + ' W/m²');
        roBand(lamM < 0.38 ? '紫外' : lamM <= 0.78 ? '可见光' : '红外');
      }
      ui.onDraw(draw); ui.redraw();
      return () => ui.destroy();
    }
  };

  /* ============================================================
     3 · 热学 · 非谐势与热膨胀
     ============================================================ */
  NS.anharmonic = {
    id: 'anharmonic', ch: 1, title: '非谐势与热膨胀', subtitle: '势能曲线不对称，振动中心就会右移',
    desc: '让原子在真实的非谐势阱里振动：升温只让能量变大，平均位置却悄悄向右移动——这就是热膨胀的微观来源。',
    formula: 'V(x)=D\\left(1-e^{-ax}\\right)^2\\qquad \\langle x\\rangle>0,\\ \\text{随 }T\\text{ 增大}',
    points: ['若势能曲线左右对称，振幅再大平均位置也不动，就不会有热膨胀。', '实际势能曲线排斥侧陡、吸引侧缓；能量升高后，原子在右侧停留得更久，⟨x⟩ 右移。', '平均位移随温度升高而增大，宏观上就表现为热膨胀；格林艾森公式把 α_V 与热容 C_V 联系起来。'],
    tries: ['把“振动能量”从 0.05 拖到 0.55，观察右侧拐点比左侧拐点伸得更远。', '看右下角小图：⟨x⟩ 随 E 单调增大，而它正是热膨胀的微观量度。', '能量越高，振动周期越长（非谐性），这就是热膨胀与热容“同源”的原因。'],
    sec: '1-12',
    spark: (() => { const a = []; for (let i = 0; i < 30; i++) { const E = 0.03 + (i / 29) * 0.57; const sq = Math.sqrt(E); a.push([i / 29, (-Math.log(1 + sq) / 0.9 + Math.log(1 - sq) / 0.9) * 0.28 + 0.18]); } return a; })(),
    mount(root, opts) {
      const ui = base(root, opts);
      const A = 0.9, D = 1;
      const V = x => D * Math.pow(1 - Math.exp(-A * x), 2);
      const accel = x => -2 * D * A * (1 - Math.exp(-A * x)) * Math.exp(-A * x);
      let E = 0.16, x = -0.37, v = 0, mean = 0;
      const roE = ui.addRo('能量 E / D', '—');
      const roMean = ui.addRo('平均位置 ⟨x⟩', '—');
      const roTurn = ui.addRo('拐点 x₋ / x₊', '—');
      function turning(en) {
        const sq = Math.sqrt(Math.max(0, Math.min(0.98, en)));
        return [-Math.log(1 + sq) / A, -Math.log(Math.max(1e-4, 1 - sq)) / A];
      }
      function meanAt(en) {
        const [xl, xr] = turning(en); const mid = (xl + xr) / 2, half = (xr - xl) / 2;
        let num = 0, den = 0; const N = 220;
        for (let i = 0; i < N; i++) {
          const th = -Math.PI / 2 + (i + 0.5) * Math.PI / N;
          const xx = mid + half * Math.sin(th);
          const vv = Math.sqrt(Math.max(1e-9, en - V(xx)));
          const w = Math.cos(th) / vv; num += xx * w; den += w;
        }
        return num / den;
      }
      function resetParticle() {
        const [xl] = turning(E); x = xl + 1e-4; v = 0;
      }
      function refresh() { mean = meanAt(E); const [xl, xr] = turning(E); roE(E.toFixed(2)); roMean((mean >= 0 ? '+' : '') + mean.toFixed(3)); roTurn(xl.toFixed(2) + ' / ' + xr.toFixed(2)); }
      if (!opts.compact) {
        ui.addSlider({ label: '振动能量 E / D（升温）', min: 0.03, max: 0.6, step: 0.01, value: E, fmt: v => v.toFixed(2), onInput: nv => {
          E = nv; refresh();
          if (V(x) >= E) resetParticle(); else { const vv = v * v + 2 * (E - V(x)); v = Math.sign(v) * Math.sqrt(Math.max(0, vv)); if (!isFinite(v)) v = 0; }
          draw();
        } });
      }
      let P = pal();
      function render() {
        const { ctx, W, H } = ui.ctx(); const p = P; const acc = p.thermal;
        const ax = axes(ctx, W, H, { xmin: -1.05, xmax: 2.6, ymin: 0, ymax: 3.0, xticks: [-1, -0.5, 0, 0.5, 1, 1.5, 2, 2.5], yticks: [0, 0.5, 1, 1.5, 2, 2.5, 3], xlabel: '原子偏离平衡位置 x', ylabel: '势能 V(x) / D', color: acc, p });
        const { box, X, Y } = ax;
        // potential
        const pts = []; for (let i = 0; i <= 260; i++) { const xx = -1.05 + (3.65 * i / 260); pts.push([xx, V(xx)]); }
        ctx.save(); ctx.beginPath(); ctx.moveTo(X(-1.05), Y(0)); pts.forEach(q => ctx.lineTo(X(q[0]), Y(q[1]))); ctx.lineTo(X(2.6), Y(0)); ctx.closePath();
        const g = ctx.createLinearGradient(0, box.y, 0, box.y + box.h); g.addColorStop(0, withA(acc, 0.14)); g.addColorStop(1, withA(acc, 0.02)); ctx.fillStyle = g; ctx.fill(); ctx.restore();
        polyline(ctx, pts, X, Y, acc, 2.4);
        // turning points & energy line
        const [xl, xr] = turning(E);
        ctx.save(); ctx.strokeStyle = withA(acc, .7); ctx.setLineDash([5, 4]); ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(X(-1.05), Y(E)); ctx.lineTo(X(2.6), Y(E)); ctx.stroke(); ctx.restore();
        dot(ctx, X(xl), Y(E), 3.6, acc); dot(ctx, X(xr), Y(E), 3.6, acc);
        label(ctx, 'E', box.x + 4, Y(E) - 10, acc, 'left', 'italic 12px ' + FONT);
        // equilibrium line x=0
        ctx.save(); ctx.strokeStyle = p.lineStrong; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(X(0), box.y); ctx.lineTo(X(0), box.y + box.h); ctx.stroke(); ctx.restore();
        label(ctx, 'x = 0', X(0), box.y + box.h + 8 + 20, p.faint, 'center', '10px ' + FONT);
        // mean position
        ctx.save(); ctx.strokeStyle = p.ink2; ctx.lineWidth = 1.3; ctx.setLineDash([2, 3]);
        ctx.beginPath(); ctx.moveTo(X(mean), Y(0)); ctx.lineTo(X(mean), Y(E)); ctx.stroke(); ctx.restore();
        ctx.fillStyle = p.ink2; ctx.beginPath(); ctx.moveTo(X(mean), Y(0) + 1); ctx.lineTo(X(mean) - 4, Y(0) + 8); ctx.lineTo(X(mean) + 4, Y(0) + 8); ctx.closePath(); ctx.fill();
        label(ctx, '⟨x⟩', X(mean) + 6, Y(E) + 18, p.ink, 'left', '600 11.5px ' + FONT);
        // particle
        dot(ctx, X(x), Y(E), 5.2, p.ink, false);
        ctx.save(); ctx.fillStyle = withA(acc, .9); ctx.beginPath(); ctx.arc(X(x), Y(E), 2.6, 0, Math.PI * 2); ctx.fill(); ctx.restore();
        // inset: mean vs E
        const iw = 132, ih = 84, ix = box.x + box.w - iw - 8, iy = box.y + 8;
        ctx.save(); rr(ctx, ix, iy, iw, ih, 10); ctx.fillStyle = withA(p.surface, .9); ctx.fill(); ctx.strokeStyle = p.line; ctx.lineWidth = 1; ctx.stroke(); ctx.restore();
        label(ctx, '⟨x⟩ 随能量右移', ix + 9, iy + 11, p.muted, 'left', '9.5px ' + FONT);
        const ix0 = ix + 10, ix1 = ix + iw - 8, iy0 = iy + ih - 8, iy1 = iy + 24;
        const mx = e => ix0 + (e / 0.62) * (ix1 - ix0);
        const my = m => iy0 - (m / 0.42) * (iy0 - iy1);
        ctx.save(); ctx.strokeStyle = p.line; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(ix0, iy1 - 3); ctx.lineTo(ix0, iy0); ctx.lineTo(ix1, iy0); ctx.stroke(); ctx.restore();
        const ip = []; for (let i = 0; i <= 40; i++) { const e = 0.03 + 0.59 * i / 40; ip.push([mx(e), my(meanAt(e))]); }
        ctx.save(); ctx.strokeStyle = acc; ctx.lineWidth = 1.8; ctx.beginPath(); ip.forEach((q, i) => i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])); ctx.stroke(); ctx.restore();
        dot(ctx, mx(E), my(mean), 3.2, acc, true);
      }
      let raf = 0, last = 0, running = true;
      const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      function frame(ts) {
        if (!running) return;
        if (!last) last = ts;
        let dt = Math.min(0.033, (ts - last) / 1000); last = ts;
        // integrate 3 substeps
        for (let k = 0; k < 3; k++) {
          const h = dt / 3 * 1.35;
          v += 0.5 * h * accel(x); x += v * h; v += 0.5 * h * accel(x);
          const ke = 0.5 * v * v, pe = V(x);
          if (!isFinite(x) || !isFinite(v) || Math.abs(ke + pe - E) > 0.02) {
            const f = Math.sqrt(Math.max(0, 2 * (E - pe)));
            if (ke > 0) v = Math.sign(v) * f; else resetParticle();
          }
        }
        render();
        raf = requestAnimationFrame(frame);
      }
      function draw() { P = pal(); refresh(); render(); }
      if (opts.compact) { // compact still shows one slider
        ui.addSlider({ label: '振动能量 E / D（升温）', min: 0.03, max: 0.6, step: 0.01, value: E, fmt: v => v.toFixed(2), onInput: nv => { E = nv; refresh(); if (V(x) >= E) resetParticle(); draw(); } });
      }
      ui.onDraw(draw); ui.redraw();
      if (!reduce) raf = requestAnimationFrame(frame);
      return () => { running = false; cancelAnimationFrame(raf); ui.destroy(); };
    }
  };

  /* ============================================================
     4 · 电学 · 马西森定律与电阻率-温度
     ============================================================ */
  const THETA_D = 343;
  const BG_J = (() => {
    let s = 0; const n = 400, h = 1 / n;
    for (let i = 0; i <= n; i++) {
      const x = i * h; const f = x === 0 ? 0 : Math.pow(x, 5) / (Math.expm1(x) * (1 - Math.exp(-x)));
      s += f * (i === 0 || i === n ? 0.5 : 1) * h;
    }
    return s;
  })();
  function bgInt(u) {
    if (u <= 0) return 0;
    const hi = Math.min(u, 60), n = 200, h = hi / n; let s = 0;
    for (let i = 0; i <= n; i++) {
      const x = i * h; const f = x === 0 ? 0 : Math.pow(x, 5) / (Math.expm1(x) * (1 - Math.exp(-x)));
      s += f * (i === 0 || i === n ? 0.5 : 1) * h;
    }
    return s;
  }
  function pho(T) { if (T <= 0) return 0; return Math.pow(T / THETA_D, 5) * bgInt(THETA_D / T) / BG_J; }
  NS.matthiessen = {
    id: 'matthiessen', ch: 2, title: '马西森定律', subtitle: '残余电阻 + 声子电阻：两条曲线叠加',
    desc: '杂质决定“地板”，温度决定“坡度”。拖动残余电阻率与温度，观察马西森定律如何把两种散射拆开再加和。',
    formula: '\\rho(T)=\\rho_{0}+\\rho_{L}(T)\\qquad\\left(\\rho_{L}\\propto T^{5}\\ \\text{低温},\\ \\propto T\\ \\text{高温}\\right)',
    points: ['ρ₀ 来自杂质、缺陷、冷加工，基本不随温度变化，是 ρ–T 曲线在 0 K 的“地板”。', 'ρ_L(T) 来自晶格振动（声子）散射：低温按 T⁵ 很快下降，高温近似与 T 成正比。', '合金化、冷加工把 ρ₀ 抬高，曲线整体上移；高纯金属的 ρ₀ 可以非常小。'],
    tries: ['点“高纯金属”，看 ρ₀ 几乎贴地，低温电阻率急剧下降。', '点“固溶合金”，看整条曲线被抬起来：电阻率的“地板”变高了。', '拖动温度探针：在 50 K 时，总电阻主要来自哪一项？'],
    sec: '2-3',
    spark: (() => { const a = []; for (let i = 0; i < 30; i++) { const t = i / 29 * 600; a.push([i / 29, (0.22 + pho(t)) / 2.1]); } return a; })(),
    mount(root, opts) {
      const ui = base(root, opts);
      const roTot = ui.addRo('ρ 总', '—');
      const roPh = ui.addRo('ρ_L（声子）', '—');
      const roRes = ui.addRo('ρ₀（残余）', '—');
      let rho0 = 0.3, T = 300;
      const curve = []; for (let t = 0; t <= 600; t += 4) curve.push([t, pho(t)]);
      const sRho = ui.addSlider({ label: '残余电阻率 ρ₀（杂质 / 缺陷）', min: 0, max: 2, step: 0.05, value: rho0, fmt: v => v.toFixed(2), onInput: v => { rho0 = v; draw(); } });
      ui.addSlider({ label: '温度 T', min: 5, max: 600, step: 5, value: T, unit: 'K', onInput: v => { T = v; draw(); } });
      if (!opts.compact) {
        ui.addSeg({ label: '材料预设', value: 'custom', options: [{ v: 'pure', label: '高纯金属' }, { v: 'alloy', label: '固溶合金' }], onChange: v => { const val = v === 'pure' ? 0.05 : 1.5; rho0 = val; sRho.set(val); draw(); } });
      }
      function draw() {
        const { ctx, W, H } = ui.ctx(); const p = pal(); const acc = p.electric;
        const ymax = Math.max(1.15, (rho0 + pho(600)) * 1.12);
        const ax = axes(ctx, W, H, { xmin: 0, xmax: 600, ymin: 0, ymax: ymax, xticks: [0, 100, 200, 300, 400, 500, 600], xlabel: '温度 T / K', ylabel: '电阻率（相对单位）', color: acc, p });
        const { box, X, Y } = ax;
        // θD marker
        const xt = X(THETA_D);
        ctx.save(); ctx.strokeStyle = p.lineStrong; ctx.setLineDash([3, 4]); ctx.beginPath(); ctx.moveTo(xt, box.y); ctx.lineTo(xt, box.y + box.h); ctx.stroke(); ctx.restore();
        label(ctx, 'θ_D', xt, box.y + 10, p.muted, 'center', 'italic 10px ' + FONT);
        // components (dashed)
        ctx.save(); ctx.setLineDash([5, 4]); ctx.strokeStyle = withA(acc, .5); ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(box.x, Y(rho0)); ctx.lineTo(box.x + box.w, Y(rho0)); ctx.stroke();
        ctx.strokeStyle = withA(p.optical, .65);
        ctx.beginPath(); curve.forEach((q, i) => { const x = X(q[0]), y = Y(q[1]); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }); ctx.stroke();
        ctx.restore();
        label(ctx, 'ρ_L（声子）', X(470), Y(pho(470)) - 10, withA(p.optical, .9), 'center', '10.5px ' + FONT);
        label(ctx, 'ρ₀（残余）', box.x + box.w - 6, Y(rho0) - 10, withA(acc, .8), 'right', '10.5px ' + FONT);
        // total
        const tot = []; for (let i = 0; i <= 150; i++) { const t = 600 * i / 150; tot.push([t, rho0 + pho(t)]); }
        polyline(ctx, tot, X, Y, acc, 2.7);
        // probe
        const px = X(T), py = Y(rho0 + pho(T));
        ctx.save(); ctx.strokeStyle = withA(acc, .55); ctx.setLineDash([2, 4]); ctx.beginPath(); ctx.moveTo(px, box.y); ctx.lineTo(px, box.y + box.h); ctx.stroke(); ctx.restore();
        dot(ctx, px, py, 4.5, acc, true);
        label(ctx, (rho0 + pho(T)).toFixed(2), Math.min(box.x + box.w - 4, px + 9), Math.max(box.y + 13, py - 11), p.ink, px > box.x + box.w - 50 ? 'right' : 'left', '600 11.5px ' + FONT);
        roTot((rho0 + pho(T)).toFixed(3)); roPh(pho(T).toFixed(3)); roRes(rho0.toFixed(3));
      }
      ui.onDraw(draw); ui.redraw();
      return () => ui.destroy();
    }
  };

  /* ============================================================
     5 · 电学 · 洛伦兹振子与介电频散
     ============================================================ */
  function lorentzEps(w, A, g) {
    const d = Math.pow(1 - w * w, 2) + Math.pow(g * w, 2);
    return [1 + A * (1 - w * w) / d, A * g * w / d];
  }
  NS.lorentz = {
    id: 'lorentz', ch: 2, title: '洛伦兹振子与介电频散', subtitle: '一个受迫阻尼振子，画出频散与损耗峰',
    desc: '把束缚电子看成一个受迫阻尼弹簧振子：拖动阻尼与极化强度，看 ε′ 的台阶与 ε″ 的损耗峰怎样同步出现。',
    formula: '\\varepsilon^{*}(\\omega)=1+\\frac{\\Delta\\varepsilon\\,\\omega_{0}^{2}}{\\omega_{0}^{2}-\\omega^{2}+i\\gamma\\omega}',
    points: ['ε′ 是储能项，在 ω≈ω₀ 附近急剧下降一个台阶；ε″ 是损耗项，在同一点出现损耗峰。', '阻尼 γ 越小，损耗峰越尖越高；γ 越大，峰被压扁、展宽，台阶变缓。', '静态（ω→0）介电常数为 1+Δε，高频（ω→∞）回落到 1：电子位移极化在高频下“跟不上”。'],
    tries: ['把阻尼 γ 从 0.06 调到 0.8，盯着 ε″ 的峰：它变矮、变宽了吗？', '把探测频率拖到共振点 ω=ω₀ 附近，看看 tanδ 什么时候最大。', '把 Δε 调小：整个台阶高度和损耗峰如何变化？'],
    sec: '2-16',
    spark: (() => { const a = []; for (let i = 0; i < 34; i++) { const w = 0.05 + (i / 33) * 3.9; const e = lorentzEps(w, 6, 0.15)[0]; a.push([i / 33, Math.max(0, Math.min(1, e / 7.4))]); } return a; })(),
    mount(root, opts) {
      const ui = base(root, opts);
      const roEp = ui.addRo('ε′（储能）', '—');
      const roEpp = ui.addRo('ε″（损耗）', '—');
      const roTan = ui.addRo('tan δ', '—');
      let A = 6, g = 0.15, wProbe = 1.0;
      ui.addSlider({ label: '极化强度 Δε', min: 1, max: 20, step: 0.5, value: A, fmt: v => v.toFixed(1), onInput: v => { A = v; draw(); } });
      ui.addSlider({ label: '阻尼 γ / ω₀', min: 0.02, max: 1.2, step: 0.01, value: g, fmt: v => v.toFixed(2), onInput: v => { g = v; draw(); } });
      if (!opts.compact) ui.addSlider({ label: '探测频率 ω / ω₀', min: 0.05, max: 4, step: 0.01, value: wProbe, fmt: v => v.toFixed(2), onInput: v => { wProbe = v; draw(); } });
      function draw() {
        const { ctx, W, H } = ui.ctx(); const p = pal(); const acc = p.electric; const gold = p.optical;
        // sample curves
        const N = 320, xs = [], ep = [], epp = [];
        let minEp = 1, maxEpp = 0, maxEp = 1;
        for (let i = 0; i <= N; i++) {
          const w = 0.02 + (3.98 * i / N); const e = lorentzEps(w, A, g);
          xs.push(w); ep.push(e[0]); epp.push(e[1]);
          minEp = Math.min(minEp, e[0]); maxEp = Math.max(maxEp, e[0]); maxEpp = Math.max(maxEpp, e[1]);
        }
        const yMin = Math.floor(Math.min(0, minEp) * 1.5) - 0.5, yMax = Math.max(1 + A * 1.08, maxEp * 1.04);
        const ax = axes(ctx, W, H, { xmin: 0, xmax: 4, ymin: yMin, ymax: yMax, xticks: [0, 0.5, 1, 1.5, 2, 3, 4], yticks: niceTicks(yMin, yMax, 5), xlabel: '频率 ω / ω₀', ylabel: 'ε′（实部，储能）', color: acc, p, pad: { l: 56, r: 50, t: 28, b: 44 } });
        const { box, X, Y } = ax;
        const Y2 = v => box.y + box.h - (v / (maxEpp * 1.18 || 1)) * box.h;
        // right axis labels
        ctx.save(); ctx.font = '11px ' + FONT; ctx.fillStyle = withA(gold, .95); ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
        niceTicks(0, maxEpp * 1.18, 4).forEach(v => { const yy = Y2(v); if (yy >= box.y - 1 && yy <= box.y + box.h + 1) ctx.fillText(fmtTick(v), box.x + box.w + 7, yy); });
        ctx.restore();
        label(ctx, 'ε″', box.x + box.w + 9, box.y - 12, gold, 'left', 'italic 600 11px ' + FONT);
        // resonance line
        const x1 = X(1);
        ctx.save(); ctx.strokeStyle = p.lineStrong; ctx.setLineDash([3, 4]); ctx.beginPath(); ctx.moveTo(x1, box.y); ctx.lineTo(x1, box.y + box.h); ctx.stroke(); ctx.restore();
        label(ctx, 'ω₀', x1, box.y + box.h + 20, p.muted, 'center', 'italic 11px ' + FONT);
        // curves clipped
        clipBox(ctx, box, () => {
          // ε'
          ctx.save(); ctx.strokeStyle = acc; ctx.lineWidth = 2.6; ctx.lineJoin = 'round'; ctx.beginPath();
          xs.forEach((w, i) => { const xx = X(w), yy = Y(ep[i]); i ? ctx.lineTo(xx, yy) : ctx.moveTo(xx, yy); }); ctx.stroke(); ctx.restore();
          // ε''
          ctx.save(); ctx.strokeStyle = gold; ctx.lineWidth = 2.2; ctx.lineJoin = 'round'; ctx.beginPath();
          xs.forEach((w, i) => { const xx = X(w), yy = Y2(epp[i]); i ? ctx.lineTo(xx, yy) : ctx.moveTo(xx, yy); }); ctx.stroke(); ctx.restore();
          // probe line
          const px = X(wProbe);
          ctx.save(); ctx.strokeStyle = p.ink2; ctx.globalAlpha = .55; ctx.setLineDash([2, 4]); ctx.beginPath(); ctx.moveTo(px, box.y); ctx.lineTo(px, box.y + box.h); ctx.stroke(); ctx.restore();
          const e = lorentzEps(wProbe, A, g);
          dot(ctx, px, Y(e[0]), 4.2, acc, true); dot(ctx, px, Y2(e[1]), 4.2, gold, true);
        });
        // legend
        const lx = box.x + 8, ly = box.y + 9;
        ctx.save(); rr(ctx, lx - 4, ly - 9, 172, 20, 8); ctx.fillStyle = withA(p.surface, .82); ctx.fill(); ctx.restore();
        ctx.save(); ctx.lineWidth = 2.4; ctx.strokeStyle = acc; ctx.beginPath(); ctx.moveTo(lx, ly + 1); ctx.lineTo(lx + 18, ly + 1); ctx.stroke();
        ctx.strokeStyle = gold; ctx.beginPath(); ctx.moveTo(lx + 86, ly + 1); ctx.lineTo(lx + 104, ly + 1); ctx.stroke(); ctx.restore();
        label(ctx, 'ε′ 实部（左轴）', lx + 22, ly + 1, p.ink2, 'left', '10.5px ' + FONT);
        label(ctx, 'ε″ 虚部（右轴）', lx + 108, ly + 1, p.ink2, 'left', '10.5px ' + FONT);
        // readouts
        const ee = lorentzEps(wProbe, A, g);
        roEp(ee[0].toFixed(2)); roEpp(ee[1].toFixed(2)); roTan((ee[1] / Math.max(1e-6, ee[0])).toFixed(3));
      }
      ui.onDraw(draw); ui.redraw();
      return () => ui.destroy();
    }
  };

  /* ============================================================
     6 · 磁学 · 磁滞回线（软磁 / 硬磁）
     ============================================================ */
  function loopM(h, hc, mr) {
    const w = Math.max(1e-3, hc / Math.atanh(Math.min(0.98, mr)));
    const up = x => Math.tanh((x - hc) / w);
    return { up, down: x => -up(-x) };
  }
  NS.hysteresis = {
    id: 'hysteresis', ch: 3, title: '磁滞回线', subtitle: '硬磁宽而胖，软磁细而高',
    desc: '同时调节矫顽力与剩磁，亲手画出磁滞回线：看回线怎样从“细高”变“宽胖”，面积又代表什么。',
    formula: 'M_s,\\quad M_r=M(H{=}0),\\quad H_c:\\ M(H_c)=0',
    points: ['M_s 是回线右上尖端；M_r 是外场归零时的剩余磁化强度；H_c 是使 M 归零的反向磁场。', '硬磁材料 H_c、M_r 都大，回线宽胖、面积大，去掉外场仍保留强磁性，适合做永磁体。', '软磁材料 H_c、M_r 都小，回线细高、面积小，容易磁化也容易退磁，适合做变压器铁芯。', '回线包围的面积代表磁化一周的能量损耗：面积越大，磁滞损耗越高。'],
    tries: ['点“软磁”再点“硬磁”，对比两条回线的宽度与面积。', '固定 H_c，把 Mr/Ms 从 0.2 拖到 0.8：回线怎样变“胖”？', '把 H_c 拖到 4 以上，看横轴上的 H_c 标记往外移动。'],
    sec: '3-7',
    spark: (() => { const L = loopM(0, 1.5, 0.6); const a = []; for (let i = 0; i <= 16; i++) { const h = -12 + 24 * i / 16; a.push([(h + 12) / 24, (L.down(h) + 1.15) / 2.3]); } for (let i = 16; i >= 0; i--) { const h = -12 + 24 * i / 16; a.push([(h + 12) / 24, (L.up(h) + 1.15) / 2.3]); } return a; })(),
    mount(root, opts) {
      const ui = base(root, opts);
      const roHc = ui.addRo('矫顽力 H_c', '—');
      const roMr = ui.addRo('剩磁比 M_r / M_s', '—');
      const roArea = ui.addRo('回线面积（相对）', '—');
      let hc = 1.5, mr = 0.6;
      const sHc = ui.addSlider({ label: '矫顽力 H_c', min: 0.3, max: 5, step: 0.1, value: hc, unit: 'kA/m', fmt: v => v.toFixed(1), onInput: v => { hc = v; draw(); } });
      const sMr = ui.addSlider({ label: '剩磁比 M_r / M_s', min: 0.05, max: 0.85, step: 0.01, value: mr, fmt: v => v.toFixed(2), onInput: v => { mr = v; draw(); } });
      if (!opts.compact) {
        ui.addSeg({ label: '材料预设', value: 'custom', options: [{ v: 'soft', label: '软磁' }, { v: 'hard', label: '硬磁' }], onChange: v => {
          if (v === 'soft') { hc = 0.5; mr = 0.3; } else { hc = 4.0; mr = 0.82; }
          sHc.set(hc); sMr.set(mr); draw();
        } });
      }
      function draw() {
        const { ctx, W, H } = ui.ctx(); const p = pal(); const acc = p.magnetic;
        const ax = axes(ctx, W, H, { xmin: -12, xmax: 12, ymin: -1.15, ymax: 1.15, xticks: [-12, -8, -4, 0, 4, 8, 12], yticks: [-1, -0.5, 0, 0.5, 1], xlabel: '磁场强度 H / kA/m', ylabel: '磁化强度 M / M_s', color: acc, p });
        const { box, X, Y } = ax;
        const L = loopM(0, hc, mr);
        // loop path
        const pts = [];
        for (let i = 0; i <= 120; i++) { const h = -12 + 24 * i / 120; pts.push([h, L.up(h)]); }
        for (let i = 120; i >= 0; i--) { const h = -12 + 24 * i / 120; pts.push([h, L.down(h)]); }
        ctx.save(); ctx.beginPath(); pts.forEach((q, i) => { const x = X(q[0]), y = Y(q[1]); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }); ctx.closePath();
        const g = ctx.createLinearGradient(0, box.y, 0, box.y + box.h); g.addColorStop(0, withA(acc, .16)); g.addColorStop(.5, withA(acc, .05)); g.addColorStop(1, withA(acc, .16)); ctx.fillStyle = g; ctx.fill(); ctx.restore();
        clipBox(ctx, box, () => { polyline(ctx, pts.concat([pts[0]]), X, Y, acc, 2.6); });
        // markers
        const yMr = Y(mr);
        ctx.save(); ctx.strokeStyle = withA(acc, .5); ctx.setLineDash([2, 4]); ctx.beginPath(); ctx.moveTo(X(0), box.y); ctx.lineTo(X(0), box.y + box.h); ctx.stroke(); ctx.restore();
        dot(ctx, X(0), yMr, 4.4, p.ink, false); dot(ctx, X(0), Y(-mr), 3.6, p.ink, false);
        label(ctx, 'M_r', X(0) + 9, yMr - 8, p.ink, 'left', '600 11.5px ' + FONT);
        label(ctx, '−M_r', X(0) - 9, Y(-mr) + 10, p.muted, 'right', '10.5px ' + FONT);
        dot(ctx, X(hc), Y(0), 4.4, acc, true); dot(ctx, X(-hc), Y(0), 3.6, acc, false);
        label(ctx, 'H_c', X(hc) + 4, Y(0) - 12, acc, 'center', '600 11.5px ' + FONT);
        label(ctx, '−H_c', X(-hc), Y(0) + 14, p.muted, 'center', '10.5px ' + FONT);
        // saturation labels
        label(ctx, 'M_s', box.x + 7, box.y + 11, p.muted, 'left', '10.5px ' + FONT);
        // area (numeric)
        let area = 0; const N = 400;
        for (let i = 0; i < N; i++) { const h = -12 + 24 * (i + 0.5) / N; area += (L.down(h) - L.up(h)) * (24 / N); }
        roHc(hc.toFixed(1) + ' kA/m'); roMr(mr.toFixed(2)); roArea(area.toFixed(2));
        // hint for soft/hard
        const hard = hc >= 2;
        ctx.save(); ctx.fillStyle = p.muted; ctx.font = '10.5px ' + FONT; ctx.textAlign = 'right'; ctx.textBaseline = 'top';
        ctx.fillText(hard ? '偏硬磁：回线宽胖、损耗大' : '偏软磁：回线细高、损耗小', box.x + box.w - 4, box.y + 3); ctx.restore();
      }
      ui.onDraw(draw); ui.redraw();
      return () => ui.destroy();
    }
  };

  /* ============================================================
     7 · 磁学 · 磁化率随温度变化家族
     ============================================================ */
  function chiT(type, T) {
    if (type === 'dia') return -0.02;
    if (type === 'para') return 0.45 / T;
    if (type === 'ferro') return T > 1.004 ? 0.55 / (T - 1) : null;
    // afm
    if (T < 1) return 0.62 - 0.34 * Math.pow(1 - T, 2);
    return 1.24 / (T + 1);
  }
  NS.chiT = {
    id: 'chiT', ch: 3, title: 'χ–T 磁性家族', subtitle: '抗磁、顺磁、铁磁、反铁磁，各有各的曲线',
    desc: '切换四类磁性，看磁化率随温度怎样变化：一条水平线、一条双曲线、一条在居里点发散、一座在尼尔点隆起的峰。',
    formula: '\\text{顺磁：}\\chi=\\frac{C}{T}\\qquad \\text{铁磁 }(T>\\theta_c)\\text{：}\\chi=\\frac{C\'}{T-\\theta_c}',
    points: ['抗磁体 χ<0 且很小，基本不随温度变化；顺磁体 χ>0，服从居里定律 χ=C/T。', '铁磁体在居里温度 θ_c 以上是顺磁体，服从居里–外斯定律；降至 θ_c 以下进入铁磁态。', '反铁磁体在尼尔点 T_N 处磁化率出现极大值：低温侧下降，高温侧按居里–外斯行为缓慢下降。'],
    tries: ['依次点击四个类型，比较曲线形状和 y 轴范围。', '铁磁模式：观察 T 趋近 T_C 时曲线怎样冲向顶部。', '反铁磁模式：把 T 拖到 T_N 两侧，看看峰值到底在哪里。'],
    sec: '3-6',
    spark: (() => { const a = []; for (let i = 0; i < 34; i++) { const T = 0.05 + (i / 33) * 2.9; a.push([i / 33, Math.max(0, Math.min(1, chiT('afm', T) / 0.66))]); } return a; })(),
    mount(root, opts) {
      const ui = base(root, opts);
      const roType = ui.addRo('类型', '—');
      const roChi = ui.addRo('χ(T = 1.5)', '—');
      const roKey = ui.addRo('特征温度', '—');
      let type = 'para';
      const names = { dia: '抗磁体', para: '正常顺磁体', ferro: '铁磁体（T > T_C）', afm: '反铁磁体' };
      const keys = { dia: '与温度无关', para: '居里定律', ferro: '居里温度 T_C', afm: '尼尔点 T_N' };
      ui.addSeg({ label: '磁性类型', value: type, options: [{ v: 'dia', label: '抗磁' }, { v: 'para', label: '顺磁' }, { v: 'ferro', label: '铁磁' }, { v: 'afm', label: '反铁磁' }], onChange: v => { type = v; draw(); } });
      function draw() {
        const { ctx, W, H } = ui.ctx(); const p = pal(); const acc = p.magnetic;
        const isDia = type === 'dia';
        const ymin = isDia ? -0.05 : 0, ymax = type === 'ferro' ? 4.3 : type === 'para' ? 2.2 : type === 'afm' ? 0.82 : 0.05;
        const ax = axes(ctx, W, H, { xmin: 0, xmax: 3, ymin, ymax, xticks: [0, 0.5, 1, 1.5, 2, 2.5, 3], yticks: niceTicks(ymin, ymax, 5), xlabel: '温度 T（以 T_C 或 T_N 为单位）', ylabel: '磁化率 χ（相对单位）', color: acc, p });
        const { box, X, Y } = ax;
        // transition line
        if (type === 'ferro' || type === 'afm') {
          const xt = X(1);
          ctx.save(); ctx.strokeStyle = p.lineStrong; ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.moveTo(xt, box.y); ctx.lineTo(xt, box.y + box.h); ctx.stroke(); ctx.restore();
          label(ctx, type === 'ferro' ? 'T_C' : 'T_N', xt - 6, box.y + 10, p.ink2, 'right', 'italic 600 11.5px ' + FONT);
        }
        // curve
        const pts = [];
        const t0 = type === 'ferro' ? 1.018 : 0.04;
        for (let i = 0; i <= 260; i++) {
          const T = t0 + (2.96) * i / 260; const c = chiT(type, T);
          if (c == null) continue;
          pts.push([T, Math.min(c, ymax * 1.04)]);
        }
        clipBox(ctx, box, () => {
          // fill
          ctx.save(); ctx.beginPath(); ctx.moveTo(X(pts[0][0]), Y(Math.max(ymin, 0)));
          pts.forEach(q => ctx.lineTo(X(q[0]), Y(q[1])));
          ctx.lineTo(X(pts[pts.length - 1][0]), Y(Math.max(ymin, 0))); ctx.closePath();
          const g = ctx.createLinearGradient(0, box.y, 0, box.y + box.h); g.addColorStop(0, withA(acc, .24)); g.addColorStop(1, withA(acc, .01)); ctx.fillStyle = g; ctx.fill(); ctx.restore();
          polyline(ctx, pts, X, Y, acc, 2.7);
        });
        if (type === 'ferro') {
          ctx.save(); ctx.fillStyle = p.muted; ctx.globalAlpha = .9; ctx.font = '10.5px ' + FONT; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
          ctx.fillText('T < T_C：铁磁态（自发磁化）', box.x + 8, box.y + 8); ctx.restore();
        }
        if (type === 'dia') label(ctx, '恒为很小的负值', X(1.5), Y(-0.02) - 13, p.ink2, 'center', '11px ' + FONT);
        const val = chiT(type, 1.5);
        roType(names[type]); roChi(val >= 0 ? val.toFixed(3) : val.toFixed(4)); roKey(keys[type]);
      }
      ui.onDraw(draw); ui.redraw();
      return () => ui.destroy();
    }
  };

  /* ============================================================
     8 · 光学 · 发光衰减与寿命
     ============================================================ */
  NS.decay = {
    id: 'decay', ch: 4, title: '发光衰减与寿命', subtitle: 'I = I₀e^(−t/τ)：τ 到底量的是什么',
    desc: '激发停止后，发光强度按指数衰减。拖动寿命 τ，看曲线被拉长或压短，以及 1/e 那条水平线。',
    formula: 'I(t)=I_{0}\\,e^{-t/\\tau}\\qquad I(\\tau)=\\frac{I_{0}}{e}\\approx 36.8\\%\\,I_{0}',
    points: ['发光的衰减来自激发态电子各自独立地跃迁回基态：dn = −a n dt，积分得 I = I₀e^{−t/τ}。', 'τ 是发光寿命：强度降到初始值的 1/e（约 36.8%）所需的时间，不是“亮到完全熄灭”的时间。', '半衰期 t₁/₂ = τ ln2 ≈ 0.693τ；经过 3τ 后还剩约 5%。'],
    tries: ['把 τ 从 0.3 ms 拖到 2.5 ms，观察曲线被“拉长”的过程。', '对比竖直虚线的位置：τ 正好对应水平线上的 1/e。', '算一算：τ = 1 ms 时，经过 3 ms 还剩多少？'],
    sec: '4-5',
    spark: (() => { const a = []; for (let i = 0; i < 34; i++) { a.push([i / 33, Math.exp(-(i / 33) * 5 / 1.1)]); } return a; })(),
    mount(root, opts) {
      const ui = base(root, opts);
      const roTau = ui.addRo('发光寿命 τ', '—');
      const roHalf = ui.addRo('半衰期 t₁/₂', '—');
      const roAt = ui.addRo('t = τ 时 I/I₀', '36.8%');
      let tau = 1.0;
      ui.addSlider({ label: '发光寿命 τ', min: 0.2, max: 3, step: 0.05, value: tau, unit: 'ms', fmt: v => v.toFixed(2), onInput: v => { tau = v; draw(); } });
      let P = pal(); let tNow = 0; let last = 0; let raf = 0, running = true;
      const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      function render() {
        const { ctx, W, H } = ui.ctx(); const p = P; const acc = p.optical;
        const ax = axes(ctx, W, H, { xmin: 0, xmax: 5, ymin: 0, ymax: 1.08, xticks: [0, 1, 2, 3, 4, 5], yticks: [0, 0.25, 0.5, 0.75, 1], xlabel: '时间 t / ms', ylabel: '相对发光强度 I / I₀', color: acc, p });
        const { box, X, Y } = ax;
        // 1/e line
        ctx.save(); ctx.strokeStyle = p.lineStrong; ctx.setLineDash([4, 4]); ctx.lineWidth = 1.1; ctx.beginPath(); ctx.moveTo(box.x, Y(Math.exp(-1))); ctx.lineTo(box.x + box.w, Y(Math.exp(-1))); ctx.stroke(); ctx.restore();
        label(ctx, 'I₀/e ≈ 36.8%', box.x + 6, Y(Math.exp(-1)) - 9, p.muted, 'left', '10px ' + FONT);
        // full curve
        const pts = []; for (let i = 0; i <= 200; i++) { const t = 5 * i / 200; pts.push([t, Math.exp(-t / tau)]); }
        // fill up to tNow
        const tt = Math.min(5, tNow);
        const part = []; const m = 120;
        for (let i = 0; i <= m; i++) { const t = tt * i / m; part.push([t, Math.exp(-t / tau)]); }
        ctx.save(); ctx.beginPath(); ctx.moveTo(X(0), Y(0)); part.forEach(q => ctx.lineTo(X(q[0]), Y(q[1]))); ctx.lineTo(X(tt), Y(0)); ctx.closePath();
        const g = ctx.createLinearGradient(0, box.y, 0, box.y + box.h); g.addColorStop(0, withA(acc, .3)); g.addColorStop(1, withA(acc, .03)); ctx.fillStyle = g; ctx.fill(); ctx.restore();
        polyline(ctx, pts, X, Y, withA(acc, .35), 1.6);
        polyline(ctx, pts.filter(q => q[0] <= tt + 1e-6), X, Y, acc, 2.7);
        // τ marker
        const tx = X(Math.min(tau, 5)); const ty = Y(Math.exp(-1));
        ctx.save(); ctx.strokeStyle = withA(acc, .85); ctx.setLineDash([4, 4]); ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(tx, box.y); ctx.lineTo(tx, box.y + box.h); ctx.stroke(); ctx.restore();
        dot(ctx, tx, ty, 4, acc, false);
        label(ctx, 'τ', tx + 6, box.y + 12, acc, 'left', 'italic 600 12px ' + FONT);
        // moving dot
        const iy = Math.exp(-tt / tau);
        dot(ctx, X(tt), Y(iy), 5, p.ink, false);
        ctx.save(); ctx.fillStyle = acc; ctx.beginPath(); ctx.arc(X(tt), Y(iy), 2.8, 0, Math.PI * 2); ctx.fill(); ctx.restore();
        label(ctx, 'I/I₀ = ' + iy.toFixed(3), Math.min(box.x + box.w - 6, X(tt) + 10), Math.max(box.y + 12, Y(iy) - 13), p.ink, X(tt) > box.x + box.w - 100 ? 'right' : 'left', '600 11px ' + FONT);
      }
      function frame(ts) {
        if (!running) return;
        if (!last) last = ts;
        const dt = (ts - last) / 1000; last = ts;
        tNow = (tNow + dt * 1.05) % 5.0;
        render();
        raf = requestAnimationFrame(frame);
      }
      function draw() { P = pal(); roTau(tau.toFixed(2) + ' ms'); roHalf((tau * Math.LN2).toFixed(2) + ' ms'); roAt('36.8%'); render(); }
      ui.onDraw(draw); ui.redraw();
      if (!reduce) { tNow = 0; raf = requestAnimationFrame(frame); } else { tNow = tau; render(); }
      return () => { running = false; cancelAnimationFrame(raf); ui.destroy(); };
    }
  };

  /* ============================================================
     9 · 光学 · 拉曼光谱
     ============================================================ */
  const HC_KB = 1.4387769; // cm·K
  NS.raman = {
    id: 'raman', ch: 4, title: '拉曼光谱：Stokes 与 Anti-Stokes', subtitle: '频移只认分子，强度还要看温度',
    desc: '移动拉曼频移与温度，看斯托克斯线与反斯托克斯线如何对称分布，以及两者强度比怎样被玻尔兹曼分布决定。',
    formula: '\\Delta\\nu=\\left|\\nu_{\\text{inc}}-\\nu_{\\text{scat}}\\right|\\qquad \\frac{I_{\\text{anti}}}{I_{\\text{Stokes}}}=e^{-hc\\Delta\\nu/(k_{B}T)}',
    points: ['瑞利线频率不变（弹性散射）；斯托克斯线频率降低（红移）；反斯托克斯线频率升高（蓝移）。', '拉曼频移 Δν 只与分子振动能级有关，与入射光频率无关，所以拉曼光谱是分子的“指纹”。', '反斯托克斯过程要求分子起初就处于振动激发态，这类分子数由玻尔兹曼分布决定，所以反斯托克斯线总是更弱。'],
    tries: ['固定 T = 300 K，把 Δν 从 400 拖到 3000 cm⁻¹：反斯托克斯线还看得见吗？', '固定 Δν = 800 cm⁻¹，把 T 从 200 K 升到 800 K：强度比怎样变化？', '观察两条拉曼线始终关于瑞利线对称，间隔就是 Δν。'],
    sec: '4-12',
    spark: (() => { const a = []; const r = Math.exp(-HC_KB * 1000 / 300); for (let i = 0; i < 44; i++) { const x = (i / 43) * 2 - 1; let y = 0; const pk = (c) => 1 / (1 + Math.pow((x - c) / 0.035, 2)); y += pk(-0.42) + pk(0.42) * r; if (Math.abs(x) < 0.06) y = Math.max(y, 0.92 * (1 - Math.abs(x) / 0.06)); a.push([i / 43, Math.min(1, y)]); } return a; })(),
    mount(root, opts) {
      const ui = base(root, opts);
      const roD = ui.addRo('拉曼频移 Δν', '—');
      const roR = ui.addRo('I_反 / I_斯', '—');
      let dnu = 1000, T = 300;
      ui.addSlider({ label: '拉曼频移 Δν', min: 200, max: 4000, step: 50, value: dnu, unit: 'cm⁻¹', fmt: v => String(Math.round(v)), onInput: v => { dnu = v; draw(); } });
      ui.addSlider({ label: '温度 T', min: 100, max: 800, step: 10, value: T, unit: 'K', fmt: v => String(Math.round(v)), onInput: v => { T = v; draw(); } });
      function draw() {
        const { ctx, W, H } = ui.ctx(); const p = pal(); const acc = p.optical; const st = p.optical; const as = p.electric;
        const ax = axes(ctx, W, H, { xmin: -4500, xmax: 4500, ymin: 0, ymax: 1.12, xticks: [-4000, -2000, 0, 2000, 4000], yticks: [0, 0.25, 0.5, 0.75, 1], xlabel: '频移（相对入射光） / cm⁻¹　← 斯托克斯（红移）　　反斯托克斯（蓝移）→', ylabel: '相对强度', color: acc, p, pad: { l: 58, r: 18, t: 26, b: 44 } });
        const { box, X, Y } = ax;
        ctx.save(); ctx.strokeStyle = p.lineStrong; ctx.lineWidth = 1.1; ctx.beginPath(); ctx.moveTo(box.x, box.y + box.h); ctx.lineTo(box.x + box.w, box.y + box.h); ctx.stroke(); ctx.restore();
        const ratio = Math.exp(-HC_KB * dnu / T);
        // gaussian peaks
        const peak = (cx, h, sig) => { const arr = []; for (let x = -4500; x <= 4500; x += 30) { const v = h * Math.exp(-Math.pow((x - cx) / sig, 2) / 2); arr.push([x, v]); } return arr; };
        // guide lines
        [-dnu, dnu].forEach(v => { if (Math.abs(v) > 4400) return; const xx = X(v); ctx.save(); ctx.strokeStyle = p.line; ctx.setLineDash([2, 4]); ctx.beginPath(); ctx.moveTo(xx, box.y); ctx.lineTo(xx, box.y + box.h); ctx.stroke(); ctx.restore(); });
        // Rayleigh clipped
        const ray = peak(0, 1.25, 55);
        ctx.save(); ctx.beginPath(); ray.forEach((q, i) => { const xx = X(q[0]), yy = Y(Math.min(1.08, q[1])); i ? ctx.lineTo(xx, yy) : ctx.moveTo(xx, yy); });
        ctx.lineTo(X(225), box.y); ctx.lineTo(X(-225), box.y); ctx.closePath(); ctx.fillStyle = withA(p.muted, .35); ctx.fill();
        ctx.strokeStyle = withA(p.ink2, .7); ctx.lineWidth = 1.4; ctx.stroke(); ctx.restore();
        label(ctx, '瑞利线（强约 10⁶ 倍，已截断）', X(0) + 12, box.y + 12, p.ink2, 'left', '10px ' + FONT);
        // Raman peaks
        const sw = Math.max(52, Math.min(95, 6000 / (dnu + 400) + 42));
        const sigL = peak(-dnu, 1.0, sw);
        ctx.save(); ctx.beginPath(); sigL.forEach((q, i) => { const xx = X(q[0]), yy = Y(q[1]); i ? ctx.lineTo(xx, yy) : ctx.moveTo(xx, yy); });
        ctx.lineTo(X(-dnu + sw * 2.4), Y(0)); ctx.lineTo(X(-dnu - sw * 2.4), Y(0)); ctx.closePath();
        ctx.fillStyle = withA(st, .22); ctx.fill(); ctx.strokeStyle = st; ctx.lineWidth = 2.2; ctx.stroke(); ctx.restore();
        const dispR = Math.max(ratio, 0.004); // keep the marker visible; numeric ratio shown in readout
        const sigR = peak(dnu, dispR, sw);
        ctx.save(); ctx.beginPath(); sigR.forEach((q, i) => { const xx = X(q[0]), yy = Y(q[1]); i ? ctx.lineTo(xx, yy) : ctx.moveTo(xx, yy); });
        ctx.lineTo(X(dnu + sw * 2.4), Y(0)); ctx.lineTo(X(dnu - sw * 2.4), Y(0)); ctx.closePath();
        ctx.fillStyle = withA(as, .2); ctx.fill(); ctx.strokeStyle = as; ctx.lineWidth = 2.2; ctx.stroke(); ctx.restore();
        // labels / dots
        dot(ctx, X(-dnu), Y(1), 4.2, st, true);
        dot(ctx, X(dnu), Y(dispR), 3.6 + (ratio > 0.08 ? 1 : 0), as, true);
        const leftX = X(-dnu);
        label(ctx, '斯托克斯', leftX, Y(1) - 13, p.ink, 'center', '600 11.5px ' + FONT);
        label(ctx, 'ν₀ − Δν', leftX, Y(1) - 27, p.muted, 'center', '10.5px ' + FONT);
        const rightX = X(dnu);
        const ry = Math.max(box.y + 32, Y(dispR) - 14);
        label(ctx, '反斯托克斯', rightX, ry, p.ink, rightX > box.x + box.w - 70 ? 'right' : 'center', '600 11.5px ' + FONT);
        label(ctx, 'ν₀ + Δν', rightX, ry + 14 < Y(dispR) - 2 ? ry + 14 : ry + 14, p.muted, rightX > box.x + box.w - 70 ? 'right' : 'center', '10.5px ' + FONT);
        // Δν bracket between peaks
        const by = box.y + 22;
        ctx.save(); ctx.strokeStyle = withA(p.muted, .6); ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(X(-dnu), by); ctx.lineTo(X(dnu), by); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(X(-dnu), by); ctx.lineTo(X(-dnu) + 5, by - 3); ctx.lineTo(X(-dnu) + 5, by + 3); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(X(dnu), by); ctx.lineTo(X(dnu) - 5, by - 3); ctx.lineTo(X(dnu) - 5, by + 3); ctx.stroke(); ctx.restore();
        roD(dnu + ' cm⁻¹');
        roR(ratio < 0.001 ? '< 0.001' : ratio.toFixed(4));
      }
      ui.onDraw(draw); ui.redraw();
      return () => ui.destroy();
    }
  };

  /* ============================================================
     小型 DNA：供首页“四象”晶格动画使用的模式文案
     ============================================================ */
  NS.__heroCopy = {
    thermal: { glyph: '热', title: '热', color: '#ff8a4c', text: '温度升高，原子在平衡位置附近振动加剧。热容、热膨胀、热导率，都从这场永不停歇的振动里长出来。' },
    electric: { glyph: '电', title: '电', color: '#4cc3ff', text: '电场一加，电子逆着电场方向定向漂移，碰撞与散射决定电导率；能带则决定了它是金属、半导体还是绝缘体。' },
    magnetic: { glyph: '磁', title: '磁', color: '#b58cff', text: '原子磁矩原本杂乱无章，外磁场一来，磁畴转向、壁移，磁化强度沿着一条有记忆的回线往上爬。' },
    optical: { glyph: '光', title: '光', color: '#ffd166', text: '光波掠过晶格，束缚电子跟着做受迫振动，再向四周发出新的光——频散、吸收、发光与散射都在这里发生。' }
  };
})();
