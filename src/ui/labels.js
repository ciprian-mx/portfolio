import * as THREE from 'three';

/* Speech bubbles and hover tags that stick to things in the 3D scene. */
export function createLabels(stage) {
  const root = document.getElementById('labels');
  const live = document.createElement('div'); // screen readers hear what the desk says
  live.className = 'sr-only';
  live.setAttribute('aria-live', 'polite');
  document.body.append(live);

  const bubbles = [];
  const tag = el('div', 'hover-tag');
  root.append(tag);

  const hintEl = el('div', 'pickup-hint is-off');
  hintEl.innerHTML = `Pick me up!
    <small>click it · scroll · or press →</small>
    <svg viewBox="0 0 60 60" aria-hidden="true"><path d="M52 6 C 30 4, 10 18, 12 46"/><path d="M4 36 L 12 47 L 22 38"/></svg>`;
  root.append(hintEl);
  const hintAt = new THREE.Vector3();
  let hintOn = false;

  function say(text, at, { ms } = {}) {
    for (const b of [...bubbles]) if (b.at.distanceTo(at) < 120) kill(b);
    const node = el('div', 'say');
    node.textContent = text;
    root.append(node);
    const b = { node, at: at.clone(), until: performance.now() + (ms || Math.min(8000, 2400 + text.length * 48)) };
    bubbles.push(b);
    while (bubbles.length > 3) kill(bubbles[0]);
    position(b);
    live.textContent = text;
    return b;
  }

  function kill(b) {
    const i = bubbles.indexOf(b);
    if (i >= 0) bubbles.splice(i, 1);
    b.node.classList.add('is-out');
    setTimeout(() => b.node.remove(), 260);
  }

  function position(b) {
    const s = stage.toScreen(b.at);
    const w = b.node.offsetWidth;
    const h = b.node.offsetHeight;
    const x = Math.min(stage.size.w - w / 2 - 12, Math.max(w / 2 + 12, s.x));
    const y = Math.min(stage.size.h - 90, Math.max(h + 30, s.y));
    b.node.style.left = x.toFixed(1) + 'px';
    b.node.style.top = y.toFixed(1) + 'px';
    b.node.style.visibility = s.behind ? 'hidden' : '';
  }

  function hover(info, x, y) {
    if (!info) {
      tag.classList.remove('is-on');
      return;
    }
    if (tag.dataset.id !== info.id) {
      tag.dataset.id = info.id;
      tag.innerHTML = `<b>${info.name}</b>${info.hint || ''}`;
    }
    const w = tag.offsetWidth;
    tag.style.left = Math.min(x, stage.size.w - w - 30) + 'px';
    tag.style.top = y + 'px';
    tag.classList.add('is-on');
  }

  function hint(show, at) {
    if (show !== hintOn) {
      hintOn = show;
      hintEl.classList.toggle('is-off', !show);
    }
    if (at) hintAt.copy(at);
  }

  function update() {
    const now = performance.now();
    for (const b of [...bubbles]) {
      if (now > b.until) kill(b);
      else position(b);
    }
    if (hintOn) {
      const s = stage.toScreen(hintAt);
      hintEl.style.left = s.x.toFixed(1) + 'px';
      hintEl.style.top = s.y.toFixed(1) + 'px';
    }
  }

  function clear() {
    for (const b of [...bubbles]) kill(b);
  }

  return { say, hover, hint, update, clear };
}

function el(tag, cls) {
  const e = document.createElement(tag);
  e.className = cls;
  return e;
}
