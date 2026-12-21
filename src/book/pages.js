import { ME, SECTIONS, SITES } from '../data.js';
import { EGGS } from '../ui/eggs.js';
import { halftoneOrb, halftoneRule, endpaperURL, ridge } from './art.js';
import * as W from './widgets.js';

/*
  The notebook's content. 11 leaves (cover + 10 sheets) and the page glued inside the back cover:
  spread k shows the back of leaf k-1 on the left and the front of leaf k on the right.
  Each section's bookmark tab hangs off the leaf whose spread starts that section.
*/

const kick = (no, text) => `<div class="kick"><b>№ ${no}</b><span>${text}</span></div>`;
const tape = (style, cls = '') => `<i class="tape ${cls}" style="${style}" aria-hidden="true"></i>`;
const folio = (n) => `<span class="folio" aria-hidden="true">${String(n).padStart(2, '0')}</span>`;
const ext = (href, text, cls = 'link') => `<a class="${cls}" href="${href}" target="_blank" rel="noopener">${text}</a>`;
const stat = (label, v) =>
  `<div class="stat"><span>${label}</span><i style="--v:${v}"><b></b></i><em>${Math.round(v * 100)}</em></div>`;

export function buildBook(ctx) {
  ctx.bus = new EventTarget();

  /* ================= cover ================= */
  const cover = {
    cls: 'cover cover--front',
    html: `
      <div class="cv">
        <div class="cv__row"><span>№ 01</span><span>Vol. 2026</span></div>
        <div class="cv__orb">${halftoneOrb(150, 7.5, '#efe3c6')}</div>
        <h1 class="cv__title">Lab<br>Notebook</h1>
        <p class="cv__sub">experiments in machine learning,<br>websites &amp; mild chaos</p>
        <div class="cv__label">
          <div><span>Name</span><b>Ciprian-Minodor Mitoceanu</b></div>
          <div><span>Subject</span><b>ML · NLP · the web</b></div>
          <div><span>If lost</span><b>see inside · reward: one tomato</b></div>
        </div>
        <div class="cv__mrz" aria-hidden="true">LAB&lt;NOTEBOOK&lt;&lt;MITOCEANU&lt;&lt;CIPRIAN&lt;MINODOR&lt;&lt;&lt;</div>
      </div>`,
    pops: `
      <div class="stk stk--caution" style="left:296px;top:128px;--r:5deg" aria-hidden="true">
        <b>Caution</b><span>live experiments inside<br>may contain bugs</span>
      </div>
      <div class="stk stk--round" style="left:452px;top:40px;--r:12deg" aria-hidden="true"><span>powered<br>by</span><b>coffee</b></div>
      <div class="stk stk--gus" style="left:478px;top:664px;--r:8deg" aria-hidden="true"><img src="./img/gus.webp" alt=""><span>CCO</span></div>`,
  };

  const insideCover = {
    cls: 'endpaper',
    style: `--endpaper:${endpaperURL()}`,
    html: `
      <div class="found">
        <span class="found__k">If found, please return to</span>
        <b class="found__n">Ciprian-Minodor Mitoceanu</b>
        <span class="found__a">Faculty of Mathematics &amp; Computer Science<br>University of Bucharest, Romania</span>
        <span class="found__r">Reward: one (1) cherry tomato.<i>— Gus, Head of Rewards</i></span>
      </div>
      <div class="howto">
        <h3>How to read this notebook</h3>
        <ul>
          <li><b>Scroll</b>, or press <kbd>→</kbd>, to turn a page</li>
          <li><b>Drag</b> a page by its edge, like real paper</li>
          <li><b>Click</b> a coloured tab to jump to a section</li>
          <li>Some pages <b>unfold</b>. Some things <b>pop up</b>.</li>
          <li>Everything on the desk is <b>clickable</b>. A hamster is hiding.</li>
        </ul>
      </div>
      <div class="pocket">
        <a class="pocket__card" href="${ME.resume}" target="_blank" rel="noopener">
          <span class="pocket__k">The serious version</span>
          <b>Resume.pdf</b>
          <span class="pocket__go">open it in a new tab ↗</span>
        </a>
        <div class="pocket__front" aria-hidden="true"><span>important documents</span></div>
      </div>`,
  };

  /* ================= start here ================= */
  const toc = SECTIONS.filter((s) => s.tab)
    .map(
      (s) =>
        `<li><button type="button" data-go="${s.spread}" style="--c:${s.tab}"><span>${s.label}</span><i></i><b>${String(2 * (s.spread - 1)).padStart(2, '0')}</b></button></li>`
    )
    .join('');
  const title = {
    cls: 'pg-title',
    peek: true,
    html: `
      ${kick('00', 'Start here')}
      <p class="title__pre">The lab notebook of</p>
      <h1 class="title__name">Ciprian-<br>Minodor<br>Mitoceanu</h1>
      <p class="title__role">Computer Science @ University of Bucharest<br>NLP researcher · web agency founder · hamster owner</p>
      <nav class="toc" aria-label="Contents"><h3>Contents</h3><ol>${toc}</ol></nav>
      <p class="hand title__note">psst: the coloured tabs on the side work too →</p>
      ${folio(1)}`,
    pops: `
      <div class="tucked" style="left:318px;top:-92px;--r:6deg" aria-hidden="true">
        <span class="tucked__k">Greetings from</span><b>Botoșani</b><i>where it all started</i>
      </div>`,
  };

  /* ================= about ================= */
  const hello = {
    cls: 'pg-hello',
    html: `
      ${kick('01', 'About')}
      <div class="hello__top">
        <h2 class="h1 hello__h">Hello,<br>world.</h2>
        <figure class="polaroid hello__pic" style="--r:4deg">
          ${tape('left:34%;top:-13px;--r:-4deg')}
          <img src="./img/ciprian.webp" alt="Portrait of Ciprian, smiling, in a striped shirt" />
          <figcaption>me, moments before<br>“just one more epoch”</figcaption>
        </figure>
        <p class="hand hello__note">actual human,<br>not a stock photo →</p>
      </div>
      <p class="lead">I’m <b>Ciprian</b>, a Computer Science student at the University of Bucharest who likes problems that fight back.</p>
      <p>I build AI systems where the model does the clever part and <span class="hl">something deterministic holds the strings</span>: LLMs that extract, solvers that decide, risk gates that say “no”.</p>
      <p>Before research I ran a web agency (since I was sixteen), so I can also make things look good and ship them. Usually not on a Friday.</p>
      <div class="dict">
        <p><b>Mi·no·dor</b> <i>/mi-no-ˈdor/</i> <em>noun</em></p>
        <ol><li>My middle name.</li><li>Sounds like a wizard from a fantasy novel.</li><li>Is not a wizard. Has read all the books, though.</li></ol>
      </div>
      ${folio(2)}`,
  };

  const idCard = {
    cls: 'pg-id',
    html: `
      ${kick('01', 'Identification')}
      <div class="idc">
        <div class="idc__top"><span>Lab notebook · România</span><span>№ CM-01</span></div>
        <div class="idc__body">
          <div class="idc__photo"><i></i><img src="./img/ciprian-halftone.png" alt="" /></div>
          <dl class="idc__f">
            <div><dt>Surname</dt><dd>Mitoceanu</dd></div>
            <div><dt>Given names</dt><dd>Ciprian-Minodor</dd></div>
            <div><dt>Class</dt><dd>Builder · Researcher</dd></div>
            <div><dt>Origin</dt><dd>Botoșani, RO</dd></div>
            <div><dt>Base</dt><dd>Bucharest, RO</dd></div>
            <div><dt>Valid until</dt><dd>further notice</dd></div>
          </dl>
        </div>
        <div class="idc__mrz" aria-hidden="true">P&lt;ROUMITOCEANU&lt;&lt;CIPRIAN&lt;MINODOR&lt;&lt;&lt;&lt;&lt;&lt;<br>NLP&lt;ML&lt;WEB&lt;&lt;COFFEE&lt;&lt;GUS&lt;&lt;2028&lt;&lt;&lt;&lt;&lt;&lt;</div>
        <span class="stamp stamp--blue idc__stamp" style="--r:-14deg">Verified<br>human</span>
      </div>
      <h3 class="h3 stats__h">Character stats</h3>
      <div class="stats">
        ${stat('Problem solving', 0.93)}
        ${stat('Debugging at 2 a.m.', 0.86)}
        ${stat('Coffee tolerance', 0.99)}
        ${stat('Patience with CSS', 0.71)}
        ${stat('Sleep schedule', 0.17)}
      </div>
      <div class="chips">
        <span class="chip">species: <b>homo debuggens</b></span>
        <span class="chip">fuel: <b>coffee &amp; risotto</b></span>
        <span class="chip">weakness: <b>fantasy marathons at 1 a.m.</b></span>
        <span class="chip">sidekick: <b>Gus the hamster</b></span>
      </div>
      <div class="now">
        <div class="now__row"><b>bsc.exe</b><span class="now__bar"><i></i></span><em class="now__pct">0%</em></div>
        <p class="now__eta">Installing Computer Science… ETA June 2028. Please do not turn off the student.</p>
      </div>
      ${folio(3)}`,
    mount: (el) => W.degree(el),
  };

  /* ================= education ================= */
  const timeline = [
    ['2022', '“Mihai Eminescu” National College, Botoșani', 'Mathematics–Computer Science. First C++ program, first segfault. Same afternoon.'],
    ['2023', 'Starts a web agency, at sixteen', 'Learns that clients read WhatsApp, not email.'],
    ['’23–’25', 'County olympiad podium, three years running', 'The podium started recognising me.'],
    ['2025', 'National Olympiad in Informatics (ONI)', 'Qualified. Met people who do dynamic programming for fun. Became one.'],
    ['2025', 'University of Bucharest, Mathematics & CS', 'BSc Computer Science. Admission score: a perfect 10.'],
    ['2028', 'Graduation (expected)', 'The ruler on the desk says it’s still far.'],
  ];
  const origin = {
    cls: 'pg-origin',
    html: `
      ${kick('02', 'Education')}
      <h2 class="h1 origin__h">Origin story</h2>
      <ol class="tl">${timeline.map(([y, h, p], i) => `<li style="--i:${i}"><b class="tl__y">${y}</b><div><h4>${h}</h4><p>${p}</p></div></li>`).join('')}</ol>
      <div class="news" style="--r:3deg">
        ${tape('right:26px;top:-12px;--r:8deg')}
        <div class="news__mast">The Daily Gradient</div>
        <div class="news__meta"><span>Vol. I</span><span>Botoșani edition</span><span>Price: one coffee</span></div>
        <h4 class="news__h">Local teen opens web agency; parents still unsure what he does</h4>
        <p class="news__p">Sources close to the family confirm he “does something with computers”. The agency has since shipped 40+ projects in six countries. His mother asks whether he has eaten.</p>
      </div>
      ${folio(4)}`,
  };

  const trophy = {
    cls: 'pg-trophy',
    html: `
      ${kick('02', 'Hall of fame (small hall)')}
      <h2 class="h1">Trophy<br>shelf</h2>
      <div class="tro">
        <div class="tro__big"><b><span data-rough="ellipse" data-rough-color="#e2463b">10/10</span></b><span>admission score at the University of Bucharest. Perfect. I checked twice.</span></div>
        <div class="tro__big"><b>32<small>/324</small></b><span>ranked in my year · 9.80 / 10 average · Honours / Olympiad track</span></div>
      </div>
      <div class="medal" style="--r:-5deg">
        <i class="medal__ribbon"></i>
        <span class="medal__disc"><b>3<sup>rd</sup></b>prize</span>
        <span class="medal__txt"><b>UNIBUC Mathematics &amp; Computer Science Contest</b>2025</span>
      </div>
      <div class="tro__oni"><span class="stamp stamp--red" style="--r:9deg">ONI 2025<small>qualified</small></span><p>National Olympiad in Informatics. Where I learned that half a second is a very long time.</p></div>
      <p class="hand tro__note">county podium, three years in a row ↓</p>
      ${folio(5)}`,
    pops: `
      <div class="popup podium" style="left:74px;top:560px;width:430px;height:212px;--stand:-62deg">
        <div class="popup__face">
          <div class="podium__steps">
            <div style="--h:.5"><b>2023</b><span>county podium</span></div>
            <div style="--h:.74"><b>2024</b><span>county podium</span></div>
            <div style="--h:1"><b>2025</b><span>county podium</span></div>
          </div>
          <span class="podium__cap">three years · trending up ↗</span>
        </div>
        <div class="popup__back"></div>
      </div>`,
  };

  /* ================= research ================= */
  const argpart = {
    cls: 'pg-arg',
    html: `
      ${kick('03', 'Research')}
      <p class="role">Undergraduate Researcher, NLP · University of Bucharest · Nov 2026 → now<span>supervised by Sergiu Nisioi</span></p>
      <h2 class="h2">Can a 4B model<br>catch a spy?</h2>
      <p>The <b>PART shared task</b> at ArgMining 2027 is a set of logic puzzles: a few characters, each accusing someone else. Who can you believe? Big LLMs get lost in the loops. Small ones get lost faster.</p>
      <p>So we split the job. <b>Qwen3.5-4B</b> reads the story and only writes down <i>who attacks whom</i>. A <b>deterministic solver</b> (Dung’s grounded semantics, 1995: older than me, still undefeated) does the logic.</p>
      <div class="ranks">
        <div class="rank"><b>5<sup>th</sup></b><span>of 27 teams<em>Task 2</em></span></div>
        <div class="rank"><b>8<sup>th</sup></b><span>of 27 teams<em>Task 1</em></span></div>
        <ul class="facts"><li><b>471,866</b> cached LLM calls</li><li><b>1×</b> A100, 191.5 minutes</li><li><b>0</b> crashes, <b>0</b> fine-tuning</li></ul>
      </div>
      <div class="sticky sticky--y" style="--r:-2deg">${tape('left:38%;top:-12px;--r:-4deg')}<b>Also in the lab</b>Trustworthy RAG for Romanian: retrieval over Romanian technical and regulatory documents, with evaluation and hallucination detection. For SCSS 2027.</div>
      <div class="sticky sticky--b" style="--r:2.5deg"><b>Next up</b>Mechanistic interpretability on logic puzzles. Just started. Ask me in a month.</div>
      ${ext('https://github.com/ciprian-mx/Parameterized-Argumentative-Reasoning', 'the code, on GitHub ↗', 'link arg__link')}
      ${folio(6)}`,
  };

  const spy = {
    cls: 'pg-spy',
    html: `
      ${kick('03', 'Try it yourself')}
      <h2 class="h2">Catch the spy</h2>
      <p class="spy__story">“Sophia and Brooklyn both say Grayson is lying. Aidan says Sophia is lying. Aria says Aidan is lying. Grayson says his account was hacked.”</p>
      <p class="spy__q">Is Grayson telling the truth?</p>
      <div class="spy" data-ui>
        <svg class="spy__svg" viewBox="0 0 520 250" role="img" aria-label="Who accuses whom: an attack graph between five characters"></svg>
        <div class="spy__side">
          <div class="spy__ctrl">
            <button type="button" class="btn btn--ink" data-act="solve">Run the solver ▶</button>
            <button type="button" class="btn" data-act="loop">Add a liar loop</button>
            <button type="button" class="btn" data-act="reset">Reset</button>
          </div>
          <p class="spy__log" aria-live="polite">Tip: click an arrow to delete an accusation, then run it again.</p>
          <p class="spy__legend"><span class="lg lg--in">IN: believable</span><span class="lg lg--out">OUT: defeated</span><span class="lg lg--und">UNDEC: ¯\\_(ツ)_/¯</span></p>
        </div>
      </div>
      <p class="spy__under hand" aria-hidden="true">you found the space<br>under the flap!</p>
      ${folio(7)}`,
    flap: {
      y: 500,
      w: 236,
      h: 300,
      cls: 'flap--pipe',
      outside: `<span class="fold__k">fold out ↗</span><b class="fold__t">The pipeline</b><span class="fold__s">from story to verdict in five steps</span>`,
      inside: `<h4>The pipeline</h4>
        <ol class="pipe">
          <li><b>Read</b> the puzzle</li>
          <li><b>Extract</b> claims &amp; attacks with Qwen3.5-4B, as JSON</li>
          <li><b>Align</b> names: “Brookyln” ≈ Brooklyn (Levenshtein)</li>
          <li><b>Solve</b> with grounded semantics: a fixed point</li>
          <li><b>Answer</b> yes or no, and label everyone</li>
        </ol>
        <p class="pipe__note">The LLM never decides. It only takes notes.</p>`,
    },
    mount: (el) => W.spyGraph(el, ctx),
  };

  /* ================= experience ================= */
  const cot = {
    cls: 'pg-cot',
    html: `
      ${kick('04', 'Experience')}
      <p class="role">Project Manager Intern · Code of Talent · Nov – Dec 2026</p>
      <h2 class="h1">Make the AI<br>smaller.</h2>
      <p class="lede">LunarAI: describe a task in plain words, get a small distilled language model (1.5B–8B) you can run yourself with Docker or Ollama.</p>
      <p>I wrote the business requirements: who it’s for (GDPR-constrained clinics, B2B teams, SMEs), SMART KPIs (up to <b>80% lower inference cost</b>), an MVP roadmap and a risk register. Then MoSCoW, sprints, Trello and Figma until the plan looked like a product.</p>
      <ol class="journey" aria-label="User journey">
        <li>structured input</li><li>synthetic data</li><li>distillation</li><li>LLM-as-a-judge</li><li>packaging</li>
      </ol>
      <div class="moscow">
        <div><h5>Must</h5><span class="pin pin--y" style="--r:-3deg">runs offline</span><span class="pin pin--y" style="--r:2deg">GDPR-friendly</span></div>
        <div><h5>Should</h5><span class="pin pin--p" style="--r:3deg">one-click Docker</span></div>
        <div><h5>Could</h5><span class="pin pin--b" style="--r:-2deg">pretty dashboard</span></div>
        <div><h5>Won’t</h5><span class="pin pin--g" style="--r:4deg">become Skynet</span></div>
      </div>
      <p class="hand cot__note">the model got smaller. the document did not.</p>
      ${folio(8)}`,
  };

  const ddList = [
    'Is the tech real?',
    'Does it scale past the demo?',
    'Is “AI-powered” doing any work in that sentence?',
    'Could the CTO explain it to a rubber duck?',
    'Would I bet my own coffee money on it?',
  ];
  const vc = {
    cls: 'pg-vc',
    html: `
      ${kick('04', 'Experience')}
      <p class="role">Venture Capital Analyst · Underline Ventures · Jul – Oct 2026</p>
      <h2 class="h1">Due<br>diligence</h2>
      <p>Technical due diligence on deep-tech startups: long calls with CTOs, deep-dives into how things actually work, and memos for the investment committee. My job was to ask “but does it work?”, politely, several times.</p>
      <div class="dd" data-ui>
        <h4>DD checklist <span>(go on, tick them)</span></h4>
        ${ddList.map((t) => `<label class="dd__i"><input type="checkbox" /><i aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M3 13 L9 19 L21 4"/></svg></i><span>${t}</span></label>`).join('')}
      </div>
      <div class="tutor">
        <p class="role">Informatics Tutor · 2026</p>
        <p>Prepared a student for the University of Bucharest admission exam. We explained recursion to each other until it worked.</p>
      </div>
      ${folio(9)}`,
  };

  /* ================= agency ================= */
  const founder = {
    cls: 'pg-founder',
    html: `
      ${kick('05', 'The agency')}
      <p class="role">Founder · Enkidu Media, Leadilize &amp; Halcyon Media Production LLC · Feb 2023 → now</p>
      <h2 class="h1">Founder<br>mode</h2>
      <p class="lede">Started at sixteen in Botoșani, with a laptop and a suspicious amount of confidence.</p>
      <div class="nums">
        <div style="--r:-2deg"><b>40+</b><span>client websites &amp; campaigns</span></div>
        <div style="--r:1.5deg"><b>6</b><span>countries</span></div>
        <div style="--r:2deg"><b>6</b><span>people on the team</span></div>
        <div style="--r:-1.5deg"><b>$30k</b><span>revenue</span></div>
      </div>
      <p>Websites, online shops and ad campaigns for clinics, schools, artists, NGOs, holiday homes and a veterinary pharmacy. I did sales, design, code, deadlines and the occasional 11 p.m. “tiny change”.</p>
      <a class="bcard" href="https://enkidumedia.com/" target="_blank" rel="noopener" style="--r:-4deg">
        <span class="bcard__logo" aria-hidden="true"><i></i></span>
        <span class="bcard__txt"><b>Enkidu Media</b><span>websites · ads · branding</span><em>enkidumedia.com ↗</em></span>
      </a>
      <p class="hand founder__note">eight of them sent postcards.<br>they’re at the back →</p>
      <span class="stamp stamp--ink founder__stamp" style="--r:-10deg">Est. 2023</span>
      ${folio(10)}`,
  };

  const lessonsList = [
    ['“Can you make the logo bigger?”', 'is not a question. It’s a lifestyle.'],
    ['“Just a small change”', 'is never small. Estimate ×3.'],
    ['Clients don’t read email.', 'They read WhatsApp, at 11 p.m.'],
    ['Romanian diacritics', 'will always find the one font without “ș”.'],
    ['Back up before the quick fix.', 'Especially the quick fix.'],
    ['Ship it, then make it pretty,', 'then make it fast. Then ship again.'],
  ];
  const lessons = {
    cls: 'pg-lessons',
    html: `
      ${kick('05', 'Field notes')}
      <h2 class="h1">Things clients<br>taught me</h2>
      <ol class="lessons">${lessonsList.map(([a, b]) => `<li><span><b>${a}</b> ${b}</span></li>`).join('')}</ol>
      <p class="hand lessons__note">40+ launches and counting.<br>click the plane →</p>
      ${folio(11)}`,
    pops: `
      <i class="plane__shadow" aria-hidden="true"></i>
      <button type="button" class="plane" aria-label="An origami paper plane. Click to launch it.">
        <i class="plane__w plane__w--l"></i><i class="plane__w plane__w--r"></i><i class="plane__k plane__k--l"></i><i class="plane__k plane__k--r"></i>
      </button>`,
    mount: (el, book, pops) => W.plane(pops, ctx),
  };

  /* ================= projects ================= */
  const verba = {
    cls: 'pg-verba',
    html: `
      ${kick('06', 'Projects')}
      <div class="proj"><h2 class="h1">VerbaScore</h2><span class="live">live</span></div>
      <p class="lede">AI that listens to every sales call, so the sales manager doesn’t have to.</p>
      <p class="role">Mar – Sep 2026 · team of 4 · Soniox + LLMs</p>
      <ul class="ticks">
        <li>Transcribes calls with Soniox, then LLMs grade them</li>
        <li>Detects sales stages, talk-time and per-turn sentiment</li>
        <li>Penalises off-topic rambling (sorry, weather fans)</li>
        <li>Kanban CRM with an AI agent; Salestrail &amp; Zoom integrations</li>
      </ul>
      <div class="call" data-ui>
        <div class="call__head"><span class="call__rec">REC</span><span>call_0412.wav · 02:14</span></div>
        <ol class="call__log">
          <li class="rep">Hi! Is this a good time?</li>
          <li class="cli">Not really.</li>
          <li class="rep">Great! So, about our yacht insurance…</li>
          <li class="cli">I don’t own a yacht.</li>
          <li class="rep">Have you considered owning a yacht?</li>
        </ol>
        <button type="button" class="btn btn--ink call__go" data-act="grade">Grade this call ▶</button>
        <div class="call__card" aria-live="polite"></div>
      </div>
      ${ext('https://verbascore.yachts/', 'verbascore.yachts ↗', 'link verba__link')}
      ${folio(12)}`,
    mount: (el) => W.callGrader(el, ctx),
  };

  const synth = {
    cls: 'pg-synth',
    html: `
      ${kick('06', 'Projects')}
      <h2 class="h1">Synthetix<br>Alpha</h2>
      <p class="lede">LLM research agents propose trades. A deterministic, risk-gated engine decides. The LLMs never touch the broker key.</p>
      <p class="role">Aug – Sep 2026 · Python · FastAPI · Next.js · Docker</p>
      <ul class="ticks">
        <li>Declarative backtests: 10+ years of daily data and 15-minute option chains</li>
        <li>arXiv research pipeline and an LLM benchmark harness</li>
        <li>Idempotent, crash-safe engine with YAML risk gates and two-step operator approval</li>
        <li>Data from FRED, Finnhub, Kaggle, DoltHub, OptionMetrics and Alpaca</li>
      </ul>
      <div class="gate" data-ui>
        <div class="gate__prop"><span class="gate__k">An LLM agent proposes</span><b class="gate__trade"></b><i class="gate__why"></i></div>
        <ul class="gate__checks"></ul>
        <div class="gate__btns"><button type="button" class="btn btn--ink" data-act="run">Run the risk gates</button><button type="button" class="btn" data-act="next">Next proposal ↻</button></div>
        <span class="gate__stamp stamp" aria-live="polite"></span>
        <p class="gate__fine">paper-trading demo · not financial advice · no yachts were bought</p>
      </div>
      <div class="sharpe"><b>Sharpe 0.92</b> in-sample → <b>0.65</b> out-of-sample.<span class="hand">reported honestly, the rarest strategy of all</span></div>
      ${ext('https://github.com/alan-d-smith/synthetix-alpha', 'repo on GitHub ↗', 'link synth__link')}
      ${folio(13)}`,
    mount: (el) => W.riskGate(el, ctx),
  };

  /* ================= toolbox ================= */
  const buildsList = [
    { t: 'Bayesian classifiers', s: 'Python · from scratch', d: 'Naive Bayes and TAN, Gaussian too. Predicts viral songs; checked against scikit-learn.', href: 'https://github.com/ciprian-mx/exploring-Bayesian-classifiers', c: 'y', r: -2 },
    { t: 'Sorting benchmark', s: 'C++ · team of 3', d: '9 algorithms × 9 data families, up to 10M elements. Radix won the big league. Insertion sort won the tiny one.', href: 'https://github.com/bencheamatei/Sorting-Algorithms', c: 'p', r: 1.5 },
    { t: 'Trip Planner', s: 'C# · AI summaries', d: 'Plans group trips and summarises the itinerary with AI. Because the group chat never will.', href: 'https://github.com/ciprian-mx/Trip-Planner', c: 'b', r: 2 },
    { t: 'StellarLogix', s: 'C++ · OOP', d: 'Interstellar logistics. House rule: no public attributes. Not even in space.', href: 'https://github.com/ciprian-mx/proiect-poo', c: 'g', r: -1.5 },
    { t: 'ML resources', s: 'notebooks', d: 'Classic algorithms with code, Kaggle’s Spaceship Titanic, a diabetes case study and a roadmap.', href: 'https://github.com/ciprian-mx/ML-resources', c: 'w', r: 1 },
  ];
  const builds = {
    cls: 'pg-builds',
    html: `
      ${kick('07', 'Toolbox')}
      <h2 class="h1 builds__h">Side builds</h2>
      <p class="builds__sub hand">smaller experiments, all on GitHub</p>
      <div class="cards">
        ${buildsList
          .map(
            (b) => `<a class="icard icard--${b.c}" style="--r:${b.r}deg" href="${b.href}" target="_blank" rel="noopener">
              <b>${b.t}</b><span class="icard__s">${b.s}</span><span class="icard__d">${b.d}</span><span class="icard__go">↗</span></a>`
          )
          .join('')}
        <div class="wip" style="--r:-6deg">${tape('left:30%;top:-10px;--r:3deg')}<b>FMI-OS</b> a browser OS for UniBuc students. Under construction. Don’t look yet.</div>
      </div>
      ${folio(14)}`,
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
      g: 'Data & ML',
      items: [
        ['pandas', 'df.head() is my love language'],
        ['NumPy', 'broadcasting, on purpose this time'],
        ['Matplotlib', 'plt.show() and pray'],
        ['scikit-learn', 'the baseline everyone forgets to beat'],
        ['LLMs & RAG', 'extract, retrieve, verify. trust, then check'],
        ['gs-quant', 'finance, but make it Python'],
        ['Alpaca SDK', 'paper trading, real nerves'],
      ],
    },
  ];
  const palette = ['#ffd23f', '#f2726f', '#86c8ff', '#4fc1bb', '#b9a2ff', '#ff9ec7', '#ff8a3d', '#c8e27a', '#fffdf6'];
  let k = 0;
  const inventory = {
    cls: 'pg-inv',
    html: `
      ${kick('07', 'Toolbox')}
      <h2 class="h1">Inventory</h2>
      <p class="inv__sub">A sticker sheet of things I use. <b>Click to peel one</b>, drag it around. They’re reusable, unlike my sleep schedule.</p>
      <div class="sheet" data-ui>
        ${skills
          .map(
            (grp) => `<div class="sheet__g"><h5>${grp.g}</h5><div class="sheet__row">${grp.items
              .map(([name, quip]) => {
                const c = palette[k % palette.length];
                const r = ((k * 37) % 11) - 5;
                k++;
                return `<button type="button" class="skill" style="--c:${c};--r:${r}deg" aria-label="${name}: ${quip}"><span class="skill__f">${name}</span><span class="skill__b">${quip}</span></button>`;
              })
              .join('')}</div></div>`
          )
          .join('')}
      </div>
      ${folio(15)}`,
    mount: (el, book) => W.stickers(el, book, ctx),
  };

  /* ================= life ================= */
  const quests = {
    cls: 'pg-quests',
    html: `
      ${kick('08', 'Life')}
      <h2 class="h1">Side<br>quests</h2>
      <figure class="polaroid quests__gus" style="--r:5deg">
        ${tape('left:30%;top:-12px;--r:-6deg')}
        <img src="./img/gus.webp" alt="Gus the hamster, eating a cherry tomato" />
        <figcaption>Gus · Chief Compute Officer<br>runs on tomatoes</figcaption>
      </figure>
      <p class="quests__under hand" aria-hidden="true">secret ingredient:<br>more butter.</p>
      <div class="quest quest--ball">
        <h4>Football</h4>
        <p>Penalty kicks are predictable, so I built a goalkeeper that learns. Try to beat it:</p>
        <div class="pk" data-ui>
          <div class="pk__goal"><i class="pk__net"></i><i class="pk__keeper"></i><i class="pk__ball"></i></div>
          <div class="pk__btns"><button type="button" class="btn" data-dir="0">↖ left</button><button type="button" class="btn" data-dir="1">↑ middle</button><button type="button" class="btn" data-dir="2">↗ right</button></div>
          <p class="pk__msg" aria-live="polite">The keeper studies your last shots.</p>
        </div>
      </div>
      <div class="quest quest--film">
        <h4>Fantasy films</h4>
        <p>Rewatched Harry Potter, The Hobbit and The Lord of the Rings more times than my lecture notes. Known weakness: the 1 a.m. marathon.</p>
        <div class="tickets"><span class="ticket" style="--r:-4deg">ADMIT ONE<b>extended edition</b><i>01:00</i></span><span class="ticket" style="--r:5deg">ADMIT ONE<b>the sequel</b><i>04:12</i></span></div>
      </div>
      ${folio(16)}`,
    flap: {
      y: 246,
      w: 236,
      h: 330,
      cls: 'flap--recipe',
      outside: `<span class="fold__k">↖ unfold the recipe</span><b class="fold__t">Cooking</b><span class="fold__s">How I decompress. Unlike code, you can’t <code>git revert</code> a risotto.</span>`,
      inside: `<h4>Risotto à la Backprop</h4>
        <p class="rec__k">serves 2 · or 1 researcher</p>
        <ul class="rec__ing"><li>arborio rice, 160 g</li><li>warm stock (like a GPU)</li><li>parmesan, generously</li><li>butter, more than that</li><li>patience: n_epochs = 18 min</li></ul>
        <ol class="rec__steps"><li>Toast the rice. Warm-up phase.</li><li>One ladle at a time. This is gradient descent.</li><li>Stir. Leave it and it overfits to the pan.</li><li>Early stopping at al dente.</li><li>Butter + parmesan. Ship it.</li></ol>`,
    },
    mount: (el, book, pops) => {
      W.penalty(el, ctx);
      book.on((type, d) => type === 'flap' && d.open && pops?.contains(d.el) && ctx.eggs.find('chef'));
    },
  };

  const mtnFront = ridge(7, [0.55, 1, 0.62]);
  const mtnMid = ridge(21, [0.8, 0.5, 0.92, 0.6]);
  const mtnBack = ridge(43, [0.7, 0.95, 0.75, 0.85, 0.6]);
  const nextUp = {
    cls: 'pg-next',
    html: `
      ${kick('08', 'What’s next')}
      <h2 class="h1">Next:<br>mountains.</h2>
      <p class="lede">The plan: a research master’s in machine learning. Ideally somewhere with mountains.</p>
      <ol class="route">
        <li><b>2025</b>UniBuc, CS</li><li><b>2026</b>first shared task</li><li><b>2028</b>BSc</li><li><b>next</b>MSc in ML</li>
      </ol>
      <p class="next__open">Open to research internships, NLP &amp; ML collaborations, and anything with a hard problem and a whiteboard.</p>
      <div class="next__sky" aria-hidden="true">${halftoneRule(260, 24, 6, '#3e4ce0')}</div>
      ${folio(17)}`,
    pops: `
      <div class="popup mtn mtn--back" style="left:16px;top:468px;width:520px;height:250px;--stand:-78deg"><div class="popup__face" style="clip-path:${mtnBack}"></div></div>
      <div class="popup mtn mtn--mid" style="left:40px;top:560px;width:500px;height:220px;--stand:-68deg"><div class="popup__face" style="clip-path:${mtnMid}"></div></div>
      <div class="popup mtn mtn--front" style="left:24px;top:640px;width:520px;height:190px;--stand:-56deg">
        <div class="popup__face" style="clip-path:${mtnFront}"></div>
        <span class="mtn__flag"><i></i>MSc ML</span>
      </div>`,
  };

  /* ================= websites ================= */
  const greet = {
    cls: 'pg-greet',
    html: `
      ${kick('09', 'Websites')}
      <div class="greet">
        <span class="greet__from">Greetings from</span>
        <span class="greet__big" style="background-image:url(./sites/seasunandfun.webp)">the web</span>
        <span class="greet__sub">40+ websites · 6 countries · 1 agency</span>
      </div>
      <p>Before I trained models, I built websites: a dental clinic, a school, a conductor, an NGO, holiday homes, an author, a vet pharmacy and my own agency. Eight of them sent postcards.</p>
      <div class="stamps" data-ui>
        ${SITES.map(
          (s, i) => `<button type="button" class="pstamp" style="--c:${s.color};--r:${[-6, 4, -3, 7, -5, 3, -7, 5][i]}deg" data-card="${i}" aria-label="Show the ${s.name} postcard"><span class="pstamp__in"><b>${s.name}</b><i>${s.host}</i><em>${['1 leu', '2 lei', '5 lei', '1 leu', '3 €', '2 lei', '0 lei', '1 leu'][i]}</em></span></button>`
        ).join('')}
      </div>
      <p class="hand greet__note">all real, all live, all made with too much coffee. pick a stamp →</p>
      ${folio(18)}`,
    mount: (el) => W.stampLinks(el, ctx),
  };

  const cards = {
    cls: 'pg-cards',
    html: `
      ${kick('09', 'Postcards from the agency')}
      <div class="deck" data-ui></div>
      <div class="deck__nav" data-ui>
        <button type="button" class="btn btn--round" data-act="prev" aria-label="Previous postcard">←</button>
        <span class="deck__count">1 / ${SITES.length}</span>
        <button type="button" class="btn btn--round" data-act="next" aria-label="Next postcard">→</button>
        <button type="button" class="btn" data-act="flip">flip it ↻</button>
        <a class="btn btn--ink" data-act="visit" href="${SITES[0].url}" target="_blank" rel="noopener">visit ↗</a>
      </div>
      <p class="hand deck__hint">hover the picture to scroll the site · click it to look closer</p>
      <div class="kraft" aria-hidden="true"><span>Agency correspondence · please handle with care</span></div>
      ${folio(19)}`,
    mount: (el, book) => W.postcards(el, book, ctx),
  };

  /* ================= contact ================= */
  const tear = [
    { t: 'Email', s: 'write to me', href: `mailto:${ME.email}` },
    { t: 'LinkedIn', s: '/in/ciprian-mitoceanu', href: ME.linkedin, ext: 1 },
    { t: 'GitHub', s: '@ciprian-mx', href: ME.github, ext: 1 },
    { t: 'Resume', s: 'PDF, new tab', href: ME.resume, ext: 1 },
  ];
  const contact = {
    cls: 'pg-contact',
    html: `
      ${kick('10', 'Contact')}
      <h2 class="h1">Say<br>hello.</h2>
      <p class="lede">Research collaborations, internships, a hard problem, or just a good fantasy recommendation. My inbox is open.</p>
      <div class="flyer" style="--r:-1.5deg">
        ${tape('left:42%;top:-12px;--r:-3deg')}
        <h3 class="flyer__h">Wanted:<br>hard problems</h3>
        <p class="flyer__p">Reward: rigour, enthusiasm and a well-tested pipeline. Based in Bucharest, Romania.</p>
        <div class="flyer__tabs">${tear
          .map((t) => `<a class="tear" href="${t.href}" ${t.ext ? 'target="_blank" rel="noopener"' : ''}><b>${t.t}</b><span>${t.s}</span></a>`)
          .join('')}</div>
      </div>
      <p class="contact__mail"><a href="mailto:${ME.email}">${ME.email}</a></p>
      <p class="hand contact__note">tear one off ↑</p>
      ${folio(20)}`,
    mount: (el) => W.tearOff(el, ctx),
  };

  const backInside = {
    cls: 'pg-eggs',
    tab: { label: 'Contact', ...tabOf(11) },
    html: `
      ${kick('11', 'Appendix')}
      <h2 class="h2">Easter eggs</h2>
      <p class="eggs__count"><b data-egg-count>0</b> / ${EGGS.length} found <span>(the counter in the corner remembers)</span></p>
      <ol class="egglist">${EGGS.map((e) => `<li data-egg-item="${e.id}"><i class="egg__box" aria-hidden="true"></i><span class="egg__name">? ? ?</span><span class="egg__hint">${e.hint}</span></li>`).join('')}</ol>
      <div class="credits">
        <p>Made by hand with Three.js, CSS 3D transforms, rough.js and the Web Audio API. Set in Anton, Instrument Serif, Space Grotesk, JetBrains Mono and Caveat.</p>
        <p>No hamsters were harmed. One tomato was.</p>
        <p>© 2026 Ciprian-Minodor Mitoceanu</p>
      </div>
      <div class="eggs__btns" data-ui><button type="button" class="btn btn--ink" data-act="close-book">Close the notebook</button><button type="button" class="btn" data-act="reset-eggs">Reset eggs</button></div>
      ${folio(21)}`,
    mount: (el) => {
      el.querySelector('[data-act="close-book"]').addEventListener('click', () => ctx.putDown?.());
      el.querySelector('[data-act="reset-eggs"]').addEventListener('click', () => ctx.eggs.reset());
    },
  };

  /* ================= assemble ================= */
  function tabOf(spread) {
    const s = SECTIONS.find((x) => x.spread === spread);
    const i = spread - 2;
    return { label: s.label, color: s.tab, ink: s.ink, y: 20 + i * 80 };
  }
  const leaves = [
    { kind: 'cover', front: cover, back: insideCover },
    { kind: 'paper', front: title, back: hello },
    { kind: 'paper', front: idCard, back: origin, tab: tabOf(2) },
    { kind: 'paper', front: trophy, back: argpart, tab: tabOf(3) },
    { kind: 'paper', front: spy, back: cot, tab: tabOf(4) },
    { kind: 'paper', front: vc, back: founder, tab: tabOf(5) },
    { kind: 'paper', front: lessons, back: verba, tab: tabOf(6) },
    { kind: 'paper', front: synth, back: builds, tab: tabOf(7) },
    { kind: 'paper', front: inventory, back: quests, tab: tabOf(8) },
    { kind: 'paper', front: nextUp, back: greet, tab: tabOf(9) },
    { kind: 'paper', front: cards, back: contact, tab: tabOf(10) },
  ];

  // every face: [data-go] links, "you are here" animations, hand-drawn doodles
  const N = leaves.length;
  const faces = [];
  const wrap = (spec, spread) => {
    const own = spec.mount;
    spec.mount = (el, book, pops) => {
      if (spec.style) el.setAttribute('style', (el.getAttribute('style') || '') + ';' + spec.style);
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
    return spec;
  };
  leaves.forEach((L, i) => {
    wrap(L.front, i);
    wrap(L.back, i + 1);
  });
  wrap(backInside, N);

  // pages "arrive" (stamps thump, bars fill) a moment after their spread opens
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
    book.on((type, d) => {
      if (type === 'spread') setHere(d);
      if (type === 'ready') {
        W.doodles(book.root);
        setHere(book.current);
      }
    });
  };

  return { leaves, backInside };
}
