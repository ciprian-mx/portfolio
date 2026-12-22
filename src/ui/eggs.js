/* Easter eggs: found ones are remembered in localStorage and ticked off on the last page. */

export const EGGS = [
  { id: 'pickup', name: 'Tutorial complete', hint: 'Pick up the notebook. (Freebie.)' },
  { id: 'lights', name: 'Lights out', hint: 'The bulb has a pull chain.' },
  { id: 'coffee', name: 'Caffeinated', hint: 'There is coffee. Drink it.' },
  { id: 'terminal', name: 'sudo', hint: 'The laptop is still on.' },
  { id: 'hire', name: 'Excellent decision', hint: 'The terminal has a command.' },
  { id: 'books', name: 'Literature review', hint: 'Judge a book by its cover.' },
  { id: 'duck', name: 'Rubber duck debugging', hint: 'Explain your bug to the duck.' },
  { id: 'phone', name: 'Ai mâncat?', hint: 'Check the phone. Mum texted.' },
  { id: 'gus', name: 'Chief Compute Officer', hint: 'Hamsters can smell tomatoes.' },
  { id: 'ring', name: 'My precious', hint: 'Small, golden, on the desk.' },
  { id: 'cube', name: 'Already solved', hint: 'Twist the cube a few times.' },
  { id: 'ball', name: 'Kick-off', hint: 'An old football wants a kick.' },
  { id: 'paper', name: 'Reviewer 2', hint: 'Somebody crumpled a draft.' },
  { id: 'holo', name: 'Knot theory', hint: 'Poke the floating knot.' },
  { id: 'konami', name: 'Up up down down', hint: 'One card on the desk is a code.' },
  { id: 'spy', name: 'Spy catcher', hint: 'Run the solver in Research.' },
  { id: 'sticker', name: 'Honest label', hint: 'Turn over a label in Toolbox.' },
  { id: 'chef', name: 'Chef’s kiss', hint: 'A recipe is folded into Life.' },
  { id: 'map', name: 'Gradient ascent', hint: 'One pull opens the route map.' },
  { id: 'unfold', name: 'Paper engineer', hint: 'Unfold eight different things.' },
  { id: 'print', name: 'The small print', hint: 'Zoom in on a thin line. Read it.' },
  { id: 'uv', name: 'Invisible ink', hint: 'Lights off. Search the pages.' },
  { id: 'postcards', name: 'Wish you were here', hint: 'Read the back of each postcard.' },
  { id: 'end', name: 'The end?', hint: 'Read to the very last page.' },
];

export function createEggs({ hud, audio }) {
  const KEY = 'nb-eggs-v1';
  let found = new Set();
  try {
    found = new Set(JSON.parse(localStorage.getItem(KEY) || '[]').filter((id) => EGGS.some((e) => e.id === id)));
  } catch (e) {
    /* corrupted storage: start fresh */
  }
  const listeners = new Set();
  let book = null;

  function paint() {
    hud.setEggs(found.size, EGGS.length);
    if (!book) return;
    book.root.querySelectorAll('[data-egg-item]').forEach((li) => {
      const egg = EGGS.find((e) => e.id === li.dataset.eggItem);
      const got = found.has(egg.id);
      li.classList.toggle('is-found', got);
      li.querySelector('.egg__name').textContent = got ? egg.name : 'Not found yet';
    });
    book.root.querySelectorAll('[data-egg-count]').forEach((n) => (n.textContent = found.size));
  }

  function find(id) {
    const egg = EGGS.find((e) => e.id === id);
    if (!egg || found.has(id)) return false;
    found.add(id);
    try {
      localStorage.setItem(KEY, JSON.stringify([...found]));
    } catch (e) {
      /* private mode: fine, just forgetful */
    }
    audio.play('egg');
    const all = found.size === EGGS.length;
    hud.toast(all ? 'All easter eggs found' : egg.name, all ? 'You read the whole lab notebook. Gus is impressed.' : `Easter egg ${found.size} of ${EGGS.length}`);
    paint();
    listeners.forEach((fn) => fn(id, found.size));
    return true;
  }

  return {
    find,
    has: (id) => found.has(id),
    get count() {
      return found.size;
    },
    total: EGGS.length,
    attachBook(b) {
      book = b;
      paint();
    },
    paint,
    on: (fn) => listeners.add(fn),
    reset() {
      found.clear();
      localStorage.removeItem(KEY);
      paint();
    },
  };
}
