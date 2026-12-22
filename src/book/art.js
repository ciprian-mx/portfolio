/*
  Everything on the pages that is drawn by maths instead of by hand.

  The ornament is guilloché: the interlaced curves engraved on banknotes and share certificates. Each
  rosette is a handful of sine waves wrapped around a circle, with its numbers taken from a word, so
  every section of the notebook has its own and it always comes out the same.
*/

const TAU = Math.PI * 2;

/* a small random generator seeded by a word */
export function seeded(word) {
  let h = 2166136261;
  for (const c of String(word)) h = Math.imul(h ^ c.codePointAt(0), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
}

/* ------------------------------------------------------------------ */
/* Guilloché rosettes */

/* three nested bands of lace: [a, b] radii, n lobes, d how deep they are, m strands, k waves per turn */
export function guilloche(word, detail = 1) {
  const r = seeded(word);
  const n = 7 + Math.floor(r() * 7);
  const a = 0.56 + r() * 0.1;
  const c = 0.27 + r() * 0.1;
  const m = (x) => Math.max(3, Math.round(x * detail));
  return [
    { a, b: 0.985, n, d: 0.16 + r() * 0.14, q: 0.2 + r() * 0.25, m: m(11), k: n * (r() < 0.5 ? 3 : 2) },
    { a: c, b: a + 0.07, n, d: -(0.22 + r() * 0.14), q: 0.2 + r() * 0.2, m: m(9), k: n * 2 },
    { a: c * 0.42, b: c + 0.04, n, d: 0.2 + r() * 0.12, q: 0.15 + r() * 0.2, m: m(7), k: n * (r() < 0.5 ? 2 : 1) },
  ];
}

/* the same flower for small sizes: only the chains of petals, in a heavier line */
export function guillocheMini(word) {
  const r = seeded(word);
  const n = 7 + Math.floor(r() * 7); // as many petals as the big one
  const s = seeded(word + ' mini');
  const waist = 0.4 + s() * 0.18;
  const strands = s() < 0.5 ? 2 : 3;
  return [
    { a: waist, b: 0.97, n, d: 0, q: 0, m: strands, k: n },
    { a: waist * 0.46, b: waist - 0.02, n, d: 0, q: 0, m: 2, k: s() < 0.5 ? n : Math.ceil(n / 2) },
  ];
}

export function drawRosette(g, cx, cy, R, bands, { color = '#000', width = 1, steps = 1500 } = {}) {
  g.strokeStyle = color;
  g.lineWidth = width;
  g.lineJoin = 'round';
  for (const b of bands) {
    const mid = (b.a + b.b) / 2;
    const half = (b.b - b.a) / 2;
    for (let j = 0; j < b.m; j++) {
      const phase = (TAU * j) / b.m;
      g.beginPath();
      for (let i = 0; i <= steps; i++) {
        const t = (TAU * i) / steps;
        const lobe = Math.cos(b.n * t);
        const r = (mid + b.d * lobe * half + half * (1 - b.q * lobe) * Math.sin(b.k * t + phase)) * R;
        const x = cx + r * Math.cos(t);
        const y = cy + r * Math.sin(t);
        if (i) g.lineTo(x, y);
        else g.moveTo(x, y);
      }
      g.closePath();
      g.stroke();
    }
  }
}

function canvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

const cache = new Map();
/* a rosette as a CSS url(), black on nothing: use it as a mask and colour it with a background */
export function rosetteURL(word, px = 128, { detail = 1, width = 1, bands } = {}) {
  const key = [word, px, detail, width].join('|');
  if (!cache.has(key)) {
    const c = canvas(px, px);
    drawRosette(c.getContext('2d'), px / 2, px / 2, px / 2 - 2, bands || guilloche(word, detail), { width, steps: Math.min(2000, 300 + px * 1.6) });
    cache.set(key, canvasURL(c));
  }
  return cache.get(key);
}

/* a section's rosette as a custom property on :root (--ros-research, or --ros-research-lg for the big one),
   drawn the first time a page asks for it */
const published = new Set();
export function rosetteVar(word, lg = false) {
  const name = `--ros-${word.toLowerCase().replace(/[^a-z]+/g, '-')}${lg ? '-lg' : ''}`;
  if (!published.has(name)) {
    published.add(name);
    const url = lg ? rosetteURL(word, 560, { detail: 0.9, width: 1.15 }) : rosetteURL(word, 120, { detail: 0, width: 2.9, bands: guillocheMini(word) });
    document.documentElement.style.setProperty(name, url);
  }
  return name;
}

/* a strip of plaited waves, for borders */
export function wavesURL({ w = 120, h = 24, strands = 5, waves = 1, color = '#000', width = 0.8 } = {}) {
  let d = '';
  for (let j = 0; j < strands; j++) {
    const ph = (TAU * j) / strands;
    for (let i = 0; i <= 40; i++) {
      const x = (i / 40) * w;
      const y = h / 2 + (h / 2 - width) * Math.sin((TAU * waves * i) / 40 + ph);
      d += `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`;
    }
  }
  return svgURL(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><path d="${d}" fill="none" stroke="${color}" stroke-width="${width}"/></svg>`);
}

/* engine turning, the "barleycorn" cut into watch dials: rows of sines, every other one flipped */
export function barleycornURL({ cell = 44, rows = 4, color = '#000', width = 0.7 } = {}) {
  const p = cell / rows / 1.6;
  const h = p * rows * 2;
  let d = '';
  for (let r = -1; r <= rows * 2 + 1; r++) {
    for (let i = 0; i <= 24; i++) {
      const y = r * p + p * 0.92 * Math.sin((TAU * i) / 24 + (r % 2 ? Math.PI : 0));
      d += `${i ? 'L' : 'M'}${((i / 24) * cell).toFixed(1)} ${y.toFixed(1)}`;
    }
  }
  return svgURL(`<svg xmlns="http://www.w3.org/2000/svg" width="${cell}" height="${h}" viewBox="0 0 ${cell} ${h}"><path d="${d}" fill="none" stroke="${color}" stroke-width="${width}"/></svg>`);
}

/* Generated pictures reach the CSS as short blob: names. As data: URLs they would sit in custom properties as
   hundreds of KB of text each, and the browser copies that text for every element it restyles. */
const blobURL = (data, type) => `url(${URL.createObjectURL(new Blob([data], { type }))})`;
export const svgURL = (svg) => blobURL(svg, 'image/svg+xml');
export function canvasURL(c) {
  const raw = atob(c.toDataURL('image/png').split(',')[1]);
  const bytes = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
  return blobURL(bytes, 'image/png');
}

/* ------------------------------------------------------------------ */
/* Gus, as a coat of arms: hamster sejant, holding a tomato */
export const HAMSTER =
  'M58 178C36 170 26 142 35 112C42 88 56 74 74 64C70 52 73 40 84 36C95 33 104 40 105 51C122 49 142 56 154 71C163 81 168 89 163 95C158 101 148 103 139 105C142 109 145 111 149 112A16 16 0 1 1 151 134C143 136 137 135 132 133C139 147 141 160 134 173C141 174 148 178 147 184L66 184C60 184 57 182 58 178ZM33 163A9 9 0 1 0 41 175C37 172 34 168 33 163Z';
/* the hype cycle as a relief engraving, with the names I would give its parts */
export function hypeCycle() {
  const f = (u) => Math.exp(-(((u - 0.2) / 0.08) ** 2)) + 0.6 / (1 + Math.exp(-(u - 0.7) / 0.055));
  const ridge = (k) => {
    let d = '';
    for (let i = 0; i <= 100; i++) d += `${i ? 'L' : 'M'}${(i * 4.48).toFixed(1)} ${(118 - f(i / 100) * 100 * k).toFixed(1)}`;
    return d;
  };
  let lines = '';
  for (let i = 1; i < 17; i++) lines += ridge(i / 17);
  return `<svg viewBox="0 0 448 126" role="img" aria-label="The hype cycle. The peak: the pitch deck. The dip: the first real question. The plateau: the part that works.">
    <g fill="none" stroke="currentColor"><path d="${lines}" stroke-width=".7" opacity=".62"/><path d="${ridge(1)}" stroke-width="1.8"/><path d="M0 118H448" stroke-width="1"/></g>
    <g class="hype__t"><text x="128" y="27">The pitch deck</text><text text-anchor="middle"><tspan x="213" y="88">The first</tspan><tspan x="213" y="105">real question</tspan></text><text x="446" y="46" text-anchor="end">The part that works</text></g></svg>`;
}

export function crest({ ink = 'currentColor', gap = '#10281f' } = {}) {
  const id = 'cr' + Math.random().toString(36).slice(2, 7);
  let lines = '';
  let hatch = '';
  for (let y = 30; y < 190; y += 4.3) lines += `M14 ${y}q22 -5 44 0t44 0t44 0t44 0`;
  for (let x = -120; x < 180; x += 5.2) hatch += `M${x} 190L${x + 150} 40`;
  return `<svg viewBox="16 24 162 168" aria-hidden="true"><defs>
      <clipPath id="${id}a"><path d="${HAMSTER}"/></clipPath>
      <clipPath id="${id}b"><path d="M20 90C40 60 70 60 74 64C56 96 50 130 78 150C100 164 128 160 137 135L150 190L20 190Z"/></clipPath></defs>
    <g fill="none" stroke="${ink}"><g clip-path="url(#${id}a)"><path d="${lines}" stroke-width="1.75"/><g clip-path="url(#${id}b)"><path d="${hatch}" stroke-width="1.5"/></g></g>
      <path d="${HAMSTER}" stroke-width="2.6" stroke-linejoin="round"/>
      <g stroke-width="2.6" stroke-linecap="round"><path d="M85 50c4-5 10-4 12 2"/><path d="M106 118c10 6 20 8 30 4"/><path d="M74 176c-4-20 8-36 26-34"/><path d="M118 88c-6 6-14 8-22 6" stroke-width="2"/><path d="M165 108l3-7M161 107l-3-6" stroke-width="2.4"/></g>
    </g>
    <circle cx="160" cy="122.500" r="13" fill="${ink}"/><path d="M154 117c3-3 7-4 10-3" stroke="${gap}" stroke-width="2" fill="none" stroke-linecap="round"/>
    <circle cx="130" cy="75" r="7.5" fill="${gap}"/><circle cx="130" cy="75" r="5.400" fill="${ink}"/><circle cx="131.800" cy="73.200" r="1.700" fill="${gap}"/></svg>`;
}

/* ------------------------------------------------------------------ */
/* A signature for the banknote, set in formal script and stored as an outline */
export const SIGNATURE =
  'M60 186Q58 186 55 178Q52 171 52 160Q43 159 37 153Q31 146 31 135Q31 124 36 111Q42 98 52 86Q40 83 35 76Q29 69 29 60Q29 53 35 45Q40 38 50 31Q59 25 71 21Q84 17 97 17Q100 17 103 17Q105 18 105 18Q105 19 104 19Q103 19 101 19Q99 19 96 19Q87 19 76 22Q65 26 55 33Q46 39 40 47Q33 55 33 64Q33 71 39 76Q44 81 53 84Q63 71 76 60Q89 49 103 41Q117 33 131 28Q145 23 158 23Q162 23 165 25Q168 26 168 30Q168 37 161 45Q155 52 145 59Q134 67 121 73Q108 79 94 83Q80 86 67 87Q54 101 46 115Q37 129 37 139Q37 147 41 151Q45 156 52 157Q52 144 56 131Q61 119 70 109Q78 100 88 94Q99 88 109 88Q118 88 122 92Q126 96 126 102Q126 110 121 120Q116 131 106 140Q96 149 84 154Q71 160 56 160Q55 160 54 160Q55 165 56 173Q57 180 60 184Q61 184 61 185Q61 185 61 185Q61 186 60 186ZM70 84Q81 83 93 79Q106 75 119 68Q132 62 142 55Q153 48 159 42Q165 35 165 31Q165 28 163 27Q161 26 158 26Q150 26 140 30Q129 35 117 44Q105 52 93 62Q81 73 70 84ZM57 158Q65 158 74 153Q82 149 90 142Q98 135 104 127Q110 119 114 112Q117 104 117 99Q117 91 108 91Q100 91 91 96Q81 101 73 110Q65 119 60 132Q54 144 54 157V158Q55 158 56 158Q57 158 57 158ZM181 74Q178 74 177 73Q175 71 175 68Q175 65 178 62Q181 59 185 59Q188 59 189 61Q191 63 191 65Q191 69 188 72Q185 74 181 74ZM131 160Q125 160 121 158Q118 156 118 152Q118 149 119 145Q121 141 125 135Q129 129 137 119Q145 109 158 94Q159 94 162 94Q165 94 167 94Q169 94 170 94Q171 94 171 94Q157 111 148 122Q139 132 134 139Q129 145 127 149Q126 152 126 154Q126 157 128 157Q131 157 133 157Q138 157 144 154Q150 150 157 145Q163 140 168 134Q174 129 177 125Q180 121 181 120L183 122Q182 123 178 127Q175 132 169 137Q164 143 157 148Q151 153 144 157Q138 160 131 160ZM110 229Q108 229 106 229Q104 229 102 228Q110 218 119 205Q129 193 139 179Q149 165 159 152Q168 138 176 127Q182 119 185 114Q189 109 193 105Q196 100 200 95Q203 90 209 83Q214 76 222 65Q226 65 228 65Q230 65 232 65Q233 65 234 65Q236 65 237 64Q229 75 223 82Q217 89 213 94Q209 99 206 103Q203 107 200 111Q196 115 192 121Q188 126 183 134L183 135Q214 106 228 98Q233 96 236 94Q240 93 246 93Q251 93 253 95Q255 98 255 101Q255 109 248 117Q242 126 226 138Q216 145 213 148Q210 151 210 153Q210 157 217 157Q224 157 231 153Q238 149 245 142Q251 136 257 130Q262 124 265 120L267 122Q264 125 259 132Q253 138 246 144Q239 151 231 156Q224 160 216 160Q211 160 208 158Q205 155 205 151Q205 144 212 135Q220 125 237 112Q246 106 248 103Q250 100 250 99Q250 98 249 97Q248 96 246 96Q241 96 237 97Q232 99 227 102Q221 105 213 112Q205 118 197 126Q188 133 180 142Q172 150 166 158Q161 165 155 173Q149 182 143 191Q136 201 131 209Q126 217 123 222Q119 228 119 228Q118 229 116 229Q113 229 110 229ZM281 160Q275 160 272 157Q268 155 268 150Q268 142 280 131Q291 120 311 107Q301 106 294 104Q286 102 282 100Q280 104 276 110Q273 115 267 122Q263 127 261 128Q259 130 258 131Q258 131 258 131Q257 131 257 131Q257 130 257 130Q257 129 259 128Q260 126 265 120Q270 114 274 109Q277 103 279 99Q276 97 275 94Q275 89 277 85Q280 82 284 82Q289 82 289 86Q289 88 288 90Q288 91 287 93Q285 95 285 98Q285 99 288 100Q292 101 297 102Q301 103 306 104Q311 105 314 105Q316 105 316 106Q317 106 317 106Q317 107 314 110Q308 114 303 120Q297 125 292 132Q287 138 284 143Q281 149 281 152Q281 157 285 157Q290 157 295 154Q301 150 307 146Q313 141 318 135Q323 130 327 126Q330 122 332 120L334 122Q332 124 328 129Q324 133 318 138Q313 144 307 149Q301 154 294 157Q287 160 281 160ZM376 74Q373 74 372 73Q370 71 370 68Q370 65 373 62Q376 59 380 59Q383 59 384 61Q386 63 386 65Q386 69 383 72Q380 74 376 74ZM326 160Q320 160 317 158Q313 156 313 152Q313 149 314 145Q316 141 320 135Q324 129 332 119Q340 109 353 94Q354 94 357 94Q361 94 362 94Q364 94 365 94Q366 94 367 94Q352 111 343 122Q334 132 329 139Q324 145 323 149Q321 152 321 154Q321 157 323 157Q326 157 328 157Q333 157 339 154Q346 150 352 145Q358 140 363 134Q369 129 372 125Q375 121 376 120L378 122Q377 123 373 127Q370 132 364 137Q359 143 353 148Q346 153 339 157Q333 160 326 160ZM375 160Q369 160 366 157Q363 153 363 147Q363 141 366 133Q369 126 375 119Q388 103 400 98Q411 93 421 93Q426 93 430 95Q433 97 433 101Q433 104 432 107Q435 103 438 100Q440 98 442 95Q444 96 448 96Q449 96 451 96Q454 96 455 95L422 135Q416 143 413 147Q410 152 410 154Q410 157 413 157Q419 157 424 154Q430 151 435 146Q441 142 446 136Q450 131 454 127Q458 122 460 120L462 122Q460 124 456 129Q452 133 447 139Q442 144 436 149Q430 154 424 157Q418 160 412 160Q402 160 402 154Q402 152 403 150Q404 147 406 144Q409 140 414 134L413 133Q401 148 391 154Q381 160 375 160ZM375 157Q382 157 392 150Q402 143 417 126Q419 123 421 120Q423 118 425 116Q427 112 429 109Q431 105 431 102Q431 99 429 98Q426 96 424 96Q419 96 408 103Q398 110 385 125Q378 134 374 141Q371 148 371 152Q371 157 375 157ZM513 160Q507 160 503 158Q500 156 500 153Q500 150 501 146Q502 143 506 137Q511 130 520 120Q528 111 531 106Q534 101 534 99Q534 98 533 97Q532 96 529 96Q527 96 524 97Q521 98 516 101Q508 106 497 117Q486 128 471 146L462 158Q460 158 457 158Q453 158 451 158Q449 158 447 159Q458 143 466 132Q473 122 477 116Q482 110 484 106Q486 103 487 102Q488 100 488 99Q488 96 486 96Q484 96 482 99Q479 102 475 106Q471 110 468 114Q464 119 462 122Q461 122 460 122Q459 121 460 120Q462 117 466 113Q470 108 473 104Q477 99 481 96Q486 93 489 93Q492 93 495 94Q498 96 497 100Q497 102 496 104Q495 106 493 110L472 139L473 140Q488 123 498 113Q508 103 515 98Q520 95 524 94Q527 93 530 93Q537 93 539 96Q542 99 542 103Q542 107 539 112Q537 118 531 126Q525 134 514 146Q509 151 508 152Q507 154 507 155Q507 156 509 157Q511 157 514 157Q520 157 526 154Q532 151 538 145Q544 140 549 135Q554 130 557 126Q560 121 561 120L563 122Q562 123 559 127Q555 132 550 137Q545 143 539 148Q533 153 526 157Q520 160 513 160ZM745 160Q739 160 736 158Q733 155 733 151Q733 148 736 142Q738 136 746 124Q755 110 767 95Q779 81 791 68Q803 55 815 43Q826 31 835 23Q831 26 825 30Q820 35 812 42Q804 49 793 60Q781 70 765 86Q757 94 741 110Q726 126 705 151Q700 157 698 158Q696 159 695 159Q694 159 693 158Q692 157 692 155Q692 147 698 134Q704 120 714 104Q725 87 739 68Q753 49 770 30Q765 35 750 50Q736 65 710 93Q688 117 670 132Q652 147 639 154Q627 160 618 160Q609 160 604 157Q600 153 600 148Q600 143 603 141Q606 139 609 139Q610 139 612 140Q614 141 614 143Q614 145 612 147Q610 148 608 148Q607 148 606 148Q604 148 603 147Q603 147 603 148Q603 148 603 148Q603 152 607 155Q611 157 618 157Q625 157 634 153Q644 149 657 139Q670 129 687 112Q704 95 727 70Q747 48 759 37Q772 25 778 20Q784 15 785 15Q786 15 787 15Q788 16 788 16Q788 17 786 18Q785 19 784 20Q783 21 781 23Q778 26 773 33Q768 41 761 51Q754 62 746 74Q738 86 731 98Q723 110 716 122Q710 133 705 141Q700 149 698 154Q709 141 717 132Q726 122 734 113Q742 105 750 96Q758 88 768 78Q778 68 791 56Q808 41 819 32Q831 22 837 19Q844 15 847 15Q848 15 848 16Q848 16 846 18Q843 20 840 22Q830 31 819 44Q808 57 796 73Q784 89 773 105Q761 121 751 136Q746 142 744 146Q742 149 741 151Q741 152 741 153Q741 158 746 158Q749 158 754 156Q759 155 764 152Q770 149 773 146Q774 146 774 147Q774 148 773 149Q769 153 764 155Q758 158 753 159Q748 160 745 160ZM842 74Q839 74 838 73Q836 71 836 68Q836 65 839 62Q842 59 846 59Q848 59 850 61Q852 63 852 65Q852 69 849 72Q846 74 842 74ZM792 160Q786 160 782 158Q779 156 779 152Q779 149 780 145Q782 141 786 135Q790 129 798 119Q806 109 819 94Q820 94 823 94Q826 94 828 94Q830 94 831 94Q832 94 832 94Q818 111 809 122Q800 132 795 139Q790 145 788 149Q787 152 787 154Q787 157 789 157Q792 157 794 157Q799 157 805 154Q811 150 818 145Q824 140 829 134Q834 129 838 125Q841 121 842 120L844 122Q843 123 839 127Q836 132 830 137Q825 143 818 148Q812 153 805 157Q798 160 792 160ZM835 160Q830 160 827 158Q824 156 824 153Q824 150 825 147Q826 145 828 141Q830 137 835 130Q839 123 847 112L872 77H865Q862 77 862 75Q862 74 865 74H874L892 48Q894 49 896 49Q898 49 902 49Q904 49 906 48L887 74H912Q915 74 915 75Q915 77 912 77H885L859 111Q850 124 844 132Q839 140 836 144Q833 149 832 151Q831 153 831 154Q831 157 836 157Q843 157 850 153Q857 149 864 142Q870 136 875 130Q881 124 884 120L886 122Q883 125 878 132Q872 138 865 144Q858 151 850 156Q842 160 835 160ZM889 160Q881 160 877 156Q873 153 873 147Q873 141 876 133Q879 125 882 120Q887 113 894 107Q901 101 909 97Q917 93 926 93Q931 93 935 96Q938 98 939 104Q939 113 936 122Q932 131 925 139Q926 142 930 142Q933 142 938 139Q942 136 946 132Q950 128 953 125Q956 121 957 120L959 122Q957 124 954 127Q950 131 946 135Q942 139 938 142Q933 144 930 144Q925 144 923 141Q916 150 907 155Q898 160 889 160ZM892 157Q895 157 900 155Q904 153 909 150Q916 145 922 138V137Q922 131 926 128Q929 124 932 123Q937 113 936 105Q936 100 934 98Q931 97 929 97Q923 97 915 103Q907 110 896 123Q889 132 886 138Q883 144 884 149Q884 151 886 154Q887 157 892 157ZM966 161Q956 161 951 155Q946 150 946 143Q946 137 949 130Q952 122 958 115Q969 103 981 98Q993 93 1001 93Q1008 93 1010 96Q1013 99 1013 102Q1013 106 1010 110Q1007 113 1003 113Q1000 113 998 111Q996 110 996 107Q996 104 998 103Q1001 101 1004 101Q1006 101 1009 102V101Q1009 99 1007 97Q1005 96 1001 96Q995 96 986 103Q976 110 965 125Q960 132 958 138Q956 143 956 147Q956 152 959 155Q962 158 967 158Q976 158 984 155Q992 151 998 146Q1005 141 1010 136Q1016 131 1019 127Q1022 122 1024 121Q1024 120 1025 121Q1026 121 1026 122Q1025 124 1021 128Q1017 133 1012 138Q1006 144 999 149Q992 154 984 157Q976 161 966 161ZM1031 161Q1021 161 1017 156Q1013 151 1013 143Q1013 138 1015 132Q1017 125 1020 122Q1027 112 1036 105Q1044 99 1052 96Q1060 93 1066 93Q1072 93 1075 95Q1077 97 1077 100Q1077 103 1073 108Q1069 113 1058 119Q1047 125 1028 132Q1024 137 1023 141Q1022 145 1022 148Q1022 153 1025 155Q1028 158 1032 158Q1041 158 1049 154Q1057 151 1064 146Q1071 140 1076 135Q1081 129 1084 125Q1087 121 1088 120L1091 122Q1089 123 1086 128Q1082 132 1077 137Q1071 143 1065 148Q1058 154 1049 157Q1041 161 1031 161ZM1030 128Q1049 122 1060 114Q1071 107 1071 101Q1071 95 1066 95Q1059 95 1051 102Q1044 110 1034 123Q1031 126 1030 128ZM1088 160Q1081 160 1078 157Q1076 153 1076 147Q1076 141 1078 133Q1081 126 1088 119Q1101 103 1112 98Q1124 93 1134 93Q1139 93 1142 95Q1146 97 1146 101Q1146 104 1145 107Q1148 103 1150 100Q1152 98 1154 95Q1157 96 1160 96Q1162 96 1164 96Q1166 96 1167 95L1135 135Q1128 143 1126 147Q1123 152 1123 154Q1123 157 1126 157Q1131 157 1137 154Q1142 151 1148 146Q1153 142 1158 136Q1163 131 1167 127Q1170 122 1172 120L1174 122Q1172 124 1168 129Q1164 133 1159 139Q1154 144 1148 149Q1143 154 1136 157Q1130 160 1124 160Q1115 160 1115 154Q1115 152 1115 150Q1116 147 1119 144Q1121 140 1126 134L1125 133Q1114 148 1103 154Q1093 160 1088 160ZM1088 157Q1094 157 1104 150Q1115 143 1129 126Q1131 123 1133 120Q1135 118 1137 116Q1140 112 1141 109Q1143 105 1143 102Q1143 99 1141 98Q1139 96 1136 96Q1132 96 1121 103Q1110 110 1097 125Q1090 134 1087 141Q1084 148 1084 152Q1084 157 1088 157ZM1225 160Q1220 160 1216 158Q1212 156 1212 153Q1212 150 1213 146Q1214 143 1219 137Q1223 130 1233 120Q1241 111 1243 106Q1246 101 1246 99Q1246 98 1245 97Q1244 96 1242 96Q1240 96 1236 97Q1233 98 1229 101Q1221 106 1210 117Q1199 128 1184 146L1175 158Q1172 158 1169 158Q1166 158 1163 158Q1161 158 1160 159Q1171 143 1178 132Q1186 122 1190 116Q1194 110 1197 106Q1199 103 1200 102Q1200 100 1200 99Q1201 96 1198 96Q1197 96 1194 99Q1191 102 1187 106Q1184 110 1180 114Q1177 119 1174 122Q1173 122 1172 122Q1172 121 1172 120Q1175 117 1178 113Q1182 108 1186 104Q1190 99 1194 96Q1198 93 1202 93Q1205 93 1207 94Q1210 96 1210 100Q1210 102 1209 104Q1208 106 1205 110L1185 139L1185 140Q1200 123 1211 113Q1221 103 1228 98Q1233 95 1236 94Q1240 93 1243 93Q1249 93 1252 96Q1254 99 1254 103Q1254 107 1252 112Q1249 118 1243 126Q1237 134 1226 146Q1221 151 1220 152Q1219 154 1219 155Q1219 156 1221 157Q1223 157 1226 157Q1232 157 1238 154Q1245 151 1251 145Q1257 140 1261 135Q1266 130 1270 126Q1273 121 1274 120L1276 122Q1275 123 1271 127Q1268 132 1263 137Q1258 143 1252 148Q1246 153 1239 157Q1232 160 1225 160ZM1269 160Q1263 160 1260 157Q1257 154 1257 150Q1257 143 1263 135Q1268 126 1279 113Q1283 109 1287 104Q1291 99 1296 94Q1299 94 1304 94Q1305 94 1307 94Q1310 94 1311 94Q1302 103 1294 113Q1286 123 1279 131Q1277 133 1274 137Q1270 141 1268 146Q1265 150 1265 154Q1265 156 1266 157Q1267 158 1270 158Q1272 158 1276 156Q1280 155 1285 152Q1291 148 1300 140Q1308 132 1318 120Q1320 118 1321 116Q1323 114 1324 113Q1327 109 1331 104Q1335 99 1340 94Q1343 94 1344 94Q1346 94 1348 94Q1352 94 1355 94Q1349 100 1342 109Q1334 118 1327 127Q1320 136 1314 143Q1310 148 1308 150Q1307 152 1307 154Q1307 155 1308 156Q1309 157 1312 157Q1317 157 1323 154Q1330 151 1336 145Q1342 140 1347 135Q1352 130 1356 126Q1359 121 1360 120L1362 122Q1361 123 1357 127Q1354 132 1348 137Q1343 143 1336 148Q1330 153 1324 157Q1317 160 1312 160Q1308 160 1305 158Q1302 156 1302 152Q1302 148 1303 145Q1304 141 1307 136Q1295 149 1285 155Q1280 158 1276 159Q1272 160 1269 160Z';
export const signature = (cls = '') => `<svg class="${cls}" viewBox="20 0 1330 230" aria-hidden="true"><path d="${SIGNATURE}" fill="currentColor"/></svg>`;

/* ------------------------------------------------------------------ */
/* Mountains drawn as a ridge plot: every line is one slice through the terrain */
export function ridgePlot(word, { w = 520, h = 240, lines = 16, peaks = [[0.5, 1, 0.16]], fill = '#13203a', ink = '#d8bd86', width = 1.1, rough = 1 } = {}) {
  const r = seeded(word);
  const N = 130;
  const waves = [...Array(7)].map((_, i) => ({ f: 3 + i * 4.3 + r() * 3, p: r() * TAU, a: (0.09 * rough) / (1 + i * 0.55) }));
  const height = (x, s) => {
    let v = 0;
    for (const [c, a, spread] of peaks) v = Math.max(v, a * Math.exp(-Math.pow(Math.abs(x - c) / spread, 1.45)));
    let n = 0;
    for (const k of waves) n += k.a * Math.sin(k.f * x * 3 + k.p + s * k.f * 0.55);
    return Math.max(0, v * (1 - s * 0.72) + n * (0.35 + v) * (1 - s * 0.35));
  };
  let out = '';
  for (let i = 0; i < lines; i++) {
    const s = i / (lines - 1);
    const base = h * (0.62 + 0.38 * s);
    let d = '';
    for (let k = 0; k <= N; k++) {
      const x = k / N;
      const edge = Math.min(1, x * 9, (1 - x) * 9);
      const y = base - height(x, s) * h * 0.6 * edge;
      d += `${k ? 'L' : 'M'}${(x * w).toFixed(1)} ${y.toFixed(1)}`;
    }
    out += `<path d="${d}L${w} ${h}L0 ${h}Z" fill="${fill}"/><path d="${d}" fill="none" stroke="${ink}" stroke-width="${(width * (0.75 + 0.5 * (1 - s))).toFixed(2)}" stroke-linejoin="round"/>`;
  }
  return `<svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true">${out}</svg>`;
}

/* ------------------------------------------------------------------ */
/* The faculty, engraved: hatching does the shading */
export function facade({ ink = '#13203a', paper = '#f7f8f3', w = 460, h = 250 } = {}) {
  const hatch = (x, y, ww, hh, step, sw = 0.7) => {
    let d = '';
    for (let i = step / 2; i < ww; i += step) d += `M${(x + i).toFixed(1)} ${y}v${hh}`;
    return `<path d="${d}" stroke-width="${sw}"/>`;
  };
  const rows = (x, y, ww, hh, step, sw = 0.7) => {
    let d = '';
    for (let i = step / 2; i < hh; i += step) d += `M${x} ${(y + i).toFixed(1)}h${ww}`;
    return `<path d="${d}" stroke-width="${sw}"/>`;
  };
  const cx = w / 2;
  let s = '';
  // wings with windows
  for (const side of [-1, 1]) {
    const x = side < 0 ? 18 : cx + 122;
    const ww = cx - 140;
    s += `<rect x="${x}" y="98" width="${ww}" height="112" fill="${paper}"/>${rows(x, 98, ww, 112, 4.2, 0.45)}`;
    for (let i = 0; i < 2; i++)
      for (let j = 0; j < 2; j++) {
        const wx = x + 11 + i * ((ww - 14) / 2);
        const wy = 110 + j * 48;
        s += `<path d="M${wx} ${wy + 34}v-24a10 10 0 0 1 20 0v24z" fill="${paper}"/>${hatch(wx + 1, wy + 3, 18, 30, 2.6, 0.9)}<path d="M${wx} ${wy + 34}v-24a10 10 0 0 1 20 0v24z"/>`;
      }
    s += `<path d="M${x - 5} 98h${ww + 10}M${x - 5} 92h${ww + 10}M${x} 210h${ww}" stroke-width="1.6"/>`;
  }
  // portico: pediment, entablature, six columns
  s += `<path d="M${cx - 126} 82L${cx} 24L${cx + 126} 82Z" fill="${paper}" stroke-width="1.8"/>`;
  for (let i = 1; i < 9; i++) s += `<path d="M${cx - 112 + i * 12} ${78 - i * 0.2}L${cx} ${32 + i * 4.6}L${cx + 112 - i * 12} ${78 - i * 0.2}" stroke-width=".5"/>`;
  s += `<circle cx="${cx}" cy="62" r="11" fill="${paper}"/><text x="${cx}" y="66.5" text-anchor="middle" font-family="Bona Nova" font-weight="700" font-size="13" fill="${ink}" stroke="none">10</text>`;
  s += `<rect x="${cx - 126}" y="82" width="252" height="17" fill="${paper}" stroke-width="1.4"/><text x="${cx}" y="94.5" text-anchor="middle" font-family="Bona Nova" font-size="10.5" letter-spacing="2.6" fill="${ink}" stroke="none">VNIVERSITAS BVCVRESTIENSIS</text>`;
  s += `<rect x="${cx - 118}" y="99" width="236" height="111" fill="${ink}" fill-opacity=".9" stroke="none"/>${hatch(cx - 118, 99, 236, 111, 3.2, 0.5)}`;
  for (let i = 0; i < 6; i++) {
    const x = cx - 112 + i * 41.2;
    s += `<path d="M${x - 3} 99h25v6h-25zM${x} 105h19l1.4 97h-21.8zM${x - 4} 202h27v8h-27z" fill="${paper}"/>${hatch(x + 11, 107, 9, 94, 1.9, 0.75)}<path d="M${x + 5} 107v94" stroke-width=".5"/>`;
  }
  return `<svg viewBox="0 0 ${w} ${h}" aria-hidden="true"><g fill="none" stroke="${ink}" stroke-width="1.1" stroke-linejoin="round">${s}</g></svg>`;
}

/* ------------------------------------------------------------------ */
/* The route map: contour lines through a made-up loss landscape (marching squares) */
export function contourMap(w, h, { paper = '#f1f3ec', line = '#23513f', ink = '#13203a', brass = '#a9884c', scale = 2 } = {}) {
  const c = canvas(w * scale, h * scale);
  const g = c.getContext('2d');
  g.scale(scale, scale);
  g.fillStyle = paper;
  g.fillRect(0, 0, w, h);
  const hills = [
    [0.8, 0.2, 1.15, 0.2], [0.62, 0.36, 0.7, 0.16], [0.95, 0.5, 0.62, 0.17], [0.42, 0.14, 0.5, 0.15], [0.2, 0.3, 0.34, 0.14],
    [0.5, 0.78, 0.36, 0.16], [0.12, 0.84, -0.3, 0.2], [0.74, 0.92, 0.42, 0.14], [0.3, 0.58, -0.22, 0.15],
  ];
  const f = (x, y) => {
    let v = 0.1 * Math.sin(x * 9 + y * 4) + 0.07 * Math.sin(y * 13 - x * 5) + 0.04 * Math.sin(x * 23 + y * 17);
    for (const [a, b, k, s] of hills) v += k * Math.exp(-((x - a) ** 2 + ((y - b) * 0.8) ** 2) / (2 * s * s));
    return v;
  };
  const NX = 150, NY = Math.round((150 * h) / w);
  const F = [];
  for (let j = 0; j <= NY; j++) for (let i = 0; i <= NX; i++) F.push(f(i / NX, j / NY));
  const at = (i, j) => F[j * (NX + 1) + i];
  const X = (i) => (i / NX) * w, Y = (j) => (j / NY) * h;
  let n = 0;
  for (let lv = -0.3; lv < 1.4; lv += 0.062, n++) {
    g.beginPath();
    for (let j = 0; j < NY; j++)
      for (let i = 0; i < NX; i++) {
        const v = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)];
        const p = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]];
        const hit = [];
        for (let e = 0; e < 4; e++) {
          const a = v[e] - lv, b = v[(e + 1) % 4] - lv;
          if (a < 0 !== b < 0) {
            const t = a / (a - b), q = p[(e + 1) % 4];
            hit.push([X(p[e][0] + (q[0] - p[e][0]) * t), Y(p[e][1] + (q[1] - p[e][1]) * t)]);
          }
        }
        for (let k = 0; k + 1 < hit.length; k += 2) {
          g.moveTo(...hit[k]);
          g.lineTo(...hit[k + 1]);
        }
      }
    g.strokeStyle = line;
    g.globalAlpha = n % 5 ? 0.42 : 0.85;
    g.lineWidth = n % 5 ? 0.7 : 1.15;
    g.stroke();
  }
  g.globalAlpha = 1;
  // graticule and frame
  g.strokeStyle = brass;
  g.globalAlpha = 0.5;
  g.lineWidth = 0.6;
  g.beginPath();
  for (let x = w / 5; x < w - 2; x += w / 5) g.moveTo(x, 0), g.lineTo(x, h);
  for (let y = h / 4; y < h - 2; y += h / 4) g.moveTo(0, y), g.lineTo(w, y);
  g.stroke();
  g.globalAlpha = 1;
  // the route
  const stops = [
    { x: 0.115, y: 0.8, t: '2025', s: 'UniBuc, Computer Science', a: 'left' },
    { x: 0.36, y: 0.6, t: '2026', s: 'First shared task', a: 'left' },
    { x: 0.6, y: 0.47, t: '2028', s: 'BSc', a: 'left' },
    { x: 0.8, y: 0.2, t: 'Next', s: 'MSc in ML', a: 'right' },
  ];
  g.strokeStyle = '#7a2630';
  g.lineWidth = 2.4;
  g.setLineDash([7, 5]);
  g.beginPath();
  g.moveTo(stops[0].x * w, stops[0].y * h);
  g.bezierCurveTo(0.2 * w, 0.62 * h, 0.27 * w, 0.72 * h, stops[1].x * w, stops[1].y * h);
  g.bezierCurveTo(0.45 * w, 0.48 * h, 0.5 * w, 0.6 * h, stops[2].x * w, stops[2].y * h);
  g.bezierCurveTo(0.68 * w, 0.36 * h, 0.7 * w, 0.34 * h, stops[3].x * w, stops[3].y * h);
  g.stroke();
  g.setLineDash([]);
  for (const s of stops) {
    const x = s.x * w, y = s.y * h, last = s === stops[3];
    g.fillStyle = paper;
    g.strokeStyle = '#7a2630';
    g.lineWidth = 2.2;
    g.beginPath();
    g.arc(x, y, last ? 7.5 : 5.5, 0, TAU);
    g.fill();
    g.stroke();
    if (last) {
      g.fillStyle = '#7a2630';
      g.beginPath();
      g.moveTo(x, y - 4);
      g.lineTo(x, y - 36);
      g.lineTo(x + 26, y - 28);
      g.lineTo(x, y - 20);
      g.fill();
    }
    g.textAlign = s.a;
    const tx = x + (s.a === 'left' ? 13 : -15);
    g.lineJoin = 'round';
    g.strokeStyle = paper;
    g.lineWidth = 5;
    g.font = '700 21px "Bona Nova", Georgia, serif';
    g.strokeText(s.t, tx, y + 3);
    g.fillStyle = ink;
    g.fillText(s.t, tx, y + 3);
    g.font = '550 12.5px "Mona Sans Variable", system-ui, sans-serif';
    g.strokeText(s.s, tx, y + 20);
    g.fillText(s.s, tx, y + 20);
  }
  g.textAlign = 'left';
  g.font = 'italic 400 17px "Bona Nova", Georgia, serif';
  g.strokeStyle = paper;
  g.lineWidth = 5;
  g.strokeText('For once, gradient ascent.', w * 0.07, h * 0.15);
  g.fillStyle = ink;
  g.fillText('For once, gradient ascent.', w * 0.07, h * 0.15);
  return c;
}

/* ------------------------------------------------------------------ */
/* the little marks that say "this opens" */
export const MARK = {
  open: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3.5 8.5v-5h5M16.5 11.5v5h-5M4 4l5 5M16 16l-5-5" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  close: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M9 4v5H4M11 16v-5h5M9 9L3.5 3.5M11 11l5.5 5.5" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  turn: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 10a6 6 0 0 1 10.6-3.8M16 10a6 6 0 0 1-10.6 3.8M14.8 2.8v3.6h-3.6M5.2 17.2v-3.6h3.6" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>',
};
