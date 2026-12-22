import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { clothTexture, labelTexture, leatherBump, rng, softSprite } from './textures.js';
import { drawRosette, guilloche, HAMSTER } from '../book/art.js';

/* Desk props, modeled from primitives. Scale: 40 units = 1 cm. Everything rests on y = 0. */

const V2 = (x, y) => new THREE.Vector2(x, y);
const TAU = Math.PI * 2;
const SERIF = '"Bona Nova", Georgia, serif';
const SANS = '"Mona Sans Variable", system-ui, sans-serif';
const MONO = '"JetBrains Mono", ui-monospace, monospace';
const FOIL = '#d8bd86';
const PAPER = '#eceee6';
const INK = '#13203a';

/* metal needs something to reflect: the desk hands over its environment map first */
let env = null;
export const setEnvironment = (t) => (env = t);
const std = (o) => new THREE.MeshStandardMaterial(o);
const phys = (o) => new THREE.MeshPhysicalMaterial(o);
const metal = (color, roughness = 0.3, k = 1.15, extra = {}) => std({ color, metalness: 1, roughness, envMap: env, envMapIntensity: k, ...extra });
const brass = (roughness = 0.3, extra) => metal(0xb8914c, roughness, 1.1, extra);
const lacquer = (color, extra) => phys({ color, roughness: 0.34, clearcoat: 0.8, clearcoatRoughness: 0.16, ...extra });

function shadowAll(obj, cast = true, receive = true) {
  obj.traverse((m) => {
    if (m.isMesh) {
      m.castShadow = cast;
      m.receiveShadow = receive;
    }
  });
  return obj;
}
const lathe = (pts, mat, seg = 56) => new THREE.Mesh(new THREE.LatheGeometry(pts.map(([x, y]) => V2(x, y)), seg), mat);
const cyl = (r1, r2, h, mat, seg = 40, y = 0) => {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, seg), mat);
  m.position.y = y;
  return m;
};
/* a gold label wrapped around something round */
function wrap(tex, r, h, arc = 1.8, y = 0) {
  const m = new THREE.Mesh(
    new THREE.CylinderGeometry(r, r, h, 48, 1, true, -arc / 2, arc),
    std({ map: tex, transparent: true, depthWrite: false, roughness: 0.32, metalness: 0.55, envMap: env, envMapIntensity: 1, polygonOffset: true, polygonOffsetFactor: -2 })
  );
  m.position.y = y;
  return m;
}

/* ---------------- coffee: green porcelain with a gold rim ---------------- */
export function mug() {
  const g = new THREE.Group();
  const R = 150, H = 372;
  const green = phys({ color: 0x14392c, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.08 });
  const ivory = phys({ color: 0xe9e8da, roughness: 0.34, clearcoat: 0.7 });
  g.add(lathe([[0, 6], [104, 6], [108, 0], [118, 0], [122, 10], [136, 40], [146, 110], [150, 200], [152, H - 12], [150, H]], green, 72));
  g.add(lathe([[150, H], [146, H + 3], [141, H], [138, H - 14], [136, 120], [120, 50], [0, 40]], ivory, 72));
  const gold = brass(0.18);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(146.5, 4.6, 12, 90), gold);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = H + 1;
  const foot = new THREE.Mesh(new THREE.TorusGeometry(127, 3, 10, 80), gold);
  foot.rotation.x = Math.PI / 2;
  foot.position.y = 20;
  g.add(rim, foot);
  const ear = new THREE.CatmullRomCurve3([[140, 300], [196, 318], [240, 272], [240, 196], [200, 126], [142, 98]].map(([x, y]) => new THREE.Vector3(x, y, 0)));
  const handle = new THREE.Mesh(new THREE.TubeGeometry(ear, 40, 15, 14), green);
  handle.scale.z = 1.25;
  g.add(handle);
  const coffee = new THREE.Mesh(new THREE.CircleGeometry(136, 56), phys({ color: 0x1d0f07, roughness: 0.1, clearcoat: 1, clearcoatRoughness: 0.04, envMap: env, envMapIntensity: 0.5 }));
  coffee.rotation.x = -Math.PI / 2;
  coffee.position.y = H - 46;
  const crema = new THREE.Mesh(new THREE.RingGeometry(120, 136, 56), std({ color: 0x8a5a33, roughness: 0.5, transparent: true, opacity: 0.5 }));
  crema.rotation.x = -Math.PI / 2;
  crema.position.y = H - 45.5;
  g.add(coffee, crema);
  const print = labelTexture(1024, 440, (c, w, h) => {
    c.clearRect(0, 0, w, h);
    c.fillStyle = c.strokeStyle = FOIL;
    c.textAlign = 'center';
    c.font = `400 104px ${SERIF}`;
    c.fillText('I \u2665 gradient', w / 2, 140);
    c.fillText('descent', w / 2, 246);
    c.lineWidth = 6;
    c.lineCap = 'round';
    c.beginPath();
    for (let i = 0; i <= 60; i++) {
      const x = w / 2 - 210 + i * 7;
      const y = 300 + 96 * (1 - Math.exp(-i / 13)) + Math.sin(i * 1.7) * 3;
      i ? c.lineTo(x, y) : c.moveTo(x, y);
    }
    c.stroke();
  });
  const band = wrap(print, 153.6, 178, 2.35, 214);
  g.add(band);
  shadowAll(g);
  band.castShadow = false;
  Object.assign(g.userData, { coffee, crema, top: H });
  return g;
}

export function steam(count = 14) {
  const tex = softSprite('rgba(255,255,255,0.9)', 'rgba(255,255,255,0)');
  const group = new THREE.Group();
  const r = rng(77);
  const puffs = [];
  for (let i = 0; i < count; i++) {
    const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, opacity: 0, depthWrite: false, color: 0xf3f2ea }));
    m.userData = { phase: i / count, drift: (r() - 0.5) * 60, spin: r() };
    group.add(m);
    puffs.push(m);
  }
  group.userData.update = (t, strength = 1) => {
    for (const p of puffs) {
      const k = (t * 0.12 + p.userData.phase) % 1;
      p.position.set(Math.sin(k * 6 + p.userData.spin * 9) * (30 + k * 50) + p.userData.drift * k, k * 520, Math.cos(k * 5 + p.userData.spin * 4) * 24);
      const s = 70 + k * 220;
      p.scale.set(s, s, 1);
      p.material.opacity = Math.sin(k * Math.PI) * 0.12 * strength;
    }
  };
  return group;
}

export function coaster() {
  const g = new THREE.Group();
  g.add(cyl(212, 212, 12, std({ color: 0x3a2418, roughness: 0.7, bumpMap: leatherBump([3, 3]), bumpScale: 2 }), 64, 6));
  const edge = new THREE.Mesh(new THREE.TorusGeometry(212, 5, 10, 90), brass(0.25));
  edge.rotation.x = Math.PI / 2;
  edge.position.y = 8;
  g.add(edge);
  return shadowAll(g, false, true);
}

/* ---------------- the debugging duck, cast in brass, in a top hat ---------------- */
export function duck() {
  const g = new THREE.Group();
  const skin = brass(0.27);
  const beakM = metal(0x9a5f34, 0.32);
  const silk = phys({ color: 0x10151d, roughness: 0.42, sheen: 1, sheenRoughness: 0.4, sheenColor: new THREE.Color(0x33415f) });
  const part = (sx, sy, sz, x, y, z, mat = skin, rz = 0) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 28), mat);
    m.scale.set(sx, sy, sz);
    m.position.set(x, y, z);
    m.rotation.z = rz;
    g.add(m);
    return m;
  };
  part(144, 88, 108, 0, 84, 0);
  part(70, 66, 66, 64, 192, 0);
  part(52, 60, 56, 50, 140, 0, skin, -0.3); // neck
  part(46, 13, 30, 134, 184, 0, beakM, -0.06);
  part(40, 9, 26, 130, 172, 0, beakM, 0.04);
  part(74, 30, 44, -128, 122, 0, skin, -0.55); // tail
  for (const s of [-1, 1]) {
    part(76, 36, 18, -14, 100, s * 98, skin, 0.22);
    part(48, 22, 16, -44, 106, s * 106, skin, 0.3);
    part(9, 9, 6, 106, 212, s * 33, phys({ color: 0x0b0d10, roughness: 0.1, clearcoat: 1 }));
  }
  // a monocle, for reading stack traces
  const lens = new THREE.Mesh(new THREE.TorusGeometry(20, 2.6, 10, 40), brass(0.15));
  lens.position.set(108, 212, 41);
  lens.rotation.y = 0.5;
  g.add(lens);
  const hat = new THREE.Group();
  hat.add(lathe([[0, 0], [90, 0], [94, 4], [90, 9], [52, 8], [50, 50], [58, 102], [54, 106], [0, 104]], silk, 48));
  hat.add(cyl(53.5, 54, 17, std({ color: 0x7a2630, roughness: 0.6 }), 48, 18));
  hat.position.set(56, 246, 0);
  hat.rotation.z = -0.16;
  g.add(hat);
  g.userData.hat = hat;
  return shadowAll(g);
}

/* ---------------- three volumes, bound in cloth, gilt edges ---------------- */
export function bookStack() {
  const g = new THREE.Group();
  const edgeTex = labelTexture(256, 64, (c, w, h) => {
    c.fillStyle = '#c3a062';
    c.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 2) {
      c.fillStyle = y % 4 ? 'rgba(70,46,14,0.34)' : 'rgba(255,244,210,0.3)';
      c.fillRect(0, y, w, 1);
    }
  });
  const gilt = std({ map: edgeTex, roughness: 0.38, metalness: 0.7, envMap: env, envMapIntensity: 0.8 });
  const books = [
    { w: 900, h: 168, d: 740, color: '#16274a', title: 'Introduction to Algorithms', rot: -0.04 },
    { w: 840, h: 116, d: 680, color: '#5a1c26', title: 'Deep Learning', rot: 0.07 },
    { w: 790, h: 92, d: 620, color: '#15382b', title: 'Attention Is All You Need', rot: -0.1 },
  ];
  let y = 0;
  for (const b of books) {
    const book = new THREE.Group();
    const cloth = std({ map: clothTexture(b.color), roughness: 0.86 });
    const T = 11;
    const block = new THREE.Mesh(new THREE.BoxGeometry(b.w - 26, b.h - T * 2, b.d - 30), gilt);
    block.position.set(0, b.h / 2, -4);
    const front = labelTexture(1024, Math.round((1024 * b.d) / b.w), (c, w, h) => {
      c.fillStyle = b.color;
      c.fillRect(0, 0, w, h);
      const r = rng(3);
      for (let i = 0; i < 26000; i++) {
        c.fillStyle = r() < 0.5 ? 'rgba(255,255,255,0.045)' : 'rgba(0,0,0,0.12)';
        c.fillRect((r() * w) & ~1, (r() * h) & ~1, 2, 2);
      }
      c.strokeStyle = FOIL;
      c.lineWidth = 4;
      c.strokeRect(34, 34, w - 68, h - 68);
      c.lineWidth = 1.6;
      c.strokeRect(46, 46, w - 92, h - 92);
      drawRosette(c, w / 2, h / 2, h * 0.33, guilloche(b.title, 0.8), { color: FOIL, width: 1.7, steps: 1200 });
    });
    const face = std({ map: front, roughness: 0.62, metalness: 0.15 });
    const board = (yy, mat) => {
      const m = new THREE.Mesh(new RoundedBoxGeometry(b.w, T, b.d, 2, 4), mat);
      m.position.y = yy;
      return m;
    };
    book.add(block, board(T / 2, cloth), board(b.h - T / 2, cloth));
    const skin = new THREE.Mesh(new THREE.PlaneGeometry(b.w - 10, b.d - 10), face);
    skin.rotation.x = -Math.PI / 2;
    skin.position.y = b.h + 0.6;
    book.add(skin);
    // a rounded spine towards the camera; its label is drawn sideways because the cylinder lies down
    const bulge = b.h * 0.17;
    const rad = (b.h * b.h * 0.25 + bulge * bulge) / (2 * bulge);
    const half = Math.asin(b.h / 2 / rad);
    const label = labelTexture(160, 1280, (c, w, h) => {
      c.fillStyle = b.color;
      c.fillRect(0, 0, w, h);
      const r = rng(5);
      for (let i = 0; i < 9000; i++) {
        c.fillStyle = r() < 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.13)';
        c.fillRect((r() * w) & ~1, (r() * h) & ~1, 2, 2);
      }
      c.translate(w / 2, h / 2);
      c.rotate(Math.PI / 2);
      c.strokeStyle = c.fillStyle = FOIL;
      for (const x of [-594, -574, 574, 594]) {
        c.lineWidth = Math.abs(x) > 580 ? 5 : 2;
        c.beginPath();
        c.moveTo(x, -w / 2);
        c.lineTo(x, w / 2);
        c.stroke();
      }
      c.textBaseline = 'middle';
      c.textAlign = 'right';
      c.font = `700 80px ${SERIF}`;
      c.fillText(b.title, 540, 4);
      drawRosette(c, -480, 0, 56, guilloche(b.title, 0.6), { color: FOIL, width: 2, steps: 500 });
    });
    const spine = new THREE.Mesh(new THREE.CylinderGeometry(rad, rad, b.w, 20, 1, true, -half, half * 2), std({ map: label, roughness: 0.6, metalness: 0.15, side: THREE.DoubleSide }));
    spine.rotation.z = Math.PI / 2;
    spine.position.set(0, b.h / 2, b.d / 2 - rad + bulge - 3);
    book.add(spine);
    book.position.y = y;
    book.rotation.y = b.rot;
    book.traverse((m) => (m.userData.title = b.title));
    y += b.h;
    g.add(book);
  }
  g.userData.top = y + 1;
  return shadowAll(g);
}

/* ---------------- laptop with a training run on screen ---------------- */
export function laptop() {
  const g = new THREE.Group();
  const shellM = std({ color: 0x2b3634, metalness: 0.85, roughness: 0.4, envMap: env, envMapIntensity: 0.7 });
  const W = 1300, D = 880;
  const base = new THREE.Mesh(new RoundedBoxGeometry(W, 34, D, 3, 14), shellM);
  base.position.y = 17;
  g.add(base);
  const keysTex = labelTexture(1024, 690, (c, w, h) => {
    c.fillStyle = '#27312f';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#0c1110';
    c.beginPath();
    c.roundRect(40, 40, w - 80, h * 0.52, 10);
    c.fill();
    const rows = [14, 14, 13, 12, 11, 8];
    const kh = (h * 0.52 - 16) / rows.length;
    rows.forEach((n, r) => {
      const kw = (w - 96) / n;
      for (let k = 0; k < n; k++) {
        const wide = r === 5 && k === 3;
        c.fillStyle = r === 0 && k === 13 ? '#c3a062' : '#1b2422';
        c.beginPath();
        c.roundRect(48 + k * kw + 3, 48 + r * kh + 3, (wide ? kw * 1 : kw) - 6, kh - 6, 5);
        c.fill();
        c.fillStyle = 'rgba(216,189,134,0.55)';
        c.fillRect(48 + k * kw + kw / 2 - 5, 48 + r * kh + kh / 2 - 1, 10, 2.4);
      }
    });
    c.strokeStyle = 'rgba(216,189,134,0.35)';
    c.lineWidth = 2;
    c.beginPath();
    c.roundRect(w / 2 - 190, h * 0.66, 380, h * 0.28, 10);
    c.stroke();
  });
  const deck = new THREE.Mesh(new THREE.PlaneGeometry(W - 30, D - 30), std({ map: keysTex, roughness: 0.46, metalness: 0.4 }));
  deck.rotation.x = -Math.PI / 2;
  deck.position.y = 34.6;
  g.add(deck);
  const lid = new THREE.Group();
  lid.position.set(0, 34, -D / 2 + 8);
  const shell = new THREE.Mesh(new RoundedBoxGeometry(W, 860, 22, 3, 10), shellM);
  shell.position.y = 430;
  lid.add(shell);
  const scr = document.createElement('canvas');
  scr.width = 1024;
  scr.height = 640;
  const screenTex = new THREE.CanvasTexture(scr);
  screenTex.colorSpace = THREE.SRGBColorSpace;
  screenTex.anisotropy = 8;
  const display = new THREE.Mesh(new THREE.PlaneGeometry(W - 70, 790), new THREE.MeshBasicMaterial({ map: screenTex, toneMapped: false }));
  display.position.set(0, 440, 11.6);
  lid.add(display);
  lid.rotation.x = -0.32;
  g.add(lid);
  shadowAll(g);
  display.castShadow = false;
  display.receiveShadow = false;

  const log = [];
  let step = 0;
  const losses = [];
  function draw() {
    const c = scr.getContext('2d');
    const w = scr.width, h = scr.height;
    c.fillStyle = '#081612';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#0e241d';
    c.fillRect(0, 0, w, 40);
    c.fillStyle = FOIL;
    c.font = `500 18px ${MONO}`;
    c.fillText('ciprian@lab: ~/argpart    python train.py', 22, 26);
    const cx = 600, cy = 70, cw = 390, ch = 230;
    c.strokeStyle = 'rgba(216,189,134,0.35)';
    c.lineWidth = 1.5;
    c.strokeRect(cx, cy, cw, ch);
    c.fillStyle = '#8ba598';
    c.font = `500 15px ${MONO}`;
    c.fillText('loss', cx + 10, cy + 22);
    c.strokeStyle = '#7ff0cf';
    c.lineWidth = 2.6;
    c.beginPath();
    losses.forEach((l, i) => {
      const x = cx + 10 + (i / Math.max(60, losses.length)) * (cw - 20);
      const y = cy + ch - 12 - (l / 2.4) * (ch - 40);
      i ? c.lineTo(x, y) : c.moveTo(x, y);
    });
    c.stroke();
    c.font = `500 19px ${MONO}`;
    log.slice(-16).forEach((line, i) => {
      c.fillStyle = line.c || '#b9cdbf';
      c.fillText(line.t, 22, 80 + i * 30);
    });
    c.fillStyle = '#7ff0cf';
    c.fillText('\u2588', 22, 80 + Math.min(16, log.length) * 30);
    const p = (step % 100) / 100;
    c.fillStyle = '#16342a';
    c.fillRect(600, 330, 390, 14);
    c.fillStyle = FOIL;
    c.fillRect(600, 330, 390 * p, 14);
    c.fillStyle = '#8ba598';
    c.font = `500 15px ${MONO}`;
    c.fillText(`epoch ${String(Math.floor(step / 100) + 1).padStart(2, '0')}/∞   ${Math.round(p * 100)}%`, 600, 372);
    c.fillText('gpu: warm, coffee: required', 600, 400);
    screenTex.needsUpdate = true;
  }
  const quips = [
    ['val_f1 0.960  (#3 mean F1, not bragging)', '#7ff0cf'],
    ['warning: hamster detected near keyboard', '#e4b768'],
    ['saving checkpoint  model_final_v2_REAL.pt', '#b9cdbf'],
    ['grounded semantics: 0 solver errors', '#7ff0cf'],
    ['tip: have you tried turning the LR down?', '#8ba598'],
  ];
  g.userData.tick = () => {
    step += 7;
    const l = 2.2 * Math.exp(-step / 260) + 0.08 + Math.random() * 0.05;
    losses.push(l);
    if (losses.length > 120) losses.shift();
    if (step % 21 === 0 && Math.random() < 0.5) {
      const q = quips[Math.floor(Math.random() * quips.length)];
      log.push({ t: q[0], c: q[1] });
    } else {
      log.push({ t: `step ${String(step).padStart(5, '0')}  loss ${l.toFixed(4)}  lr 3e-4` });
    }
    if (log.length > 40) log.shift();
    draw();
  };
  for (let i = 0; i < 30; i++) g.userData.tick();
  g.userData.lid = lid;
  return g;
}

/* ---------------- writing instruments ---------------- */
export function pencil(len = 700, paint = 0x1c4738) {
  const g = new THREE.Group();
  g.add(cyl(15, 15, len * 0.78, lacquer(paint), 6));
  const band = cyl(15.4, 15.4, len * 0.012, brass(0.25), 6, len * 0.35);
  const ferrule = cyl(15.6, 15.6, len * 0.06, brass(0.28), 24, len * 0.42);
  const eraser = cyl(14.4, 14.6, len * 0.045, std({ color: 0x2a3034, roughness: 0.85 }), 24, len * 0.472);
  const wood = new THREE.Mesh(new THREE.ConeGeometry(15, len * 0.12, 6), std({ color: 0xcda878, roughness: 0.8 }));
  wood.rotation.x = Math.PI;
  wood.position.y = -len * 0.45;
  const lead = new THREE.Mesh(new THREE.ConeGeometry(4.6, len * 0.037, 10), std({ color: 0x1d2022, roughness: 0.35, metalness: 0.5 }));
  lead.rotation.x = Math.PI;
  lead.position.y = -len * 0.4925;
  g.add(band, ferrule, eraser, wood, lead);
  return shadowAll(g);
}

/* a fountain pen, cap posted on the back, nib at -y */
export function pen(len = 660, color = 0x14233f) {
  const g = new THREE.Group();
  const resin = lacquer(color, { roughness: 0.16 });
  const gold = brass(0.16);
  const k = len / 660;
  const body = lathe([[0, 330], [10, 328], [17, 312], [20, 250], [21.5, 90], [21.5, 20], [20, 0], [18.5, -120], [17, -176], [13, -196], [12, -250], [10.5, -262], [0, -262]].reverse(), resin, 32);
  const nib = new THREE.Mesh(new THREE.ConeGeometry(11, 92, 20), gold);
  nib.rotation.x = Math.PI;
  nib.scale.z = 0.36;
  nib.position.y = -300;
  g.add(body, nib);
  for (const [y, r, h] of [[8, 22.4, 11], [28, 22.2, 4], [-180, 17, 5], [306, 18.6, 5]]) g.add(cyl(r, r, h, gold, 32, y));
  const clip = new THREE.Mesh(new RoundedBoxGeometry(7, 190, 5, 2, 2), gold);
  clip.position.set(0, 205, 25);
  const bead = new THREE.Mesh(new THREE.SphereGeometry(6, 14, 10), gold);
  bead.position.set(0, 112, 25);
  g.add(clip, bead);
  g.children.forEach((c) => c.scale.multiplyScalar(1));
  g.scale.setScalar(k);
  const holder = new THREE.Group();
  holder.add(g);
  return shadowAll(holder);
}

export function pencilCup() {
  const g = new THREE.Group();
  const R = 146, H = 400;
  const hide = std({ color: 0x17284a, roughness: 0.58, bumpMap: leatherBump([7, 4]), bumpScale: 2.4 });
  g.add(lathe([[0, 0], [R, 0], [R, H - 6], [R - 9, H - 6], [R - 12, 18], [0, 18]], hide, 56));
  const gold = brass(0.22);
  for (const [y, h] of [[H - 10, 20], [10, 18]]) g.add(lathe([[R - 11, y - h / 2], [R + 3.4, y - h / 2], [R + 3.4, y + h / 2], [R - 11, y + h / 2]], gold, 56));
  const label = labelTexture(768, 300, (c, w, h) => {
    c.clearRect(0, 0, w, h);
    c.strokeStyle = c.fillStyle = FOIL;
    c.lineWidth = 4;
    c.strokeRect(12, 12, w - 24, h - 24);
    c.lineWidth = 1.6;
    c.strokeRect(24, 24, w - 48, h - 48);
    c.textAlign = 'center';
    c.font = `400 86px ${SERIF}`;
    c.fillText('pip install', w / 2, 134);
    c.font = `italic 400 92px ${SERIF}`;
    c.fillText('sleep', w / 2, 226);
  });
  g.add(wrap(label, R + 1.6, 150, 1.75, H * 0.5));
  const items = [
    [pencil(760, 0x1c4738), -46, 0.2, 0.1],
    [pen(700, 0x0f1418), 46, -0.15, -0.05],
    [pencil(700, 0x7a2630), 14, 0.05, -0.22],
    [pen(720, 0x14233f), -14, -0.24, 0.2],
  ];
  for (const [it, x, rz, rx] of items) {
    it.position.set(x, 350, (rx * 300) | 0);
    it.rotation.set(rx, 0, rz + Math.PI * (it.children.length === 1 ? 1 : 0)); // pens stand nib up
    g.add(it);
  }
  return shadowAll(g);
}

/* ---------------- a brass ruler ---------------- */
export function ruler() {
  const L = 1240, Wd = 124;
  const tex = labelTexture(2048, 206, (c, w, h) => {
    const gr = c.createLinearGradient(0, 0, w, 0);
    for (let i = 0; i <= 10; i++) gr.addColorStop(i / 10, ['#c9a662', '#b8914c', '#d5b678', '#ad8644'][i % 4]);
    c.fillStyle = gr;
    c.fillRect(0, 0, w, h);
    const r = rng(6);
    for (let i = 0; i < 900; i++) {
      c.fillStyle = r() < 0.5 ? 'rgba(255,244,206,0.07)' : 'rgba(60,38,8,0.07)';
      c.fillRect(r() * w - 200, r() * h, 200 + r() * 500, 1);
    }
    const ppc = w / 31;
    c.strokeStyle = c.fillStyle = '#2c1f0c';
    for (let mm = 0; mm <= 300; mm++) {
      const x = ppc * 0.5 + (mm / 10) * ppc;
      c.lineWidth = mm % 10 ? 1.6 : 2.6;
      c.beginPath();
      c.moveTo(x, 0);
      c.lineTo(x, mm % 10 === 0 ? 66 : mm % 5 === 0 ? 46 : 28);
      c.stroke();
      if (mm % 10 === 0) {
        c.font = `700 38px ${SERIF}`;
        c.textAlign = 'center';
        c.fillText(String(mm / 10), x, 108);
      }
    }
    c.font = `italic 400 34px ${SERIF}`;
    c.textAlign = 'left';
    c.fillText('30 cm of pure precision, plus or minus one CSS pixel', ppc * 1.2, 172);
  });
  const face = std({ map: tex, roughness: 0.34, metalness: 0.72, envMap: env, envMapIntensity: 0.9 });
  const side = brass(0.3);
  const m = new THREE.Mesh(new THREE.BoxGeometry(L, 9, Wd), [side, side, face, side, side, side]);
  m.position.y = 4.5;
  return shadowAll(m);
}

/* ---------------- mouse and its leather mat ---------------- */
export function mouse() {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.SphereGeometry(1, 56, 36), lacquer(0x132f26, { roughness: 0.3 }));
  body.scale.set(112, 68, 186);
  body.position.y = 14;
  const wheel = cyl(17, 17, 18, brass(0.3), 28);
  wheel.rotation.z = Math.PI / 2;
  wheel.position.set(0, 77, -84);
  const split = new THREE.Mesh(new THREE.BoxGeometry(2.4, 8, 150), std({ color: 0x050a08 }));
  split.position.set(0, 76, -112);
  split.rotation.x = -0.32;
  const belt = new THREE.Mesh(new THREE.TorusGeometry(1, 0.012, 8, 90), brass(0.25));
  belt.rotation.x = Math.PI / 2;
  belt.scale.set(113, 187, 200);
  belt.position.y = 16;
  g.add(body, wheel, split, belt);
  return shadowAll(g);
}

export function mousepad() {
  const tex = labelTexture(1000, 800, (c, w, h) => {
    c.fillStyle = '#12271f';
    c.fillRect(0, 0, w, h);
    c.strokeStyle = FOIL;
    c.globalAlpha = 0.8;
    c.lineWidth = 3;
    c.strokeRect(30, 30, w - 60, h - 60);
    c.setLineDash([12, 9]);
    c.globalAlpha = 0.45;
    c.lineWidth = 3.4;
    c.strokeRect(14, 14, w - 28, h - 28);
    c.globalAlpha = 0.9;
    c.fillStyle = FOIL;
    c.font = `italic 400 46px ${SERIF}`;
    c.fillText('Ctrl+Z is not a lifestyle', 62, h - 66);
  });
  const top = std({ map: tex, roughness: 0.62, bumpMap: leatherBump([7, 6]), bumpScale: 2 });
  const side = std({ color: 0x0b1712, roughness: 0.8 });
  const m = new THREE.Mesh(new THREE.BoxGeometry(1000, 8, 800), [side, side, top, side, side, side]);
  m.position.y = 4;
  return shadowAll(m, false, true);
}

/* ---------------- phone with a message from mum ---------------- */
export function phone() {
  const g = new THREE.Group();
  const frame = new THREE.Mesh(new RoundedBoxGeometry(300, 18, 620, 4, 9), std({ color: 0x5d4b2b, roughness: 0.28, metalness: 1, envMap: env, envMapIntensity: 0.9 }));
  frame.position.y = 9;
  const scr = document.createElement('canvas');
  scr.width = 420;
  scr.height = 880;
  const tex = new THREE.CanvasTexture(scr);
  tex.colorSpace = THREE.SRGBColorSpace;
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(286, 606), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false, transparent: true }));
  screen.rotation.x = -Math.PI / 2;
  screen.position.y = 18.6;
  g.add(frame, screen);
  shadowAll(g);
  screen.castShadow = false;
  let lit = 0;
  function draw(on, time = '02:14') {
    const c = scr.getContext('2d');
    const w = scr.width, h = scr.height;
    c.clearRect(0, 0, w, h);
    c.save();
    c.beginPath();
    c.roundRect(0, 0, w, h, 34);
    c.clip();
    c.fillStyle = '#050807';
    c.fillRect(0, 0, w, h);
    if (on) {
      const grad = c.createLinearGradient(0, 0, w, h);
      grad.addColorStop(0, '#1d4a3a');
      grad.addColorStop(1, '#101c38');
      c.fillStyle = grad;
      c.fillRect(0, 0, w, h);
      drawRosette(c, w / 2, h * 0.79, 250, guilloche('Contact', 0.8), { color: 'rgba(216,189,134,0.4)', width: 1.4, steps: 900 });
      c.fillStyle = '#f3e4be';
      c.textAlign = 'center';
      c.font = `400 136px ${SERIF}`;
      c.fillText(time, w / 2, 232);
      const hr = Number(time.slice(0, 2));
      c.font = `italic 400 32px ${SERIF}`;
      c.fillText(hr < 5 ? 'way past bedtime' : hr < 10 ? 'too early for gradients' : hr < 14 ? 'deadline in 3 hours' : hr < 19 ? 'one more epoch' : 'almost bedtime (lie)', w / 2, 284);
      c.fillStyle = PAPER;
      c.beginPath();
      c.roundRect(24, 350, w - 48, 156, 12);
      c.fill();
      c.fillStyle = INK;
      c.textAlign = 'left';
      c.font = `650 28px ${SANS}`;
      c.fillText('Mama', 48, 402);
      c.font = `450 23px ${SANS}`;
      c.fillStyle = '#56627a';
      c.fillText('now', w - 94, 402);
      c.fillStyle = INK;
      c.font = `450 34px ${SANS}`;
      c.fillText('Ai mâncat?', 48, 460);
    } else {
      // a sleeping screen still reads as glass: a soft diagonal sheen and the camera dot
      const sheen = c.createLinearGradient(0, 0, w, h * 0.7);
      sheen.addColorStop(0, 'rgba(200,232,220,0.13)');
      sheen.addColorStop(0.45, 'rgba(200,232,220,0.03)');
      sheen.addColorStop(0.46, 'rgba(200,232,220,0.07)');
      sheen.addColorStop(1, 'rgba(200,232,220,0)');
      c.fillStyle = sheen;
      c.fillRect(0, 0, w, h);
    }
    c.fillStyle = '#020303';
    c.beginPath();
    c.arc(w / 2, 28, 10, 0, TAU);
    c.fill();
    c.restore();
    tex.needsUpdate = true;
  }
  draw(false);
  g.userData.wake = () => {
    const d = new Date();
    draw(true, `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`);
    lit = 5;
  };
  // true when the screen has just gone dark
  g.userData.tick = (dt) => {
    if (lit <= 0) return false;
    lit -= dt;
    if (lit > 0) return false;
    draw(false);
    return true;
  };
  return g;
}

/* ---------------- cherry tomato & Gus ---------------- */
export function tomato() {
  const g = new THREE.Group();
  const red = phys({ color: 0xa3160f, roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.06 });
  const fruit = new THREE.Mesh(new THREE.SphereGeometry(50, 40, 28), red);
  fruit.scale.set(1, 0.87, 1);
  fruit.position.y = 43;
  const green = std({ color: 0x2f5b34, roughness: 0.7 });
  const calyx = new THREE.Group();
  for (let i = 0; i < 5; i++) {
    const leaf = new THREE.Mesh(new THREE.ConeGeometry(6, 42, 6), green);
    leaf.rotation.z = Math.PI / 2 - 0.25;
    leaf.position.x = 18;
    const holder = new THREE.Group();
    holder.rotation.y = (i / 5) * TAU;
    holder.add(leaf);
    calyx.add(holder);
  }
  calyx.add(cyl(3.4, 4.6, 26, green, 8, 11));
  calyx.position.y = 85;
  g.add(fruit, calyx);
  return shadowAll(g);
}

export function hamster() {
  const g = new THREE.Group();
  const grey = std({ color: 0x8d9096, roughness: 0.95 });
  const white = std({ color: 0xe9e6dc, roughness: 0.95 });
  const pink = std({ color: 0xc98d90, roughness: 0.7 });
  const black = phys({ color: 0x0b0b0c, roughness: 0.1, clearcoat: 1 });
  const body = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 24), grey);
  body.scale.set(108, 82, 132);
  body.position.y = 80;
  const belly = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 20), white);
  belly.scale.set(86, 64, 108);
  belly.position.set(0, 66, 30);
  const face = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 20), white);
  face.scale.set(58, 46, 46);
  face.position.set(0, 92, 112);
  const nose = new THREE.Mesh(new THREE.SphereGeometry(9, 12, 10), pink);
  nose.position.set(0, 100, 158);
  g.add(body, belly, face, nose);
  // he dresses for the office
  const silk = std({ color: 0x1d3055, roughness: 0.5 });
  for (const s of [-1, 1]) {
    const wing = new THREE.Mesh(new THREE.ConeGeometry(17, 34, 4), silk);
    wing.rotation.z = (s * Math.PI) / 2;
    wing.scale.z = 0.5;
    wing.position.set(s * 18, 46, 142);
    g.add(wing);
  }
  const knot = new THREE.Mesh(new THREE.SphereGeometry(8, 12, 10), brass(0.25));
  knot.position.set(0, 46, 146);
  g.add(knot);
  for (const s of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(10.5, 14, 12), black);
    eye.position.set(s * 36, 122, 128);
    const ear = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), pink);
    ear.scale.set(22, 26, 9);
    ear.position.set(s * 52, 156, 58);
    ear.rotation.y = s * 0.4;
    const foot = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 10), pink);
    foot.scale.set(16, 9, 22);
    foot.position.set(s * 52, 8, 70);
    const back = foot.clone();
    back.position.z = -64;
    g.add(eye, ear, foot, back);
  }
  return shadowAll(g);
}

/* ---------------- small things ---------------- */
export function ring() {
  const m = new THREE.Mesh(new THREE.TorusGeometry(36, 9, 24, 72), metal(0xe2b04a, 0.12, 1.4));
  m.rotation.x = Math.PI / 2 - 0.12;
  m.position.y = 9;
  const g = new THREE.Group();
  g.add(m);
  return shadowAll(g);
}

export function rubik() {
  const g = new THREE.Group();
  const core = std({ color: 0x0d1210, roughness: 0.5 });
  const faces = {
    px: lacquer(0x6b1f29),
    nx: lacquer(0x4a2f1f),
    py: lacquer(0xe2e2d3),
    ny: brass(0.25),
    pz: lacquer(0x1d4d3c),
    nz: lacquer(0x1d3055),
  };
  const s = 60, gap = 3;
  const cubies = [];
  const geo = new RoundedBoxGeometry(s, s, s, 2, 6);
  const tile = new THREE.PlaneGeometry(s - 11, s - 11);
  for (let x = -1; x <= 1; x++)
    for (let y = -1; y <= 1; y++)
      for (let z = -1; z <= 1; z++) {
        const m = new THREE.Mesh(geo, core);
        const put = (mat, px, py, pz, rx, ry) => {
          const t = new THREE.Mesh(tile, mat);
          t.position.set(px, py, pz);
          t.rotation.set(rx, ry, 0);
          m.add(t);
        };
        const o = s / 2 + 0.6;
        if (x === 1) put(faces.px, o, 0, 0, 0, Math.PI / 2);
        if (x === -1) put(faces.nx, -o, 0, 0, 0, -Math.PI / 2);
        if (y === 1) put(faces.py, 0, o, 0, -Math.PI / 2, 0);
        if (y === -1) put(faces.ny, 0, -o, 0, Math.PI / 2, 0);
        if (z === 1) put(faces.pz, 0, 0, o, 0, 0);
        if (z === -1) put(faces.nz, 0, 0, -o, 0, Math.PI);
        m.position.set(x * (s + gap), y * (s + gap), z * (s + gap));
        cubies.push(m);
        g.add(m);
      }
  g.position.y = s * 1.5 + gap;
  const holder = new THREE.Group();
  holder.add(g);
  Object.assign(holder.userData, { cube: g, cubies, step: s + gap });
  return shadowAll(holder);
}

/* a 1930s match ball: eighteen strips of tan leather and a row of laces */
export function football() {
  const W = 1024, H = 512;
  const tone = document.createElement('canvas');
  const height = document.createElement('canvas');
  tone.width = height.width = W;
  tone.height = height.height = H;
  const a = tone.getContext('2d'), b = height.getContext('2d');
  const ia = a.createImageData(W, H), ib = b.createImageData(W, H);
  const r = rng(17);
  const tint = [...Array(18)].map(() => 0.82 + r() * 0.3);
  const cos = [...Array(W)].map((_, x) => Math.cos((x / W) * TAU));
  const sin = [...Array(W)].map((_, x) => Math.sin((x / W) * TAU));
  for (let y = 0; y < H; y++) {
    const lat = (0.5 - (y + 0.5) / H) * Math.PI;
    const cl = Math.cos(lat), dy = Math.sin(lat);
    for (let x = 0; x < W; x++) {
      const dx = cl * cos[x], dz = cl * sin[x];
      const bx = Math.abs(dx), by = Math.abs(dy), bz = Math.abs(dz);
      // which of the six panels this is; u runs across its strips
      let ax, u, v, up;
      if (bx >= by && bx >= bz) (ax = 0), (u = dy / bx), (v = dz / bx), (up = dx > 0);
      else if (by >= bz) (ax = 1), (u = dz / by), (v = dx / by), (up = dy > 0);
      else (ax = 2), (u = dx / bz), (v = dy / bz), (up = dz > 0);
      const strip = Math.min(2, Math.floor((u + 1) * 1.5));
      const seam = Math.min(Math.abs(Math.abs(u) - 1 / 3), 1 - Math.abs(u), 1 - Math.abs(v));
      const s = Math.min(1, seam / 0.035);
      const n = (r() - 0.5) * 0.09;
      const k = (tint[ax * 6 + strip + (up ? 3 : 0)] + n) * (0.32 + 0.68 * s);
      const i = (y * W + x) * 4;
      ia.data[i] = 134 * k;
      ia.data[i + 1] = 82 * k;
      ia.data[i + 2] = 44 * k;
      ib.data[i] = ib.data[i + 1] = ib.data[i + 2] = 60 + 170 * Math.sqrt(s) + r() * 14;
      ia.data[i + 3] = ib.data[i + 3] = 255;
    }
  }
  a.putImageData(ia, 0, 0);
  b.putImageData(ib, 0, 0);
  const map = new THREE.CanvasTexture(tone);
  map.colorSpace = THREE.SRGBColorSpace;
  const R = 108;
  const m = new THREE.Mesh(new THREE.SphereGeometry(R, 56, 40), std({ map, bumpMap: new THREE.CanvasTexture(height), bumpScale: 3, roughness: 0.55 }));
  const cord = std({ color: 0xd9cfae, roughness: 0.9 });
  for (let i = -3; i <= 3; i++) {
    const lace = new THREE.Mesh(new THREE.CapsuleGeometry(2.6, 17, 3, 8), cord);
    const t = i * 0.1;
    lace.position.set(Math.sin(t) * (R + 1.5), Math.cos(t) * (R + 1.5), 0);
    lace.rotation.set(Math.PI / 2, 0, 0);
    m.add(lace);
  }
  m.position.y = R;
  m.rotation.set(0.62, 0.3, -0.1);
  const g = new THREE.Group();
  g.add(m);
  Object.assign(g.userData, { ball: m, r: R });
  return shadowAll(g);
}

/* a draft that didn't make it */
export function paperBall() {
  const geo = new THREE.IcosahedronGeometry(1, 14);
  const p = geo.attributes.position;
  const v = new THREE.Vector3();
  const r = rng(12);
  // crumpled paper is flat pieces meeting in sharp ridges: every cell is one tilted piece
  const cells = [...Array(46)].map(() => ({
    c: new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).normalize(),
    h: 0.8 + r() * 0.2,
    tilt: new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).multiplyScalar(0.7),
  }));
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).normalize();
    let a = -2, b = -2, ca = null, cb = null;
    for (const c of cells) {
      const d = v.dot(c.c);
      if (d > a) [a, b, ca, cb] = [d, a, c, ca];
      else if (d > b) [b, cb] = [d, c];
    }
    const lift = (c) => c.h + v.dot(c.tilt) - c.c.dot(c.tilt);
    const w = Math.min(1, (a - b) / 0.05); // meet halfway at the crease
    const k = lift(ca) * (0.5 + 0.5 * w) + lift(cb) * (0.5 - 0.5 * w) - (1 - w) * 0.05;
    v.multiplyScalar(k * 92);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, std({ color: 0xd9dacf, roughness: 0.96, flatShading: true }));
  m.position.y = 74;
  const g = new THREE.Group();
  g.add(m);
  return shadowAll(g);
}

export function plant() {
  const g = new THREE.Group();
  g.add(lathe([[0, 0], [128, 0], [150, 14], [182, 120], [190, 230], [186, 268], [172, 268], [170, 240], [0, 236]], phys({ color: 0x101f36, roughness: 0.28, clearcoat: 0.9, clearcoatRoughness: 0.12 })));
  g.add(lathe([[180, 262], [190, 264], [191, 274], [181, 276], [170, 274], [170, 264]], brass(0.24)));
  const soil = new THREE.Mesh(new THREE.CircleGeometry(170, 40), std({ color: 0x1a120c, roughness: 1 }));
  soil.rotation.x = -Math.PI / 2;
  soil.position.y = 244;
  g.add(soil);
  const r = rng(31);
  const greens = [0x35624f, 0x2b5444, 0x44725d];
  // a pointed leaf, slightly cupped
  const leafGeo = new THREE.SphereGeometry(1, 14, 18);
  const lp = leafGeo.attributes.position;
  for (let i = 0; i < lp.count; i++) {
    const y = lp.getY(i);
    const taper = y > 0 ? 1 - y * y * 0.62 : 1 - y * y * 0.25;
    lp.setX(i, lp.getX(i) * taper);
    lp.setZ(i, lp.getZ(i) * taper + lp.getX(i) ** 2 * 0.5);
  }
  leafGeo.computeVertexNormals();
  for (let tier = 0; tier < 4; tier++) {
    const n = 6 + tier * 2;
    for (let i = 0; i < n; i++) {
      const holder = new THREE.Group();
      holder.position.y = 252;
      holder.rotation.y = (i / n) * TAU + tier * 0.47;
      const leaf = new THREE.Mesh(leafGeo, phys({ color: greens[(i + tier) % 3], roughness: 0.42, clearcoat: 0.3 }));
      const len = 72 + tier * 27 + r() * 14;
      leaf.scale.set(24 + tier * 3.4, len, 11);
      leaf.position.set(0, len * 0.82, 12);
      const tilt = new THREE.Group();
      tilt.rotation.x = 0.16 + tier * 0.34;
      tilt.add(leaf);
      holder.add(tilt);
      g.add(holder);
    }
  }
  return shadowAll(g);
}

/* ---------------- correspondence cards ---------------- */
export function noteCard(lines, { rot = 0, dark = false, w = 330, h = 230, title = '' } = {}) {
  const px = 640, py = Math.round((px * h) / w);
  const tex = labelTexture(px, py, (c, W, H) => {
    c.fillStyle = dark ? '#15253f' : PAPER;
    c.fillRect(0, 0, W, H);
    c.strokeStyle = dark ? FOIL : '#b08d4f';
    c.lineWidth = 5;
    c.strokeRect(20, 20, W - 40, H - 40);
    c.lineWidth = 1.6;
    c.strokeRect(31, 31, W - 62, H - 62);
    c.fillStyle = dark ? '#f3e4be' : '#13203a';
    let y = title ? 112 : 128;
    if (title) {
      c.font = `italic 700 62px ${SERIF}`;
      c.fillText(title, 58, y);
      y += 84;
    }
    let size = title ? 58 : 82;
    c.font = `700 ${size}px ${SERIF}`;
    const widest = Math.max(...lines.map((l) => c.measureText(l).width));
    size = Math.min(size, Math.floor((size * (W - 122)) / widest)); // long lines stay inside the gold border
    c.font = `700 ${size}px ${SERIF}`;
    for (const l of lines) {
      c.fillText(l, 58, y);
      y += title ? 76 : 122;
    }
  });
  const geo = new THREE.PlaneGeometry(w, h, 12, 8);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const k = Math.max(0, p.getX(i) / w - 0.1) / 0.4; // good card, but one corner still lifts
    p.setZ(i, k * k * 9 * (0.6 - p.getY(i) / h));
  }
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, std({ map: tex, roughness: 0.75, side: THREE.DoubleSide }));
  m.rotation.set(-Math.PI / 2, 0, rot);
  m.position.y = 2;
  const g = new THREE.Group();
  g.add(m);
  return shadowAll(g);
}

/* ---------------- the name plate ---------------- */
export function nameplate() {
  const g = new THREE.Group();
  const L = 500, h = 118, d = 112;
  const shape = new THREE.Shape();
  shape.moveTo(-d / 2, 0);
  shape.lineTo(d / 2, 0);
  shape.lineTo(d / 2, 16);
  shape.lineTo(-d / 2 + 20, h);
  shape.lineTo(-d / 2, h);
  shape.closePath();
  const block = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: L, bevelEnabled: true, bevelSize: 3, bevelThickness: 3, bevelSegments: 2 }), phys({ color: 0x2a1810, roughness: 0.3, clearcoat: 0.7 }));
  block.rotation.y = -Math.PI / 2; // extruded along z: turn it so the slope faces the camera
  block.position.x = L / 2;
  g.add(block);
  const tex = labelTexture(1024, 250, (c, w, H) => {
    const gr = c.createLinearGradient(0, 0, w, H);
    ['#9a7638', '#b8924f', '#a07c3d', '#bf9b58', '#94713a'].forEach((k, i) => gr.addColorStop(i / 4, k));
    c.fillStyle = gr;
    c.fillRect(0, 0, w, H);
    c.strokeStyle = c.fillStyle = '#140c03';
    c.lineWidth = 3;
    c.strokeRect(14, 14, w - 28, H - 28);
    c.textAlign = 'center';
    c.font = `italic 400 56px ${SERIF}`;
    c.fillText('Hello, my name is', w / 2, 82);
    c.font = `700 116px ${SERIF}`;
    c.fillText('Minodor', w / 2, 196);
  });
  const slope = Math.hypot(d - 20, h - 16);
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(L - 34, slope - 12), std({ map: tex, metalness: 0.4, roughness: 0.42, envMap: env, envMapIntensity: 0.7 }));
  const tilt = Math.atan2(d - 20, h - 16);
  plate.rotation.x = -tilt;
  plate.position.set(0, (h + 16) / 2 + 5 * Math.sin(tilt), 10 + 5 * Math.cos(tilt)); // just clear of the bevel
  g.add(plate);
  return shadowAll(g);
}

/* ---------------- a commemorative coin ---------------- */
export function coin() {
  const R = 96;
  const tex = labelTexture(512, 512, (c, w) => {
    const m = w / 2;
    const gr = c.createRadialGradient(m * 0.8, m * 0.7, 20, m, m, m);
    gr.addColorStop(0, '#bf9c5c');
    gr.addColorStop(1, '#8f6d33');
    c.fillStyle = gr;
    c.fillRect(0, 0, w, w);
    c.strokeStyle = c.fillStyle = '#170e03';
    for (let i = 0; i < 90; i++) {
      const a = (i / 90) * TAU;
      c.beginPath();
      c.arc(m + Math.cos(a) * 240, m + Math.sin(a) * 240, 3, 0, TAU);
      c.fill();
    }
    c.lineWidth = 2.4;
    c.beginPath();
    c.arc(m, m, 226, 0, TAU);
    c.stroke();
    c.beginPath();
    c.arc(m, m, 164, 0, TAU);
    c.stroke();
    c.textAlign = 'center';
    c.font = `700 96px ${SERIF}`;
    c.fillText('p < 0.05', m, m + 32);
    c.font = `700 40px ${SERIF}`;
    const words = 'Significantly cool';
    const step = 0.158;
    [...words].forEach((ch, i) => {
      const a = -Math.PI / 2 + (i - (words.length - 1) / 2) * step;
      c.save();
      c.translate(m + Math.cos(a) * 182, m + Math.sin(a) * 182);
      c.rotate(a + Math.PI / 2);
      c.fillText(ch, 0, 0);
      c.restore();
    });
  });
  const side = brass(0.35);
  const face = std({ map: tex, color: 0xb4b4b4, metalness: 0.35, roughness: 0.5, envMap: env, envMapIntensity: 0.6 });
  const m = new THREE.Mesh(new THREE.CylinderGeometry(R, R, 15, 72), [side, face, side]);
  m.position.y = 7.5;
  m.rotation.y = Math.PI / 2;
  const g = new THREE.Group();
  g.add(m);
  return shadowAll(g);
}

/* ---------------- the hologram: a brass projector and three shapes made of light ---------------- */
export function hologram() {
  const g = new THREE.Group();
  const gold = brass(0.24);
  g.add(lathe([[0, 0], [176, 0], [180, 6], [176, 14], [160, 18], [156, 40], [148, 46], [118, 48], [114, 40], [0, 40]], gold, 80));
  const lens = labelTexture(512, 512, (c, w) => {
    c.fillStyle = '#0b3a2f';
    c.fillRect(0, 0, w, w);
    drawRosette(c, w / 2, w / 2, w * 0.47, guilloche('Hologram', 0.9), { color: 'rgba(127,240,207,0.75)', width: 2, steps: 1200 });
  });
  const glass = new THREE.Mesh(new THREE.CircleGeometry(112, 60), new THREE.MeshBasicMaterial({ map: lens, toneMapped: false }));
  glass.rotation.x = -Math.PI / 2;
  glass.position.y = 42;
  g.add(glass);
  for (let i = 0; i < 24; i++) {
    const notch = new THREE.Mesh(new THREE.BoxGeometry(3, 10, 18), std({ color: 0x2c1f0c, roughness: 0.6 }));
    const a = (i / 24) * TAU;
    notch.position.set(Math.cos(a) * 157, 30, Math.sin(a) * 157);
    notch.rotation.y = -a + Math.PI / 2;
    g.add(notch);
  }
  shadowAll(g);
  glass.castShadow = false;

  // every shape is the same net: S closed strands of N points, so one can melt into another
  const S = 12, N = 168;
  const at = (fn) => {
    const out = new Float32Array(S * N * 3);
    for (let j = 0; j < S; j++) for (let i = 0; i < N; i++) out.set(fn(i / N, j / S, i, j), (j * N + i) * 3);
    return out;
  };
  const knotAt = (t) => {
    const a = t * TAU;
    return new THREE.Vector3(Math.sin(a) + 2 * Math.sin(2 * a), Math.cos(a) - 2 * Math.cos(2 * a), -Math.sin(3 * a) * 1.15);
  };
  const [c0, c1, tan, nor, bin] = [...Array(5)].map(() => new THREE.Vector3());
  const knot = at((u, v) => {
    c0.copy(knotAt(u));
    c1.copy(knotAt(u + 0.002));
    tan.subVectors(c1, c0).normalize();
    nor.copy(c0).multiplyScalar(-1).addScaledVector(tan, c0.dot(tan)).normalize();
    bin.crossVectors(tan, nor);
    const a = v * TAU + u * TAU * 2;
    c0.addScaledVector(nor, Math.cos(a) * 0.5).addScaledVector(bin, Math.sin(a) * 0.5);
    return [c0.x * 80, c0.y * 80, c0.z * 80];
  });
  // concentric level curves of a loss surface with one honest minimum and several tempting ones
  const loss = at((u, v) => {
    const r = 20 + v * 270;
    const a = u * TAU;
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    const y = (r / 290) ** 2 * 190 + Math.sin(x * 0.034) * 34 * (r / 200) + Math.cos(z * 0.041 + 1) * 30 * (r / 200) - 120;
    return [x, y, z];
  });
  // Gus: his outline from the crest, sliced like a scan
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  path.setAttribute('d', HAMSTER.split('Z')[0] + 'Z');
  const len = path.getTotalLength();
  const outline = [...Array(N)].map((_, i) => {
    const q = path.getPointAtLength((i / N) * len);
    return [(q.x - 92) * 2.7, (112 - q.y) * 2.7];
  });
  const gus = at((u, v, i, j) => {
    const a = (j / (S - 1) - 0.5) * Math.PI * 0.94;
    const k = Math.cos(a) ** 0.62;
    return [outline[i][0] * k, outline[i][1] * k - 14 * (1 - k), Math.sin(a) * 125];
  });
  const shapes = [knot, loss, gus];

  const geo = new THREE.BufferGeometry();
  const pos = new THREE.BufferAttribute(knot.slice(), 3);
  pos.setUsage(THREE.DynamicDrawUsage);
  const col = new Float32Array(S * N * 3);
  const teal = new THREE.Color(0x5fe6c0), warm = new THREE.Color(0xe0bd78), mix = new THREE.Color();
  for (let j = 0; j < S; j++)
    for (let i = 0; i < N; i++) mix.copy(teal).lerp(warm, 0.5 + 0.5 * Math.cos((i / N) * TAU * 3 + (j / S) * TAU)).toArray(col, (j * N + i) * 3);
  const idx = [];
  for (let j = 0; j < S; j++)
    for (let i = 0; i < N; i++) {
      idx.push(j * N + i, j * N + ((i + 1) % N));
      if (i % 4 === 0 && j < S - 1) idx.push(j * N + i, (j + 1) * N + i);
    }
  geo.setAttribute('position', pos);
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.setIndex(idx);
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 420);
  const add = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false };
  const net = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ vertexColors: true, opacity: 0.34, ...add }));
  const dots = new THREE.Points(geo, new THREE.PointsMaterial({ vertexColors: true, size: 5.5, map: softSprite(), opacity: 0.5, ...add }));
  const body = new THREE.Group();
  body.add(net, dots);
  body.scale.setScalar(0.86);
  body.position.y = 330;
  g.add(body);

  // the cone of light, brighter near the lens
  const fade = labelTexture(4, 128, (c, w, h) => {
    const gr = c.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, 'rgba(127,240,207,0)');
    gr.addColorStop(0.55, 'rgba(127,240,207,0.12)');
    gr.addColorStop(1, 'rgba(160,250,222,0.6)');
    c.fillStyle = gr;
    c.fillRect(0, 0, w, h);
  });
  const cone = new THREE.Mesh(new THREE.CylinderGeometry(250, 98, 440, 64, 1, true), new THREE.MeshBasicMaterial({ map: fade, side: THREE.DoubleSide, opacity: 0.5, ...add }));
  cone.position.y = 264;
  g.add(cone);
  const pool = new THREE.Mesh(new THREE.PlaneGeometry(460, 460), new THREE.MeshBasicMaterial({ map: softSprite('rgba(120,240,205,0.7)', 'rgba(60,200,160,0)'), opacity: 0.55, ...add }));
  pool.rotation.x = -Math.PI / 2;
  pool.position.y = 52;
  g.add(pool);
  // something to click that is bigger than a few thin lines
  const hit = new THREE.Mesh(new THREE.SphereGeometry(250, 12, 8), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }));
  hit.position.y = 330;
  g.add(hit);

  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let shape = 0;
  let from = null;
  g.userData.next = () => {
    from = pos.array.slice();
    shape = (shape + 1) % shapes.length;
    return shape;
  };
  // k 0..1: how far the previous shape has melted into the current one
  g.userData.morph = (k) => {
    const e = k * k * (3 - 2 * k);
    const to = shapes[shape];
    for (let i = 0; i < to.length; i++) pos.array[i] = from[i] + (to[i] - from[i]) * e;
    pos.needsUpdate = true;
  };
  g.userData.update = (dt, t) => {
    if (!still) {
      // Gus turns his head left and right; the others just turn
      const goal = shape === 2 ? Math.sin(t * 0.55) * 0.55 : t * 0.32;
      body.rotation.y = shape === 2 ? body.rotation.y + (goal - body.rotation.y) * Math.min(1, dt * 3) : goal;
      body.position.y = 330 + Math.sin(t * 0.8) * 8;
    }
    const flick = still ? 1 : 0.94 + Math.sin(t * 31) * 0.03 + Math.sin(t * 5.3) * 0.03;
    net.material.opacity = 0.34 * flick;
    cone.material.opacity = 0.36 * flick;
  };
  return g;
}

/* ---------------- the light bulb ---------------- */
export function bulb() {
  const g = new THREE.Group();
  const black = std({ color: 0x0f1512, roughness: 0.6 });
  const gold = brass(0.28);
  const cord = cyl(7, 7, 4000, black, 10, 2150);
  const socket = lathe([[0, -6], [44, -6], [50, 0], [46, 60], [40, 116], [20, 128], [14, 150], [0, 152]], gold, 40);
  const collar = cyl(38, 38, 34, black, 28, -16);
  g.add(cord, socket, collar);
  // Edison glass
  const prof = [[0, -330], [36, -326], [70, -306], [92, -270], [100, -222], [94, -168], [74, -112], [48, -66], [36, -36], [34, -24]];
  const glassMat = phys({ color: 0xfff1d6, emissive: 0xffb45e, emissiveIntensity: 1.2, roughness: 0.08, transparent: true, opacity: 0.55, depthWrite: false });
  const glass = lathe(prof, glassMat, 48);
  g.add(glass);
  const pts = [];
  for (let i = 0; i <= 40; i++) {
    const t = i / 40;
    pts.push(new THREE.Vector3(Math.sin(t * Math.PI * 6) * 26, -150 - Math.sin(t * Math.PI) * 60, Math.cos(t * Math.PI * 6) * 26));
  }
  const filMat = new THREE.MeshBasicMaterial({ color: 0xffe2a8, toneMapped: false });
  const fil = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 120, 2.4, 6), filMat);
  const post1 = cyl(1.5, 1.5, 120, filMat, 8, -90);
  post1.position.x = -14;
  const post2 = post1.clone();
  post2.position.x = 14;
  g.add(fil, post1, post2);
  // glow (fake bloom)
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: softSprite('rgba(255,206,132,0.9)', 'rgba(255,170,80,0)'), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.5 }));
  glow.scale.set(900, 900, 1);
  glow.position.y = -190;
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: softSprite('rgba(255,234,190,1)', 'rgba(255,200,120,0)'), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.9 }));
  halo.scale.set(320, 320, 1);
  halo.position.y = -190;
  g.add(glow, halo);
  // pull chain
  const chain = new THREE.Group();
  const bead = new THREE.SphereGeometry(5, 8, 6);
  for (let i = 0; i < 26; i++) {
    const b = new THREE.Mesh(bead, gold);
    b.position.y = -i * 13;
    chain.add(b);
  }
  chain.add(cyl(9, 13, 42, gold, 14, -26 * 13 - 18));
  chain.position.set(52, 40, 0);
  g.add(chain);
  socket.castShadow = true;
  g.userData = { glass, glassMat, fil, filMat, glow, halo, chain };
  return g;
}

/* ---------------- dust floating in the light ---------------- */
export function dust(count = 160, spread = 1500, height = 1600) {
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(count * 3);
  const seeds = new Float32Array(count);
  const r = rng(99);
  for (let i = 0; i < count; i++) {
    pos[i * 3] = (r() - 0.5) * spread;
    pos[i * 3 + 1] = r() * height;
    pos[i * 3 + 2] = (r() - 0.5) * spread;
    seeds[i] = r();
  }
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.PointsMaterial({ size: 8, map: softSprite(), transparent: true, opacity: 0.4, depthWrite: false, blending: THREE.AdditiveBlending, color: 0xffe6bd, sizeAttenuation: true });
  const pts = new THREE.Points(geo, mat);
  const base = pos.slice();
  pts.userData.update = (t) => {
    const p = geo.attributes.position.array;
    for (let i = 0; i < count; i++) {
      const s = seeds[i];
      p[i * 3] = base[i * 3] + Math.sin(t * 0.13 + s * 40) * 60;
      p[i * 3 + 1] = (base[i * 3 + 1] + t * (8 + s * 14)) % height;
      p[i * 3 + 2] = base[i * 3 + 2] + Math.cos(t * 0.11 + s * 30) * 60;
    }
    geo.attributes.position.needsUpdate = true;
  };
  return pts;
}

/* ---------------- framed engravings for the wall ---------------- */
export function framed(w, h, draw) {
  const g = new THREE.Group();
  const wood = phys({ color: 0x20130c, roughness: 0.3, clearcoat: 0.7 });
  const bar = (bw, bh, x, y) => {
    const m = new THREE.Mesh(new RoundedBoxGeometry(bw, bh, 46, 2, 8), wood);
    m.position.set(x, y, 23);
    g.add(m);
  };
  const t = 46;
  bar(w + t * 2, t, 0, h / 2 + t / 2);
  bar(w + t * 2, t, 0, -h / 2 - t / 2);
  bar(t, h, -w / 2 - t / 2, 0);
  bar(t, h, w / 2 + t / 2, 0);
  const slip = new THREE.Mesh(new THREE.PlaneGeometry(w, h), brass(0.3));
  slip.position.z = 8;
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(w - 18, h - 18), std({ map: labelTexture(w, h, draw), roughness: 0.8 }));
  sheet.position.z = 10;
  g.add(slip, sheet);
  return shadowAll(g);
}
