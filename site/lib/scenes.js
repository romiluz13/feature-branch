// One procedural painting per genre, on a 1000 x 1500 sheet. Each is driven by the person's own year.
const n = (x) => Math.round(x * 10) / 10;
const rect = (x, y, w, h, fill, extra = '') => `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" fill="${fill}" ${extra}/>`;
const circle = (x, y, r, fill, extra = '') => `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="${fill}" ${extra}/>`;
const path = (d, fill, extra = '') => `<path d="${d}" fill="${fill}" ${extra}/>`;
const line = (points) => points.map(([x, y], i) => `${i ? 'L' : 'M'}${n(x)} ${n(y)}`).join('');
const gradient = (id, stops, vector = 'x1="0" y1="0" x2="0" y2="1"') =>
  `<linearGradient id="${id}" ${vector}>${stops.map(([at, color, o = 1]) => `<stop offset="${at}" stop-color="${color}" stop-opacity="${o}"/>`).join('')}</linearGradient>`;

function smooth(points) {
  let d = `M${n(points[0][0])} ${n(points[0][1])}`;
  for (let i = 0; i < points.length - 1; i++) {
    const [a, b, c, e] = [points[i - 1] ?? points[i], points[i], points[i + 1], points[i + 2] ?? points[i + 1]];
    d += `C${n(b[0] + (c[0] - a[0]) / 6)} ${n(b[1] + (c[1] - a[1]) / 6)} ${n(c[0] - (e[0] - b[0]) / 6)} ${n(c[1] - (e[1] - b[1]) / 6)} ${n(c[0])} ${n(c[1])}`;
  }
  return d;
}

export function random(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const heights = (shape) => {
  const top = Math.max(...shape, 1);
  return shape.map((v) => v / top);
};
const stretch = (values, size) => Array.from({ length: size }, (_, i) => {
  const at = (i / (size - 1)) * (values.length - 1), low = Math.floor(at);
  return values[low] + ((values[low + 1] ?? values[low]) - values[low]) * (at - low);
});
const soften = (values, times = 1) => {
  for (let k = 0; k < times; k++) values = values.map((v, i) => ((values[i - 1] ?? v) + v * 2 + (values[i + 1] ?? v)) / 4);
  return values;
};

// Standing figure, feet at (x, y), about h tall.
const HATS = { city: 'M-15 -86 Q0 -91 15 -86 L9 -88 L7 -99 Q0 -102 -7 -99 L-9 -88Z', ranch: 'M-27 -91 Q-14 -85 0 -86 Q14 -85 27 -91 Q17 -88 9 -89 L7 -100 Q3 -98 0 -99 Q-4 -98 -7 -100 L-9 -89 Q-17 -88 -27 -91Z' };
const figure = (x, y, h, fill, hat) => {
  const s = h / 100;
  return `<g transform="translate(${n(x)} ${n(y)}) scale(${n(s * 100) / 100})" fill="${fill}">
    ${hat ? `<path d="${HATS[hat]}"/>` : ''}<circle cx="0" cy="-84" r="7"/>
    <path d="M-5 -78 L5 -78 L15 -72 L18 -42 L13 -41 L12 -32 L16 -14 L6 -14 L7 0 L1 0 L0 -14 L-2 0 L-8 0 L-7 -14 L-15 -14 L-12 -34 L-14 -42 L-19 -43 L-15 -72Z"/></g>`;
};

function noir(f, r) {
  const h = heights(f.shape);
  const base = 1165, cell = 1000 / 26;
  // Lights sit above whatever the nearer row can cover, so every one of them shows.
  const row = (from, low, high, tone, dark, covered) => {
    let out = '', lights = '';
    for (let i = 0; i < 26; i++) {
      const week = from + i, height = low + (h[week] ?? 0) * (high - low), x = i * cell, y = base - height;
      const w = cell + 0.6, roof = r();
      if (roof < 0.22) out += rect(x + w * 0.44, y - 46, 2.6, 48, tone);
      else if (roof < 0.42) out += path(`M${n(x + 9)} ${n(y)}v-15h3v-14l9 -9l9 9v14h3v15z`, tone);
      else if (roof < 0.6) out += rect(x + 7, y - 13, w - 14, 14, tone);
      out += rect(x, y, w, height + 2, tone) + rect(x + w - 6, y, 6, height + 2, dark);
      const commits = f.shape[week] ?? 0, columns = commits > 60 ? 8 : 4, rows = Math.max(1, Math.ceil(commits / columns));
      const stepX = (w - 12) / columns, stepY = Math.min(13, (height - covered - 18) / rows);
      const slots = Array.from({ length: rows * columns }, (_, k) => k);
      for (let k = slots.length - 1; k > 0; k--) { const j = Math.floor(r() * (k + 1)); [slots[k], slots[j]] = [slots[j], slots[k]]; }
      for (const k of slots.slice(0, commits)) lights += `M${n(x + 5 + (k % columns) * stepX)} ${n(y + 12 + Math.floor(k / columns) * stepY)}h${n(stepX * 0.62)}v${n(stepY * 0.6)}h${n(-stepX * 0.62)}z`;
    }
    return { towers: out, lights };
  };
  const back = row(0, 430, 735, '#2b4552', '#253d49', 345), front = row(26, 60, 340, '#10212c', '#0b1820', 0);
  const lights = `<path data-lit="" fill="#ffcd72" d="${back.lights}${front.lights}"/>`;
  let rain = '';
  for (let i = 0; i < 150; i++) { const x = r() * 1150 - 50, y = r() * 1450, l = 30 + r() * 70; rain += `M${n(x)} ${n(y)}l${n(-l * 0.2)} ${n(l)}`; }
  return {
    legend: `Every lit window is one commit.${f.since ? '' : ' Every tower is one week.'}`,
    defs: gradient('sky', [[0, '#16303f'], [0.42, '#47646a'], [0.66, '#c98a4b'], [0.8, '#f0b05c']]) + gradient('street', [[0, '#0b1820', 0.25], [0.45, '#08121a', 0.93], [1, '#060d13']])
      + `<radialGradient id="lamp"><stop offset="0" stop-color="#ffe6ae" stop-opacity=".95"/><stop offset=".12" stop-color="#ffc765" stop-opacity=".5"/><stop offset="1" stop-color="#ffb54a" stop-opacity="0"/></radialGradient>`,
    art: `${rect(0, 0, 1000, 1500, 'url(#sky)')}${back.towers}${front.towers}${lights}
      <g transform="translate(0 ${base * 2}) scale(1 -1)" opacity=".55">${back.towers}${front.towers}</g>${rect(0, base, 1000, 340, 'url(#street)')}
<g transform="translate(771 1248) scale(1.36) translate(-771 -1248)">${circle(772, 962, 210, 'url(#lamp)')}<path d="M835 1246V985q0 -28 -28 -28h-30" fill="none" stroke="#050b10" stroke-width="7"/>${path('M752 957h40l-7 -15h-26z', '#050b10')}
      ${path('M772 962L640 1250h262z', '#ffcf7a', 'opacity=".13"')}<ellipse cx="771" cy="1248" rx="130" ry="13" fill="#ffc765" opacity=".28"/>
      ${path('M752 1246l24 0l-128 44l-52 0z', '#04090d', 'opacity=".75"')}${figure(764, 1248, 128, '#04090d', 'city')}</g>
      <path d="${rain}" stroke="#dbe9ec" stroke-width="1.5" opacity=".22"/>`,
  };
}

function western(f, r) {
  const steps = stretch(soften(heights(f.shape), 1), 52);
  const mesa = (lift, scale, jitter) => {
    const pts = [[-20, 1500]];
    steps.forEach((v, i) => {
      const y = lift - Math.round(v * 9) / 9 * scale, x = (i / 52) * 1040 - 20;
      pts.push([x + 3 + r() * jitter, y + r() * 7], [x + 17 + r() * jitter, y + r() * 7]);
    });
    return line([...pts, [1020, 1500]]) + 'Z';
  };
  let strata = '';
  for (let y = 860; y < 1110; y += 21) strata += `M-10 ${y + r() * 8}q${200 + r() * 100} ${-8 + r() * 16} 510 0t510 0`;
  let slits = '';
  for (let k = 0; k < 9; k++) slits += rect(100, 818 + k * 25, 800, 3 + k * 2.3, 'url(#heat)');
  return {
    legend: f.since ? 'The mesas rise and fall with the commits.' : 'The mesas are the year, week by week.',
    defs: gradient('heat', [[0, '#c93f1c'], [0.45, '#ea8a2a'], [0.75, '#f5bd55']], 'gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="1100"') + `<clipPath id="mesa"><path d="${mesa(1080, 300, 0)}"/></clipPath>`,
    art: `${rect(0, 0, 1000, 1500, 'url(#heat)')}${circle(500, 806, 288, '#fbe8bd')}<clipPath id="sun">${circle(500, 806, 290, '#000')}</clipPath><g clip-path="url(#sun)">${slits}</g>
      <g clip-path="url(#mesa)">${rect(0, 600, 1000, 900, '#a8321c')}<path d="${strata}" fill="none" stroke="#7d2018" stroke-width="7" opacity=".55"/></g>
      ${path(smooth([[-20, 1100], [180, 1075], [420, 1108], [640, 1090], [860, 1112], [1020, 1086]]) + 'L1020 1500L-20 1500Z', '#5a1619')}
      ${path(smooth([[-20, 1190], [260, 1160], [560, 1196], [800, 1172], [1020, 1200]]) + 'L1020 1500L-20 1500Z', '#2a0b12')}
      ${path('M612 1172L642 1172L470 1330L330 1330Z', '#17060a')}${figure(628, 1176, 176, '#17060a', 'ranch')}
      <path transform="translate(-6 262)" d="M300 420q16 -14 30 0q14 -14 30 0M366 462q12 -11 23 0q11 -11 23 0M262 486q9 -8 18 0q9 -8 18 0" fill="none" stroke="#5a1619" stroke-width="5" stroke-linecap="round"/>`,
  };
}

function disaster(f, r) {
  const raw = stretch(heights(f.shape), 104);
  const wave = soften(raw, 10), top = Math.max(...wave), peak = wave.indexOf(top);
  const h = wave.map((v) => (v / top) ** 1.25);
  const side = peak > 52 ? -1 : 1;
  // An early or late peak would stand off the sheet, so the whole wave slides until its base is in view.
  const base = (peak / 103) * 1300 - 150, slide = Math.max(190, Math.min(810, base)) - base;
  const layers = 26, tones = ['#f3ead2', '#9fc4b4', '#4f9390', '#1f6a70', '#114d5a', '#0b3646', '#082737'];
  let water = '';
  for (let k = 0; k < layers; k++) {
    const t = k / (layers - 1), size = 610 * (1 - t) ** 1.15;
    const pts = h.map((v, i) => {
      const lift = v * size;
      return [(i / 103) * 1300 - 150 + slide + side * (lift / 610) ** 3 * 330 + side * k * 2, 1120 + t * 210 - lift + Math.max(0, lift / 610 - 0.66) ** 1.25 * 620 + Math.sin(i * 0.5 + k * 0.9) * (3 + 6 * t)];
    });
    const sea = 1120 + t * 210;
    water += path(`${smooth([[-320, sea], ...(slide > 0 ? [[-60, sea - 12]] : []), ...pts, ...(slide < 0 ? [[1060, sea - 12]] : []), [1320, sea]])}L1200 1520L-200 1520Z`, tones[Math.min(6, Math.floor(t * 9))], k % 2 ? 'stroke="#f3ead2" stroke-width="1.6" stroke-opacity=".5"' : '');
  }
  const crestX = base + slide + side * 330;
  let foam = '';
  for (let k = 0; k < 150; k++) { const a = r() * Math.PI * 2, d = r() ** 0.6 * 150; foam += circle(crestX + side * 10 + Math.cos(a) * d * 0.95, 690 + Math.sin(a) * d * 0.55, 1.5 + r() * 7 * (1 - d / 170), '#f3ead2'); }
  const boatX = Math.max(150, Math.min(850, crestX + side * 210));
  return {
    legend: 'The wave rises with the commits. Its crest is the busiest stretch.',
    defs: gradient('dusk', [[0, '#d8442b'], [0.4, '#f0803c'], [0.72, '#f9c77e']]),
    art: `${rect(0, 0, 1000, 1500, 'url(#dusk)')}${circle(500 - side * 120, 800, 250, '#fbd58c')}${water}${foam}
      <g transform="translate(${n(boatX)} 1106) rotate(${side * 13})"><path d="M-54 0H54L38 24H-40Z" fill="#d8442b"/><path d="M-22 0v-24h34v24z" fill="#f3ead2"/><path d="M-14 -17h8v8h-8zM0 -17h8v8h-8z" fill="#082737"/><path d="M20 0V-52" stroke="#082737" stroke-width="4"/><circle cx="20" cy="-54" r="6" fill="#ffd45e"/></g>
      ${path(smooth([[-20, 1140], [200, 1124], [420, 1146], [640, 1126], [860, 1148], [1020, 1130]]) + 'L1020 1520L-20 1520Z', '#0b3646', 'opacity=".93"')}${path(smooth([[-20, 1214], [240, 1230], [500, 1206], [760, 1232], [1020, 1210]]) + 'L1020 1520L-20 1520Z', '#061d2a')}`,
  };
}

function space(f, r) {
  const h = heights(f.shape), cx = 500, cy = 520, count = h.length;
  let rays = '', stars = '';
  h.forEach((v, i) => {
    const a = (i / count) * Math.PI * 2 - Math.PI / 2, half = (Math.PI / count) * 0.62, inner = 214, outer = 228 + v * 205;
    const at = (radius, angle) => [cx + Math.cos(angle) * radius, cy + Math.sin(angle) * radius];
    rays += path(line([at(inner, a - half), at(outer, a - half), at(outer, a + half), at(inner, a + half)]) + 'Z', ['#ff8f5a', '#ffb26b', '#ffd79a', '#ff6f6b'][i % 4]);
  });
  for (let i = 0; i < 260; i++) stars += circle(r() * 1000, r() * 1300, 0.7 + r() ** 5 * 4.4, '#ffeed6', `opacity="${n(0.35 + r() * 0.6)}"`);
  const bands = [['#5a1d7a', 0], ['#7e2a86', 62], ['#a5397f', 128], ['#c94f74', 196], ['#e8745f', 262], ['#f7a35c', 330]].map(([c, y]) => path(`M250 ${315 + y}q130 ${22 + r() * 18} 250 0t250 0V800H250Z`, c)).join('');
  const orbit = [300, 380, 470].map((q, i) => `<ellipse cx="${cx}" cy="${cy}" rx="${q}" ry="${q}" fill="none" stroke="#ffd79a" stroke-width="1.2" opacity="${0.5 - i * 0.12}" stroke-dasharray="${i ? '2 9' : ''}"/>`).join('');
  return {
    legend: f.since ? 'The rays run clockwise in time, each as long as its commits.' : 'Each ray is one week of commits, clockwise from January.',
    defs: gradient('void', [[0, '#0f0a3a'], [0.5, '#2a1263'], [0.85, '#6b1f73'], [1, '#3a1057']]) + '<radialGradient id="shade" cx=".3" cy=".26" r=".85"><stop offset=".25" stop-color="#1a0842" stop-opacity="0"/><stop offset="1" stop-color="#0d0530" stop-opacity=".92"/></radialGradient><clipPath id="globe"><circle cx="500" cy="520" r="192"/></clipPath>',
    art: `${rect(0, 0, 1000, 1500, 'url(#void)')}${stars}${orbit}${rays}<g clip-path="url(#globe)">${rect(250, 315, 500, 420, '#3d1569')}${bands}</g>${circle(cx, cy, 192, 'url(#shade)')}
      <path d="M650 643Q880 705 900 780T842 876" fill="none" stroke="#fff3dc" stroke-width="2.6"/>
      <g data-astronaut="" transform="translate(832 890) rotate(-24) scale(1.15)" fill="#fff3dc"><circle cx="0" cy="-26" r="17"/><path d="M-9 -29a10 9 0 0 1 19 0a10 7 0 0 1 -19 0z" fill="#2a1263"/><rect x="-15" y="-10" width="30" height="34" rx="9"/><rect x="-21" y="-8" width="8" height="26" rx="3" opacity=".75"/><path d="M12 -5l23 -14l5 8l-24 18zM-13 -2l-17 17l6 6l15 -12zM-12 20h11l-3 28h-10zM2 20h11l8 24l-10 4z"/></g>`,
  };
}

function road(f, r) {
  const ridge = stretch(soften(heights(f.shape), 2), 52);
  const total = f.weekdays.reduce((a, b) => a + b, 0) || 1;
  const tones = ['#0c5a5e', '#12807c', '#f4b41f', '#ee7f22', '#d94a2b', '#a32a33', '#5b1f33'];
  const center = (t) => 500 + Math.sin(t * Math.PI * 1.55) * 270 * t ** 0.8, y = (t) => 772 + 760 * t ** 1.5, half = (t) => 5 + 330 * t ** 1.35;
  let edge = 0, stripes = '';
  f.weekdays.forEach((v, d) => {
    const next = edge + v / total, left = [], right = [];
    for (let k = 0; k <= 40; k++) {
      const t = k / 40;
      left.push([center(t) - half(t) + 2 * half(t) * edge, y(t)]);
      right.unshift([center(t) - half(t) + 2 * half(t) * next, y(t)]);
    }
    if (v) stripes += path(`${line(left)}${line(right).replace('M', 'L')}Z`, tones[d], `stroke="${tones[d]}" stroke-width=".8"`);
    edge = next;
  });
  const hills = ridge.map((v, i) => [(i / 51) * 1040 - 20, 776 - v * 190 - 14]);
  let rays = '';
  for (let k = 0; k < 18; k++) { const a = Math.PI + (k / 18) * Math.PI, b = a + Math.PI / 36; rays += path(line([[500, 772], [500 + Math.cos(a) * 1300, 772 + Math.sin(a) * 1300], [500 + Math.cos(b) * 1300, 772 + Math.sin(b) * 1300]]) + 'Z', '#f9cf6b'); }
  const carT = 0.44, cx = center(carT), cy = y(carT);
  return {
    legend: 'The road has a lane for each weekday, Monday to Sunday, as wide as its commits.',
    defs: '',
    art: `${rect(0, 0, 1000, 1500, '#f6dc94')}<g opacity=".6">${rays}</g>${circle(500, 772, 205, '#e4572e')}${circle(500, 772, 160, '#f0803c')}${circle(500, 772, 112, '#f9b347')}
      ${path(`${smooth(hills)}L1020 800L-20 800Z`, '#7a2b3d')}${rect(0, 770, 1000, 740, '#eebf62')}${path(smooth([[-20, 860], [240, 838], [520, 872], [800, 842], [1020, 866]]) + 'L1020 1500L-20 1500Z', '#e7ad4b')}${stripes}
      ${path(smooth([[-20, 1262], [230, 1236], [520, 1258], [790, 1232], [1020, 1252]]) + 'L1020 1520L-20 1520Z', '#3d1022')}
      <g transform="translate(${n(cx)} ${n(cy)}) scale(1.25)"><ellipse cx="0" cy="3" rx="62" ry="7" fill="#2c0f1c" opacity=".45"/><path d="M-52 -4v-22q2 -9 12 -11l9 -20q3 -6 10 -6h42q7 0 10 6l9 20q10 2 12 11v22z" fill="#fbf0d2"/><path d="M-26 -38l6 -14q1 -3 5 -3h30q4 0 5 3l6 14z" fill="#0c5a5e"/><path d="M-44 -27h15v8h-15zM29 -27h15v8h-15z" fill="#d94a2b"/><path d="M-46 -5h16v9h-16zM30 -5h16v9h-16z" fill="#2c0f1c"/><path d="M-12 -24h24v9h-24z" fill="#2c0f1c"/></g>`,
  };
}

function heist(f, r) {
  const repos = f.repos.slice(0, 23), top = Math.max(...repos.map((x) => x.commits)), low = Math.min(...repos.map((x) => x.commits));
  const slots = repos.length + 1;
  const columns = [6, 5, 4, 3].reduce((best, c) => (Math.ceil(slots / c) * c - slots < Math.ceil(slots / best) * best - slots && slots / c <= 5 ? c : best), slots > 15 ? 6 : slots > 8 ? 5 : 4);
  const rows = Math.ceil(slots / columns), gapX = 900 / columns, gapY = 840 / Math.max(rows, 3), s = Math.min(gapX / 92, gapY / 168, 1.9), first = 375 + (840 - rows * gapY) / 2;
  const paper = ['#f7ecd0', '#f3b61f', '#f7ecd0', '#0f1b2b', '#f3b61f', '#f7ecd0', '#7fb7a8'];
  const labels = [];
  const torch = 50 + gapX * Math.floor(columns / 2);
  let board = '', beam = '';
  const gap = Math.min(repos.length, Math.floor(repos.length * 0.62));
  for (let slot = 0, k = 0; slot <= repos.length; slot++) {
    const x = 50 + gapX * ((slot % columns) + 0.5), y = first + gapY * Math.floor(slot / columns), tilt = (r() - 0.5) * 9;
    board += circle(x, y - 6, 5, '#4d0d12');
    if (slot === gap) {
      const spot = 92 * s, mid = y + 56 * s;
      beam = `<g opacity=".5">${path(`M${n(x - spot * 0.98)} ${n(mid + spot * 0.2)}L${torch - 22} 1206H${torch + 22}L${n(x + spot * 0.98)} ${n(mid + spot * 0.2)}Z`, '#ffd98a')}${circle(x, mid, spot, '#ffd98a')}</g>`;
      board += `<g transform="translate(${n(x)} ${n(y)}) scale(${s.toFixed(2)})" fill="none" stroke="#f7ecd0" stroke-width="2.4" stroke-dasharray="6 7" opacity=".85"><circle cx="0" cy="22" r="25"/><path d="M-6 47V112H6V47"/></g>`;
      continue;
    }
    const repo = repos[k++], color = paper[Math.floor(r() * paper.length)];
    const end = 72 + ((repo.commits - low) / Math.max(1, top - low)) * 52, head = Math.floor(r() * 4);
    const bow = [
      '<path fill-rule="evenodd" d="M-27 21a27 27 0 1 0 54 0a27 27 0 1 0 -54 0zM-12 17a12 12 0 1 0 24 0a12 12 0 1 0 -24 0z"/>',
      '<path fill-rule="evenodd" d="M-26 -4L25 -2L27 46L-24 48ZM-11 9L12 8L12 24L-12 24Z"/>',
      '<path fill-rule="evenodd" d="M0 -9L31 21L0 50L-30 20ZM0 8L-11 19L0 30L12 19Z"/>',
      '<path fill-rule="evenodd" d="M-29 -3L28 -6L18 48L-17 47ZM-9 8L10 7L7 21L-6 22Z"/>',
    ][head];
    board += `<g transform="translate(${n(x)} ${n(y)}) rotate(${n(tilt)}) scale(${s.toFixed(2)})" fill="${color}">${bow}<path d="M-6 42L6 42L7 ${n(end)}L-5 ${n(end + 3)}Z"/><path d="M5 ${n(end - 25)}L${17 + Math.floor(r() * 8)} ${n(end - 26)}L20 ${n(end - 17)}L6 ${n(end - 16)}ZM5 ${n(end - 10)}L${15 + Math.floor(r() * 12)} ${n(end - 11)}L19 ${n(end)}L5 ${n(end + 1)}Z"/></g>`;
    const name = repo.name.split('/').at(-1);
    labels.push({ text: name.length > 20 ? `${name.slice(0, 18)}...` : name, x, y: y + 146 * s, width: gapX - (slot >= slots - columns ? 74 : 16), dark: slot === gap - columns });
  }
  return {
    legend: `${f.repos.length > repos.length ? `One key for each of the busiest ${f.ownOnly ? 'own ' : ''}repositories` : `One key for every ${f.ownOnly ? 'own ' : ''}repository`}. More commits, longer key.`,
    labels: { color: '#f7ecd0', items: labels }, defs: '',
    art: `${rect(0, 0, 1000, 1500, '#c5281f')}${path('M0 0H1000V318L0 352Z', '#0f1b2b')}${beam}${board}${path('M0 1240L1000 1214V1500H0Z', '#0f1b2b')}
      <path d="M${torch - 32} 1176h64l-10 28h-44z" fill="#f3b61f"/><path d="M${torch - 22} 1202h44v42h-44z" fill="#7fb7a8"/>`,
  };
}

function arthouse(f, r) {
  const birds = f.days;
  let flock = '';
  birds.forEach((_, i) => {
    const t = birds.length > 1 ? i / (birds.length - 1) : 0.5, s = 0.5 + r() * 0.75;
    flock += `<path transform="translate(${n(150 + t * 640 + (r() - 0.5) * 90)} ${n(700 - Math.sin(t * 2.4) * 235 + (r() - 0.5) * 120)}) scale(${n(s * 10) / 10}) rotate(${n(-18 + r() * 26)})" d="M-22 -7Q-10 -13 0 0Q9 -14 24 -10Q10 -7 1 7Q-8 -5 -22 -7Z" fill="#22343c"/>`;
  });
  let ripples = '';
  for (let i = 0; i < 46; i++) { const y = 985 + r() ** 1.5 * 260, w = 20 + r() * 150 * ((y - 940) / 200); ripples += `M${n(r() * 1000)} ${n(y)}h${n(w)}`; }
  return {
    legend: f.commits ? 'Each bird is one day with a commit.' : 'Each bird would be a day with a public commit.',
    defs: gradient('pale', [[0, '#c3cfcb'], [0.45, '#dfe0d2'], [0.655, '#efdcc2']]) + gradient('sea', [[0, '#a3b9b6'], [0.5, '#6f9092'], [1, '#48696f']]),
    art: `${rect(0, 0, 1000, 1500, 'url(#pale)')}${circle(716, 800, 92, '#d9573f')}${rect(0, 976, 1000, 524, 'url(#sea)')}
      <g opacity=".5">${[0, 1, 2, 3, 4, 5].map((i) => rect(716 - 86 + i * 9 + r() * 16, 986 + i * 17, 172 - i * 24, 6, '#d9573f')).join('')}</g>
      <path d="${ripples}" stroke="#e9ece2" stroke-width="2" opacity=".45"/>${flock}
      <g transform="translate(330 1066)"><path d="M-84 -10Q0 14 88 -12Q70 20 40 22H-44Q-72 20 -84 -10Z" fill="#22343c"/><path d="M-60 34H60L30 40H-34Z" fill="#22343c" opacity=".35"/>${figure(-4, 4, 74, '#22343c')}<path d="M8 -46L74 38" stroke="#22343c" stroke-width="3"/></g>`,
  };
}

export const scenes = { noir, western, disaster, space, road, heist, arthouse };
