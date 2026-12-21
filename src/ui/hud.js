import { ME, sectionOf } from '../data.js';

export const ICON = {
  github:
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 .3a12 12 0 0 0-3.8 23.38c.6.12.83-.26.83-.57L9 21.07c-3.34.72-4.04-1.61-4.04-1.61-.55-1.39-1.34-1.76-1.34-1.76-1.08-.74.09-.73.09-.73 1.2.09 1.84 1.24 1.84 1.24 1.07 1.83 2.8 1.3 3.49 1 .1-.78.42-1.31.76-1.61-2.67-.3-5.47-1.33-5.47-5.93 0-1.31.47-2.38 1.24-3.22-.14-.3-.54-1.52.1-3.18 0 0 1-.32 3.3 1.23a11.5 11.5 0 0 1 6 0c2.28-1.55 3.29-1.23 3.29-1.23.64 1.66.24 2.88.12 3.18a4.65 4.65 0 0 1 1.23 3.22c0 4.61-2.8 5.63-5.48 5.92.42.36.81 1.1.81 2.22l-.01 3.29c0 .31.2.69.82.57A12 12 0 0 0 12 .3"/></svg>',
  linkedin:
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M20.45 20.45h-3.56v-5.57c0-1.33-.02-3.04-1.85-3.04-1.85 0-2.14 1.45-2.14 2.94v5.67H9.35V9h3.41v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28zM5.34 7.43a2.06 2.06 0 1 1 0-4.13 2.06 2.06 0 0 1 0 4.13zM7.12 20.45H3.56V9h3.56v11.45zM22.22 0H1.77C.79 0 0 .77 0 1.73v20.54C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.73V1.73C24 .77 23.2 0 22.22 0z"/></svg>',
  mail: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" d="M3 5.5h18v13H3z M3 6l9 7 9-7"/></svg>',
  file: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" d="M6 2.5h8l4.5 4.5v14.5h-12.5z M13.5 2.5v5h5 M9 12h6 M9 16h6"/></svg>',
  sound: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M4 9h4l5-4v14l-5-4H4z"/><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" d="M16 8.5a5 5 0 0 1 0 7M18.8 6a8.5 8.5 0 0 1 0 12"/></svg>',
  mute: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M4 9h4l5-4v14l-5-4H4z"/><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" d="M16.5 9.5l5 5m0-5l-5 5"/></svg>',
  bulb: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M9 18h6M10 21.5h4M12 2.5a6.5 6.5 0 0 0-3.6 11.9c.6.4 1 1.1 1 1.8V17h5.2v-.8c0-.7.4-1.4 1-1.8A6.5 6.5 0 0 0 12 2.5z"/></svg>',
  egg: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2.5c3.6 0 7 6.2 7 11a7 7 0 0 1-14 0c0-4.8 3.4-11 7-11z"/></svg>',
  left: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" d="M14.5 5.5 8 12l6.5 6.5"/></svg>',
  right: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" d="M9.5 5.5 16 12l-6.5 6.5"/></svg>',
  down: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M4 15.5h16M6 19.5h12M8 11.5 12 7.5l4 4M12 7.5v8"/></svg>',
  zoomIn: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" stroke-width="2"/><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" d="M15.5 15.5 21 21M10.5 7.6v5.8M7.6 10.5h5.8"/></svg>',
  zoomOut: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" stroke-width="2"/><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" d="M15.5 15.5 21 21M7.6 10.5h5.8"/></svg>',
  text: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" d="M5 6h14M5 10h14M5 14h10M5 18h7"/></svg>',
};

export function createHud({ audio }) {
  const root = document.getElementById('hud');
  root.innerHTML = `
    <header class="hud-top">
      <button class="brand" type="button" data-act="home" aria-label="Back to the cover">
        <span class="brand__mark" aria-hidden="true">CM</span>
        <span class="brand__txt"><b>Ciprian-Minodor Mitoceanu</b><i>ML · NLP · web · Bucharest</i></span>
      </button>
      <nav class="links" aria-label="Elsewhere">
        <a href="${ME.github}" target="_blank" rel="noopener" aria-label="GitHub" data-tip="GitHub">${ICON.github}</a>
        <a href="${ME.linkedin}" target="_blank" rel="noopener" aria-label="LinkedIn" data-tip="LinkedIn">${ICON.linkedin}</a>
        <a href="mailto:${ME.email}" aria-label="Email" data-tip="Email">${ICON.mail}</a>
        <a class="links__cv" href="${ME.resume}" target="_blank" rel="noopener">${ICON.file}<span>Resume</span><small>PDF</small></a>
      </nav>
    </header>

    <div class="hud-bottom">
      <div class="tools">
        <button type="button" class="round" data-act="sound" aria-label="Sound" aria-pressed="true"></button>
        <button type="button" class="round" data-act="light" aria-label="Turn the light off" aria-pressed="true">${ICON.bulb}</button>
        <button type="button" class="eggs" data-act="eggs" aria-label="Easter eggs found">${ICON.egg}<b>0</b><span>/0</span></button>
      </div>

      <div class="pager" data-mode="intro">
        <button type="button" class="round pager__btn" data-act="prev" aria-label="Previous page">${ICON.left}</button>
        <div class="pager__mid">
          <button type="button" class="pickup" data-act="up">Open the notebook</button>
          <div class="pager__label" aria-live="polite"><b>Cover</b><span>0 / 11</span></div>
        </div>
        <button type="button" class="round pager__btn" data-act="next" aria-label="Next page">${ICON.right}</button>
      </div>

      <div class="tools tools--r">
        <button type="button" class="round zoomer" data-act="zoom" aria-label="Zoom in to read" aria-pressed="false" data-tip="Zoom in (Z)">${ICON.zoomIn}</button>
        <button type="button" class="round" data-act="plain" aria-label="Text-only version" data-tip="Text version">${ICON.text}</button>
        <button type="button" class="round putdown" data-act="down" aria-label="Put the notebook down" data-tip="Put it down">${ICON.down}</button>
      </div>
    </div>

    <div class="toasts" aria-live="polite"></div>
  `;

  const q = (s) => root.querySelector(s);
  const pager = q('.pager');
  const label = q('.pager__label');
  const soundBtn = q('[data-act="sound"]');
  const lightBtn = q('[data-act="light"]');
  const eggBtn = q('[data-act="eggs"]');
  const toasts = q('.toasts');
  let navFn = () => {};

  const paintSound = () => {
    soundBtn.innerHTML = audio.muted ? ICON.mute : ICON.sound;
    soundBtn.setAttribute('aria-pressed', String(!audio.muted));
    soundBtn.dataset.tip = audio.muted ? 'Sound off' : 'Sound on';
  };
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
    } else if (act === 'home') navFn('home');
    else navFn(act);
  });
  // the plain version closes with Escape or its own button
  const plain = document.getElementById('plain');
  if (!plain.querySelector('.plain__close')) {
    const close = document.createElement('button');
    close.className = 'plain__close';
    close.type = 'button';
    close.textContent = 'Back to the notebook ✕';
    close.addEventListener('click', () => plain.classList.remove('is-open'));
    plain.prepend(close);
    plain.addEventListener('keydown', (e) => e.key === 'Escape' && plain.classList.remove('is-open'));
  }

  function setSpread(s, N) {
    const sec = sectionOf(s);
    label.innerHTML = `<b>${sec.label}</b><span>${s === 0 ? 'press → to open' : s === N ? 'last page' : `spread ${s} / ${N}`}</span>`;
    q('[data-act="prev"]').disabled = false;
    q('[data-act="next"]').disabled = s >= N;
    pager.style.setProperty('--sec', sec.tab || '#efe6d3');
  }

  function setMode(mode) {
    pager.dataset.mode = mode;
    root.dataset.mode = mode;
  }

  const zoomBtn = q('[data-act="zoom"]');
  function setZoom(on) {
    zoomBtn.innerHTML = on ? ICON.zoomOut : ICON.zoomIn;
    zoomBtn.setAttribute('aria-pressed', String(on));
    zoomBtn.setAttribute('aria-label', on ? 'Zoom out' : 'Zoom in to read');
    zoomBtn.dataset.tip = on ? 'Zoom out (Z)' : 'Zoom in (Z)';
    root.dataset.zoom = on ? '1' : '';
  }

  function setLight(on) {
    lightBtn.setAttribute('aria-pressed', String(on));
    lightBtn.setAttribute('aria-label', on ? 'Turn the light off' : 'Turn the light on');
    lightBtn.dataset.tip = on ? 'Lights off' : 'Lights on';
  }
  setLight(true);

  function setEggs(found, total) {
    eggBtn.querySelector('b').textContent = found;
    eggBtn.querySelector('span').textContent = '/' + total;
    eggBtn.classList.remove('is-bump');
    void eggBtn.offsetWidth;
    eggBtn.classList.add('is-bump');
  }

  function toast(title, text, { icon = '🥚', ms = 4200 } = {}) {
    const t = document.createElement('div');
    t.className = 'toast';
    t.innerHTML = `<i>${icon}</i><div><b>${title}</b><span>${text}</span></div>`;
    toasts.append(t);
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
  };
}
