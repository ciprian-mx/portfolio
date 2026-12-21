import * as THREE from 'three';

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

function makeNoise(seed = 7, period = 256) {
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
  const wrap = (i) => ((i % period) + period) % period;
  return (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y);
    const xf = x - xi, yf = y - yi;
    // the lattice repeats every `period` cells, so textures built from it tile seamlessly
    const X = wrap(xi), Y = wrap(yi), X1 = wrap(xi + 1), Y1 = wrap(yi + 1);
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

// ---------- walnut desk ----------
export function woodTexture() {
  const W = 1024, H = 1024;
  const c = canvas(W, H);
  const g = c.getContext('2d');
  const img = g.createImageData(W, H);
  const n = makeNoise(11);
  const n2 = makeNoise(23);
  const light = [128, 84, 52], dark = [62, 36, 20];
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      // long grain: stretched noise, plus fine streaks
      const warp = n(x * 0.004, y * 0.02) * 6;
      let v = n(x * 0.0018 + warp * 0.2, y * 0.045 + warp);
      v = 0.5 + 0.5 * Math.sin((v * 9 + y * 0.012) * Math.PI);
      const fine = n2(x * 0.06, y * 0.9) * 0.35;
      let t = Math.min(1, Math.max(0, v * 0.65 + fine));
      t = t * t * (3 - 2 * t);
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

// ---------- self-healing cutting mat (the green from the reference) ----------
export function matTexture(wCm = 65, hCm = 45) {
  const ppc = 32; // px per cm
  const W = wCm * ppc, H = hCm * ppc;
  const c = canvas(W, H);
  const g = c.getContext('2d');
  g.fillStyle = '#3f8f5c';
  g.fillRect(0, 0, W, H);
  // mottled surface
  const n = makeNoise(5);
  const img = g.getImageData(0, 0, W, H);
  for (let y = 0; y < H; y += 1) {
    for (let x = 0; x < W; x += 1) {
      const i = (y * W + x) * 4;
      const v = (n(x * 0.01, y * 0.01) - 0.5) * 18 + (Math.random() - 0.5) * 10;
      img.data[i] += v;
      img.data[i + 1] += v * 1.2;
      img.data[i + 2] += v;
    }
  }
  g.putImageData(img, 0, 0);

  const m = 1.4 * ppc; // margin
  const line = (x1, y1, x2, y2, w, a) => {
    g.strokeStyle = `rgba(214, 240, 220, ${a})`;
    g.lineWidth = w;
    g.beginPath();
    g.moveTo(x1, y1);
    g.lineTo(x2, y2);
    g.stroke();
  };
  for (let cm = 0; cm <= wCm - 2.8; cm += 0.5) {
    const x = m + cm * ppc;
    const major = cm % 5 === 0, unit = cm % 1 === 0;
    line(x, m, x, H - m, major ? 2.2 : unit ? 1.1 : 0.6, major ? 0.55 : unit ? 0.3 : 0.14);
  }
  for (let cm = 0; cm <= hCm - 2.8; cm += 0.5) {
    const y = m + cm * ppc;
    const major = cm % 5 === 0, unit = cm % 1 === 0;
    line(m, y, W - m, y, major ? 2.2 : unit ? 1.1 : 0.6, major ? 0.55 : unit ? 0.3 : 0.14);
  }
  // diagonal guides
  g.save();
  g.beginPath();
  g.rect(m, m, W - 2 * m, H - 2 * m);
  g.clip();
  for (const deg of [45, 60, 30]) {
    const r = (deg * Math.PI) / 180;
    line(W - m, H - m, W - m - Math.cos(r) * W, H - m - Math.sin(r) * W, 1.2, 0.35);
  }
  g.restore();
  // ruler numbers like the reference
  g.fillStyle = 'rgba(224, 246, 228, 0.85)';
  g.font = `600 ${0.62 * ppc}px "JetBrains Mono", monospace`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  for (let cm = 1; cm <= wCm - 3; cm++) {
    const x = m + cm * ppc;
    g.fillText(String(cm), x, m * 0.5);
    g.fillText(String(cm), x, H - m * 0.5);
  }
  for (let cm = 1; cm <= hCm - 3; cm++) {
    const y = m + cm * ppc;
    g.fillText(String(cm), m * 0.5, y);
    g.fillText(String(cm), W - m * 0.5, y);
  }
  g.font = `700 ${0.5 * ppc}px "JetBrains Mono", monospace`;
  g.textAlign = 'left';
  g.fillText('SELF-HEALING · CUT HERE, NOT IN PRODUCTION', m + 0.4 * ppc, H - m - 0.6 * ppc);
  return texFrom(c, { aniso: 12 });
}

// ---------- coffee ring stain ----------
export function stainTexture() {
  const S = 256;
  const c = canvas(S, S);
  const g = c.getContext('2d');
  const r = rng(3);
  for (let k = 0; k < 3; k++) {
    g.beginPath();
    for (let a = 0; a <= Math.PI * 2.02; a += 0.05) {
      const rr = 92 + Math.sin(a * 3 + k) * 3 + r() * 3;
      const x = S / 2 + Math.cos(a) * rr, y = S / 2 + Math.sin(a) * rr;
      a === 0 ? g.moveTo(x, y) : g.lineTo(x, y);
    }
    g.strokeStyle = `rgba(92, 52, 22, ${0.22 - k * 0.05})`;
    g.lineWidth = 7 - k * 2;
    g.stroke();
  }
  const grad = g.createRadialGradient(S / 2, S / 2, 40, S / 2, S / 2, 96);
  grad.addColorStop(0, 'rgba(110,64,30,0.02)');
  grad.addColorStop(1, 'rgba(110,64,30,0.10)');
  g.fillStyle = grad;
  g.beginPath();
  g.arc(S / 2, S / 2, 96, 0, Math.PI * 2);
  g.fill();
  return texFrom(c);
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

// ---------- CSS paper grain & leather, as data URLs ----------
export function cssTextures() {
  const S = 256;
  const c = canvas(S, S);
  const g = c.getContext('2d');
  const img = g.createImageData(S, S);
  const n = makeNoise(42);
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const i = (y * S + x) * 4;
      // tileable-ish fibre noise
      const v = n(x * 0.08, y * 0.08) * 0.6 + Math.random() * 0.4;
      const a = Math.max(0, (v - 0.45) * 0.22);
      img.data[i] = 90;
      img.data[i + 1] = 70;
      img.data[i + 2] = 40;
      img.data[i + 3] = a * 255;
    }
  }
  g.putImageData(img, 0, 0);
  const grain = c.toDataURL('image/png');

  // pebbled leather: a tileable bump field, lit from the top-left (emboss)
  const L = 256;
  const c2 = canvas(L, L);
  const g2 = c2.getContext('2d');
  const img2 = g2.createImageData(L, L);
  const na = makeNoise(9, 32);
  const nb = makeNoise(21, 64);
  const field = new Float32Array(L * L);
  for (let y = 0; y < L; y++) {
    for (let x = 0; x < L; x++) {
      const v = na(x / 8, y / 8) * 0.62 + nb(x / 4, y / 4) * 0.38;
      // fold the noise into rounded pebbles
      field[y * L + x] = 1 - Math.abs(v - 0.5) * 2;
    }
  }
  const at = (x, y) => field[((y + L) % L) * L + ((x + L) % L)];
  for (let y = 0; y < L; y++) {
    for (let x = 0; x < L; x++) {
      const i = (y * L + x) * 4;
      const e = (at(x - 1, y - 1) - at(x + 1, y + 1)) * 5;
      const crease = Math.max(0, 0.16 - at(x, y)) * 2.2;
      const light = e > 0;
      const s = light ? 255 : 0;
      const a = Math.min(0.34, light ? e * 0.3 : -e * 0.42 + crease * 0.6);
      img2.data[i] = s;
      img2.data[i + 1] = s;
      img2.data[i + 2] = s;
      img2.data[i + 3] = a * 255;
    }
  }
  g2.putImageData(img2, 0, 0);
  const leather = c2.toDataURL('image/png');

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
  root.setProperty('--leather', `url(${leather})`);
  root.setProperty('--inkmask', `url(${ink})`);
}
