import * as THREE from 'three';
import { labelTexture, softSprite, rng } from './textures.js';

/* Desk props, modeled from primitives. Scale: 40 units = 1 cm. Everything rests on y = 0. */

const V2 = (x, y) => new THREE.Vector2(x, y);
const std = (o) => new THREE.MeshStandardMaterial(o);
const phys = (o) => new THREE.MeshPhysicalMaterial(o);

function shadowAll(obj, cast = true, receive = true) {
  obj.traverse((m) => {
    if (m.isMesh) {
      m.castShadow = cast;
      m.receiveShadow = receive;
    }
  });
  return obj;
}

const HAND = '"Caveat", "Comic Sans MS", cursive';
const MONO = '"JetBrains Mono", ui-monospace, monospace';
const DISPLAY = '"Anton", Impact, sans-serif';
const SANS = '"Space Grotesk", system-ui, sans-serif';

/* ---------------- coffee mug ---------------- */
export function mug() {
  const g = new THREE.Group();
  const R = 150, H = 380, T = 13;
  const ceramic = phys({ color: 0xf3efe6, roughness: 0.38, clearcoat: 0.8, clearcoatRoughness: 0.18 });
  const prof = [V2(0, 0), V2(R - 14, 0), V2(R - 2, 8), V2(R, 24), V2(R + 3, H - 16), V2(R + 1, H - 3), V2(R - 4, H), V2(R - T + 2, H), V2(R - T, H - 8), V2(R - T - 4, 40), V2(R - T - 20, 30), V2(0, 30)];
  const body = new THREE.Mesh(new THREE.LatheGeometry(prof, 72), ceramic);
  g.add(body);
  const handle = new THREE.Mesh(new THREE.TorusGeometry(92, 24, 18, 40, Math.PI * 1.05), ceramic);
  handle.rotation.z = -Math.PI / 2 - 0.02;
  handle.position.set(R + 6, H * 0.52, 0);
  handle.scale.set(1, 1.08, 1);
  g.add(handle);
  // the coffee
  const coffeeMat = phys({ color: 0x2a160a, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.05 });
  const coffee = new THREE.Mesh(new THREE.CircleGeometry(R - T - 3, 56), coffeeMat);
  coffee.rotation.x = -Math.PI / 2;
  coffee.position.y = H - 62;
  g.add(coffee);
  const crema = new THREE.Mesh(new THREE.RingGeometry(R - T - 30, R - T - 3, 56), std({ color: 0x8a5a33, roughness: 0.5, transparent: true, opacity: 0.55 }));
  crema.rotation.x = -Math.PI / 2;
  crema.position.y = H - 61.5;
  g.add(crema);
  // the print, facing the camera
  const print = labelTexture(1024, 400, (c, w, h) => {
    c.clearRect(0, 0, w, h);
    c.fillStyle = '#1d2a8a';
    c.textAlign = 'center';
    c.font = `92px ${DISPLAY}`;
    c.fillText('I \u2665 GRADIENT', w / 2, 150);
    c.fillText('DESCENT', w / 2, 255);
    // a tiny loss curve
    c.strokeStyle = '#f2726f';
    c.lineWidth = 9;
    c.lineCap = 'round';
    c.beginPath();
    for (let i = 0; i <= 60; i++) {
      const x = w / 2 - 180 + i * 6;
      const y = 290 + 70 * Math.exp(-i / 12) * 1.3 - 40 + Math.sin(i * 1.7) * 3;
      i ? c.lineTo(x, y) : c.moveTo(x, y);
    }
    c.stroke();
  });
  const band = new THREE.Mesh(
    new THREE.CylinderGeometry(R + 4.2, R + 4.2, 150, 64, 1, true, -1.05, 2.1),
    std({ map: print, transparent: true, roughness: 0.4, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })
  );
  band.position.y = H * 0.5;
  g.add(band);
  shadowAll(g);
  band.castShadow = false;
  g.userData.coffee = coffee;
  g.userData.crema = crema;
  g.userData.top = H;
  return g;
}

export function steam(count = 14) {
  const tex = softSprite('rgba(255,255,255,0.9)', 'rgba(255,255,255,0)');
  const group = new THREE.Group();
  const r = rng(77);
  const puffs = [];
  for (let i = 0; i < count; i++) {
    const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, opacity: 0, depthWrite: false, color: 0xfff3e6 }));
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
      p.material.opacity = Math.sin(k * Math.PI) * 0.16 * strength;
    }
  };
  return group;
}

export function coaster() {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(220, 220, 14, 64), std({ color: 0xb48a5a, roughness: 0.95 }));
  m.position.y = 7;
  return shadowAll(m, false, true);
}

/* ---------------- rubber duck in a wizard hat ---------------- */
export function duck() {
  const g = new THREE.Group();
  const yellow = phys({ color: 0xffd21f, roughness: 0.3, clearcoat: 0.9, clearcoatRoughness: 0.15 });
  const orange = phys({ color: 0xff8a1e, roughness: 0.35, clearcoat: 0.6 });
  const black = phys({ color: 0x111111, roughness: 0.15, clearcoat: 1 });
  const body = new THREE.Mesh(new THREE.SphereGeometry(110, 40, 28), yellow);
  body.scale.set(1.3, 0.82, 1);
  body.position.y = 80;
  const head = new THREE.Mesh(new THREE.SphereGeometry(72, 36, 24), yellow);
  head.position.set(62, 190, 0);
  const beak = new THREE.Mesh(new THREE.SphereGeometry(36, 24, 16), orange);
  beak.scale.set(1.45, 0.42, 1);
  beak.position.set(128, 180, 0);
  const tail = new THREE.Mesh(new THREE.ConeGeometry(42, 90, 20), yellow);
  tail.rotation.z = Math.PI / 2 + 0.6;
  tail.position.set(-140, 118, 0);
  const wingL = new THREE.Mesh(new THREE.SphereGeometry(56, 24, 16), yellow);
  wingL.scale.set(1.25, 0.55, 0.35);
  wingL.position.set(-8, 92, 92);
  wingL.rotation.z = 0.25;
  const wingR = wingL.clone();
  wingR.position.z = -92;
  g.add(body, head, beak, tail, wingL, wingR);
  for (const z of [-34, 34]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(10, 16, 12), black);
    eye.position.set(104, 210, z);
    g.add(eye);
  }
  // wizard hat (Minodor-class debugging)
  const hat = new THREE.Group();
  const starTex = labelTexture(512, 256, (c, w, h) => {
    c.fillStyle = '#4b2bb3';
    c.fillRect(0, 0, w, h);
    const r = rng(5);
    c.fillStyle = '#ffd84a';
    for (let i = 0; i < 26; i++) {
      const x = r() * w, y = r() * h * 0.9, s = 6 + r() * 10;
      c.beginPath();
      for (let k = 0; k < 10; k++) {
        const a = (k / 10) * Math.PI * 2 - Math.PI / 2;
        const rr = k % 2 ? s * 0.45 : s;
        c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
      }
      c.fill();
    }
  });
  const purple = std({ map: starTex, roughness: 0.75 });
  const cone = new THREE.Mesh(new THREE.ConeGeometry(70, 190, 40, 1, true), purple);
  cone.position.y = 95;
  const tip = new THREE.Mesh(new THREE.SphereGeometry(10, 12, 8), std({ color: 0xffd84a, emissive: 0x553300, roughness: 0.4 }));
  tip.position.y = 192;
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(112, 112, 7, 48), std({ color: 0x3a2290, roughness: 0.8 }));
  hat.add(cone, tip, brim);
  hat.position.set(56, 252, 0);
  hat.rotation.z = -0.2;
  hat.rotation.x = 0.12;
  cone.rotation.z = 0.12;
  g.add(hat);
  g.userData.hat = hat;
  return shadowAll(g);
}

/* ---------------- stack of computer-science books ---------------- */
export function bookStack() {
  const g = new THREE.Group();
  const pagesTex = labelTexture(256, 64, (c, w, h) => {
    c.fillStyle = '#f1e9d6';
    c.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 2) {
      c.fillStyle = y % 4 ? 'rgba(150,130,100,0.25)' : 'rgba(255,255,255,0.4)';
      c.fillRect(0, y, w, 1);
    }
  });
  const pages = std({ map: pagesTex, roughness: 0.9 });
  const books = [
    { w: 980, h: 170, d: 760, color: '#7d1f25', ink: '#f6e7c8', title: 'INTRODUCTION TO ALGORITHMS', sub: '4th ed. · the heavy one', rot: -0.04 },
    { w: 900, h: 118, d: 690, color: '#1f3a8a', ink: '#ffffff', title: 'DEEP LEARNING', sub: 'very deep · much learning', rot: 0.07 },
    { w: 840, h: 86, d: 620, color: '#efc744', ink: '#1b1a17', title: 'ATTENTION IS ALL YOU NEED', sub: '(and coffee)', rot: -0.1 },
  ];
  let y = 0;
  books.forEach((b, i) => {
    const spine = labelTexture(1024, 128, (c, w, h) => {
      c.fillStyle = b.color;
      c.fillRect(0, 0, w, h);
      c.fillStyle = 'rgba(0,0,0,0.18)';
      c.fillRect(0, 0, w, 10);
      c.fillRect(0, h - 10, w, 10);
      c.fillStyle = b.ink;
      c.font = `${Math.round(h * 0.42)}px ${DISPLAY}`;
      c.textBaseline = 'middle';
      c.fillText(b.title, 40, h * 0.52);
      c.font = `500 ${Math.round(h * 0.2)}px ${MONO}`;
      c.textAlign = 'right';
      c.fillText(b.sub.toUpperCase(), w - 40, h * 0.54);
    });
    const coverTex = labelTexture(512, 400, (c, w, h) => {
      c.fillStyle = b.color;
      c.fillRect(0, 0, w, h);
      c.strokeStyle = b.ink;
      c.globalAlpha = 0.5;
      c.lineWidth = 4;
      c.strokeRect(24, 24, w - 48, h - 48);
      c.globalAlpha = 1;
    });
    const cover = std({ map: coverTex, roughness: 0.7 });
    const spineMat = std({ map: spine, roughness: 0.6 });
    const plain = std({ color: b.color, roughness: 0.7 });
    // [+x, -x, +y, -y, +z (spine, towards camera), -z]
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(b.w, b.h, b.d), [pages, plain, cover, plain, spineMat, pages]);
    mesh.position.y = y + b.h / 2;
    mesh.rotation.y = b.rot;
    mesh.userData.title = b.title;
    mesh.userData.sub = b.sub;
    y += b.h;
    g.add(mesh);
  });
  g.userData.top = y;
  return shadowAll(g);
}

/* ---------------- laptop with a training run on screen ---------------- */
export function laptop() {
  const g = new THREE.Group();
  const alu = std({ color: 0xa9adb5, metalness: 0.75, roughness: 0.32 });
  const W = 1300, D = 880;
  const base = new THREE.Mesh(new THREE.BoxGeometry(W, 34, D), alu);
  base.position.y = 17;
  g.add(base);
  const keysTex = labelTexture(1024, 480, (c, w, h) => {
    c.fillStyle = '#9da1a9';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#1d1f23';
    c.fillRect(30, 20, w - 60, h * 0.6);
    const rows = 6, cols = 15;
    for (let r = 0; r < rows; r++) {
      for (let k = 0; k < cols; k++) {
        const kw = (w - 80) / cols, kh = (h * 0.6 - 20) / rows;
        c.fillStyle = '#2b2e33';
        c.fillRect(40 + k * kw + 3, 26 + r * kh + 3, kw - 6, kh - 6);
      }
    }
    c.fillStyle = '#8f939b';
    c.fillRect(w / 2 - 190, h * 0.68, 380, h * 0.28);
    c.strokeStyle = '#7a7e86';
    c.lineWidth = 3;
    c.strokeRect(w / 2 - 190, h * 0.68, 380, h * 0.28);
  });
  const deck = new THREE.Mesh(new THREE.PlaneGeometry(W - 40, D - 40), std({ map: keysTex, roughness: 0.5, metalness: 0.3 }));
  deck.rotation.x = -Math.PI / 2;
  deck.position.y = 34.5;
  g.add(deck);
  // lid
  const lid = new THREE.Group();
  lid.position.set(0, 34, -D / 2 + 8);
  const shell = new THREE.Mesh(new THREE.BoxGeometry(W, 860, 22), alu);
  shell.position.y = 430;
  lid.add(shell);
  const scr = document.createElement('canvas');
  scr.width = 1024;
  scr.height = 640;
  const screenTex = new THREE.CanvasTexture(scr);
  screenTex.colorSpace = THREE.SRGBColorSpace;
  screenTex.anisotropy = 8;
  const display = new THREE.Mesh(new THREE.PlaneGeometry(W - 80, 780), new THREE.MeshBasicMaterial({ map: screenTex, toneMapped: false }));
  display.position.set(0, 440, 11.5);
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
    c.fillStyle = '#0f1218';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#1a1f29';
    c.fillRect(0, 0, w, 40);
    ['#ff5f57', '#febc2e', '#28c840'].forEach((col, i) => {
      c.fillStyle = col;
      c.beginPath();
      c.arc(26 + i * 24, 20, 7, 0, Math.PI * 2);
      c.fill();
    });
    c.fillStyle = '#8b93a7';
    c.font = `500 18px ${MONO}`;
    c.fillText('ciprian@lab: ~/argpart  —  python train.py', 110, 26);
    // chart
    const cx = 600, cy = 70, cw = 390, ch = 230;
    c.strokeStyle = '#2a3140';
    c.lineWidth = 2;
    c.strokeRect(cx, cy, cw, ch);
    c.fillStyle = '#8b93a7';
    c.font = `500 15px ${MONO}`;
    c.fillText('loss', cx + 10, cy + 22);
    c.strokeStyle = '#f2726f';
    c.lineWidth = 3;
    c.beginPath();
    losses.forEach((l, i) => {
      const x = cx + 10 + (i / Math.max(60, losses.length)) * (cw - 20);
      const y = cy + ch - 12 - (1 - Math.min(1, l / 2.4)) * 0 - (l / 2.4) * (ch - 40);
      i ? c.lineTo(x, y) : c.moveTo(x, y);
    });
    c.stroke();
    c.font = `500 19px ${MONO}`;
    log.slice(-16).forEach((line, i) => {
      c.fillStyle = line.c || '#c8d0e0';
      c.fillText(line.t, 22, 80 + i * 30);
    });
    c.fillStyle = '#28c840';
    c.fillText('\u2588', 22 + (log.length ? 0 : 0), 80 + Math.min(16, log.length) * 30);
    // progress bar
    const p = (step % 100) / 100;
    c.fillStyle = '#2a3140';
    c.fillRect(600, 330, 390, 16);
    c.fillStyle = '#5b6cff';
    c.fillRect(600, 330, 390 * p, 16);
    c.fillStyle = '#8b93a7';
    c.font = `500 15px ${MONO}`;
    c.fillText(`epoch ${String(Math.floor(step / 100) + 1).padStart(2, '0')}/∞   ${Math.round(p * 100)}%`, 600, 372);
    c.fillText('gpu: warm  ·  coffee: required', 600, 400);
    screenTex.needsUpdate = true;
  }
  const quips = [
    ['val_f1 0.960  (#3 mean F1, not bragging)', '#9be29b'],
    ['warning: hamster detected near keyboard', '#febc2e'],
    ['saving checkpoint  model_final_v2_REAL.pt', '#c8d0e0'],
    ['grounded semantics: 0 solver errors', '#9be29b'],
    ['tip: have you tried turning the LR down?', '#8b93a7'],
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

/* ---------------- pencils, pens, cup ---------------- */
export function pencil(len = 700, paint = 0xf3c623) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(15, 15, len * 0.78, 6), std({ color: paint, roughness: 0.45 }));
  body.position.y = 0;
  const ferrule = new THREE.Mesh(new THREE.CylinderGeometry(15.5, 15.5, len * 0.06, 20), std({ color: 0xc9c4b5, metalness: 0.9, roughness: 0.3 }));
  ferrule.position.y = len * 0.39 + len * 0.03;
  const eraser = new THREE.Mesh(new THREE.CylinderGeometry(14.5, 14.5, len * 0.06, 20), std({ color: 0xf29aa6, roughness: 0.8 }));
  eraser.position.y = len * 0.39 + len * 0.09;
  const wood = new THREE.Mesh(new THREE.ConeGeometry(15, len * 0.12, 6), std({ color: 0xe5c49a, roughness: 0.8 }));
  wood.rotation.x = Math.PI;
  wood.position.y = -len * 0.39 - len * 0.06;
  const lead = new THREE.Mesh(new THREE.ConeGeometry(5, len * 0.035, 10), std({ color: 0x2a2a2a, roughness: 0.4, metalness: 0.4 }));
  lead.rotation.x = Math.PI;
  lead.position.y = -len * 0.39 - len * 0.12 - len * 0.0;
  g.add(body, ferrule, eraser, wood, lead);
  return shadowAll(g);
}

export function pen(len = 640, color = 0x2c4bd1) {
  const g = new THREE.Group();
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(17, 15, len * 0.72, 24), phys({ color: 0xf5f5f5, roughness: 0.25, clearcoat: 0.6 }));
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(18.5, 18.5, len * 0.28, 24), phys({ color, roughness: 0.3, clearcoat: 0.6 }));
  cap.position.y = len * 0.36 + len * 0.1;
  const clip = new THREE.Mesh(new THREE.BoxGeometry(6, len * 0.22, 10), std({ color: 0xd0d4da, metalness: 0.9, roughness: 0.25 }));
  clip.position.set(0, len * 0.44, 22);
  const tip = new THREE.Mesh(new THREE.ConeGeometry(15, len * 0.08, 24), phys({ color: 0xf5f5f5, roughness: 0.25 }));
  tip.rotation.x = Math.PI;
  tip.position.y = -len * 0.4;
  g.add(barrel, cap, clip, tip);
  return shadowAll(g);
}

export function pencilCup() {
  const g = new THREE.Group();
  const R = 150, H = 420;
  const prof = [V2(0, 0), V2(R, 0), V2(R + 4, H), V2(R - 8, H), V2(R - 12, 16), V2(0, 16)];
  const cup = new THREE.Mesh(new THREE.LatheGeometry(prof, 48), phys({ color: 0x2c4bd1, roughness: 0.4, clearcoat: 0.5 }));
  g.add(cup);
  const label = labelTexture(512, 256, (c, w, h) => {
    c.clearRect(0, 0, w, h);
    c.fillStyle = '#ffffff';
    c.font = `64px ${DISPLAY}`;
    c.textAlign = 'center';
    c.fillText('pip install', w / 2, 110);
    c.fillText('sleep', w / 2, 190);
  });
  const band = new THREE.Mesh(new THREE.CylinderGeometry(R + 3, R + 3, 170, 48, 1, true, -0.9, 1.8), std({ map: label, transparent: true, depthWrite: false, roughness: 0.4 }));
  band.position.y = H * 0.5;
  g.add(band);
  const items = [
    [pencil(760, 0xf3c623), -40, 0.18, 0.1],
    [pen(720, 0xe2463b), 40, -0.14, -0.05],
    [pencil(700, 0x3b8f5e), 10, 0.05, -0.2],
    [pen(700, 0x1b1a17), -10, -0.2, 0.22],
  ];
  for (const [it, x, rz, rx] of items) {
    it.position.set(x, 340, (rx * 300) | 0);
    it.rotation.set(rx, 0, rz);
    g.add(it);
  }
  return shadowAll(g);
}

/* ---------------- ruler ---------------- */
export function ruler() {
  const L = 1240, Wd = 132;
  const tex = labelTexture(2048, 220, (c, w, h) => {
    c.fillStyle = '#e8cf9c';
    c.fillRect(0, 0, w, h);
    const ppc = w / 31;
    c.strokeStyle = '#3a2a18';
    c.fillStyle = '#3a2a18';
    for (let mm = 0; mm <= 300; mm++) {
      const x = ppc * 0.5 + (mm / 10) * ppc;
      const len = mm % 10 === 0 ? 70 : mm % 5 === 0 ? 48 : 30;
      c.lineWidth = mm % 10 === 0 ? 3 : 2;
      c.beginPath();
      c.moveTo(x, 0);
      c.lineTo(x, len);
      c.stroke();
      if (mm % 10 === 0) {
        c.font = `600 36px ${MONO}`;
        c.textAlign = 'center';
        c.fillText(String(mm / 10), x, 112);
      }
    }
    c.font = `700 28px ${SANS}`;
    c.textAlign = 'left';
    c.fillText('30 cm of pure precision · ± one CSS pixel', ppc * 1.2, 180);
  });
  const mat = std({ map: tex, roughness: 0.6 });
  const side = std({ color: 0xc9ab72, roughness: 0.7 });
  const m = new THREE.Mesh(new THREE.BoxGeometry(L, 9, Wd), [side, side, mat, side, side, side]);
  m.position.y = 4.5;
  return shadowAll(m);
}

/* ---------------- computer mouse & pad ---------------- */
export function mouse() {
  const g = new THREE.Group();
  const shell = phys({ color: 0x24262b, roughness: 0.45, clearcoat: 0.4 });
  const body = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), shell);
  body.scale.set(118, 72, 190);
  body.position.y = 14;
  const wheel = new THREE.Mesh(new THREE.CylinderGeometry(16, 16, 20, 20), std({ color: 0x5d6068, roughness: 0.9 }));
  wheel.rotation.z = Math.PI / 2;
  wheel.position.set(0, 82, -80);
  const split = new THREE.Mesh(new THREE.BoxGeometry(3, 8, 150), std({ color: 0x0c0d0f }));
  split.position.set(0, 80, -112);
  split.rotation.x = -0.32;
  g.add(body, wheel, split);
  return shadowAll(g);
}

export function mousepad() {
  const tex = labelTexture(512, 400, (c, w, h) => {
    c.fillStyle = '#26282c';
    c.fillRect(0, 0, w, h);
    c.strokeStyle = 'rgba(255,255,255,0.08)';
    for (let i = 0; i < 40; i++) {
      c.beginPath();
      c.moveTo(0, i * 12);
      c.bezierCurveTo(w * 0.3, i * 12 + 30, w * 0.7, i * 12 - 30, w, i * 12);
      c.stroke();
    }
    c.fillStyle = 'rgba(255,255,255,0.55)';
    c.font = `600 22px ${MONO}`;
    c.fillText('ctrl+z is not a lifestyle', 24, h - 26);
  });
  const m = new THREE.Mesh(new THREE.BoxGeometry(1000, 8, 800), [0, 0, 0, 0, 0, 0].map((_, i) => (i === 2 ? std({ map: tex, roughness: 0.95 }) : std({ color: 0x1b1c1f, roughness: 0.95 }))));
  m.position.y = 4;
  return shadowAll(m, false, true);
}

/* ---------------- phone with a message from mum ---------------- */
export function phone() {
  const g = new THREE.Group();
  const frame = new THREE.Mesh(new THREE.BoxGeometry(300, 16, 620), phys({ color: 0x1c1d22, roughness: 0.3, metalness: 0.4, clearcoat: 0.5 }));
  frame.position.y = 8;
  const scr = document.createElement('canvas');
  scr.width = 420;
  scr.height = 880;
  const tex = new THREE.CanvasTexture(scr);
  tex.colorSpace = THREE.SRGBColorSpace;
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(278, 592), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
  screen.rotation.x = -Math.PI / 2;
  screen.position.y = 16.6;
  g.add(frame, screen);
  shadowAll(g);
  screen.castShadow = false;
  let lit = 0;
  function draw(on, time = '02:14') {
    const c = scr.getContext('2d');
    const w = scr.width, h = scr.height;
    c.fillStyle = on ? '#141a33' : '#06070a';
    c.fillRect(0, 0, w, h);
    if (!on) {
      // a sleeping screen still reads as glass: a soft diagonal sheen and the camera dot
      const sheen = c.createLinearGradient(0, 0, w, h * 0.7);
      sheen.addColorStop(0, 'rgba(255,255,255,0.10)');
      sheen.addColorStop(0.45, 'rgba(255,255,255,0.025)');
      sheen.addColorStop(0.46, 'rgba(255,255,255,0.055)');
      sheen.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = sheen;
      c.fillRect(0, 0, w, h);
      c.fillStyle = '#15171c';
      c.beginPath();
      c.arc(w / 2, 26, 9, 0, Math.PI * 2);
      c.fill();
      tex.needsUpdate = true;
      return;
    }
    const grad = c.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, '#24306e');
    grad.addColorStop(1, '#7a2f5c');
    c.fillStyle = grad;
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#fff';
    c.textAlign = 'center';
    c.font = `200 120px ${SANS}`;
    c.fillText(time, w / 2, 230);
    c.font = `500 26px ${SANS}`;
    const hr = Number(time.slice(0, 2));
    const mood = hr < 5 ? 'way past bedtime' : hr < 10 ? 'too early for gradients' : hr < 14 ? 'deadline in 3 hours' : hr < 19 ? 'one more epoch' : 'almost bedtime (lie)';
    c.fillText(mood, w / 2, 280);
    c.fillStyle = 'rgba(255,255,255,0.88)';
    c.beginPath();
    c.roundRect(24, 360, w - 48, 150, 26);
    c.fill();
    c.fillStyle = '#1b1a17';
    c.textAlign = 'left';
    c.font = `700 26px ${SANS}`;
    c.fillText('Mama', 48, 408);
    c.font = `500 22px ${SANS}`;
    c.fillStyle = '#6b6b6b';
    c.fillText('now', w - 92, 408);
    c.fillStyle = '#1b1a17';
    c.font = `500 30px ${SANS}`;
    c.fillText('Ai mâncat? 🍲', 48, 460);
    tex.needsUpdate = true;
  }
  draw(false);
  g.userData.wake = () => {
    const d = new Date();
    draw(true, `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`);
    lit = 5;
  };
  g.userData.tick = (dt) => {
    if (lit > 0) {
      lit -= dt;
      if (lit <= 0) draw(false);
    }
  };
  return g;
}

/* ---------------- cherry tomato & Gus ---------------- */
export function tomato() {
  const g = new THREE.Group();
  const red = phys({ color: 0xd8261c, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.08 });
  const fruit = new THREE.Mesh(new THREE.SphereGeometry(50, 32, 24), red);
  fruit.scale.set(1, 0.86, 1);
  fruit.position.y = 43;
  const green = std({ color: 0x3c8a2e, roughness: 0.7 });
  const calyx = new THREE.Group();
  for (let i = 0; i < 5; i++) {
    const leaf = new THREE.Mesh(new THREE.ConeGeometry(7, 42, 6), green);
    leaf.rotation.z = Math.PI / 2 - 0.25;
    leaf.position.x = 18;
    const holder = new THREE.Group();
    holder.rotation.y = (i / 5) * Math.PI * 2;
    holder.add(leaf);
    calyx.add(holder);
  }
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(4, 5, 24, 8), green);
  stem.position.y = 10;
  calyx.add(stem);
  calyx.position.y = 85;
  g.add(fruit, calyx);
  return shadowAll(g);
}

export function hamster() {
  const g = new THREE.Group();
  const grey = std({ color: 0x9a9aa2, roughness: 0.95 });
  const white = std({ color: 0xf4f1ea, roughness: 0.95 });
  const pink = std({ color: 0xe9a3a8, roughness: 0.7 });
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
  g.userData.feet = g.children.filter((c) => c.geometry?.type === 'SphereGeometry' && c.position.y < 20);
  return shadowAll(g);
}

/* ---------------- small things ---------------- */
export function ring() {
  const m = new THREE.Mesh(new THREE.TorusGeometry(36, 9, 24, 72), phys({ color: 0xf1c35b, metalness: 1, roughness: 0.16, clearcoat: 0.3 }));
  m.rotation.x = Math.PI / 2 - 0.12;
  m.position.y = 9;
  const g = new THREE.Group();
  g.add(m);
  return shadowAll(g);
}

export function rubik() {
  const g = new THREE.Group();
  const colors = { px: 0xb71c1c, nx: 0xff7a00, py: 0xffffff, ny: 0xffd400, pz: 0x1e9e48, nz: 0x1650d8 };
  const black = std({ color: 0x111111, roughness: 0.6 });
  const mats = {};
  for (const [k, c] of Object.entries(colors)) mats[k] = phys({ color: c, roughness: 0.3, clearcoat: 0.6 });
  const s = 60, gap = 3;
  const cubies = [];
  const geo = new THREE.BoxGeometry(s, s, s);
  for (let x = -1; x <= 1; x++)
    for (let y = -1; y <= 1; y++)
      for (let z = -1; z <= 1; z++) {
        const m = new THREE.Mesh(geo, [x === 1 ? mats.px : black, x === -1 ? mats.nx : black, y === 1 ? mats.py : black, y === -1 ? mats.ny : black, z === 1 ? mats.pz : black, z === -1 ? mats.nz : black]);
        m.position.set(x * (s + gap), y * (s + gap), z * (s + gap));
        cubies.push(m);
        g.add(m);
      }
  g.position.y = s * 1.5 + gap;
  const holder = new THREE.Group();
  holder.add(g);
  holder.userData.cube = g;
  holder.userData.cubies = cubies;
  holder.userData.step = s + gap;
  return shadowAll(holder);
}

export function football() {
  const tex = labelTexture(1024, 512, (c, w, h) => {
    const img = c.createImageData(w, h);
    const t = (1 + Math.sqrt(5)) / 2;
    const verts = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]].map((v) => {
      const l = Math.hypot(...v);
      return v.map((a) => a / l);
    });
    for (let y = 0; y < h; y++) {
      const lat = (0.5 - y / h) * Math.PI;
      for (let x = 0; x < w; x++) {
        const lon = (x / w) * Math.PI * 2 - Math.PI;
        const d = [Math.cos(lat) * Math.cos(lon), Math.sin(lat), Math.cos(lat) * Math.sin(lon)];
        let best = -1, second = -1;
        for (const v of verts) {
          const dot = d[0] * v[0] + d[1] * v[1] + d[2] * v[2];
          if (dot > best) [second, best] = [best, dot];
          else if (dot > second) second = dot;
        }
        const i = (y * w + x) * 4;
        const patch = best > 0.92;
        const seam = !patch && best - second < 0.012;
        const col = patch ? 22 : seam ? 160 : 246;
        img.data[i] = img.data[i + 1] = img.data[i + 2] = col;
        img.data[i + 3] = 255;
      }
    }
    c.putImageData(img, 0, 0);
  });
  const m = new THREE.Mesh(new THREE.SphereGeometry(105, 48, 32), phys({ map: tex, roughness: 0.42, clearcoat: 0.4 }));
  m.position.y = 105;
  const g = new THREE.Group();
  g.add(m);
  g.userData.ball = m;
  return shadowAll(g);
}

export function paperBall() {
  const geo = new THREE.IcosahedronGeometry(88, 3);
  const p = geo.attributes.position;
  const r = rng(12);
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const k = 0.78 + r() * 0.3 + Math.sin(v.x * 0.09) * 0.05;
    v.multiplyScalar(k);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, std({ color: 0xf5f2ea, roughness: 0.95, flatShading: true }));
  m.position.y = 78;
  const g = new THREE.Group();
  g.add(m);
  return shadowAll(g);
}

export function plant() {
  const g = new THREE.Group();
  const prof = [V2(0, 0), V2(150, 0), V2(185, 250), V2(205, 262), V2(205, 300), V2(178, 300), V2(170, 268), V2(0, 268)];
  const pot = new THREE.Mesh(new THREE.LatheGeometry(prof, 48), std({ color: 0xc8643b, roughness: 0.85 }));
  const soil = new THREE.Mesh(new THREE.CircleGeometry(172, 40), std({ color: 0x3a2617, roughness: 1 }));
  soil.rotation.x = -Math.PI / 2;
  soil.position.y = 272;
  g.add(pot, soil);
  const r = rng(31);
  const greens = [0x5b9b6a, 0x6fae7a, 0x4f8a5f];
  const leafGeo = new THREE.SphereGeometry(1, 16, 12);
  for (let ring = 0; ring < 3; ring++) {
    const n = 7 + ring * 2;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + ring * 0.4;
      const holder = new THREE.Group();
      holder.position.y = 280;
      holder.rotation.y = a;
      const leaf = new THREE.Mesh(leafGeo, std({ color: greens[(i + ring) % 3], roughness: 0.55 }));
      const len = 150 - ring * 32 + r() * 20;
      leaf.scale.set(32 - ring * 4, len, 16);
      leaf.position.set(0, len * 0.75, 30 + ring * 10);
      const tilt = new THREE.Group();
      tilt.rotation.x = 1.15 - ring * 0.42;
      tilt.add(leaf);
      holder.add(tilt);
      g.add(holder);
    }
  }
  return shadowAll(g);
}

export function stickyNote(lines, color = '#ffe066', rot = 0, ink = '#2b2a28') {
  const S = 300;
  const tex = labelTexture(512, 512, (c, w, h) => {
    c.fillStyle = color;
    c.fillRect(0, 0, w, h);
    const grad = c.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, 'rgba(0,0,0,0.08)');
    grad.addColorStop(0.15, 'rgba(0,0,0,0)');
    c.fillStyle = grad;
    c.fillRect(0, 0, w, h);
    c.fillStyle = ink;
    c.font = `600 58px ${HAND}`;
    lines.forEach((l, i) => c.fillText(l, 36, 96 + i * 72));
  });
  const geo = new THREE.PlaneGeometry(S, S, 10, 10);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i);
    // the bottom edge curls up a little
    const k = Math.max(0, -y - S * 0.2) / (S * 0.3);
    p.setZ(i, k * k * 18 + Math.max(0, x - S * 0.3) * 0.02);
  }
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, std({ map: tex, roughness: 0.9, side: THREE.DoubleSide }));
  m.rotation.x = -Math.PI / 2;
  m.rotation.z = rot;
  m.position.y = 2;
  m.receiveShadow = true;
  m.castShadow = true;
  const g = new THREE.Group();
  g.add(m);
  return g;
}

export function sticker(draw, w = 300, h = 300) {
  const tex = labelTexture(512, Math.round((512 * h) / w), draw);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), std({ map: tex, transparent: true, alphaTest: 0.4, roughness: 0.35 }));
  m.rotation.x = -Math.PI / 2;
  m.position.y = 1.5;
  m.receiveShadow = true;
  const g = new THREE.Group();
  g.add(m);
  return g;
}

/* ---------------- the light bulb ---------------- */
export function bulb() {
  const g = new THREE.Group();
  const black = std({ color: 0x15161a, roughness: 0.5, metalness: 0.4 });
  const brass = std({ color: 0xb08a4a, roughness: 0.35, metalness: 0.9 });
  const cord = new THREE.Mesh(new THREE.CylinderGeometry(7, 7, 4000, 8), black);
  cord.position.y = 2000 + 150;
  const socket = new THREE.Mesh(new THREE.CylinderGeometry(44, 50, 150, 28), black);
  socket.position.y = 70;
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(38, 38, 40, 24), brass);
  collar.position.y = -10;
  g.add(cord, socket, collar);
  // Edison glass
  const prof = [V2(0, -330), V2(36, -326), V2(70, -306), V2(92, -270), V2(100, -222), V2(94, -168), V2(74, -112), V2(48, -66), V2(36, -36), V2(34, -24)];
  const glassMat = phys({ color: 0xfff1d6, emissive: 0xffb45e, emissiveIntensity: 1.2, roughness: 0.08, transparent: true, opacity: 0.55, depthWrite: false });
  const glass = new THREE.Mesh(new THREE.LatheGeometry(prof, 48), glassMat);
  g.add(glass);
  // filament
  const pts = [];
  for (let i = 0; i <= 40; i++) {
    const t = i / 40;
    pts.push(new THREE.Vector3(Math.sin(t * Math.PI * 6) * 26, -150 - Math.sin(t * Math.PI) * 60 + t * 0, Math.cos(t * Math.PI * 6) * 26));
  }
  const filMat = new THREE.MeshBasicMaterial({ color: 0xffe2a8, toneMapped: false });
  const fil = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 120, 2.4, 6), filMat);
  const post1 = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 120), filMat);
  post1.position.set(-14, -90, 0);
  const post2 = post1.clone();
  post2.position.x = 14;
  g.add(fil, post1, post2);
  // glow (fake bloom)
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: softSprite('rgba(255,200,120,0.9)', 'rgba(255,170,80,0)'), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.55 }));
  glow.scale.set(900, 900, 1);
  glow.position.y = -190;
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: softSprite('rgba(255,230,180,1)', 'rgba(255,200,120,0)'), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.9 }));
  halo.scale.set(320, 320, 1);
  halo.position.y = -190;
  g.add(glow, halo);
  // pull chain
  const chain = new THREE.Group();
  const bead = new THREE.SphereGeometry(5, 8, 6);
  for (let i = 0; i < 26; i++) {
    const b = new THREE.Mesh(bead, brass);
    b.position.y = -i * 13;
    chain.add(b);
  }
  const knob = new THREE.Mesh(new THREE.CylinderGeometry(9, 13, 42, 12), brass);
  knob.position.y = -26 * 13 - 18;
  chain.add(knob);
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
  const mat = new THREE.PointsMaterial({ size: 9, map: softSprite(), transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending, color: 0xffe0b0, sizeAttenuation: true });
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
