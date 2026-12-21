import '@fontsource/anton/latin-400.css';
import '@fontsource/anton/latin-ext-400.css';
import '@fontsource/instrument-serif/latin-400.css';
import '@fontsource/instrument-serif/latin-400-italic.css';
import '@fontsource/instrument-serif/latin-ext-400.css';
import '@fontsource/instrument-serif/latin-ext-400-italic.css';
import '@fontsource/space-grotesk/latin-400.css';
import '@fontsource/space-grotesk/latin-500.css';
import '@fontsource/space-grotesk/latin-700.css';
import '@fontsource/space-grotesk/latin-ext-400.css';
import '@fontsource/space-grotesk/latin-ext-500.css';
import '@fontsource/space-grotesk/latin-ext-700.css';
import '@fontsource/jetbrains-mono/latin-500.css';
import '@fontsource/jetbrains-mono/latin-700.css';
import '@fontsource/jetbrains-mono/latin-ext-500.css';
import '@fontsource/jetbrains-mono/latin-ext-700.css';
import '@fontsource/caveat/latin-500.css';
import '@fontsource/caveat/latin-700.css';
import '@fontsource/caveat/latin-ext-500.css';
import '@fontsource/caveat/latin-ext-700.css';

import './styles/base.css';
import './styles/book.css';
import './styles/pages.css';
import './styles/hud.css';

import * as THREE from 'three';
import { createStage } from './core/stage.js';
import { Notebook, DIM } from './book/notebook.js';
import { buildBook } from './book/pages.js';
import { createDesk } from './scene/desk.js';
import { cssTextures } from './scene/textures.js';
import { createAudio } from './ui/audio.js';
import { createHud } from './ui/hud.js';
import { createEggs } from './ui/eggs.js';
import { createLabels } from './ui/labels.js';
import { createTerminal } from './ui/terminal.js';

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const loader = document.getElementById('loader');
const setProgress = (p) => loader.style.setProperty('--p', Math.round(p * 100) + '%');

const BOOK_SCALE = 1.3; // a big lab notebook, roughly 20 × 28 cm on a desk where 40 units = 1 cm

async function fontsReady() {
  const wanted = ['400 20px Anton', '700 20px Caveat', '500 20px "JetBrains Mono"', '400 20px "Space Grotesk"', '400 20px "Instrument Serif"', 'italic 400 20px "Instrument Serif"'];
  await Promise.race([Promise.all(wanted.map((f) => document.fonts.load(f))), new Promise((r) => setTimeout(r, 2500))]);
}

async function boot() {
  setProgress(0.15);
  await fontsReady();
  cssTextures();
  setProgress(0.35);

  const stage = createStage({ canvas: document.getElementById('desk'), cssRoot: document.getElementById('css3d') });
  const { scene, camera } = stage;
  const audio = createAudio();
  const labels = createLabels(stage);
  const hud = createHud({ audio });
  const eggs = createEggs({ hud, audio });
  const termActions = {};
  const terminal = createTerminal({ audio, eggs, actions: termActions });

  /* ---------- the notebook ---------- */
  const bookCtx = { audio, eggs, hud };
  const { leaves, backInside } = buildBook(bookCtx);
  const book = new Notebook({
    leaves,
    backInside,
    reducedMotion,
    sfx: (name, arg) => audio.play(name, arg),
    onSpread: (s) => hud.setSpread(s, book.N),
  });
  bookCtx.book = book;
  bookCtx.onBook(book);
  eggs.attachBook(book);

  const holder = new THREE.Group(); // lays the CSS page flat on the desk
  holder.rotation.x = -Math.PI / 2;
  holder.add(book.object);
  const rig = new THREE.Group(); // moves the whole book (picking it up)
  rig.scale.setScalar(BOOK_SCALE);
  rig.add(holder);
  scene.add(rig);
  book.setProjector((x, y) => stage.projectToElement(book.object, DIM.W, DIM.H, x, y));

  setProgress(0.6);
  const desk = createDesk({
    stage,
    ctx: {
      sfx: (n) => audio.play(n),
      egg: (id) => eggs.find(id),
      say: (text, at) => labels.say(text, at),
      openTerminal: () => terminal.open(),
      ring: () => vanish(),
      onLight: (on) => {
        document.documentElement.classList.toggle('lights-off', !on);
        hud.setLight(on);
      },
    },
  });
  termActions.gus = () => desk?.callGus();
  termActions.lights = () => desk?.setLight(!desk.lightOn);
  setProgress(0.85);

  /* ---------- poses ---------- */
  const REST = desk ? desk.restPosition.clone() : new THREE.Vector3(0, 0, 0);
  REST.y += DIM.BOARD * BOOK_SCALE; // the back board sits on the mat, not in it
  const REST_YAW = -0.1;
  const READ_TILT = 0.3;
  const state = { mode: 'intro', pick: 0, pickTarget: 0, focus: 1, roll: 0, flapOpen: false, flapSide: 0, ptr: { x: innerWidth / 2, y: innerHeight / 2, sx: 0, sy: 0 } };

  const AXIS_X = new THREE.Vector3(1, 0, 0);
  const single = () => stage.size.aspect < 0.8;

  function introPose(outPos, outTarget) {
    // frame the notebook and its neighbours, from a little in front of the desk
    const portrait = stage.size.aspect < 1;
    outTarget.set(portrait ? 0 : 60, 0, portrait ? -60 : -200);
    const vfov = (camera.fov * Math.PI) / 180;
    const hfov = 2 * Math.atan(Math.tan(vfov / 2) * stage.size.aspect);
    const wide = portrait ? 1450 : 3300;
    const tall = portrait ? 2300 : 2050;
    const D = Math.max(tall / 2 / Math.tan(vfov / 2), wide / 2 / Math.tan(hfov / 2));
    const el = (portrait ? 58 : 52) * (Math.PI / 180);
    outPos.set(outTarget.x + D * 0.06, outTarget.y + D * Math.sin(el), outTarget.z + D * Math.cos(el));
  }

  const tmpV = new THREE.Vector3();
  const dirV = new THREE.Vector3();
  function readingPose(outPos, outTarget, outCenter, openness) {
    const S = BOOK_SCALE;
    outCenter.set(0, 560 * S, 420 * S);
    let fx = 0;
    if (single() && openness > 0.5) fx = state.focus * (DIM.CW / 2) * S;
    // an unfolded flap sticks out on one side: slide the view towards it instead of zooming out
    const flap = state.flapOpen && !single() && openness > 0.5 ? 250 : 0;
    if (flap) fx += Math.sign(state.flapSide) * (flap / 2) * S;
    outTarget.copy(outCenter).add(tmpV.set(fx, 0, 0).applyAxisAngle(AXIS_X, READ_TILT));
    const ang = READ_TILT + 0.27;
    dirV.set(0, Math.cos(ang), Math.sin(ang));
    const vfov = (camera.fov * Math.PI) / 180;
    const hfov = 2 * Math.atan(Math.tan(vfov / 2) * stage.size.aspect);
    const wide = (single() ? DIM.CW + 70 : openness > 0.02 ? DIM.W + DIM.TAB * 2 + 110 + flap : DIM.CW + DIM.TAB * 2 + 160) * S;
    const tall = (DIM.CH + (single() ? 200 : 150)) * S;
    const D = Math.max(tall / 2 / Math.tan(vfov / 2), wide / 2 / Math.tan(hfov / 2));
    outPos.copy(outTarget).addScaledVector(dirV, D);
  }

  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

  function pickUp() {
    if (state.mode === 'reading') return;
    state.mode = 'reading';
    state.pickTarget = 1;
    book.locked = false;
    audio.play('lift');
    hud.setMode('reading');
    labels.hint(false);
    labels.clear();
    eggs.find('pickup');
  }
  function putDown() {
    if (state.mode === 'intro') return;
    if (book.current !== 0) book.go(0);
    state.mode = 'intro';
    state.pickTarget = 0;
    book.locked = true;
    audio.play('drop');
    hud.setMode('intro');
  }
  bookCtx.putDown = putDown;
  book.locked = true;
  // while the notebook lies on the desk, any click on it picks it up
  book.root.addEventListener(
    'click',
    (e) => {
      if (state.mode !== 'intro') return;
      e.stopPropagation();
      e.preventDefault();
      pickUp();
    },
    true
  );

  /* ---------- navigation ---------- */
  function step(dir) {
    if (state.mode === 'intro') {
      if (dir > 0) pickUp();
      return;
    }
    if (single() && book.current > 0 && book.current < book.N) {
      // phones show one page at a time: left page, right page, then turn
      if (dir > 0 && state.focus < 0) {
        state.focus = 1;
        audio.play('slide');
        return;
      }
      if (dir < 0 && state.focus > 0) {
        state.focus = -1;
        audio.play('slide');
        return;
      }
    }
    if (dir > 0) {
      if (book.current < book.N) book.next();
    } else if (book.current > 0) book.prev();
    else putDown();
  }
  let lastSpread = 0;
  book.on((type, d) => {
    if (type === 'spread') {
      state.focus = d === 0 ? 1 : d > lastSpread ? -1 : 1;
      if (d === book.N) state.focus = -1;
      lastSpread = d;
      if (d === book.N) eggs.find('end');
    }
    if (type === 'flap') {
      const open = [...book.root.querySelectorAll('.flap[data-open="1"]')];
      state.flapOpen = open.length > 0;
      state.flapSide = open.reduce((s, f) => s + (f.classList.contains('flap--back') ? -1 : 1), 0);
    }
  });

  hud.onNav((what) => {
    if (what === 'next') step(1);
    else if (what === 'prev') step(-1);
    else if (what === 'down') putDown();
    else if (what === 'up') pickUp();
    else if (what === 'light') desk?.setLight(!desk.lightOn);
    else if (what === 'eggs') {
      pickUp();
      book.go(book.N);
    } else if (what === 'home') {
      if (state.mode === 'reading' && book.current > 0) book.go(0);
      else putDown();
    }
  });

  const blocked = () =>
    terminal.isOpen() || document.querySelector('.modal.is-open') || document.getElementById('plain').classList.contains('is-open');
  let wheelAcc = 0;
  let wheelLock = 0;
  addEventListener(
    'wheel',
    (e) => {
      if (blocked()) return;
      e.preventDefault();
      const now = performance.now();
      if (now < wheelLock) return;
      wheelAcc += Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
      if (Math.abs(wheelAcc) > 40) {
        step(Math.sign(wheelAcc));
        wheelAcc = 0;
        wheelLock = now + (state.mode === 'intro' ? 900 : 380);
      }
    },
    { passive: false }
  );

  // keyboard: arrows turn pages; a couple of secret words do other things
  const KONAMI = ['arrowup', 'arrowup', 'arrowdown', 'arrowdown', 'arrowleft', 'arrowright', 'arrowleft', 'arrowright', 'b', 'a'];
  let kIdx = 0;
  let typed = '';
  addEventListener('keydown', (e) => {
    if (blocked() || e.target.closest?.('input, textarea')) return;
    const k = e.key;
    const kl = k.toLowerCase();
    kIdx = kl === KONAMI[kIdx] ? kIdx + 1 : kl === KONAMI[0] ? 1 : 0;
    if (kIdx === KONAMI.length) {
      kIdx = 0;
      barrelRoll();
      return;
    }
    if (k.length === 1) {
      typed = (typed + kl).slice(-8);
      if (typed.endsWith('gus')) desk?.callGus();
      if (typed.endsWith('lumos')) desk?.setLight(true);
      if (typed.endsWith('nox')) desk?.setLight(false);
    }
    if (k === 'ArrowRight' || k === 'PageDown' || (k === ' ' && !e.target.closest?.('button, a'))) {
      e.preventDefault();
      step(1);
    } else if (k === 'ArrowLeft' || k === 'PageUp') {
      e.preventDefault();
      step(-1);
    } else if (k === 'Home') {
      pickUp();
      book.go(0);
    } else if (k === 'End') {
      pickUp();
      book.go(book.N);
    } else if (k === 'Escape') putDown();
  });

  function barrelRoll() {
    eggs.find('konami');
    audio.play('whoosh');
    state.roll = 1;
    labels.say('Do a barrel roll! (+30 lives, 0 bugs fixed)', rig.localToWorld(new THREE.Vector3(0, 260, -380)));
  }

  /* ---------- the desk: hover names, clicks, torch ---------- */
  const canvas = document.getElementById('desk');
  let downAt = null;
  if (desk) {
    canvas.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      const h = desk.hitTest(e.clientX, e.clientY);
      labels.hover(h ? h.info : null, e.clientX, e.clientY);
      canvas.style.cursor = h ? 'pointer' : '';
    });
    canvas.addEventListener('pointerleave', () => labels.hover(null));
    canvas.addEventListener('pointerdown', (e) => (downAt = { x: e.clientX, y: e.clientY }));
    canvas.addEventListener('pointerup', (e) => {
      if (!downAt || Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y) > 8) return;
      downAt = null;
      labels.hover(null);
      desk.click(e.clientX, e.clientY);
    });
  }
  addEventListener('pointermove', (e) => {
    state.ptr.x = e.clientX;
    state.ptr.y = e.clientY;
    if (desk && !desk.lightOn) {
      desk.pointer(e.clientX, e.clientY);
      torchOnBook(e.clientX, e.clientY);
    }
  });
  function torchOnBook(x, y) {
    const p = book.project?.(x, y);
    if (!p) return;
    const r = book.root.style;
    r.setProperty('--fx-r', (p.x - DIM.CW).toFixed(0) + 'px');
    r.setProperty('--fx-l', (p.x - (DIM.CW - DIM.PW)).toFixed(0) + 'px');
    r.setProperty('--fy', (p.y - DIM.TOP).toFixed(0) + 'px');
  }

  // the ring: the notebook disappears for a moment (shadow included)
  let vanishing = false;
  function vanish() {
    if (vanishing) return;
    vanishing = true;
    document.documentElement.classList.add('ring-on');
    book.proxies.visible = false;
    setTimeout(() => {
      document.documentElement.classList.remove('ring-on');
      book.proxies.visible = true;
      vanishing = false;
    }, 3400);
  }

  addEventListener('resize', () => stage.resize());

  /* ---------- frame loop ---------- */
  const clock = new THREE.Clock();
  const camPos = new THREE.Vector3();
  const camLook = new THREE.Vector3();
  const smoothPos = new THREE.Vector3();
  const smoothLook = new THREE.Vector3();
  const iPos = new THREE.Vector3();
  const iLook = new THREE.Vector3();
  const rPos = new THREE.Vector3();
  const rLook = new THREE.Vector3();
  const rCenter = new THREE.Vector3();
  const hintLocal = new THREE.Vector3();
  let first = true;

  function frame() {
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, clock.getDelta());
    const t = clock.elapsedTime;
    const now = performance.now();

    if (state.pick !== state.pickTarget) {
      const speed = reducedMotion ? 6 : 1.15;
      const d = Math.sign(state.pickTarget - state.pick) * dt * speed;
      state.pick = Math.abs(state.pickTarget - state.pick) <= Math.abs(d) ? state.pickTarget : state.pick + d;
    }
    const k = ease(state.pick);

    book.update(now);
    const openness = book.isOpen();
    // keep the visible part centred: the cover alone, or the whole spread
    book.object.position.x = (-DIM.CW / 2) * (1 - openness);

    introPose(iPos, iLook);
    readingPose(rPos, rLook, rCenter, openness);

    rig.position.lerpVectors(REST, rCenter, k);
    rig.position.y += Math.sin(k * Math.PI) * 140;
    let rollZ = 0;
    if (state.roll > 0) {
      state.roll = Math.max(0, state.roll - dt / 1.3);
      rollZ = state.roll > 0 ? ease(1 - state.roll) * Math.PI * 2 : 0;
    }
    rig.rotation.set(READ_TILT * k, REST_YAW * (1 - k), rollZ, 'YXZ');

    // pointer parallax: strong on the desk, gentle while reading
    state.ptr.sx += (state.ptr.x / stage.size.w - 0.5 - state.ptr.sx) * Math.min(1, dt * 2.5);
    state.ptr.sy += (state.ptr.y / stage.size.h - 0.5 - state.ptr.sy) * Math.min(1, dt * 2.5);
    const par = reducedMotion ? 0 : 1 - k * 0.85;

    camPos.lerpVectors(iPos, rPos, k);
    camLook.lerpVectors(iLook, rLook, k);
    camPos.x += state.ptr.sx * 320 * par;
    camPos.y -= state.ptr.sy * 160 * par;
    // glide between poses (focus changes, cover opening) instead of snapping
    const settled = state.pick === state.pickTarget;
    const a = first || !settled ? 1 : Math.min(1, dt * 5);
    smoothPos.lerp(camPos, a);
    smoothLook.lerp(camLook, a);
    camera.position.copy(smoothPos);
    camera.lookAt(smoothLook);

    desk?.update(dt, t);
    if (state.mode === 'intro' && state.pick === 0) {
      // the "pick me up" note sits just right of the cover
      hintLocal.set(DIM.CW + 120, 150, 30);
      book.object.localToWorld(hintLocal);
      labels.hint(true, hintLocal);
    }
    labels.update();
    stage.render();
    if (first) {
      first = false;
      book.emit('ready');
    }
  }

  hud.setMode('intro');
  hud.setSpread(0, book.N);
  setProgress(1);
  requestAnimationFrame(() => {
    frame();
    setTimeout(() => loader.classList.add('is-done'), 300);
    if (!desk) setTimeout(pickUp, 600);
  });

  // handy in the console
  window.__nb = { book, stage, desk, state, pickUp, putDown, rig, eggs };
}

boot().catch((e) => {
  console.error(e);
  loader.querySelector('.loader__title').textContent = 'The coffee machine broke.';
  loader.querySelector('.loader__sub').textContent = 'Something failed to load. Here is the plain version.';
  document.getElementById('plain').classList.add('is-open');
  setTimeout(() => loader.classList.add('is-done'), 1600);
});
