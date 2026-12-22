import { ME, SECTIONS, SITES } from '../data.js';
import { EGGS } from '../ui/eggs.js';
import { barleycornURL, contourMap, crest, facade, MARK, ridgePlot, rosetteVar, signature, wavesURL, hypeCycle } from './art.js';
import * as W from './widgets.js';

/*
  The notebook's content. 11 leaves (cover + 10 sheets) and the page glued inside the back cover:
  spread k shows the back of leaf k-1 on the left and the front of leaf k on the right.
  Each section's bookmark hangs off the leaf whose spread starts that section.

  A page is { cls, html, pops?, folds?, dark?, mount? }. `pops` stand up from the paper, `folds` open
  (see folds.js for the kinds). Everything is laid out on a 600 x 840 sheet.
*/

const ros = (label, cls = '', lg = false) => `<i class="ros ${cls}" style="--m:var(${rosetteVar(label, lg)})" aria-hidden="true"></i>`;
const ext = (href, text, cls = 'link') => `<a class="${cls}" href="${href}" target="_blank" rel="noopener">${text}</a>`;
const opens = (text) => `<span class="opens">${text}${MARK.open}</span>`;
const uv = (x, y, text, r = -4, w = 420) => `<div class="uv" aria-hidden="true"><span style="left:${x}px;top:${y}px;width:${w}px;transform:rotate(${r}deg)">${text}</span></div>`;

/* microprint: from a distance it is a thin rule, zoomed in it is a sentence */
const MICRO = {
  'Start here': 'You zoomed in on a line. That is exactly the kind of person this notebook was made for. ',
  About: 'Genuine Ciprian. Accept no distilled versions. If in doubt, ask about the hamster. ',
  Education: 'Half a second is a very long time when you are the test case. ',
  Research: 'Grayson says his account was hacked. Grayson would say that. ',
  Experience: 'Must run offline. Must be small. Must not become sentient during the demo. ',
  Agency: 'Please make this line of text bigger. Best regards, the client. ',
  Projects: 'No yachts were sold in the making of this page. ',
  Toolbox: 'It works on my machine. My machine is now your machine. That is Docker. ',
  Life: 'Gus was here. The tomato was also here, briefly. ',
  Websites: 'This line is fully responsive. ',
  Contact: 'You have read the small print and are now legally required to say hello. ',
};
const head = (label) => `
  <header class="rh" aria-hidden="true">${ros(label)}<span>${label}</span><i class="micro">${MICRO[label].repeat(9)}</i></header>`;
const folio = (n) => `<span class="folio" aria-hidden="true">${n}</span>`;

export function buildBook(ctx) {
  ctx.bus = new EventTarget();
  const root = document.documentElement.style;
  root.setProperty('--barley', barleycornURL({ color: '#d8bd86', cell: 40, width: 0.55 }));
  root.setProperty('--plait', wavesURL({ color: '#24523f', w: 96, h: 18, strands: 5, width: 0.7 }));
  root.setProperty('--plait-foil', wavesURL({ color: '#d8bd86', w: 96, h: 18, strands: 5, width: 0.7 }));

  /* ================= cover ================= */
  const cover = {
    cls: 'cover',
    html: `
      <div class="cv">
        ${ros('Cover', 'cv__ros', true)}
        <i class="cv__frame"></i>
        <i class="holo"><i></i></i>
        <h1 class="cv__title">Lab<br>Notebook</h1>
        <p class="cv__sub">Experiments in machine learning,<br>websites and mild chaos</p>
        <p class="cv__name">Ciprian-Minodor Mitoceanu<span>Volume 2026. If lost, see inside.<br>Reward: one tomato.</span></p>
        <div class="cameo" aria-hidden="true">${crest({ gap: '#133126' })}<span>Gus, Chief Compute Officer</span></div>
      </div>`,
  };

  const insideCover = {
    cls: 'endpaper is-navy',
    html: `
      ${ros('Cover', 'end__ros', true)}
      <div class="plate">
        <span class="plate__ex">Ex libris</span>
        <b class="plate__n">Ciprian-Minodor Mitoceanu</b>
        <span class="plate__a">Faculty of Mathematics and Computer Science<br>University of Bucharest, Romania</span>
        <i class="plait"></i>
        <span class="plate__r">If found, please return. The reward is one (1) cherry tomato, handed over in person by Gus, Head of Rewards.</span>
      </div>
      <div class="pocket">
        <a class="pocket__card" href="${ME.resume}" target="_blank" rel="noopener">
          <span class="pocket__k">The serious version</span>
          <b>Resume</b>
          <span class="pocket__go">Open the PDF in a new tab ${MARK.open}</span>
        </a>
        <div class="pocket__front" aria-hidden="true"><i class="plait plait--foil"></i><span>Important documents</span></div>
      </div>`,
    dark: true,
    folds: [
      {
        kind: 'letter', id: 'howto', x: 96, y: 386, w: 408, h: 132, cls: 'howto', solo: true,
        label: 'Unfold: how to read this notebook',
        cover: `<i class="seal">${ros('Start here')}</i><b class="howto__t">How to read this notebook</b>${opens('Unfold')}`,
        top: `<div class="howto__in"><h3>How to read this notebook</h3><p><b>Scroll</b>, press the arrow keys, or <b>drag a page</b> by its edge, like real paper. The <b>cloth bookmarks</b> jump straight to a section.</p></div>`,
        mid: `<div class="howto__in"><p>Text too small? Press <kbd>Z</kbd> and the page comes to you. Wherever you see ${MARK.open} the paper <b>opens</b>.</p><p>Everything on the desk can be clicked. A hamster is hiding.</p></div>`,
        bot: `<div class="howto__in"><h4>Is this notebook genuine?</h4><p>Tilt it: the thread on the cover changes colour. Zoom in: the thin lines are sentences. Pull the lamp’s chain: some ink only shows in the dark.</p></div>`,
      },
    ],
  };

  /* ================= start here ================= */
  const toc = SECTIONS.filter((s) => s.tone)
    .map(
      (s) => `<li><button type="button" data-go="${s.spread}">${ros(s.label)}<b>${s.label}</b><span>${s.about}</span><em>${2 * (s.spread - 1)}</em></button></li>`
    )
    .join('');
  const title = {
    cls: 'pg-title',
    html: `
      ${head('Start here')}
      <p class="title__pre">The lab notebook of</p>
      <h1 class="title__name">Ciprian-Minodor<br>Mitoceanu</h1>
      <p class="title__role">Computer Science at the University of Bucharest. NLP researcher, web agency founder, hamster owner.</p>
      <nav class="toc" aria-label="Contents"><ol>${toc}</ol></nav>
      ${uv(120, 330, 'You found the ink that only shows in the dark. There is more of it.', -5, 400)}
      ${folio(1)}`,
    pops: `
      <i class="ori__sh" style="left:366px;top:282px;width:170px;height:60px"></i>
      <div class="ori ori--crane" style="left:458px;top:320px"></div>
      <button type="button" class="ori__hit" data-crane style="left:366px;top:226px;width:188px;height:116px" aria-label="A paper crane. Click it and it flaps its wings."></button>`,
    mount: (el, book, pops) => W.craneBird(pops, book, ctx),
  };

  /* ================= about ================= */
  const hello = {
    cls: 'pg-hello',
    html: `
      ${head('About')}
      <h2 class="t0">Hello, world.</h2>
      <figure class="photo hello__pic">
        <img src="./img/ciprian.webp" alt="Portrait of Ciprian, smiling, in a striped shirt" />
        <figcaption>Me, moments before “just one more epoch”. An actual human, not a stock photo.</figcaption>
      </figure>
      <p class="lede hello__lede">I’m Ciprian, a Computer Science student at the University of Bucharest who likes problems that fight back.</p>
      <p>I build AI systems where the model does the clever part and <mark>something deterministic holds the strings</mark>: LLMs that extract, solvers that decide, risk gates that say “no”.</p>
      <p>Before research I ran a web agency (since I was sixteen), so I can also make things look good and ship them. Usually not on a Friday.</p>
      <div class="route0">
        <b>In a hurry? The short route</b>
        <span><button type="button" data-go="4">Research</button><button type="button" data-go="7">Projects</button>${ext(ME.resume, 'Resume (PDF)')}</span>
      </div>
      ${folio(2)}`,
    folds: [
      {
        kind: 'letter', id: 'minodor', x: 46, y: 622, w: 300, h: 94, cls: 'dict',
        label: 'Unfold the definition of Minodor',
        cover: `<p class="dict__w">Mi·no·dor <i>/mi-no-ˈdor/</i></p><p class="dict__s">noun, and my middle name</p>${opens('Define')}`,
        mid: `<p class="dict__w">Mi·no·dor <i>/mi-no-ˈdor/</i></p><p class="dict__s">noun, and my middle name</p>`,
        bot: `<ol class="dict__d"><li>Sounds like a fantasy wizard.</li><li>Is not a wizard. Has read all the books, though.</li></ol>`,
      },
    ],
  };

  const gauge = (label, v) =>
    `<div class="gauge" style="--v:${v}"><span>${label}</span><i><b></b></i><em>${Math.round(v * 100)}</em></div>`;
  const note = {
    cls: 'pg-note',
    html: `
      ${head('About')}
      <button type="button" class="note" aria-label="A banknote with an engraved portrait of Ciprian. Click to turn it over.">
        <span class="note__in">
          <span class="note__f">
            ${ros('About', 'note__ros', true)}
            <i class="note__portrait"></i>
            <b class="note__no note__no--a">10</b><b class="note__no note__no--b">10</b>
            <span class="note__bank">Lab Notebook of Bucharest</span>
            <span class="note__val">Ten epochs</span>
            <span class="note__law">Legal tender for all debts, technical debt included</span>
            <span class="note__sig">${signature()}<small>Builder and researcher</small></span>
            <span class="note__ser">CM 0001 2026</span>
            <i class="note__thread holo"><i></i></i>
          </span>
          <span class="note__b">
            <span class="note__gus">${crest({ gap: '#e7ecdf' })}</span>
            <span class="note__facts">
              <span><small>Species</small>Homo debuggens</span><span><small>Fuel</small>Coffee and risotto</span>
              <span><small>Weakness</small>Fantasy marathons at 1 a.m.</span><span><small>Sidekick</small>Gus the hamster</span>
            </span>
            <b class="note__no note__no--a">10</b>
          </span>
        </span>
      </button>
      <p class="note__hint">${MARK.turn}Turn the note over</p>
      <h3 class="t3">Instrument readings</h3>
      <div class="gauges">
        ${gauge('Problem solving', 0.93)}
        ${gauge('Debugging at 2 a.m.', 0.86)}
        ${gauge('Coffee tolerance', 0.99)}
        ${gauge('Patience with CSS', 0.71)}
        ${gauge('Sleep schedule', 0.17)}
      </div>
      <div class="now">
        <p class="now__t"><b>Installing Computer Science</b><em class="now__pct">0%</em></p>
        <div class="now__bar"><i></i></div>
        <div class="now__yrs" aria-hidden="true"><span>2025</span><span>2026</span><span>2027</span><span>2028</span></div>
        <p class="now__eta">Done in June 2028. Please do not turn off the student.</p>
      </div>
      ${uv(70, 372, 'Genuine Ciprian. Accept no distilled versions.', -6, 440)}
      ${folio(3)}`,
    mount: (el) => {
      W.degree(el);
      W.banknote(el, ctx);
    },
  };

  /* ================= education ================= */
  const timeline = [
    ['2022', '“Mihai Eminescu” National College, Botoșani', 'Mathematics and Computer Science. First C++ program, first segfault. Same afternoon.'],
    ['2023', 'Starts a web agency, at sixteen', 'Learns that clients read WhatsApp, not email.'],
    ['2023–25', 'County olympiad podium, three years running', 'The podium started recognising me.'],
    ['2025', 'National Olympiad in Informatics (ONI)', 'Qualified. Met people who do dynamic programming for fun. Became one.'],
    ['2025', 'University of Bucharest, Mathematics and CS', 'BSc in Computer Science. Admission score: a perfect 10.'],
    ['2028', 'Graduation (expected)', 'The ruler on the desk says it’s still far.'],
  ];
  const origin = {
    cls: 'pg-origin',
    html: `
      ${head('Education')}
      <h2 class="t1">Origin story</h2>
      <ol class="tl">${timeline.map(([y, h, p]) => `<li><b class="tl__y">${y}</b><div><h4>${h}</h4><p>${p}</p></div></li>`).join('')}</ol>
      ${folio(4)}`,
    folds: [
      {
        kind: 'letter', id: 'news', x: 46, y: 662, w: 390, h: 132, cls: 'news', solo: true,
        label: 'Unfold the newspaper',
        cover: `<span class="news__mast">The Daily Gradient</span><span class="news__meta"><span>Botoșani edition</span><span>Price: one coffee</span></span>${opens('Read the front page')}`,
        top: `<span class="news__mast">The Daily Gradient</span><span class="news__meta"><span>Botoșani edition</span><span>Price: one coffee</span></span><h4 class="news__h">Local teen opens web agency; parents still unsure what he does</h4>`,
        mid: `<p class="news__p">Sources close to the family confirm he “does something with computers”. The agency has since shipped more than 40 projects in six countries. His mother asks whether he has eaten.</p>`,
      },
    ],
  };

  const ONI = `<svg viewBox="0 0 120 120" aria-hidden="true"><defs><path id="oni-arc" d="M60 60m-43 0a43 43 0 1 1 86 0a43 43 0 1 1 -86 0"/></defs>
    <g fill="none" stroke="currentColor"><circle cx="60" cy="60" r="56" stroke-width="2.4"/><circle cx="60" cy="60" r="51.5" stroke-width=".9"/><circle cx="60" cy="60" r="34" stroke-width=".9"/><path d="M26 74h68M26 46h68" stroke-width="1.2"/></g>
    <text font-size="10.2" letter-spacing=".6" fill="currentColor" font-weight="600"><textPath href="#oni-arc" startOffset="1">National Olympiad in Informatics, qualified,</textPath></text>
    <text x="60" y="57" text-anchor="middle" class="oni__a" fill="currentColor">ONI</text><text x="60" y="70.5" text-anchor="middle" class="oni__b" fill="currentColor">2025</text></svg>`;
  const trophy = {
    cls: 'pg-trophy',
    html: `
      ${head('Education')}
      <h2 class="t1">Small hall<br>of fame</h2>
      <span class="oni" aria-label="Stamp: qualified for the National Olympiad in Informatics, 2025">${ONI}</span>
      <dl class="fame">
        <div><dt>10<small>/10</small></dt><dd>Admission score at the University of Bucharest. Perfect. I checked twice.</dd></div>
        <div><dt>32<small>/324</small></dt><dd>Ranked in my year, with a 9.80 average, on the Honours / Olympiad track.</dd></div>
        <div><dt>3<small>rd</small></dt><dd>Prize at the UniBuc Mathematics and Computer Science Contest, 2025.</dd></div>
      </dl>
      ${folio(5)}`,
    pops: `
      <i class="ori__sh" style="left:52px;top:640px;width:500px;height:190px"></i>
      <div class="ori ori--uni" style="left:302px;top:716px"></div>`,
    mount: (el, book, pops) => W.university(pops, book, facade()),
  };

  /* ================= research ================= */
  const argpart = {
    cls: 'pg-arg',
    html: `
      ${head('Research')}
      <p class="meta">Undergraduate researcher, NLP. University of Bucharest, since November 2026, supervised by Sergiu Nisioi</p>
      <h2 class="t2">Can a 4B model catch a spy?</h2>
      <p>The <b>PART shared task</b> at ArgMining 2027 is a set of logic puzzles: a few characters, each accusing someone else. Who can you believe? Big LLMs get lost in the loops. Small ones get lost faster.</p>
      <p>So we split the job. <b>Qwen3.5-4B</b> reads the story and only writes down <i>who attacks whom</i>. A <b>deterministic solver</b> (Dung’s grounded semantics, 1995: older than me, still undefeated) does the logic.</p>
      <div class="ranks">
        <div><b>5<sup>th</sup></b><span>of 27 teams<br>in Task 2</span></div>
        <div><b>8<sup>th</sup></b><span>of 27 teams<br>in Task 1</span></div>
        <ul><li><b>471,866</b> cached LLM calls</li><li><b>191.5</b> minutes on one A100</li><li><b>0</b> crashes, <b>0</b> fine-tuning</li></ul>
      </div>
      ${ext('https://github.com/ciprian-mx/Parameterized-Argumentative-Reasoning', 'Read the code on GitHub', 'link arg__link')}
      ${uv(40, 420, 'Spoiler: it’s Grayson.', -8, 420)}
      ${folio(6)}`,
    folds: [
      {
        kind: 'strip', id: 'pipeline', x: 46, y: 562, w: 172, h: 208, cls: 'pipe', solo: true,
        label: 'Unfold the pipeline, from story to verdict in five steps',
        cover: `${ros('Research', 'pipe__ros')}<b class="pipe__t">The pipeline</b><span class="pipe__s">Story to verdict in five folds</span>${opens('Unfold')}`,
        panels: [
          ['Read', 'the puzzle. Aloud, if nobody is around.'],
          ['Extract', 'claims and attacks with Qwen3.5-4B, as JSON.'],
          ['Align', 'the names: “Brookyln” is probably Brooklyn (Levenshtein).'],
          ['Solve', 'with grounded semantics, until nothing changes: a fixed point.'],
          ['Answer', 'yes or no, and label everyone along the way.'],
        ]
          .map(([b, t], i) => `<span class="pipe__n">${i + 1}</span><b class="pipe__h">${b}</b><p>${t}</p>`)
          .concat(`<b class="pipe__h pipe__h--end">The LLM never decides.</b><p>It only takes notes. Very good notes, but notes.</p>`),
      },
      {
        kind: 'lift', id: 'rag', x: 238, y: 562, w: 304, h: 98, cls: 'lid',
        label: 'Lift the flap: also in the lab',
        cover: `<b>Also in the lab</b><span>Trustworthy RAG for Romanian</span>${opens('Lift')}`,
        inside: `<p>Technical and regulatory documents, with hallucination detection. For SCSS 2027.</p>`,
      },
      {
        kind: 'lift', id: 'next-up', x: 238, y: 672, w: 304, h: 98, cls: 'lid lid--navy',
        label: 'Lift the flap: next up',
        cover: `<b>Next up</b><span>Mechanistic interpretability</span>${opens('Lift')}`,
        inside: `<p>Looking inside the model while it solves logic puzzles. Just started. Ask me in a month.</p>`,
      },
    ],
  };

  const spy = {
    cls: 'pg-spy is-navy',
    html: `
      ${head('Research')}
      <h2 class="t2">Catch the spy</h2>
      <p class="spy__story">Sophia and Brooklyn both say Grayson is lying. Aidan says Sophia is lying. Aria says Aidan is lying. Grayson says his account was hacked.</p>
      <p class="spy__q">So, is Grayson telling the truth?</p>
      <div class="spy" data-ui>
        <svg class="spy__svg" viewBox="0 0 520 300" role="img" aria-label="Who accuses whom: an attack graph between five characters"></svg>
        <div class="spy__ctrl">
          <button type="button" class="btn btn--foil" data-act="solve">Run the solver</button>
          <button type="button" class="btn" data-act="loop">Add a liar loop</button>
          <button type="button" class="btn" data-act="reset">Reset</button>
        </div>
        <p class="spy__log" aria-live="polite"></p>
        <p class="spy__legend"><span class="lg lg--in">In: believable</span><span class="lg lg--out">Out: defeated</span><span class="lg lg--und">Undecided</span></p>
      </div>
      ${folio(7)}`,
    mount: (el) => W.spyGraph(el, ctx),
  };

  /* ================= experience ================= */
  const cot = {
    cls: 'pg-cot',
    html: `
      ${head('Experience')}
      <p class="meta">Project manager intern at Code of Talent, November to December 2026</p>
      <h2 class="t1">Make the AI<br>smaller</h2>
      <p class="lede cot__lede">LunarAI: describe a task in plain words, get a small distilled language model (1.5B to 8B) you can run yourself with Docker or Ollama.</p>
      <p>I wrote the business requirements: who it’s for (GDPR-constrained clinics, B2B teams, SMEs), SMART KPIs (up to <b>80% lower inference cost</b>), an MVP roadmap and a risk register. Then MoSCoW, sprints, Trello and Figma until the plan looked like a product.</p>
      <ol class="journey" aria-label="User journey">
        <li>Structured input</li><li>Synthetic data</li><li>Distillation</li><li>LLM as a judge</li><li>Packaging</li>
      </ol>
      <p class="aside cot__note">The model got smaller. The document did not.</p>
      ${uv(70, 210, 'Hidden requirement: must also run on a potato.', -5, 330)}
      ${folio(8)}`,
    pops: `
      <i class="ori__sh" style="left:426px;top:216px;width:108px;height:48px"></i>
      <div class="ori ori--star" style="left:480px;top:192px"></div>
      <button type="button" class="ori__hit distil" style="left:410px;top:120px;width:140px;height:172px" aria-label="A folded paper star: the big teacher model. Click to distil it."><span>Distil it</span></button>`,
    folds: [
      {
        kind: 'gate', id: 'moscow', x: 126, y: 612, w: 348, h: 176, cls: 'moscow', solo: true,
        label: 'Open the plan: must, should, could, won’t',
        covers: [`<b class="moscow__t">The</b>`, `<b class="moscow__t">plan</b>${opens('Open')}`],
        inside: `<div class="moscow__in"><h4>Should</h4><p>Install with one click, in Docker.</p><h4>Could</h4><p>Have a pretty dashboard.</p></div>`,
        left: `<div class="moscow__in"><h4>Must</h4><p>Run offline.</p><p>Keep GDPR happy.</p></div>`,
        right: `<div class="moscow__in"><h4>Won’t</h4><p>Become Skynet. We checked with legal.</p></div>`,
      },
    ],
    mount: (el, book, pops) => W.distil(pops, book, ctx),
  };

  const ddList = [
    'Is the tech real?',
    'Does it scale past the demo?',
    'Is “AI-powered” doing any work in that sentence?',
    'Could the CTO explain it to a rubber duck?',
    'Would I bet my own coffee money on it?',
  ];
  const check = (t) =>
    `<label class="dd"><input type="checkbox" /><i aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M3 13 L9 19 L21 4"/></svg></i><span>${t}</span></label>`;
  const vc = {
    cls: 'pg-vc',
    html: `
      ${head('Experience')}
      <p class="meta">Venture capital analyst at Underline Ventures, July to October 2026</p>
      <h2 class="t1">Due diligence</h2>
      <p>Technical due diligence on deep-tech startups: long calls with CTOs, deep-dives into how things actually work, and memos for the investment committee.</p>
      <p class="lede">My job was to ask “but does it work?”, politely, several times.</p>
      <div class="hype">${hypeCycle()}</div>
      <div class="tutor">
        <p class="meta">Informatics tutor, 2026</p>
        <p>Prepared a student for the University of Bucharest admission exam. We explained recursion to each other until it worked.</p>
      </div>
      ${folio(9)}`,
    folds: [
      {
        kind: 'letter', id: 'memo', x: 58, y: 490, w: 496, h: 142, cls: 'memo', solo: true,
        label: 'Unfold the due diligence memo',
        cover: `<i class="seal seal--ox">${ros('Experience')}</i><b class="memo__t">To the investment committee</b><span class="memo__s">Five questions for any startup</span>${opens('Break the seal')}`,
        top: `<div class="memo__in"><h3>Five questions for any startup</h3><p>Tick them off. Be honest: the duck is watching.</p>${check(ddList[0])}</div>`,
        mid: `<div class="memo__in" data-ui>${check(ddList[1])}${check(ddList[2])}${check(ddList[3])}</div>`,
        bot: `<div class="memo__in">${check(ddList[4])}<p class="memo__v">Five out of five? Send the deck. Fewer? Send questions, with kind regards.</p></div>`,
      },
    ],
  };

  /* ================= agency ================= */
  const founder = {
    cls: 'pg-founder is-green',
    html: `
      ${ros('Agency', 'founder__ros', true)}
      ${head('Agency')}
      <p class="meta">Founder of Enkidu Media, Leadilize and Halcyon Media Production LLC, since February 2023</p>
      <h2 class="t1">Founder mode</h2>
      <p class="lede">Started at sixteen in Botoșani, with a laptop and a suspicious amount of confidence.</p>
      <dl class="nums">
        <div><dt>40+</dt><dd>client websites and campaigns</dd></div>
        <div><dt>6</dt><dd>countries</dd></div>
        <div><dt>6</dt><dd>people on the team</dd></div>
        <div><dt>$30k</dt><dd>revenue</dd></div>
      </dl>
      <p>Websites, online shops and ad campaigns for clinics, schools, artists, NGOs, holiday homes and a veterinary pharmacy. I did sales, design, code, deadlines and the occasional 11 p.m. “tiny change”.</p>
      <a class="bcard" href="https://enkidumedia.com/" target="_blank" rel="noopener">
        ${ros('Agency')}<b>Enkidu Media</b><span>Websites, ads and branding</span><em>enkidumedia.com</em>
      </a>
      <p class="aside founder__note">Eight of them sent postcards. They’re <button type="button" data-go="10">at the back</button>.</p>
      ${folio(10)}`,
  };

  const lessonsList = [
    ['“Can you make the logo bigger?”', 'Not a question. It’s a lifestyle.'],
    ['“Just a small change.”', 'Never small. Multiply the estimate by three.'],
    ['“I sent you an email.”', 'Clients don’t read email. They read WhatsApp, at 11 p.m.'],
    ['“The font is broken.”', 'Romanian diacritics always find the one font without “ș”.'],
    ['“It’s a quick fix.”', 'Back up before the quick fix. Especially the quick fix.'],
    ['“When is it done?”', 'Ship it, make it pretty, make it fast. Then ship again.'],
  ];
  const lessons = {
    cls: 'pg-lessons',
    html: `
      ${head('Agency')}
      <h2 class="t1">Things clients<br>taught me</h2>
      <p class="lessons__intro">Six sentences I have heard more than once. Unfold one to read what I learned from it.</p>
      <div class="lands" aria-hidden="true">${lessonsList.map(() => '<i></i>').join('')}</div>
      ${uv(130, 560, 'The logo got bigger. It is always bigger.', -5, 400)}
      ${folio(11)}`,
    pops: `
      <i class="ori__sh" style="left:372px;top:262px;width:170px;height:54px"></i>
      <div class="ori ori--dart" style="left:456px;top:250px"></div>
      <button type="button" class="ori__hit" data-dart style="left:352px;top:186px;width:206px;height:132px" aria-label="A paper plane. Click to launch it."></button>`,
    folds: lessonsList.map(([q, a], i) => ({
      kind: 'strip', id: 'lesson-' + i, x: 58, y: 330 + i * 77, w: 242, h: 64, cls: 'lesson',
      label: `Unfold: ${q}`,
      cover: `<q>${q}</q>${MARK.open}`,
      panels: [`<q>${q}</q>`, `<p>${a}</p>`],
    })),
    mount: (el, book, pops) => W.dartPlane(pops, book, ctx),
  };

  /* ================= projects ================= */
  const verba = {
    cls: 'pg-verba',
    html: `
      ${head('Projects')}
      <h2 class="t1">VerbaScore</h2>
      <p class="lede">AI that listens to every sales call, so the sales manager doesn’t have to.</p>
      <p class="meta">Live. March to September 2026, team of four, built on Soniox and LLMs</p>
      <ul class="ticks">
        <li>Transcribes calls with Soniox, then LLMs grade them</li>
        <li>Detects sales stages, talk time and per-turn sentiment</li>
        <li>Penalises off-topic rambling (sorry, weather fans)</li>
        <li>Kanban CRM with an AI agent, Salestrail and Zoom</li>
      </ul>
      <div class="call" data-ui>
        <div class="call__card" aria-live="polite">${W.callReport()}</div>
        <ol class="call__log">
          <li class="rep">Hi! Is this a good time?</li>
          <li class="cli">Not really.</li>
          <li class="rep">Great! So, about our yacht insurance…</li>
          <li class="cli">I don’t own a yacht.</li>
          <li class="rep">Have you considered owning a yacht?</li>
        </ol>
        <div class="call__bar"><button type="button" class="btn btn--ink" data-act="grade">Grade this call</button>${ext('https://verbascore.yachts/', 'Visit verbascore.yachts')}</div>
      </div>
      ${folio(12)}`,
    pops: `<div class="wave" aria-hidden="true">${W.waveform(46)}</div>`,
    mount: (el, book, pops) => W.callGrader(el, pops, ctx),
  };

  const synth = {
    cls: 'pg-synth',
    html: `
      ${head('Projects')}
      <h2 class="t1">Synthetix Alpha</h2>
      <p class="lede">LLM research agents propose trades. A deterministic, risk-gated engine decides. The LLMs never touch the broker key.</p>
      <p class="meta">August to September 2026. Python, FastAPI, Next.js, Docker</p>
      <ul class="ticks">
        <li>Declarative backtests: 10+ years of daily data and 15-minute option chains</li>
        <li>arXiv research pipeline and an LLM benchmark harness</li>
        <li>Idempotent, crash-safe engine with YAML risk gates and two-step operator approval</li>
      </ul>
      <div class="gates" data-ui>
        <div class="gates__top"><span>An LLM agent proposes</span><b class="gates__trade"></b><i class="gates__why"></i></div>
        <div class="track"><i class="track__rail"></i><i class="track__car"></i>
          ${[0, 1, 2, 3].map((i) => `<div class="post" data-post="${i}"><i class="post__arm"></i><i class="post__leg"></i><span></span></div>`).join('')}
        </div>
        <div class="gates__btns"><button type="button" class="btn btn--ink" data-act="run">Run the risk gates</button><button type="button" class="btn" data-act="next">Next proposal</button></div>
        <span class="gates__stamp stamp" aria-live="polite"></span>
      </div>
      <p class="gates__fine">A paper-trading demo, not financial advice. No yachts were bought.</p>
      ${uv(90, 250, 'The yacht is still available.', -6, 400)}
      ${folio(13)}`,
    folds: [
      {
        kind: 'lift', id: 'sharpe', x: 58, y: 716, w: 496, h: 76, cls: 'sharpe',
        label: 'Lift the flap: the honest numbers',
        cover: `<b>The honest numbers</b>${opens('Lift')}`,
        inside: `<p><b>Sharpe 0.92</b> in-sample, <b>0.65</b> out-of-sample. Reported honestly, the rarest strategy of all. ${ext('https://github.com/alan-d-smith/synthetix-alpha', 'See the repository')}</p>`,
      },
    ],
    mount: (el) => W.riskGates(el, ctx),
  };

  /* ================= toolbox ================= */
  const buildsList = [
    { t: 'StellarLogix', s: 'C++, object-oriented', d: 'Interstellar logistics. House rule: no public attributes. Not even in space.', href: 'https://github.com/ciprian-mx/proiect-poo' },
    { t: 'Trip Planner', s: 'C#, AI summaries', d: 'Plans group trips and summarises the itinerary with AI. Because the group chat never will.', href: 'https://github.com/ciprian-mx/Trip-Planner' },
    { t: 'ML resources', s: 'Notebooks', d: 'Classic algorithms with code, Kaggle’s Spaceship Titanic, a diabetes case study and a roadmap.', href: 'https://github.com/ciprian-mx/ML-resources' },
    { t: 'Sorting benchmark', s: 'C++, team of three', d: 'Nine algorithms, nine data families, 10M elements. Radix won big. Insertion sort won small.', href: 'https://github.com/bencheamatei/Sorting-Algorithms' },
    { t: 'Bayesian classifiers', s: 'Python, from scratch', d: 'Naive Bayes and TAN, Gaussian too. Predicts viral songs; checked against scikit-learn.', href: 'https://github.com/ciprian-mx/exploring-Bayesian-classifiers' },
  ];
  const builds = {
    cls: 'pg-builds',
    html: `
      ${head('Toolbox')}
      <h2 class="t1">Side builds</h2>
      <p class="builds__sub">Smaller experiments, all on GitHub. Pull a card out of the box.</p>
      <div class="file" data-ui>
        <div class="file__back"></div>
        ${buildsList
          .map(
            (b, i) => `<div class="fcard" style="--i:${i}">
              <button type="button" class="fcard__h" aria-expanded="false"><b>${b.t}</b><span>${b.s}</span></button>
              <div class="fcard__d"><p>${b.d}</p>${ext(b.href, 'Open on GitHub')}</div></div>`
          )
          .join('')}
        <div class="file__front"><i class="plait plait--foil"></i><b>Experiments, A to Z</b><span>FMI-OS, a browser OS for UniBuc students, is still under construction. Don’t look yet.</span></div>
      </div>
      ${folio(14)}`,
    mount: (el) => W.cardFile(el, ctx),
  };

  const skills = [
    {
      g: 'Languages',
      items: [
        ['Python', 'my first language after Romanian'],
        ['C++', 'olympiad years. still flinch at segfaults'],
        ['SQL', 'SELECT * FROM problems WHERE fun = 1'],
        ['JavaScript', 'this notebook is 50% JS, 50% coffee'],
        ['HTML / CSS', 'centred a div once. framed it.'],
        ['x86 Assembly', 'AT&T syntax. learned it, survived it'],
        ['Prolog', 'rarely invited to parties'],
      ],
    },
    {
      g: 'Tools',
      items: [
        ['Git', 'git commit -m "final_v3_FINAL"'],
        ['Docker', 'works on my machine. and now on yours'],
        ['AWS', 'the bill is the scary part'],
        ['Linux', 'sudo make me a sandwich'],
        ['Bash', 'one-liners that are secretly seven lines'],
      ],
    },
    {
      g: 'Data and machine learning',
      items: [
        ['pandas', 'df.head() is my love language'],
        ['NumPy', 'broadcasting, on purpose this time'],
        ['Matplotlib', 'plt.show() and pray'],
        ['scikit-learn', 'the baseline everyone forgets to beat'],
        ['LLMs and RAG', 'extract, retrieve, verify. trust, then check'],
        ['gs-quant', 'finance, but make it Python'],
        ['Alpaca SDK', 'paper trading, real nerves'],
      ],
    },
  ];
  const inks = ['#24523f', '#1d3055', '#f6f7f2', '#1f474d', '#c3a062', '#2a4166', '#f6f7f2'];
  let k = 0;
  const inventory = {
    cls: 'pg-inv',
    html: `
      ${head('Toolbox')}
      <h2 class="t1">Inventory</h2>
      <p class="inv__sub">Specimen labels for the things I use. <b>Click one</b> to read the honest description, or drag it around. They’re reusable, unlike my sleep schedule.</p>
      <div class="inv" data-ui>
        ${skills
          .map(
            (grp) => `<section><h3>${grp.g}</h3><div class="inv__row">${grp.items
              .map(([name, quip]) => {
                const c = inks[k % inks.length];
                const pale = c === '#f6f7f2' || c === '#c3a062';
                k++;
                return `<button type="button" class="tag ${pale ? 'tag--pale' : ''}" style="--c:${c}" aria-label="${name}: ${quip.replace(/"/g, '&quot;')}"><span class="tag__f">${name}</span><span class="tag__b">${quip}</span></button>`;
              })
              .join('')}</div></section>`
          )
          .join('')}
      </div>
      ${uv(120, 640, 'Secret skill: exits Vim on the first try.', -5, 420)}
      ${folio(15)}`,
    mount: (el, book) => W.tags(el, book, ctx),
  };

  /* ================= life ================= */
  const quests = {
    cls: 'pg-quests',
    html: `
      ${head('Life')}
      <h2 class="t1">Side quests</h2>
      <figure class="photo quests__gus">
        <img src="./img/gus.webp" alt="Gus the hamster, eating a cherry tomato" />
        <figcaption>Gus, Chief Compute Officer. Runs on tomatoes.</figcaption>
      </figure>
      <div class="kitchen">
        <h3>Kitchen log</h3>
        <dl>
          <dt>Run 1</dt><dd>Burnt. Learning rate too high.</dd>
          <dt>Run 2</dt><dd>Raw. Learning rate too low.</dd>
          <dt>Run 3</dt><dd>Edible. Early stopping works.</dd>
          <dt>Run 4</dt><dd>Seconds were requested. Shipped.</dd>
        </dl>
      </div>
      <div class="quests">
        <h3>Cooking</h3>
        <p>How I decompress. Unlike code, you can’t <code>git revert</code> a risotto. The recipe opens to the left.</p>
        <h3>Football</h3>
        <p>Ninety minutes in which nobody can ask me about a deployment.</p>
        <h3>Fantasy films</h3>
        <p>Harry Potter, The Hobbit, The Lord of the Rings. Rewatched more often than my lecture notes.</p>
      </div>
      <div class="tickets" aria-hidden="true"><span class="ticket"><i>01:00</i><b>The extended edition</b><em>Row C, seat 14</em></span><span class="ticket"><i>04:12</i><b>The even longer sequel</b><em>Same row, same seat</em></span></div>
      ${uv(60, 470, 'Gus reads this notebook at night. Please leave it tidy.', -5, 440)}
      ${folio(16)}`,
    folds: [
      {
        kind: 'leaf', id: 'recipe', y: 258, w: 262, h: 408, cls: 'recipe',
        label: 'Unfold the risotto recipe',
        cover: `<b class="recipe__t">Risotto<br>à la Backprop</b><span class="recipe__s">Serves two, or one researcher</span>${ros('Life', 'recipe__ros', true)}${opens('Unfold')}`,
        inside: `<div class="recipe__in"><h4>Risotto à la Backprop</h4>
          <ul><li>Arborio rice, 160 g</li><li>Warm stock (like a GPU)</li><li>Parmesan, generously</li><li>Butter, more than that</li><li>Patience: n_epochs = 18 min</li></ul>
          <ol><li>Toast the rice: warm-up.</li><li>One ladle at a time. This is gradient descent.</li><li>Stir, or it overfits to the pan.</li><li>Early stopping at al dente.</li><li>Butter, parmesan. Ship it.</li></ol></div>`,
      },
    ],
  };

  const layer = (word, o) => ridgePlot(word, { w: 560, h: 230, ...o });
  const nextUp = {
    cls: 'pg-next is-navy',
    html: `
      ${head('Life')}
      <h2 class="t0">Next:<br>mountains.</h2>
      <p class="lede">The plan: a research master’s in machine learning. Ideally somewhere with mountains.</p>
      <p class="next__open">Open to research internships, NLP and ML collaborations, and anything with a hard problem and a whiteboard.</p>
      ${folio(17)}`,
    dark: true,
    pops: `
      <div class="popup mtn" style="left:34px;top:482px;width:526px;height:230px;--stand:-66deg"><div class="popup__face">${layer('back range', { lines: 12, peaks: [[0.22, 0.85, 0.13], [0.52, 1, 0.12], [0.82, 0.8, 0.13]], fill: '#1b2c4e', ink: '#8f9cae', width: 0.8 })}</div></div>
      <div class="popup mtn" style="left:34px;top:564px;width:526px;height:230px;--stand:-60deg"><div class="popup__face">${layer('the climb', { lines: 15, peaks: [[0.36, 0.72, 0.15], [0.66, 1, 0.14]], fill: '#16274a', ink: '#c3aa78', width: 1 })}</div></div>
      <div class="popup mtn" style="left:34px;top:638px;width:526px;height:170px;--stand:-50deg"><div class="popup__face">${layer('foothills', { h: 170, lines: 11, peaks: [[0.14, 0.7, 0.16], [0.88, 0.62, 0.17]], fill: '#111f3b', ink: '#d8bd86', width: 1.2 })}</div></div>`,
    folds: [
      {
        kind: 'map', id: 'map', x: 58, y: 460, w: 300, h: 86, cls: 'routemap', solo: true, cols: 5, rows: 4,
        label: 'Unfold the route map',
        cover: `<b>Route map</b><span>Folded like a satellite’s solar panel</span>${opens('Pull')}`,
        draw: () => {
          const c = contourMap(500, 388);
          return { url: `url(${c.toDataURL('image/png')})`, w: 500, h: 388 };
        },
      },
    ],
  };

  /* ================= websites ================= */
  const greet = {
    cls: 'pg-greet',
    html: `
      ${head('Websites')}
      <h2 class="t1">Greetings<br>from the web</h2>
      <p>Before I trained models, I built websites: a dental clinic, a school, a conductor, an NGO, holiday homes, an author, a vet pharmacy and my own agency. Eight of them sent postcards.</p>
      <div class="album" data-ui>
        ${SITES.map(
          (s, i) => `<button type="button" class="pstamp" style="--c:${s.color}" data-card="${i}" aria-label="Show the ${s.name} postcard"><span class="pstamp__in"><span class="pstamp__pic"><i data-thumb="./sites/${s.slug}-t.webp"></i></span><b>${s.name}</b><em>${['1 leu', '2 lei', '5 lei', '1 leu', '3 €', '2 lei', '0 lei', '1 leu'][i]}</em></span></button>`
        ).join('')}
      </div>
      <p class="aside greet__note">All real, all live, all made with too much coffee. Pick a stamp.</p>
      ${uv(90, 640, 'All of these also work in the dark.', -5, 420)}
      ${folio(18)}`,
    mount: (el) => W.stampAlbum(el, ctx),
  };

  const cards = {
    cls: 'pg-cards',
    html: `
      ${head('Websites')}
      <div class="env" aria-hidden="true"><i class="env__back"></i><i class="env__flap"></i></div>
      <div class="deck" data-ui></div>
      <div class="env env--front" aria-hidden="true"><i class="env__front"></i><span>Agency correspondence. Please handle with care.</span></div>
      <div class="deck__nav" data-ui>
        <button type="button" class="btn btn--sq" data-act="prev" aria-label="Previous postcard"><svg viewBox="0 0 20 20"><path d="M12.5 4L6.5 10l6 6"/></svg></button>
        <span class="deck__count">1 of ${SITES.length}</span>
        <button type="button" class="btn btn--sq" data-act="next" aria-label="Next postcard"><svg viewBox="0 0 20 20"><path d="M7.5 4l6 6-6 6"/></svg></button>
        <button type="button" class="btn" data-act="flip">Turn it over</button>
        <a class="btn btn--ink" data-act="visit" href="${SITES[0].url}" target="_blank" rel="noopener">Visit the site</a>
      </div>
      <p class="aside deck__hint">Hover the picture to scroll the site. Click it to look closer.</p>
      ${folio(19)}`,
    mount: (el, book) => W.postcards(el, book, ctx),
  };

  /* ================= contact ================= */
  const coupons = [
    { t: 'Email', s: 'Write to me', href: `mailto:${ME.email}` },
    { t: 'LinkedIn', s: 'Shake hands', href: ME.linkedin, ext: 1 },
    { t: 'GitHub', s: '@ciprian-mx', href: ME.github, ext: 1 },
    { t: 'Resume', s: 'PDF, new tab', href: ME.resume, ext: 1 },
  ];
  const contact = {
    cls: 'pg-contact',
    html: `
      ${head('Contact')}
      <h2 class="t0">Say hello.</h2>
      <p class="lede">Research collaborations, internships, a hard problem, or just a good fantasy recommendation. My inbox is open.</p>
      <div class="bond">
        <div class="bond__top">
          <i class="bond__frame"></i>
          ${ros('Contact', 'bond__ros', true)}
          <span class="bond__k">Bearer bond of the Lab Notebook, Bucharest, Romania</span>
          <b class="bond__h">Hard problems wanted</b>
          <p>This bond pays its bearer in rigour, enthusiasm and a well-tested pipeline. Interest: genuine.</p>
          <span class="bond__sig">${signature()}</span>
        </div>
        <div class="bond__row">${coupons
          .map((t) => `<a class="coupon" href="${t.href}" ${t.ext ? 'target="_blank" rel="noopener"' : ''}><b>${t.t}</b><span>${t.s}</span></a>`)
          .join('')}</div>
      </div>
      <p class="contact__mail">Clip a coupon, or copy the address:<br><a href="mailto:${ME.email}">${ME.email}</a></p>
      ${uv(60, 640, 'Still here? Email me. It’s dark and I’m awake.', -5, 440)}
      ${folio(20)}`,
    pops: `
      <i class="ori__sh" style="left:434px;top:168px;width:106px;height:30px"></i>
      <div class="ori ori--gus" style="left:487px;top:184px"></div>
      <button type="button" class="ori__hit" data-gus style="left:436px;top:62px;width:102px;height:124px" aria-label="Gus, folded from paper. Click to say hello."><span class="ori__say">“…”</span></button>`,
    mount: (el, bk, pops) => {
      W.coupons(el, ctx);
      W.paperGus(pops, bk, ctx);
    },
  };

  const backInside = {
    cls: 'pg-eggs',
    tab: { label: 'Contact', ...tabOf(11) },
    html: `
      ${head('Contact')}
      <h2 class="t2">Easter eggs</h2>
      <p class="eggs__count"><b data-egg-count>0</b> of ${EGGS.length} found. The egg in the corner of the screen keeps count.</p>
      <ol class="egglist">${EGGS.map((e) => `<li data-egg-item="${e.id}">${ros('Contact', 'egg__m')}<span class="egg__name">Not found yet</span><span class="egg__hint">${e.hint}</span></li>`).join('')}</ol>
      <div class="credits">
        <p>Printed with Three.js, CSS 3D transforms and the Web Audio API. Every rosette and mountain is a formula. Set in Bona Nova and Mona Sans. No hamsters were harmed. One tomato was.</p>
        <p>© 2026 Ciprian-Minodor Mitoceanu</p>
      </div>
      <div class="eggs__btns" data-ui><button type="button" class="btn btn--ink" data-act="close-book">Close the notebook</button><button type="button" class="btn" data-act="reset-eggs">Hide the eggs again</button></div>
      ${folio(21)}`,
    mount: (el) => {
      el.querySelector('[data-act="close-book"]').addEventListener('click', () => ctx.putDown?.());
      el.querySelector('[data-act="reset-eggs"]').addEventListener('click', () => ctx.eggs.reset());
    },
  };

  /* ================= assemble ================= */
  function tabOf(spread) {
    const s = SECTIONS.find((x) => x.spread === spread);
    return { label: s.label, color: s.tone, y: 34 + (spread - 2) * 78 };
  }
  const leaves = [
    { kind: 'cover', front: cover, back: insideCover },
    { kind: 'paper', front: title, back: hello },
    { kind: 'paper', front: note, back: origin, tab: tabOf(2) },
    { kind: 'paper', front: trophy, back: argpart, tab: tabOf(3) },
    { kind: 'paper', front: spy, back: cot, tab: tabOf(4) },
    { kind: 'paper', front: vc, back: founder, tab: tabOf(5) },
    { kind: 'paper', front: lessons, back: verba, tab: tabOf(6) },
    { kind: 'paper', front: synth, back: builds, tab: tabOf(7) },
    { kind: 'paper', front: inventory, back: quests, tab: tabOf(8) },
    { kind: 'paper', front: nextUp, back: greet, tab: tabOf(9) },
    { kind: 'paper', front: cards, back: contact, tab: tabOf(10) },
  ];

  // every face: [data-go] links and "you are here" animations
  const N = leaves.length;
  const faces = [];
  const wrap = (spec, spread) => {
    const own = spec.mount;
    spec.mount = (el, book, pops) => {
      faces.push({ el, pops, spread });
      el.addEventListener('click', (e) => {
        const b = e.target.closest('[data-go]');
        if (b) {
          e.stopPropagation();
          ctx.audio.play('tab');
          book.go(+b.dataset.go);
        }
      });
      own?.(el, book, pops);
    };
  };
  leaves.forEach((L, i) => {
    wrap(L.front, i);
    wrap(L.back, i + 1);
  });
  wrap(backInside, N);

  // pages "arrive" (needles swing, stamps land) a moment after their spread opens
  let hereT = 0;
  ctx.onBook = (book) => {
    const setHere = (s) => {
      clearTimeout(hereT);
      hereT = setTimeout(() => {
        for (const f of faces) {
          const on = f.spread === s;
          f.el.classList.toggle('is-here', on);
          f.pops?.classList.toggle('is-here', on);
        }
        ctx.bus.dispatchEvent(new CustomEvent('here', { detail: s }));
      }, 650);
    };
    const unfolded = new Set();
    book.on((type, d) => {
      if (type === 'spread') setHere(d);
      if (type === 'ready') setHere(book.current);
      if (type === 'fold' && d.open) {
        unfolded.add(d.id);
        if (d.id === 'recipe') ctx.eggs.find('chef');
        if (d.id === 'map') ctx.eggs.find('map');
        if (unfolded.size >= 8) ctx.eggs.find('unfold');
      }
    });
    W.smallPrint(book, ctx);
  };

  return { leaves, backInside };
}
