import { ME, SECTIONS, sectionOf } from '../data.js';

const line = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;

export const ICON = {
  github:
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 .3a12 12 0 0 0-3.8 23.38c.6.12.83-.26.83-.57L9 21.07c-3.34.72-4.04-1.61-4.04-1.61-.55-1.39-1.34-1.76-1.34-1.76-1.08-.74.09-.73.09-.73 1.2.09 1.84 1.24 1.84 1.24 1.07 1.83 2.8 1.3 3.49 1 .1-.78.42-1.31.76-1.61-2.67-.3-5.47-1.33-5.47-5.93 0-1.31.47-2.38 1.24-3.22-.14-.3-.54-1.52.1-3.18 0 0 1-.32 3.3 1.23a11.5 11.5 0 0 1 6 0c2.28-1.55 3.29-1.23 3.29-1.23.64 1.66.24 2.88.12 3.18a4.65 4.65 0 0 1 1.23 3.22c0 4.61-2.8 5.63-5.48 5.92.42.36.81 1.1.81 2.22l-.01 3.29c0 .31.2.69.82.57A12 12 0 0 0 12 .3"/></svg>',
  linkedin:
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M20.45 20.45h-3.56v-5.57c0-1.33-.02-3.04-1.85-3.04-1.85 0-2.14 1.45-2.14 2.94v5.67H9.35V9h3.41v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28zM5.34 7.43a2.06 2.06 0 1 1 0-4.13 2.06 2.06 0 0 1 0 4.13zM7.12 20.45H3.56V9h3.56v11.45zM22.22 0H1.77C.79 0 0 .77 0 1.73v20.54C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.73V1.73C24 .77 23.2 0 22.22 0z"/></svg>',
  mail: line('<path d="M3 5.5h18v13H3z M3.4 6l8.6 7 8.6-7"/>'),
  file: line('<path d="M6 2.7h8l4.5 4.5v14.1H6z M13.7 2.7v4.8h4.8 M9 12h6 M9 16h6"/>'),
  sound: line('<path d="M4 9.5h3.5l4.5-4v13l-4.5-4H4z"/><path d="M15.7 9a4.6 4.6 0 0 1 0 6M18.3 6.5a8 8 0 0 1 0 11"/>'),
  mute: line('<path d="M4 9.5h3.5l4.5-4v13l-4.5-4H4z"/><path d="m16 9.7 4.6 4.6m0-4.6L16 14.3"/>'),
  bulb: line('<path d="M9.3 18h5.4M10.3 21h3.4M12 2.8a6.2 6.2 0 0 0-3.5 11.3c.7.5 1 1.2 1 2V17h5v-.9c0-.8.3-1.5 1-2A6.2 6.2 0 0 0 12 2.8z"/>'),
  // the easter eggs are the jeweller's kind
  egg: '<svg viewBox="0 0 24 30" aria-hidden="true" fill="none" stroke="currentColor" stroke-linejoin="round"><path stroke-width="1.5" d="M12 1.2c5.2 0 9.3 8.3 9.3 14.6a9.3 9.3 0 0 1-18.6 0C2.7 9.5 6.8 1.2 12 1.2z"/><path stroke-width="1.1" d="M3.4 11.8h17.2M2.9 18.8h18.2M3.2 18.8l4.4-7 4.4 7 4.4-7 4.4 7"/></svg>',
  left: line('<path d="M14.5 5.5 8 12l6.5 6.5"/>'),
  right: line('<path d="M9.5 5.5 16 12l-6.5 6.5"/>'),
  down: line('<path d="M3.5 19.5h17M12 4v10.5M7.5 10.2l4.5 4.5 4.5-4.5"/>'),
  zoomIn: line('<circle cx="10.5" cy="10.5" r="6.3"/><path d="m15.2 15.2 5.3 5.3M10.5 7.8v5.4M7.8 10.5h5.4"/>'),
  zoomOut: line('<circle cx="10.5" cy="10.5" r="6.3"/><path d="m15.2 15.2 5.3 5.3M7.8 10.5h5.4"/>'),
  text: line('<path d="M5 6h14M5 10h14M5 14h10M5 18h7"/>'),
};

export function createHud({ audio }) {
  const root = document.getElementById('hud');
  const last = SECTIONS.length - 1;
  root.innerHTML = `
    <header class="hud-top">
      <button class="brand" type="button" data-act="home" aria-label="Ciprian-Minodor Mitoceanu, back to the cover">
        <b>Ciprian-Minodor Mitoceanu</b><span>Machine learning, NLP and the web</span>
      </button>
      <nav class="links" aria-label="Elsewhere">
        <a href="${ME.github}" target="_blank" rel="noopener" aria-label="GitHub" data-tip="GitHub">${ICON.github}</a>
        <a href="${ME.linkedin}" target="_blank" rel="noopener" aria-label="LinkedIn" data-tip="LinkedIn">${ICON.linkedin}</a>
        <a href="mailto:${ME.email}" aria-label="Email" data-tip="Email">${ICON.mail}</a>
        <a class="plaque plaque--cv" href="${ME.resume}" target="_blank" rel="noopener" data-tip="PDF, opens in a new tab">${ICON.file}<span>Resume</span></a>
      </nav>
    </header>

    <button type="button" class="plaque plaque--open" data-act="up">Open the notebook</button>

    <div class="rail">
      <div class="tools">
        <button type="button" class="key" data-act="sound"></button>
        <button type="button" class="key" data-act="light">${ICON.bulb}</button>
        <button type="button" class="key key--eggs" data-act="eggs">${ICON.egg}<b>0</b><span>of 0</span></button>
      </div>

      <div class="dial" role="group" aria-label="Pages">
        <button type="button" class="key" data-act="prev" aria-label="Previous page">${ICON.left}</button>
        <div class="dial__scale" style="--n:${last}">
          <div class="dial__names" aria-hidden="true">${SECTIONS.map((x) => `<span style="--i:${x.spread}">${x.label}</span>`).join('')}</div>
          <div class="dial__ticks" aria-hidden="true"></div>
          <i class="dial__needle" aria-hidden="true"></i>
          <input type="range" min="0" max="${last}" step="1" value="0" aria-label="Go to a section" />
        </div>
        <button type="button" class="key" data-act="next" aria-label="Next page">${ICON.right}</button>
      </div>

      <div class="tools tools--r">
        <button type="button" class="key key--reading" data-act="zoom">${ICON.zoomIn}</button>
        <button type="button" class="key" data-act="plain" aria-label="Text-only version" data-tip="Text version">${ICON.text}</button>
        <button type="button" class="key key--reading" data-act="down" aria-label="Put the notebook down" data-tip="Put it down">${ICON.down}</button>
      </div>
    </div>

    <div class="toasts" aria-live="polite"></div>
  `;

  const q = (s) => root.querySelector(s);
  const soundBtn = q('[data-act="sound"]');
  const lightBtn = q('[data-act="light"]');
  const eggBtn = q('[data-act="eggs"]');
  const zoomBtn = q('[data-act="zoom"]');
  const toasts = q('.toasts');
  const scale = q('.dial__scale');
  const range = q('.dial__scale input');
  const names = [...root.querySelectorAll('.dial__names span')];
  let navFn = () => {};
  let spread = 0;

  /* a button whose picture and name change together */
  function key(btn, icon, name, { pressed, tip = name } = {}) {
    btn.innerHTML = icon;
    btn.setAttribute('aria-label', name);
    btn.dataset.tip = tip;
    if (pressed !== undefined) btn.setAttribute('aria-pressed', String(pressed));
  }

  const paintSound = () => key(soundBtn, audio.muted ? ICON.mute : ICON.sound, 'Sound', { pressed: !audio.muted, tip: audio.muted ? 'Sound is off' : 'Sound is on' });
  paintSound();
  audio.onChange(paintSound);

  root.addEventListener('click', (e) => {
    const b = e.target.closest('[data-act]');
    if (!b) return;
    const act = b.dataset.act;
    if (act === 'sound') {
      audio.toggle();
      audio.play('click');
    } else if (act === 'plain') {
      const p = document.getElementById('plain');
      p.classList.add('is-open');
      p.focus();
    } else navFn(act);
  });

  /* the dial: drag it to look, let go to turn to that page */
  function tune(i, { live = false } = {}) {
    scale.style.setProperty('--at', i);
    names.forEach((n, k) => n.classList.toggle('is-on', k === i));
    range.setAttribute('aria-valuetext', SECTIONS[i].label);
    if (live) audio.play('tick');
  }
  range.addEventListener('input', () => tune(+range.value, { live: true }));
  range.addEventListener('change', () => {
    navFn('go', +range.value);
    if (!range.matches(':focus-visible')) range.blur(); // after a click the arrow keys turn pages again
  });
  range.addEventListener('keydown', (e) => e.key.startsWith('Arrow') && e.stopPropagation());
  const near = (e) => {
    const r = scale.getBoundingClientRect();
    return Math.max(0, Math.min(last, Math.round(((e.clientX - r.left) / r.width) * last)));
  };
  range.addEventListener('pointermove', (e) => e.pointerType === 'mouse' && names.forEach((n, k) => n.classList.toggle('is-near', k === near(e))));
  range.addEventListener('pointerleave', () => names.forEach((n) => n.classList.remove('is-near')));

  // the plain version closes with Escape or its own button
  const plain = document.getElementById('plain');
  if (!plain.querySelector('.plain__close')) {
    const close = document.createElement('button');
    close.className = 'plaque plain__close';
    close.type = 'button';
    close.textContent = 'Back to the notebook';
    close.addEventListener('click', () => plain.classList.remove('is-open'));
    plain.prepend(close);
    plain.addEventListener('keydown', (e) => e.key === 'Escape' && plain.classList.remove('is-open'));
  }

  function setSpread(s, N) {
    spread = s;
    range.value = s;
    tune(s);
    q('[data-act="next"]').disabled = s >= N;
    q('[data-act="prev"]').dataset.tip = s > 0 ? sectionOf(s - 1).label : 'Put it down';
    q('[data-act="next"]').dataset.tip = s < N ? sectionOf(s + 1).label : '';
  }

  function setMode(mode) {
    root.dataset.mode = mode;
    // what has slid off the screen must not be reachable with Tab either
    for (const el of root.querySelectorAll('.dial, .key--reading')) el.inert = mode === 'intro';
    q('.plaque--open').inert = mode !== 'intro';
  }

  function setZoom(on) {
    key(zoomBtn, on ? ICON.zoomOut : ICON.zoomIn, on ? 'Zoom out' : 'Zoom in to read', { pressed: on, tip: on ? 'Zoom out (Z)' : 'Zoom in (Z)' });
    root.dataset.zoom = on ? '1' : '';
  }
  setZoom(false);

  function setLight(on) {
    key(lightBtn, ICON.bulb, 'Desk light', { pressed: on, tip: on ? 'Turn the light off' : 'Turn the light on' });
  }
  setLight(true);

  function setEggs(found, total) {
    eggBtn.querySelector('b').textContent = found;
    eggBtn.querySelector('span').textContent = 'of ' + total;
    eggBtn.setAttribute('aria-label', `Easter eggs: ${found} of ${total} found. Show the list`);
    eggBtn.dataset.tip = 'Easter eggs';
    eggBtn.classList.remove('is-bump');
    if (!found) return;
    void eggBtn.offsetWidth;
    eggBtn.classList.add('is-bump');
  }

  function toast(title, text, { ms = 4200, egg = true } = {}) {
    const t = document.createElement('div');
    t.className = 'toast';
    t.innerHTML = `${egg ? ICON.egg : ''}<b>${title}</b><span>${text}</span>`;
    toasts.append(t);
    while (toasts.childElementCount > 2) toasts.firstElementChild.remove();
    setTimeout(() => t.classList.add('is-out'), ms);
    setTimeout(() => t.remove(), ms + 500);
  }

  return {
    setSpread,
    setMode,
    setZoom,
    setLight,
    setEggs,
    toast,
    onNav: (fn) => (navFn = fn),
    eggButton: eggBtn,
    get spread() {
      return spread;
    },
  };
}
