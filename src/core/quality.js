/*
  How much this computer can take.

  The notebook is HTML and always sharp. The desk behind it is the expensive half. It is timed at two sharpnesses,
  which tells how many of its pixels fit in a frame, and that picks one of the levels below: once behind the loader,
  and again when the page has gone quiet, because while it loads every computer looks slow.

  That is only a first guess: a graphics chip that saves power looks up to three times slower than it is. So from
  then on the frame loop reports how long frames really take while something moves. As long as they come on time the
  desk gets sharper; when they come late it gets softer, and then the next level down takes over.

  ambient   frames a second for what moves by itself (steam, dust, hologram): [on the desk, while reading]
  parallax  how far the view follows the pointer: [on the desk, while reading]
  turns     when a turning page moves its shadow on the desk: 'live', 'after' it has landed, or 'skip'
  covered   ms between pictures of the desk while the zoomed-in notebook hides nearly all of it
  paper     the origami breathes
  quick     short page turns and camera moves
  still     the desk is only drawn once everything has stopped moving

  ?quality=light (or full, balanced, still) in the address keeps that level.
*/
const LEVELS = {
  full: { ambient: [60, 30], parallax: [1, 0.15], turns: 'live', covered: 0, paper: true, quick: false, still: false },
  balanced: { ambient: [30, 0], parallax: [1, 0], turns: 'after', covered: 100, paper: true, quick: false, still: false },
  light: { ambient: [0, 0], parallax: [0, 0], turns: 'after', covered: 150, paper: false, quick: false, still: false },
  still: { ambient: [0, 0], parallax: [0, 0], turns: 'skip', covered: 0, paper: false, quick: true, still: true },
};
const ORDER = Object.keys(LEVELS);

// The first guess, in ms for one picture of the desk
const FAST = 9; // everything at once, at full sharpness
const MOVING = 16; // aim for this while the view moves
const RESTING = { full: Infinity, balanced: 40, light: 60, still: 250 }; // and for this once everything is still
const SOFTEST = 0.5; // pixels of the desk are never drawn bigger than 2 × 2 CSS pixels

const SAMPLES = 30; // frames to look at before changing anything
const LATE = 24; // ms: slower than 60 frames a second, with some room
const SLIDES = 120; // ms: this is a slide show
const RETRY = 20000; // ms before trying again what was too much, twice as long after every failure

export function createQuality({ reducedMotion = false } = {}) {
  // moving, resting: pixels of the desk per CSS pixel. Infinity means as sharp as the screen
  const q = { level: '', moving: Infinity, resting: Infinity, measure, watch, onChange: null };
  const asked = new URLSearchParams(location.search).get('quality');
  const pinned = ORDER.includes(asked) ? asked : null;

  function use(level) {
    Object.assign(q, LEVELS[level], { level });
    if (reducedMotion) Object.assign(q, { ambient: [0, 0], parallax: [0, 0], paper: false, quick: true });
    q.onChange?.();
  }

  let screen = () => 1; // the sharpest the desk can get: what the screen has

  /* time(ratio): milliseconds to draw the desk with that many pixels per CSS pixel. sharpest(): what the screen has.
     software: there is no graphics card, the processor draws everything (no need to time that: it is slow) */
  function measure(time, sharpest, software) {
    if (software && !pinned) {
      Object.assign(q, { moving: SOFTEST, resting: 0.6 });
      use('still');
      return;
    }
    screen = sharpest;
    const top = screen();
    const all = time(top);
    const quarter = all > 150 ? all * 0.45 : time(top / 2); // no need to make a slow computer wait twice
    const pixels = Math.max(0.01, (all - quarter) / 0.75); // the part that grows with the number of pixels
    const rest = Math.max(0, all - pixels);
    const ratioFor = (ms) => Math.max(SOFTEST, Math.min(1, Math.sqrt(Math.max(0, ms - rest) / pixels)) * top);
    const softest = rest + pixels * (ratioFor(MOVING) / top) ** 2;
    use(pinned || (all < FAST ? 'full' : softest < 24 ? 'balanced' : softest < 70 ? 'light' : 'still'));
    q.moving = q.level === 'full' ? Infinity : Math.max(proven, ratioFor(MOVING));
    q.resting = q.level === 'full' ? Infinity : Math.max(q.moving, ratioFor(RESTING[q.level]));
    q.cost = { all: +all.toFixed(1), quarter: +quarter.toFixed(1) };
  }

  // The screen's own pace: battery savers hold a page at 30 frames a second, and that is not this page being slow.
  let pace = 1000;
  let last = 0;
  let loading = true;
  const beat = (ts) => {
    if (ts - last > 3) pace = Math.min(pace, ts - last);
    last = ts;
  };
  requestAnimationFrame(function tick(ts) {
    if (!loading) return;
    beat(ts);
    requestAnimationFrame(tick);
  });

  let proven = 0; // the sharpest moving desk that has kept up so far
  let retryAt = 0;
  let pause = RETRY;
  const wait = () => {
    retryAt = last + pause;
    pause *= 2;
  };
  const frames = [[], []]; // how long frames took: only the notebook moved, or the desk was drawn as well

  /* every frame: its timestamp, whether the view or a page was moving, and whether the desk was drawn */
  function watch(ts, moving, desk) {
    const ms = ts - last;
    loading = false;
    beat(ts);
    if (!moving || q.still || document.hidden) return;
    const list = frames[+desk];
    if (list.push(ms) < SAMPLES) return;
    list.sort((a, b) => a - b);
    const typical = list[SAMPLES >> 1];
    const slow = list[Math.floor(SAMPLES * 0.85)];
    list.length = 0;

    if (!desk) {
      // only the notebook moved: drawing less of the desk changes nothing, but short page turns beat a slide show
      if (typical > SLIDES && !pinned) use('still');
      return;
    }
    const late = Math.max(LATE, pace * 1.4);
    const now = Math.min(q.moving, screen());
    if (slow < late) {
      proven = now;
      if (now < screen() && ts > retryAt) q.moving = Math.min(screen(), now * 1.25);
      return;
    }
    if (proven && proven < now) {
      q.moving = proven;
      wait();
      return;
    }
    if (typical < late) return; // now and then a late one
    proven = 0;
    wait();
    if (typical < SLIDES && now > SOFTEST * 1.1) {
      q.moving = Math.max(SOFTEST, now * 0.8);
      return;
    }
    const next = ORDER[ORDER.indexOf(q.level) + 1];
    if (pinned || (next === 'still' && typical < SLIDES)) return; // slow, but it still moves
    use(next);
  }

  use(pinned || 'full');
  return q;
}
