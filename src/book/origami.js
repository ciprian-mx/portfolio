/*
  Folded paper, made of real DOM polygons.

  A model is a list of 3D points and the facets between them. Each facet is one <i>, placed by the matrix
  that carries its flat outline onto its three corners in space, so it can bend, open and catch the light
  while it moves. The paper inside it is cut to shape with clip-path. (Not the facet itself: cutting an
  element that also moves in 3D makes the browser mask it again on every frame, which halves the frame rate.)
  Coordinates are the page's: x right, y down, z up towards the reader.
*/

const LIGHT = norm([0.42, -0.5, 0.76]); // the bulb hangs above the top right corner
const VIEW = norm([0, 0.3, 0.95]);

function norm(v) {
  const l = Math.hypot(...v) || 1;
  return v.map((x) => x / l);
}
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const len = (a) => Math.hypot(a[0], a[1], a[2]);
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));

/* rotate points: x, then y, then z, in radians */
export function turn(points, [rx = 0, ry = 0, rz = 0], [tx = 0, ty = 0, tz = 0] = [], k = 1) {
  const [cx, sx, cy, sy, cz, sz] = [Math.cos(rx), Math.sin(rx), Math.cos(ry), Math.sin(ry), Math.cos(rz), Math.sin(rz)];
  return points.map(([x, y, z]) => {
    [y, z] = [y * cx - z * sx, y * sx + z * cx];
    [x, z] = [x * cy + z * sy, -x * sy + z * cy];
    [x, y] = [x * cz - y * sz, x * sz + y * cz];
    return [x * k + tx, y * k + ty, z * k + tz];
  });
}

/* paper in shadow turns cool and green, paper in the light turns warm */
const rgb = {};
function shade(hex, k) {
  const c = (rgb[hex] ||= [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)));
  const to = k < 0 ? [10, 24, 26] : [255, 250, 236];
  const pale = c[1] > 170 ? 0.5 : 1; // white paper never gets as dark as dyed paper
  const m = Math.min(0.72, k < 0 ? -k * 0.95 * pale : k * 1.1);
  return `rgb(${c.map((v, i) => Math.round(v + (to[i] - v) * m)).join(',')})`;
}

export class PaperModel {
  /**
   * @param {HTMLElement} host  positioned element inside a .pops layer; points are relative to it
   * @param {object} m
   *   facets: [[a, b, c, (d)] or { p: [...], c: colour index, flat: [[u, v], ...] }]
   *   pose(t, now) -> points     t = 0 folded away, 1 standing
   *   colors: [front, back, ...]  sheet: { url, w, h } optional artwork printed across all facets
   */
  constructor(host, { facets, pose, colors, sheet = null, contrast = 1 }) {
    this.host = host;
    this.pose = pose;
    this.colors = colors;
    this.contrast = contrast;
    this.sheet = sheet;
    this.t = -1;
    const rest = pose(1, 0);
    this.facets = facets.map((f) => {
      const p = Array.isArray(f) ? f : f.p;
      const flat = f.flat || flatten(p.map((i) => rest[i]));
      const xs = flat.map((q) => q[0]), ys = flat.map((q) => q[1]);
      const x0 = Math.min(...xs) - 1, y0 = Math.min(...ys) - 1;
      const w = Math.max(...xs) - x0 + 1, h = Math.max(...ys) - y0 + 1;
      // grow each facet by half a pixel so neighbours don't show a gap
      const mx = xs.reduce((a, b) => a + b, 0) / xs.length, my = ys.reduce((a, b) => a + b, 0) / ys.length;
      const grown = flat.map(([x, y]) => {
        const l = Math.hypot(x - mx, y - my) || 1;
        return [x + ((x - mx) / l) * 0.55, y + ((y - my) / l) * 0.55];
      });
      const el = document.createElement('i');
      el.className = 'facet';
      el.style.width = w.toFixed(1) + 'px';
      el.style.height = h.toFixed(1) + 'px';
      const paper = document.createElement('i');
      paper.className = 'facet__paper';
      paper.style.clipPath = `polygon(${grown.map(([x, y]) => `${(x - x0).toFixed(2)}px ${(y - y0).toFixed(2)}px`).join(',')})`;
      if (sheet) {
        paper.style.backgroundImage = sheet.url;
        paper.style.backgroundSize = `${sheet.w}px ${sheet.h}px`;
        paper.style.backgroundPosition = `${(-x0).toFixed(1)}px ${(-y0).toFixed(1)}px`;
      }
      if (f.html) paper.innerHTML = f.html;
      if (f.cls) paper.classList.add(...f.cls.split(' '));
      el.append(paper);
      host.append(el);
      return { el, paper, p, c: f.c, uv: flat.map(([x, y]) => [x - x0, y - y0]), side: null, back: f.back, k: f.k };
    });
  }

  set(t, now = 0) {
    this.t = t;
    const P = this.pose(t, now);
    for (const f of this.facets) {
      const [A, B, C] = [P[f.p[0]], P[f.p[1]], P[f.p[2]]];
      const [[u0, v0], [u1, v1], [u2, v2]] = f.uv;
      const du1 = u1 - u0, dv1 = v1 - v0, du2 = u2 - u0, dv2 = v2 - v0;
      const det = du1 * dv2 - du2 * dv1 || 1e-6;
      const e1 = sub(B, A), e2 = sub(C, A);
      const X = [0, 1, 2].map((k) => (e1[k] * dv2 - e2[k] * dv1) / det);
      const Y = [0, 1, 2].map((k) => (e2[k] * du1 - e1[k] * du2) / det);
      let n = cross(X, Y);
      const l = len(n);
      n = l > 1e-5 ? n.map((v) => v / l) : [0, 0, 1];
      const T = [0, 1, 2].map((k) => A[k] - X[k] * u0 - Y[k] * v0);
      f.el.style.transform = `matrix3d(${[...X, 0, ...Y, 0, ...n, 0, ...T, 1].map((v) => +v.toFixed(4)).join(',')})`;
      // which side of the paper is up, and how much light does it get?
      const up = dot(n, VIEW) >= 0;
      if (up !== f.side) {
        f.side = up;
        if (this.sheet) f.paper.style.backgroundColor = this.colors[up ? (f.c ?? 0) : (f.back ?? 1)];
      }
      const lit = Math.max(0, dot(up ? n : n.map((v) => -v), LIGHT));
      const k = f.k ?? (lit - 0.74) * this.contrast; // a facet can bring its own shade
      if (this.sheet) f.el.style.filter = `brightness(${(1 + k * 0.6).toFixed(3)})`;
      else f.paper.style.backgroundColor = shade(this.colors[up ? (f.c ?? 0) : (f.back ?? 1)], k);
    }
  }
}

/* lay a flat polygon from space onto a plane */
function flatten(pts) {
  const [A, B] = pts;
  const e1 = norm(sub(B, A));
  let n = null;
  for (let i = 2; i < pts.length && !n; i++) {
    const c = cross(e1, sub(pts[i], A));
    if (len(c) > 1e-4) n = norm(c);
  }
  const e2 = cross(n || [0, 0, 1], e1);
  return pts.map((p) => [dot(sub(p, A), e1), dot(sub(p, A), e2)]);
}

/* ================================================================== */
/* models: x forward (nose), y down, z towards you, in page pixels      */

/* a crane. Folded away it is a flat diamond; standing, it lifts its wings and neck.
   Modelled upright (x forward, y down, z to its right), then turned to face the reader. */
export function crane(host, { colors, view = [0.62, -0.62, -0.1], size = 1 }) {
  const live = { beat: 0 }; // 1 -> 0 while it flaps
  const m = new PaperModel(host, {
    colors,
    contrast: 1.05,
    pose(t, now) {
      const o = smooth(t);
      const { beat } = live;
      const lift = lerp(1.5, 0.3 + Math.sin(now / 640) * 0.05 + Math.sin(beat * Math.PI * 6) * 0.5 * beat, o); // wings above the horizon
      const w = (s) => {
        const [c, d] = [Math.cos(lift) * s, -Math.sin(lift)];
        return [
          [26, -12, 5 * s], [-24, -12, 5 * s], [-34, -12 + d * 122, 5 * s + c * 122], [4, -12 + d * 62, 5 * s + c * 66], [-26, -12 + d * 60, 5 * s + c * 62],
        ];
      };
      const n = lerp(0.12, 1, o);
      const P = [
        // body: 0 chest, 1 rump, 2 back ridge, 3 keel, 4 right flank, 5 left flank
        [40, -4, 0], [-40, -4, 0], [0, -26, 0], [0, 24 * n, 0], [0, -4, 17], [0, -4, -17],
        // neck: 6 base top, 7 base bottom, 8 tip, 9 beak, 10 right, 11 left
        [20, -14, 0], [42, 2, 0], [92, -92 * n, 0], [124, -76 * n, 0], [34, -8, 6], [34, -8, -6],
        // tail: 12 base top, 13 base bottom, 14 tip, 15 right, 16 left
        [-20, -14, 0], [-42, 2, 0], [-104, -86 * n, 0], [-34, -8, 6], [-34, -8, -6],
        // wings: 17..21 right, 22..26 left
        ...w(1), ...w(-1),
      ];
      return turn(P, [lerp(1.5, view[0], o), lerp(0, view[1], o), view[2]], [0, lerp(0, -14, o), lerp(4, 96, o) + Math.sin(now / 900) * 3 * o], size);
    },
    facets: [
      { p: [22, 23, 26], c: 1 }, { p: [22, 26, 25], c: 1 }, { p: [25, 26, 24], c: 1 },
      { p: [12, 16, 14], c: 0 }, { p: [16, 13, 14], c: 2 }, { p: [6, 8, 11], c: 0 }, { p: [11, 8, 7], c: 2 },
      { p: [0, 2, 5], c: 0 }, { p: [1, 5, 2], c: 0 }, { p: [0, 5, 3], c: 2 }, { p: [1, 3, 5], c: 2 },
      { p: [0, 4, 2], c: 0 }, { p: [1, 2, 4], c: 0 }, { p: [0, 3, 4], c: 2 }, { p: [1, 4, 3], c: 2 },
      { p: [12, 14, 15], c: 0 }, { p: [15, 14, 13], c: 2 }, { p: [6, 10, 8], c: 0 }, { p: [10, 7, 8], c: 2 }, { p: [8, 10, 9], c: 3 },
      { p: [17, 21, 18], c: 1 }, { p: [17, 20, 21], c: 1 }, { p: [20, 19, 21], c: 1 },
    ].map((f) => ({ ...f, back: f.c === 1 ? 4 : f.c })),
  });
  return Object.assign(m, { live });
}

/* the classic dart */
export function dart(host, { colors, sheet }) {
  const pose = (t) => {
    const o = smooth(t);
    const spread = lerp(0.05, 1, o);
    return [
      [128, 0, 0], [-96, -2, 7 * spread], [-96, -2, -7 * spread], [-112, lerp(2, -22, o), 92 * spread], [-112, lerp(2, -22, o), -92 * spread], [-82, 40 * o, 0],
      [-104, lerp(0, -15, o), 50 * spread], [-104, lerp(0, -15, o), -50 * spread],
    ];
  };
  return new PaperModel(host, {
    colors, sheet, contrast: 1.2,
    pose: (t, now) => turn(pose(t), [lerp(1.5, 0.86, smooth(t)), lerp(0, -0.25, smooth(t)), -0.42], [0, 0, lerp(3, 64, smooth(t)) + Math.sin(now / 800) * 4 * t]),
    facets: [
      { p: [0, 7, 4], c: 0 }, { p: [0, 2, 7], c: 0 }, { p: [0, 5, 2], c: 2 },
      { p: [0, 1, 5], c: 2 }, { p: [0, 6, 1], c: 0 }, { p: [0, 3, 6], c: 0 },
    ],
  });
}

/* a stellated octahedron: eight folded pyramids, no glue */
export function star(host, { colors }) {
  const S = 46;
  const V = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]].map((v) => v.map((x) => x * S * 1.18));
  const tips = [];
  const facets = [];
  for (const sx of [1, -1])
    for (const sy of [1, -1])
      for (const sz of [1, -1]) {
        const i = 6 + tips.length;
        tips.push([sx, sy, sz].map((x) => x * S * 1.18));
        const a = sx > 0 ? 0 : 1, b = sy > 0 ? 2 : 3, c = sz > 0 ? 4 : 5;
        const flip = sx * sy * sz < 0;
        const tri = [[a, b], [b, c], [c, a]];
        tri.forEach(([p, q], k) => facets.push({ p: flip ? [q, p, i] : [p, q, i], c: k % 2 ? 2 : 0, back: 0 }));
      }
  const base = [...V, ...tips];
  const live = { size: 0.82, spin: 0 };
  const m = new PaperModel(host, {
    colors, contrast: 1.1, facets,
    pose: (t, now) => {
      const o = smooth(t);
      return turn(base, [0.6 + now / 5200 + live.spin, now / 3900 + live.spin * 1.7, 0.3], [0, 0, lerp(2, 30 + 48 * live.size, o)], lerp(0.04, 1, o) * live.size);
    },
  });
  return Object.assign(m, { live });
}

/* the faculty as a kirigami pop-up: a wall, three steps up to the door, one sheet of paper */
export function kirigami(host, { wall, steps, colors, w = 460, h = 250, depth = 34, rise = 31, stand = 0.98 }) {
  const n = steps.length;
  const widths = steps.map((_, i) => 366 - i * 56);
  const facets = [{ p: [0, 1, 2, 3], flat: [[0, 0], [w, 0], [w, h], [0, h]], html: wall, c: 0, k: 0, cls: 'uni__wall' }];
  steps.forEach((s, i) => {
    const o = 4 + i * 12;
    const wi = widths[i];
    facets.push(
      { p: [o, o + 1, o + 2, o + 3], flat: [[0, 0], [wi, 0], [wi, rise], [0, rise]], html: s, c: 1, k: 0, cls: 'uni__riser' },
      { p: [o + 4, o + 5, o + 1, o], flat: [[0, 0], [wi, 0], [wi, (n - i) * depth], [0, (n - i) * depth]], c: 2, k: 0 },
      { p: [o + 6, o + 7, o + 8, o + 9], c: 3, k: 0 }
    );
  });
  return new PaperModel(host, {
    colors,
    facets: facets.map((f) => ({ ...f, back: f.c })),
    pose: (t) => {
      const a = lerp(0.02, stand, smooth(t));
      const [c, s] = [Math.cos(a), Math.sin(a)];
      const at = (x, y, up) => [x, y - up * c, up * s]; // `up` is measured along the wall
      const P = [at(-w / 2, 0, h), at(w / 2, 0, h), at(w / 2, 0, 0), at(-w / 2, 0, 0)];
      for (let i = 0; i < n; i++) {
        const x = widths[i] / 2, y = (n - i) * depth, lo = i * rise, hi = (i + 1) * rise;
        P.push(
          at(-x, y, hi), at(x, y, hi), at(x, y, lo), at(-x, y, lo),
          at(-x, 0, hi), at(x, 0, hi), // the tread runs back to the wall
          at(-x, y, hi), at(-x, 0, hi), at(-x, 0, lo), at(-x, y, lo), at(x, y, hi), at(x, y, lo) // the side towards the spine: the only one you see
        );
      }
      return P;
    },
  });
}

/* Gus, folded. Seen from the front, sitting on the page.
   colors: 0 fur, 1 fur lit, 2 fur dark, 3 belly, 4 ear lining, 5 tomato, 6 tomato lit, 7 eyes, 8 stalk */
export function hamster(host, { colors, size = 1 }) {
  const half = [
    // 0 temple, 1 brow, 2 cheek, 3 jaw, 4 eye socket, 5 muzzle side
    [-26, -62, 20], [-40, -44, 14], [-54, -14, 8], [-34, 12, 18], [-22, -30, 40], [-16, -4, 52],
    // 6..9 ear: base out, tip out, tip in, base in      10..12 lining
    [-46, -40, 10], [-60, -72, 6], [-40, -82, 8], [-24, -64, 18], [-46, -52, 14], [-54, -69, 10], [-41, -74, 11],
    // 13 shoulder, 14 flank, 15 haunch, 16 foot, 17 belly side
    [-48, -2, 8], [-66, 48, 6], [-52, 86, 12], [-18, 92, 34], [-28, 40, 32],
    // 18..21 eye
    [-31, -30, 41], [-24, -38, 45], [-16, -29, 48], [-24, -21, 46],
    // 22..24 paw
    [-26, 26, 40], [-10, 22, 58], [-14, 36, 56],
  ];
  const n = half.length;
  const mid = [[0, -66, 24], [0, -30, 50], [0, -12, 64], [0, 12, 50], [0, 8, 34], [0, 56, 40], [0, 92, 30]];
  const T = [[0, 14, 60], [15, 22, 60], [17, 38, 60], [0, 50, 60], [-17, 38, 60], [-15, 22, 60], [0, 31, 74]];
  const P = [...half, ...half.map(([x, y, z]) => [-x, y, z]), ...mid, ...T];
  const M = (i) => 2 * n + i, K = (i) => 2 * n + mid.length + i;
  const side = (o) => {
    const h = (i) => i + o;
    const lit = o ? 0 : 1, mids = o ? 2 : 0;
    return [
      { p: [h(6), h(7), h(8), h(9)], c: mids }, { p: [h(10), h(11), h(12)], c: 4 },
      { p: [h(13), h(14), h(17)], c: mids }, { p: [h(14), h(15), h(17)], c: o ? 2 : 0 }, { p: [h(17), h(15), h(16)], c: 3 },
      { p: [h(13), h(3), M(4)], c: 3 }, { p: [h(13), h(17), M(4)], c: 3 }, { p: [M(4), h(17), M(5)], c: 3 }, { p: [M(5), h(17), h(16)], c: 3 }, { p: [M(5), h(16), M(6)], c: 3 },
      { p: [M(0), h(0), h(4)], c: lit }, { p: [M(0), h(4), M(1)], c: 0 }, { p: [h(0), h(1), h(4)], c: mids }, { p: [h(1), h(2), h(4)], c: o ? 2 : 0 },
      { p: [M(1), h(4), h(5)], c: lit }, { p: [M(1), h(5), M(2)], c: 1 }, { p: [h(4), h(2), h(5)], c: 3 }, { p: [h(2), h(3), h(5)], c: 3 },
      { p: [h(5), h(3), M(3)], c: 3 }, { p: [M(2), h(5), M(3)], c: 3 }, { p: [h(18), h(19), h(20), h(21)], c: 7 },
    ];
  };
  const tomato = [0, 1, 2, 3, 4, 5].map((i) => ({ p: [K(i), K((i + 1) % 6), K(6)], c: i > 2 ? 6 : 5 }));
  const paws = [0, n].map((o) => ({ p: [o + 22, o + 23, o + 24], c: 3 }));
  const facets = [...side(0), ...side(n), ...tomato, ...paws, { p: [M(2), 5, n + 5], c: 4 }];
  const ears = new Set([7, 8, 11, 12]);
  const live = { hop: 0 }; // 1 when you say hello, then settles
  const m = new PaperModel(host, {
    colors,
    contrast: 0.8,
    facets: facets.map((f) => ({ ...f, back: f.c })),
    pose: (t, now) => {
      const o = smooth(t);
      const breathe = 1 + Math.sin(now / 620) * 0.01;
      const up = Math.abs(Math.sin(live.hop * Math.PI * 2.5)) * live.hop * 22;
      const flick = Math.sin(live.hop * Math.PI * 9) * live.hop * 7;
      return P.map(([x, y, z], i) => {
        const e = i < 2 * n && ears.has(i % n) ? flick : 0;
        return [(x + e) * lerp(0.6, 1, o) * breathe * size, ((y - 90) * lerp(0.2, 1, o) - up) * size, (z * o + 2) * size];
      });
    },
  });
  return Object.assign(m, { live });
}

/* ================================================================== */
/*
  A Miura fold: the crease pattern used to pack satellite solar panels and to fold maps that open with
  one pull. The sheet is rigid; a single number, psi (half the angle of the zigzag), moves everything.
*/
export function miura(host, { cols = 5, rows = 4, w = 480, h = 372, image, back = '#dde3d8', packed = [0, 0, 0] }) {
  const gamma = (77 * Math.PI) / 180;
  const b = w / cols / Math.sin(gamma);
  const a = (h - b * Math.cos(gamma)) / rows;
  const PSI0 = 0.012;
  const points = (t) => {
    const psi = lerp(PSI0, gamma, t);
    const S = b * Math.sin(psi), V = b * Math.cos(psi);
    const cosT = Math.min(1, Math.tan(psi) / Math.tan(gamma));
    const s2 = (1 - cosT * cosT) * Math.sin(gamma) ** 2;
    const L = a * Math.sqrt(1 - s2), H = a * Math.sqrt(s2);
    const P = [];
    for (let i = 0; i <= rows; i++) for (let j = 0; j <= cols; j++) P.push([S * (j - cols / 2), L * (i - rows / 2) + V * ((j % 2) - 0.5), H * ((i % 2) - 0.5)]);
    return P;
  };
  const flatAt = (i, j) => [(w / cols) * j, a * i + b * Math.cos(gamma) * (j % 2)];
  const id = (i, j) => i * (cols + 1) + j;
  const facets = [];
  for (let i = 0; i < rows; i++)
    for (let j = 0; j < cols; j++)
      facets.push({ p: [id(i, j), id(i, j + 1), id(i + 1, j + 1), id(i + 1, j)], flat: [flatAt(i, j), flatAt(i, j + 1), flatAt(i + 1, j + 1), flatAt(i + 1, j)], c: 0 });
  return new PaperModel(host, {
    colors: ['#f1f3ec', back], contrast: 0.7, facets,
    sheet: { url: image, w, h },
    pose: (t) => {
      const k = smooth(t);
      // packed, the facets stand on edge, so the packet is laid on its side; it straightens as it opens
      const lay = smooth(Math.min(1, t * 1.7));
      return turn(points(k), [0, lerp(Math.PI / 2, 0, lay), 0], [lerp(packed[0], 0, k), lerp(packed[1], 0, k), lerp(9, 16, k) + Math.sin(k * Math.PI) * 40]);
    },
  });
}

/* move a model's t from where it is to `to`, calling set() each frame */
const still = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
export function tweenModel(model, to, ms, done) {
  cancelAnimationFrame(model._raf);
  if (still) ms = 1;
  const from = Math.max(0, model.t);
  const t0 = performance.now();
  const step = (now) => {
    const k = Math.min(1, (now - t0) / ms);
    model.set(from + (to - from) * k, now);
    if (k < 1) model._raf = requestAnimationFrame(step);
    else done?.();
  };
  model._raf = requestAnimationFrame(step);
}
