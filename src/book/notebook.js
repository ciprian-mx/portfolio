import * as THREE from 'three';
import { CSS3DObject } from 'three/examples/jsm/renderers/CSS3DRenderer.js';

/*
  The notebook is real DOM placed in the 3D scene with CSS3DRenderer, so every page is crisp,
  selectable-by-screen-readers HTML. Each sheet ("leaf") hinges on the spine and turns with a
  CSS rotateY. Invisible WebGL planes mirror the leaves so the book casts real shadows on the desk.

  Book space (CSS px, y down):
     x = 0 ............ CW (spine) ............ 2CW
     left half: turned leaves          right half: unturned leaves + static back cover
*/

export const DIM = {
  PW: 600, // paper page width
  PH: 840, // paper page height
  CW: 620, // cover board width
  CH: 868, // cover board height
  DZ: 2.6, // thickness of one paper leaf
  BOARD: 7, // cover board thickness
  TAB: 46, // bookmark tab width
};
DIM.W = DIM.CW * 2;
DIM.H = DIM.CH;
DIM.TOP = (DIM.CH - DIM.PH) / 2;

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeOut = (t) => 1 - Math.pow(1 - t, 3);
const RAD = Math.PI / 180;

const INTERACTIVE = 'a, button, input, select, textarea, label, [data-ui], .no-turn, .flap, .tab';

export class Notebook {
  /**
   * @param {object} o
   * @param {Array} o.leaves  [{ kind:'cover'|'paper', front:Face, back:Face, tab?:{label,color,y,ink} }]
   * @param {Face} o.backInside  the static right page glued inside the back cover
   * Face = { cls, html, pops?, flap?, mount?(el, book) }
   */
  constructor({ leaves, backInside, sfx = () => {}, onSpread = () => {}, reducedMotion = false }) {
    this.N = leaves.length;
    this.specs = leaves;
    this.angle = new Float32Array(this.N);
    this.anim = new Array(this.N).fill(null);
    this.current = 0; // number of turned leaves = index of the visible spread
    this.sfx = sfx;
    this.onSpread = onSpread;
    this.reducedMotion = reducedMotion;
    this.dirty = true;
    this.listeners = new Set();

    this.root = document.createElement('div');
    this.root.className = 'book';
    this.root.style.width = DIM.W + 'px';
    this.root.style.height = DIM.H + 'px';
    this.root.setAttribute('role', 'region');
    this.root.setAttribute('aria-label', 'Lab notebook of Ciprian-Minodor Mitoceanu');

    this.buildBlock();
    this.buildBack(backInside);
    this.leafEls = leaves.map((spec, i) => this.buildLeaf(spec, i));
    this.mountAll(leaves, backInside);

    this.object = new CSS3DObject(this.root);
    this.buildProxies();
    this.bindPointer();
    this.apply();
  }

  /* ---------- DOM ---------- */

  face(spec, side, i) {
    const el = document.createElement('section');
    el.className = `face face--${side} page ${spec.cls || ''}`;
    el.dataset.face = `${i}${side[0]}`;
    el.innerHTML = `<div class="page__in">${spec.html || ''}</div><i class="page__shade"></i><i class="page__cast"></i>`;
    return el;
  }

  popLayer(spec, side) {
    if (!spec.pops && !spec.flap) return null;
    const el = document.createElement('div');
    el.className = `pops pops--${side}`;
    el.innerHTML = spec.pops || '';
    if (spec.flap) el.appendChild(this.buildFlap(spec.flap, side));
    return el;
  }

  buildFlap(f, side) {
    const el = document.createElement('div');
    el.className = `flap flap--${side} ${f.cls || ''}`;
    el.style.top = f.y + 'px';
    el.style.width = f.w + 'px';
    el.style.height = f.h + 'px';
    el.innerHTML = `
      <div class="flap__in">${f.inside}</div>
      <button class="flap__out" type="button" aria-expanded="false">${f.outside}</button>`;
    el.dataset.open = '0';
    const toggle = (open) => {
      const isOpen = open ?? el.dataset.open !== '1';
      el.dataset.open = isOpen ? '1' : '0';
      el.querySelector('.flap__out').setAttribute('aria-expanded', String(isOpen));
      this.sfx(isOpen ? 'unfold' : 'fold');
      this.emit('flap', { open: isOpen, el });
    };
    el.querySelector('.flap__out').addEventListener('click', (e) => (e.stopPropagation(), toggle(true)));
    el.querySelector('.flap__in').addEventListener('click', (e) => {
      if (e.target.closest('a, button:not(.flap__close), [data-ui]')) return;
      e.stopPropagation();
      toggle(false);
    });
    el._toggle = toggle;
    return el;
  }

  buildLeaf(spec, i) {
    const cover = spec.kind === 'cover';
    const leaf = document.createElement('div');
    leaf.className = `leaf leaf--${cover ? 'cover' : 'paper'}`;
    leaf.dataset.i = i;
    const w = cover ? DIM.CW : DIM.PW;
    const h = cover ? DIM.CH : DIM.PH;
    Object.assign(leaf.style, { left: DIM.CW + 'px', top: (cover ? 0 : DIM.TOP) + 'px', width: w + 'px', height: h + 'px' });

    const front = this.face(spec.front, 'front', i);
    const back = this.face(spec.back, 'back', i);
    leaf.append(front, back);
    const popsF = this.popLayer(spec.front, 'front');
    const popsB = this.popLayer(spec.back, 'back');
    if (popsF) leaf.append(popsF);
    if (popsB) leaf.append(popsB);

    if (cover) {
      // the board's fore-edge, so the closed cover has visible thickness
      const edge = document.createElement('i');
      edge.className = 'leaf__edge';
      leaf.append(edge);
    }

    const tab = spec.tab ? this.buildTab(spec.tab, i) : null;
    if (tab) leaf.append(tab);
    this.root.append(leaf);
    return { leaf, front, back, popsF, popsB, tab, cover, peekF: !!spec.front.peek };
  }

  buildTab(t, target) {
    const tab = document.createElement('button');
    tab.type = 'button';
    tab.className = 'tab';
    tab.style.top = t.y + 'px';
    tab.style.setProperty('--tab', t.color);
    tab.style.setProperty('--tab-ink', t.ink || '#1b1a17');
    tab.setAttribute('aria-label', `Go to ${t.label}`);
    tab.innerHTML = `<span class="tab__f">${t.label}</span><span class="tab__b">${t.label}</span>`;
    tab.addEventListener('click', (e) => {
      e.stopPropagation();
      this.sfx('tab');
      this.emit('tab', { leaf: target, label: t.label });
      this.go(target);
    });
    return tab;
  }

  buildBack(spec) {
    // static back cover: the board and the last right-hand page glued onto it
    const board = document.createElement('div');
    board.className = 'backboard';
    Object.assign(board.style, { left: DIM.CW + 'px', top: '0px', width: DIM.CW + 'px', height: DIM.CH + 'px' });
    const page = this.face(spec, 'front', 'B');
    page.classList.add('face--static');
    Object.assign(page.style, { left: '0px', top: DIM.TOP + 'px', width: DIM.PW + 'px', height: DIM.PH + 'px' });
    board.append(page);
    const pops = this.popLayer(spec, 'front');
    if (pops) {
      Object.assign(pops.style, { left: '0px', top: DIM.TOP + 'px', width: DIM.PW + 'px', height: DIM.PH + 'px', right: 'auto', bottom: 'auto' });
      board.append(pops);
    }
    if (spec.tab) {
      // the last section's bookmark is glued to the back cover, lined up with the paper tabs
      const tab = this.buildTab(spec.tab, this.N);
      tab.style.left = DIM.PW - 6 + 'px';
      tab.style.top = DIM.TOP + spec.tab.y + 'px';
      board.append(tab);
    }
    this.root.append(board);
    this.back = { board, page, pops };
  }

  buildBlock() {
    // page-block edges facing the reader + the spine; their size follows the stacks
    const mk = (cls) => {
      const e = document.createElement('i');
      e.className = `block ${cls}`;
      this.root.append(e);
      return e;
    };
    this.block = {
      rNear: mk('block--near block--r'),
      lNear: mk('block--near block--l'),
      rFore: mk('block--fore block--r'),
      lFore: mk('block--fore block--l'),
      spine: mk('block--spine'),
    };
  }

  mountAll(leaves, backInside) {
    leaves.forEach((spec, i) => {
      const L = this.leafEls[i];
      spec.front.mount?.(L.front, this, L.popsF);
      spec.back.mount?.(L.back, this, L.popsB);
    });
    backInside.mount?.(this.back.page, this, this.back.pops);
  }

  /* ---------- WebGL shadow stand-ins ---------- */

  buildProxies() {
    const mat = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: THREE.DoubleSide });
    mat.shadowSide = THREE.DoubleSide;
    this.proxies = new THREE.Group();
    this.proxyLeaves = this.specs.map((spec) => {
      const cover = spec.kind === 'cover';
      const w = cover ? DIM.CW : DIM.PW;
      const h = cover ? DIM.CH : DIM.PH;
      const pivot = new THREE.Group();
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
      m.position.x = w / 2;
      m.castShadow = true;
      pivot.add(m);
      this.proxies.add(pivot);
      return pivot;
    });
    const back = new THREE.Mesh(new THREE.BoxGeometry(DIM.CW, DIM.CH, DIM.BOARD), mat);
    back.position.set(DIM.CW / 2, 0, -DIM.BOARD / 2);
    back.castShadow = true;
    this.proxies.add(back);
    this.object.add(this.proxies);
  }

  /* ---------- layout ---------- */

  zRight(i) {
    return i === 0 ? (this.N - 1) * DIM.DZ + DIM.BOARD : (this.N - i) * DIM.DZ;
  }
  zLeft(i) {
    return i * DIM.DZ;
  }

  apply() {
    const N = this.N;
    const A = this.angle;
    let turned = 0;
    for (let i = 0; i < N; i++) if (A[i] >= 90) turned++;

    for (let i = 0; i < N; i++) {
      const a = A[i];
      const t = a / 180;
      const z = this.zRight(i) + (this.zLeft(i) - this.zRight(i)) * t + Math.sin(a * RAD) * 6;
      const L = this.leafEls[i];
      L.leaf.style.transform = `translateZ(${z.toFixed(2)}px) rotateY(${(-a).toFixed(3)}deg)`;
      L.leaf.style.setProperty('--shade', (Math.sin(a * RAD) * 0.32).toFixed(3));
      L.leaf.classList.toggle('is-moving', a > 0.05 && a < 179.95);

      // visibility: hide faces that are completely covered by a flat leaf
      let coveredR = false;
      for (let j = 0; j < i; j++) if (A[j] <= 0.01) { coveredR = true; break; }
      let coveredL = false;
      for (let j = i + 1; j < N; j++) if (A[j] >= 179.99) { coveredL = true; break; }
      const fVis = a < 179.99 && !coveredR;
      const bVis = a > 0.01 && !coveredL;
      setVis(L.front, fVis);
      setVis(L.back, bVis);
      // "peek" layers hold things tucked into the book that stick out past the cover
      if (L.popsF) setVis(L.popsF, fVis || (L.peekF && a < 90));
      if (L.popsB) setVis(L.popsB, bVis);

      // shadow cast by turning leaves onto the pages beneath them
      let castR = 0;
      for (let j = 0; j < i; j++) castR = Math.max(castR, shadowR(A[j]));
      let castL = 0;
      for (let j = i + 1; j < N; j++) castL = Math.max(castL, shadowL(A[j]));
      L.front.style.setProperty('--cast', castR.toFixed(3));
      L.back.style.setProperty('--cast', castL.toFixed(3));

      // pop-ups stand when their spread is open
      const standF = Math.min(i === 0 ? 1 : A[i - 1] / 180, 1 - t);
      const standB = Math.min(t, i === N - 1 ? 1 : 1 - A[i + 1] / 180);
      if (L.popsF) L.popsF.style.setProperty('--pop', easeOut(clamp(standF, 0, 1)).toFixed(3));
      if (L.popsB) L.popsB.style.setProperty('--pop', easeOut(clamp(standB, 0, 1)).toFixed(3));

      // shadow proxy
      const p = this.proxyLeaves[i];
      p.position.set(0, 0, z);
      p.rotation.y = -a * RAD;
    }

    // back cover page
    let castB = 0;
    for (let j = 0; j < N; j++) castB = Math.max(castB, shadowR(A[j]));
    const backVis = A[N - 1] > 0.01 && Array.from(A).every((a) => a > 0.01);
    setVis(this.back.page, backVis);
    this.back.page.style.setProperty('--cast', castB.toFixed(3));
    if (this.back.pops) {
      setVis(this.back.pops, backVis);
      this.back.pops.style.setProperty('--pop', easeOut(A[N - 1] / 180).toFixed(3));
    }

    // block edges
    const coverOnRight = A[0] < 90;
    const rLeaves = N - turned - (coverOnRight ? 1 : 0);
    const rTop = rLeaves * DIM.DZ + (coverOnRight ? DIM.BOARD : 0);
    const lLeaves = turned - (coverOnRight ? 0 : 1);
    const lTop = Math.max(0, lLeaves) * DIM.DZ;
    this.setBlock(this.block.rNear, 'near', 'r', rTop, coverOnRight);
    this.setBlock(this.block.rFore, 'fore', 'r', rTop, coverOnRight);
    this.setBlock(this.block.lNear, 'near', 'l', coverOnRight ? -1 : lTop, false);
    this.setBlock(this.block.lFore, 'fore', 'l', coverOnRight ? -1 : lTop, false);
    // spine: visible while the book is closed
    const sp = this.block.spine;
    sp.style.setProperty('--h', rTop + DIM.BOARD + 'px');
    sp.style.transform = `translateZ(${rTop.toFixed(2)}px) rotateY(-90deg)`;
    sp.style.opacity = A[0] < 2 ? '1' : '0';

    this.dirty = false;
  }

  setBlock(el, kind, side, top, coverOnTop) {
    if (top < 0) {
      el.style.opacity = '0';
      return;
    }
    el.style.opacity = '1';
    const h = top + DIM.BOARD; // from the underside of the board to the top sheet
    el.style.setProperty('--h', h + 'px');
    el.style.setProperty('--board', DIM.BOARD + 'px');
    el.style.setProperty('--top-board', coverOnTop ? DIM.BOARD + 'px' : '0px');
    // each strip hangs from the top sheet down to the underside of the board
    if (kind === 'near') el.style.transform = `translateZ(${top.toFixed(2)}px) rotateX(-90deg)`;
    else el.style.transform = `translateZ(${top.toFixed(2)}px) rotateY(${side === 'r' ? 90 : -90}deg)`;
  }

  /* ---------- turning ---------- */

  busy() {
    return this.anim.some(Boolean) || !!this.drag;
  }

  isOpen() {
    return this.angle[0] / 180;
  }

  next() {
    this.go(this.current + 1);
  }
  prev() {
    this.go(this.current - 1);
  }

  go(target, opts = {}) {
    target = clamp(Math.round(target), 0, this.N);
    if (target === this.current) return false;
    const count = Math.abs(target - this.current);
    const stagger = count > 1 ? Math.min(120, 700 / count) : 0;
    let k = 0;
    if (target > this.current) {
      for (let i = this.current; i < target; i++) this.animateLeaf(i, 180, k++ * stagger, count > 1 || opts.quick);
    } else {
      for (let i = this.current - 1; i >= target; i--) this.animateLeaf(i, 0, k++ * stagger, count > 1 || opts.quick);
    }
    this.current = target;
    this.onSpread(target);
    this.emit('spread', target);
    return true;
  }

  animateLeaf(i, to, delay = 0, quick = false) {
    const from = this.angle[i];
    if (Math.abs(to - from) < 0.01) return;
    const dist = Math.abs(to - from) / 180;
    let dur = (quick ? 560 : 980) * (0.45 + 0.55 * dist);
    if (this.reducedMotion) dur = 220;
    this.anim[i] = { from, to, t0: performance.now() + delay, dur, started: false };
    this.foldFlaps(i);
  }

  foldFlaps(i) {
    const L = this.leafEls[i];
    for (const layer of [L.popsF, L.popsB]) {
      layer?.querySelectorAll('.flap[data-open="1"]').forEach((f) => f._toggle(false));
    }
  }

  update(now) {
    let moving = !!this.drag;
    for (let i = 0; i < this.N; i++) {
      const a = this.anim[i];
      if (!a) continue;
      moving = true;
      if (now < a.t0) continue;
      if (!a.started) {
        a.started = true;
        this.sfx('flip', i);
      }
      const t = clamp((now - a.t0) / a.dur, 0, 1);
      this.angle[i] = a.from + (a.to - a.from) * (a.release ? easeOut(t) : easeInOut(t));
      if (t >= 1) {
        this.angle[i] = a.to;
        this.anim[i] = null;
      }
    }
    if (moving || this.dirty) this.apply();
    return moving;
  }

  /* ---------- pointer: drag a page, or click its outer edge ---------- */

  setProjector(fn) {
    // fn(clientX, clientY) -> {x, y} in book space, or null
    this.project = fn;
  }

  bindPointer() {
    const r = this.root;
    r.addEventListener('pointerdown', (e) => this.onDown(e));
    r.addEventListener('pointermove', (e) => this.onMove(e));
    r.addEventListener('pointerup', (e) => this.onUp(e));
    r.addEventListener('pointercancel', (e) => this.onUp(e, true));
    r.addEventListener('lostpointercapture', (e) => this.drag && this.onUp(e, true));
  }

  onDown(e) {
    if (e.button !== 0 || !this.project || this.locked) return;
    if (e.target.closest(INTERACTIVE)) return;
    const p = this.project(e.clientX, e.clientY);
    if (!p) return;
    this.press = { id: e.pointerId, x0: e.clientX, y0: e.clientY, side: p.x >= DIM.CW ? 'r' : 'l', p0: p, moved: false };
  }

  onMove(e) {
    const pr = this.press;
    if (!pr || e.pointerId !== pr.id) {
      this.hover(e);
      return;
    }
    if (!pr.moved) {
      const dx = e.clientX - pr.x0;
      const dy = e.clientY - pr.y0;
      if (Math.hypot(dx, dy) < 7) return;
      pr.moved = true;
      const leaf = pr.side === 'r' ? this.current : this.current - 1;
      if (leaf < 0 || leaf >= this.N || this.anim[leaf] || Math.abs(dy) > Math.abs(dx) * 1.6) {
        this.press = null;
        return;
      }
      this.drag = { leaf, side: pr.side, hist: [] };
      this.foldFlaps(leaf);
      this.root.setPointerCapture?.(e.pointerId);
      this.root.classList.add('is-dragging');
      this.sfx('grab');
      this.emit('drag', leaf);
    }
    if (this.drag) {
      const p = this.project(e.clientX, e.clientY);
      if (!p) return;
      const u = clamp((p.x - DIM.CW) / DIM.PW, -1, 1);
      const a = Math.acos(u) / RAD;
      this.angle[this.drag.leaf] = clamp(a, 0, 180);
      const h = this.drag.hist;
      h.push({ t: performance.now(), a });
      if (h.length > 6) h.shift();
      this.dirty = true;
    }
  }

  onUp(e, cancelled = false) {
    const pr = this.press;
    const d = this.drag;
    this.press = null;
    if (d) {
      this.drag = null;
      this.root.classList.remove('is-dragging');
      const a = this.angle[d.leaf];
      const h = d.hist;
      let vel = 0; // deg per ms
      if (h.length > 1) {
        const a0 = h[0];
        const a1 = h[h.length - 1];
        vel = (a1.a - a0.a) / Math.max(1, a1.t - a0.t);
      }
      let turnIt = d.side === 'r' ? a > 90 || vel > 0.25 : a > 90 && vel > -0.25;
      if (d.side === 'l' && vel < -0.25) turnIt = false;
      if (cancelled) turnIt = d.side === 'r' ? a > 90 : a >= 90;
      const to = turnIt ? 180 : 0;
      this.anim[d.leaf] = { from: a, to, t0: performance.now(), dur: 380 + 360 * (Math.abs(to - a) / 180), started: true, release: true };
      const target = turnIt ? d.leaf + 1 : d.leaf;
      if (target !== this.current) {
        this.current = target;
        this.onSpread(target);
        this.emit('spread', target);
      }
      this.sfx('release', turnIt);
      return;
    }
    if (pr && !pr.moved && !cancelled) {
      // a click: the outer part of a page turns it
      const x = pr.p0.x;
      if (pr.side === 'r' && (this.current === 0 || x > DIM.CW + DIM.PW * 0.6)) this.next();
      else if (pr.side === 'l' && x < DIM.CW - DIM.PW * 0.6) this.prev();
    }
  }

  hover(e) {
    if (!this.project || e.pointerType !== 'mouse') return;
    if (e.target.closest(INTERACTIVE)) {
      this.root.dataset.edge = '';
      return;
    }
    const p = this.project(e.clientX, e.clientY);
    if (!p) return;
    let edge = '';
    if (p.x >= DIM.CW && (this.current === 0 || p.x > DIM.CW + DIM.PW * 0.6) && this.current < this.N) edge = 'r';
    else if (p.x < DIM.CW && p.x < DIM.CW - DIM.PW * 0.6 && this.current > 0) edge = 'l';
    if (this.root.dataset.edge !== edge) this.root.dataset.edge = edge;
  }

  /* ---------- events ---------- */

  on(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }
  emit(type, detail) {
    for (const fn of this.listeners) fn(type, detail);
  }
}

function setVis(el, v) {
  const s = v ? '' : 'hidden';
  if (el.style.visibility !== s) el.style.visibility = s;
}

// shadow a lifting leaf throws onto the right/left page beneath it
function shadowR(a) {
  return a > 0.01 && a < 90 ? Math.sin(a * 2 * RAD) * 0.55 + (a < 20 ? 0 : 0) : 0;
}
function shadowL(a) {
  return a > 90 && a < 179.99 ? Math.sin((180 - a) * 2 * RAD) * 0.55 : 0;
}
