import '@fontsource/bona-nova/latin-400.css';
import '@fontsource/bona-nova/latin-400-italic.css';
import '@fontsource/bona-nova/latin-700.css';
import '@fontsource/bona-nova/latin-ext-400.css';
import '@fontsource/bona-nova/latin-ext-400-italic.css';
import '@fontsource/bona-nova/latin-ext-700.css';
import '@fontsource-variable/mona-sans/wdth.css';
import '@fontsource/jetbrains-mono/latin-500.css';
import '@fontsource/jetbrains-mono/latin-700.css';

import './styles/base.css';
import './styles/book.css';
import './styles/folds.css';
import './styles/pages.css';
import './styles/hud.css';

import * as THREE from 'three';
import { createStage } from './core/stage.js';
import { createQuality } from './core/quality.js';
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
// the ASCII boot screen (src/loader/ascii-loader.js) prints each step in its log
const setProgress = (p, label) => window.__loader?.step(p, label);
// hidden for good, not just transparent: its flicker would otherwise keep the browser drawing forever
const closeLoader = () => {
  window.__loader?.stop();
  loader.hidden = true;
};

const BOOK_SCALE = 1.3; // a big lab notebook, roughly 20 × 28 cm on a desk where 40 units = 1 cm

async function fontsReady() {
  const wanted = ['400 20px "Bona Nova"', '700 20px "Bona Nova"', 'italic 400 20px "Bona Nova"', '500 20px "Mona Sans Variable"', '500 20px "JetBrains Mono"'];
  await Promise.race([Promise.all(wanted.map((f) => document.fonts.load(f))), new Promise((r) => setTimeout(r, 2500))]);
}

async function boot() {
  const quality = createQuality({ reducedMotion });
  setProgress(0.15, 'load fonts (3 families, 0 regrets)');
  await fontsReady();
  cssTextures();
  setProgress(0.3, 'spin up WebGL + CSS3D');

  const stage = createStage({ canvas: document.getElementById('desk'), cssRoot: document.getElementById('css3d') });
  const { scene, camera } = stage;
  const audio = createAudio();
  const labels = createLabels(stage);
  const hud = createHud({ audio });
  const eggs = createEggs({ hud, audio });
  const termActions = {};
  const terminal = createTerminal({ audio, eggs, actions: termActions });

  /* ---------- the notebook ---------- */
  const bookCtx = { audio, eggs, hud, isZoomed: () => state.zoomTarget > 1 };
  setProgress(0.45, 'bind notebook: engrave pages, fold paper');
  const { leaves, backInside } = buildBook(bookCtx);
  const book = new Notebook({
    leaves,
    backInside,
    sfx: (name, arg) => audio.play(name, arg),
    onSpread: (s) => hud.setSpread(s, book.N),
  });
  bookCtx.book = book;
  quality.onChange = () => {
    book.quick = quality.quick;
    book.breathing = quality.paper;
  };
  quality.onChange();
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

  setProgress(0.6, 'arrange desk: mug, brass duck, 1 hamster');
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
        book.setBacking(!on);
        if (!on) requestAnimationFrame(() => torchOnBook(state.ptr.x, state.ptr.y));
      },
    },
  });
  termActions.gus = () => desk?.callGus();
  termActions.lights = () => desk?.setLight(!desk.lightOn);
  setProgress(0.85, 'calibrate camera + controls');

  /* ---------- poses ---------- */
  const REST = desk ? desk.restPosition.clone() : new THREE.Vector3(0, 0, 0);
  REST.y += DIM.BOARD * BOOK_SCALE; // the back board sits on the mat, not in it
  const REST_YAW = -0.1;
  const READ_TILT = 0.3;
  const state = { mode: 'intro', pick: 0, pickTarget: 0, focus: 1, roll: 0, reach: { l: 0, r: 0 }, look: { x: 0, z: 0 }, introD: 4000, zoom: 1, zoomTarget: 1, pan: { x: 0, y: 0 }, maxPan: { x: 0, y: 0 }, viewH: 1, ptr: { x: innerWidth / 2, y: innerHeight / 2 } };

  let redrawAll = true;
  const redraw = () => (redrawAll = true); // draw everything again on the next frame, whether it moved or not

  const AXIS_X = new THREE.Vector3(1, 0, 0);
  // one page at a time on phones and narrow windows, where a whole spread would shrink the text below ~10px
  const single = () => stage.size.aspect < 0.8 || stage.size.w < 900;

  function introPose(outPos, outTarget) {
    // frame the notebook and its neighbours, from a little in front of the desk
    const portrait = stage.size.aspect < 1;
    outTarget.set(portrait ? 0 : 60, 0, portrait ? -60 : -200);
    const vfov = (camera.fov * Math.PI) / 180;
    const hfov = 2 * Math.atan(Math.tan(vfov / 2) * stage.size.aspect);
    const wide = portrait ? 1450 : 3750;
    const tall = portrait ? 2300 : 2250;
    const D = Math.max(tall / 2 / Math.tan(vfov / 2), wide / 2 / Math.tan(hfov / 2));
    state.introD = D;
    outTarget.x += state.look.x;
    outTarget.z += state.look.z;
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
    // an unfolded leaflet reaches past the page: slide the view towards it
    const wideOpen = openness > 0.5 && !single();
    const flap = wideOpen ? Math.max(0, Math.max(state.reach.l, state.reach.r) - DIM.TAB) : 0;
    if (flap) fx += (state.reach.r - state.reach.l > 0 ? 1 : -1) * (flap / 2) * S;
    const ang = READ_TILT + 0.2;
    dirV.set(0, Math.cos(ang), Math.sin(ang));
    const vfov = (camera.fov * Math.PI) / 180;
    const hfov = 2 * Math.atan(Math.tan(vfov / 2) * stage.size.aspect);
    const wide = (single() ? DIM.CW + 70 : openness > 0.02 ? DIM.W + DIM.TAB * 2 + 76 + flap : DIM.CW + DIM.TAB * 2 + 160) * S;
    const tall = (DIM.CH + (single() ? 200 : 132)) * S;
    const D = Math.max(tall / 2 / Math.tan(vfov / 2), wide / 2 / Math.tan(hfov / 2));
    // zoom to read: move closer and let the view slide around the page without leaving it
    const z = state.zoom;
    state.viewH = (2 * (D / z) * Math.tan(vfov / 2)) / S;
    const viewW = state.viewH * stage.size.aspect;
    const pageW = single() || openness < 0.5 ? DIM.CW : DIM.W;
    const room = (k) => ({ x: Math.max(0, (pageW + 40 - viewW * k) / 2), y: Math.max(0, (DIM.CH + 60 - state.viewH * k) / 2) });
    // the pan is limited by the zoom we are heading for, and held inside what fits on the way there
    Object.assign(state.maxPan, room(z / state.zoomTarget));
    clampPan();
    const now = room(1);
    const px = Math.max(-now.x, Math.min(now.x, state.pan.x));
    const py = Math.max(-now.y, Math.min(now.y, state.pan.y));
    outTarget.copy(outCenter).add(tmpV.set(fx + px * S, 0, py * S).applyAxisAngle(AXIS_X, READ_TILT));
    outPos.copy(outTarget).addScaledVector(dirV, D / z);
  }

  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

  function clampPan() {
    const m = state.maxPan;
    state.pan.x = Math.max(-m.x, Math.min(m.x, state.pan.x));
    state.pan.y = Math.max(-m.y, Math.min(m.y, state.pan.y));
  }
  const zoomed = () => state.zoomTarget > 1;
  // where the pointer is on the open notebook, or nothing if it rests somewhere else
  function pointedAt() {
    const p = single() ? null : book.project?.(state.ptr.x, state.ptr.y);
    return p && p.x > 0 && p.x < DIM.W && p.y > 0 && p.y < DIM.CH ? p : null;
  }
  // at: a point on the book to bring closer (its page, at its height). Without one, start at the top left
  function setZoom(on, at) {
    if (on && state.mode !== 'reading') return;
    if (on === zoomed()) return;
    // phones: zoom until the text column fills the screen width (lines stay whole, scroll down to read);
    // wider screens: a generous 1.9x on the spread
    const unzoomedW = state.viewH * state.zoom * stage.size.aspect;
    state.zoomTarget = on ? (single() ? Math.min(2.4, Math.max(1.2, unzoomedW / 540)) : 1.9) : 1;
    state.pan.x = on && !single() ? (at && at.x > DIM.CW ? 1e4 : -1e4) : 0;
    state.pan.y = on ? (at ? at.y - DIM.CH / 2 : -1e4) : 0;
    book.locked = on || state.mode !== 'reading'; // while zoomed, drags move the view instead of turning pages
    hud.setZoom(on);
    audio.play(on ? 'whoosh' : 'slide');
  }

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
    setZoom(false);
    state.look.x = state.look.z = 0;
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
    if (single() && book.current > 0) {
      // phones show one page at a time: left page, right page, then turn
      if (dir > 0 && state.focus < 0) {
        state.focus = 1;
        state.pan.x = 0;
        state.pan.y = -1e4;
        audio.play('slide');
        return;
      }
      if (dir < 0 && state.focus > 0) {
        state.focus = -1;
        state.pan.x = 0;
        state.pan.y = -1e4;
        audio.play('slide');
        return;
      }
    }
    if (dir > 0) {
      if (book.current < book.N) book.next();
    } else if (book.current > 0) book.prev();
    else putDown();
  }
  // zoomed in, at the end of what is visible: the right-hand page comes next, then the page turns
  function readOn(dir) {
    const m = state.maxPan;
    if (state.mode === 'reading' && !single() && book.isOpen() > 0.5 && m.x > 0) {
      const onRight = state.pan.x > 0;
      if (dir > 0 && !onRight) {
        state.pan.x = m.x;
        state.pan.y = -m.y;
        audio.play('slide');
        return;
      }
      if (dir < 0 && onRight) {
        state.pan.x = -m.x;
        state.pan.y = m.y;
        audio.play('slide');
        return;
      }
    }
    step(dir);
    // going forwards arrive at the top of the next page, going back at the bottom of the previous one
    state.pan.x = single() ? 0 : dir > 0 ? -1e4 : 1e4;
    state.pan.y = dir > 0 ? -1e4 : 1e4;
  }
  const advance = (dir) => (zoomed() ? readOn(dir) : step(dir));

  let lastSpread = 0;
  book.on((type, d) => {
    if (type === 'spread') {
      // one page at a time: arriving forwards (or jumping via a tab) shows the left page first,
      // stepping back shows the right one
      state.focus = d === 0 ? 1 : d === lastSpread - 1 ? 1 : -1;
      state.pan.x = 0;
      state.pan.y = -1e4;
      lastSpread = d;
      if (d === book.N) eggs.find('end');
    }
    if (type === 'fold' && d.reach) {
      if (d.reach < 0) state.reach.l = d.open ? -d.reach : 0;
      else state.reach.r = d.open ? d.reach : 0;
    }
  });

  hud.onNav((what, arg) => {
    if (what === 'next') advance(1);
    else if (what === 'go') book.go(arg);
    else if (what === 'prev') advance(-1);
    else if (what === 'down') putDown();
    else if (what === 'zoom') setZoom(!zoomed());
    else if (what === 'up') pickUp();
    else if (what === 'light') desk?.setLight(!desk.lightOn);
    else if (what === 'eggs') {
      pickUp();
      book.go(book.N);
      state.focus = 1; // the checklist is on the right-hand page
    } else if (what === 'home') {
      if (state.mode === 'reading' && book.current > 0) book.go(0);
      else putDown();
    }
  });

  const blocked = () =>
    terminal.isOpen() || document.querySelector('.modal.is-open') || document.getElementById('plain').classList.contains('is-open');
  let wheelAcc = 0;
  let wheelLock = 0;
  let lastWheel = 0;
  let wheelAtEnd = false;
  let wheelSpent = false;
  addEventListener(
    'wheel',
    (e) => {
      if (blocked()) return;
      e.preventDefault();
      const now = performance.now();
      // some browsers report lines or pages instead of pixels
      const unit = e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? stage.size.h : 1;
      const dx = e.deltaX * unit;
      const dy = e.deltaY * unit;
      if (zoomed() && state.mode === 'reading') {
        // zoomed in, the wheel scrolls the page. At the end of a page, stop, then scroll again to move on:
        // only a gesture that starts at the end may carry on, so one long fling never skips a page.
        if (now - lastWheel > 220) {
          const m = state.maxPan.y;
          wheelAtEnd = dy > 0 ? state.pan.y >= m - 1 : dy < 0 ? state.pan.y <= 1 - m : false;
          wheelAcc = 0;
          wheelSpent = false;
        }
        lastWheel = now;
        if (wheelSpent) return; // the rest of the gesture that moved on must not scroll the new page
        const u = state.viewH / stage.size.h;
        state.pan.x += dx * u;
        state.pan.y += dy * u;
        clampPan();
        if (wheelAtEnd && dy) {
          wheelAcc += dy;
          if (Math.abs(wheelAcc) > 150) {
            wheelAtEnd = false;
            wheelSpent = true;
            wheelAcc = 0;
            readOn(Math.sign(dy));
          }
        }
        return;
      }
      if (now < wheelLock) return;
      wheelAcc += Math.abs(dy) >= Math.abs(dx) ? dy : dx;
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
      advance(1);
    } else if (k === 'ArrowLeft' || k === 'PageUp') {
      e.preventDefault();
      advance(-1);
    } else if (k === 'Home') {
      pickUp();
      book.go(0);
    } else if (k === 'End') {
      pickUp();
      book.go(book.N);
    } else if ((k === 'ArrowDown' || k === 'ArrowUp') && zoomed()) {
      e.preventDefault();
      state.pan.y += (k === 'ArrowDown' ? 1 : -1) * 140;
      clampPan();
    } else if (k === 'z' || k === 'Z') setZoom(!zoomed(), pointedAt());
    else if (k === 'Escape') {
      if (book.closeFolds()) return; // Escape folds paper back first, then zooms out, then puts the book down
      if (zoomed()) setZoom(false);
      else putDown();
    }
  });

  // while zoomed, dragging anywhere (except on things you can use) slides the view around the page
  let panDrag = null;
  addEventListener('pointerdown', (e) => {
    if (!zoomed() || e.button !== 0 || blocked()) return;
    if (e.target.closest?.('#hud, a, button, input, label, select, textarea, [data-ui], .fold, .tab')) return;
    panDrag = { id: e.pointerId, x: e.clientX, y: e.clientY };
  });
  addEventListener('pointermove', (e) => {
    if (!panDrag || e.pointerId !== panDrag.id) return;
    const u = state.viewH / stage.size.h;
    state.pan.x -= (e.clientX - panDrag.x) * u;
    state.pan.y -= (e.clientY - panDrag.y) * u;
    clampPan();
    panDrag.x = e.clientX;
    panDrag.y = e.clientY;
  });
  const endPan = (e) => panDrag && e.pointerId === panDrag.id && (panDrag = null);
  addEventListener('pointerup', endPan);
  addEventListener('pointercancel', endPan);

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
    canvas.addEventListener('pointerdown', (e) => {
      downAt = { x: e.clientX, y: e.clientY };
      // on the desk (not reading), dragging looks around: phones only see part of it at once
      if (state.mode === 'intro' && e.button === 0) look = { id: e.pointerId, x: e.clientX, y: e.clientY, lx: state.look.x, lz: state.look.z };
    });
    canvas.addEventListener('pointerup', (e) => {
      if (!downAt || Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y) > 8) return;
      downAt = null;
      labels.hover(null);
      desk.click(e.clientX, e.clientY);
    });
  }
  let look = null;
  addEventListener('pointermove', (e) => {
    if (look && e.pointerId === look.id && state.mode === 'intro') {
      const wpp = (2 * state.introD * Math.tan((camera.fov * Math.PI) / 360)) / stage.size.h;
      const portrait = stage.size.aspect < 1;
      const LX = portrait ? 1500 : 700;
      const LZ = portrait ? 1000 : 450;
      state.look.x = Math.max(-LX, Math.min(LX, look.lx - (e.clientX - look.x) * wpp));
      state.look.z = Math.max(-LZ, Math.min(LZ, look.lz - (e.clientY - look.y) * wpp * 1.25));
    }
  });
  const endLook = (e) => look && e.pointerId === look.id && (look = null);
  addEventListener('pointerup', endLook);
  addEventListener('pointercancel', endLook);
  addEventListener('pointermove', (e) => {
    state.ptr.x = e.clientX;
    state.ptr.y = e.clientY;
    if (desk && !desk.lightOn) {
      desk.pointer(e.clientX, e.clientY);
      torchOnBook(e.clientX, e.clientY);
    }
  });
  const cssLayer = document.getElementById('css3d');
  const inks = [...book.root.querySelectorAll('.uv')].map((el) => ({ el, x0: el.closest('.face--back') ? DIM.CW - DIM.PW : DIM.CW }));
  function torchOnBook(x, y) {
    if (!desk || desk.lightOn) return; // nothing to aim while the lamp is on
    cssLayer.style.setProperty('--torch-x', x.toFixed(0) + 'px');
    cssLayer.style.setProperty('--torch-y', y.toFixed(0) + 'px');
    const p = book.project?.(x, y);
    if (!p) return;
    for (const { el, x0 } of inks) {
      el.style.setProperty('--fx', (p.x - x0).toFixed(0) + 'px');
      el.style.setProperty('--fy', (p.y - DIM.TOP).toFixed(0) + 'px');
    }
  }

  // the ring: the notebook disappears for a moment (shadow included)
  let vanishing = false;
  function vanish() {
    if (vanishing) return;
    vanishing = true;
    document.documentElement.classList.add('ring-on');
    book.proxies.visible = false;
    redraw();
    setTimeout(() => {
      document.documentElement.classList.remove('ring-on');
      book.proxies.visible = true;
      redraw();
      vanishing = false;
    }, 3400);
  }

  const fit = () => {
    stage.resize();
    book.root.classList.toggle('is-single', single());
    redraw();
  };
  addEventListener('resize', fit);
  fit();

  /* ---------- drawing ---------- */
  // Nothing is drawn unless it changed. The notebook follows the camera; the desk is the expensive one, so it is
  // also drawn softer while it moves, and only as often as this computer can take (quality.js).
  const drawn = { k: 0, openness: 0, roll: 0 }; // where the notebook is on screen
  let deskDue = true; // the desk on screen is out of date
  let shadowsDue = true;
  let movedAt = 0;
  let deskAt = 0;
  let timeAgainAt = Infinity;
  const timeDesk = () => quality.measure(stage.timeDesk, stage.sharpest, stage.software);

  /* pose: where the notebook should be. turning: a page is moving. change: what the desk reports (desk.update) */
  function draw(now, pose, turning, change) {
    const carried = pose.k !== drawn.k || pose.openness !== drawn.openness || pose.roll !== drawn.roll;
    const moved = carried || stage.viewMoved();
    if (moved || redrawAll) {
      Object.assign(drawn, pose);
      stage.drawBook();
      labels.follow();
      deskDue = true;
    }
    labels.update(now);
    if (change) deskDue = true;
    if (carried || redrawAll || change > 1 || (turning && quality.turns !== 'skip')) shadowsDue = true;
    if (moved || turning || change > 1) movedAt = now;
    const calm = now - movedAt > 150;
    if (calm && now > timeAgainAt) {
      timeAgainAt = Infinity;
      timeDesk();
      deskDue = true;
    }
    if (desk && isDue(now, moved, change, calm)) {
      stage.setRatio(calm ? quality.resting : quality.moving);
      if (shadowsDue) desk.refreshShadows();
      stage.drawDesk();
      deskDue = shadowsDue = false;
      deskAt = now;
    }
    redrawAll = false;
    return moved || turning;
  }

  function isDue(now, moved, change, calm) {
    if (redrawAll) return true;
    if (calm) return deskDue || shadowsDue || !stage.isAt(quality.resting);
    // too slow for moving pictures: wait for calm, except that something you clicked still answers, a few frames a second
    if (quality.still) return !moved && change > 1 && now - deskAt > 400;
    if (zoomed() && state.zoom === state.zoomTarget && now - deskAt < quality.covered) return false;
    return deskDue || (shadowsDue && quality.turns === 'live');
  }

  // a browser may drop what a canvas shows while its tab is hidden
  document.addEventListener('visibilitychange', redraw);
  canvas?.addEventListener('webglcontextrestored', redraw);

  /* ---------- frame loop ---------- */
  const clock = new THREE.Timer();
  clock.connect(document); // no giant time step after the tab was hidden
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
  const ptr = new THREE.Vector2(); // the pointer, eased
  const ptrTo = new THREE.Vector2();
  const foil = { x: '', y: '', els: [...book.root.querySelectorAll('.holo, .holo i, .cv__ros, .cv__title, .cv__sub, .cv__name')] };
  let first = true;

  // Ease towards a target and arrive. Easing alone creeps on for seconds, and the desk stays soft while the view moves.
  const CREEP = 40; // the slowest speed, in world units a second: about a quarter of a pixel per frame
  function glide(v, to, a, least) {
    const left = v.distanceTo(to);
    v.lerp(to, left <= least ? 1 : Math.min(1, Math.max(a, least / left)));
  }

  function frame(ts) {
    requestAnimationFrame(frame);
    clock.update();
    const dt = Math.min(0.05, clock.getDelta());
    const t = clock.getElapsed();
    const now = performance.now();

    if (state.zoom !== state.zoomTarget) {
      state.zoom += (state.zoomTarget - state.zoom) * Math.min(1, dt * (quality.quick ? 30 : 5));
      if (Math.abs(state.zoomTarget - state.zoom) < 0.002) state.zoom = state.zoomTarget;
    }
    if (state.pick !== state.pickTarget) {
      const speed = quality.quick ? 6 : 1.15;
      const d = Math.sign(state.pickTarget - state.pick) * dt * speed;
      state.pick = Math.abs(state.pickTarget - state.pick) <= Math.abs(d) ? state.pickTarget : state.pick + d;
    }
    const k = ease(state.pick);

    const turning = book.update(now);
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

    // pointer parallax: strong on the desk, gentle (or none) while reading
    glide(ptr, ptrTo.set(state.ptr.x / stage.size.w - 0.5, state.ptr.y / stage.size.h - 0.5), dt * 2.5, (dt * CREEP) / 320);
    const [parDesk, parRead] = quality.parallax;
    const par = parDesk + (parRead - parDesk) * k;
    const hx = (ptr.x + 0.5).toFixed(2);
    const hy = (ptr.y + 0.5).toFixed(2);
    if (hx !== foil.x || hy !== foil.y) {
      foil.x = hx;
      foil.y = hy;
      for (const el of foil.els) {
        el.style.setProperty('--hx', hx);
        el.style.setProperty('--hy', hy);
      }
    }

    camPos.lerpVectors(iPos, rPos, k);
    camLook.lerpVectors(iLook, rLook, k);
    camPos.x += ptr.x * 320 * par;
    camPos.y -= ptr.y * 160 * par;
    // glide between poses (focus changes, cover opening) instead of snapping
    const settled = state.pick === state.pickTarget;
    const a = first || !settled ? 1 : dt * (quality.quick ? 30 : 5);
    glide(smoothPos, camPos, a, dt * CREEP);
    glide(smoothLook, camLook, a, dt * CREEP);
    camera.position.copy(smoothPos);
    camera.lookAt(smoothLook);

    const change = desk ? desk.update(dt, t, quality.ambient[k > 0.5 ? 1 : 0]) : 0;
    if (state.mode === 'intro' && state.pick === 0) {
      // the "pick me up" note sits on the empty part of the pad, just left of the cover
      hintLocal.set(-46, -70, 0);
      book.object.localToWorld(hintLocal);
      labels.hint(true, hintLocal);
    }
    const moving = draw(now, { k, openness, roll: rollZ }, turning, change);
    if (!first) quality.watch(ts, moving, deskAt === now);
    if (first) {
      first = false;
      book.emit('ready');
    }
  }

  hud.setMode('intro');
  hud.setSpread(0, book.N);
  // compile every shader before the first frame, in parallel where the browser allows it,
  // so the desk doesn't stall on its first render
  if (stage.gl) {
    setProgress(0.92, 'compile shaders');
    try {
      await Promise.race([stage.gl.compileAsync(scene, camera), new Promise((r) => setTimeout(r, 5000))]);
    } catch {
      /* the first frame will compile them instead */
    }
  }
  setProgress(0.97, 'render the first frame');
  requestAnimationFrame((ts) => {
    frame(ts);
    if (stage.gl) {
      timeDesk();
      if (!stage.software) timeAgainAt = performance.now() + 2600; // the loader has gone by then
      redraw();
    }
    window.__loader?.done();
    // a beat for "all systems nominal" while the knot dissolves, then fade
    setTimeout(() => loader.classList.add('is-done'), 600);
    setTimeout(closeLoader, 1600);
    if (!desk) setTimeout(pickUp, 600);
    // touch screens see a slice of the desk: say once that it can be dragged
    else if (matchMedia('(pointer: coarse)').matches && !sessionStorage.getItem('nb-look-tip')) {
      setTimeout(() => {
        if (state.mode !== 'intro') return;
        sessionStorage.setItem('nb-look-tip', '1');
        hud.toast('Drag the desk', 'There is more desk than screen, and things are hiding.', { ms: 5200, egg: false });
      }, 2600);
    }
  });

  // handy in the console
  window.__nb = { book, stage, desk, state, pickUp, putDown, rig, eggs, quality };
}

boot().catch((e) => {
  console.error(e);
  window.__plainInstead('coffee machine broke. plain version'); // in index.html
});
