/* Small generated artwork for the pages: halftone dots, the endpaper pattern, mountain silhouettes. */

/* a sphere drawn in halftone dots, a nod to the AI Studio logo */
export function halftoneOrb(size = 120, cell = 7, color = '#efe6cf') {
  const c = size / 2;
  let dots = '';
  for (let y = cell / 2; y < size; y += cell) {
    for (let x = cell / 2; x < size; x += cell) {
      const dx = (x - c) / c;
      const dy = (y - c) / c;
      const d = Math.hypot(dx, dy);
      if (d > 0.98) continue;
      const z = Math.sqrt(1 - d * d);
      const light = Math.max(0, -dx * 0.45 - dy * 0.55 + z * 0.7);
      const r = (cell / 2) * Math.min(1, 0.18 + 0.9 * light);
      dots += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r.toFixed(2)}"/>`;
    }
  }
  return `<svg viewBox="0 0 ${size} ${size}" fill="${color}" aria-hidden="true">${dots}</svg>`;
}

/* a halftone strip that fades left to right (decorative rule) */
export function halftoneRule(w = 300, h = 18, cell = 6, color = '#1b1a17') {
  let dots = '';
  for (let y = cell / 2; y < h; y += cell) {
    for (let x = cell / 2; x < w; x += cell) {
      const r = (cell / 2) * (1 - x / w) * 0.95;
      if (r > 0.25) dots += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r.toFixed(2)}"/>`;
    }
  }
  return `<svg viewBox="0 0 ${w} ${h}" fill="${color}" aria-hidden="true">${dots}</svg>`;
}

/* repeating doodles for the inside of the cover: tomatoes, braces, little networks, coffee */
export function endpaperURL(ink = '#2f3fc4') {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="180" height="180" viewBox="0 0 180 180">
  <g fill="none" stroke="${ink}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" opacity="0.5">
    <circle cx="30" cy="34" r="12"/><path d="M24 22c3 3 9 3 12 0M30 22v-5"/>
    <path d="M112 18c-6 0-6 4-6 9s-2 7-6 7c4 0 6 2 6 7s0 9 6 9M134 18c6 0 6 4 6 9s2 7 6 7c-4 0-6 2-6 7s0 9-6 9"/>
    <circle cx="40" cy="112" r="5"/><circle cx="72" cy="96" r="5"/><circle cx="72" cy="128" r="5"/><circle cx="102" cy="112" r="5"/>
    <path d="M45 110l22-12M45 114l22 12M77 97l20 13M77 127l20-13"/>
    <path d="M136 98h24v16a10 10 0 0 1-10 10h-4a10 10 0 0 1-10-10zM160 103h4a5 5 0 0 1 0 10h-4M143 92c-2-3 2-4 0-7M152 92c-2-3 2-4 0-7"/>
    <path d="M18 160l8-14 8 14zM150 156l6 6 12-14"/>
    <path d="M96 158c6-8 14-8 20 0s14 8 20 0"/>
  </g>
  <g fill="${ink}" opacity="0.45" font-family="monospace" font-size="15" font-weight="700">
    <text x="62" y="40">Σ</text><text x="8" y="80">∇</text><text x="150" y="68">λ</text><text x="58" y="172">01</text>
  </g></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

/* a jagged mountain ridge as a CSS clip-path polygon */
export function ridge(seed, peaks, rough = 0.15) {
  let s = seed;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const pts = ['0% 100%'];
  const n = peaks.length;
  peaks.forEach((p, i) => {
    const x0 = (i / n) * 100;
    const x1 = ((i + 0.5) / n) * 100;
    pts.push(`${x0.toFixed(1)}% ${(100 - p * 30 - rnd() * 10).toFixed(1)}%`);
    pts.push(`${(x1 - 4).toFixed(1)}% ${(100 - p * 88 + rnd() * rough * 40).toFixed(1)}%`);
    pts.push(`${x1.toFixed(1)}% ${(100 - p * 100).toFixed(1)}%`);
    pts.push(`${(x1 + 5).toFixed(1)}% ${(100 - p * 80 + rnd() * rough * 40).toFixed(1)}%`);
  });
  pts.push(`100% ${(100 - peaks[n - 1] * 30).toFixed(1)}%`, '100% 100%');
  return `polygon(${pts.join(',')})`;
}
