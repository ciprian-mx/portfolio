/*
  Paper that opens. Every fold is described in pages.js as { kind, x, y, w, h, cover, ... } in page
  pixels and built here; styles/folds.css holds the hinges.

    leaf     a leaflet glued to the outer edge, opens past the page       inside
    letter   a sheet folded in three, or in half with only `top`/`bot`    top, mid, bot
    gate     two doors that meet in the middle                            inside, left, right, covers: [l, r]
    lift     a lid hinged at the top                                      inside, under
    strip    a concertina, opens to the right, any even number of panels  panels: [html, ...]
    map      a Miura-folded sheet, opens with one pull                    draw() -> { url, w, h }
*/
import { MARK } from './art.js';
import { miura, tweenModel } from './origami.js';

const div = (cls, html = '') => {
  const e = document.createElement('div');
  e.className = cls;
  e.innerHTML = html;
  return e;
};
const closer = () => {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'fold__x';
  b.setAttribute('aria-label', 'Fold it back');
  b.innerHTML = MARK.close;
  return b;
};

const KINDS = {
  leaf(el, s, cover) {
    const inside = div('fold__face fold__in', s.inside);
    inside.append(closer());
    cover.classList.add('fold__back');
    el.append(inside, cover);
    return [inside];
  },

  letter(el, s, cover) {
    const mid = div('fold__p letter__mid', '');
    mid.append(div('fold__face', s.mid));
    el.append(mid);
    const parts = [mid];
    cover.classList.add('fold__back');
    if (s.bot) {
      const bot = div('fold__p letter__bot');
      const face = div('fold__face', s.bot);
      bot.append(face, s.top ? div('fold__back letter__blank') : cover);
      el.append(bot);
      parts.push(face);
    }
    if (s.top) {
      const top = div('fold__p letter__top');
      const face = div('fold__face', s.top);
      top.append(face, cover);
      el.append(top);
      parts.push(face);
    }
    parts[parts.length - 1].append(closer());
    return parts;
  },

  gate(el, s, cover) {
    const inside = div('fold__in', s.inside);
    inside.append(closer());
    const l = div('fold__p gate__d gate__l');
    const r = div('fold__p gate__d gate__r');
    cover.innerHTML = s.covers[0];
    l.append(cover, div('fold__back', s.left || ''));
    const right = div('fold__cover', s.covers[1]);
    right.setAttribute('aria-hidden', 'true');
    r.append(right, div('fold__back', s.right || ''));
    el.append(inside, l, r);
    return [inside];
  },

  lift(el, s, cover) {
    const inside = div('fold__in', s.inside);
    const lid = div('fold__p lift__lid');
    lid.append(cover, div('fold__back', s.under || ''));
    el.append(inside, lid);
    return [inside];
  },

  strip(el, s, cover) {
    // each panel is hinged on the one before it; the last one's back is the cover
    let host = el;
    const parts = [];
    s.panels.forEach((html, i) => {
      const p = div(`fold__p strip__p ${i ? (i % 2 ? 'is-odd' : 'is-even') : 'is-first'}`);
      const face = div('fold__face', html);
      p.append(face);
      const last = i === s.panels.length - 1;
      if (i) p.append(last ? cover : div('fold__back strip__blank'));
      if (last && s.panels.length > 2) face.append(closer());
      if (last) cover.classList.add('fold__back');
      host.append(p);
      host = p;
      parts.push(face);
    });
    el.style.setProperty('--n', s.panels.length);
    return parts;
  },

  map(el, s, cover) {
    const host = div('fold__map');
    const body = div('fold__mapwrap');
    body.append(host);
    el.append(body, cover);
    el._model = null;
    el._open = (open) => {
      if (!el._model) {
        const art = s.draw();
        el._model = miura(host, { cols: s.cols, rows: s.rows, w: art.w, h: art.h, image: art.url });
        el._model.set(0);
      }
      const go = () => tweenModel(el._model, open ? 1 : 0, open ? 1500 : 900);
      if (open) requestAnimationFrame(go);
      else go();
    };
    return [body];
  },
};

export function buildFold(spec, side, book) {
  const el = div(`fold fold--${spec.kind} fold--on-${side} ${spec.cls || ''}`);
  el.dataset.open = '0';
  if (spec.id) el.dataset.fold = spec.id;
  el.style.width = spec.w + 'px';
  el.style.height = spec.h + 'px';
  el.style.top = spec.y + 'px';
  if (spec.kind !== 'leaf') el.style.left = spec.x + 'px';

  const cover = document.createElement('button');
  cover.type = 'button';
  cover.className = 'fold__cover';
  cover.innerHTML = spec.cover || '';
  cover.setAttribute('aria-expanded', 'false');
  if (spec.label) cover.setAttribute('aria-label', spec.label);

  const parts = KINDS[spec.kind](el, spec, cover);
  parts.forEach((p) => (p.inert = true));

  el._toggle = (open = el.dataset.open !== '1', viaKeyboard = false) => {
    if ((el.dataset.open === '1') === open) return;
    if (open && spec.solo) book.closeFolds();
    el.dataset.open = open ? '1' : '0';
    cover.setAttribute('aria-expanded', String(open));
    cover.tabIndex = open ? -1 : 0;
    parts.forEach((p) => (p.inert = !open));
    el._open?.(open);
    book.sfx(open ? 'unfold' : 'fold');
    book.emit('fold', { open, el, id: spec.id, reach: spec.kind === 'leaf' ? spec.w * (side === 'back' ? -1 : 1) : 0 });
    if (viaKeyboard) (open ? el.querySelector('.fold__x') : cover)?.focus({ preventScroll: true });
  };
  el.dataset.solo = spec.solo ? '1' : '0';

  el.addEventListener('click', (e) => {
    const isOpen = el.dataset.open === '1';
    if (isOpen && !e.target.closest('.fold__x') && e.target.closest('a, button, input, label, [data-ui]')) return;
    e.stopPropagation();
    el._toggle(!isOpen, e.detail === 0);
  });
  return el;
}
