/* ============================================================
   四象 · 3D 微观剧场（8 个实时三维物理实验）
   挂在 window.MPP_SIMS 上，复用全站卡片、详情页、搜索与学习记录。
   ============================================================ */
(function () {
  'use strict';
  const CH_ACC = { 1: '#e86a33', 2: '#2884c7', 3: '#6d5bd0', 4: '#d5961e' };
  const CH_HEX3D = { 1: '#ff8a4c', 2: '#4cc3ff', 3: '#9d8cff', 4: '#ffd166' };

  function vAdd(a, b) { return [a[0] + b[0], a[1] + b[1], a[2] + b[2]]; }
  function vSub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
  function vScale(a, s) { return [a[0] * s, a[1] * s, a[2] * s]; }
  function vNorm(a) { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }
  function vDot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function boxLines(x0, x1, y0, y1, z0, z1, c, alpha) {
    const p = [[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]];
    const edges = [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]];
    return edges.map(e => ({ a: p[e[0]], b: p[e[1]], c, alpha: alpha == null ? 0.4 : alpha }));
  }
  function ringLines(center, normal, r, segN, c, alpha) {
    const n = vNorm(normal);
    let u = Math.abs(n[1]) < 0.9 ? vNorm([ -n[2], 0, n[0] ]) : vNorm([1, 0, 0]);
    if (Math.hypot(u[0] * n[0] + u[1] * n[1] + u[2] * n[2]) > 0.01) u = vNorm([0, n[2], -n[1]]);
    const v = vNorm([n[1] * u[2] - n[2] * u[1], n[2] * u[0] - n[0] * u[2], n[0] * u[1] - n[1] * u[0]]);
    const out = [];
    for (let i = 0; i < segN; i++) {
      const a0 = i / segN * Math.PI * 2, a1 = (i + 1) / segN * Math.PI * 2;
      const p0 = vAdd(center, vAdd(vScale(u, Math.cos(a0) * r), vScale(v, Math.sin(a0) * r)));
      const p1 = vAdd(center, vAdd(vScale(u, Math.cos(a1) * r), vScale(v, Math.sin(a1) * r)));
      out.push({ a: p0, b: p1, c, alpha: alpha == null ? 0.6 : alpha });
    }
    return out;
  }

  /* 2D 迷你示意图（不占用 WebGL 上下文） */
  function makeSpark(draw) {
    return function (cv, t) {
      const ctx = cv.getContext('2d');
      const w = cv.width || 260, h = cv.height || 120;
      ctx.clearRect(0, 0, w, h);
      ctx.save(); ctx.translate(w / 2, h / 2);
      draw(ctx, t || 0, w, h);
      ctx.restore();
    };
  }
  function proj2(x, y, z, yaw, pitch) {
    const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
    const x1 = x * cy + z * sy, z1 = -x * sy + z * cy;
    const y2 = y * cp - z1 * sp, z2 = y * sp + z1 * cp;
    const f = 150 / (150 + z2 * 14);
    return [x1 * 14 * f, -y2 * 14 * f];
  }

  /* 统一 3D 模型外框 */
  function mountShell(root, sim, opts, modelFactory) {
    opts = opts || {};
    if (!window.MPP_3D) {
      root.innerHTML = '<p style="padding:20px">3D 引擎未加载，请刷新页面。</p>';
      return function () {};
    }
    const acc = CH_ACC[sim.ch] || '#e86a33';
    const wrap = document.createElement('div');
    wrap.className = 'sim-wrap s3d-wrap' + (opts.compact ? ' s3d-compact' : '');
    wrap.style.setProperty('--acc', acc);
    wrap.innerHTML = `
      <div class="s3d-instrument">
        <div class="s3d-display">
          <div class="s3d-display-head">
            <span class="s3d-display-title"></span>
            <span class="s3d-mode" data-role="modeTag">自由观察</span>
          </div>
          <div class="sim-stage s3d-host-stage">
            <div class="s3d-mount"></div>
            <div class="s3d-banner" data-role="banner" hidden></div>
          </div>
          <div class="s3d-transport">
            <div class="s3d-views" role="group" aria-label="固定视角"></div>
            <div class="s3d-time" role="group" aria-label="模拟时间">
              <button type="button" data-time="pause" aria-pressed="false">Ⅱ 暂停</button>
              <button type="button" data-time="step" disabled title="暂停后推进 1/30 秒">▸| 单步</button>
            </div>
          </div>
          <div class="sim-readouts s3d-ros" aria-label="实时读数"></div>
        </div>
        <section class="s3d-console" aria-label="实验控制台">
          <h2>实验控制台</h2>
          <div class="s3d-actionbar"></div>
          <div class="sim-controls s3d-controls"></div>
        </section>
      </div>`;
    root.appendChild(wrap);
    wrap.querySelector('.s3d-display-title').textContent = sim.title.replace(/^3D /, '');

    const stageEl = wrap.querySelector('.sim-stage');
    const mountEl = wrap.querySelector('.s3d-mount');
    const rosEl = wrap.querySelector('.s3d-ros');
    const actEl = wrap.querySelector('.s3d-actionbar');
    const ctlEl = wrap.querySelector('.s3d-controls');
    const bannerEl = wrap.querySelector('[data-role="banner"]');
    const modeTagEl = wrap.querySelector('[data-role="modeTag"]');

    let vp = null;
    const api = {
      sim, root, wrap, stageEl, state: {},
      paused: false,
      vp: () => vp,
      setModeTag(t) { modeTagEl.textContent = t || '拖拽探索'; },
      banner(text) {
        if (!text) { bannerEl.hidden = true; bannerEl.textContent = ''; return; }
        bannerEl.hidden = false; bannerEl.textContent = text;
      },
      ro(labelText, val, unit) {
        const d = document.createElement('div'); d.className = 'ro';
        d.innerHTML = `<div class="ro-l">${labelText}</div><div class="ro-v"><span></span> <small></small></div>`;
        rosEl.appendChild(d);
        const vs = d.querySelector('span'), us = d.querySelector('small');
        vs.textContent = val == null ? '—' : val; us.textContent = unit || '';
        return function (v, u) {
          if (vs.textContent !== String(v)) vs.textContent = v;
          if (u !== undefined && us.textContent !== u) us.textContent = u;
        };
      },
      slider(o) {
        const box = document.createElement('div'); box.className = 's3d-slider';
        const top = document.createElement('div'); top.className = 's3d-slider-top';
        const lb = document.createElement('span'); lb.textContent = o.label;
        const val = document.createElement('b');
        top.appendChild(lb); top.appendChild(val);
        const input = document.createElement('input'); input.type = 'range';
        input.min = o.min; input.max = o.max; input.step = o.step; input.value = o.value;
        input.setAttribute('aria-label', o.label);
        box.appendChild(top); box.appendChild(input);
        ctlEl.appendChild(box);
        let cur = Number(o.value);
        const renderVal = () => {
          val.textContent = o.fmt ? o.fmt(cur) : cur + (o.unit || '');
          input.style.setProperty('--p', (100 * (cur - o.min) / (o.max - o.min)) + '%');
        };
        input.addEventListener('input', () => {
          cur = parseFloat(input.value); renderVal();
          if (o.onInput) o.onInput(cur, 'user');
          if (vp?.isPaused()) vp.renderOnce();
        });
        renderVal();
        return {
          set(v, fire) {
            cur = Number(v); input.value = cur; renderVal();
            if (fire !== false && o.onInput) o.onInput(cur, 'api');
          },
          get() { return cur; }
        };
      },
      seg(labelText, items, initial, onPick) {
        const row = document.createElement('div'); row.className = 's3d-seg-row';
        if (labelText) { const l = document.createElement('span'); l.className = 's3d-seg-label'; l.textContent = labelText; row.appendChild(l); }
        const group = document.createElement('div'); group.className = 's3d-seg';
        const btns = items.map(it => {
          const b = document.createElement('button'); b.type = 'button'; b.textContent = it.label;
          if (it.v === initial) b.classList.add('on');
          b.setAttribute('aria-pressed', String(it.v === initial));
          b.addEventListener('click', () => {
            setActive(it.v); onPick(it.v);
            if (vp?.isPaused()) vp.renderOnce();
          });
          group.appendChild(b); return { b, v: it.v };
        });
        row.appendChild(group); ctlEl.appendChild(row);
        function setActive(v) {
          btns.forEach(({b, v: key}) => {
            b.classList.toggle('on', key === v);
            b.setAttribute('aria-pressed', String(key === v));
          });
        }
        return { set: setActive };
      },
      action(labelText, cb, kind) {
        const b = document.createElement('button'); b.type = 'button';
        b.className = 's3d-act' + (kind ? ' ' + kind : '');
        b.textContent = labelText;
        const handle = { el: b, text(t) { b.textContent = t; }, active(v) { b.classList.toggle('active', !!v); } };
        b.addEventListener('click', () => {
          cb(handle);
          if (vp?.isPaused()) vp.renderOnce();
        });
        actEl.appendChild(b);
        return handle;
      },
    };
    const model = modelFactory(api);
    vp = window.MPP_3D.createViewport(mountEl, {
      instrument: true,
      theaterEl: wrap,
      hint: '拖拽旋转 · 点选视口后滚轮缩放',
      target: model.target,
      dist: model.dist || 8.5, minDist: model.minDist || 4.5, maxDist: model.maxDist || 20,
      yaw: model.yaw == null ? 0.62 : model.yaw, pitch: model.pitch == null ? 0.38 : model.pitch,
      autoRotate: false,
      autoSpeed: model.autoSpeed || 0.12,
      onPick: model.pick,
      onFrame(dt, t, cam) {
        return model.frame(dt, t, cam) || { atoms: [], lines: [] };
      },
      onOverlay(ctx, w, h, project, cam, t) {
        if (model.overlay) model.overlay(ctx, w, h, project, cam, t);
      }
    });

    const views = wrap.querySelector('.s3d-views');
    const presets = model.views || [
      { label: '正视', yaw: 0, pitch: 0 },
      { label: '俯视', yaw: 0, pitch: 1.38 }
    ];
    for (const view of [{ label: '初始视角' }, ...presets]) {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = view.label;
      b.addEventListener('click', () => {
        vp.setView(view.yaw == null ? null : view);
        if (vp.isPaused()) vp.renderOnce();
      });
      views.appendChild(b);
    }

    const pause = wrap.querySelector('[data-time="pause"]');
    const step = wrap.querySelector('[data-time="step"]');
    pause.addEventListener('click', () => {
      api.paused = !api.paused;
      vp.setPaused(api.paused);
      pause.textContent = api.paused ? '▶ 继续' : 'Ⅱ 暂停';
      pause.setAttribute('aria-pressed', String(api.paused));
      step.disabled = !api.paused;
    });
    step.addEventListener('click', () => vp.step());

    // 保证首帧立即绘制，不等 rAF
    vp.renderOnce();
    return function () { vp.destroy(); };
  };

  /* 通用绘图小工具 */
  function panel(ctx, x, y, w, h, title, sub) {
    ctx.save();
    ctx.fillStyle = 'rgba(8,16,28,.82)';
    ctx.strokeStyle = 'rgba(255,255,255,.14)'; ctx.lineWidth = 1;
    ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(x, y, w, h, 11); else ctx.rect(x, y, w, h, 11); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.rect(x + 4, y + 2, w - 8, h - 4); ctx.clip();
    ctx.fillStyle = 'rgba(235,244,255,.94)'; ctx.font = '600 11px "Noto Sans SC","Microsoft YaHei",sans-serif';
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    ctx.fillText(title, x + 10, y + 18);
    if (sub) { ctx.fillStyle = 'rgba(190,210,230,.72)'; ctx.font = '9.5px "Noto Sans SC","Microsoft YaHei",sans-serif'; ctx.fillText(sub, x + 10, y + h - 7); }
    ctx.restore();
  }
  function plotLine(ctx, pts, color, width, dash) {
    if (!pts || pts.length < 2) return;
    ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = width || 1.8;
    if (dash) ctx.setLineDash(dash);
    ctx.beginPath(); pts.forEach((p, i) => { if (!p) return; if (i === 0) ctx.moveTo(p[0], p[1]); else ctx.lineTo(p[0], p[1]); });
    ctx.stroke(); ctx.restore();
  }

  function nmToHex(nm) {
    nm = clamp(nm, 380, 750);
    let r = 0, g = 0, b = 0;
    if (nm < 440) { r = -(nm - 440) / 60; b = 1; }
    else if (nm < 490) { g = (nm - 440) / 50; b = 1; }
    else if (nm < 510) { g = 1; b = -(nm - 510) / 20; }
    else if (nm < 580) { r = (nm - 510) / 70; g = 1; }
    else if (nm < 645) { r = 1; g = -(nm - 645) / 65; }
    else { r = 1; }
    const f = nm < 420 ? 0.35 + 0.65 * (nm - 380) / 40 : nm > 700 ? 0.4 + 0.6 * (750 - nm) / 50 : 1;
    return `rgb(${Math.round(r * 255 * f)},${Math.round(g * 255 * f)},${Math.round(b * 255 * f)})`;
  }

  /* ============================================================
     1. lattice3d · 3D 非谐晶格与热膨胀（热 1-12）
     ============================================================ */
  const lattice3D = {
    id: 'lattice3d', ch: 1, is3D: true,
    title: '3D 非谐晶格 · 热膨胀与声子脉冲',
    subtitle: '为什么原子振得更厉害，材料就会变长？对称简谐势偏偏不膨胀',
    desc: '三维晶格实时振动与莫尔势势能面数值积分。切到「简谐对称」，平均位置永不偏移；提高温度或打开非谐不对称势，原子向右缓坡偏移，晶格整体热膨胀。还能发射一枚纵向声子波包看它穿过晶体。',
    formula: '\\alpha_L=\\frac{1}{L}\\frac{dL}{dT}\\quad\\alpha_V=3\\alpha_L',
    points: [
      '简谐势能 $U(r)=\\frac{1}{2}kr^2$ 左右对称：温度升高只加大振幅，$\\langle r\\rangle=r_0$，不产生热膨胀。',
      '非谐势左陡右缓：高能级下向大 $r$ 侧偏离更多，平均原子间距 $\\langle r\\rangle>r_0$，宏观表现为 $\\Delta L/L_0=\\alpha_L\\Delta T$。',
      '各向同性晶体 $\\alpha_V=3\\alpha_L$，声子脉冲本质是晶格振动的集体传播（格波）。'
    ],
    tries: ['先把非谐程度拉到 0%，升高温：振幅变大但底框尺寸纹丝不动', '非谐程度调回 100%，点「炽热 1200 K」看左下势能曲线的平均位置右移', '点「激发声子脉冲」，沿压缩波前沿原子局部变密、变亮'],
    sec: '1-12',
    spark: makeSpark((ctx, t) => {
      const pts = [];
      for (let i = -2; i <= 2; i++) for (let j = -1; j <= 1; j++) for (let k = -1; k <= 1; k++) {
        const y = j + Math.sin(t * 4 + i + k) * 0.22, x = i + Math.cos(t * 5 + j) * 0.2;
        pts.push(proj2(x, y, k * 1.2, t * 0.7, 0.35).concat(0));
      }
      ctx.fillStyle = '#f47a3c';
      for (const p of pts) { ctx.beginPath(); ctx.arc(p[0], p[1], 3.4, 0, 6.28); ctx.fill(); }
    }),
    mount(root, opts) {
      return mountShell(root, lattice3D, opts, api => {
        const NX = 5, NY = 4, NZ = 4, a0 = 0.92;
        const base = [];
        for (let ix = 0; ix < NX; ix++) for (let iy = 0; iy < NY; iy++) for (let iz = 0; iz < NZ; iz++) {
          base.push([(ix - (NX - 1) / 2) * a0, (iy - (NY - 1) / 2) * a0, (iz - (NZ - 1) / 2) * a0]);
        }
        const bonds = [];
        for (let i = 0; i < base.length; i++) for (let j = i + 1; j < base.length; j++) {
          const d = vSub(base[i], base[j]);
          if (Math.abs(d[0]) + Math.abs(d[1]) + Math.abs(d[2]) < 1e-6) continue;
          const nDiff = (Math.abs(d[0]) > 0.1 ? 1 : 0) + (Math.abs(d[1]) > 0.1 ? 1 : 0) + (Math.abs(d[2]) > 0.1 ? 1 : 0);
          if (nDiff === 1) bonds.push([i, j]);
        }
        // 每原子的相位
        const ph = base.map((_, i) => [Math.sin(i * 12.9898) * 43758.5453 % 6.28, Math.sin(i * 78.233) * 12345.67 % 6.28, Math.cos(i * 39.425) * 24634.6 % 6.28]);
        const S = { T: 300, anh: 1, mode: 'free', pulseX: -99, time: 0, meanCacheT: -1, meanCacheA: -1, shift: 0, sig: 0 };
        function morseStats(T, anh) {
          if (Math.abs(S.meanCacheT - T) < 0.5 && Math.abs(S.meanCacheA - anh) < 0.005) return;
          S.meanCacheT = T; S.meanCacheA = anh;
          const D = 0.62, b = 2.1, k = 2 * D * b * b, kT = 0.035 + (T / 300) * 0.052;
          let Z = 0, mx = 0, mx2 = 0;
          const N = 500, xmin = -0.32, xmax = 0.95, dx = (xmax - xmin) / N;
          for (let i = 0; i <= N; i++) {
            const x = xmin + i * dx;
            const uH = D * b * b * x * x, uM = D * Math.pow(1 - Math.exp(-b * x), 2);
            const U = (1 - anh) * uH + anh * uM;
            const w = Math.exp(-U / kT) * (i === 0 || i === N ? 0.5 : 1);
            Z += w; mx += w * x; mx2 += w * x * x;
          }
          const mean = mx / Z, v = Math.max(1e-5, mx2 / Z - mean * mean);
          S.shift = mean; S.sig = Math.sqrt(v);
        }
        morseStats(S.T, S.anh);

        const rT = api.ro('晶格温度', '300', 'K');
        const rElong = api.ro('平均间距偏移 ⟨r⟩−r₀', '+0.0', '×10⁻³a');
        const rSig = api.ro('热振动幅度 σ', '0.0', '×10⁻³a');
        const rState = api.ro('当前模式', '自由热振动', '');

        function updReadouts() {
          rT(Math.round(S.T), 'K');
          rElong(((S.shift * 3.2) * 1000).toFixed(1), '×10⁻³a');
          rSig((S.sig * 3.2 * 1000).toFixed(0), '×10⁻³a');
          rState(S.mode === 'pulse' ? '声子脉冲传播中' : S.mode === 'plane' ? '声子平面行波' : '自由热振动', '');
        }
        const sT = api.slider({
          label: '温度 T', min: 50, max: 1200, step: 10, value: S.T,
          fmt: v => Math.round(v) + ' K',
          onInput(v) { S.T = v; morseStats(S.T, S.anh); updReadouts(); }
        });
        api.slider({
          label: '非谐势不对称程度（0% = 简谐对称势）', min: 0, max: 1, step: 0.01, value: S.anh,
          fmt: v => Math.round(v * 100) + '%',
          onInput(v) { S.anh = v; morseStats(S.T, S.anh); updReadouts(); }
        });
        api.seg('振动激发', [{ v: 'free', label: '自由热振动' }, { v: 'plane', label: '声子行波' }, { v: 'pulse', label: '声子波包' }], 'free', v => {
          S.mode = v;
          if (v === 'pulse') S.pulseX = -3.2;
          api.setModeTag(v === 'pulse' ? '声子脉冲激发' : '拖拽旋转晶格');
          updReadouts();
        });
        api.action('⚡ 激发声子脉冲', () => { S.mode = 'pulse'; S.pulseX = -3.2; updReadouts(); }, 'primary');
        api.action('低温 100 K', () => sT.set(100));
        api.action('室温 300 K', () => sT.set(300));
        api.action('炽热 1200 K', () => sT.set(1200));
        updReadouts();

        return {
          dist: 9.2, yaw: 0.68, pitch: 0.38, autoSpeed: 0.12,
          frame(dt) {
            S.time += dt;
            morseStats(S.T, S.anh);
            const expScale = 1 + S.shift * 3.2; // 位移放大以便肉眼观察
            const vib = Math.min(0.28, 0.04 + S.sig * 1.15);
            if (S.mode === 'pulse') {
              S.pulseX += dt * 2.2;
              if (S.pulseX > 4.0) S.pulseX = -3.4;
            }
            const positions = base.map((b, i) => {
              const x0 = b[0] * expScale;
              const th = ph[i];
              let px = x0 + Math.sin(S.time * 13 + th[0]) * vib;
              let py = b[1] * expScale + Math.cos(S.time * 15.3 + th[1]) * vib;
              let pz = b[2] * expScale + Math.sin(S.time * 14.1 + th[2]) * vib;
              let glow = 0;
              if (S.mode === 'plane') {
                const w = Math.sin(S.time * 7 - x0 * 2.6);
                px += w * 0.22; glow = Math.max(0, w) * 0.5;
              } else if (S.mode === 'pulse') {
                const dx = (x0 - S.pulseX) / 0.48;
                const env = Math.exp(-dx * dx);
                px += env * 0.28 * Math.cos(dx * 2.5);
                glow = env * 0.85;
              }
              return [px, py, pz, glow];
            });
            const atoms = positions.map(p => {
              const heat = clamp((S.T - 50) / 1150, 0, 1);
              return { p: [p[0], p[1], p[2]], r: 0.19, c: window.MPP_3D.mixHex('#6ec8ff', '#ff7a3d', clamp(heat * 0.75 + p[3] * 0.45, 0, 1)), glow: p[3] + heat * 0.22 };
            });
            const lines = bonds.map(b => {
              const a = positions[b[0]], c = positions[b[1]];
              return { a: [a[0], a[1], a[2]], b: [c[0], c[1], c[2]], c: '#9ec5e8', alpha: 0.28 };
            });
            // 参考原始尺寸 L0 外框（金色虚线框）
            const hx = (NX - 1) * a0 / 2, hy = (NY - 1) * a0 / 2, hz = (NZ - 1) * a0 / 2;
            for (const l of boxLines(-hx, hx, -hy, hy, -hz, hz, '#ffd166', 0.36)) lines.push(l);
            return { atoms, lines };
          },
          overlay(ctx, w, h, project) {
            // 标出 L0 与 L(T)
            const hx = (NX - 1) * a0 / 2, expScale = 1 + S.shift * 3.2, Lx = hx * expScale;
            const p0 = project([-Lx, -(1) * a0 - 0.45, (1.5) * a0]), p1 = project([Lx, -(1) * a0 - 0.45, (1.5) * a0]);
            if (p0 && p1) {
              window.MPP_3D.arrow2D(ctx, p0, p1, '#ffd166', 1.8, 0.95);
              window.MPP_3D.arrow2D(ctx, p1, p0, '#ffd166', 1.8, 0.95);
              const mid = [(p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2 + 14];
              window.MPP_3D.label(ctx, mid[0], mid[1], `L(T) = ${expScale.toFixed(3)} L₀`, '#ffe08a', 'center', 11);
            }
            const ref = project([hx, (NY - 1) * a0 * expScale * 0.5 + 0.28, -(NZ - 1) * a0 * 0.5]);
            if (ref) window.MPP_3D.label(ctx, ref[0], ref[1], '金框 = 平衡尺寸 L₀', 'rgba(255,225,140,.85)', 'left', 10);

            // 左下：势能曲线 U(r) 与平均位置 <r>
            const pw = Math.min(248, w * 0.42), ph = 142, px = 12, py = h - ph - 12;
            panel(ctx, px, py, pw, ph, '势能曲线 U(r) 与平均位置 ⟨r⟩', S.anh < 0.05 ? '简谐对称：⟨r⟩ = r₀，不热膨胀' : '左陡右缓：平均位置向大 r 侧移动');
            const gx0 = px + 24, gx1 = px + pw - 18, gy0 = py + 38, gy1 = py + ph - 30;
            ctx.save();
            ctx.strokeStyle = 'rgba(255,255,255,.2)'; ctx.lineWidth = 1;
            ctx.beginPath(); ctx.moveTo(gx0, gy1); ctx.lineTo(gx1, gy1); ctx.moveTo(gx0, gy1); ctx.lineTo(gx0, gy0); ctx.stroke();
            ctx.strokeStyle = 'rgba(255,255,255,.42)'; ctx.setLineDash([3, 3]);
            ctx.beginPath(); ctx.moveTo((gx0 + gx1) / 2, gy1); ctx.lineTo((gx0 + gx1) / 2, gy0 + 6); ctx.stroke(); ctx.setLineDash([]);
            const toX = r => gx0 + ((r + 0.28) / 0.88) * (gx1 - gx0);
            const toY = u => gy1 - (u / 1.6) * (gy1 - gy0);
            const curve = [];
            for (let i = 0; i <= 70; i++) {
              const r = -0.25 + i / 70 * 0.8;
              const D = 0.62, b = 2.1;
              const uM = D * Math.pow(1 - Math.exp(-b * r), 2);
              const uH = D * b * b * r * r;
              curve.push([toX(r), toY(Math.min(1.55, S.anh * uM + (1 - S.anh) * uH))]);
            }
            plotLine(ctx, curve, '#ff9b54', 2.2);
            // 简谐虚线对照
            const hcurve = [];
            for (let i = 0; i <= 60; i++) { const r = -0.25 + i / 60 * 0.7; hcurve.push([toX(r), toY(Math.min(1.55, 0.62 * 2.1 * 2.1 * r * r))]); }
            plotLine(ctx, hcurve, 'rgba(150,205,255,.45)', 1.2, [3, 3]);
            // 能量横线
            const kT = 0.035 + (S.T / 300) * 0.052;
            const ey = toY(kT * 2.1);
            ctx.strokeStyle = 'rgba(110,200,255,.55)'; ctx.beginPath(); ctx.moveTo(gx0, ey); ctx.lineTo(gx1, ey); ctx.stroke();
            // 平均位置竖线
            const mx = toX(S.shift * 0.72);
            ctx.strokeStyle = '#ffe08a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(mx, gy1); ctx.lineTo(mx, ey - 4); ctx.stroke();
            ctx.fillStyle = '#ffe08a'; ctx.beginPath(); ctx.arc(mx, ey - 5, 4, 0, 6.28); ctx.fill();
            ctx.fillStyle = '#ffe08a'; ctx.font = '10px sans-serif'; ctx.textAlign = 'left'; ctx.fillText('⟨r⟩', mx + 5, ey - 4);
            ctx.restore();
          }
        };
      });
    }
  };

  /* ============================================================
     2. flash3d · 激光闪射法测 3D 热扩散率（热 1-7）
     ============================================================ */
  const flash3D = {
    id: 'flash3d', ch: 1, is3D: true,
    title: '3D 激光闪射 · 热扩散率穿透实验',
    subtitle: '一束激光打在薄片正面，热量多久穿透到背面？',
    desc: '按激光闪射法原理在三维体网格上数值求解热传导方程：激光脉冲瞬间加热薄片正面中心，温度扰动以热扩散率 a = λ/(ρcₚ) 向四周和背面扩散。由背面温升曲线实测半升温时间 t₅₀，并反算 a 与设定值互相验证。',
    formula: 'a=\\frac{\\lambda}{\\rho c_p}\\quad q=-\\lambda\\frac{dT}{dx}',
    points: [
      '热导率 λ 描述稳态导热能力；热扩散率 $a=\\lambda/(\\rho c_p)$ 描述非稳态温度扰动传播的快慢。',
      '试样两端近似绝热，背面温升最终会趋于平衡值；半升温时间 $t_{50}$ 只由几何尺寸与 $a$ 决定。',
      '非接触测量排除接触热阻：正面激光加热、背面红外探头记录温升，适合薄而脆的陶瓷或涂层试样。'
    ],
    tries: ['对比「铜」与「气凝胶/陶瓷」预设：脉冲刚打完时，铜的内部热斑几乎同时散开，陶瓷热点又深又窄', '把试样厚度拉大 2 倍，看背面温升曲线达到一半所需的时间约变成 4 倍', '点「发射激光脉冲」后仔细观察贯穿试样的热流箭头方向：永远从高温指向低温'],
    sec: '1-7',
    spark: makeSpark((ctx, t) => {
      for (let i = 0; i < 18; i++) for (let j = 0; j < 8; j++) {
        const u = (i / 17 - (t * 0.35 % 1)) * 3;
        const k = clamp(1 - Math.abs(u) * 0.5 - Math.abs(j - 3.5) * 0.08, 0, 1);
        const p = proj2(i * 0.28 - 2.5, (j - 3.5) * 0.45, Math.sin(i) * 0.4, t * 0.5, 0.4);
        ctx.fillStyle = window.MPP_3D.mixHex('#2d7ff0', '#ff4d2e', k);
        ctx.beginPath(); ctx.arc(p[0], p[1], 3.3, 0, 6.28); ctx.fill();
      }
    }),
    mount(root, opts) {
      return mountShell(root, flash3D, opts, api => {
        const NX = 24, NY = 9, NZ = 9;
        const count = NX * NY * NZ;
        const field = new Float32Array(count), next = new Float32Array(count);
        const idx = (i, j, k) => (i * NY + j) * NZ + k;
        const height = 0.94, width = 1.10;
        const laserHead = [-3.52, 0, 0], sensorHead = [3.48, 0, 0];
        const S = { a: 117, L: 3, layer: 11, section: 'long', time: 0, t50: 0,
          rise: 0, eq: 0, age: 0, done: false, history: [] };
        const parkerTime = () => 138.8 * S.L * S.L / S.a;
        const heatStops = [[0, '#122956'], [0.025, '#244b8a'], [0.065, '#267ca1'],
          [0.15, '#37b1b0'], [0.30, '#f7b65c'], [0.59, '#fb7148'], [1, '#fff0b5']];
        const heatPalette = Array.from({ length: 256 }, (_, level) => {
          const value = level / 255;
          const upper = Math.max(1, heatStops.findIndex(stop => stop[0] >= value));
          const low = heatStops[upper - 1], high = heatStops[upper];
          return window.MPP_3D.mixHex(low[1], high[1], (value - low[0]) / (high[0] - low[0]));
        });
        const heatColor = value => heatPalette[Math.round(clamp(value, 0, 1) * 255)];
        const xAt = i => (1.15 + S.L * 0.3) * (2 * i / (NX - 1) - 1);
        const yAt = j => -height + 2 * height * j / (NY - 1);
        const zAt = k => -width + 2 * width * k / (NZ - 1);

        function startPulse() {
          field.fill(0);
          let sum = 0;
          for (let i = 0; i < 2; i++) for (let j = 0; j < NY; j++) for (let k = 0; k < NZ; k++) {
            const y = 2 * j / (NY - 1) - 1, z = 2 * k / (NZ - 1) - 1;
            const energy = Math.exp(-0.85 * (y * y + z * z));
            field[idx(i, j, k)] = energy;
            sum += energy;
          }
          Object.assign(S, { eq: sum / count, time: 0, age: 0, rise: 0, t50: 0,
            done: false, history: [[0, 0]] });
          api.setModeTag('脉冲扩散中');
        }

        function advance(dt) {
          if (dt <= 0 || S.done) return;
          const tP = parkerTime();
          const end = tP * 3.4;
          // 归一化播放节奏，曲线横轴仍用计算所得的物理时间。
          const deltaMs = Math.min(dt * tP / 1.45, end - S.time);
          const dx = S.L * 1e-3 / (NX - 1), dy = dx * 1.15;
          const diff = S.a * 1e-9 * deltaMs;
          const ax = diff / (dx * dx), ay = diff / (dy * dy);
          const steps = Math.max(1, Math.ceil((ax + 2 * ay) / 0.35));
          const fx = ax / steps, fy = ay / steps;
          for (let step = 0; step < steps; step++) {
            for (let i = 0; i < NX; i++) for (let j = 0; j < NY; j++) for (let k = 0; k < NZ; k++) {
              const n = idx(i, j, k), center = field[n];
              const xBefore = i ? field[idx(i - 1, j, k)] : center;
              const xAfter = i < NX - 1 ? field[idx(i + 1, j, k)] : center;
              const yBefore = j ? field[idx(i, j - 1, k)] : center;
              const yAfter = j < NY - 1 ? field[idx(i, j + 1, k)] : center;
              const zBefore = k ? field[idx(i, j, k - 1)] : center;
              const zAfter = k < NZ - 1 ? field[idx(i, j, k + 1)] : center;
              next[n] = center + fx * (xBefore + xAfter - 2 * center) +
                fy * (yBefore + yAfter + zBefore + zAfter - 4 * center);
            }
            field.set(next);
          }
          let total = 0;
          for (let j = 0; j < NY; j++) for (let k = 0; k < NZ; k++) total += field[idx(NX - 1, j, k)];
          const rise = total / (NY * NZ * S.eq);
          if (!S.t50 && rise >= 0.5) S.t50 = S.time + deltaMs * (0.5 - S.rise) / (rise - S.rise);
          S.time += deltaMs;
          S.age += dt;
          S.rise = rise;
          S.done = S.time >= end - 1e-9;
          if (S.done || S.time - S.history.at(-1)[0] >= tP / 90) S.history.push([S.time, S.rise]);
          if (S.done) api.setModeTag('测量完成 · 可重放');
        }

        const rTime = api.ro('物理时间', '0.00', 'ms');
        const rBack = api.ro('背面归一化温升', '0', '%');
        const rT50 = api.ro('半升温时间 t₅₀', '测量中', '');
        const rA = api.ro('由 t₅₀ 反推 a', '—', '×10⁻⁶ m²/s');
        const formatA = value => value < 1 ? value.toFixed(2) : value.toFixed(1);
        const sA = api.slider({ label: '设定热扩散率 a', min: 0.5, max: 300, step: 0.1, value: S.a,
          fmt: value => formatA(value) + ' ×10⁻⁶ m²/s', onInput(value) { S.a = value; startPulse(); } });
        const sL = api.slider({ label: '试样厚度 L', min: 1, max: 5, step: 0.2, value: S.L,
          fmt: value => value.toFixed(1) + ' mm', onInput(value) { S.L = value; startPulse(); } });
        const mode = api.seg('热场观察', [
          { v: 'whole', label: '试样外观' }, { v: 'long', label: '纵向剖面' }, { v: 'layer', label: '逐层截面' }
        ], S.section, value => { S.section = value; });
        const depth = i => Math.round(100 * i / (NX - 1));
        api.slider({ label: '截面深度 · 从激光照射面计', min: 0, max: NX - 1, step: 1, value: S.layer,
          fmt: value => depth(value) + '%',
          onInput(value) { S.layer = value; S.section = 'layer'; mode.set('layer'); } });
        api.action('发射脉冲 ↻', startPulse, 'primary');
        function material(value) {
          S.a = value;
          S.L = 3;
          sA.set(value, false);
          sL.set(3, false);
          startPulse();
        }
        api.action('铜', () => material(117));
        api.action('钢', () => material(12));
        api.action('氧化锆陶瓷', () => material(0.8));

        function strip(faces, x0, x1, y0, y1, z0, z1, color, alpha) {
          const p = [[x0,y0,z0], [x1,y0,z0], [x1,y1,z0], [x0,y1,z0],
            [x0,y0,z1], [x1,y0,z1], [x1,y1,z1], [x0,y1,z1]];
          [[3,7,6,2], [0,1,5,4], [4,5,6,7], [0,3,2,1], [0,4,7,3], [1,2,6,5]].forEach(side => {
            faces.push({ points: side.map(i => p[i]), c: color, alpha });
          });
        }
        function tube(faces, x0, x1, outer, inner, color) {
          const ring = (x, radius, i) => {
            const angle = i * Math.PI * 2 / 18;
            return [x, radius * Math.cos(angle), radius * Math.sin(angle)];
          };
          for (let i = 0; i < 18; i++) {
            const a = ring(x0, outer, i), b = ring(x0, outer, i + 1);
            const c = ring(x1, outer, i + 1), d = ring(x1, outer, i);
            const aa = ring(x0, inner, i), bb = ring(x0, inner, i + 1);
            const cc = ring(x1, inner, i + 1), dd = ring(x1, inner, i);
            faces.push({ points: [a,b,c,d], c: color }, { points: [a,aa,bb,b], c: color },
              { points: [d,c,cc,dd], c: color });
          }
        }

        const staticFaces = [], staticLines = [];
        strip(staticFaces, -5.25, 5.25, -1.78, -1.55, -1.48, 1.48, '#334355');
        for (const z of [-1.13, 1.13]) {
          strip(staticFaces, -5.14, 5.14, -1.55, -1.48, z - 0.04, z + 0.04, '#778b9d');
          for (let i = -20; i <= 20; i++) {
            staticLines.push({ a: [i / 4, -1.49, z - 0.15], b: [i / 4, -1.49, z - 0.07], c: '#91a5b9', alpha: i % 4 === 0 ? 0.8 : 0.32 });
          }
        }
        for (const x of [-4.05, 4.05]) {
          strip(staticFaces, x - 0.55, x + 0.55, -1.49, -1.29, -0.66, 0.66, '#4b6073');
          strip(staticFaces, x - 0.18, x + 0.18, -1.29, -0.31, -0.22, 0.22, '#3d5265');
        }
        for (const x of [-1.18, 1.18]) {
          strip(staticFaces, x - 0.13, x + 0.13, -1.48, -height - 0.02, -0.58, 0.58, '#4b5d6e');
        }
        tube(staticFaces, -4.83, -3.68, 0.45, 0.09, '#526b80');
        tube(staticFaces, -3.81, -3.52, 0.35, 0.14, '#a2adb5');
        tube(staticFaces, -4.63, -4.53, 0.47, 0.3, '#be7b52');
        tube(staticFaces, 3.48, 3.77, 0.38, 0.22, '#8eacbb');
        tube(staticFaces, 3.66, 4.69, 0.45, 0.18, '#526b80');
        tube(staticFaces, 4.43, 4.53, 0.47, 0.31, '#70a1ac');

        function drawSection(faces, point, temperature, uCount, vCount) {
          for (let u = 0; u < uCount - 1; u++) for (let v = 0; v < vCount - 1; v++) {
            const mean = (temperature(u, v) + temperature(u + 1, v) +
              temperature(u + 1, v + 1) + temperature(u, v + 1)) / 4;
            faces.push({ points: [point(u, v), point(u + 1, v), point(u + 1, v + 1), point(u, v + 1)], c: heatColor(mean) });
          }
        }

        function frame(dt) {
          advance(dt);
          rTime(S.time.toFixed(2));
          rBack((S.rise * 100).toFixed(1));
          rT50(S.t50 ? S.t50.toFixed(2) : '测量中', S.t50 ? 'ms' : '');
          rA(S.t50 ? formatA(138.8 * S.L * S.L / S.t50) : '—');
          const front = xAt(0), back = xAt(NX - 1);
          const faces = staticFaces.slice();
          const lines = staticLines.concat(boxLines(front, back, -height, height, -width, width, '#a8c8df', 0.45));
          const atoms = [
            { p: [-3.54, 0, 0], c: '#fb8056', r: 0.12, glow: 0.85 },
            { p: [3.52, 0, 0], c: '#5fe6df', r: 0.15, glow: 0.25 + S.rise * 0.7 }
          ];
          if (S.section === 'whole') {
            drawSection(faces, (j, k) => [front, yAt(j), zAt(k)], (j, k) => field[idx(0, j, k)], NY, NZ);
            drawSection(faces, (j, k) => [back, yAt(j), zAt(k)], (j, k) => field[idx(NX - 1, j, k)], NY, NZ);
            for (const j of [0, NY - 1]) drawSection(faces, (i,k) => [xAt(i), yAt(j), zAt(k)], (i,k) => field[idx(i,j,k)], NX,NZ);
            for (const k of [0, NZ - 1]) drawSection(faces, (i,j) => [xAt(i), yAt(j), zAt(k)], (i,j) => field[idx(i,j,k)], NX,NY);
          } else if (S.section === 'long') {
            const k = (NZ - 1) / 2;
            drawSection(faces, (i,j) => [xAt(i), yAt(j), 0], (i,j) => field[idx(i,j,k)], NX,NY);
            for (const y of [-height, height]) lines.push({ a: [front,y,0], b: [back,y,0], c: '#b7e7f1', alpha: 0.85 });
          } else {
            const i = S.layer, x = xAt(i);
            drawSection(faces, (j,k) => [x, yAt(j), zAt(k)], (j,k) => field[idx(i,j,k)], NY,NZ);
            const p = [[x,-height,-width], [x,height,-width], [x,height,width], [x,-height,width]];
            p.forEach((a,index) => lines.push({ a, b: p[(index + 1) % 4], c: '#c5fbf1', alpha: 0.95 }));
          }
          return { atoms, lines, faces };
        }

        function drawBeam(ctx, project) {
          const start = project(laserHead), hit = project([xAt(0), 0, 0]);
          if (!start || !hit) return;
          ctx.save();
          ctx.strokeStyle = '#ffa277';
          ctx.globalAlpha = 0.14;
          ctx.setLineDash([3, 4]);
          ctx.beginPath(); ctx.moveTo(start[0], start[1]); ctx.lineTo(hit[0], hit[1]); ctx.stroke();
          const pulse = clamp(1 - S.age / 0.48, 0, 1);
          if (pulse) {
            ctx.globalAlpha = pulse * 0.85;
            ctx.setLineDash([]);
            ctx.lineWidth = 2 + pulse * 3;
            ctx.shadowBlur = 23;
            ctx.shadowColor = '#ff6d42';
            ctx.beginPath(); ctx.moveTo(start[0], start[1]); ctx.lineTo(hit[0], hit[1]); ctx.stroke();
            ctx.fillStyle = '#ffe1ad';
            ctx.beginPath(); ctx.arc(hit[0], hit[1], 3 + pulse * 5, 0, Math.PI * 2); ctx.fill();
          }
          ctx.restore();
        }

        function drawHeatFlow(ctx, project) {
          if (S.section !== 'long') return;
          for (let i = 2; i < NX - 2; i += 4) {
            const j = (NY - 1) / 2, k = (NZ - 1) / 2;
            const diff = field[idx(i - 2, j, k)] - field[idx(i + 2, j, k)];
            if (Math.abs(diff) < 0.001) continue;
            const step = Math.sign(diff);
            const from = project([xAt(i - step), height + 0.19, 0]);
            const to = project([xAt(i + step), height + 0.19, 0]);
            if (from && to) window.MPP_3D.arrow2D(ctx, from, to, '#ffbc88', 1.3, clamp(Math.abs(diff) * 14, 0.22, 0.9));
          }
        }

        function drawTrace(ctx, w, h) {
          const narrow = w < 550;
          const pw = narrow ? Math.min(188, w - 28) : Math.min(290, w * 0.38);
          const ph = narrow ? 86 : 112, px = w - pw - 14, py = h - ph - 13;
          panel(ctx, px, py, pw, ph, '背面温升', null);
          const x0 = px + 25, x1 = px + pw - 14, y0 = py + 31, y1 = py + ph - 19;
          const tMax = parkerTime() * 3.4;
          const mapX = t => x0 + t * (x1 - x0) / tMax;
          const mapY = rise => y1 - rise * (y1 - y0);
          const y50 = mapY(0.5);
          ctx.save();
          ctx.strokeStyle = '#43586a';
          ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x0, y1); ctx.lineTo(x1, y1); ctx.stroke();
          ctx.setLineDash([4, 4]);
          ctx.beginPath(); ctx.moveTo(x0, y50); ctx.lineTo(x1, y50); ctx.stroke();
          ctx.setLineDash([]);
          ctx.font = '9px sans-serif'; ctx.fillStyle = '#a5bbcf'; ctx.textAlign = 'left';
          ctx.fillText('50%', px + 6, y50 - 4);
          ctx.textAlign = 'right'; ctx.fillText(tMax.toPrecision(3) + ' ms', x1, y1 + 13);
          plotLine(ctx, S.history.map(p => [mapX(p[0]), mapY(p[1])]), '#ffac77', 2);
          if (S.t50) {
            const x50 = mapX(S.t50);
            ctx.strokeStyle = '#ffbb85'; ctx.setLineDash([3, 3]);
            ctx.beginPath(); ctx.moveTo(x50, y50); ctx.lineTo(x50, y1); ctx.stroke();
            ctx.fillStyle = '#ffd7ae'; ctx.beginPath(); ctx.arc(x50, y50, 3, 0, Math.PI * 2); ctx.fill();
            ctx.textAlign = 'left'; ctx.fillText('t₅₀', x50 + 5, y50 - 5);
          }
          ctx.restore();
        }

        function overlay(ctx, w, h, project) {
          const M = window.MPP_3D;
          drawBeam(ctx, project);
          drawHeatFlow(ctx, project);
          if (w >= 480) {
            const laser = project([-3.92, 0.84, 0]), sensor = project([4.03, 0.84, 0]);
            if (laser) M.label(ctx, laser[0], laser[1], '脉冲激光器 · 点击发射', '#ffd1b1', 'center', 11);
            if (sensor) M.label(ctx, sensor[0], sensor[1], '红外探头', '#a9f0e3', 'center', 11);
          }
          const gx = 15, gy = h - 35, gw = w < 550 ? Math.min(86, w * 0.21) : 136;
          const gradient = ctx.createLinearGradient(gx, 0, gx + gw, 0);
          heatStops.forEach(([value, color]) => gradient.addColorStop(value, color));
          ctx.save();
          ctx.fillStyle = '#d4e2ef'; ctx.font = '10px sans-serif'; ctx.textAlign = 'left';
          ctx.fillText(S.section === 'layer' ? `距照射面 ${depth(S.layer)}%` : '局部温升比例', gx, gy - 6);
          ctx.fillStyle = gradient; ctx.fillRect(gx, gy, gw, 6);
          ctx.fillStyle = '#afc3d5'; ctx.fillText('0', gx, gy + 18);
          ctx.textAlign = 'right'; ctx.fillText('初始峰值', gx + gw, gy + 18);
          ctx.restore();
          drawTrace(ctx, w, h);
        }

        startPulse();
        return {
          target: [0, -0.24, 0],
          dist: 12.6, yaw: -0.48, pitch: 0.28, autoRotate: false,
          views: [
            { label: '试样侧视', yaw: 0, pitch: 0.1, dist: 14.8 },
            { label: '斜看切面', yaw: 0.92, pitch: 0.25, dist: 12.8 }
          ],
          pick(x, y, project) {
            const lens = project(laserHead), body = project([-4.19, 0, 0]);
            const hit = p => p && Math.hypot(x - p[0], y - p[1]) <= Math.max(18, p[2] * 0.62);
            if (hit(lens) || hit(body)) { startPulse(); return true; }
            return false;
          },
          frame, overlay
        };
      });
    }
  };
  function arrowOverlay(ctx, M, project, a, b, col, alpha) { M.arrow2D(ctx, project(a), project(b), col, 2, alpha == null ? 0.8 : alpha); }

  /* ============================================================
     3. fermi3d · 3D 费米球与布里渊区边界（电 2-6）
     ============================================================ */
  const fermi3D = {
    id: 'fermi3d', ch: 2, is3D: true,
    title: '3D 费米球撞向布里渊区边界',
    subtitle: 'k 量子化之后为什么能带会断成一支一支？把费米球拉大看看',
    desc: '在倒易空间里，青色立方体是第一布里渊区（边界面 k = ±π/a），内部发光的球面是费米面。拨大 k_F 看它接触边界，交界处亮起橙色接触圆；提高周期势强度，右下方 E–k 图在布里渊区边界立刻撕开禁带 E_g。',
    formula: 'k=n\\frac{\\pi}{L}\\quad E_g=2|V_G|',
    points: [
      '周期边界条件下波矢量子化 $k=n\\frac{\\pi}{L}$，相邻 $k$ 间隔 $2\\pi/(N_L a)$，形成准连续能带。',
      '当波矢到达布里渊区边界（如 $k=\\pm\\pi/a$）时满足布拉格反射条件，行波叠加为驻波，能量曲线转折并出现禁带 $E_g$。',
      '能带在边界处曲率变小、曲线变平坦，由 $m^*=\\hbar^2/(\\partial^2E/\\partial k^2)$ 可知有效质量 $m^*$ 变大。'
    ],
    tries: ['周期势调到接近 0：E–k 恢复开口向上的自由电子抛物线，禁带闭合', '把 k_F/(π/a) 从 0.8 慢慢拉到 1.2：球面与六个区界面相切并相交，橙色圆斑代表穿出该区界的波矢', '看禁带边缘 E–k 曲线变平，联想有效质量 m* 增大'],
    sec: '2-6',
    spark: makeSpark((ctx, t) => {
      ctx.strokeStyle = '#4cc3ff'; ctx.lineWidth = 1.4;
      const pts = [[-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1], [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]].map(p => proj2(p[0] * 2, p[1] * 2, p[2] * 2, t * 0.8, 0.4));
      [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]].forEach(e => { ctx.beginPath(); ctx.moveTo(pts[e[0]][0], pts[e[0]][1]); ctx.lineTo(pts[e[1]][0], pts[e[1]][1]); ctx.stroke(); });
      ctx.strokeStyle = '#ff6b4a'; ctx.beginPath();
      for (let i = 0; i <= 32; i++) { const a = i / 32 * 6.28; const p = proj2(Math.cos(a) * 1.8, Math.sin(a) * 1.8, 0, t * 0.8, 0.4); if (i === 0) ctx.moveTo(p[0], p[1]); else ctx.lineTo(p[0], p[1]); }
      ctx.stroke();
    }),
    mount(root, opts) {
      return mountShell(root, fermi3D, opts, api => {
        const KB = 2.0; // 视觉空间 π/a = 2
        const S = { ratio: 0.72, VG: 0.55, chart: 'bands' };
        const sides = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
        let cachedRatio = -1, scene = null;
        function contactRadius() {
          return Math.sqrt(Math.max(0, S.ratio * S.ratio - 1));
        }
        function buildGeometry() {
          const M = window.MPP_3D, kF = S.ratio * KB;
          const lines = boxLines(-KB, KB, -KB, KB, -KB, KB, '#91dffa', 0.62);
          const atoms = [{ p: [0, 0, 0], r: 0.085, c: '#edfbff', glow: 0.65 }];
          const faces = [];
          const lat = 28, lon = 56;
          const spherePoint = (i, j) => {
            const theta = i * Math.PI / lat, phi = 2 * Math.PI * j / lon;
            return [kF * Math.sin(theta) * Math.cos(phi), kF * Math.cos(theta), kF * Math.sin(theta) * Math.sin(phi)];
          };
          for (let i = 0; i < lat; i++) for (let j = 0; j < lon; j++) {
            const points = [spherePoint(i,j), spherePoint(i+1,j), spherePoint(i+1,j+1), spherePoint(i,j+1)];
            const normal = vNorm(points.reduce(vAdd, [0, 0, 0]));
            const outside = kF * Math.max(...normal.map(Math.abs)) > KB;
            const light = clamp(0.34 + 0.57 * Math.max(0, vDot(normal, [-0.45, 0.7, 0.55])), 0, 1);
            const c = outside ? M.mixHex('#9b362c','#ffab67', light) : M.mixHex('#0b406e','#81e6ff', light);
            faces.push({ points, c, alpha: outside ? 0.78 : 0.61 });
          }
          for (const n of sides) {
            const center = vScale(n, KB);
            if (S.ratio > 1) lines.push(...ringLines(center, n, KB * contactRadius(), 56, '#ffbd75', 1));
            if (S.ratio === 1) atoms.push({ p: center, r: 0.073, c: '#ffc680', glow: 0.64 });
          }
          for (const dir of sides.filter(n => n.includes(1))) {
            lines.push({ a: vScale(dir, -3.15), b: vScale(dir, 3.15), c: '#7098af', alpha: 0.43 });
          }
          const panelX = KB + 0.015;
          faces.push({ points: [[panelX,-KB,-KB],[panelX,KB,-KB],[panelX,KB,KB],[panelX,-KB,KB]], c: '#6fdcff', alpha: 0.075 });
          for (const value of [-1, 0, 1]) {
            lines.push({ a: [panelX,-KB,value], b: [panelX,KB,value], c: '#76b9d7', alpha: 0.26 });
            lines.push({ a: [panelX,value,-KB], b: [panelX,value,KB], c: '#76b9d7', alpha: 0.26 });
          }
          const glow = S.ratio > 1 ? ringLines([panelX, 0, 0], [1, 0, 0], KB * contactRadius(), 56, '#ffd099', 0.95) : [];
          return { atoms, lines, faces, glow };
        }

        const rKF = api.ro('费米波数 k_F', '0.72', 'π/a');
        const rKB = api.ro('区边界位置 k_B', '1.00', 'π/a');
        const rEg = api.ro('禁带宽度 E_g', '1.10', 'eV');

        const rCut = api.ro('区界截面半径', '—', 'π/a');
        function upd() {
          rKF(S.ratio.toFixed(2), 'π/a');
          rKB('1.00', 'π/a');
          rEg((2 * S.VG).toFixed(2), 'eV');
          const state = S.ratio < 1 ? '区内 · 无交点' : S.ratio === 1 ? '相切 · 每面一点' : '越界 · 与各面相交成圆';
          rCut(S.ratio >= 1 ? contactRadius().toFixed(2) : '—', S.ratio >= 1 ? 'π/a' : '');
          api.setModeTag(state);
        }
        const sR = api.slider({
          label: '费米波数比 k_F / (π/a)', min: 0.2, max: 1.35, step: 0.01, value: S.ratio,
          fmt: v => v.toFixed(2) + ' π/a',
          onInput(v) { S.ratio = v; upd(); }
        });
        const sV = api.slider({
          label: '周期势强度 V_G（决定禁带宽度 E_g = 2V_G）', min: 0, max: 2.0, step: 0.02, value: S.VG,
          fmt: v => v.toFixed(2) + ' eV',
          onInput(v) { S.VG = v; upd(); }
        });
        api.action('区内 0.72', () => sR.set(0.72));
        api.action('相切 1.00', () => sR.set(1), 'primary');
        api.action('越界 1.25', () => sR.set(1.25));
        api.action('近自由电子极限', () => sV.set(0.04));
        api.seg('观察图', [{v: 'bands', label: 'E–k 能带'}, {v: 'slice', label: '区界截面'}], S.chart, v => { S.chart = v; });
        upd();

        return {
          dist: 10.1, yaw: 0.69, pitch: 0.38,
          views: [{ label: '沿 kₓ 看区界', yaw: Math.PI / 2, pitch: 0, dist: 10.8 },
            { label: '俯视 kₓ–k_z', yaw: 0, pitch: 1.38, dist: 10.8 }],
          frame() {
            if (cachedRatio !== S.ratio) {
              scene = buildGeometry();
              cachedRatio = S.ratio;
            }
            return scene;
          },
          overlay(ctx, w, h, project) {
            const M = window.MPP_3D;
            // 轴标签
            const lx = project([KB * 1.14, 0, 0]), ly = project([0, KB * 1.14, 0]), lz = project([0, 0, KB * 1.14]);
            if (lx) M.label(ctx, lx[0], lx[1], 'k_x = π/a', '#7dd3fc', 'center', 10.5);
            if (ly) M.label(ctx, ly[0], ly[1] - 6, 'k_y', '#7dd3fc', 'center', 10.5);
            if (lz) M.label(ctx, lz[0], lz[1], 'k_z', '#7dd3fc', 'center', 10.5);

            if (S.chart === 'slice') {
              const size = Math.min(154, Math.max(86, w * 0.36));
              const x = w - size - 13, y = h - size - 13;
              panel(ctx, x, y, size, size, 'kₓ = π/a 截面', '');
              const r = (size - 43) / 2, cx = x + size / 2, cy = y + size / 2 + 7;
              ctx.save();
              ctx.strokeStyle = '#49819d';
              ctx.strokeRect(cx - r, cy - r, r * 2, r * 2);
              plotLine(ctx, [[cx-r,cy],[cx+r,cy]], '#355769', 1);
              plotLine(ctx, [[cx,cy-r],[cx,cy+r]], '#355769', 1);
              if (S.ratio > 1) {
                ctx.beginPath(); ctx.arc(cx, cy, r * contactRadius(), 0, Math.PI * 2);
                ctx.fillStyle = 'rgba(255,159,92,.22)'; ctx.fill();
                ctx.strokeStyle = '#ffd099'; ctx.lineWidth = 2; ctx.stroke();
              } else if (S.ratio === 1) {
                ctx.beginPath(); ctx.arc(cx, cy, 3, 0, Math.PI * 2); ctx.fillStyle = '#ffd099'; ctx.fill();
              } else {
                M.label(ctx, cx, cy + 5, '无交点', '#bed3df', 'center', 10.5);
              }
              ctx.restore();
              return;
            }
            // 右下：E–k 能带图（近自由电子二带模型）
            const pw = Math.min(258, Math.max(138, w * 0.37)), ph = 141, px = w - pw - 12, py = h - ph - 12;
            panel(ctx, px, py, pw, ph, 'E–k 能带与禁带 E_g = 2V_G', '');
            const gx0 = px + 30, gx1 = px + pw - 18, gy0 = py + 34, gy1 = py + ph - 26;
            const C = 1.35;
            const eMin = (u) => { const e1 = C * u * u, e2 = C * (u - (u >= 0 ? 2 : -2)) * (u - (u >= 0 ? 2 : -2)); return (e1 + e2) / 2 - Math.sqrt(Math.pow((e1 - e2) / 2, 2) + S.VG * S.VG); };
            const ePlus = (u) => { const e1 = C * u * u, e2 = C * (u - (u >= 0 ? 2 : -2)) * (u - (u >= 0 ? 2 : -2)); return (e1 + e2) / 2 + Math.sqrt(Math.pow((e1 - e2) / 2, 2) + S.VG * S.VG); };
            const maxE = ePlus(0) + 0.18, minE = Math.min(eMin(0), eMin(1)) - 0.18;
            const tx = u => (gx0 + gx1) / 2 + u * (gx1 - gx0) / 2;
            const ty = e => gy1 - (e - minE) / (maxE - minE) * (gy1 - gy0);
            ctx.save();
            ctx.strokeStyle = 'rgba(255,255,255,.2)'; ctx.lineWidth = 1;
            ctx.beginPath(); ctx.moveTo(gx0, gy0); ctx.lineTo(gx0, gy1); ctx.lineTo(gx1, gy1); ctx.stroke();
            // 禁带阴影（边界 x = gx1）
            const egTop = ePlus(1), egBot = eMin(1);
            ctx.fillStyle = 'rgba(255,110,70,.22)';
            ctx.fillRect(gx1 - 7, ty(egTop), 14, ty(egBot) - ty(egTop));
            const low = [], high = [];
            for (let i = 0; i <= 100; i++) { const u = -1 + i / 100 * 2; low.push([tx(u), ty(eMin(u))]); high.push([tx(u), ty(ePlus(u))]); }
            plotLine(ctx, low, '#38bdf8', 2.2); plotLine(ctx, high, '#a78bfa', 2.0);
            // 费米能级参考线（随 k_F 增强）
            const efU = Math.min(1.05, S.ratio), ef = eMin(clamp(efU, -1, 1));
            const efy = ty(ef);
            ctx.strokeStyle = 'rgba(255,224,130,.75)'; ctx.setLineDash([5, 4]);
            ctx.beginPath(); ctx.moveTo(gx0, efy); ctx.lineTo(gx1, efy); ctx.stroke(); ctx.setLineDash([]);
            ctx.fillStyle = '#ffe08a'; ctx.font = '10px sans-serif'; ctx.textAlign = 'left'; ctx.fillText('E_F', gx0 + 3, efy - 5);
            if (S.VG > 0.06) {
              ctx.fillStyle = '#ffb199'; ctx.textAlign = 'right'; ctx.fillText('E_g', gx1 - 10, (ty(egTop) + ty(egBot)) / 2 + 3);
            }
            ctx.fillStyle = 'rgba(210,228,250,.75)'; ctx.font = '10px sans-serif'; ctx.textAlign = 'center';
            ctx.fillText('-π/a', gx0, gy1 + 14); ctx.fillText('0', (gx0 + gx1) / 2, gy1 + 14); ctx.fillText('+π/a', gx1, gy1 + 14);
            ctx.restore();
          }
        };
      });
    }
  };

  /* ============================================================
     4. meissner3d · 3D 迈斯纳效应与临界边界（电 2-22）
     ============================================================ */
  const meissner3D = {
    id: 'meissner3d', ch: 2, is3D: true,
    title: '3D 迈斯纳效应 · 磁通排斥双路径',
    subtitle: '先降温还是先加磁场？体内 B = 0 的结果一样，历史完全不同',
    desc: '在三维磁场中积分完美抗磁球的磁感线轨迹，并叠加移动磁通粒子与屏蔽电流环。拖动温度 T 与外磁场 H，实时对照临界条件 H < H_c(T)。点两条实验路径按钮，自动重演教材图 2-25 的「先降温后加场」与「先加场后降温」。',
    formula: 'H_c(T)=H_c(0)\\left[1-\\left(\\frac{T}{T_c}\\right)^2\\right]',
    points: [
      '完全抗磁性（迈斯纳效应）：进入超导态后把体内磁感线完全排出，超导体内部 $B=0$，与怎么进入超导态无关。',
      '超导态判据（2-22）：$T<T_c$、$H<H_c(T)$、$I<I_c$ 同时满足；临界磁场随温度按平方关系下降。',
      '完全导电性（零电阻）与完全抗磁性是超导体的两个独立基本特性：零电阻环在撤去外磁场后可持续维持感应电流。'
    ],
    tries: ['选「先加磁场后降温」：正常态时磁感线直接穿过小球，降到 77 K 液氮温区后磁感线被“挤”到两侧绕行', '再点「先降温后加磁场」对比：小球体内自始至终没有一根磁感线进入', '保持温度不变，把 H 推到 H_c(T) 之上，超导态瞬间瓦解、磁力线重新穿透'],
    sec: '2-22',
    spark: makeSpark((ctx, t) => {
      ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 1.5;
      for (let k = -3; k <= 3; k++) {
        ctx.beginPath();
        for (let i = 0; i <= 30; i++) {
          const x = (i / 30 - 0.5) * 12, y0 = k * 0.55;
          const r = Math.hypot(x, y0), bend = (y0 >= 0 ? 1 : -1) * Math.max(0, 1.6 - Math.abs(x)) * Math.exp(-y0 * y0) * 0.75;
          const p = proj2(x, y0 + bend, k * 0.3, 0.3 + Math.sin(t * 0.4) * 0.2, 0.45);
          if (i === 0) ctx.moveTo(p[0], p[1]); else ctx.lineTo(p[0], p[1]);
        }
        ctx.stroke();
      }
      const c = proj2(0, 0, 0, 0.3 + Math.sin(t * 0.4) * 0.2, 0.45);
      ctx.fillStyle = '#dbeafe'; ctx.beginPath(); ctx.arc(c[0], c[1], 11, 0, 6.28); ctx.fill();
    }),
    mount(root, opts) {
      return mountShell(root, meissner3D, opts, api => {
        const R = 1.12, Tc = 92;
        const S = { T: 60, H: 0.42, s: 1, script: null, scriptT: 0, phaseMsg: '' };
        // 起始流线偏移 (y0,z0)
        const offsets = [[0, 0]];
        for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI * 2; offsets.push([Math.cos(a) * 0.8, Math.sin(a) * 0.8]); }
        for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; offsets.push([Math.cos(a) * 1.48, Math.sin(a) * 1.48]); }
        for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2 + 0.2; offsets.push([Math.cos(a) * 2.12, Math.sin(a) * 2.12]); }

        const rHc = api.ro('临界磁场 H_c(T)/H_c(0)', '0.58', '');
        const rB = api.ro('超导体内磁感应强度', '0', 'B₀');
        const rState = api.ro('当前状态', '迈斯纳超导态', '');
        const rCond = api.ro('判据检查 T<Tc · H<Hc', '满足', '');

        function hcRatio(T) { return T < Tc ? 1 - (T / Tc) * (T / Tc) : 0; }
        function isSuper() { return S.T < Tc && S.H < hcRatio(S.T); }

        function setSlidersFromState() {
          sT.set(S.T, false); sH.set(S.H, false);
        }
        const sT = api.slider({
          label: '温度 T（Tc = 92 K，液氮 77 K）', min: 4, max: 130, step: 0.5, value: S.T,
          fmt: v => v.toFixed(1) + ' K',
          onInput(v, by) { S.T = v; if (by === 'user') cancelScript(); updROS(); }
        });
        const sH = api.slider({
          label: '外磁场 H（单位 H_c(0)）', min: 0, max: 1.2, step: 0.01, value: S.H,
          fmt: v => v.toFixed(2) + ' H_c(0)',
          onInput(v, by) { S.H = v; if (by === 'user') cancelScript(); updROS(); }
        });
        function updROS() {
          const hc = hcRatio(S.T), sup = isSuper();
          rHc(hc.toFixed(2), 'H_c(0)');
          rB((1 - S.s).toFixed(2), 'B₀');
          rState(sup ? '迈斯纳超导态' : S.T >= Tc ? '正常态（T ≥ Tc）' : '磁场失超（H ≥ H_c）', '');
          rCond(sup ? '✓ 满足' : (S.T >= Tc ? 'T 未低于 Tc' : 'H 超过临界值'), '');
        }
        function cancelScript() { S.script = null; S.phaseMsg = ''; api.banner(''); api.setModeTag('手动调节 T 与 H'); }

        function startScript(kind) {
          S.script = kind; S.scriptT = 0;
          api.setModeTag(kind === 1 ? '路径一演示中 · 先降温后加磁场' : '路径二演示中 · 先加磁场后降温');
        }
        api.action('路径一：先降温后加磁场', () => startScript(1), 'primary');
        api.action('路径二：先加磁场后降温', () => startScript(2), 'primary');
        api.action('液氮急冷 77 K', () => { cancelScript(); S.T = 77; S.H = Math.min(S.H, 0.4); setSlidersFromState(); updROS(); });
        updROS();

        return {
          dist: 9.4, yaw: 0.58, pitch: 0.34, autoSpeed: 0.1,
          frame(dt, t) {
            if (S.script) {
              S.scriptT += dt;
              const p = S.scriptT;
              if (S.script === 1) {
                if (p < 2.4) {
                  const k = clamp(p / 2.4, 0, 1); S.T = 112 + (65 - 112) * k; S.H = 0;
                  S.phaseMsg = `步骤 ① 先不加磁场降温：T = ${S.T.toFixed(0)} K（目标 65 K < Tc=92 K）`;
                } else if (p < 5.2) {
                  const k = clamp((p - 2.4) / 2.8, 0, 1); S.T = 65; S.H = 0.42 * k;
                  S.phaseMsg = `步骤 ② 保持低温再加磁场：H 升至 ${S.H.toFixed(2)}，磁感线从两侧绕过，从未进入体内`;
                } else {
                  S.T = 65; S.H = 0.42; S.phaseMsg = '结论：T < Tc 时加磁场，超导体直接呈现完全抗磁性（体内 B = 0）';
                  if (p > 7.5) cancelScript();
                }
              } else {
                if (p < 2.0) {
                  S.T = 112; S.H = 0.42; S.phaseMsg = '步骤 ① T > Tc 正常态加磁场：磁力线直接穿过样品';
                } else if (p < 4.6) {
                  const k = clamp((p - 2.0) / 2.6, 0, 1); S.T = 112 + (62 - 112) * k; S.H = 0.42;
                  S.phaseMsg = `步骤 ② 保持磁场不变降温：T = ${S.T.toFixed(0)} K 跨过 Tc=92 K，磁力线正被排出体外！`;
                } else {
                  S.T = 62; S.H = 0.42; S.phaseMsg = '结论：无论先降温还是先加场，只要处于超导态，体内最终 B = 0';
                  if (p > 7.5) cancelScript();
                }
              }
              setSlidersFromState();
              api.banner(S.phaseMsg);
              updROS();
            }
            const sup = isSuper();
            S.s += ((sup ? 1 : 0) - S.s) * Math.min(1, dt * 2.4);
            const s = S.s;

            // 计算每条磁感线轨迹（数值积分偶极场 + 均匀场，m 沿 x）
            const mMag = -0.5 * R * R * R * s; // m_x < 0
            const paths = offsets.map(([oy, oz]) => {
              let x = -4.8, y = oy * 1.02, z = oz * 1.02;
              const pts = [[x, y, z]];
              for (let step = 0; step < 105; step++) {
                const r2 = x * x + y * y + z * z, r = Math.sqrt(r2) || 0.01;
                let bx = 1, by = 0, bz = 0;
                if (r > R * 0.99) {
                  const mdotr = mMag * (x / r); // m vector is (mMag, 0, 0)
                  bx += (3 * mdotr * (x / r) - mMag) / (r2 * r);
                  by += (3 * mdotr * (y / r)) / (r2 * r);
                  bz += (3 * mdotr * (z / r)) / (r2 * r);
                }
                // 若路径靠近球面，确保不进入内部
                const bn = Math.hypot(bx, by, bz) || 1;
                const ds = 0.105;
                let nx = x + bx / bn * ds, ny = y + by / bn * ds, nz = z + bz / bn * ds;
                const nr = Math.hypot(nx, ny, nz);
                if (nr < R * 1.02) { const push = R * 1.02 / nr; nx *= push; ny *= push; nz *= push; }
                x = nx; y = ny; z = nz;
                pts.push([x, y, z]);
                if (x > 4.8) break;
              }
              return pts;
            });

            const lines = [];
            paths.forEach(p => {
              for (let i = 0; i < p.length - 1; i += 1) lines.push({ a: p[i], b: p[i + 1], c: s > 0.5 ? '#38bdf8' : '#a78bfa', alpha: 0.52 });
            });
            const atoms = [];
            // 超导球体本身用发光外层小球组成球壳（避免遮挡磁力线内部对比）
            if (s > 0.02) {
              const ringsN = 11, perRing = 22;
              for (let i = 1; i < ringsN; i++) {
                const th = i / ringsN * Math.PI, rr = Math.sin(th) * R, xx = Math.cos(th) * R;
                for (let j = 0; j < perRing; j++) {
                  const ph = j / perRing * Math.PI * 2 + i * 0.2;
                  atoms.push({ p: [xx, Math.cos(ph) * rr, Math.sin(ph) * rr], r: 0.048, c: '#7dd3fc', glow: 0.55 * s + 0.1 });
                }
              }
              // 屏蔽电流环
              for (let k = -2; k <= 2; k++) {
                const x0 = k * 0.42, rr = Math.sqrt(Math.max(0.05, R * R - x0 * x0)) * 1.03;
                for (const l of ringLines([x0, 0, 0], [1, 0, 0], rr, 40, '#4adeff', 0.45 * s)) lines.push(l);
              }
            } else {
              // 正常态半透明晶格球芯：展示磁力线可以穿透
              for (let ix = -1; ix <= 1; ix++) for (let iy = -1; iy <= 1; iy++) for (let iz = -1; iz <= 1; iz++) {
                atoms.push({ p: [ix * 0.55, iy * 0.55, iz * 0.55], r: 0.075, c: '#a78bfa', glow: 0.25 });
              }
            }
            // 沿流线移动的磁通粒子
            paths.forEach((p, idxPath) => {
              const n = p.length;
              for (let j = 0; j < 3; j++) {
                const f = ((t * 0.16 + j / 3 + idxPath * 0.137) % 1) * (n - 2);
                const i0 = Math.floor(f), fr = f - i0;
                const a = p[i0], b = p[i0 + 1];
                atoms.push({ p: [a[0] + (b[0] - a[0]) * fr, a[1] + (b[1] - a[1]) * fr, a[2] + (b[2] - a[2]) * fr], r: 0.058, c: '#e0f7ff', glow: 1 });
              }
            });
            return { atoms, lines };
          },
          overlay(ctx, w, h, project) {
            const M = window.MPP_3D;
            const c0 = project([0, 0, 0]);
            if (c0) M.label(ctx, c0[0], c0[1] - 4, S.s > 0.55 ? '体内 B = 0' : 'B ≠ 0 穿透', S.s > 0.55 ? '#7dd3fc' : '#d8b4fe', 'center', 13);
            const tag = project([-4.2, 2.8, 0]); if (tag) M.label(ctx, tag[0], tag[1], '外加磁场 H →', '#7dd3fc', 'left', 11);

            // H–T 相图
            const pw = Math.min(246, w * 0.42), ph = 146, px = 12, py = h - ph - 12;
            panel(ctx, px, py, pw, ph, 'H–T 超导相图（T_c = 92 K）', '曲线以下：超导态 · 曲线以上：正常态');
            const gx0 = px + 32, gx1 = px + pw - 18, gy0 = py + 34, gy1 = py + ph - 28;
            ctx.save();
            const tx = T => gx0 + (T / 130) * (gx1 - gx0), ty = h => gy1 - clamp(h / 1.25, 0, 1) * (gy1 - gy0);
            ctx.beginPath(); ctx.moveTo(tx(0), gy1);
            for (let T = 0; T <= Tc; T += 2) ctx.lineTo(tx(T), ty(hcRatio(T)));
            ctx.lineTo(tx(Tc), gy1); ctx.closePath();
            ctx.fillStyle = 'rgba(56,189,248,.18)'; ctx.fill();
            const curve = []; for (let T = 0; T <= Tc; T += 2) curve.push([tx(T), ty(hcRatio(T))]);
            plotLine(ctx, curve, '#38bdf8', 2.2);
            ctx.strokeStyle = 'rgba(255,255,255,.22)'; ctx.beginPath(); ctx.moveTo(gx0, gy0); ctx.lineTo(gx0, gy1); ctx.lineTo(gx1, gy1); ctx.stroke();
            ctx.strokeStyle = 'rgba(255,255,255,.4)'; ctx.setLineDash([3, 3]); ctx.beginPath(); ctx.moveTo(tx(Tc), gy1); ctx.lineTo(tx(Tc), ty(1)); ctx.stroke(); ctx.setLineDash([]);
            const pxp = tx(S.T), pyp = ty(S.H);
            ctx.fillStyle = isSuper() ? '#4adeff' : '#ff6b4a'; ctx.shadowColor = ctx.fillStyle; ctx.shadowBlur = 10;
            ctx.beginPath(); ctx.arc(pxp, pyp, 5, 0, 6.28); ctx.fill(); ctx.shadowBlur = 0;
            ctx.fillStyle = '#bfe9ff'; ctx.font = '10px sans-serif'; ctx.textAlign = 'left';
            ctx.fillText('T_c', tx(Tc) - 8, gy1 + 13); ctx.fillText('T', gx1 - 4, gy1 + 13);
            ctx.fillText('H/Hc(0)', gx0 - 22, gy0 - 5);
            ctx.restore();
          }
        };
      });
    }
  };

  /* ============================================================
     5. ising3d · 3D 伊辛自旋 · 磁畴与技术磁化（磁 3-10）
     ============================================================ */
  const ising3D = {
    id: 'ising3d', ch: 3, is3D: true,
    title: '3D 伊辛自旋 · 磁畴演化与居里相变',
    subtitle: '216 个自旋在三维晶格里做蒙特卡洛碰撞：看畴壁移动，也看居里点退磁',
    desc: '6×6×6 三维伊辛模型（周期边界、Metropolis 蒙特卡洛实时抽样）。红、紫两色代表相反取向的自旋磁矩，金色亮线标出磁畴之间的畴壁。调外场 H 看“顺我者昌”的壁移磁化，调温度越过 Tc≈4.5 J/k_B 看热扰动摧毁长程磁有序。',
    formula: 'P=2\\mu_0 M_s H\\quad \\chi=\\frac{C}{T-T_c}',
    points: [
      '外磁场对磁畴的作用：方向与外场一致的磁畴扩大、相反的磁畴被压缩（“顺我者昌，逆我者亡”），即畴壁移动机制。',
      '技术磁化三阶段：低场可逆壁移 → 较高场不可逆壁移（陡升段）→ 高场磁矩整体转向（旋转区）直至饱和。',
      '温度接近或超过居里点 $T_c$ 时热运动破坏自发磁化，磁畴瓦解，磁化率服从居里–外斯规律 $\\chi=C/(T-T_c)$（模型为简化演示，居里温度用约化单位）。'
    ],
    tries: ['保持 T=2.2 低温，慢慢把 H 从 0 拉到 +0.6：同色自旋抱团扩大、对方畴缩小，左下 M–H 曲线呈 S 形上升', '点「自动磁化循环」：H 正负往复扫描，磁化强度跟着走出一圈磁滞回线（滞后现象直观可见）', '点「升温退磁实验」：温度被推到居里点以上，畴壁沸腾瓦解，冷却后又重新随机形成磁畴'],
    sec: '3-10',
    spark: makeSpark((ctx, t) => {
      for (let i = -2; i <= 2; i++) for (let j = -1; j <= 1; j++) for (let k = -1; k <= 1; k++) {
        const s = (Math.sin(i * 1.7 + j + k) + Math.sin(t * 0.8)) > 0 ? 1 : -1;
        const p = proj2(i * 0.8, j * 0.8, k * 0.8, t * 0.6, 0.4);
        ctx.fillStyle = s > 0 ? '#ff5d73' : '#7c6cf0';
        ctx.beginPath(); ctx.arc(p[0], p[1], 3.6, 0, 6.28); ctx.fill();
      }
    }),
    mount(root, opts) {
      return mountShell(root, ising3D, opts, api => {
        const N = 6, NN = N * N * N;
        const spins = new Int8Array(NN), nb = new Int32Array(NN * 6);
        for (let x = 0; x < N; x++) for (let y = 0; y < N; y++) for (let z = 0; z < N; z++) {
          const i = (x * N + y) * N + z;
          const xp = (x + 1) % N, xm = (x + N - 1) % N;
          const yp = (y + 1) % N, ym = (y + N - 1) % N;
          const zp = (z + 1) % N, zm = (z + N - 1) % N;
          nb[i * 6] = (xp * N + y) * N + z; nb[i * 6 + 1] = (xm * N + y) * N + z;
          nb[i * 6 + 2] = (x * N + yp) * N + z; nb[i * 6 + 3] = (x * N + ym) * N + z;
          nb[i * 6 + 4] = (x * N + y) * N + zp; nb[i * 6 + 5] = (x * N + y) * N + zm;
          // 初始为交错的大磁畴
          spins[i] = (x < 3) ? (z < 3 ? 1 : -1) : (z < 3 ? -1 : 1);
          if (Math.random() < 0.12) spins[i] *= -1;
        }
        const S = { T: 2.3, H: 0.0, auto: false, autoPhase: 0, script: 0, scriptT: 0, M: 0, wallFrac: 0, hyst: [] };
        function calcM() {
          let m = 0; for (let i = 0; i < NN; i++) m += spins[i];
          S.M = m / NN;
        }
        function wallFraction() {
          let walls = 0;
          for (let i = 0; i < NN; i++) {
            for (const axis of [0, 2, 4]) {
              if (spins[i] !== spins[nb[i * 6 + axis]]) walls++;
            }
          }
          return walls / (NN * 3);
        }
        function monteCarlo(realDt, t) {
          // 每个物理帧抽样步数随 dt 调整，控制温升速率感
          const attemptsPerSec = 9000;
          const steps = Math.max(1, Math.min(1600, Math.round(attemptsPerSec * realDt)));
          for (let k = 0; k < steps; k++) {
            const i = (Math.random() * NN) | 0, si = spins[i];
            let nnSum = 0; for (let j = 0; j < 6; j++) nnSum += spins[nb[i * 6 + j]];
            const dE = 2 * si * nnSum - 2 * S.H * si;
            if (dE <= 0 || Math.random() < Math.exp(-dE / Math.max(0.05, S.T))) spins[i] = -si;
          }
          calcM();
          S.wallFrac = wallFraction();
          if (S.auto) {
            S.hyst.push([S.H, S.M]);
            if (S.hyst.length > 900) S.hyst.shift();
          }
        }
        calcM(); S.wallFrac = wallFraction();

        const rM = api.ro('磁化强度 M/M_s', '0.00', '');
        const rT = api.ro('约化温度 k_BT/J', S.T.toFixed(2), '(Tc≈4.5)');
        const rH = api.ro('外磁场 H', S.H.toFixed(2), 'J/μ');
        const rW = api.ro('畴壁键占比', '0', '%');

        const sT = api.slider({
          label: '温度 T（居里点约 k_BT/J ≈ 4.5）', min: 0.3, max: 7.5, step: 0.05, value: S.T,
          fmt: v => (v).toFixed(2) + ' J/k_B',
          onInput(v) { S.T = v; }
        });
        const sH = api.slider({
          label: '外磁场 H（沿 x 轴）', min: -0.8, max: 0.8, step: 0.01, value: S.H,
          fmt: v => v.toFixed(2) + ' J/μ',
          onInput(v, source) {
            S.H = v;
            if (S.auto && source === 'user') {
              S.auto = false; btnAuto.active(false); btnAuto.text('自动 M–H 磁滞扫描');
              api.setModeTag('手动探索');
            }
          }
        });
        const btnAuto = api.action('自动 M–H 磁滞扫描', b => {
          S.auto = !S.auto; b.active(S.auto);
          b.text(S.auto ? '停止磁滞扫描' : '自动 M–H 磁滞扫描');
          if (S.auto) {
            S.script = 0; S.hyst = []; api.banner('');
            api.setModeTag('H 自动往复扫描 · 正在描绘磁滞回线');
          }
          else api.setModeTag('手动探索');
        }, 'primary');
        api.action('升温退磁实验', () => {
          S.script = 1; S.scriptT = 0; S.auto = false; btnAuto.active(false); btnAuto.text('自动 M–H 磁滞扫描');
          api.setModeTag('居里温度退磁演示');
        });
        function stopAnimation() {
          S.auto = false; S.script = 0; api.banner('');
          btnAuto.active(false); btnAuto.text('自动 M–H 磁滞扫描');
          api.setModeTag('手动探索');
        }
        api.action('完全退磁', () => {
          for (let i = 0; i < NN; i++) spins[i] = Math.random() < 0.5 ? 1 : -1;
          stopAnimation(); sH.set(0); S.hyst = []; calcM(); S.wallFrac = wallFraction();
        });
        api.action('铁磁畴复位', () => {
          for (let x = 0; x < N; x++) for (let y = 0; y < N; y++) for (let z = 0; z < N; z++) {
            const i = (x * N + y) * N + z;
            spins[i] = (x < 3) ? (z < 3 ? 1 : -1) : (z < 3 ? -1 : 1);
          }
          stopAnimation(); sT.set(2.0); sH.set(0.05); S.hyst = []; calcM(); S.wallFrac = wallFraction(); api.setModeTag('铁磁畴区');
        });

        return {
          dist: 8.8, yaw: 0.74, pitch: 0.4, autoSpeed: 0.16,
          frame(dt, t) {
            if (S.script === 1) {
              S.scriptT += dt;
              const p = S.scriptT;
              if (p < 1.6) {
                const k = p / 1.6, Tnew = S.T + (6.4 - S.T) * Math.min(1, dt * 3.5); sT.set(Tnew); sH.set(S.H * (1 - dt * 2));
                api.banner(`加热到 T = ${S.T.toFixed(2)}（> Tc≈4.5）：热运动打乱自旋，磁畴瓦解…`);
              } else if (p < 3.6) {
                sT.set(6.4); sH.set(0);
                api.banner('高温顺磁态：自旋取向几乎完全杂乱，宏观磁化强度 M ≈ 0');
              } else if (p < 6.8) {
                const Tnew = S.T + (2.0 - S.T) * Math.min(1, dt * 2.6); sT.set(Tnew);
                api.banner(`冷却回 T = ${S.T.toFixed(2)}：自发磁化重新出现，新磁畴随机成核长大`);
              } else { S.script = 0; api.banner(''); sT.set(2.2); api.setModeTag('冷却完成 · 可拖动 H 施加外场'); }
            }
            if (S.auto) {
              S.autoPhase += dt * 0.55;
              const Hnext = Math.sin(S.autoPhase) * 0.68;
              sH.set(Hnext);
            }
            if (dt > 0) monteCarlo(dt, t);

            const atoms = [], lines = [];
            const sp = 1.08, off = (N - 1) * sp / 2;
            const positions = new Array(NN);
            for (let x = 0; x < N; x++) for (let y = 0; y < N; y++) for (let z = 0; z < N; z++) {
              const i = (x * N + y) * N + z, s = spins[i];
              const bx = x * sp - off, by = y * sp - off, bz = z * sp - off;
              // 沿 x 取向为主，叠加热摆动让箭头有立体感
              const th = Math.sin(i * 12.9898 + Math.floor(t * 5) * 0.7) * (0.1 + S.T * 0.05);
              const dy = Math.sin(th) * 0.16, dz = Math.cos(th * 1.7) * 0.14;
              const dir = vNorm([s, dy, dz]);
              const tip = vAdd([bx, by, bz], vScale(dir, 0.36));
              const tail = vAdd([bx, by, bz], vScale(dir, -0.28));
              positions[i] = [bx, by, bz];
              const col = s > 0 ? '#ff5d73' : '#8b7cff';
              atoms.push({ p: tip, r: 0.105, c: col, glow: 0.45 });
              lines.push({ a: tail, b: tip, c: col, alpha: 0.85 });
            }
            // 畴壁：相邻反向自旋之间的键用金色亮线标出
            let wc = 0;
            for (let i = 0; i < NN && wc < 3800; i++) {
              for (let d = 0; d < 6; d += 2) {
                const j = nb[i * 6 + d];
                if (j > i && spins[i] !== spins[j]) {
                  lines.push({ a: positions[i], b: positions[j], c: '#ffd166', alpha: 0.85 }); wc++;
                } else if (j > i && spins[i] === spins[j]) {
                  // 仅画部分畴内连接减少视觉噪声
                  if (((i + j) % 5) === 0) lines.push({ a: positions[i], b: positions[j], c: '#94a3b8', alpha: 0.08 });
                }
              }
            }
            rM(S.M.toFixed(3), ''); rT(S.T.toFixed(2), 'J/k_B'); rH(S.H.toFixed(2), 'J/μ'); rW((S.wallFrac * 100).toFixed(1), '%');
            return { atoms, lines };
          },
          overlay(ctx, w, h, project) {
            // M–H 曲线（实时扫描轨迹或最近 S 形示意）+ T 指示
            const pw = Math.min(256, w * 0.44), ph = 150, px = 12, py = h - ph - 12;
            panel(ctx, px, py, pw, ph, 'M–H 磁化曲线', S.auto ? '自动扫描中：金色为轨迹，白点为当前状态' : '开启「自动 M–H 磁滞扫描」记录回线');
            const gx0 = px + 28, gx1 = px + pw - 18, gy0 = py + 34, gy1 = py + ph - 26;
            const tx = H => (gx0 + gx1) / 2 + (H / 0.8) * (gx1 - gx0) / 2;
            const ty = M => (gy0 + gy1) / 2 - (M / 1.1) * (gy1 - gy0) / 2;
            ctx.save();
            ctx.strokeStyle = 'rgba(255,255,255,.22)'; ctx.lineWidth = 1;
            ctx.beginPath(); ctx.moveTo(gx0, ty(0)); ctx.lineTo(gx1, ty(0)); ctx.moveTo(tx(0), gy0); ctx.lineTo(tx(0), gy1); ctx.stroke();
            const pts = S.hyst.map(p => [tx(p[0]), ty(p[1])]);
            plotLine(ctx, pts, '#f2b54b', 1.8);
            const cx = tx(S.H), cy = ty(S.M);
            ctx.fillStyle = '#fff'; ctx.shadowColor = '#ff5d73'; ctx.shadowBlur = 10;
            ctx.beginPath(); ctx.arc(cx, cy, 4.2, 0, 6.28); ctx.fill(); ctx.shadowBlur = 0;
            // 图例
            ctx.font = '10.5px sans-serif'; ctx.textAlign = 'left';
            ctx.fillStyle = '#ff6b7c'; ctx.fillText('● +x 自旋畴', px + pw - 92, gy0 + 4);
            ctx.fillStyle = '#a99cff'; ctx.fillText('● −x 自旋畴', px + pw - 92, gy0 + 19);
            ctx.fillStyle = '#ffd166'; ctx.fillText('— 畴壁', px + pw - 92, gy0 + 34);
            ctx.restore();
          }
        };
      });
    }
  };

  /* ============================================================
     6. shape3d · 3D 形状各向异性与退磁场（磁 3-12）
     ============================================================ */
  const shape3D = {
    id: 'shape3d', ch: 3, is3D: true,
    title: '3D 形状各向异性 · 椭球退磁实验',
    subtitle: '同一块铁磁体，搓成薄片和搓成细棒，为什么难易磁化方向彻底反过来？',
    desc: '保持体积不变的椭球体，精确数值积分退磁因子张量（满足 N_x+N_y+N_z=1），用最小能量原理求外场作用下磁化强度 M 的平衡方向。观察内部红色退磁场 H_d = −NM 如何与外磁场拔河，以及扁盘、球体、细棒三种形状的 M–H 曲线。',
    formula: 'H_{\\mathrm{eff}}=H_{\\mathrm{ext}}-NM\\quad N_x+N_y+N_z=1',
    points: [
      '磁化后样品端面出现磁极，在内部产生与外场方向相反的退磁场 $H_d=-NM$，削弱有效磁场 $H_{\\mathrm{eff}}=H_{\\mathrm{ext}}-NM$。',
      '磁体越短粗（片状），沿法向磁化时磁极越密集、退磁因子 $N$ 越大，退磁越强，越难磁化。',
      '薄片沿面内方向 $N$ 很小，最容易磁化；细棒沿长轴方向 $N$ 小，细长方向成为易磁化方向。'
    ],
    tries: ['点「扁平圆片」再把外场角 θ_H 从 0°（法向）拖到 90°（面内）：M 从抗拒外场到干脆跟上', '切到「细长磁棒」再做同样操作：这次反而是 0° 沿长轴最好磁化，结论完全反转', '看右下三条 M–H 曲线：曲线最陡最高的是该形状下退磁最弱的易磁化方向'],
    sec: '3-12',
    spark: makeSpark((ctx, t) => {
      ctx.fillStyle = '#9db8e8';
      for (let a = 0; a < 36; a++) for (let b = 0; b < 14; b++) {
        const u = a / 36 * Math.PI * 2, v = b / 13 * Math.PI - Math.PI / 2;
        const p = proj2(Math.cos(v) * Math.cos(u) * 2.5, Math.sin(v) * 0.9, Math.cos(v) * Math.sin(u) * 2.5, t * 0.5, 0.4);
        ctx.beginPath(); ctx.arc(p[0], p[1], 2.5, 0, 6.28); ctx.fill();
      }
    }),
    mount(root, opts) {
      return mountShell(root, shape3D, opts, api => {
        // 对称轴沿 y：半轴 a (赤道) 与 c (极轴)，令 m = c/a，同时保持体积 a²c = 1
        function demagFactors(m) {
          const A2 = Math.pow(1 / m, 1 / 3), C2 = m * A2; // C2/A2 = m 精确，A2²*C2 = 1 精确
          const axes = [A2, C2, A2]; // x 赤道, y 对称极轴, z 赤道
          function Ni(k) {
            let sum = 0; const M = 800, tMax = 8, dt = tMax / M;
            for (let s = 0; s < M; s++) {
              const t = (s + 0.5) * dt, u = t * t * t, du = 3 * t * t * dt;
              const den = (u + axes[k] * axes[k]) * Math.sqrt((u + axes[0] * axes[0]) * (u + axes[1] * axes[1]) * (u + axes[2] * axes[2]));
              sum += axes[0] * axes[1] * axes[2] / den * du;
            }
            return sum;
          }
          let nx = Ni(0), ny = Ni(1), nz = Ni(2);
          const sTot = nx + ny + nz;
          return { Nx: nx / sTot, Ny: ny / sTot, Nz: nz / sTot, ax: A2, ay: C2 };
        }

        // 磁化方向平衡：在 (x-y) 平面内角度 θ 相对 y 对称轴偏向 +x
        function minAngle(Npar, Nperp, h, thetaH) {
          let bestTh = 0, bestE = Infinity;
          for (let i = 0; i < 360; i++) {
            const th = -Math.PI + i / 360 * Math.PI * 2;
            const E = 0.5 * (Nperp + (Npar - Nperp) * Math.cos(th) * Math.cos(th)) - h * Math.cos(th - thetaH);
            if (E < bestE) { bestE = E; bestTh = th; }
          }
          // 黄金分割细化
          let a = bestTh - 0.03, b = bestTh + 0.03;
          const f = th => 0.5 * (Nperp + (Npar - Nperp) * Math.cos(th) * Math.cos(th)) - h * Math.cos(th - thetaH);
          for (let k = 0; k < 28; k++) { const m1 = a + (b - a) * 0.381966, m2 = a + (b - a) * 0.618034; if (f(m1) < f(m2)) b = m2; else a = m1; }
          return (a + b) / 2;
        }

        const S = { m: 0.25, thH: 90, h: 0.35, targetThH: null };
        let DF = demagFactors(S.m);
        const rNc = api.ro('对称轴退磁因子 N_c', '', '');
        const rNa = api.ro('面内退磁因子 N_a', '', '');
        const rAngle = api.ro('M 偏离对称轴角度', '', '');
        const rEff = api.ro('退磁强弱对比', '', '');

        function updROS() {
          rNc(DF.Ny.toFixed(3), '沿 y 对称轴');
          rNa(DF.Nx.toFixed(3), '沿 x/z 面内');
          rAngle('0', '°');
          const easy = DF.Ny < DF.Nx ? '沿对称轴（细棒轴向）更易磁化' : '沿赤道面内更易磁化';
          rEff(easy, '');
        }
        updROS();

        const sM = api.slider({
          label: '长短轴比 m = c / a（<1 扁盘，>1 长棒）', min: 0.15, max: 4.5, step: 0.05, value: S.m,
          fmt: v => v < 0.9 ? v.toFixed(2) + '（扁片）' : v > 1.15 ? v.toFixed(2) + '（长棒）' : v.toFixed(2) + '（近球）',
          onInput(v) { S.m = v; DF = demagFactors(S.m); updROS(); }
        });
        const sTh = api.slider({
          label: '外磁场方向角 θ_H（相对 y 对称轴）', min: 0, max: 90, step: 1, value: S.thH,
          fmt: v => v.toFixed(0) + '°' + (v < 12 ? '（近轴向）' : v > 78 ? '（近面内）' : ''),
          onInput(v) { S.thH = v; S.targetThH = null; }
        });
        api.slider({
          label: '外磁场强度 H（约化单位）', min: 0.03, max: 1.2, step: 0.01, value: S.h,
          fmt: v => v.toFixed(2),
          onInput(v) { S.h = v; }
        });
        api.action('扁平圆片 m=0.25', () => sM.set(0.25));
        api.action('球体 m=1', () => sM.set(1));
        api.action('细长磁棒 m=4', () => sM.set(4));
        api.action('翻转 θ_H：0° ↔ 90°', () => { S.targetThH = S.thH < 45 ? 90 : 0; });
        updROS();

        // 椭球面点云（固定经纬度）
        const surf = [];
        for (let i = 1; i < 18; i++) for (let j = 0; j < 32; j++) {
          const th = i / 18 * Math.PI, ph = j / 32 * Math.PI * 2;
          surf.push([Math.sin(th) * Math.cos(ph), Math.cos(th), Math.sin(th) * Math.sin(ph)]);
        }

        return {
          dist: 8.8, yaw: 0.7, pitch: 0.38, autoSpeed: 0.14,
          frame(dt) {
            if (S.targetThH != null) {
              const nv = S.thH + (S.targetThH - S.thH) * Math.min(1, dt * 5);
              if (Math.abs(nv - S.targetThH) < 0.3) { nv !== S.thH; sTh.set(S.targetThH); S.targetThH = null; }
              else sTh.set(nv);
            }
            const ax = DF.ax, ay = DF.ay;
            const thR = S.thH * Math.PI / 180;
            const thM = minAngle(DF.Ny, DF.Nx, S.h, thR);
            const mDir = [Math.sin(thM), Math.cos(thM), 0];
            const hDir = [Math.sin(thR), Math.cos(thR), 0];
            const Nm = DF.Nx * Math.sin(thM) * Math.sin(thM) + DF.Ny * Math.cos(thM) * Math.cos(thM);

            const atoms = surf.map(u => ({ p: [u[0] * ax, u[1] * ay, u[2] * ax], r: 0.068, c: '#c5d8f5', glow: 0.08 }));
            // 对称轴细线
            const lines = [{ a: [0, -ay * 1.4, 0], b: [0, ay * 1.4, 0], c: '#8fb8ff', alpha: 0.28 }];
            // 外部 H 场平行箭头（左侧入射）
            const hStart = vScale(hDir, 3.1);
            for (let k = -2; k <= 2; k++) {
              const off = [0, 0, k * 0.9];
              lines.push({ a: vAdd(vScale(hDir, 2.6), off), b: vAdd(vScale(hDir, -2.6), off), c: '#38bdf8', alpha: 0.28 });
            }
            return { atoms, lines, _meta: { mDir, hDir, thM, thR, Nm, ax, ay } };
          },
          overlay(ctx, w, h, project) {
            const ax = DF.ax, ay = DF.ay, axs = DF.ax;
            const thR = S.thH * Math.PI / 180;
            const thM = minAngle(DF.Ny, DF.Nx, S.h, thR);
            const mDir = [Math.sin(thM), Math.cos(thM), 0], hDir = [Math.sin(thR), Math.cos(thR), 0];
            const Nm = DF.Nx * Math.sin(thM) * Math.sin(thM) + DF.Ny * Math.cos(thM) * Math.cos(thM);
            const M = window.MPP_3D;
            // 外场 H 箭头
            M.arrow2D(ctx, project(vScale(hDir, 4.4)), project(vScale(hDir, 2.0)), '#38bdf8', 3, 0.95);
            const hp = project(vScale(hDir, 4.5)); if (hp) M.label(ctx, hp[0], hp[1], `H 外磁场 ${S.thH.toFixed(0)}°`, '#7dd3fc', 'center', 11);
            // 内部 M 箭头与退磁场 H_d 反向箭头
            M.arrow2D(ctx, project([0, 0, 0]), project(vScale(mDir, Math.min(ax, ay) * 1.05)), '#ffd166', 4.5, 1);
            const mp = project(vScale(mDir, Math.min(ax, ay) * 1.2)); if (mp) M.label(ctx, mp[0], mp[1], 'M', '#ffe08a', 'center', 13);
            M.arrow2D(ctx, project([0, 0, 0]), project(vScale(mDir, -Math.min(1.7, Nm * S.h * 5.2) - 0.4)), '#ff5d73', 3, 0.95);
            const dp = project(vScale(mDir, -Math.min(1.7, Nm * S.h * 5.2) - 0.65));
            if (dp) M.label(ctx, dp[0], dp[1], 'H_d = −NM', '#ff8fa0', 'center', 10.5);
            // 磁极 + / −
            const poleLen = Math.sqrt(mDir[0] * mDir[0] * ax * ax + mDir[1] * mDir[1] * ay * ay);
            const pp = project(vScale(mDir, poleLen * 0.98)), pm = project(vScale(mDir, -poleLen * 0.98));
            if (pp) M.label(ctx, pp[0], pp[1] - 16, '+ 磁极', '#ff6b7c', 'center', 10.5);
            if (pm) M.label(ctx, pm[0], pm[1] + 16, '− 磁极', '#7dd3fc', 'center', 10.5);

            rAngle((thM * 180 / Math.PI).toFixed(1), '°');

            // 右下：沿对称轴 vs 面内 vs 当前方向的 M–H 曲线
            const pw = Math.min(268, w * 0.46), ph = 152, px = w - pw - 12, py = h - ph - 12;
            panel(ctx, px, py, pw, ph, 'M–H 曲线（各向退磁阻力对比）', '紫：沿对称轴 · 蓝：赤道面内 · 金：当前方向');
            const gx0 = px + 30, gx1 = px + pw - 18, gy0 = py + 34, gy1 = py + ph - 24;
            ctx.save();
            ctx.strokeStyle = 'rgba(255,255,255,.2)'; ctx.beginPath(); ctx.moveTo(gx0, gy0); ctx.lineTo(gx0, gy1); ctx.lineTo(gx1, gy1); ctx.stroke();
            const tx = H => gx0 + (H / 1.2) * (gx1 - gx0), ty = M => gy1 - M * (gy1 - gy0);
            function mCurve(fixedTheta) {
              const pts = [];
              for (let i = 0; i <= 32; i++) {
                const H = i / 32 * 1.2;
                const th = minAngle(DF.Ny, DF.Nx, H * 0.85, fixedTheta);
                // 投影到该方向上的有效磁化比例
                const proj = fixedTheta === 0 ? Math.cos(th) : Math.sin(th);
                pts.push([tx(H), ty(clamp(proj, 0, 1))]);
              }
              return pts;
            }
            plotLine(ctx, mCurve(0), '#b79cff', 2);
            plotLine(ctx, mCurve(Math.PI / 2), '#38bdf8', 2);
            const curPts = [];
            for (let i = 0; i <= 32; i++) {
              const H = i / 32 * 1.2, th = minAngle(DF.Ny, DF.Nx, H, thR);
              const proj = Math.cos(th - thR); // 沿外场方向的有效磁化分量
              curPts.push([tx(H), ty(clamp(proj, 0, 1))]);
            }
            plotLine(ctx, curPts, '#ffd166', 2.3);
            const mx = tx(S.h), my = ty(clamp(Math.cos(thM - thR), 0, 1));
            ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(mx, my, 4, 0, 6.28); ctx.fill();
            ctx.fillStyle = 'rgba(220,235,255,.7)'; ctx.font = '10px sans-serif'; ctx.textAlign = 'right'; ctx.fillText('H →', gx1, gy1 + 14);
            ctx.restore();
          }
        };
      });
    }
  };

  /* ============================================================
     7. bire3d · 3D 双折射与偏振检验（光 4-3）
     ============================================================ */
  const bire3D = {
    id: 'bire3d', ch: 4, is3D: true,
    title: '3D 晶体双折射 · o光与e光分裂',
    subtitle: '一束光进去，两束光出来，而且它们的电振动方向互相垂直',
    desc: '在三维单轴晶体主截面内精确求解波法线折射与光线离散角（ray walk-off），沿 o 光和 e 光路径绘制互相垂直的三维电场振动波。旋转出口偏振片 θ，观察屏上两个光斑强度此消彼长——直接验证两束光都是线偏振光且偏振方向正交。',
    formula: 'n_1\\sin\\theta_1=n_2\\sin\\theta_2',
    points: [
      'o 光（寻常光）符合折射定律 $n_1\\sin\\theta_1=n_2\\sin\\theta_2$，折射率恒为 $n_o$；其振动方向垂直于主截面。',
      'e 光（非常光）不满足简单折射定律，有效折射率随方向在 $n_o$ 与 $n_e$ 间变化；其振动方向在主截面内。',
      'o 光与 e 光都是线偏振光且振动方向互相垂直：通过偏振片时，两束光强度按 $\\cos^2$ 投影交替消光（马吕斯定律）。'
    ],
    tries: ['默认 θ=45° 时两束出射光强度接近；把偏振片角度转到 0°，屏上只剩 o 光亮点', '把 θ 从 0° 连续转到 180°：两个光斑一明一暗、此消彼长，绝不会同时全亮', '把光轴倾角 α 调成 0°（光轴平行界面法线）再改变入射角 i，观察主截面内 e 光仍偏离 o 光（斜入射时）'],
    sec: '4-3',
    spark: makeSpark((ctx, t) => {
      ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(-80, -6); ctx.lineTo(-10, 4); ctx.lineTo(80, 4); ctx.stroke();
      ctx.strokeStyle = '#ffb340'; ctx.beginPath(); ctx.moveTo(-10, 4); ctx.lineTo(80, -22); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 1.2; ctx.strokeRect(-18, -32, 40, 64);
    }),
    mount(root, opts) {
      return mountShell(root, bire3D, opts, api => {
        const no = 1.50, XIN = -1.25, XOUT = 1.25;
        const S = { inc: 14, alpha: 45, pol: 45, ne: 1.85 };
        // 求解波法线方向与光线方向（x-y 主截面）
        function solveRays() {
          const iRad = S.inc * Math.PI / 180;
          const alphaRad = S.alpha * Math.PI / 180;
          const dirIn = [Math.cos(iRad), -Math.sin(iRad), 0];
          const Pin = [XIN, -0.36 * 3.35 * Math.tan(iRad), 0];

          // o 光
          const rO = Math.asin(clamp(Math.sin(iRad) / no, -1, 1));
          const wo = [Math.cos(rO), -Math.sin(rO), 0];

          // e 光波法线满足 n_eff(φ)*sin(φ) = sin(i)
          function neff(phi) {
            const beta = phi - alphaRad; // φ 与 -α（光轴极角 -α）的夹角
            const cb = Math.cos(beta), sb = Math.sin(beta);
            return Math.sqrt(1 / (cb * cb / (no * no) + sb * sb / (S.ne * S.ne)));
          }
          let lo = 0.0005, hi = Math.PI * 0.495;
          const target = Math.sin(iRad);
          for (let k = 0; k < 70; k++) {
            const mid = (lo + hi) / 2;
            if (neff(mid) * Math.sin(mid) < target) lo = mid; else hi = mid;
          }
          const phiE = (lo + hi) / 2;
          const we = [Math.cos(phiE), -Math.sin(phiE), 0];
          // 光线方向（能量方向）= K(φ)=n(φ)w(φ) 法线面法向：取垂直于 dK/dφ 且朝前的方向
          const eps = 1e-4;
          const nP = neff(phiE + eps), nM = neff(phiE - eps);
          const kP = [nP * Math.cos(phiE + eps), -nP * Math.sin(phiE + eps)];
          const kM = [nM * Math.cos(phiE - eps), -nM * Math.sin(phiE - eps)];
          const dx = kP[0] - kM[0], dy = kP[1] - kM[1];
          let nx = -dy, ny = dx;
          if (nx < 0) { nx = -nx; ny = -ny; }
          // 确保法向与 K 同向半球
          if (nx * Math.cos(phiE) - ny * Math.sin(phiE) < 0) { nx = -nx; ny = -ny; }
          const nl = Math.hypot(nx, ny) || 1;
          const dirE_ray = [nx / nl, ny / nl, 0];

          const tOo = (XOUT - Pin[0]) / wo[0], tOe = (XOUT - Pin[0]) / dirE_ray[0];
          const PoutO = vAdd(Pin, vScale(wo, tOo)), PoutE = vAdd(Pin, vScale(dirE_ray, tOe));

          // 振动方向：o 光垂直主截面 = z 轴；e 光在主截面内且垂直于波法线 we
          const polO = [0, 0, 1];
          let polE = [we[1], -we[0], 0]; polE = vNorm(polE);
          // 偏振片透振轴（垂直于出射方向 dirIn）：出射回空气后 e 光振动在主截面内垂直 dirIn，即 u1；o 光仍沿 z
          const u1 = [Math.sin(iRad), Math.cos(iRad), 0];
          const thPol = S.pol * Math.PI / 180;
          const tPol = vNorm(vAdd(vScale([0, 0, 1], Math.cos(thPol)), vScale(u1, Math.sin(thPol))));
          // 出射光精确正交且均垂直于出射波法线，严格服从马吕斯定律 I∝cos²
          const Io = Math.cos(thPol) * Math.cos(thPol);
          const Ie = Math.sin(thPol) * Math.sin(thPol);
          return { dirIn, Pin, wo, dirE_ray, we, PoutO, PoutE, polO, polE, tPol, Io, Ie, phiE };
        }

        const rRo = api.ro('o 光折射角', '', '°');
        const rRe = api.ro('e 光光线角', '', '°');
        const rIo = api.ro('o 光出射强度', '', '%');
        const rIe = api.ro('e 光出射强度', '', '%');

        api.slider({ label: '入射角 i（0° = 垂直界面入射）', min: 0, max: 38, step: 0.5, value: S.inc, fmt: v => v.toFixed(1) + '°', onInput(v) { S.inc = v; } });
        api.slider({ label: '光轴倾角 α（相对界面法线）', min: 0, max: 80, step: 1, value: S.alpha, fmt: v => v.toFixed(0) + '°', onInput(v) { S.alpha = v; } });
        const sPol = api.slider({ label: '偏振片转角 θ（0° 只透 o 光方向）', min: 0, max: 180, step: 1, value: S.pol, fmt: v => v.toFixed(0) + '°', onInput(v) { S.pol = v; updateDial(); } });
        api.slider({ label: 'e 光主折射率 n_e（n_o 固定 1.50）', min: 1.45, max: 2.05, step: 0.01, value: S.ne, fmt: v => v.toFixed(2), onInput(v) { S.ne = v; } });
        api.action('θ=0° 纯 o 光', () => sPol.set(0));
        api.action('θ=90° 纯 e 光', () => sPol.set(90));
        api.action('θ=45° 等强双光', () => sPol.set(45));

        const controls = api.wrap.querySelector('.s3d-controls');
        const dialBox = elDial();
        controls.appendChild(dialBox);
        const dial = dialBox.querySelector('.bire-dial');
        const note = dialBox.querySelector('.bire-angle');
        const needle = dialBox.querySelector('.bire-needle');
        const intensity = dialBox.querySelectorAll('.bire-meter');
        let pointer = null;

        function elDial() {
          const box = document.createElement('div');
          box.className = 's3d-slider bire-dial-box';
          box.innerHTML = `<div class="s3d-slider-top"><span>拖动检偏转盘</span><b class="bire-angle"></b></div>
            <div class="bire-dial-layout">
              <div class="bire-dial" role="slider" tabindex="0" aria-label="检偏转盘" aria-valuemin="0" aria-valuemax="180">
                <span class="bire-dial-arc"></span><span class="bire-needle"></span><i></i>
                <span class="bire-dial-ticks" aria-hidden="true"><span>0°</span><span>90°</span><span>180°</span></span>
              </div>
              <div class="bire-intensity" aria-label="光屏相对强度">
                <div class="bire-meter bire-meter-o"><span>o 光</span><i><b></b></i><output></output></div>
                <div class="bire-meter bire-meter-e"><span>e 光</span><i><b></b></i><output></output></div>
              </div>
            </div>`;
          return box;
        }

        function updateDial() {
          const angle = S.pol;
          const radians = angle * Math.PI / 180;
          const values = [Math.cos(radians) ** 2, Math.sin(radians) ** 2];
          note.textContent = `${angle}°`;
          dial.setAttribute('aria-valuenow', angle);
          dial.setAttribute('aria-valuetext', `${angle} 度`);
          needle.style.transform = `rotate(${180 + angle}deg)`;
          intensity.forEach((row, idx) => {
            const percentage = `${Math.round(values[idx] * 100)}%`;
            row.querySelector('b').style.width = percentage;
            row.querySelector('output').textContent = percentage;
          });
        }

        function angleFromPointer(event) {
          const rect = dial.getBoundingClientRect();
          const x = (event.clientX - rect.left) * dial.offsetWidth / rect.width - 51;
          const y = 44 - (event.clientY - rect.top) * dial.offsetHeight / rect.height;
          if (Math.hypot(x, y) < 7) return;
          sPol.set(Math.round(180 - Math.atan2(Math.max(y, 0), x) * 180 / Math.PI));
        }

        dial.addEventListener('pointerdown', event => {
          if (event.button !== 0 || pointer !== null) return;
          pointer = event.pointerId;
          dial.focus(); dial.setPointerCapture(pointer);
          angleFromPointer(event);
        });
        dial.addEventListener('pointermove', event => {
          if (event.pointerId === pointer) angleFromPointer(event);
        });
        dial.addEventListener('lostpointercapture', () => { pointer = null; });
        dial.addEventListener('keydown', event => {
          const values = { ArrowLeft: S.pol - 1, ArrowDown: S.pol - 1, ArrowRight: S.pol + 1,
            ArrowUp: S.pol + 1, PageUp: S.pol + 10, PageDown: S.pol - 10, Home: 0, End: 180 };
          if (!Object.prototype.hasOwnProperty.call(values, event.key)) return;
          event.preventDefault();
          sPol.set(clamp(values[event.key], 0, 180));
        });
        updateDial();

        const O = '#56d8ff', E = '#ffb64a', screenX = 4.1, analyzerX = 2.46;
        const Z = [0, 0, 1];
        const midpoint = (a, b) => vScale(vAdd(a, b), 0.5);
        const atX = (p, direction, x) => vAdd(p, vScale(direction, (x - p[0]) / direction[0]));
        const toPlane = (p, direction, center) => vAdd(p, vScale(direction, vDot(vSub(center, p), direction)));
        let scene;

        function newOptics() {
          const R = solveRays();
          const n = R.dirIn, u = [-n[1], n[0], 0];
          const source = atX(R.Pin, n, -4.08);
          const analyzer = midpoint(atX(R.PoutO, n, analyzerX), atX(R.PoutE, n, analyzerX));
          const throughO = toPlane(R.PoutO, n, analyzer), throughE = toPlane(R.PoutE, n, analyzer);
          const hitO = atX(R.PoutO, n, screenX), hitE = atX(R.PoutE, n, screenX);
          const screen = midpoint(hitO, hitE);
          const height = Math.max(0.96, Math.abs(hitO[1] - hitE[1]) / 2 + 0.45);
          return { R, n, u, source, analyzer, throughO, throughE, hitO, hitE, screen, height };
        }

        function surface(points, c, alpha) { return { points, c, alpha }; }
        function cuboid(faces, bounds, colors, alpha) {
          const [x0, x1, y0, y1, z0, z1] = bounds;
          const corners = [[x0,y0,z0],[x1,y0,z0],[x1,y1,z0],[x0,y1,z0],[x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]];
          const sides = [[0,1,2,3],[4,7,6,5],[0,4,5,1],[2,6,7,3],[0,3,7,4],[1,5,6,2]];
          sides.forEach((side, i) => faces.push(surface(side.map(k => corners[k]), colors[i % colors.length], alpha)));
        }

        function wheelPoint(center, u, angle, radius) {
          return vAdd(center, vAdd(vScale(u, radius * Math.cos(angle)), vScale(Z, radius * Math.sin(angle))));
        }

        function ring(faces, lines, center, u, outer, inner, color, glass) {
          const count = 28, tau = Math.PI * 2;
          for (let i = 0; i < count; i++) {
            const left = i / count * tau, right = (i + 1) / count * tau;
            const a = wheelPoint(center, u, left, outer), b = wheelPoint(center, u, right, outer);
            const c = wheelPoint(center, u, right, inner), d = wheelPoint(center, u, left, inner);
            faces.push(surface([a,b,c,d], color, 0.8));
            if (glass) faces.push(surface([center,d,c], glass, 0.10));
            lines.push({ a, b, c: '#a5bad1', alpha: 0.74 }, { a: d, b: c, c: '#bcd3ee', alpha: 0.52 });
          }
        }

        return {
          dist: 12.6, yaw: 0.42, pitch: 0.22, autoRotate: false,
          views: [{ label: '实验台', yaw: 0.42, pitch: 0.22 }, { label: '主截面', yaw: 0, pitch: 0 },
            { label: '看光屏', yaw: 0.94, pitch: 0.06 }],
          frame() {
            scene = newOptics();
            const { R, n, u, source, analyzer, screen, height } = scene;
            const oAng = Math.asin(Math.sin(S.inc * Math.PI / 180) / no) * 180 / Math.PI;
            const eAng = Math.atan2(-R.dirE_ray[1], R.dirE_ray[0]) * 180 / Math.PI;
            rRo(oAng.toFixed(1), '°'); rRe(eAng.toFixed(1), '°');
            rIo((R.Io * 100).toFixed(0), '%'); rIe((R.Ie * 100).toFixed(0), '%');

            const glass = [XIN, XOUT, -2.35, 1.48, -1.0, 1.0];
            const lines = boxLines(...glass, '#a9e8ff', 0.74);
            const faces = [];
            cuboid(faces, glass, ['#26809c','#47c0df','#1d6388','#a0eaff','#4cbbdd','#6c92fa'], 0.16);
            cuboid(faces, [-1.55, 1.55, -2.54, -2.35, -1.25, 1.25], ['#29455e','#294f6c','#1b344c','#6a859e'], 0.93);
            const analyzerRadius = Math.max(0.88, Math.hypot(...vSub(scene.throughO, analyzer)) + 0.28);
            ring(faces, lines, analyzer, u, analyzerRadius + 0.09, analyzerRadius, '#718197', '#dc8fff');
            const analyzerPostEnd = vSub(analyzer, vScale(u, analyzerRadius + 0.1));
            cuboid(faces, [analyzerPostEnd[0]-0.09,analyzerPostEnd[0]+0.09,analyzerPostEnd[1]-0.35,analyzerPostEnd[1],-0.12,0.12], ['#4c6580','#334c69'], 0.94);

            const back = vSub(source, vScale(n, 0.62));
            for (let i = 0; i < 16; i++) {
              const a = i / 16 * Math.PI * 2, b = (i + 1) / 16 * Math.PI * 2;
              faces.push(surface([wheelPoint(back,u,a,0.21),wheelPoint(back,u,b,0.21),wheelPoint(source,u,b,0.21),wheelPoint(source,u,a,0.21)], i < 8 ? '#536c89' : '#263b54', 0.94));
            }
            ring(faces, lines, source, u, 0.23, 0.13, '#8198b3', '#e6f5ff');

            const frame = [screenX, screenX + 0.14, screen[1]-height-0.08, screen[1]+height+0.08, -0.91, 0.91];
            cuboid(faces, frame, ['#22374f','#465d72','#354e69','#657e98'], 0.59);
            lines.push(...boxLines(...frame, '#9db4cc', 0.61));
            for (let j = -3; j <= 3; j++) {
              const z = j * 0.22, y = screen[1] + j * height / 4;
              lines.push({a:[screenX-0.015,screen[1]-height,z],b:[screenX-0.015,screen[1]+height,z],c:'#a1c9e6',alpha:0.23});
              lines.push({a:[screenX-0.015,y,-0.88],b:[screenX-0.015,y,0.88],c:'#a1c9e6',alpha:0.23});
            }
            return { atoms: [], lines, faces };
          },
          overlay(ctx, w, h, project, cam, time = 0) {
            const M = window.MPP_3D;
            const { R, source, analyzer, throughO, throughE, hitO, hitE, screen, height } = scene;
            const dark = 0.0001;

            function beam(a, b, color, intensity, width) {
              if (intensity < dark) return;
              const p = project(a), q = project(b);
              if (!p || !q) return;
              ctx.save();
              ctx.lineCap = 'round'; ctx.strokeStyle = color; ctx.shadowColor = color;
              ctx.shadowBlur = 13; ctx.globalAlpha = intensity * 0.25; ctx.lineWidth = width * 3;
              ctx.beginPath(); ctx.moveTo(p[0],p[1]); ctx.lineTo(q[0],q[1]); ctx.stroke();
              ctx.shadowBlur = 5; ctx.globalAlpha = intensity; ctx.lineWidth = width;
              ctx.stroke(); ctx.restore();
            }

            beam(source, R.Pin, '#f2f8ff', 0.9, 2.3);
            beam(R.Pin, R.PoutO, O, 0.87, 2.6);
            beam(R.Pin, R.PoutE, E, 0.87, 2.6);
            beam(R.PoutO, throughO, O, 0.88, 2.6);
            beam(R.PoutE, throughE, E, 0.88, 2.6);
            beam(throughO, hitO, O, R.Io, 1.5 + 1.6 * R.Io);
            beam(throughE, hitE, E, R.Ie, 1.5 + 1.6 * R.Ie);

            const cTheta = S.alpha * Math.PI / 180;
            const axis = [Math.cos(cTheta), -Math.sin(cTheta), 0];
            M.arrow2D(ctx, project(vScale(axis,-1.1)), project(vScale(axis,1.38)), '#87e9ac', 1.6, 0.83);
            M.arrow2D(ctx, project(vAdd(analyzer,vScale(R.tPol,-0.67))), project(vAdd(analyzer,vScale(R.tPol,0.67))), '#f0a7ff', 2.1, 0.91);

            function wave(p, direction, polarization, endsAt, color) {
              const length = Math.hypot(...vSub(endsAt,p));
              const samples = [];
              for (let i = 0; i <= 56; i++) {
                const d = i / 56 * length;
                const wiggle = Math.sin(d * 7.5 - time * 5.0) * Math.sin(i / 56 * Math.PI) * 0.31;
                samples.push(project(vAdd(vAdd(p,vScale(direction,d)),vScale(polarization,wiggle))));
              }
              plotLine(ctx,samples,color,1.18);
            }

            wave(R.Pin,R.wo,R.polO,R.PoutO,'#baf3ff');
            wave(R.Pin,R.dirE_ray,R.polE,R.PoutE,'#ffe0a2');

            const projectedHits = [project(hitO),project(hitE)];
            [[projectedHits[0],R.Io,O,'o'],[projectedHits[1],R.Ie,E,'e']].forEach(([p,i,c,name], index) => {
              if (!p || i < dark) return;
              const rad = 8 + 12 * i;
              ctx.save();
              ctx.globalCompositeOperation = 'lighter';
              const halo = ctx.createRadialGradient(p[0],p[1],0,p[0],p[1],rad);
              halo.addColorStop(0,M.rgbaCss(c,i));
              halo.addColorStop(0.24,M.rgbaCss(c,i * 0.8));
              halo.addColorStop(1,M.rgbaCss(c,0));
              ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(p[0],p[1],rad,0,Math.PI*2); ctx.fill();
              ctx.globalAlpha = i;
              ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(p[0],p[1],1.6 + 2*i,0,Math.PI*2); ctx.fill();
              ctx.restore();
              const other = projectedHits[1-index];
              if (i >= 0.12 && (!other || Math.hypot(other[0]-p[0],other[1]-p[1]) > 22)) {
                M.label(ctx,p[0]+(index ? 10 : -10),p[1]-9,name,c,index ? 'left' : 'right',11);
              }
            });

            function station(position, title, color) {
              const p = project(position);
              if (!p || p[0] < 32 || p[0] > w-32 || p[1] < 24 || p[1] > h-34) return;
              M.label(ctx,p[0],p[1],title,color,'center',w < 560 ? 9.5 : 11);
            }

            station([-0.8,1.78,0.54],'双折射晶体','#c9ecff');
            station(vAdd(analyzer,[0,1.28,0]),`检偏 ${S.pol}°`,'#ffd5fb');
            if (w > 340) station(vAdd(screen,[0,height+0.3,0]),'光屏','#dceeff');
          }
        };
      });
    }
  };

  /* ============================================================
     8. shg3d · 3D 非线性光学二倍频（光 4-15）
     ============================================================ */
  const shg3D = {
    id: 'shg3d', ch: 4, is3D: true,
    title: '3D 非线性光学 · 二倍频“变出”新颜色',
    subtitle: '1064 nm 红外激光穿过非线性晶体，出来一束 532 nm 绿光——它不是变出来的，是 E² 项算出来的',
    desc: '强光下极化强度不再与电场成正比：二阶非线性项 E² 会产生 cos(2ωt) 成分。三维晶体内部同步展示基频波与逐渐累积的二次谐波，右侧探测器实时读出倍频光强。拨动相位失配 Δk 观察马赫-曾德尔式的 sinc² 包络，一键恢复相位匹配。',
    formula: 'E^2=E_0^2\\cos^2\\omega t=\\frac{1}{2}E_0^2(1+\\cos2\\omega t)',
    points: [
      '线性光学中 $P=\\varepsilon_0\\chi^{(1)}E$；强光下展开为 $P=\\varepsilon_0\\chi^{(1)}E+\\varepsilon_0\\chi^{(2)}E^2+\\cdots$。',
      '二次项 $\\chi^{(2)}E^2$ 展开后包含 $2\\omega$ 频率分量，从而把单一频率基频光转换为二倍频光（倍频效应）。',
      '倍频转换效率正比于 $\\chi^{(2)2}L^2\\mathrm{sinc}^2(\\Delta kL/2)$：只有相位匹配 $\\Delta k\\approx0$ 时，新生成的 $2\\omega$ 光才能沿程相干叠加。'
    ],
    tries: ['点「相位匹配 (Δk=0)」后看晶体内绿色 2ω 波振幅一路单调增长，右端绿光最强', '拖动「相位失配 Δk」慢慢增大：内部绿波开始一涨一落周期性交换能量，出口强度沿 sinc² 曲线起伏', '切换波长预设「1064→532」与「800→400」，观察从红外到可见绿光、近红外到紫外蓝紫光的颜色跃迁'],
    sec: '4-15',
    spark: makeSpark((ctx, t) => {
      ctx.strokeStyle = '#ff4d4d'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-80, 0); ctx.lineTo(0, 0); ctx.stroke();
      ctx.strokeStyle = '#39e75f'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(80, 0); ctx.stroke();
    }),
    mount(root, opts) {
      return mountShell(root, shg3D, opts, api => {
        const S = { lam: 1064, chi2: 0.65, dk: 0, t: 0, pmTarget: null };
        const XIN = -1.15, XOUT = 1.15, L = XOUT - XIN;
        function sinc(z) { return Math.abs(z) < 1e-6 ? 1 : Math.sin(z) / z; }
        function efficiency(dk = S.dk) { return S.chi2 * S.chi2 * Math.pow(sinc(dk * L * 0.5), 2); }

        // 非线性晶体内的原子点
        const lat = [];
        for (let x = -1; x <= 1; x++) for (let y = -2; y <= 2; y++) for (let z = -2; z <= 2; z++) lat.push([x * 0.85, y * 0.45, z * 0.45]);

        const rLam = api.ro('基频波长 λ₁', '1064', 'nm');
        const rShg = api.ro('倍频波长 λ₂ = λ₁/2', '532', 'nm');
        const rEta = api.ro('相对倍频强度 I₂ω', '100', '%');
        const rPM = api.ro('相位匹配状态', '完全匹配 Δk=0', '');

        const sLam = api.slider({
          label: '基频波长 λ₁（倍频波长自动减半）', min: 700, max: 1100, step: 2, value: S.lam,
          fmt: v => v.toFixed(0) + ' nm → ' + (v / 2).toFixed(0) + ' nm',
          onInput(v) { S.lam = v; updROS(); }
        });
        api.slider({ label: '二阶非线性极化率 χ⁽²⁾', min: 0, max: 1, step: 0.01, value: S.chi2, fmt: v => Math.round(v * 100) + '%', onInput(v) { S.chi2 = v; updROS(); } });
        const sDK = api.slider({
          label: '相位失配量 Δk（0 = 完美相位匹配）', min: 0, max: 12, step: 0.1, value: S.dk,
          fmt: v => v.toFixed(1),
          onInput(v) { S.dk = v; updROS(); }
        });
        function updROS() {
          const shgNm = S.lam / 2, eta = efficiency();
          rLam(S.lam.toFixed(0), 'nm'); rShg(shgNm.toFixed(0), 'nm');
          rEta((clamp(eta, 0, 1) * 100).toFixed(0), '%');
          rPM(S.dk < 0.25 ? '✓ 相位匹配' : S.dk < 2.0 ? '轻微失配' : '明显失配 · 相干抵消', '');
        }
        api.action('✦ 一键相位匹配 (Δk=0)', () => { S.pmTarget = 0; }, 'primary');
        api.action('1064 → 532 nm（绿光）', () => sLam.set(1064));
        api.action('800 → 400 nm（紫光）', () => sLam.set(800));
        api.action('860 → 430 nm（蓝光）', () => sLam.set(860));
        updROS();

        return {
          dist: 10.2, yaw: 0.55, pitch: 0.3, autoSpeed: 0.08,
          frame(dt, t) {
            S.t += dt;
            if (S.pmTarget != null) {
              const nv = S.dk + (S.pmTarget - S.dk) * Math.min(1, dt * 6);
              if (Math.abs(nv - S.pmTarget) < 0.02) { S.pmTarget = null; sDK.set(S.pmTarget === null ? 0 : nv); }
              else sDK.set(nv);
            }
            updROS();
            const atoms = lat.map((p, i) => ({ p, r: 0.07, c: '#a78bfa', glow: 0.2 + 0.2 * Math.sin(S.t * 5 + i) }));
            const lines = boxLines(XIN, XOUT, -1.3, 1.3, -1.3, 1.3, '#c4b5fd', 0.42);
            // 输出处能量粒子
            const eff = efficiency();
            for (let i = 0; i < 18; i++) {
              const fx = ((S.t * 1.3 + i / 18) % 1) * 2.6 + XOUT;
              atoms.push({ p: [fx, Math.sin(i * 2.1 + S.t) * 0.14, Math.cos(i * 1.7 + S.t) * 0.14], r: 0.05 + eff * 0.07, c: nmToHex(S.lam / 2), glow: 0.5 + eff * 0.5 });
            }
            return { atoms, lines };
          },
          overlay(ctx, w, h, project) {
            const M = window.MPP_3D, t = S.t;
            const baseCol = S.lam > 760 ? '#ff3b47' : nmToHex(S.lam);
            const shgCol = nmToHex(S.lam / 2);
            function glowBeam(a, b, col, wpx, alpha) {
              const p0 = project(a), p1 = project(b); if (!p0 || !p1) return;
              ctx.save(); ctx.strokeStyle = col; ctx.lineCap = 'round'; ctx.globalAlpha = alpha;
              ctx.shadowColor = col; ctx.shadowBlur = 16; ctx.lineWidth = wpx;
              ctx.beginPath(); ctx.moveTo(p0[0], p0[1]); ctx.lineTo(p1[0], p1[1]); ctx.stroke(); ctx.restore();
            }
            // 基频入射光（左侧粗红/光束）
            glowBeam([-4.7, 0, 0], [XIN, 0, 0], baseCol, 6, 0.95);
            // 晶体内残余基频（部分能量转移给倍频）
            const eta = efficiency();
            glowBeam([XIN, 0, 0], [XOUT, 0, 0], baseCol, 5, 0.85 - eta * 0.45);
            glowBeam([XOUT, 0, 0], [4.6, 0, 0], baseCol, 4, 0.35 + 0.3 * (1 - eta));
            // 倍频光束：强度随 χ² 与 sinc² 变化
            glowBeam([XIN, 0.02, 0], [XOUT, 0.02, 0], shgCol, 2 + eta * 7, 0.35 + eta * 0.65);
            glowBeam([XOUT, 0.02, 0], [4.6, 0.02, 0], shgCol, 1 + eta * 9, 0.2 + eta * 0.8);

            // 三维光波曲线：入射基频与晶体内生长的 2ω 波
            const k1 = 5.2, om = 8.0;
            const inPts = [];
            for (let i = 0; i <= 70; i++) { const x = -4.6 + i / 70 * (4.6 + XIN); inPts.push(project([x, Math.sin(x * k1 - t * om) * 0.48, 0])); }
            plotLine(ctx, inPts.filter(Boolean), baseCol, 2);
            // 晶体内 2ω 振幅累积（含 Δk 失配导致的能量往返振荡）
            const w2Pts = [];
            for (let i = 0; i <= 120; i++) {
              const x = XIN + i / 120 * L, xi = x - XIN;
              const amp = S.chi2 * (S.dk > 0.02 ? Math.abs(Math.sin(S.dk * xi / 2)) / (S.dk / 2) * 0.9 : xi * 1.4) * 0.52;
              w2Pts.push(project([x, Math.sin(x * k1 * 2 - t * om * 2) * Math.min(0.95, amp), 0]));
            }
            plotLine(ctx, w2Pts.filter(Boolean), shgCol, 2.1);
            // 出射 2ω 波
            const outPts = [];
            const outAmp = Math.min(0.85, 0.22 + eta * 0.62);
            for (let i = 0; i <= 80; i++) { const x = XOUT + i / 80 * (4.6 - XOUT); outPts.push(project([x, Math.sin(x * k1 * 2 - t * om * 2) * outAmp, 0])); }
            plotLine(ctx, outPts.filter(Boolean), shgCol, 2.2);

            // 晶体内偶极子非线性响应小标签
            const t1 = project([-3.6, 1.3, 0]); if (t1) M.label(ctx, t1[0], t1[1], `基频波 ω（λ=${S.lam.toFixed(0)}nm）`, baseCol, 'center', 11);
            const t2 = project([3.4, 1.3, 0]); if (t2) M.label(ctx, t2[0], t2[1], `倍频波 2ω（λ=${(S.lam / 2).toFixed(0)}nm）`, shgCol, 'center', 11);

            // 左下：E² 展开波形图（窄屏优先保证 3D 视野）
            const ph = 146, py = h - ph - 12;
            if (w >= 540) {
            const pw = Math.min(270, w * 0.44), px = 12;
            panel(ctx, px, py, pw, ph, 'E² 非线性极化项的频谱拆解', '绿线含直流分量 + 2ω 交变分量，正是倍频来源');
            const gx0 = px + 26, gx1 = px + pw - 14, gy0 = py + 32, gy1 = py + ph - 24;
            ctx.save();
            const tx = f => gx0 + f * (gx1 - gx0), ty = v => gy0 + (1 - v) / 2 * (gy1 - gy0);
            ctx.strokeStyle = 'rgba(255,255,255,.18)'; ctx.beginPath(); ctx.moveTo(gx0, ty(0)); ctx.lineTo(gx1, ty(0)); ctx.stroke();
            const eCurve = [], e2Curve = [];
            for (let i = 0; i <= 120; i++) { const f = i / 120, phs = f * Math.PI * 4; eCurve.push([tx(f), ty(Math.cos(phs))]); e2Curve.push([tx(f), ty(Math.cos(phs) * Math.cos(phs))]); }
            plotLine(ctx, eCurve, 'rgba(255,95,105,.8)', 1.5);
            plotLine(ctx, e2Curve, shgCol, 2.2);
            ctx.fillStyle = 'rgba(220,235,255,.7)'; ctx.font = '10px sans-serif'; ctx.textAlign = 'left';
            ctx.fillText('红线：E=cos ωt   绿线：E²=cos²ωt', gx0, gy1 + 14);
            ctx.restore();
            }

            // 右下：sinc² 相位匹配曲线
            const pw2 = Math.min(205, w * 0.34), px2 = w - pw2 - 12;
            panel(ctx, px2, py, pw2, ph, 'sinc² 相位匹配包络', '失配 Δk 越大，相干叠加越弱');
            const hx0 = px2 + 20, hx1 = px2 + pw2 - 14, hy0 = py + 32, hy1 = py + ph - 24;
            ctx.save();
            ctx.strokeStyle = 'rgba(255,255,255,.18)'; ctx.beginPath(); ctx.moveTo(hx0, hy1); ctx.lineTo(hx1, hy1); ctx.stroke();
            const pts = [];
            for (let i = 0; i <= 100; i++) {
              const d = i / 100 * 14;
              pts.push([hx0 + i / 100 * (hx1 - hx0), hy1 - Math.pow(sinc(d * L * 0.5), 2) * (hy1 - hy0 - 6)]);
            }
            plotLine(ctx, pts, shgCol, 2);
            const cx = hx0 + (S.dk / 14) * (hx1 - hx0), cy = hy1 - efficiency() * (hy1 - hy0 - 6);
            ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(cx, cy, 4, 0, 6.28); ctx.fill();
            ctx.restore();
          }
        };
      });
    }
  };

  const newSims = [lattice3D, flash3D, fermi3D, meissner3D, ising3D, shape3D, bire3D, shg3D];
  window.MPP_3D_SIMS = newSims;
  window.MPP_SIMS = window.MPP_SIMS || {};
  // 兼容原站 sparkPoints：spark 为归一化折线 [[x,y],...]；卡片另用 experience.js 的实时微缩画布
  function polySpark(ch, seed) {
    const pts = [];
    for (let i = 0; i < 24; i++) {
      const x = i / 23, y = 0.5 + 0.3 * Math.sin(x * 6.28 + seed) * Math.cos(x * 3.14 * (ch % 2 + 1)) + (ch === 4 ? 0.18 * Math.sin(x * 18) : 0);
      pts.push([x, clamp(y, 0.05, 0.95)]);
    }
    return pts;
  }
  newSims.forEach((s, idx) => { s.spark = polySpark(s.ch, idx); s.liveThumb = true; window.MPP_SIMS[s.id] = s; });
})();
