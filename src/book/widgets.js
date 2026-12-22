import { SITES } from '../data.js';
import { seeded } from './art.js';
import { crane, dart, hamster, kirigami, star } from './origami.js';

/* Interactive bits that live on the pages. Each gets the page element (or its pop-up layer) and the shared context. */

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const list = (names) => (names.length < 2 ? names[0] : names.slice(0, -1).join(', ') + ' and ' + names[names.length - 1]);

/* run fn(0..1) for a while and keep the paper model redrawing meanwhile */
function animate(model, ms, fn, done) {
  const t0 = performance.now();
  model.busy = true;
  const step = (now) => {
    const k = Math.min(1, (now - t0) / ms);
    fn(k);
    if (k < 1) requestAnimationFrame(step);
    else {
      model.busy = false;
      done?.();
    }
  };
  requestAnimationFrame(step);
}

/* ------------------------------------------------------------------ */
/* Start here: a paper crane that flaps when you poke it */
export function craneBird(pops, book, ctx) {
  const m = book.addModel(pops, crane(pops.querySelector('.ori--crane'), { colors: ['#24523f', '#2f6a51', '#1a3f31', '#c3a062', '#3a7b60'], size: 0.86 }), { idle: true });
  pops.querySelector('[data-crane]').addEventListener('click', (e) => {
    e.stopPropagation();
    if (m.busy) return;
    ctx.audio.play('paper');
    animate(m, 1500, (k) => (m.live.beat = 1 - k));
  });
}

/* Contact: Gus, folded from one sheet. He is glad you made it this far */
export function paperGus(pops, book, ctx) {
  const colors = ['#4b5a74', '#64748f', '#38465f', '#f4f5ef', '#c9a86a', '#7a2630', '#97404a', '#13203a'];
  const m = book.addModel(pops, hamster(pops.querySelector('.ori--gus'), { colors, size: 0.7 }), { idle: true });
  const btn = pops.querySelector('[data-gus]');
  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    if (m.busy) return;
    ctx.audio.play('squeak');
    btn.classList.add('is-on');
    animate(m, 1100, (k) => (m.live.hop = 1 - k), () => btn.classList.remove('is-on'));
  });
}

/* About: the banknote has two sides */
export function banknote(el, ctx) {
  const n = el.querySelector('.note');
  n.addEventListener('click', (e) => {
    e.stopPropagation();
    n.classList.toggle('is-turned');
    ctx.audio.play('paper');
  });
}

/* About: how much of the degree is installed (computed from today's date) */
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

/* Education: the faculty and the three steps that led to it */
export function university(pops, book, wall) {
  const step = (y) => `<b>${y}</b><span>County olympiad podium</span>`;
  book.addModel(
    pops,
    kirigami(pops.querySelector('.ori--uni'), {
      wall,
      steps: [step(2023), step(2024), step(2025)],
      colors: ['#f7f8f3', '#1c4234', '#c9d0bd', '#122c22'],
    })
  );
}

/* Experience: distil the big model into a small one */
export function distil(pops, book, ctx) {
  const m = book.addModel(pops, star(pops.querySelector('.ori--star'), { colors: ['#1f474d', '#143137', '#c3a062'] }), { idle: true });
  const btn = pops.querySelector('.distil');
  const label = btn.querySelector('span');
  let small = false;
  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    if (m.busy) return;
    small = !small;
    const from = m.live.size;
    const to = small ? 0.36 : 0.82;
    const spin = m.live.spin;
    ctx.audio.play(small ? 'fold' : 'unfold');
    animate(m, 900, (k) => {
      const s = k * k * (3 - 2 * k);
      m.live.size = from + (to - from) * s;
      m.live.spin = spin + s * 3.1;
    });
    label.textContent = small ? 'Same tricks, less electricity' : 'Distil it';
    btn.classList.toggle('is-small', small);
  });
}

/* Agency: a dart that leaves and always comes back */
export function dartPlane(pops, book, ctx) {
  const host = pops.querySelector('.ori--dart');
  const sh = pops.querySelector('.ori__sh');
  book.addModel(pops, dart(host, { colors: ['#f7f8f3', '#dfe3d8', '#e6eadf'] }), { idle: true });
  let busy = false;
  pops.querySelector('[data-dart]').addEventListener('click', async (e) => {
    e.stopPropagation();
    if (busy) return;
    busy = true;
    ctx.audio.play('whoosh');
    const out = [
      { transform: 'translate3d(0,0,0) rotateZ(0deg)', easing: 'cubic-bezier(.3,0,.7,.4)' },
      { transform: 'translate3d(-46px,22px,10px) rotateZ(-4deg)', offset: 0.16, easing: 'cubic-bezier(.5,0,.8,.5)' },
      { transform: 'translate3d(420px,-260px,380px) rotateZ(-12deg)', offset: 0.6 },
      { transform: 'translate3d(1500px,-900px,900px) rotateZ(-20deg)' },
    ];
    sh.animate([{ opacity: 0.85 }, { opacity: 0 }], { duration: 500, fill: 'forwards' });
    await host.animate(out, { duration: 1500, fill: 'forwards' }).finished;
    await wait(500);
    const back = [
      { transform: 'translate3d(-1500px,-300px,700px) rotateZ(14deg)' },
      { transform: 'translate3d(-300px,40px,200px) rotateZ(6deg)', offset: 0.6, easing: 'cubic-bezier(.1,.6,.3,1)' },
      { transform: 'translate3d(0,0,0) rotateZ(0deg)' },
    ];
    const a = host.animate(back, { duration: 1500, fill: 'forwards' });
    sh.animate([{ opacity: 0 }, { opacity: 0.85 }], { duration: 600, delay: 900, fill: 'forwards' });
    await a.finished;
    host.getAnimations().forEach((x) => x.cancel());
    sh.getAnimations().forEach((x) => x.cancel());
    ctx.audio.play('paper');
    busy = false;
  });
}

/* ------------------------------------------------------------------ */
/* Research: who is lying? Dung's grounded semantics, one round at a time */
export function spyGraph(el, ctx) {
  const svg = el.querySelector('.spy__svg');
  const log = el.querySelector('.spy__log');
  const loopBtn = el.querySelector('[data-act="loop"]');
  const R = 38;
  const NODES = {
    Aria: [58, 104],
    Aidan: [192, 64],
    Sophia: [334, 96],
    Grayson: [460, 214],
    Brooklyn: [220, 236],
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
    say('An arrow means “says the other one is lying”. Click an arrow to delete it, then run the solver again.');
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
    const s = toward(x1, y1, mx, my, R + 3);
    const t = toward(x2, y2, mx, my, R + 8);
    return `M${s[0].toFixed(1)} ${s[1].toFixed(1)} Q${mx.toFixed(1)} ${my.toFixed(1)} ${t[0].toFixed(1)} ${t[1].toFixed(1)}`;
  }
  function toward(x, y, tx, ty, r) {
    const d = Math.hypot(tx - x, ty - y) || 1;
    return [x + ((tx - x) / d) * r, y + ((ty - y) / d) * r];
  }
  // a fine ring of ticks around each name, like the bezel of an instrument
  const ticks = [...Array(48)]
    .map((_, i) => {
      const a = (i / 48) * 6.2832;
      const r2 = i % 4 ? R + 4 : R + 6.5;
      return `M${(Math.cos(a) * (R + 1.5)).toFixed(1)} ${(Math.sin(a) * (R + 1.5)).toFixed(1)}L${(Math.cos(a) * r2).toFixed(1)} ${(Math.sin(a) * r2).toFixed(1)}`;
    })
    .join('');

  function draw() {
    const word = { in: 'In', out: 'Out', und: 'Undecided' };
    const wide = { in: 34, out: 40, und: 80 };
    svg.innerHTML = `
      <defs>
        <marker id="spy-ah" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0.500 L10 5 L0 9.500 L2.500 5 z" fill="#d8bd86"/></marker>
        <marker id="spy-ah-off" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0.500 L10 5 L0 9.500 L2.500 5 z" fill="#56657f"/></marker>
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
            <path class="n__ticks" d="${ticks}"/><circle r="${R}"/><text class="n__name" y="5">${n}</text>
            ${lab[n] ? `<g class="n__tag" transform="translate(0 ${-R - 17})"><rect x="${-wide[lab[n]] / 2}" y="-11" width="${wide[lab[n]]}" height="21" rx="2"/><text y="4.500">${word[lab[n]]}</text></g>` : ''}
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
      if (s.label === 'in') say(`<b>Round ${s.round}.</b> ${list(s.names)} ${has} no believable accusers, so <b class="t-in">in</b>.`);
      else if (s.label === 'out') say(`<b>Round ${s.round}.</b> ${list(s.names)} ${are} accused by someone believable, so <b class="t-out">out</b>.`);
      else say(`${list(s.names)} ${are} stuck in a loop of accusations: <b class="t-und">undecided</b>.`);
      ctx.audio.play('stamp');
      await wait(1050);
    }
    const g = L.Grayson;
    const verdict =
      g === 'in'
        ? '<b>Yes</b>, Grayson is telling the truth.'
        : g === 'out'
          ? '<b>No</b>. Grayson is lying. (Sorry, Grayson.)'
          : '<b>Undecided</b>. Even the solver shrugs.';
    say(`${verdict} Nothing changes any more: that’s the fixed point.`);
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
    if (g && !running && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault();
      e.stopPropagation();
      const i = +g.dataset.i;
      toggleEdge(i);
      svg.querySelector(`.e[data-i="${i}"]`)?.focus(); // the graph was redrawn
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
/* VerbaScore: the call as a paper waveform that stands on the page, and its (terrible) grade */
const TURNS = [
  { len: 0.18, by: 'rep', s: '+0.4' },
  { len: 0.1, by: 'cli', s: '0.0' },
  { len: 0.28, by: 'rep', s: '+0.3' },
  { len: 0.16, by: 'cli', s: '−0.4' },
  { len: 0.28, by: 'rep', s: '−0.8' },
];
export function waveform(n) {
  const r = seeded('yacht');
  let html = '';
  let t = 0;
  let acc = TURNS[0].len;
  for (let i = 0; i < n; i++) {
    const x = (i + 0.5) / n;
    while (x > acc && t < TURNS.length - 1) acc += TURNS[++t].len;
    const start = acc - TURNS[t].len;
    const u = (x - start) / TURNS[t].len; // position inside this turn
    const env = Math.sin(Math.PI * Math.min(1, Math.max(0.04, u))) ** 0.6;
    const h = 8 + env * (TURNS[t].by === 'rep' ? 62 : 36) * (0.42 + 0.58 * r());
    html += `<i class="${TURNS[t].by}" data-t="${t}" style="--h:${h.toFixed(0)}px;--i:${i}"></i>`;
  }
  return html;
}
/* blank until graded: the values only exist once the model has said something */
export function callReport(graded = false) {
  const v = (t) => (graded ? t : '');
  return `
    <div class="call__score"><b>${graded ? 38 : '&nbsp;'}</b><span>out of 100</span></div>
    <div class="call__rows"><dl>
      <div><dt>Stage</dt><dd>${v('Discovery: skipped')}</dd></div>
      <div><dt>Talk time</dt><dd>${v('Rep 74%, aim for under 55%')}</dd></div>
      <div><dt>Sentiment</dt><dd>${v('From +0.4 down to −0.8')}</dd></div>
      <div><dt>Off-topic</dt><dd>${v('Minus 5, unsolicited yachts')}</dd></div>
    </dl>
    <p>${graded ? 'Coach’s note: ask what they need before selling a yacht.' : 'Not graded yet. The model is stretching.'}</p></div>`;
}

export function callGrader(el, pops, ctx) {
  const lines = [...el.querySelectorAll('.call__log li')];
  const strips = [...pops.querySelectorAll('.wave i')];
  const card = el.querySelector('.call__card');
  const btn = el.querySelector('[data-act="grade"]');
  let busy = false;
  let graded = false;

  btn.addEventListener('click', async () => {
    if (busy) return;
    if (graded) {
      lines.forEach((l) => (l.classList.remove('is-scored'), delete l.dataset.s));
      strips.forEach((s) => s.classList.remove('is-on'));
      card.classList.remove('is-on');
      card.innerHTML = callReport();
      btn.textContent = 'Grade this call';
      graded = false;
      ctx.audio.play('paper');
      return;
    }
    busy = true;
    btn.disabled = true;
    btn.textContent = 'Listening…';
    for (let i = 0; i < lines.length; i++) {
      strips.forEach((s) => +s.dataset.t === i && s.classList.add('is-on'));
      lines[i].dataset.s = TURNS[i].s;
      lines[i].classList.add('is-scored');
      ctx.audio.play('tick');
      await wait(360);
    }
    card.innerHTML = callReport(true);
    card.classList.add('is-on');
    ctx.audio.play('stamp');
    btn.textContent = 'Clear the grade';
    btn.disabled = false;
    busy = false;
    graded = true;
  });
}

/* ------------------------------------------------------------------ */
/* Synthetix Alpha: the LLM proposes, the risk gates dispose */
const PROPOSALS = [
  {
    trade: 'Buy 10,000 $MEME',
    why: '“Confidence: 110%. The vibes are immaculate.”',
    gates: [['Confidence up to 100%', false], ['Position under 5%', false], ['Daily loss limit', true], ['Two approvals', null]],
  },
  {
    trade: 'Buy 2 SPY put spreads, 30 days',
    why: '“A small hedge before earnings. Thesis attached.”',
    gates: [['Confidence up to 100%', true], ['Position under 5%', true], ['Daily loss limit', true], ['Two approvals', true]],
  },
  {
    trade: 'Sell everything',
    why: '“The news felt sad.”',
    gates: [['Confidence up to 100%', true], ['Position under 5%', true], ['Turnover limit', false], ['Two approvals', null]],
  },
];
export function riskGates(el, ctx) {
  const trade = el.querySelector('.gates__trade');
  const why = el.querySelector('.gates__why');
  const track = el.querySelector('.track');
  const posts = [...el.querySelectorAll('.post')];
  const stamp = el.querySelector('.gates__stamp');
  let i = 0;
  let busy = false;

  function show() {
    const p = PROPOSALS[i];
    trade.textContent = p.trade;
    why.textContent = p.why;
    posts.forEach((post, k) => {
      post.className = 'post';
      post.querySelector('span').textContent = p.gates[k][0];
    });
    track.style.setProperty('--at', '0');
    track.classList.remove('is-stopped');
    stamp.className = 'gates__stamp stamp';
    stamp.textContent = '';
  }
  // the proposal rolls along the rail; a gate opens for it, or it doesn't
  async function run() {
    if (busy) return;
    busy = true;
    show();
    await wait(80);
    let ok = true;
    for (let k = 0; k < posts.length; k++) {
      const pass = PROPOSALS[i].gates[k][1];
      track.style.setProperty('--at', String(k + 0.72));
      await wait(430);
      posts[k].classList.add(pass ? 'is-open' : 'is-shut');
      ctx.audio.play(pass ? 'tick' : 'error');
      if (!pass) {
        track.classList.add('is-stopped');
        ok = false;
        break;
      }
      await wait(240);
    }
    if (ok) track.style.setProperty('--at', '4.6');
    await wait(320);
    stamp.textContent = ok ? 'Approved, on paper' : 'Rejected';
    stamp.classList.add(ok ? 'stamp--green' : 'stamp--ox', 'is-in');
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
/* Toolbox: a box of index cards; one at a time comes up */
export function cardFile(el, ctx) {
  const cards = [...el.querySelectorAll('.fcard')];
  const set = (c, up) => {
    c.classList.toggle('is-up', up);
    c.querySelector('.fcard__h').setAttribute('aria-expanded', String(up));
    c.querySelector('.fcard__d').inert = !up;
  };
  cards.forEach((c) => {
    set(c, false);
    c.querySelector('.fcard__h').addEventListener('click', () => {
      const up = !c.classList.contains('is-up');
      cards.forEach((o) => set(o, o === c && up));
      ctx.audio.play(up ? 'slide' : 'paper');
    });
  });
}

/* Toolbox: labels you can turn over (click) and move (drag) */
export function tags(el, book, ctx) {
  for (const s of el.querySelectorAll('.tag')) {
    let st = null;
    // the back is wider than the front: slide it sideways if it would run off the page
    const back = s.querySelector('.tag__b');
    const settle = () => {
      let x = +(s.dataset.dx || 0) + s.offsetWidth / 2;
      for (let n = s; n && n !== el; n = n.offsetParent) x += n.offsetLeft;
      const half = back.offsetWidth / 2;
      const lo = 24 + half;
      const hi = el.offsetWidth - 24 - half;
      s.style.setProperty('--bx', (Math.min(hi, Math.max(lo, x)) - x).toFixed(1) + 'px');
    };
    const flip = () => {
      settle();
      s.classList.toggle('is-turned');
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
      } else if (e.type === 'pointerup') flip();
      st = null;
    };
    s.addEventListener('pointerup', up);
    s.addEventListener('pointercancel', up);
    s.addEventListener('click', (e) => e.detail === 0 && flip()); // keyboard
  }
}

/* ------------------------------------------------------------------ */
/* Websites: the stamps on the left page pick a postcard on the right */
export function stampAlbum(el, ctx) {
  const load = () => el.querySelectorAll('[data-thumb]').forEach((i) => ((i.style.backgroundImage = `url(${i.dataset.thumb})`), i.removeAttribute('data-thumb')));
  ctx.bus.addEventListener('here', (e) => e.detail >= 8 && load());
  ctx.book?.on?.((type, d) => type === 'spread' && d >= 9 && load());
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
    [0, 0, 0],
    [9, 9, 1.6],
    [-8, 14, -1.8],
    [6, 19, 0.9],
    [-5, 23, -0.7],
    [6, 26, 1.2],
    [-6, 28, -1],
    [3, 30, 0.6],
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
          <span class="pc__label"><b>${s.name}</b><i>${s.kind}</i></span>
        </div>
        <div class="pc__b">
          <div class="pc__msg">
            <p>Dear reader,</p>
            <p>${s.text}</p>
            <p>${s.quip}</p>
            <p class="pc__sig">C.</p>
          </div>
          <div class="pc__side">
            <span class="pc__stamp"><b>${s.name}</b></span>
            <span class="pc__post">Visited<b>${s.host.split('.')[0].replace('farmacieveterinara', 'vremevet')}</b></span>
            <span class="pc__to">To anyone who needs a website</span>
            <a class="pc__url" href="${s.url}" target="_blank" rel="noopener">${s.host}</a>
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
    count.textContent = `${top + 1} of ${SITES.length}`;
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
        <header><b id="lb-title"></b><span class="lightbox__kind"></span><a class="lightbox__visit" target="_blank" rel="noopener"></a><button type="button" class="lightbox__x" aria-label="Close"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4.500 4.500l11 11M15.500 4.500l-11 11"/></svg></button></header>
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
    addEventListener('keydown', (e) => lb.classList.contains('is-open') && e.key === 'Escape' && (e.stopImmediatePropagation(), close()), true);
    lb.addEventListener('click', (e) => (e.target === lb || e.target.closest('.lightbox__x')) && close());
    lb.addEventListener('keydown', (e) => e.stopPropagation());
    lb.addEventListener('wheel', (e) => e.stopPropagation(), { passive: true });
  }
  lb.querySelector('#lb-title').textContent = site.name;
  lb.querySelector('.lightbox__kind').textContent = site.kind;
  const v = lb.querySelector('.lightbox__visit');
  v.href = site.url;
  v.textContent = `Visit ${site.host}`;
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
/* Contact: coupons that clip off the bond and grow back */
export function coupons(el, ctx) {
  el.querySelectorAll('.coupon').forEach((t) =>
    t.addEventListener('click', () => {
      if (t.classList.contains('is-cut')) return;
      t.classList.add('is-cut');
      ctx.audio.play('tear');
      setTimeout(() => {
        t.classList.remove('is-cut');
        t.classList.add('is-new');
        setTimeout(() => t.classList.remove('is-new'), 700);
      }, 2600);
    })
  );
}

/* ------------------------------------------------------------------ */
/* Security features that reward curiosity: the microprint, and the ink that needs the dark */
export function smallPrint(book, ctx) {
  let t = 0;
  book.root.addEventListener('pointerover', (e) => {
    clearTimeout(t);
    if (e.target.closest?.('.uv span') && document.documentElement.classList.contains('lights-off')) ctx.eggs.find('uv');
    if (e.target.closest?.('.micro') && ctx.isZoomed?.()) t = setTimeout(() => ctx.eggs.find('print'), 450);
  });
  book.root.addEventListener('click', (e) => {
    if (e.target.closest?.('.micro') && ctx.isZoomed?.()) ctx.eggs.find('print');
  });
}
