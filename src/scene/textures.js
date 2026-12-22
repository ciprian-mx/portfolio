import * as THREE from 'three';
import { drawRosette, guilloche } from '../book/art.js';

/* Procedural textures, painted on canvases at load time: no image downloads for the desk. */

// ---------- small seeded noise ----------
export function rng(seed = 1) {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return (s >>> 0) / 4294967296;
  };
}

function makeNoise(seed = 7, period = 256, periodY = period) {
  const r = rng(seed);
  const P = new Uint8Array(512);
  const perm = [...Array(256).keys()];
  for (let i = 255; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [perm[i], perm[j]] = [perm[j], perm[i]];
  }
  for (let i = 0; i < 512; i++) P[i] = perm[i & 255];
  const V = new Float32Array(256).map(() => r());
  const fade = (t) => t * t * (3 - 2 * t);
  const wrap = (i, n) => ((i % n) + n) % n;
  return (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y);
    const xf = x - xi, yf = y - yi;
    // the lattice repeats every `period` cells, so textures built from it tile seamlessly
    const X = wrap(xi, period), Y = wrap(yi, periodY), X1 = wrap(xi + 1, period), Y1 = wrap(yi + 1, periodY);
    const a = V[P[P[X] + Y]], b = V[P[P[X1] + Y]];
    const c = V[P[P[X] + Y1]], d = V[P[P[X1] + Y1]];
    const u = fade(xf), v = fade(yf);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  };
}

function canvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

export function texFrom(c, { repeat = null, srgb = true, aniso = 8 } = {}) {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = aniso;
  if (repeat) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeat[0], repeat[1]);
  }
  return t;
}

// ---------- smoked walnut: straight grain, open pores, wide boards ----------
export function woodTexture() {
  const W = 1024, H = 1024;
  const c = canvas(W, H);
  const g = c.getContext('2d');
  const img = g.createImageData(W, H);
  // whole numbers of noise cells across the width, so the grain runs on where the texture repeats
  const n = makeNoise(11, 4, 256);
  const n2 = makeNoise(23, 20, 256);
  const cell = 4 / W;
  const r = rng(8);
  const dark = [33, 22, 16], light = [88, 59, 39];
  const boards = 4;
  const tone = [...Array(boards)].map(() => (r() - 0.5) * 0.16);
  const shift = [...Array(boards)].map(() => r() * 400);
  for (let y = 0; y < H; y++) {
    const b = Math.floor((y / H) * boards);
    const yb = y + shift[b];
    const seam = Math.min((y % (H / boards)) / 2, 1);
    for (let x = 0; x < W; x++) {
      const drift = n(x * cell + shift[b], yb * 0.011) * 26;
      const ring = 0.5 + 0.5 * Math.sin((yb + drift * 3.1) * 0.105 + n(x * cell, yb * 0.03) * 5);
      const fine = n2(x * cell * 5, yb * 0.85);
      const pore = n2(x * cell * 10 + 90, yb * 1.6) > 0.8 ? 0.22 : 0;
      const t = Math.min(1, Math.max(0, 0.16 + ring * 0.34 + fine * 0.42 - pore + tone[b])) * (0.45 + 0.55 * seam);
      const i = (y * W + x) * 4;
      img.data[i] = dark[0] + (light[0] - dark[0]) * t;
      img.data[i + 1] = dark[1] + (light[1] - dark[1]) * t;
      img.data[i + 2] = dark[2] + (light[2] - dark[2]) * t;
      img.data[i + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  return texFrom(c, { repeat: [3, 2] });
}

// ---------- pebbled leather, as a tiling height map ----------
let hide = null; // the pad, coaster, pen cup and mouse mat are all cut from the same hide
export function leatherBump(repeat = [20, 14]) {
  if (hide) {
    const t = hide.clone();
    t.repeat.set(...repeat);
    return t;
  }
  const S = 256;
  const c = canvas(S, S);
  const g = c.getContext('2d');
  const r = rng(4);
  // scattered points; the ridges are where two of them are equally far away
  const pts = [...Array(260)].map(() => [r() * S, r() * S]);
  const cell = 32, grid = new Map();
  pts.forEach(([x, y]) => {
    for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) {
      const k = Math.floor((x + ox) / cell) + ',' + Math.floor((y + oy) / cell);
      if (!grid.has(k)) grid.set(k, []);
      grid.get(k).push([x + ox, y + oy]);
    }
  });
  const n = S / cell;
  const near = [...Array(n * n)].map((_, k) => {
    const list = [];
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) list.push(...(grid.get((k % n) + i + ',' + (Math.floor(k / n) + j)) || []));
    return list;
  });
  const img = g.createImageData(S, S);
  for (let y = 0; y < S; y++)
    for (let x = 0; x < S; x++) {
      let d1 = 1e9, d2 = 1e9; // squared
      const list = near[Math.floor(y / cell) * n + Math.floor(x / cell)];
      for (let k = 0; k < list.length; k++) {
        const dx = list[k][0] - x, dy = list[k][1] - y;
        const d = dx * dx + dy * dy;
        if (d < d1) {
          d2 = d1;
          d1 = d;
        } else if (d < d2) d2 = d;
      }
      const v = Math.min(1, (Math.sqrt(d2) - Math.sqrt(d1)) / 7) * 200 + 40 + r() * 15;
      const i = (y * S + x) * 4;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
      img.data[i + 3] = 255;
    }
  g.putImageData(img, 0, 0);
  hide = texFrom(c, { repeat, srgb: false });
  return hide;
}

// ---------- the desk pad: navy leather, tooled in gold like an old map case ----------
export function deskPad(wCm = 65, hCm = 45) {
  const ppc = 32; // px per cm
  const W = wCm * ppc, H = hCm * ppc;
  const c = canvas(W, H); // what you see
  const m = canvas(W, H); // where it is metal: green = roughness, blue = metalness
  const g = c.getContext('2d');
  const q = m.getContext('2d');
  const base = g.createRadialGradient(W * 0.55, H * 0.4, 60, W * 0.5, H * 0.5, W * 0.62);
  base.addColorStop(0, '#1c3159');
  base.addColorStop(1, '#0f1a32');
  g.fillStyle = base;
  g.fillRect(0, 0, W, H);
  q.fillStyle = 'rgb(0,176,0)';
  q.fillRect(0, 0, W, H);
  const foil = (draw, a = 1) => {
    for (const [ctx, col] of [[g, `rgba(214,184,126,${a})`], [q, `rgba(0,92,190,${a})`]]) {
      ctx.save();
      ctx.strokeStyle = ctx.fillStyle = col;
      draw(ctx);
      ctx.restore();
    }
  };
  const rect = (x, w, a) => foil((k) => ((k.lineWidth = w), k.strokeRect(x * ppc, x * ppc, W - 2 * x * ppc, H - 2 * x * ppc)), a);
  rect(0.72, 3.4, 0.95);
  rect(0.95, 1.2, 0.9);
  rect(2.05, 1.2, 0.9);
  // plaited waves between the rules
  foil((k) => {
    k.lineWidth = 1.05;
    const A = 0.4 * ppc, mid = 1.5 * ppc, L = 1.6 * ppc;
    const run = (len, put) => {
      const waves = Math.round((len - 2 * mid) / L);
      for (let s = 0; s < 4; s++) {
        k.beginPath();
        for (let i = 0; i <= waves * 16; i++) {
          const u = mid + ((len - 2 * mid) * i) / (waves * 16);
          const v = A * Math.sin((i / 16) * Math.PI * 2 + (s * Math.PI) / 2);
          const [x, y] = put(u, v);
          i ? k.lineTo(x, y) : k.moveTo(x, y);
        }
        k.stroke();
      }
    };
    run(W, (u, v) => [u, mid + v]);
    run(W, (u, v) => [u, H - mid + v]);
    run(H, (u, v) => [mid + v, u]);
    run(H, (u, v) => [W - mid + v, u]);
  }, 0.75);
  // a graticule so faint you only see it when the lamp catches it
  const M = 2.5 * ppc;
  foil((k) => {
    for (let cm = 0; cm <= wCm - 5; cm++) {
      k.globalAlpha = cm % 5 ? 0.35 : 1;
      k.lineWidth = cm % 5 ? 0.8 : 1.2;
      k.beginPath();
      k.moveTo(M + cm * ppc, M);
      k.lineTo(M + cm * ppc, H - M);
      k.stroke();
    }
    for (let cm = 0; cm <= hCm - 5; cm++) {
      k.globalAlpha = cm % 5 ? 0.35 : 1;
      k.lineWidth = cm % 5 ? 0.8 : 1.2;
      k.beginPath();
      k.moveTo(M, M + cm * ppc);
      k.lineTo(W - M, M + cm * ppc);
      k.stroke();
    }
  }, 0.2);
  // corner rosettes
  foil((k) => {
    for (const [x, y] of [[M, M], [W - M, M], [M, H - M], [W - M, H - M]]) {
      k.save();
      k.beginPath();
      k.rect(M, M, W - 2 * M, H - 2 * M);
      k.clip();
      drawRosette(k, x, y, 5.4 * ppc, guilloche('Desk', 0.8), { color: k.strokeStyle, width: 1.1, steps: 900 });
      k.restore();
    }
  }, 0.62);
  foil((k) => {
    k.font = `italic 400 ${0.86 * ppc}px "Bona Nova", serif`;
    k.fillText('Self-healing. Cut here,', M + 5.8 * ppc, H - M - 1.65 * ppc);
    k.fillText('not in production.', M + 5.8 * ppc, H - M - 0.55 * ppc);
  }, 0.95);
  return { map: texFrom(c, { aniso: 12 }), metal: texFrom(m, { aniso: 4, srgb: false }) };
}

// ---------- wallpaper: barleycorn, tone on tone ----------
export function wallpaper(repeat = [22, 10]) {
  const S = 256;
  const c = canvas(S, S);
  const g = c.getContext('2d');
  g.fillStyle = '#14312a';
  g.fillRect(0, 0, S, S);
  g.strokeStyle = 'rgba(196,176,120,0.2)';
  g.lineWidth = 1.5;
  for (let r = -1; r <= 9; r++) {
    g.beginPath();
    for (let i = 0; i <= 48; i++) {
      const y = r * 32 + 28 * Math.sin((i / 48) * Math.PI * 4 + (r % 2 ? Math.PI : 0));
      i ? g.lineTo((i / 48) * S, y) : g.moveTo(0, y);
    }
    g.stroke();
  }
  return texFrom(c, { repeat });
}

// ---------- book cloth for the 3D books, tinted ----------
export function clothTexture(color, repeat = [6, 5]) {
  const S = 128;
  const c = canvas(S, S);
  const g = c.getContext('2d');
  g.fillStyle = color;
  g.fillRect(0, 0, S, S);
  const r = rng(9);
  for (let y = 0; y < S; y += 2)
    for (let x = 0; x < S; x += 2) {
      const over = (x / 2 + y / 2) % 2;
      g.fillStyle = over ? `rgba(255,255,255,${0.02 + r() * 0.05})` : `rgba(0,0,0,${0.06 + r() * 0.12})`;
      g.fillRect(x, y, 2, 2);
    }
  return texFrom(c, { repeat });
}

// ---------- soft round sprite (glow, steam, dust) ----------
export function softSprite(inner = 'rgba(255,255,255,1)', outer = 'rgba(255,255,255,0)') {
  const S = 128;
  const c = canvas(S, S);
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
  grad.addColorStop(0, inner);
  grad.addColorStop(1, outer);
  g.fillStyle = grad;
  g.fillRect(0, 0, S, S);
  return texFrom(c);
}

// ---------- text label on a canvas ----------
export function labelTexture(w, h, draw, opts) {
  const c = canvas(w, h);
  draw(c.getContext('2d'), w, h);
  return texFrom(c, opts);
}

// ---------- CSS paper, book cloth and stamp ink, as data URLs ----------
export function cssTextures() {
  // security paper: a soft mottled sheet with a few coloured fibres pressed into it
  const S = 512;
  const c = canvas(S, S);
  const g = c.getContext('2d');
  const img = g.createImageData(S, S);
  const n = makeNoise(42);
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const i = (y * S + x) * 4;
      const v = n((x / S) * 40, (y / S) * 40) * 0.34 + Math.random() * 0.66;
      img.data[i] = 58;
      img.data[i + 1] = 74;
      img.data[i + 2] = 66;
      img.data[i + 3] = Math.max(0, (v - 0.44) * 0.12) * 255;
    }
  }
  g.putImageData(img, 0, 0);
  const r = rng(11);
  g.lineCap = 'round';
  for (let i = 0; i < 30; i++) {
    const x = 20 + r() * (S - 40);
    const y = 20 + r() * (S - 40);
    const a = r() * 6.28;
    const l = 5 + r() * 8;
    g.strokeStyle = ['rgba(36,82,63,.34)', 'rgba(176,141,79,.42)', 'rgba(42,65,102,.32)', 'rgba(122,38,48,.26)'][i % 4];
    g.lineWidth = 0.8;
    g.beginPath();
    g.moveTo(x, y);
    g.quadraticCurveTo(x + Math.cos(a) * l * 0.6 + (r() - 0.5) * 7, y + Math.sin(a) * l * 0.6 + (r() - 0.5) * 7, x + Math.cos(a) * l, y + Math.sin(a) * l);
    g.stroke();
  }
  const grain = c.toDataURL('image/png');

  // book cloth: warp and weft, each thread lit from above
  const L = 192;
  const c2 = canvas(L, L);
  const g2 = c2.getContext('2d');
  const img2 = g2.createImageData(L, L);
  const nb = makeNoise(21, 64);
  const P = 4; // pixels per thread
  for (let y = 0; y < L; y++) {
    for (let x = 0; x < L; x++) {
      const i = (y * L + x) * 4;
      const over = (Math.floor(x / P) + Math.floor(y / P)) % 2 === 0;
      const u = ((over ? x : y) % P) / (P - 1) - 0.5; // across the thread
      const w = ((over ? y : x) % P) / (P - 1) - 0.5; // along it: it dips under its neighbours
      const slub = nb((over ? Math.floor(x / P) * 3 : x / 9), over ? y / 9 : Math.floor(y / P) * 3) - 0.5;
      const v = (over ? -u : -u * 0.7) * 0.34 - Math.abs(w) * 0.34 + 0.05 + slub * 0.34 + (Math.random() - 0.5) * 0.08;
      img2.data[i] = img2.data[i + 1] = img2.data[i + 2] = v > 0 ? 255 : 0;
      img2.data[i + 3] = Math.min(0.42, Math.abs(v) * (v > 0 ? 0.42 : 1.15)) * 255;
    }
  }
  g2.putImageData(img2, 0, 0);
  const cloth = c2.toDataURL('image/png');

  // rubber-stamp ink: mostly solid, with speckles where the ink didn't take
  const M = 200;
  const c3 = canvas(M, M);
  const g3 = c3.getContext('2d');
  const img3 = g3.createImageData(M, M);
  const n3 = makeNoise(77);
  for (let y = 0; y < M; y++) {
    for (let x = 0; x < M; x++) {
      const i = (y * M + x) * 4;
      const v = n3(x * 0.06, y * 0.06) * 0.7 + Math.random() * 0.3;
      img3.data[i] = img3.data[i + 1] = img3.data[i + 2] = 0;
      img3.data[i + 3] = v < 0.3 ? 40 : v < 0.38 ? 150 : 255;
    }
  }
  g3.putImageData(img3, 0, 0);
  const ink = c3.toDataURL('image/png');

  const root = document.documentElement.style;
  root.setProperty('--grain', `url(${grain})`);
  root.setProperty('--cloth', `url(${cloth})`);
  root.setProperty('--inkmask', `url(${ink})`);
}
