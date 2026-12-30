/* ============================================================
   四象微观宇宙 · 零依赖 3D 渲染引擎 (WebGL 实例化球体 + 2D 全息覆盖层)
   完全离线 / file:// 可用，内置 Canvas2D 软渲染兜底与剧场模式。
   ============================================================ */
(function () {
  'use strict';
  const DEG = Math.PI / 180;

  function hexRgb(h) {
    if (Array.isArray(h)) {
      const k = h[0] > 1 || h[1] > 1 || h[2] > 1 ? 1 / 255 : 1;
      return [h[0] * k, h[1] * k, h[2] * k];
    }
    const s = String(h || '#ffffff').trim();
    if (s.indexOf('rgb') === 0) {
      const m = s.match(/[\d.]+/g);
      if (m && m.length >= 3) return [Number(m[0]) / 255, Number(m[1]) / 255, Number(m[2]) / 255];
      return [0.5, 0.5, 0.5];
    }
    let hex = s.replace('#', '');
    if (hex.length === 3) hex = hex[0] + hex[0] + hex[1] + hex[1] + hex[2] + hex[2];
    const n = parseInt(hex.slice(0, 6), 16);
    if (!isFinite(n)) return [1, 1, 1];
    return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
  }
  function rgbaCss(h, a) {
    const c = hexRgb(h);
    return `rgba(${Math.round(c[0] * 255)},${Math.round(c[1] * 255)},${Math.round(c[2] * 255)},${a == null ? 1 : a})`;
  }
  function mixHex(h1, h2, t) {
    const a = hexRgb(h1), b = hexRgb(h2), k = Math.max(0, Math.min(1, t));
    return `rgb(${Math.round((a[0] + (b[0] - a[0]) * k) * 255)},${Math.round((a[1] + (b[1] - a[1]) * k) * 255)},${Math.round((a[2] + (b[2] - a[2]) * k) * 255)})`;
  }

  /* ---------- 4x4 矩阵 (column-major) ---------- */
  function perspective(fovy, aspect, near, far) {
    const f = 1 / Math.tan(fovy / 2), nf = 1 / (near - far);
    return new Float32Array([
      f / aspect, 0, 0, 0,
      0, f, 0, 0,
      0, 0, (far + near) * nf, -1,
      0, 0, 2 * far * near * nf, 0
    ]);
  }
  function lookAt(eye, center, up) {
    let zx = eye[0] - center[0], zy = eye[1] - center[1], zz = eye[2] - center[2];
    let l = Math.hypot(zx, zy, zz) || 1; zx /= l; zy /= l; zz /= l;
    let xx = up[1] * zz - up[2] * zy, xy = up[2] * zx - up[0] * zz, xz = up[0] * zy - up[1] * zx;
    l = Math.hypot(xx, xy, xz) || 1; xx /= l; xy /= l; xz /= l;
    const yx = zy * xz - zz * xy, yy = zz * xx - zx * xz, yz = zx * xy - zy * xx;
    return new Float32Array([
      xx, yx, zx, 0,
      xy, yy, zy, 0,
      xz, yz, zz, 0,
      -(xx * eye[0] + xy * eye[1] + xz * eye[2]),
      -(yx * eye[0] + yy * eye[1] + yz * eye[2]),
      -(zx * eye[0] + zy * eye[1] + zz * eye[2]), 1
    ]);
  }

  const VS_SPHERE = `
attribute vec2 aCorner;
attribute vec3 iPos;
attribute float iRadius;
attribute vec3 iColor;
attribute float iGlow;
uniform mat4 uProj;
uniform mat4 uView;
varying vec2 vUv;
varying vec3 vColor;
varying float vGlow;
void main(){
  vUv = aCorner;
  vColor = iColor;
  vGlow = iGlow;
  vec4 mv = uView * vec4(iPos, 1.0);
  mv.xy += aCorner * iRadius;
  float nz = sqrt(max(0.0, 1.0 - dot(aCorner, aCorner)));
  mv.z += nz * iRadius * 0.85;
  gl_Position = uProj * mv;
}`;
  const FS_SPHERE = `
precision mediump float;
varying vec2 vUv;
varying vec3 vColor;
varying float vGlow;
void main(){
  float d2 = dot(vUv, vUv);
  if(d2 > 1.0) discard;
  float nz = sqrt(max(0.0, 1.0 - d2));
  vec3 n = normalize(vec3(vUv.x, vUv.y, nz));
  vec3 l = normalize(vec3(-0.45, 0.68, 0.82));
  vec3 h = normalize(l + vec3(0.0, 0.0, 1.0));
  float diff = max(dot(n, l), 0.0);
  float spec = pow(max(dot(n, h), 0.0), 40.0);
  float rim = pow(1.0 - nz, 2.4);
  vec3 col = vColor * (0.26 + 0.72 * diff + vGlow * 0.55) + vec3(1.0) * spec * 0.45 + vColor * rim * 0.4;
  col = mix(col, vColor * 1.4 + vec3(0.12), clamp(vGlow * 0.4, 0.0, 0.65));
  gl_FragColor = vec4(col, 1.0);
}`;
  const VS_LINE = `
attribute vec3 aPos;
attribute vec4 aColor;
uniform mat4 uProj;
uniform mat4 uView;
varying vec4 vColor;
void main(){ vColor = aColor; gl_Position = uProj * uView * vec4(aPos, 1.0); }`;
  const FS_LINE = `
precision mediump float;
varying vec4 vColor;
void main(){ gl_FragColor = vColor; }`;

  function compile(gl, type, src) {
    const s = gl.createShader(type);
    gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
      const info = gl.getShaderInfoLog(s); gl.deleteShader(s);
      throw new Error('shader: ' + info);
    }
    return s;
  }
  function program(gl, vs, fs) {
    const p = gl.createProgram();
    const a = compile(gl, gl.VERTEX_SHADER, vs), b = compile(gl, gl.FRAGMENT_SHADER, fs);
    gl.attachShader(p, a); gl.attachShader(p, b); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('link: ' + gl.getProgramInfoLog(p));
    gl.deleteShader(a); gl.deleteShader(b);
    return p;
  }

  const TOOL_SVG = {
    rotate: '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M20 12a8 8 0 1 1-2.4-5.7M20 4v4.5h-4.5"/></svg>',
    reset: '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.9"><circle cx="12" cy="12" r="6"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/></svg>',
    theater: '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>'
  };

  function createViewport(container, opts) {
    opts = opts || {};
    const wrap = document.createElement('div');
    wrap.className = 's3d-view';
    const glCanvas = document.createElement('canvas');
    glCanvas.className = 's3d-gl';
    const ovCanvas = document.createElement('canvas');
    ovCanvas.className = 's3d-ov';
    const hint = document.createElement('div');
    hint.className = 's3d-hint';
    hint.textContent = opts.hint || '拖拽旋转 · 滚轮缩放 · 双击复位';
    const tools = document.createElement('div');
    tools.className = 's3d-hud-tools';
    tools.innerHTML =
      `<button type="button" data-t="rot" class="${opts.autoRotate === false ? '' : 'on'}" title="自动旋转">${TOOL_SVG.rotate}</button>` +
      `<button type="button" data-t="reset" title="重置视角">${TOOL_SVG.reset}</button>` +
      `<button type="button" data-t="theater" title="全屏微观剧场">${TOOL_SVG.theater}</button>`;
    wrap.appendChild(glCanvas); wrap.appendChild(ovCanvas); wrap.appendChild(hint); wrap.appendChild(tools);
    container.appendChild(wrap);

    let gl = null, instExt = null, spProg = null, lnProg = null, spBuf = null, corBuf = null, lnBuf = null, software = false;
    try {
      gl = glCanvas.getContext('webgl', { alpha: true, antialias: true, depth: true, premultipliedAlpha: false }) ||
           glCanvas.getContext('experimental-webgl', { alpha: true, antialias: true });
      if (gl) {
        instExt = gl.getExtension('ANGLE_instanced_arrays');
        spProg = program(gl, VS_SPHERE, FS_SPHERE);
        lnProg = program(gl, VS_LINE, FS_LINE);
        corBuf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, corBuf);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);
        spBuf = gl.createBuffer(); lnBuf = gl.createBuffer();
        if (!instExt) software = true;
      } else software = true;
    } catch (e) { software = true; gl = null; }

    const cam = {
      yaw: opts.yaw == null ? 0.62 : opts.yaw,
      pitch: opts.pitch == null ? 0.42 : opts.pitch,
      dist: opts.dist || 8.5,
      target: (opts.target || [0, 0, 0]).slice(),
      autoRotate: opts.autoRotate !== false,
      autoSpeed: opts.autoSpeed || 0.2
    };
    const initCam = { yaw: cam.yaw, pitch: cam.pitch, dist: cam.dist, target: cam.target.slice() };
    const minDist = opts.minDist || 3, maxDist = opts.maxDist || 24;
    const fovy = (opts.fov || 42) * DEG, f = 1 / Math.tan(fovy / 2);

    let W = 800, H = 480, dpr = 1, raf = 0, last = performance.now(), visible = true, destroyed = false;
    let userPaused = false, inTheater = false, idleTimer = 0, modelTime = 0;
    let dragging = false, moved = 0, downX = 0, downY = 0, lastX = 0, lastY = 0;
    let velYaw = 0, velPitch = 0, pinchDist = 0;
    const pointers = new Map();
    let effDist = cam.dist, viewMat = null, projMat = null;
    let onFrame = opts.onFrame || function () {}, onOverlay = opts.onOverlay || function () {};
    const onPick = opts.onPick || null;
    if (opts.instrument) {
      wrap.tabIndex = 0;
      wrap.setAttribute('role', 'group');
      wrap.setAttribute('aria-label', '三维视口。方向键旋转，加减键缩放，Home 回到默认视角');
    }

    const shell = opts.theaterEl || wrap;
    const btnRot = tools.querySelector('[data-t="rot"]');
    const btnTheater = tools.querySelector('[data-t="theater"]');
    function onTheaterKey(e) {
      if (!inTheater) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        setTheater(false);
        return;
      }
      if (e.key !== 'Tab') return;
      const controls = [...shell.querySelectorAll('button:not([disabled]), input:not([disabled]), a[href], [tabindex="0"]')]
        .filter(element => element.getClientRects().length);
      if (!controls.length) return;
      const first = controls[0], last = controls.at(-1);
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault(); last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault(); first.focus();
      }
    }

    let theaterPlaceholder = null, theaterFocus = null;
    function setTheater(v) {
      inTheater = v == null ? !inTheater : !!v;
      if (inTheater) {
        if (!theaterPlaceholder && shell.parentNode) {
          theaterFocus = document.activeElement;
          theaterPlaceholder = document.createComment('s3d-theater-slot');
          shell.parentNode.insertBefore(theaterPlaceholder, shell);
          document.body.appendChild(shell);
        }
      } else if (theaterPlaceholder) {
        if (theaterPlaceholder.parentNode) theaterPlaceholder.parentNode.insertBefore(shell, theaterPlaceholder);
        theaterPlaceholder.remove(); theaterPlaceholder = null;
      }
      shell.classList.toggle('s3d-theater', inTheater);
      document.documentElement.classList.toggle('s3d-lock', inTheater);
      btnTheater.classList.toggle('on', inTheater);
      btnTheater.setAttribute('aria-pressed', String(inTheater));
      btnTheater.setAttribute('aria-label', inTheater ? '退出全屏' : '全屏');
      btnTheater.title = inTheater ? '退出全屏（Esc）' : '全屏';
      if (inTheater) btnTheater.focus({ preventScroll: true });
      else if (theaterFocus && theaterFocus.isConnected) theaterFocus.focus({ preventScroll: true });
      if (inTheater) window.addEventListener('keydown', onTheaterKey, true);
      else window.removeEventListener('keydown', onTheaterKey, true);
      resize();
    }
    btnTheater.addEventListener('click', e => { e.stopPropagation(); setTheater(); });
    function setAutoRotate(v) {
      cam.autoRotate = !!v;
      btnRot.classList.toggle('on', cam.autoRotate);
      btnRot.setAttribute('aria-pressed', String(cam.autoRotate));
    }
    setAutoRotate(cam.autoRotate && !window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    btnRot.setAttribute('aria-label', '自动旋转');
    btnTheater.setAttribute('aria-label', '全屏');
    btnTheater.setAttribute('aria-pressed', 'false');
    tools.querySelector('[data-t="reset"]').setAttribute('aria-label', '重置视角');
    btnRot.addEventListener('click', e => { e.stopPropagation(); setAutoRotate(!cam.autoRotate); });
    tools.querySelector('[data-t="reset"]').addEventListener('click', e => { e.stopPropagation(); resetCamera(); });

    function resetCamera() {
      cam.yaw = initCam.yaw; cam.pitch = initCam.pitch; cam.dist = initCam.dist;
      cam.target[0] = initCam.target[0]; cam.target[1] = initCam.target[1]; cam.target[2] = initCam.target[2];
      velYaw = velPitch = 0;
    }

    function setView(view) {
      setAutoRotate(false);
      resetCamera();
      if (!view) return;
      cam.yaw = view.yaw;
      cam.pitch = view.pitch;
      if (view.dist) cam.dist = view.dist;
    }
    function zoom(factor) {
      cam.dist = Math.max(minDist, Math.min(maxDist, cam.dist * factor));
    }
    if (opts.instrument) wrap.addEventListener('keydown', e => {
      if (e.target !== wrap) return;
      if (e.key === 'ArrowLeft') cam.yaw += 0.13;
      else if (e.key === 'ArrowRight') cam.yaw -= 0.13;
      else if (e.key === 'ArrowUp') cam.pitch = Math.max(-1.42, cam.pitch - 0.11);
      else if (e.key === 'ArrowDown') cam.pitch = Math.min(1.42, cam.pitch + 0.11);
      else if (e.key === '+' || e.key === '=') zoom(0.88);
      else if (e.key === '-') zoom(1.14);
      else if (e.key === 'Home') setView();
      else return;
      setAutoRotate(false);
      e.preventDefault();
    });

    function resize() {
      const r = wrap.getBoundingClientRect();
      W = Math.max(80, r.width); H = Math.max(80, r.height);
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      glCanvas.width = Math.round(W * dpr); glCanvas.height = Math.round(H * dpr);
      ovCanvas.width = Math.round(W * dpr); ovCanvas.height = Math.round(H * dpr);
      if (software) { /* overlay sized above */ }
    }
    const ro = 'ResizeObserver' in window ? new ResizeObserver(resize) : null;
    if (ro) ro.observe(wrap); else window.addEventListener('resize', resize);
    resize();

    let io = null;
    if ('IntersectionObserver' in window) {
      io = new IntersectionObserver(es => { visible = es[0].isIntersecting; }, { rootMargin: '120px' });
      io.observe(wrap);
    }

    function onDown(e) {
      if (e.target.closest('.s3d-hud-tools') || e.target.closest('.s3d-ctl-overlay') || e.button > 0) return;
      if (opts.instrument && e.pointerType === 'mouse') wrap.focus({ preventScroll: true });
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pointers.size === 2) {
        const p = Array.from(pointers.values());
        pinchDist = Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y);
      }
      dragging = true; moved = 0;
      downX = lastX = e.clientX; downY = lastY = e.clientY;
      velYaw = velPitch = 0;
      try { wrap.setPointerCapture(e.pointerId); } catch (_) {}
      wrap.classList.add('dragging');
    }
    function onMove(e) {
      if (!pointers.has(e.pointerId)) return;
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pointers.size === 2) {
        const p = Array.from(pointers.values());
        const nd = Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y);
        if (pinchDist > 0) cam.dist = Math.max(minDist, Math.min(maxDist, cam.dist * pinchDist / Math.max(1, nd)));
        pinchDist = nd; moved = 10;
        return;
      }
      if (!dragging) return;
      const dx = e.clientX - lastX, dy = e.clientY - lastY;
      lastX = e.clientX; lastY = e.clientY;
      moved += Math.abs(dx) + Math.abs(dy);
      cam.yaw -= dx * 0.0075;
      cam.pitch = Math.max(-1.42, Math.min(1.42, cam.pitch + dy * 0.0075));
      velYaw = -dx * 0.12; velPitch = dy * 0.12;
      idleTimer = 2.5;
    }
    function onUp(e) {
      pointers.delete(e.pointerId);
      if (pointers.size < 2) {
        pinchDist = 0;
        const remaining = pointers.values().next().value;
        if (remaining) { lastX = remaining.x; lastY = remaining.y; }
      }
      if (dragging && pointers.size === 0) {
        dragging = false;
        wrap.classList.remove('dragging');
        if (moved < 6 && onPick && e.type === 'pointerup') {
          const bounds = wrap.getBoundingClientRect();
          onPick((e.clientX - bounds.left) * W / bounds.width, (e.clientY - bounds.top) * H / bounds.height, project);
        }
      }
    }
    function onWheel(e) {
      if (e.target.closest('.s3d-ctl-overlay')) return;
      if (opts.instrument && !inTheater && !e.ctrlKey && document.activeElement !== wrap) return;
      e.preventDefault();
      zoom(Math.exp(e.deltaY * 0.0011));
    }
    wrap.addEventListener('pointerdown', onDown);
    wrap.addEventListener('pointermove', onMove);
    wrap.addEventListener('pointerup', onUp);
    wrap.addEventListener('pointercancel', onUp);
    wrap.addEventListener('wheel', onWheel, { passive: false });
    wrap.addEventListener('dblclick', e => { if (!e.target.closest('button')) resetCamera(); });

    function updateMatrices() {
      const aspect = W / H;
      effDist = cam.dist * (aspect < 1.18 ? Math.pow(1.18 / aspect, 0.78) : 1);
      const cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch);
      const eye = [
        cam.target[0] + effDist * Math.sin(cam.yaw) * cp,
        cam.target[1] + effDist * sp,
        cam.target[2] + effDist * Math.cos(cam.yaw) * cp
      ];
      viewMat = lookAt(eye, cam.target, [0, 1, 0]);
      projMat = perspective(fovy, aspect, 0.1, 120);
    }

    function project(p) {
      if (!viewMat) updateMatrices();
      const m = viewMat;
      const vx = m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12];
      const vy = m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13];
      const vz = m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14];
      const w = -vz;
      if (w <= 0.05) return null;
      return [(vx * f / (W / H) / w * 0.5 + 0.5) * W, (0.5 - vy * f / w * 0.5) * H, (H * f) / (2 * w)];
    }

    function drawVertices(arr, primitive, depthWrite) {
      gl.useProgram(lnProg);
      gl.uniformMatrix4fv(gl.getUniformLocation(lnProg, 'uProj'), false, projMat);
      gl.uniformMatrix4fv(gl.getUniformLocation(lnProg, 'uView'), false, viewMat);
      gl.bindBuffer(gl.ARRAY_BUFFER, lnBuf);
      gl.bufferData(gl.ARRAY_BUFFER, arr, gl.DYNAMIC_DRAW);
      const posLoc = gl.getAttribLocation(lnProg, 'aPos'), colLoc = gl.getAttribLocation(lnProg, 'aColor');
      gl.enableVertexAttribArray(posLoc); gl.vertexAttribPointer(posLoc, 3, gl.FLOAT, false, 28, 0); instExt.vertexAttribDivisorANGLE(posLoc, 0);
      gl.enableVertexAttribArray(colLoc); gl.vertexAttribPointer(colLoc, 4, gl.FLOAT, false, 28, 12); instExt.vertexAttribDivisorANGLE(colLoc, 0);
      gl.depthMask(depthWrite);
      gl.drawArrays(primitive, 0, arr.length / 7);
      gl.depthMask(true);
      gl.disableVertexAttribArray(posLoc);
      gl.disableVertexAttribArray(colLoc);
    }

    function faceDepth(face) {
      return face.points.reduce((depth, p) => depth + viewMat[2] * p[0] + viewMat[6] * p[1] + viewMat[10] * p[2], 0) / face.points.length;
    }

    function drawFaces(faces, opaque) {
      if (!faces.length) return;
      const arr = [];
      for (const { points, c, alpha = 1 } of faces) {
        const rgb = hexRgb(c);
        for (let j = 1; j + 1 < points.length; j++) {
          for (const p of [points[0], points[j], points[j + 1]]) arr.push(...p, ...rgb, alpha);
        }
      }
      drawVertices(new Float32Array(arr), gl.TRIANGLES, opaque);
    }

    function drawScene(atoms, lines, faces) {
      const lastAtoms = atoms || [], lastLines = lines || [];
      updateMatrices();
      if (software || !gl) return;
      gl.viewport(0, 0, glCanvas.width, glCanvas.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.DEPTH_TEST);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

      drawFaces(faces.filter(face => (face.alpha ?? 1) >= 1), true);
      if (lastLines.length) {
        const arr = new Float32Array(lastLines.length * 14);
        let k = 0;
        for (let i = 0; i < lastLines.length; i++) {
          const l = lastLines[i], a = l.a, b = l.b, c = hexRgb(l.c || '#7dd3fc'), al = l.alpha == null ? 0.6 : l.alpha;
          arr[k++] = a[0]; arr[k++] = a[1]; arr[k++] = a[2]; arr[k++] = c[0]; arr[k++] = c[1]; arr[k++] = c[2]; arr[k++] = al;
          arr[k++] = b[0]; arr[k++] = b[1]; arr[k++] = b[2]; arr[k++] = c[0]; arr[k++] = c[1]; arr[k++] = c[2]; arr[k++] = al;
        }
        drawVertices(arr, gl.LINES, false);
      }

      if (lastAtoms.length) {
        const arr = new Float32Array(lastAtoms.length * 8);
        let k = 0;
        for (let i = 0; i < lastAtoms.length; i++) {
          const a = lastAtoms[i], p = a.p, c = hexRgb(a.c || '#ffffff');
          arr[k++] = p[0]; arr[k++] = p[1]; arr[k++] = p[2]; arr[k++] = a.r || 0.12;
          arr[k++] = c[0]; arr[k++] = c[1]; arr[k++] = c[2]; arr[k++] = a.glow || 0;
        }
        gl.useProgram(spProg);
        gl.uniformMatrix4fv(gl.getUniformLocation(spProg, 'uProj'), false, projMat);
        gl.uniformMatrix4fv(gl.getUniformLocation(spProg, 'uView'), false, viewMat);
        // corners
        gl.bindBuffer(gl.ARRAY_BUFFER, corBuf);
        const cLoc = gl.getAttribLocation(spProg, 'aCorner');
        gl.enableVertexAttribArray(cLoc); gl.vertexAttribPointer(cLoc, 2, gl.FLOAT, false, 8, 0);
        instExt.vertexAttribDivisorANGLE(cLoc, 0);
        // instances
        gl.bindBuffer(gl.ARRAY_BUFFER, spBuf);
        gl.bufferData(gl.ARRAY_BUFFER, arr, gl.DYNAMIC_DRAW);
        const pLoc = gl.getAttribLocation(spProg, 'iPos');
        gl.enableVertexAttribArray(pLoc); gl.vertexAttribPointer(pLoc, 3, gl.FLOAT, false, 32, 0); instExt.vertexAttribDivisorANGLE(pLoc, 1);
        const rLoc = gl.getAttribLocation(spProg, 'iRadius');
        gl.enableVertexAttribArray(rLoc); gl.vertexAttribPointer(rLoc, 1, gl.FLOAT, false, 32, 12); instExt.vertexAttribDivisorANGLE(rLoc, 1);
        const colLoc2 = gl.getAttribLocation(spProg, 'iColor');
        gl.enableVertexAttribArray(colLoc2); gl.vertexAttribPointer(colLoc2, 3, gl.FLOAT, false, 32, 16); instExt.vertexAttribDivisorANGLE(colLoc2, 1);
        const gLoc = gl.getAttribLocation(spProg, 'iGlow');
        gl.enableVertexAttribArray(gLoc); gl.vertexAttribPointer(gLoc, 1, gl.FLOAT, false, 32, 28); instExt.vertexAttribDivisorANGLE(gLoc, 1);
        instExt.drawArraysInstancedANGLE(gl.TRIANGLES, 0, 6, lastAtoms.length);
        // reset divisors to avoid leaking state
        instExt.vertexAttribDivisorANGLE(cLoc, 0);
        instExt.vertexAttribDivisorANGLE(pLoc, 0);
        instExt.vertexAttribDivisorANGLE(rLoc, 0);
        instExt.vertexAttribDivisorANGLE(colLoc2, 0);
        instExt.vertexAttribDivisorANGLE(gLoc, 0);
        gl.disableVertexAttribArray(pLoc); gl.disableVertexAttribArray(rLoc);
        gl.disableVertexAttribArray(colLoc2); gl.disableVertexAttribArray(gLoc);
      }
      drawFaces(faces.filter(face => (face.alpha ?? 1) < 1).sort((a, b) => faceDepth(a) - faceDepth(b)), false);
    }

    function drawSoftware(ctx, atoms, lines, faces) {
      ctx.save();
      ctx.lineCap = 'round';
      for (const face of faces.slice().sort((a, b) => faceDepth(a) - faceDepth(b))) {
        const points = face.points.map(project);
        if (points.some(p => !p)) continue;
        ctx.beginPath();
        ctx.moveTo(points[0][0], points[0][1]);
        for (const p of points.slice(1)) ctx.lineTo(p[0], p[1]);
        ctx.closePath();
        ctx.fillStyle = rgbaCss(face.c, face.alpha ?? 1);
        ctx.fill();
        ctx.strokeStyle = ctx.fillStyle;
        ctx.lineWidth = 0.45;
        ctx.stroke();
      }
      for (const l of lines) {
        const a = project(l.a), b = project(l.b);
        if (!a || !b) continue;
        ctx.strokeStyle = rgbaCss(l.c || '#7dd3fc', l.alpha == null ? 0.5 : l.alpha);
        ctx.lineWidth = 1.3;
        ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
      }
      const sorted = atoms.map(a => ({ a, pr: project(a.p) })).filter(x => x.pr).sort((x, y) => x.pr[2] - y.pr[2]);
      for (const item of sorted) {
        const a = item.a, pr = item.pr;
        const rad = Math.max(1.5, (a.r || 0.12) * pr[2]);
        const col = a.c || '#fff';
        const g = ctx.createRadialGradient(pr[0] - rad * 0.35, pr[1] - rad * 0.35, rad * 0.1, pr[0], pr[1], rad);
        g.addColorStop(0, mixHex(col, '#ffffff', 0.55)); g.addColorStop(0.6, col); g.addColorStop(1, mixHex(col, '#000000', 0.4));
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(pr[0], pr[1], rad, 0, 6.283); ctx.fill();
      }
      ctx.restore();
    }

    function drawGlow(ctx) {
      if (!sceneGlow || !sceneGlow.length) return;
      ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      for (const l of sceneGlow) {
        const pa = project(l.a), pb = project(l.b);
        if (!pa || !pb) continue;
        const col = l.c || '#7dd3fc', al = l.alpha == null ? 0.85 : l.alpha;
        ctx.globalAlpha = al;
        ctx.strokeStyle = col; ctx.lineWidth = (l.w || 2) * 2.6;
        ctx.globalAlpha = al * 0.16;
        ctx.beginPath(); ctx.moveTo(pa[0], pa[1]); ctx.lineTo(pb[0], pb[1]); ctx.stroke();
        ctx.globalAlpha = al;
        ctx.lineWidth = l.w || 2;
        ctx.beginPath(); ctx.moveTo(pa[0], pa[1]); ctx.lineTo(pb[0], pb[1]); ctx.stroke();
      }
      ctx.restore();
    }

    function loop(now) {
      if (destroyed) return;
      raf = requestAnimationFrame(loop);
      const rawDt = Math.min(0.05, Math.max(0, (now - last) / 1000));
      last = now;
      if (!visible || document.hidden) return;
      const dt = userPaused ? 0 : rawDt;
      if (!dragging) {
        if (Math.abs(velYaw) > 0.01 || Math.abs(velPitch) > 0.01) {
          cam.yaw += velYaw * rawDt; cam.pitch = Math.max(-1.42, Math.min(1.42, cam.pitch + velPitch * rawDt));
          velYaw *= Math.pow(0.08, rawDt); velPitch *= Math.pow(0.08, rawDt);
        } else if (cam.autoRotate && !userPaused && idleTimer <= 0) {
          cam.yaw += cam.autoSpeed * rawDt;
        }
      }
      if (!dragging) idleTimer -= rawDt;
      render(dt);
    }

    let sceneAtoms = [], sceneLines = [], sceneGlow = [], sceneFaces = [];
    function setScene(atoms, lines, glow = [], faces = []) {
      sceneAtoms = atoms || []; sceneLines = lines || [];
      sceneGlow = glow; sceneFaces = faces;
    }
    function render(dt) {
      modelTime += dt;
      const scene = onFrame(dt, modelTime, cam);
      if (scene) setScene(scene.atoms, scene.lines, scene.glow, scene.faces);
      drawScene(sceneAtoms, sceneLines, sceneFaces);
      const ctx = ovCanvas.getContext('2d');
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      if (software) drawSoftware(ctx, sceneAtoms, sceneLines, sceneFaces);
      drawGlow(ctx);
      onOverlay(ctx, W, H, project, cam, modelTime);
    }

    // Initial draw before first rAF
    updateMatrices();

    const vp = {
      wrap, glCanvas, ovCanvas, cam, setScene, project, resize, resetCamera, setTheater, setView, setAutoRotate,
      setPaused(v) { userPaused = !!v; if (v) velYaw = velPitch = 0; },
      step() { if (userPaused) render(1 / 30); },
      isPaused() { return userPaused; },
      inTheater() { return inTheater; },
      isSoftware() { return software; },
      setCallbacks(fn, ov) { if (fn) onFrame = fn; if (ov) onOverlay = ov; },
      renderOnce() { render(0); },
      destroy() {
        if (destroyed) return; destroyed = true;
        cancelAnimationFrame(raf); ro && ro.disconnect(); io && io.disconnect();
        if (inTheater) setTheater(false);
        wrap.removeEventListener('pointerdown', onDown); wrap.removeEventListener('pointermove', onMove);
        wrap.removeEventListener('pointerup', onUp); wrap.removeEventListener('pointercancel', onUp);
        wrap.removeEventListener('wheel', onWheel);
        window.removeEventListener('resize', resize);
        if (gl) {
          try {
            if (spBuf) gl.deleteBuffer(spBuf); if (lnBuf) gl.deleteBuffer(lnBuf); if (corBuf) gl.deleteBuffer(corBuf);
            if (spProg) gl.deleteProgram(spProg); if (lnProg) gl.deleteProgram(lnProg);
            const ext = gl.getExtension('WEBGL_lose_context'); if (ext) ext.loseContext();
          } catch (_) {}
        }
        wrap.remove();
      }
    };
    raf = requestAnimationFrame(loop);
    return vp;
  }

  /* ---------- 画 3D 箭头（覆盖层用） ---------- */
  function arrow2D(ctx, p0, p1, color, width, alpha, headLen) {
    if (!p0 || !p1) return;
    ctx.save();
    ctx.globalAlpha = alpha == null ? 1 : alpha;
    ctx.strokeStyle = color; ctx.fillStyle = color;
    ctx.lineWidth = width || 2; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(p0[0], p0[1]); ctx.lineTo(p1[0], p1[1]); ctx.stroke();
    const ang = Math.atan2(p1[1] - p0[1], p1[0] - p0[0]);
    const hl = headLen || Math.max(7, (width || 2) * 3.4);
    ctx.beginPath();
    ctx.moveTo(p1[0], p1[1]);
    ctx.lineTo(p1[0] - hl * Math.cos(ang - 0.45), p1[1] - hl * Math.sin(ang - 0.45));
    ctx.lineTo(p1[0] - hl * Math.cos(ang + 0.45), p1[1] - hl * Math.sin(ang + 0.45));
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  function label(ctx, x, y, text, color, align, size) {
    ctx.save();
    ctx.font = `600 ${size || 11.5}px "Noto Sans SC","PingFang SC","Microsoft YaHei",sans-serif`;
    ctx.textAlign = align || 'left'; ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(5,12,22,.62)';
    const w = ctx.measureText(text).width;
    const lx = align === 'right' ? x - w : align === 'center' ? x - w / 2 : x;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(lx - 5, y - 9, w + 10, 18, 5); else ctx.rect(lx - 5, y - 9, w + 10, 18);
    ctx.fill();
    ctx.fillStyle = color || '#e8f1ff'; ctx.fillText(text, x, y);
    ctx.restore();
  }

  /* ---------- 首页 3D 四象舞台 ---------- */
  function mountHero(mountEl, ctlEl, onCaption) {
    if (!mountEl || !mountEl.appendChild) return null;
    const CH = { thermal: '#f47a3c', electric: '#3a9be8', magnetic: '#6d5bd0', optical: '#e0a028' };
    const state = {
      ch: 'thermal', t: 0, param: { thermal: 300, electric: 0.45, magnetic: 0.55, optical: 0.65 },
      pulse: 0, pulseOn: false
    };
    let captionFn = onCaption || function () {};
    const ctlDefs = {
      thermal: { label: '温度 T', min: 60, max: 1200, step: 10, unit: ' K', desc: v => v + ' K' },
      electric: { label: '电场 E', min: 0, max: 1, step: 0.01, unit: '', desc: v => (v * 10).toFixed(1) + ' ×10⁵ V/m' },
      magnetic: { label: '外磁场 H', min: 0, max: 1, step: 0.01, unit: '', desc: v => (v * 8).toFixed(1) + ' ×10⁵ A/m' },
      optical: { label: '光强 I', min: 0.1, max: 1, step: 0.01, unit: '', desc: v => (v * 100).toFixed(0) + '%' }
    };
    if (ctlEl) {
      ctlEl.innerHTML = `<span class="h3d-ctl-label"></span><input type="range" class="h3d-range" aria-label="微观场参数"><b class="h3d-ctl-val"></b>`;
    }
    const rangeEl = ctlEl ? ctlEl.querySelector('input') : null;
    const labelEl = ctlEl ? ctlEl.querySelector('.h3d-ctl-label') : null;
    const valEl = ctlEl ? ctlEl.querySelector('.h3d-ctl-val') : null;
    function syncCtl() {
      const d = ctlDefs[state.ch], v = state.param[state.ch];
      if (!rangeEl) return;
      labelEl.textContent = d.label;
      rangeEl.min = d.min; rangeEl.max = d.max; rangeEl.step = d.step; rangeEl.value = v;
      valEl.textContent = d.desc(v);
      rangeEl.style.setProperty('--acc', CH[state.ch]);
      valEl.style.color = CH[state.ch];
    }
    if (rangeEl) rangeEl.addEventListener('input', () => {
      state.param[state.ch] = parseFloat(rangeEl.value);
      valEl.textContent = ctlDefs[state.ch].desc(state.param[state.ch]);
      captionFn(state.ch, state.param[state.ch]);
    });

    // Pre-generate seeded randoms for stability
    function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
    const rand = rng(20261227);
    const dipoles = [];
    for (let x = -2; x <= 2; x++) for (let y = -1; y <= 1; y++) for (let z = -2; z <= 2; z++) {
      if (Math.abs(y) === 1 && Math.abs(x) === 2) continue;
      const th = Math.acos(2 * rand() - 1), ph = rand() * Math.PI * 2;
      dipoles.push({ base: [x * 0.95, y * 1.05, z * 0.95], dir: [Math.sin(th) * Math.cos(ph), Math.cos(th), Math.sin(th) * Math.sin(ph)], phase: rand() * 6.28, jitter: 0.35 + rand() * 0.5 });
    }
    const spins = [];
    for (let x = -2; x <= 2; x++) for (let y = -1; y <= 1; y++) for (let z = -2; z <= 2; z++) {
      const dom = (x < -0.5 ? 0 : x > 1.5 ? 2 : 1);
      const baseAng = dom === 0 ? 0.5 : dom === 1 ? 2.5 : 4.1;
      spins.push({ base: [x * 0.92, y * 1.05, z * 0.92], dom, ang: baseAng + (rand() - 0.5) * 0.5, phase: rand() * 6.28 });
    }
    const oscillators = [];
    for (let x = -2; x <= 2; x++) for (let y = -1; y <= 1; y++) for (let z = -1; z <= 1; z++) {
      oscillators.push({ base: [x * 1.05, y * 1.05, z * 1.3], phase: rand() * 0.6 });
    }
    const oscNeighbors = [];
    for (let i = 0; i < oscillators.length; i++) for (let j = i + 1; j < oscillators.length; j++) {
      const a = oscillators[i].base, b = oscillators[j].base;
      if (Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) < 1.75) oscNeighbors.push([i, j]);
    }

    let elapsed = 0, spinAng = spins.map(s => s.ang);
    const vp = createViewport(mountEl, {
      yaw: 0.7, pitch: 0.4, dist: 8.4, minDist: 5.5, maxDist: 17,
      autoRotate: true, autoSpeed: 0.16, theaterEl: mountEl.closest('.hero-stage') || mountEl,
      hint: '拖拽旋转晶体 · 拨动下方参数改变场强',
      onFrame(dt) {
        elapsed += dt;
        const atoms = [], lines = [], glow = [];
        if (state.ch === 'thermal') {
          const T = state.param.thermal, k = (T - 60) / 1140, amp = 0.06 + k * 0.24, exp = 1 + k * 0.11;
          const pulseR = state.pulse * 7;
          const nodes = [];
          for (let x = -2; x <= 2; x++) for (let y = -1; y <= 1; y++) for (let z = -2; z <= 2; z++) {
            const bx = x * 0.95 * exp, by = y * 1.12 * exp, bz = z * 0.95 * exp;
            const wave = Math.sin(Math.hypot(bx, bz) * 1.7 - elapsed * 5) * (0.12 + k * 0.16) + state.pulse * Math.exp(-Math.pow((Math.hypot(bx, bz) - pulseR) / 0.8, 2)) * 0.6;
            const px = bx + Math.sin(elapsed * 11 + x * 3.1 + z * 1.7) * amp;
            const py = by + wave + Math.cos(elapsed * 13 + y * 2.3 + x * 1.3) * amp;
            const pz = bz + Math.sin(elapsed * 12.5 + z * 2.7 + y) * amp;
            nodes.push([px, py, pz]);
            const heat = Math.max(0, Math.min(1, 0.25 + k * 0.75 + wave * 0.8));
            const col = mixHex('#3a9dff', '#ff5a26', heat);
            atoms.push({ p: [px, py, pz], r: 0.25 + k * 0.02, c: col, glow: k * 0.35 + state.pulse * 0.2 });
          }
          // FCC-style nearest bonds
          for (let i = 0; i < nodes.length; i++) for (let j = i + 1; j < nodes.length; j++) {
            const a = nodes[i], b = nodes[j];
            const d = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
            if (d < 1.42 * exp) { lines.push({ a, b, c: mixHex('#6ec4ff', '#ff9b54', k), alpha: 0.4 + k * 0.25 }); glow.push({ a, b, c: mixHex('#6ec4ff', '#ff9b54', k), alpha: 0.14, w: 1.2 }); }
          }
          if (state.pulseOn || state.pulse > 0.05) state.pulse = (state.pulse + dt * 0.65) % 1.15;
          if (dt > 0 && Math.floor(elapsed * 4) !== Math.floor((elapsed - dt) * 4)) captionFn(state.ch, state.param.thermal, { heat: k });
        } else if (state.ch === 'electric') {
          const E = state.param.electric;
          const A = [0, 0.72, 0]; // field along +y
          for (let i = 0; i < dipoles.length; i++) {
            const dp = dipoles[i], b = dp.base;
            // relax toward +y with thermal disorder
            const align = E * E * 0.96;
            const jx = dp.dir[0] * (1 - align) * 0.65 + Math.sin(elapsed * 2.4 + dp.phase) * dp.jitter * (1 - align * 0.8);
            const jz = dp.dir[2] * (1 - align) * 0.65 + Math.cos(elapsed * 2.1 + dp.phase * 1.3) * dp.jitter * (1 - align * 0.8);
            let uy = align + dp.dir[1] * (1 - align) * 0.4 + Math.sin(elapsed * 2 + dp.phase) * (1 - E) * 0.25;
            const v = [jx, uy, jz], n = Math.hypot(v[0], v[1], v[2]) || 1;
            const ux = v[0] / n, uyy = v[1] / n, uz = v[2] / n;
            const L = 0.42;
            const pPlus = [b[0] + ux * L, b[1] + uyy * L, b[2] + uz * L], pMinus = [b[0] - ux * L, b[1] - uyy * L, b[2] - uz * L];
            atoms.push({ p: pPlus, r: 0.14, c: '#ff5d73', glow: 0.25 + E * 0.3 });
            atoms.push({ p: pMinus, r: 0.14, c: '#4aa8ff', glow: 0.2 + E * 0.3 });
            lines.push({ a: pMinus, b: pPlus, c: '#dbeafe', alpha: 0.55 });
          }
          // field lines arrows projected in overlay
          heroFieldLines = [];
          for (let z = -2; z <= 2; z++) {
            const x = 3.05;
            heroFieldLines.push({ a: [x, -2.1, z * 1.1], b: [x, 2.1, z * 1.1], alpha: 0.18 + E * 0.45 });
          }
          if (dt > 0 && Math.floor(elapsed * 8) !== Math.floor((elapsed - dt) * 8)) captionFn(state.ch, E, { align: E });
        } else if (state.ch === 'magnetic') {
          const H = state.param.magnetic;
          const target = 0.0;
          heroFieldLines = [];
          for (let i = 0; i < spins.length; i++) {
            const s = spins[i];
            // ease spin angle toward +x field direction
            if (dt > 0) spinAng[i] += (target - spinAng[i]) * Math.min(1, dt * (0.8 + H * 5));
            const a = spinAng[i], nrm = 1 - H * 0.75;
            const jitter = Math.sin(elapsed * 2.8 + s.phase) * 0.28 * nrm;
            const dir = [Math.cos(a + jitter), Math.sin(a + jitter) * 0.7, Math.sin(a * 0.8 + jitter) * 0.5];
            const L = 0.42, b = s.base;
            const tip = [b[0] + dir[0] * L, b[1] + dir[1] * L, b[2] + dir[2] * L];
            const tail = [b[0] - dir[0] * L * 0.5, b[1] - dir[1] * L * 0.5, b[2] - dir[2] * L * 0.5];
            const col = s.dom === 0 ? '#9b8cff' : s.dom === 1 ? '#f2b54b' : '#56d6c9';
            atoms.push({ p: tip, r: 0.11, c: H > 0.75 ? '#8be9fd' : col, glow: 0.45 });
            lines.push({ a: tail, b: tip, c: col, alpha: 0.85 });
            lines.push({ a: [tail[0] - 0.12, tail[1], tail[2]], b: tip, c: col, alpha: 0.25 });
          }
          // big loop field lines above and below
          for (let k = 0; k < 5; k++) {
            const z = (k - 2) * 1.2;
            for (let s = 0; s < 28; s++) {
              const t0 = (s / 28) * Math.PI, t1 = ((s + 1) / 28) * Math.PI;
              const r = 2.9 + H * 0.8;
              lines.push({ a: [-r * Math.cos(t0), r * 0.72 * Math.sin(t0) + 0.4, z], b: [-r * Math.cos(t1), r * 0.72 * Math.sin(t1) + 0.4, z], c: '#7c6cf0', alpha: 0.18 + H * 0.28 });
            }
          }
          if (dt > 0 && Math.floor(elapsed * 6) !== Math.floor((elapsed - dt) * 6)) captionFn(state.ch, H, { H });
        } else {
          // optical: propagating EM wave + 3D dipole response + wavefront rings
          const I = state.param.optical, om = 4.2;
          heroEM = [];
          const fieldLines = [];
          for (let xi = -12; xi <= 12; xi++) {
            const x = xi * 0.32;
            const env = Math.exp(-Math.pow(x / 5.5, 4));
            const ph = om * elapsed - x * 1.65;
            const eY = Math.cos(ph) * I * 1.75 * env;
            const bZ = Math.cos(ph) * I * 1.5 * env;
            if (xi % 3 === 0) {
              heroEM.push({ p: [x, eY, 0], type: 'E', amp: I });
              heroEM.push({ p: [x, 0, bZ], type: 'B', amp: I });
            }
            if (xi < 12) {
              const x2 = (xi + 1) * 0.32, env2 = Math.exp(-Math.pow(x2 / 5.5, 4));
              const ph2 = om * elapsed - x2 * 1.65;
              fieldLines.push({ a: [x, eY, 0], b: [x2, Math.cos(ph2) * I * 1.75 * env2, 0], c: '#ffd166', alpha: 0.85 });
              fieldLines.push({ a: [x, 0, bZ], b: [x2, 0, Math.cos(ph2) * I * 1.5 * env2], c: '#62b6ff', alpha: 0.65 });
              glow.push({ a: [x, eY, 0], b: [x2, Math.cos(ph2) * I * 1.75 * env2, 0], c: '#ffd166', w: 2.3, alpha: 0.92 });
              glow.push({ a: [x, 0, bZ], b: [x2, 0, Math.cos(ph2) * I * 1.5 * env2], c: '#3aa0ff', w: 1.9, alpha: 0.78 });
            }
          }
          // EM axis beam
          glow.push({ a: [-3.8, 0, 0], b: [3.8, 0, 0], c: '#ffffff', w: 1, alpha: 0.3 });
          for (const l of fieldLines) lines.push(l);
          for (const os of oscillators) {
            const bx = os.base[0], env = Math.exp(-Math.pow(bx / 4.5, 4));
            const dy = Math.cos(om * elapsed - bx * 1.65 + os.phase * 0.25) * I * 0.62 * env;
            atoms.push({ p: [bx, os.base[1] * 0.55 + dy * 0.45, os.base[2] * 0.75], r: 0.13 + I * 0.04, c: '#ffd166', glow: 0.4 + I * 0.4 });
          }
          for (const nb of oscNeighbors) {
            const a = oscillators[nb[0]].base, b = oscillators[nb[1]].base;
            const bx1 = a[0], bx2 = b[0];
            const y1 = a[1] * 0.55 + Math.cos(om * elapsed - bx1 * 1.65) * I * 0.3 * Math.exp(-Math.pow(bx1 / 4.5, 4));
            const y2 = b[1] * 0.55 + Math.cos(om * elapsed - bx2 * 1.65) * I * 0.3 * Math.exp(-Math.pow(bx2 / 4.5, 4));
            lines.push({ a: [bx1, y1, a[2] * 0.75], b: [bx2, y2, b[2] * 0.75], c: '#e0a028', alpha: 0.22 });
          }
          if (dt > 0 && Math.floor(elapsed * 4) !== Math.floor((elapsed - dt) * 4)) captionFn(state.ch, I, {});
        }
        return { atoms, lines, glow };
      },
      onOverlay(ctx, w, h, project) {
        // Axis compass bottom-left
        const ox = 34, oy = h - 28, axLen = 24;
        const axs = [[[1, 0, 0], 'x', '#ff6b6b'], [[0, 1, 0], 'y', '#51d88a'], [[0, 0, 1], 'z', '#5cb3ff']];
        const o2 = project([0, 0, 0]);
        const baseYaw = vp.cam.yaw, basePitch = vp.cam.pitch;
        // draw simple rotated axes using camera view orientation approximation
        const cy = Math.cos(baseYaw), sy = Math.sin(baseYaw), cp = Math.cos(basePitch), sp = Math.sin(basePitch);
        const axes = [[cy, -sp * sy, -sy * cp, 'x'], [0, cp, -sp, 'y'], [sy, sp * cy, cy * cp, 'z']];
        const cols = ['#ff6b6b', '#51d88a', '#5cb3ff'];
        axes.forEach((a, i) => {
          const x2 = ox + a[0] * axLen, y2 = oy - a[1] * axLen;
          ctx.save(); ctx.strokeStyle = cols[i]; ctx.fillStyle = cols[i]; ctx.lineWidth = 1.6;
          ctx.beginPath(); ctx.moveTo(ox, oy); ctx.lineTo(x2, y2); ctx.stroke();
          ctx.font = '10px sans-serif'; ctx.fillText(a[3], x2 + 3, y2 - 2); ctx.restore();
        });
        if (state.ch === 'electric' && heroFieldLines.length) {
          heroFieldLines.forEach(l => arrow2D(ctx, project(l.a), project(l.b), '#4aa8ff', 1.5, l.alpha));
          const t = project([3.05, 2.25, 0]); if (t) label(ctx, t[0], t[1], 'E 电场线', 'rgba(160,215,255,.9)', 'center', 10);
        }
        if (state.ch === 'optical') {
          // sparse E vector arrows
          const pts = [];
          for (let i = -5; i <= 5; i += 2) {
            const x = i * 0.64, eY = Math.cos(4.2 * elapsed - x * 1.65) * state.param.optical * 1.75 * Math.exp(-Math.pow(x / 5.5, 4));
            pts.push([x, eY]);
            arrow2D(ctx, project([x, 0, 0]), project([x, eY, 0]), '#ffd166', 1.4, 0.5);
          }
          const tag = project([3.6, 1.9, 0]); if (tag) label(ctx, tag[0], tag[1], 'E ⊥ B 电磁波', 'rgba(255,220,120,.95)', 'center', 11);
        }
      }
    });
    let heroFieldLines = [], heroEM = [];
    syncCtl();
    captionFn(state.ch, state.param[state.ch], {});

    return {
      setChapter(ch) {
        if (!ctlDefs[ch] || state.ch === ch) return;
        state.ch = ch;
        if (ch !== 'magnetic') spinAng = spins.map(s => s.ang + 0.9);
        if (ch === 'thermal') state.pulse = 0.02;
        vp.cam.autoRotate = true;
        vp.setAutoRotate(true);
        syncCtl();
        captionFn(ch, state.param[ch], {});
      },
      pulse() { state.pulse = 0; },
      openTheater() { vp.setTheater(true); },
      isSoftware() { return vp.isSoftware(); },
      destroy() { vp.destroy(); }
    };
  }

  window.MPP_3D = { createViewport, mountHero, hexRgb, rgbaCss, mixHex, arrow2D, label };
})();
