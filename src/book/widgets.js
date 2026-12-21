import rough from 'roughjs';
import { SITES } from '../data.js';

/* Interactive bits that live on the pages. Each gets the page element and the shared context. */

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const list = (names) => (names.length < 2 ? names[0] : names.slice(0, -1).join(', ') + ' and ' + names[names.length - 1]);

/* ------------------------------------------------------------------ */
/* Research: who is lying? Dung's grounded semantics, one round at a time */
export function spyGraph(el, ctx) {
  const svg = el.querySelector('.spy__svg');
  const log = el.querySelector('.spy__log');
  const loopBtn = el.querySelector('[data-act="loop"]');
  const R = 31;
  const NODES = {
    Aria: [62, 74],
    Aidan: [196, 46],
    Sophia: [334, 78],
    Grayson: [454, 178],
    Brooklyn: [246, 196],
  };
  const BASE = [
    ['Aria', 'Aidan'],
    ['Aidan', 'Sophia'],
    ['Sophia', 'Grayson'],
    ['Brooklyn', 'Grayson'],
  ];
  let edges = [];
  let lab = {};
  let running = false;
  let solvedOnce = false;

  function reset() {
    edges = BASE.map(([a, b]) => ({ a, b, on: true }));
    lab = {};
    loopBtn.textContent = 'Add a liar loop';
    say('Tip: click an arrow to delete an accusation, then run it again.');
    draw();
  }
  const say = (html) => (log.innerHTML = html);

  function path(e) {
    const [x1, y1] = NODES[e.a];
    const [x2, y2] = NODES[e.b];
    const mutual = edges.some((f) => f.a === e.b && f.b === e.a);
    const dx = x2 - x1;
    const dy = y2 - y1;
    const d = Math.hypot(dx, dy);
    const off = mutual ? 26 : 10;
    const mx = (x1 + x2) / 2 + (-dy / d) * off;
    const my = (y1 + y2) / 2 + (dx / d) * off;
    const s = toward(x1, y1, mx, my, R + 2);
    const t = toward(x2, y2, mx, my, R + 7);
    return `M${s[0].toFixed(1)} ${s[1].toFixed(1)} Q${mx.toFixed(1)} ${my.toFixed(1)} ${t[0].toFixed(1)} ${t[1].toFixed(1)}`;
  }
  function toward(x, y, tx, ty, r) {
    const d = Math.hypot(tx - x, ty - y) || 1;
    return [x + ((tx - x) / d) * r, y + ((ty - y) / d) * r];
  }

  function draw() {
    const word = { in: 'IN', out: 'OUT', und: 'UNDEC' };
    svg.innerHTML = `
      <defs>
        <marker id="spy-ah" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#1b1a17"/></marker>
        <marker id="spy-ah-off" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#b9b2a2"/></marker>
      </defs>
      ${edges
        .map(
          (e, i) => `<g class="e ${e.on ? '' : 'is-off'}" data-i="${i}" role="button" tabindex="0" aria-label="${e.a} accuses ${e.b}${e.on ? '' : ' (deleted)'}">
            <path class="e__hit" d="${path(e)}"/><path class="e__line" d="${path(e)}" marker-end="url(#${e.on ? 'spy-ah' : 'spy-ah-off'})"/></g>`
        )
        .join('')}
      ${Object.entries(NODES)
        .map(
          ([n, [x, y]]) => `<g class="n n--${lab[n] || 'none'}" transform="translate(${x} ${y})">
            <circle r="${R}"/><text class="n__name" y="4.5">${n}</text>
            ${lab[n] ? `<g class="n__tag" transform="translate(0 ${-R - 12})"><rect x="-27" y="-10" width="54" height="19" rx="9.5"/><text y="4">${word[lab[n]]}</text></g>` : ''}
          </g>`
        )
        .join('')}`;
  }

  function steps() {
    const names = Object.keys(NODES);
    const active = edges.filter((e) => e.on);
    const attackers = (n) => active.filter((e) => e.b === n).map((e) => e.a);
    const L = {};
    const out = [];
    for (let round = 1; round < 10; round++) {
      const newIn = names.filter((n) => !L[n] && attackers(n).every((a) => L[a] === 'out'));
      newIn.forEach((n) => (L[n] = 'in'));
      if (newIn.length) out.push({ label: 'in', names: newIn, round });
      const newOut = names.filter((n) => !L[n] && attackers(n).some((a) => L[a] === 'in'));
      newOut.forEach((n) => (L[n] = 'out'));
      if (newOut.length) out.push({ label: 'out', names: newOut, round });
      if (!newIn.length && !newOut.length) break;
    }
    const und = names.filter((n) => !L[n]);
    if (und.length) out.push({ label: 'und', names: und });
    return { out, L };
  }

  async function solve() {
    if (running) return;
    running = true;
    lab = {};
    draw();
    const { out, L } = steps();
    for (const s of out) {
      s.names.forEach((n) => (lab[n] = s.label));
      draw();
      const are = s.names.length > 1 ? 'are' : 'is';
      const has = s.names.length > 1 ? 'have' : 'has';
      if (s.label === 'in') say(`<b>Round ${s.round}.</b> ${list(s.names)} ${has} no believable accusers → <b class="t-in">IN</b>`);
      else if (s.label === 'out') say(`<b>Round ${s.round}.</b> ${list(s.names)} ${are} accused by someone believable → <b class="t-out">OUT</b>`);
      else say(`${list(s.names)} ${are} stuck in a loop of accusations → <b class="t-und">UNDEC</b>`);
      ctx.audio.play('stamp');
      await wait(1050);
    }
    const g = L.Grayson;
    const verdict =
      g === 'in'
        ? 'Verdict: <b>YES</b>, Grayson is telling the truth.'
        : g === 'out'
          ? 'Verdict: <b>NO</b>. Grayson is lying. (Sorry, Grayson.)'
          : 'Verdict: <b>undecided</b>. Even the solver shrugs.';
    say(`${verdict} <span class="spy__fp">Nothing changes any more: that’s the fixed point.</span>`);
    ctx.audio.play('ok');
    if (!solvedOnce) {
      solvedOnce = true;
      ctx.eggs.find('spy');
    }
    running = false;
  }

  svg.addEventListener('click', (e) => {
    const g = e.target.closest('.e');
    if (!g || running) return;
    toggleEdge(+g.dataset.i);
  });
  svg.addEventListener('keydown', (e) => {
    const g = e.target.closest('.e');
    if (g && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault();
      toggleEdge(+g.dataset.i);
    }
  });
  function toggleEdge(i) {
    const e = edges[i];
    e.on = !e.on;
    lab = {};
    ctx.audio.play(e.on ? 'click' : 'tear');
    say(e.on ? `${e.a} accuses ${e.b} again. Run the solver.` : `Deleted: ${e.a} no longer accuses ${e.b}. Run the solver.`);
    draw();
  }

  el.querySelector('[data-act="solve"]').addEventListener('click', solve);
  el.querySelector('[data-act="reset"]').addEventListener('click', () => !running && (reset(), ctx.audio.play('paper')));
  loopBtn.addEventListener('click', () => {
    if (running) return;
    const i = edges.findIndex((e) => e.a === 'Aidan' && e.b === 'Aria');
    if (i >= 0) {
      edges.splice(i, 1);
      loopBtn.textContent = 'Add a liar loop';
      say('Loop removed. Back to a sane puzzle.');
    } else {
      edges.push({ a: 'Aidan', b: 'Aria', on: true });
      loopBtn.textContent = 'Remove the loop';
      say('Now Aidan also says Aria is lying. They accuse each other. Run it.');
    }
    lab = {};
    ctx.audio.play('paper');
    draw();
  });
  reset();
}

/* ------------------------------------------------------------------ */
/* VerbaScore: grade one (terrible) sales call */
export function callGrader(el, ctx) {
  const lines = [...el.querySelectorAll('.call__log li')];
  const card = el.querySelector('.call__card');
  const btn = el.querySelector('[data-act="grade"]');
  const moods = ['🙂', '😐', '🙂', '😕', '😬'];
  let busy = false;
  let graded = false;

  btn.addEventListener('click', async () => {
    if (busy) return;
    if (graded) {
      lines.forEach((l) => (l.classList.remove('is-scored'), delete l.dataset.mood));
      card.classList.remove('is-on');
      card.innerHTML = '';
      btn.textContent = 'Grade this call ▶';
      graded = false;
      ctx.audio.play('paper');
      return;
    }
    busy = true;
    btn.disabled = true;
    btn.textContent = 'Listening…';
    for (let i = 0; i < lines.length; i++) {
      lines[i].dataset.mood = moods[i];
      lines[i].classList.add('is-scored');
      ctx.audio.play('tick');
      await wait(320);
    }
    card.innerHTML = `
      <div class="call__score"><b>38</b><span>/100</span></div>
      <dl>
        <div><dt>stage</dt><dd>discovery: skipped</dd></div>
        <div><dt>talk-time</dt><dd>rep 74% <em>(aim for under 55%)</em></dd></div>
        <div><dt>sentiment</dt><dd>🙂 → 😬, trending down</dd></div>
        <div><dt>off-topic</dt><dd>−5 · unsolicited yachts</dd></div>
      </dl>
      <p class="call__tip">Coach note: ask what they need before selling them a yacht.</p>`;
    card.classList.add('is-on');
    ctx.audio.play('stamp');
    btn.textContent = 'Reset ↺';
    btn.disabled = false;
    busy = false;
    graded = true;
  });
}

/* ------------------------------------------------------------------ */
/* Synthetix Alpha: the LLM proposes, the risk gates dispose */
const PROPOSALS = [
  {
    trade: 'BUY 10,000 × $MEME',
    why: '“Confidence: 110%. The vibes are immaculate.”',
    checks: [
      ['Position under 5% of the portfolio', false],
      ['Confidence ≤ 100% (sanity check)', false],
      ['Daily loss limit', true],
      ['Operator approval, 2 of 2', null],
    ],
    ok: false,
  },
  {
    trade: 'BUY 2 × SPY put spread, 30 days',
    why: '“A small hedge before earnings. Thesis attached.”',
    checks: [
      ['Position under 5% of the portfolio', true],
      ['Confidence ≤ 100% (sanity check)', true],
      ['Daily loss limit', true],
      ['Operator approval, 2 of 2', true],
    ],
    ok: true,
  },
  {
    trade: 'SELL EVERYTHING',
    why: '“The news felt sad.”',
    checks: [
      ['Position under 5% of the portfolio', true],
      ['Confidence ≤ 100% (sanity check)', true],
      ['Turnover limit', false],
      ['Operator approval, 2 of 2', null],
    ],
    ok: false,
  },
];
export function riskGate(el, ctx) {
  const trade = el.querySelector('.gate__trade');
  const why = el.querySelector('.gate__why');
  const checks = el.querySelector('.gate__checks');
  const stamp = el.querySelector('.gate__stamp');
  let i = 0;
  let busy = false;

  function show() {
    const p = PROPOSALS[i];
    trade.textContent = p.trade;
    why.textContent = p.why;
    checks.innerHTML = p.checks.map(([t]) => `<li><i></i>${t}</li>`).join('');
    stamp.className = 'gate__stamp stamp';
    stamp.textContent = '';
  }
  async function run() {
    if (busy) return;
    busy = true;
    show();
    const p = PROPOSALS[i];
    const lis = [...checks.children];
    for (let k = 0; k < lis.length; k++) {
      const v = p.checks[k][1];
      lis[k].className = v === true ? 'is-ok' : v === false ? 'is-no' : 'is-skip';
      lis[k].querySelector('i').textContent = v === true ? '✓' : v === false ? '✗' : '–';
      ctx.audio.play(v === false ? 'error' : 'tick');
      await wait(380);
    }
    stamp.textContent = p.ok ? 'Approved · paper trade' : 'Rejected';
    stamp.classList.add(p.ok ? 'stamp--green' : 'stamp--red', 'is-in');
    ctx.audio.play('stamp');
    busy = false;
  }
  el.querySelector('[data-act="run"]').addEventListener('click', run);
  el.querySelector('[data-act="next"]').addEventListener('click', () => {
    if (busy) return;
    i = (i + 1) % PROPOSALS.length;
    ctx.audio.play('paper');
    show();
  });
  show();
}

/* ------------------------------------------------------------------ */
/* Life: a goalkeeper that learns where you shoot */
const SAVES = ['Saved! It saw that coming.', 'Saved. You’re more predictable than you think.', 'Saved! The model has converged on you.', 'Saved. It learned from your history.'];
const GOALS = ['GOAL! The keeper overfitted.', 'Goal! Out of distribution.', 'Goal! That’s a generalisation error.', 'GOAL! Top bins.'];
export function penalty(el, ctx) {
  const goal = el.querySelector('.pk__goal');
  const msg = el.querySelector('.pk__msg');
  const hist = [];
  const trans = {};
  let you = 0;
  let gk = 0;
  let busy = false;

  function predict() {
    if (hist.length < 2 || Math.random() < 0.2) return Math.floor(Math.random() * 3);
    const score = [0.5, 0.5, 0.5];
    hist.forEach((d) => (score[d] += 1));
    const t = trans[hist[hist.length - 1]] || [0, 0, 0];
    t.forEach((c, k) => (score[k] += 2.5 * c));
    const best = Math.max(...score);
    const ties = [0, 1, 2].filter((k) => score[k] === best);
    return pick(ties);
  }
  function shoot(dir) {
    if (busy) return;
    busy = true;
    const dive = predict();
    if (hist.length) (trans[hist[hist.length - 1]] ||= [0, 0, 0])[dir]++;
    hist.push(dir);
    ctx.audio.play('kick');
    goal.dataset.shot = dir;
    goal.dataset.dive = dive;
    goal.classList.add('is-shooting');
    setTimeout(() => {
      const saved = dive === dir;
      if (saved) gk++;
      else you++;
      ctx.audio.play(saved ? 'miss' : 'goal');
      goal.classList.add(saved ? 'is-saved' : 'is-goal');
      msg.innerHTML = `${saved ? pick(SAVES) : pick(GOALS)} <b>You ${you} · Keeper ${gk}</b>`;
      if (you >= 3) ctx.eggs.find('penalty');
      setTimeout(() => {
        goal.classList.remove('is-shooting', 'is-saved', 'is-goal');
        delete goal.dataset.shot;
        delete goal.dataset.dive;
        busy = false;
      }, 950);
    }, 480);
  }
  el.querySelectorAll('[data-dir]').forEach((b) => b.addEventListener('click', () => shoot(+b.dataset.dir)));
}

/* ------------------------------------------------------------------ */
/* Toolbox: stickers you can peel (click) and move (drag) */
export function stickers(el, book, ctx) {
  for (const s of el.querySelectorAll('.skill')) {
    let st = null;
    const peel = () => {
      s.classList.toggle('is-peeled');
      ctx.audio.play('peel');
      ctx.eggs.find('sticker');
    };
    s.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 || !book.project) return;
      const p = book.project(e.clientX, e.clientY);
      if (!p) return;
      st = { id: e.pointerId, p0: p, dx: +(s.dataset.dx || 0), dy: +(s.dataset.dy || 0), moved: false };
      s.setPointerCapture?.(e.pointerId);
      e.stopPropagation();
    });
    s.addEventListener('pointermove', (e) => {
      if (!st || e.pointerId !== st.id) return;
      const p = book.project(e.clientX, e.clientY);
      if (!p) return;
      const ddx = p.x - st.p0.x;
      const ddy = p.y - st.p0.y;
      if (!st.moved && Math.hypot(ddx, ddy) < 6) return;
      if (!st.moved) {
        st.moved = true;
        s.classList.add('is-dragging');
        ctx.audio.play('peel');
        ctx.eggs.find('sticker');
      }
      s.style.setProperty('--dx', (st.dx + ddx).toFixed(1) + 'px');
      s.style.setProperty('--dy', (st.dy + ddy).toFixed(1) + 'px');
    });
    const up = (e) => {
      if (!st || e.pointerId !== st.id) return;
      if (st.moved) {
        s.dataset.dx = parseFloat(s.style.getPropertyValue('--dx')) || 0;
        s.dataset.dy = parseFloat(s.style.getPropertyValue('--dy')) || 0;
        s.classList.remove('is-dragging');
        ctx.audio.play('paper');
      } else if (e.type === 'pointerup') peel();
      st = null;
    };
    s.addEventListener('pointerup', up);
    s.addEventListener('pointercancel', up);
    s.addEventListener('click', (e) => e.detail === 0 && peel()); // keyboard
  }
}

/* ------------------------------------------------------------------ */
/* Websites: the stamps on the left page pick a postcard on the right */
export function stampLinks(el, ctx) {
  el.querySelectorAll('[data-card]').forEach((b) =>
    b.addEventListener('click', () => {
      ctx.audio.play('stamp');
      ctx.bus.dispatchEvent(new CustomEvent('card', { detail: +b.dataset.card }));
    })
  );
}

export function postcards(el, book, ctx) {
  const deck = el.querySelector('.deck');
  const count = el.querySelector('.deck__count');
  const visit = el.querySelector('[data-act="visit"]');
  const seen = new Set();
  const jit = [
    [0, 0, -1],
    [14, 10, 3],
    [-12, 16, -3.5],
    [8, 22, 1.5],
    [-6, 26, -1],
    [10, 28, 2.5],
    [-10, 30, -2],
    [4, 32, 1],
  ];
  deck.innerHTML = SITES.map(
    (s, i) => `
    <article class="pc" data-i="${i}" style="--c:${s.color}" aria-label="Postcard from ${s.name}">
      <div class="pc__in">
        <div class="pc__f">
          <button type="button" class="pc__shot" aria-label="Look closer at ${s.host}">
            <img data-src="./sites/${s.slug}.webp" alt="Screenshot of ${s.host}" draggable="false" />
            <i class="pc__scroll" data-bg="./sites/${s.slug}-long.webp"></i>
          </button>
          <img class="pc__phone" data-src="./sites/${s.slug}-m.webp" alt="" draggable="false" />
          <span class="pc__label"><i>Greetings from</i><b>${s.name}</b></span>
        </div>
        <div class="pc__b">
          <div class="pc__msg">
            <p>Dear reader,</p>
            <p>${s.text}</p>
            <p class="pc__quip">${s.quip}</p>
            <p class="pc__sig">— C.</p>
          </div>
          <div class="pc__side">
            <span class="pc__stamp"><b>${s.name}</b><i>${s.kind}</i></span>
            <span class="pc__post">visited<b>${s.host.split('.')[0].replace('farmacieveterinara', 'vremevet')}</b></span>
            <span class="pc__to">To: anyone who needs a website</span>
            <a class="pc__url" href="${s.url}" target="_blank" rel="noopener">${s.host} ↗</a>
          </div>
        </div>
      </div>
    </article>`
  ).join('');
  const cards = [...deck.querySelectorAll('.pc')];
  let order = cards.map((_, i) => i);
  let busy = false;

  function load(c) {
    c.querySelectorAll('img[data-src]').forEach((img) => {
      img.src = img.dataset.src;
      img.removeAttribute('data-src');
    });
  }
  function layout() {
    order.forEach((ci, pos) => {
      const c = cards[ci];
      const [x, y, r] = jit[Math.min(pos, jit.length - 1)];
      c.style.setProperty('--x', x + 'px');
      c.style.setProperty('--y', y + 'px');
      c.style.setProperty('--r', r + 'deg');
      c.style.zIndex = String(50 - pos);
      c.classList.toggle('is-top', pos === 0);
      c.inert = pos !== 0;
      if (pos < 3) load(c);
    });
    const top = order[0];
    count.textContent = `${top + 1} / ${SITES.length}`;
    visit.href = SITES[top].url;
    visit.setAttribute('aria-label', `Visit ${SITES[top].host}`);
  }
  async function next() {
    if (busy) return;
    busy = true;
    const c = cards[order[0]];
    c.classList.add('is-leaving');
    ctx.audio.play('slide');
    await wait(330);
    c.classList.remove('is-flipped');
    order.push(order.shift());
    layout();
    await wait(30);
    c.classList.remove('is-leaving');
    busy = false;
  }
  async function prev() {
    if (busy) return;
    busy = true;
    cards[order[0]].classList.remove('is-flipped');
    const c = cards[order[order.length - 1]];
    c.classList.add('is-leaving');
    order.unshift(order.pop());
    layout();
    ctx.audio.play('slide');
    await wait(30);
    c.classList.remove('is-leaving');
    await wait(300);
    busy = false;
  }
  function goTo(i) {
    if (order[0] === i) return flip();
    cards[order[0]].classList.remove('is-flipped');
    while (order[0] !== i) order.push(order.shift());
    layout();
  }
  function flip() {
    const top = order[0];
    const c = cards[top];
    c.classList.toggle('is-flipped');
    ctx.audio.play('paper');
    if (c.classList.contains('is-flipped')) {
      seen.add(top);
      if (seen.size === SITES.length) ctx.eggs.find('postcards');
    }
  }

  el.querySelector('[data-act="next"]').addEventListener('click', next);
  el.querySelector('[data-act="prev"]').addEventListener('click', prev);
  el.querySelector('[data-act="flip"]').addEventListener('click', flip);
  deck.addEventListener('click', (e) => {
    const shot = e.target.closest('.pc__shot');
    if (shot && shot.closest('.pc.is-top')) {
      lightbox(SITES[order[0]], ctx);
      return;
    }
    if (e.target.closest('.pc.is-top') && !e.target.closest('a')) flip();
  });
  // hovering the screenshot scrolls the full page
  deck.addEventListener('pointerover', (e) => {
    const shot = e.target.closest('.pc.is-top .pc__shot');
    if (!shot || e.pointerType !== 'mouse') return;
    const sc = shot.querySelector('.pc__scroll');
    if (sc.dataset.bg) {
      sc.style.backgroundImage = `url(${sc.dataset.bg})`;
      sc.removeAttribute('data-bg');
    }
    shot.classList.add('is-scrolling');
  });
  deck.addEventListener('pointerout', (e) => {
    const shot = e.target.closest('.pc__shot');
    if (shot && !shot.contains(e.relatedTarget)) shot.classList.remove('is-scrolling');
  });
  ctx.bus.addEventListener('card', (e) => goTo(e.detail));
  layout();
}

function lightbox(site, ctx) {
  let lb = document.querySelector('.lightbox');
  if (!lb) {
    lb = document.createElement('div');
    lb.className = 'lightbox modal';
    lb.hidden = true;
    lb.innerHTML = `
      <div class="lightbox__win" role="dialog" aria-modal="true" aria-labelledby="lb-title">
        <header><b id="lb-title"></b><span class="lightbox__kind"></span><a class="lightbox__visit" target="_blank" rel="noopener">visit the site ↗</a><button type="button" class="lightbox__x" aria-label="Close">✕</button></header>
        <div class="lightbox__body"><img class="lightbox__long" alt="" /><img class="lightbox__m" alt="" /></div>
      </div>`;
    document.body.append(lb);
    const close = () => {
      if (!lb.classList.contains('is-open')) return;
      lb.classList.remove('is-open');
      setTimeout(() => (lb.hidden = true), 250);
      ctx.audio.play('paper');
      lb._opener?.focus?.({ preventScroll: true });
    };
    // Escape closes it wherever the focus happens to be
    addEventListener('keydown', (e) => lb.classList.contains('is-open') && e.key === 'Escape' && close(), true);
    lb.addEventListener('click', (e) => (e.target === lb || e.target.closest('.lightbox__x')) && close());
    lb.addEventListener('keydown', (e) => {
      e.stopPropagation();
      if (e.key === 'Escape') close();
    });
    lb.addEventListener('wheel', (e) => e.stopPropagation(), { passive: true });
  }
  lb.querySelector('#lb-title').textContent = site.name;
  lb.querySelector('.lightbox__kind').textContent = site.kind;
  const v = lb.querySelector('.lightbox__visit');
  v.href = site.url;
  v.textContent = `${site.host} ↗`;
  const long = lb.querySelector('.lightbox__long');
  long.src = `./sites/${site.slug}-long.webp`;
  long.alt = `Full-page screenshot of ${site.host}`;
  const m = lb.querySelector('.lightbox__m');
  m.src = `./sites/${site.slug}-m.webp`;
  m.alt = `${site.host} on a phone`;
  lb.querySelector('.lightbox__body').scrollTop = 0;
  lb._opener = document.activeElement;
  lb.hidden = false;
  lb.querySelector('.lightbox__x').focus({ preventScroll: true });
  requestAnimationFrame(() => lb.classList.add('is-open'));
  ctx.audio.play('paper');
}

/* ------------------------------------------------------------------ */
/* Contact: tear-off tabs that grow back */
export function tearOff(el, ctx) {
  el.querySelectorAll('.tear').forEach((t) =>
    t.addEventListener('click', () => {
      if (t.classList.contains('is-torn')) return;
      t.classList.add('is-torn');
      ctx.audio.play('tear');
      setTimeout(() => {
        t.classList.remove('is-torn');
        t.classList.add('is-new');
        setTimeout(() => t.classList.remove('is-new'), 700);
      }, 2600);
    })
  );
}

/* ------------------------------------------------------------------ */
/* Agency: an origami plane hovering over the page. Click it and it flies. */
export function plane(pops, ctx) {
  const p = pops?.querySelector('.plane');
  if (!p) return;
  p.addEventListener('click', (e) => {
    e.stopPropagation();
    if (p.classList.contains('is-flying')) return;
    p.classList.add('is-flying');
    pops.classList.add('is-flying');
    ctx.audio.play('whoosh');
    setTimeout(() => {
      p.classList.remove('is-flying');
      pops.classList.remove('is-flying');
      p.classList.add('is-back');
      setTimeout(() => p.classList.remove('is-back'), 900);
    }, 2400);
  });
}

/* ------------------------------------------------------------------ */
/* Hand-drawn circles and underlines (rough.js), drawn once the pages are in the document */
export function doodles(root) {
  root.querySelectorAll('[data-rough]').forEach((el, i) => {
    if (el.dataset.roughDone) return;
    const w = el.offsetWidth;
    const h = el.offsetHeight;
    if (!w || !h) return;
    el.dataset.roughDone = '1';
    const pad = 16;
    const NS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('class', 'rough');
    svg.setAttribute('width', w + pad * 2);
    svg.setAttribute('height', h + pad * 2);
    svg.setAttribute('aria-hidden', 'true');
    svg.style.cssText = `left:${-pad}px;top:${-pad}px`;
    const rc = rough.svg(svg);
    const o = { stroke: el.dataset.roughColor || '#2c4bd1', strokeWidth: 2.4, roughness: 1.7, bowing: 1.5, seed: 7 + i };
    const kind = el.dataset.rough;
    let node = null;
    if (kind === 'ellipse') node = rc.ellipse(w / 2 + pad, h / 2 + pad, w + 26, h + 14, o);
    else if (kind === 'underline') node = rc.line(pad, h + pad - 1, w + pad, h + pad + 3, o);
    else if (kind === 'box') node = rc.rectangle(pad - 7, pad - 5, w + 14, h + 10, o);
    else if (kind === 'strike') node = rc.line(pad - 2, h / 2 + pad + 2, w + pad + 2, h / 2 + pad - 3, o);
    if (node) svg.append(node);
    el.append(svg);
  });
}

/* ---------------- degree progress bar (computed from today's date) ---------------- */
export function degree(el) {
  const box = el.querySelector('.now');
  if (!box) return;
  const start = Date.UTC(2025, 9, 1);
  const end = Date.UTC(2028, 5, 30);
  const p = Math.min(1, Math.max(0, (Date.now() - start) / (end - start)));
  box.style.setProperty('--p', p.toFixed(3));
  box.querySelector('.now__pct').textContent = Math.round(p * 100) + '%';
  if (p >= 1) box.querySelector('.now__eta').textContent = 'Installed. Computer Science is ready to use. Mountains next.';
}
