/*
  The boot screen: a shaded trefoil knot spinning in ASCII inside a little terminal, over a boot log
  that main.js fills in with the real loading steps.

  - This file is inlined into index.html at build time (see vite.config.js), so it starts drawing
    before the main bundle has even downloaded.
  - It draws in a Web Worker when the browser can hand a canvas to one (OffscreenCanvas), so the
    animation stays smooth while the main thread is busy building the desk. Otherwise it draws here.

  API for main.js:  window.__loader.step(progress 0..1, label) · .done() · .fail(message) · .stop()
*/
(function () {
  'use strict';
  var root = document.getElementById('loader');
  var screen = root && root.querySelector('canvas');
  if (!screen || !screen.getContext) return;

  // Everything the animation needs lives inside program(): it is stringified into the worker,
  // so it must not use anything from the surrounding scope.
  function program(scope) {
    // guilloche, dark brass, brass, foil, white-hot, glow, error, scan line
    const PAL = ['#25604b', '#a38c58', '#cfae6e', '#f0dfb2', '#effff8', '#7ff0cf', '#ff9a86', '#3f9c83'];
    const RAMP = '.,:-=+*#%@'; // dark to bright
    const NOISE = '#%&$@*+=/\\<>?!01';
    const SCRAMBLE = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%&*+=';
    const SPIN = '|/-\\';
    const TIPS = [
      'everything on the desk is clickable',
      'scroll, drag a page, or press -> to turn',
      'press Z to zoom in and read',
      'there are 24 easter eggs. a hamster is involved',
      'the bookmarks jump straight to a section',
      'some papers unfold. look for the corner mark',
    ];
    const clock = () => performance.now();
    const later =
      typeof scope.requestAnimationFrame === 'function'
        ? (f) => scope.requestAnimationFrame(f)
        : (f) => setTimeout(f, 16);
    const hash = (i) => (((i + 1) * 2654435761) % 4294967296) / 4294967296;

    let cv = null;
    let ctx = null;
    let reduced = false;
    let stopped = false;
    let vw = 0;
    let vh = 0;
    let cols = 72;
    let rows = 31;
    let kh = 19; // rows of the knot window
    let cw = 8;
    let lh = 17;
    let ox = 0;
    let oy = 0;
    let chars = [];
    let color = new Uint8Array(0);
    let zbuf = new Float32Array(0);
    let lumb = new Float32Array(0);
    let weave = [];
    const born = clock();
    let lastDraw = -1e9;
    let fps = 30;
    let readySent = false;

    // progress + log
    const log = []; // { text, state: run | ok | err | info | cursor, at }
    let target = 0;
    let shown = 0;
    let lastStep = 0;
    let doneAt = -1;
    let stallNoted = false;
    // glitches
    let glitchRow = -1;
    let glitchShift = 0;
    let glitchUntil = 0;
    let nextGlitch = 2200;

    /* ---------- geometry: a tube around a trefoil knot, as points with normals (built once) ---------- */
    const T = 560;
    const P = 28;
    const R = 0.45;
    const pts = new Float32Array(T * P * 3);
    const nrm = new Float32Array(T * P * 3);
    {
      const curve = (t) => [Math.sin(t) + 2 * Math.sin(2 * t), Math.cos(t) - 2 * Math.cos(2 * t), -Math.sin(3 * t)];
      let k = 0;
      for (let i = 0; i < T; i++) {
        const t = (i / T) * Math.PI * 2;
        const p = curve(t);
        const q = curve(t + 0.001);
        let tx = q[0] - p[0];
        let ty = q[1] - p[1];
        let tz = q[2] - p[2];
        let l = Math.hypot(tx, ty, tz);
        tx /= l;
        ty /= l;
        tz /= l;
        // any helper vector that isn't parallel to the tangent gives a ring of the same points
        const hz = Math.abs(tz) > 0.9 ? 0 : 1;
        const hx = 1 - hz;
        let nx = ty * hz;
        let ny = tz * hx - tx * hz;
        let nz = -ty * hx;
        l = Math.hypot(nx, ny, nz);
        nx /= l;
        ny /= l;
        nz /= l;
        const bx = ty * nz - tz * ny;
        const by = tz * nx - tx * nz;
        const bz = tx * ny - ty * nx;
        for (let j = 0; j < P; j++) {
          const a = (j / P) * Math.PI * 2;
          const ca = Math.cos(a);
          const sa = Math.sin(a);
          const ux = nx * ca + bx * sa;
          const uy = ny * ca + by * sa;
          const uz = nz * ca + bz * sa;
          pts[k] = p[0] + ux * R;
          pts[k + 1] = p[1] + uy * R;
          pts[k + 2] = p[2] + uz * R;
          nrm[k] = ux;
          nrm[k + 1] = uy;
          nrm[k + 2] = uz;
          k += 3;
        }
      }
    }

    // rasterise the knot into a W×H character window: nearest point per cell, Lambert-lit
    function knot(A, B, C, W, H) {
      zbuf.fill(0);
      const ca = Math.cos(A);
      const sa = Math.sin(A);
      const cb = Math.cos(B);
      const sb = Math.sin(B);
      const cc = Math.cos(C);
      const sc = Math.sin(C);
      // R = Rx(A) · Ry(B) · Rz(C): spin about the knot's own axis, then tilt it towards the viewer
      const m00 = cb * cc;
      const m01 = -cb * sc;
      const m02 = sb;
      const m10 = ca * sc + sa * sb * cc;
      const m11 = ca * cc - sa * sb * sc;
      const m12 = -sa * cb;
      const m20 = sa * sc - ca * sb * cc;
      const m21 = sa * cc + ca * sb * sc;
      const m22 = ca * cb;
      const D = 9.5; // camera distance
      const ext = 3.45; // knot radius, tube included
      const k = Math.min((0.44 * W * D) / ext, (0.47 * H * D * lh) / (cw * ext));
      const ky = (k * cw) / lh; // characters are taller than wide
      const cx = W / 2;
      const cy = H / 2;
      // light from the upper left, towards the viewer
      const Lx = -0.42;
      const Ly = 0.62;
      const Lz = -0.66;
      for (let i = 0, n = pts.length; i < n; i += 3) {
        const x = pts[i];
        const y = pts[i + 1];
        const z = pts[i + 2];
        const ooz = 1 / (m20 * x + m21 * y + m22 * z + D);
        const col = Math.floor(cx + (m00 * x + m01 * y + m02 * z) * k * ooz);
        const row = Math.floor(cy - (m10 * x + m11 * y + m12 * z) * ky * ooz);
        if (col < 0 || col >= W || row < 0 || row >= H) continue;
        const cell = row * W + col;
        if (ooz <= zbuf[cell]) continue;
        zbuf[cell] = ooz;
        const a = nrm[i];
        const b = nrm[i + 1];
        const c = nrm[i + 2];
        lumb[cell] = (m00 * a + m01 * b + m02 * c) * Lx + (m10 * a + m11 * b + m12 * c) * Ly + (m20 * a + m21 * b + m22 * c) * Lz;
      }
    }

    function layout() {
      const availW = vw * 0.94;
      const availH = vh * 0.86;
      // as many columns as fit at the preferred size (more columns, more detail in the knot)...
      const want = vw < 520 ? 12 : 14;
      cols = Math.max(44, Math.min(96, Math.floor(availW / (want * 0.6)))) & ~1;
      const narrow = cols < 60;
      // ...and a font that fits them, with room for at least a 15-row knot window
      const fs = Math.max(8, Math.min(want, Math.floor(availW / (cols * 0.61)), Math.floor(availH / (27 * 1.3))));
      ctx.font = `${fs}px ui-monospace, SFMono-Regular, Menlo, Consolas, "Liberation Mono", monospace`;
      ctx.textBaseline = 'top';
      cw = ctx.measureText('M').width;
      lh = Math.round(fs * 1.3);
      // ...then the knot window takes the height that is left: more rows, more detail
      kh = Math.max(7, Math.min(narrow ? 22 : 28, Math.floor(availH / lh) - 12));
      rows = kh + 12;
      ox = Math.round((vw - cols * cw) / 2);
      oy = Math.round((vh - rows * lh) / 2);
      chars = new Array(cols * rows).fill(' ');
      color = new Uint8Array(cols * rows);
      zbuf = new Float32Array((cols - 2) * kh);
      lumb = new Float32Array((cols - 2) * kh);
      weave = new Array((cols - 2) * kh).fill('');
    }

    function resize(m) {
      vw = m.w;
      vh = m.h;
      cv.width = Math.round(vw * m.dpr);
      cv.height = Math.round(vh * m.dpr);
      ctx.setTransform(m.dpr, 0, 0, m.dpr, 0, 0);
      layout();
    }

    function put(x, y, s, c) {
      if (y < 0 || y >= rows) return;
      for (let i = 0; i < s.length; i++) {
        const xx = x + i;
        if (xx < 0 || xx >= cols) continue;
        chars[y * cols + xx] = s[i];
        color[y * cols + xx] = c;
      }
    }
    const fit = (s, n) => (s.length > n ? s.slice(0, Math.max(0, n - 2)) + '..' : s);
    const pad = (n, w) => String(n).padStart(w, '0');

    function compose(t, dt) {
      chars.fill(' ');
      color.fill(0);
      const narrow = cols < 60;
      const kw = cols - 2;
      // it spins about its own axis (3-fold symmetric, so the spin never seems to stop) and wobbles in tilt,
      // which keeps the trefoil readable instead of tumbling edge-on into a blob
      const s = t * (reduced ? 0.12 : 1);
      const A = 0.42 + 0.32 * Math.sin(s * 0.00037);
      const B = 0.3 * Math.sin(s * 0.00023 + 0.8);
      const C = s * 0.00056;
      knot(A, B, C, kw, kh);

      // a glitch now and then: one row slips sideways and sprays noise
      if (!reduced && t > nextGlitch) {
        glitchRow = 1 + Math.floor(Math.random() * (kh - 2));
        glitchShift = (Math.random() < 0.5 ? -1 : 1) * (1 + Math.floor(Math.random() * 3));
        glitchUntil = t + 90 + Math.random() * 90;
        nextGlitch = t + 1800 + Math.random() * 2600;
      }
      const glitching = t < glitchUntil;
      const scanY = reduced ? -9 : ((t % 2600) / 2600) * (kh + 8) - 4;
      const dissolve = doneAt >= 0 ? (t - doneAt) / 650 : -1;

      // behind it, the woven line work of a banknote. Flat stretches use ' - . for a third of a row each,
      // steep ones lean into slashes, so the strands read as curves and not as dots
      weave.fill('');
      const strands = narrow ? 4 : 6;
      const turns = narrow ? 1.5 : 2.5;
      const curve = (x, k) => {
        const u = x / kw;
        const swell = 0.2 + 0.26 * Math.abs(Math.cos(u * Math.PI * turns));
        return kh * (0.5 + swell * Math.sin(u * Math.PI * 2 * turns + (k / strands) * Math.PI * 2 + s * 0.00025));
      };
      for (let k = 0; k < strands; k++) {
        for (let x = 0; x < kw; x++) {
          const v = curve(x, k);
          const y = Math.floor(v);
          if (y < 0 || y >= kh) continue;
          const slope = curve(x + 0.5, k) - curve(x - 0.5, k);
          weave[y * kw + x] = slope > 0.45 ? '\\' : slope < -0.45 ? '/' : "'-."[Math.floor((v - y) * 3)];
        }
      }

      for (let y = 0; y < kh; y++) {
        const shift = glitching && y === glitchRow ? glitchShift : 0;
        const onScan = y === Math.round(scanY);
        for (let x = 0; x < kw; x++) {
          const sx = x - shift;
          let ch = ' ';
          let c = 0;
          if (sx >= 0 && sx < kw) {
            const i = y * kw + sx;
            if (zbuf[i] > 0) {
              const L = lumb[i];
              const idx = L <= 0 ? 0 : 1 + Math.min(8, Math.floor(L * 9));
              ch = RAMP[idx];
              c = idx < 3 ? 1 : idx < 7 ? 2 : 3;
              if (zbuf[i] < 0.088 && c > 1) c--; // far side of the knot a touch dimmer
              if (dissolve >= 0) {
                const h = hash(i);
                if (h < dissolve) ch = ' ';
                else if (h < dissolve + 0.12) {
                  ch = NOISE[Math.floor(h * 997) % NOISE.length];
                  c = 4;
                }
              }
            }
          }
          if (ch === ' ' && weave[y * kw + x]) ch = weave[y * kw + x];
          if (onScan) {
            if (c === 0) {
              ch = '-';
              c = 7;
            } else c = 4;
          }
          if (ch !== ' ') put(x + 1, y + 1, ch, c);
        }
        if (glitching && y === glitchRow) {
          for (let n = 0; n < 4; n++) put(1 + Math.floor(Math.random() * kw), y + 1, NOISE[Math.floor(Math.random() * NOISE.length)], 4);
        }
      }

      // frame + title
      const rule = '+' + '-'.repeat(cols - 2) + '+';
      put(0, 0, rule, 1);
      put(0, kh + 1, rule, 1);
      for (let y = 1; y <= kh; y++) {
        put(0, y, '|', 1);
        put(cols - 1, y, '|', 1);
      }
      const title = 'CM :: LAB NOTEBOOK';
      let shownTitle = '';
      for (let i = 0; i < title.length; i++) {
        const ch = title[i];
        shownTitle += ch === ' ' || reduced || t > 180 + i * 45 ? ch : SCRAMBLE[Math.floor(Math.random() * SCRAMBLE.length)];
      }
      put(2, 0, '[ ' + shownTitle + ' ]', 4);
      const tag = narrow ? '[ BOOT ]' : '[ BOOT v26.12 ]';
      put(cols - 2 - tag.length, 0, tag, 2);

      // telemetry in the window corners
      const deg = (r) => pad(Math.round(((((r * 180) / Math.PI) % 360) + 360) % 360) % 360, 3);
      const tl = narrow ? `ROT ${deg(A)}/${deg(B)}` : `ROT X${deg(A)} Y${deg(B)} Z${deg(C)}`;
      const tr = `${Math.min(99, Math.round(fps))} FPS`;
      const bl = narrow ? 'KNOT(2,3)' : `TREFOIL(2,3)  ${T * P} PTS`;
      const br = `T+${(t / 1000).toFixed(2)}s`;
      put(2, 1, tl, 1);
      put(cols - 2 - tr.length, 1, tr, 1);
      put(2, kh, bl, 1);
      put(cols - 2 - br.length, kh, br, 1);

      // boot log: the last six lines, typed out
      const lines = log.slice(-6);
      const room = cols - 8;
      for (let i = 0; i < lines.length; i++) {
        const L = lines[i];
        const y = kh + 3 + i;
        const text = fit(L.text, room - 2);
        const n = reduced ? text.length : Math.max(0, Math.min(text.length, Math.floor((t - L.at) * 0.085)));
        const newest = i === lines.length - 1;
        put(0, y, L.state === 'err' ? '!' : '>', L.state === 'err' ? 6 : 2);
        put(2, y, text.slice(0, n), L.state === 'err' ? 6 : newest ? 4 : 3);
        if (n < text.length) continue;
        if (L.state === 'cursor') {
          if (Math.floor(t / 420) % 2 === 0) put(3 + text.length, y, '_', 4);
          continue;
        }
        if (L.state === 'info') continue;
        for (let x = 3 + text.length; x < cols - 5; x++) put(x, y, '.', 0);
        if (L.state === 'ok') put(cols - 4, y, '[OK]', 5);
        else if (L.state === 'err') put(cols - 4, y, '[!!]', 6);
        else put(cols - 4, y, '[' + SPIN[Math.floor(t / 90) % 4] + ']', 3);
      }

      // progress: ease towards the last step, creeping a little while a step runs so it never looks stuck
      const creep = doneAt >= 0 ? 0 : Math.min(0.07, ((t - lastStep) / 1000) * 0.035);
      const goal = doneAt >= 0 ? 1 : Math.min(0.99, target + creep);
      shown = Math.max(shown, shown + (goal - shown) * Math.min(1, dt * 5));
      const pct = ' ' + String(Math.round(shown * 100)).padStart(3) + '%';
      const eta = narrow ? '' : doneAt >= 0 ? '  ETA: now' : '  ETA: 1 coffee';
      const inner = cols - 2 - pct.length - eta.length;
      const filled = Math.round(shown * inner);
      const yb = kh + 10;
      put(0, yb, '[', 1);
      put(1, yb, '#'.repeat(filled), 3);
      if (filled < inner) {
        put(1 + filled, yb, doneAt >= 0 ? '#' : SPIN[Math.floor(t / 90) % 4], 4);
        put(2 + filled, yb, '.'.repeat(Math.max(0, inner - filled - 1)), 0);
      }
      put(1 + inner, yb, ']', 1);
      put(2 + inner, yb, pct, 4);
      put(2 + inner + pct.length, yb, eta, 1);

      // a rotating tip on the last line
      const tip = 'TIP: ' + TIPS[Math.floor(t / 3600) % TIPS.length];
      put(0, kh + 11, fit(tip, cols), 1);

      if (doneAt < 0 && !stallNoted && log.length && t - lastStep > 20000) {
        stallNoted = true;
        log.push({ text: 'still brewing. slow connection?', state: 'info', at: t });
      }
    }

    // one fillText per colour per row: monospace keeps everything on the grid
    function draw() {
      ctx.clearRect(0, 0, vw, vh);
      for (let y = 0; y < rows; y++) {
        const base = y * cols;
        for (let c = 0; c < PAL.length; c++) {
          let s = '';
          let any = false;
          for (let x = 0; x < cols; x++) {
            const i = base + x;
            if (color[i] === c && chars[i] !== ' ') {
              s += chars[i];
              any = true;
            } else s += ' ';
          }
          if (!any) continue;
          ctx.fillStyle = PAL[c];
          ctx.fillText(s.trimEnd(), ox, oy + y * lh);
        }
      }
    }

    function loop() {
      if (stopped) return;
      later(loop);
      const t = clock() - born;
      if (t - lastDraw < 31) return; // ~30 fps is plenty for ASCII
      const dt = Math.min(0.2, (t - lastDraw) / 1000);
      fps = fps * 0.85 + (1 / Math.max(dt, 0.001)) * 0.15;
      lastDraw = t;
      compose(t, dt);
      draw();
      if (!readySent) {
        readySent = true;
        if (typeof scope.postMessage === 'function') scope.postMessage({ type: 'ready' });
      }
    }

    function settle(state) {
      const L = log[log.length - 1];
      if (L && L.state === 'run') L.state = state;
    }

    function handle(m) {
      const t = clock() - born;
      if (m.type === 'init') {
        cv = m.canvas;
        ctx = cv.getContext('2d');
        reduced = !!m.reduced;
        resize(m);
        log.push({ text: 'power on', state: 'ok', at: t - 1000 });
        log.push({ text: 'fetch bundle: three.js, 1 top hat', state: 'run', at: t });
        lastStep = t;
        loop();
      } else if (!ctx) {
        return;
      } else if (m.type === 'resize') {
        resize(m);
      } else if (m.type === 'step') {
        settle('ok');
        target = Math.max(target, m.p);
        lastStep = t;
        log.push({ text: m.label, state: 'run', at: t });
      } else if (m.type === 'done') {
        settle('ok');
        target = 1;
        doneAt = t;
        log.push({ text: 'all systems nominal', state: 'ok', at: t });
        log.push({ text: 'pick up the notebook', state: 'cursor', at: t + 150 });
      } else if (m.type === 'fail') {
        settle('err');
        log.push({ text: m.msg, state: 'err', at: t });
      } else if (m.type === 'stop') {
        stopped = true;
      }
    }

    scope.onmessage = (e) => handle(e.data);
    return handle;
  }

  /* ---------- start it: in a worker if possible, here otherwise ---------- */
  var reduced = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var size = function () {
    return { w: innerWidth, h: innerHeight, dpr: Math.min(window.devicePixelRatio || 1, 2) };
  };
  var send = function () {};
  var stop = function () {};
  var mode = 'worker';
  var sent = []; // replayed if the worker never draws and we fall back

  function here(canvas) {
    mode = 'main thread';
    var handle = program({ requestAnimationFrame: requestAnimationFrame.bind(window) });
    handle(Object.assign({ type: 'init', canvas: canvas, reduced: reduced }, size()));
    send = handle;
    stop = function () {
      handle({ type: 'stop' });
    };
  }

  try {
    if (!screen.transferControlToOffscreen || typeof Worker !== 'function') throw new Error('no offscreen');
    var url = URL.createObjectURL(new Blob(['(' + program + ')(self);'], { type: 'text/javascript' }));
    var worker = new Worker(url);
    var off = screen.transferControlToOffscreen();
    worker.postMessage(Object.assign({ type: 'init', canvas: off, reduced: reduced }, size()), [off]);
    var settled = false;
    var fallBack = function () {
      if (settled) return;
      settled = true;
      worker.terminate();
      URL.revokeObjectURL(url);
      // the old canvas belongs to the worker now: draw on a fresh one
      var fresh = document.createElement('canvas');
      fresh.setAttribute('aria-hidden', 'true');
      screen.replaceWith(fresh);
      here(fresh);
      sent.forEach(function (m) {
        send(m);
      });
    };
    worker.onmessage = function (e) {
      if (e.data && e.data.type === 'ready') settled = true;
    };
    worker.onerror = fallBack;
    setTimeout(fallBack, 3000);
    send = function (m) {
      worker.postMessage(m);
      sent.push(m);
    };
    stop = function () {
      worker.terminate();
      URL.revokeObjectURL(url);
    };
  } catch (e) {
    here(screen);
  }

  addEventListener('resize', function () {
    send(Object.assign({ type: 'resize' }, size()));
  });

  window.__loader = {
    step: function (p, label) {
      send({ type: 'step', p: p, label: label });
    },
    done: function () {
      send({ type: 'done' });
    },
    fail: function (msg) {
      send({ type: 'fail', msg: msg });
      var sr = root.querySelector('.loader__sr');
      if (sr) sr.textContent = 'Something failed to load. Showing the plain version instead.';
    },
    stop: function () {
      stop();
    },
    get mode() {
      return mode; // 'worker' or 'main thread', for debugging
    },
  };
})();
