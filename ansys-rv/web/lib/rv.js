/* The book's element library: plots (linear and log-log), seeded random signals, recreated ANSYS windows (tree,
   details, tables, the Workbench schematic, menus, a mouse pointer), a cantilever with its modes, a spring-mass
   on a shaking base, and an isometric bracket for contour pictures. Loaded after engine.js. Every name starts rv. */
'use strict';

/* ---------- colours that mean something across the book ---------- */
const RV = {
  inp: '#f5b041',     // what we put in: the input PSD, the base excitation
  out: '#5cc8f0',     // the structure's response
  stat: '#7fd8a4',    // statistics, σ bands
  bad: '#f2877a',     // mistakes, warnings
  modal: '#c3a6ff',   // modes, natural frequencies
  // the recreated software windows (a light theme, like the real program's)
  ui: '#f4f5f7', uiBar: '#dfe3e8', uiEdge: '#b9c0c9', uiInk: '#1f2933', uiDim: '#5d6b7a', uiSel: '#cfe3fb',
  uiHi: '#fff2c2', uiOk: '#2f9e44', uiBolt: '#d9480f', uiBlue: '#1c64c4',
};

/* ---------- seeded numbers ---------- */
function rvRand(seed) { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
// A random-looking signal of n samples: the sum of k sines with random phases (and an amplitude shape amp(f)),
// scaled so its standard deviation is exactly 1 and its mean exactly 0.
function rvNoise(seed, n, { k = 60, fmin = 1, fmax = 40, amp = () => 1 } = {}) {
  const r = rvRand(seed), comps = [];
  for (let i = 0; i < k; i++) { const f = fmin + (fmax - fmin) * r(); comps.push([f, r() * 2 * Math.PI, amp(f) * (.6 + .8 * r())]); }
  const v = [];
  for (let j = 0; j < n; j++) { const t = j / n; let s = 0; for (const [f, ph, a] of comps) s += a * Math.sin(2 * Math.PI * f * t + ph); v.push(s); }
  const m = v.reduce((a, b) => a + b, 0) / n, sd = Math.sqrt(v.reduce((a, b) => a + (b - m) ** 2, 0) / n);
  return v.map(x => (x - m) / sd);
}

/* ---------- plots ---------- */
// A framed plot: X(v), Y(v) map data to the stage; ticks are [value, label]; log axes take values > 0.
function rvPlot(p, { x, y, w, h, xr, yr, xlog = false, ylog = false, xt = [], yt = [], xl = '', yl = '', fs = 22, grid = true, ink = COL.dim, o = 1 }) {
  const g = G(p, { o });
  const L = v => Math.log10(v);
  const X = v => x + w * (xlog ? (L(v) - L(xr[0])) / (L(xr[1]) - L(xr[0])) : (v - xr[0]) / (xr[1] - xr[0]));
  const Y = v => y + h - h * (ylog ? (L(v) - L(yr[0])) / (L(yr[1]) - L(yr[0])) : (v - yr[0]) / (yr[1] - yr[0]));
  const back = G(g);
  if (grid) {
    let d = '';
    for (const [v] of xt) d += `M${X(v).toFixed(1)} ${y}V${y + h}`;
    for (const [v] of yt) d += `M${x} ${Y(v).toFixed(1)}H${x + w}`;
    path(back, d, { stroke: COL.faint, 'stroke-width': 1, 'stroke-dasharray': '3 6' });
  }
  path(back, `M${x} ${y - 10}V${y + h}H${x + w + 10}`, { stroke: ink, 'stroke-width': 2.5 });
  for (const [v, s] of xt) if (s !== '') T(back, s, { x: X(v), y: y + h + fs + 8, size: fs, fill: COL.dim, anchor: 'middle', font: MATH });
  for (const [v, s] of yt) if (s !== '') T(back, s, { x: x - 12, y: Y(v) + fs * .35, size: fs, fill: COL.dim, anchor: 'end', font: MATH });
  if (xl) T(back, xl, { x: x + w, y: y + h + fs * 2 + 18, size: fs, fill: COL.dim, anchor: 'end' });
  if (yl) T(back, yl, { x: x - 4, y: y - 22, size: fs, fill: COL.dim, anchor: 'start' });
  // points outside the y range sit on its edge, so a curve never runs out of its frame
  const Yc = v => Math.max(y, Math.min(y + h, (ylog && !(v > 0)) ? y + h : Y(v)));
  const d3 = pts => pts.map(([a, b], i) => (i ? 'L' : 'M') + X(a).toFixed(1) + ' ' + Yc(b).toFixed(1)).join('');
  const pl = {
    g, X, Y, Yc, back, x, y, w, h,
    d: d3,
    line: (pts, attrs = {}, st = { d: 0 }) => path(g, d3(pts), { stroke: COL.chalk, 'stroke-width': 3.5, ...attrs }, st),
    area: (pts, fill, o = 0) => path(g, d3(pts) + `L${X(pts[pts.length - 1][0]).toFixed(1)} ${y + h}L${X(pts[0][0]).toFixed(1)} ${y + h}Z`, { fill, stroke: 'none' }, { o }),
    // n samples of f over the x range (log-spaced on a log axis)
    sample: (f, n = 200, a = xr[0], b = xr[1]) => Array.from({ length: n + 1 }, (_, i) => {
      const v = xlog ? 10 ** (L(a) + (L(b) - L(a)) * i / n) : a + (b - a) * i / n; return [v, f(v)];
    }),
  };
  return pl;
}
// Points along straight log-log segments between PSD break points.
const rvLogInterp = (pts, f) => {
  for (let i = 0; i < pts.length - 1; i++) {
    const [f1, a1] = pts[i], [f2, a2] = pts[i + 1];
    if (f >= f1 && f <= f2) return a1 * (f / f1) ** (Math.log(a2 / a1) / Math.log(f2 / f1));
  }
  return NaN;
};
// |H(f)|² of a base-excited single degree of freedom (absolute acceleration transmissibility).
const rvH2 = (f, fn, z) => { const r = f / fn; return (1 + (2 * z * r) ** 2) / ((1 - r * r) ** 2 + (2 * z * r) ** 2); };

/* ---------- text helpers ---------- */
function rvText(p, str, x, y, t0, { size = 30, fill = COL.chalk, anchor = 'start', weight = 500, font = UI, dur = .5 } = {}) {
  const e = T(p, str, { x, y, size, fill, anchor, weight, font, o: 0 });
  if (t0 !== null) show(e, t0, dur);
  return e;
}
// A rounded label box with text; returns the group (origin at the box's centre).
function rvTag(p, str, x, y, { fill = COL.task, ink = COL.board, size = 26, pad = 16, o = 0, weight = 700, w } = {}) {
  const g = G(p, { x, y, o });
  const tw_ = w || rvTextW(str, size) + pad * 2;
  mk('rect', { x: -tw_ / 2, y: -size * .9, width: tw_, height: size * 1.8, rx: size * .45, fill }, g);
  T(g, str, { y: size * .36, size, fill: ink, anchor: 'middle', weight });
  return g;
}
const RV_CTX = document.createElement('canvas').getContext('2d');
function rvTextW(str, size, weight = 600) { RV_CTX.font = `${weight} ${size}px ${UI}`; return RV_CTX.measureText(str).width; }
// A leader line from (x1,y1) to (x2,y2) with a label at the far end, drawn on at t0.
function rvCallout(p, x1, y1, x2, y2, str, t0, { color = COL.task, size = 24, anchor = 'start', dy = 8 } = {}) {
  const g = G(p);
  mk('circle', { cx: x1, cy: y1, r: 6, fill: color }, g);
  const l = path(g, `M${x1} ${y1}L${x2} ${y2}`, { stroke: color, 'stroke-width': 2.5 }, { d: 0 });
  const t = T(g, str, { x: x2 + (anchor === 'start' ? 10 : anchor === 'end' ? -10 : 0), y: y2 + dy, size, fill: color, weight: 700, anchor, o: 0 });
  put(g, { o: 0 }); show(g, t0, .2); draw(l, t0, .4); show(t, t0 + .3, .4);
  return g;
}
// Numbered steps in a row (the workflow strip); returns the chips so a beat can light one up.
function rvSteps(p, labels, x, y, w, t0s, { done = -1, cur = -1, size = 24 } = {}) {
  const n = labels.length, gap = w / n, out = [];
  labels.forEach((s, i) => {
    const g = G(p, { x: x + gap * i + gap / 2, y, o: 0 });
    const on = i === cur, fin = i <= done;
    const c = mk('circle', { r: 24, fill: on ? COL.task : fin ? RV.stat : COL.panel || '#1b2532', stroke: on ? COL.task : fin ? RV.stat : COL.faint, 'stroke-width': 3 }, g);
    T(g, fin && !on ? '✓' : String(i + 1), { y: 9, size: 24, fill: on || fin ? COL.board : COL.dim, anchor: 'middle', weight: 800 });
    T(g, s, { y: 62, size, fill: on ? COL.chalk : COL.dim, anchor: 'middle', weight: on ? 700 : 500 });
    if (i < n - 1) path(p, `M${x + gap * i + gap / 2 + 34} ${y}H${x + gap * (i + 1) + gap / 2 - 34}`, { stroke: COL.faint, 'stroke-width': 3 });
    show(g, t0s[i] ?? t0s[t0s.length - 1], .4);
    out.push({ g, c });
  });
  return out;
}
// A numbered takeaway row for wrap beats.
function rvTakeaway(p, i, str, y, t0, { x = 200, size = 34, color = COL.task } = {}) {
  const g = G(p, { x: -16, y, o: 0 });
  mk('circle', { cx: x, cy: -12, r: 26, fill: color }, g);
  T(g, String(i), { x, y: -1, size: 30, fill: COL.board, weight: 800, anchor: 'middle' });
  T(g, str, { x: x + 60, size, weight: 600 });
  tw(g, { o: 1, x: 0 }, t0, .6);
  return g;
}
// A chapter title card.
function rvTitle(m, D, unit, title, en, sub) {
  const g = G(scene, { o: 0, y: 24 });
  T(g, unit, { x: 800, y: 300, size: 28, fill: COL.dim, anchor: 'middle', weight: 600 });
  T(g, title, { x: 800, y: 410, size: 84, weight: 700, anchor: 'middle' });
  T(g, en, { x: 800, y: 470, size: 32, fill: RV.out, anchor: 'middle', weight: 600, font: MATH });
  tw(g, { o: 1, y: 0 }, .2, 1.1, out);
  const r = rvText(scene, sub, 800, 600, m('sub'), { size: 34, fill: COL.dim, anchor: 'middle' });
  tw(g, { o: 0, y: -24 }, D - .9, .8); hide(r, D - .9, .8);
}

/* ---------- recreated software windows ---------- */
const RVF = 20;   // UI text size inside windows
// A window: title bar and a light body. body is a group at the body's top-left corner.
function rvWin(p, { x, y, w, h, title = '', o = 0, s = 1 }) {
  const g = G(p, { x, y, o, s });
  mk('rect', { x: 4, y: 6, width: w, height: h, rx: 10, fill: '#000', opacity: .35 }, g);
  mk('rect', { width: w, height: h, rx: 10, fill: RV.ui, stroke: RV.uiEdge, 'stroke-width': 1.5 }, g);
  mk('path', { d: `M0 10Q0 0 10 0H${w - 10}Q${w} 0 ${w} 10V34H0Z`, fill: RV.uiBar }, g);
  [['#ff6058', 18], ['#ffbd2e', 40], ['#28c941', 62]].forEach(([c, cx]) => mk('circle', { cx, cy: 17, r: 6.5, fill: c }, g));
  T(g, title, { x: w / 2, y: 24, size: 17, fill: RV.uiDim, anchor: 'middle', weight: 600 });
  const body = G(g, { x: 0, y: 34 });
  return { g, body, w, h: h - 34 };
}
// A pane header inside a window (a grey strip with a caption).
function rvPane(p, x, y, w, h, caption) {
  const g = G(p, { x, y });
  mk('rect', { width: w, height: h, fill: '#fff', stroke: RV.uiEdge, 'stroke-width': 1 }, g);
  mk('rect', { width: w, height: 30, fill: '#e9edf2' }, g);
  T(g, caption, { x: 10, y: 21, size: 17, fill: RV.uiDim, weight: 700 });
  return G(g, { y: 30 });
}
// A small icon for tree rows: ok (green tick), bolt (lightning), folder, set (gear-ish), res (contour), probe.
function rvIcon(p, kind, x, y) {
  const g = G(p, { x, y });
  if (kind === 'ok') { mk('circle', { r: 8, fill: RV.uiOk }, g); path(g, 'M-4 0L-1 3.5L4.5 -3.5', { stroke: '#fff', 'stroke-width': 2.2 }); }
  else if (kind === 'bolt') path(g, 'M2 -9L-5 1H0L-2 9L5 -1H0Z', { fill: RV.uiBolt, stroke: 'none' });
  else if (kind === 'folder') { mk('rect', { x: -8, y: -6, width: 16, height: 12, rx: 2, fill: '#e3b341' }, g); }
  else if (kind === 'set') { mk('circle', { r: 7, fill: 'none', stroke: RV.uiDim, 'stroke-width': 3 }, g); mk('circle', { r: 2, fill: RV.uiDim }, g); }
  else if (kind === 'res') { mk('rect', { x: -8, y: -7, width: 16, height: 14, rx: 2, fill: '#3b82f6' }, g); mk('rect', { x: -8, y: -7, width: 8, height: 7, fill: '#ef4444' }, g); mk('rect', { x: 0, y: 0, width: 8, height: 7, fill: '#22c55e' }, g); }
  else if (kind === 'fix') { mk('rect', { x: -8, y: -7, width: 16, height: 14, fill: '#2563eb' }, g); path(g, 'M-8 7L-2 -7M-2 7L4 -7M4 7L8 -2', { stroke: '#fff', 'stroke-width': 1.5 }); }
  else if (kind === 'psd') { mk('rect', { x: -8, y: -7, width: 16, height: 14, fill: RV.uiBolt }, g); path(g, 'M-6 4L-2 -3L1 2L6 -5', { stroke: '#fff', 'stroke-width': 1.8 }); }
  else if (kind === 'info') { mk('circle', { r: 8, fill: RV.uiBlue }, g); T(g, 'i', { y: 5, size: 14, fill: '#fff', anchor: 'middle', weight: 800, font: MATH }); }
  else if (kind === 'mesh') { mk('rect', { x: -8, y: -7, width: 16, height: 14, fill: '#94a3b8' }, g); path(g, 'M-8 0H8M0 -7V7', { stroke: '#fff', 'stroke-width': 1.5 }); }
  else if (kind === 'geo') { path(g, 'M-8 4L0 -6L8 4Z', { fill: '#16a34a', stroke: 'none' }); }
  return g;
}
// An outline tree. rows: [id, text, level, icon]. Returns { g, row(id), sel(id, t0), hi(id, t0) }.
function rvTree(p, x, y, w, rows, { rh = 30, size = 18 } = {}) {
  const g = G(p, { x, y }), R = {};
  rows.forEach(([id, str, lv, icon], i) => {
    const ry = i * rh, rg = G(g, { y: ry });
    const bg = mk('rect', { x: 0, y: 0, width: w, height: rh, fill: RV.uiSel, opacity: 0 }, rg);
    put(bg, { o: 0 });
    const ix = 14 + lv * 22;
    if (lv) path(rg, `M${ix - 12} ${-rh / 2 + 4}V${rh / 2}H${ix - 4}`, { stroke: '#c5ccd5', 'stroke-width': 1 });
    if (icon) rvIcon(rg, icon, ix + 6, rh / 2);
    const t = T(rg, str, { x: ix + (icon ? 20 : 0), y: rh / 2 + size * .36, size, fill: RV.uiInk, weight: 500 });
    R[id] = { g: rg, bg, t, y: y + ry, x: x + ix + 20, cy: y + ry + rh / 2 };
  });
  return {
    g, R, row: id => R[id],
    sel: (id, t0) => { tw(R[id].bg, { o: 1 }, t0, .15); },
    unsel: (id, t0) => { tw(R[id].bg, { o: 0 }, t0, .15); },
    // a new row after row `after`: the rows below slide down one row and the new one fades in
    insert: (id, str, lv, icon, after, t0) => {
      const ids = Object.keys(R), at = ids.indexOf(after) + 1, base = R[after].y - y + rh;
      for (const k of ids.slice(at)) { const r = R[k], y0 = st(r.g).y; tw(r.g, { y: y0 + rh }, t0, .3); r.y += rh; r.cy += rh; }
      const rg = G(g, { y: base, o: 0 });
      const bg = mk('rect', { x: 0, y: 0, width: w, height: rh, fill: RV.uiSel }, rg); put(bg, { o: 0 });
      const ix = 14 + lv * 22;
      if (lv) path(rg, `M${ix - 12} ${-rh / 2 + 4}V${rh / 2}H${ix - 4}`, { stroke: '#c5ccd5', 'stroke-width': 1 });
      if (icon) rvIcon(rg, icon, ix + 6, rh / 2);
      T(rg, str, { x: ix + (icon ? 20 : 0), y: rh / 2 + size * .36, size, fill: RV.uiInk, weight: 500 });
      const row = { g: rg, bg, y: y + base, x: x + ix + 20, cy: y + base + rh / 2 };
      // keep R in display order
      const entries = Object.entries(R); for (const k of Object.keys(R)) delete R[k];
      entries.forEach(([k, v], i) => { R[k] = v; if (k === after) R[id] = row; });
      show(rg, t0 + .25, .3);
      return row;
    },
  };
}
// A details panel: groups [[title, [[key, value, id?], ...]], ...]. Returns { g, cell(id), set(id, str, t0), hi(id, t0) }.
function rvDetails(p, x, y, w, groups, { rh = 30, size = 18, kw = .52 } = {}) {
  const g = G(p, { x, y }), C = {};
  let yy = 0;
  for (const [title, rows] of groups) {
    mk('rect', { x: 0, y: yy, width: w, height: rh, fill: '#e4e8ee' }, g);
    T(g, '⊟ ' + title, { x: 8, y: yy + rh / 2 + size * .36, size, fill: RV.uiInk, weight: 700 });
    yy += rh;
    for (const [k, v, id] of rows) {
      const rg = G(g, { y: yy });
      const bg = mk('rect', { x: 0, y: 0, width: w, height: rh, fill: '#fff', stroke: '#e3e7ec', 'stroke-width': 1 }, rg);
      const hi = mk('rect', { x: 0, y: 0, width: w, height: rh, fill: RV.uiHi }, rg); put(hi, { o: 0 });
      path(rg, `M${w * kw} 0V${rh}`, { stroke: '#e3e7ec', 'stroke-width': 1 });
      T(rg, k, { x: 10, y: rh / 2 + size * .36, size, fill: RV.uiInk });
      const vt = T(rg, v, { x: w * kw + 10, y: rh / 2 + size * .36, size, fill: RV.uiInk, weight: 600 });
      if (id) C[id] = { g: rg, vt, hi, bg, y: y + yy, cy: y + yy + rh / 2, vx: x + w * kw + 10, x, w };
      yy += rh;
    }
  }
  return {
    g, C, h: yy, cell: id => C[id],
    // type a new value into a cell: the old one goes, the new one types in
    set: (id, str, t0, dur = .5) => { const c = C[id]; prog(q => { if (q > 0) c.vt.textContent = ''; }, t0, .01, lin); stream(c.vt, str, t0 + .05, dur); },
    hi: (id, t0, d = 0) => { tw(C[id].hi, { o: 1 }, t0, .25); if (d) tw(C[id].hi, { o: 0 }, t0 + d, .4); },
    unhi: (id, t0) => tw(C[id].hi, { o: 0 }, t0, .3),
  };
}
// A table: cols [[title, width]], rows [[cells...]]. Returns { g, cell(r, c), rowY(r), hi(r, t0) }.
function rvTable(p, x, y, cols, rows, { rh = 34, size = 19, head = '#e4e8ee', o = 1 } = {}) {
  const g = G(p, { x, y, o }), W = cols.reduce((a, [, w]) => a + w, 0), cells = [], his = [];
  mk('rect', { width: W, height: rh, fill: head, stroke: RV.uiEdge, 'stroke-width': 1 }, g);
  let cx = 0;
  for (const [t, w] of cols) { T(g, t, { x: cx + w / 2, y: rh / 2 + size * .36, size: size - 1, fill: RV.uiInk, anchor: 'middle', weight: 700 }); cx += w; }
  rows.forEach((r, i) => {
    const ry = rh * (i + 1);
    mk('rect', { y: ry, width: W, height: rh, fill: i % 2 ? '#f7f9fb' : '#fff', stroke: '#e3e7ec', 'stroke-width': 1 }, g);
    const hi = mk('rect', { y: ry, width: W, height: rh, fill: RV.uiHi }, g); put(hi, { o: 0 }); his.push(hi);
    let xx = 0; cells.push([]);
    r.forEach((v, j) => {
      const w = cols[j][1];
      cells[i].push(T(g, v, { x: xx + w / 2, y: ry + rh / 2 + size * .36, size, fill: RV.uiInk, anchor: 'middle', font: MATH }));
      xx += w;
    });
  });
  let gx = 0;
  for (const [, w] of cols.slice(0, -1)) { gx += w; path(g, `M${gx} 0V${rh * (rows.length + 1)}`, { stroke: '#dde2e8', 'stroke-width': 1 }); }
  return {
    g, W, H: rh * (rows.length + 1), cell: (r, c) => cells[r][c], rowY: r => y + rh * (r + 1) + rh / 2, colX: c => x + cols.slice(0, c).reduce((a, [, w]) => a + w, 0) + cols[c][1] / 2,
    hi: (r, t0, d = 0) => { tw(his[r], { o: 1 }, t0, .25); if (d) tw(his[r], { o: 0 }, t0 + d, .4); },
    unhi: (r, t0) => tw(his[r], { o: 0 }, t0, .3),
    type: (r, c, str, t0, dur = .5) => { const e = cells[r][c]; prog(q => { if (q > 0) e.textContent = ''; }, t0, .01, lin); stream(e, str, t0 + .05, dur); },
  };
}
// A Workbench analysis system block: letter, title, cells; check marks on every cell.
const RV_CELLS = { modal: ['Modal', 'Engineering Data', 'Geometry', 'Model', 'Setup', 'Solution', 'Results'],
  random: ['Random Vibration', 'Engineering Data', 'Geometry', 'Model', 'Setup', 'Solution', 'Results'] };
function rvSystem(p, x, y, letter, kind, { o = 0, rh = 30, w = 230, shared = false } = {}) {
  const g = G(p, { x, y, o }), names = RV_CELLS[kind], cells = [];
  mk('rect', { x: 3, y: 4, width: w, height: rh * (names.length + 1), fill: '#000', opacity: .12 }, g);
  mk('rect', { width: w, height: rh * (names.length + 1), fill: '#fff', stroke: '#8a96a3', 'stroke-width': 1.5 }, g);
  mk('rect', { width: w, height: rh, fill: kind === 'modal' ? '#d6e4f5' : '#f8dfc4' }, g);
  T(g, letter, { x: 14, y: rh / 2 + 7, size: 19, fill: RV.uiInk, weight: 800, anchor: 'middle' });
  names.forEach((n, i) => {
    const ry = rh * (i + 1) - (i === 0 ? rh : 0);
    if (i === 0) return;
    const cy = rh * i + rh;
    mk('rect', { y: cy - rh, width: 28, height: rh, fill: '#eef1f4', stroke: '#dde2e8', 'stroke-width': 1 }, g);
    T(g, String(i + 1), { x: 14, y: cy - rh / 2 + 7, size: 17, fill: RV.uiDim, anchor: 'middle' });
    T(g, n, { x: 66, y: cy - rh / 2 + 7, size: 18, fill: RV.uiInk });
    rvIcon(g, kind === 'modal' ? ['', 'folder', 'geo', 'mesh', 'set', 'set', 'res'][i] : ['', 'folder', 'geo', 'mesh', 'set', 'set', 'res'][i], 48, cy - rh / 2);
    const ok = rvIcon(g, 'ok', w - 18, cy - rh / 2); put(ok, { o: shared && i < 4 ? 1 : 0 });
    cells.push({ y: y + cy - rh / 2, x, ok });
  });
  T(g, names[0], { x: 40, y: rh / 2 + 7, size: 19, fill: RV.uiInk, weight: 700 });
  return { g, cells, cell: i => ({ x: x, y: y + rh * i + rh / 2, xr: x + w }), w, h: rh * (names.length) };
}
// A context menu: items [[text, id, sub?]]. Returns { g, item(id) }.
function rvMenu(p, x, y, items, { w = 240, rh = 30, size = 18, o = 0 } = {}) {
  const g = G(p, { x, y, o }), I = {};
  mk('rect', { x: 3, y: 4, width: w, height: rh * items.length + 8, fill: '#000', opacity: .25 }, g);
  mk('rect', { width: w, height: rh * items.length + 8, fill: '#fbfcfd', stroke: RV.uiEdge }, g);
  items.forEach(([t, id, sub], i) => {
    const hi = mk('rect', { x: 4, y: 4 + i * rh, width: w - 8, height: rh, fill: RV.uiSel }, g); put(hi, { o: 0 });
    T(g, t, { x: 16, y: 4 + i * rh + rh / 2 + size * .36, size, fill: RV.uiInk });
    if (sub) T(g, '▸', { x: w - 18, y: 4 + i * rh + rh / 2 + size * .36, size, fill: RV.uiDim });
    if (id) I[id] = { hi, y: y + 4 + i * rh + rh / 2, x: x + 16 };
  });
  return { g, I, item: id => I[id], hi: (id, t0) => tw(I[id].hi, { o: 1 }, t0, .12) };
}
// The mouse pointer: move(x, y, t0, dur), click(t0). Starts at (x, y), hidden until shown.
function rvCursor(p, x, y, { o = 0 } = {}) {
  const g = G(p, { x, y, o });
  const ring = mk('circle', { r: 14, fill: 'none', stroke: COL.task, 'stroke-width': 4 }, g); put(ring, { o: 0, s: .3 });
  path(g, 'M0 0V30L8 23L13.5 35L19 32.5L13.5 21H24Z', { fill: '#fff', stroke: '#111', 'stroke-width': 2 });
  return {
    g,
    move: (nx, ny, t0, dur = .7) => tw(g, { x: nx, y: ny }, t0, dur, io),
    click: t0 => { tw(ring, { o: 1, s: .3 }, t0, .01); tw(ring, { o: 0, s: 1.6 }, t0 + .02, .45, out); },
    // a drag: carry a ghost element along
    show: t0 => show(g, t0, .2), hide: t0 => hide(g, t0, .3),
  };
}

/* ---------- mechanics pictures ---------- */
// Cantilever mode shapes (Euler–Bernoulli), normalised to 1 at the tip.
const RV_BETA = [1.87510407, 4.69409113, 7.85475744];
function rvMode(n, xi) {
  const b = RV_BETA[n], s = (Math.cosh(b) + Math.cos(b)) / (Math.sinh(b) + Math.sin(b));
  const f = u => Math.cosh(b * u) - Math.cos(b * u) - s * (Math.sinh(b * u) - Math.sin(b * u));
  return f(xi) / f(1);
}
// A cantilever seen from the side: a wall at (x0, y0), length L. bend(w(xi)) redraws it with deflection w (px).
function rvBeam(p, x0, y0, L, { thick = 22, color = '#8aa1b8', o = 1 } = {}) {
  const g = G(p, { o });
  mk('rect', { x: x0 - 40, y: y0 - 110, width: 40, height: 220, fill: '#2c3a4b' }, g);
  let hatch = '';
  for (let i = -100; i < 110; i += 22) hatch += `M${x0 - 40} ${y0 + i + 18}L${x0 - 18} ${y0 + i - 4}`;
  path(g, hatch, { stroke: '#56708c', 'stroke-width': 2 });
  path(g, `M${x0} ${y0 - 110}V${y0 + 110}`, { stroke: COL.dim, 'stroke-width': 3 });
  const body = path(g, '', { fill: color, stroke: '#cfe0f0', 'stroke-width': 2 });
  const N = 40;
  const bend = w => {
    const top = [], bot = [];
    for (let i = 0; i <= N; i++) { const u = i / N, xx = x0 + L * u, yy = y0 - w(u); top.push(`${xx.toFixed(1)} ${(yy - thick / 2).toFixed(1)}`); bot.unshift(`${xx.toFixed(1)} ${(yy + thick / 2).toFixed(1)}`); }
    body.setAttribute('d', 'M' + top.join('L') + 'L' + bot.join('L') + 'Z');
  };
  bend(() => 0);
  return { g, bend, body };
}
// A spring-mass on a base: draw(yb, ym) with the base and mass offsets (px, up positive).
function rvSdof(p, x, y, { o = 1, w = 160, gap = 150, massColor = RV.out } = {}) {
  const g = G(p, { x, y, o });
  const base = G(g), top = G(g);
  mk('rect', { x: -w / 2 - 30, y: 0, width: w + 60, height: 26, rx: 4, fill: RV.inp }, base);
  let hatch = ''; for (let i = -w / 2 - 30; i < w / 2 + 30; i += 18) hatch += `M${i} 26L${i + 12} 40`;
  path(base, hatch, { stroke: RV.inp, 'stroke-width': 2 }, { o: .6 });
  const spring = path(g, '', { stroke: COL.chalk, 'stroke-width': 4 });
  const damp = path(g, '', { stroke: COL.dim, 'stroke-width': 4 });
  mk('rect', { x: -w / 2, y: -gap - 90, width: w, height: 90, rx: 8, fill: massColor }, top);
  T(top, 'm', { y: -gap - 32, size: 40, fill: COL.board, anchor: 'middle', weight: 700, font: MATH });
  const draw_ = (yb, ym) => {
    put(base, { y: -yb }); put(top, { y: -ym });
    const y0 = -yb, y1 = -gap - ym, n = 8, sx = -34;
    let d = `M${sx} ${y0}V${y0 - 14}`;
    const span = (y1 + 14) - (y0 - 14);
    for (let i = 1; i <= n; i++) d += `L${sx + (i % 2 ? 18 : -18)} ${(y0 - 14 + span * (i - .5) / n).toFixed(1)}`;
    d += `L${sx} ${y1 + 14}V${y1}`;
    spring.setAttribute('d', d);
    const dx = 40, mid = (y0 + y1) / 2;
    damp.setAttribute('d', `M${dx} ${y0}V${mid + 10}M${dx - 16} ${mid + 10}H${dx + 16}M${dx - 20} ${mid - 22}V${mid + 22}H${dx + 20}V${mid - 22}M${dx} ${mid - 4}V${y1}`);
  };
  draw_(0, 0);
  return { g, base, top, draw: draw_ };
}
// An isometric bracket: a base flange, an upright plate, a mass block on top. face('base') etc. are polygons
// whose fill can change; contour(t0) paints the plate in the result colours (blue at the base, red at the top).
function rvBracket(p, cx, cy, { s = 1, o = 1 } = {}) {
  const g = G(p, { x: cx, y: cy, s, o });
  const iso = (x, y, z) => [(x - y) * .866, (x + y) * .5 - z];
  const poly = (pts, fill, stroke = '#0d1520') => mk('polygon', { points: pts.map(q => iso(...q).map(v => v.toFixed(1)).join(',')).join(' '), fill, stroke, 'stroke-width': 1.5, 'stroke-linejoin': 'round' }, g);
  const F = {};
  // base flange 0..220 x 0..160, height 0..14
  F.baseTop = poly([[0, 0, 14], [220, 0, 14], [220, 160, 14], [0, 160, 14]], '#9fb1c4');
  F.baseFront = poly([[0, 160, 0], [220, 160, 0], [220, 160, 14], [0, 160, 14]], '#71849a');
  F.baseSide = poly([[220, 0, 0], [220, 160, 0], [220, 160, 14], [220, 0, 14]], '#5f7186');
  // upright plate at x 90..110, y 10..150, z 14..260
  F.plateSide = poly([[110, 10, 14], [110, 150, 14], [110, 150, 260], [110, 10, 260]], '#b8c7d6');
  F.plateFront = poly([[90, 150, 14], [110, 150, 14], [110, 150, 260], [90, 150, 260]], '#8ea1b5');
  F.plateTop = poly([[90, 10, 260], [110, 10, 260], [110, 150, 260], [90, 150, 260]], '#d2dde8');
  // mass block x 70..150, y 40..120, z 260..320
  F.massTop = poly([[70, 40, 320], [150, 40, 320], [150, 120, 320], [70, 120, 320]], '#d9e2ec');
  F.massFront = poly([[70, 120, 260], [150, 120, 260], [150, 120, 320], [70, 120, 320]], '#9db0c3');
  F.massSide = poly([[150, 40, 260], [150, 120, 260], [150, 120, 320], [150, 40, 320]], '#8296ab');
  // the base's underside, the fixed face, drawn as a highlight under the flange
  const under = mk('polygon', { points: [[0, 0, 0], [220, 0, 0], [220, 160, 0], [0, 160, 0]].map(q => iso(...q).join(',')).join(' '), fill: '#3b82f6' }, g);
  g.insertBefore(under, g.firstChild); put(under, { o: 0 });
  const fix = mk('polygon', { points: [[0, 0, 14], [220, 0, 14], [220, 160, 14], [0, 160, 14]].map(q => iso(...q).join(',')).join(' '), fill: '#3b82f6' }, g);
  g.insertBefore(fix, F.baseFront); put(fix, { o: 0 });
  return { g, F, iso, fix, under };
}
// ANSYS-style contour colours from blue (0) to red (1).
const RV_RAMP = ['#0000ff', '#0080ff', '#00c0ff', '#00ffc0', '#00ff40', '#80ff00', '#ffff00', '#ffc000', '#ff6000', '#ff0000'];
const rvRamp = q => RV_RAMP[Math.max(0, Math.min(9, Math.floor(q * 10)))];
// A contour legend: a column of the ramp's bands with values from max down to min.
function rvLegend(p, x, y, title, unit, max, { min = 0, digits = 3, o = 0, h = 300, ink = COL.chalk, dim = COL.dim } = {}) {
  const g = G(p, { x, y, o }), bh = h / 9;
  T(g, title, { x: 0, y: -46, size: 20, fill: ink, weight: 700 });
  T(g, unit, { x: 0, y: -20, size: 18, fill: dim });
  for (let i = 0; i < 9; i++) {
    mk('rect', { x: 0, y: i * bh, width: 26, height: bh, fill: RV_RAMP[9 - i - (i > 4 ? 1 : 0)] }, g);
  }
  for (let i = 0; i <= 9; i++) {
    const v = max - (max - min) * i / 9;
    T(g, v.toFixed(digits), { x: 36, y: i * bh + 6, size: 17, fill: ink, font: MATH, weight: i === 0 ? 700 : 400 });
  }
  return g;
}
// The bell curve of the standard normal, on a plot with x in σ.
const rvBell = z => Math.exp(-z * z / 2) / Math.sqrt(2 * Math.PI);

/* ---------- the Mechanical window ---------- */
// The tree of a Modal → Random Vibration project. Pass extra rows by id to leave out ('fix', 'psd', results...).
const RV_TREE = [
  ['proj', 'Project*', 0, 'folder'], ['model', 'Model (A4, B4)', 1, 'folder'], ['geo', 'Geometry', 2, 'geo'],
  ['mat', 'Materials', 2, 'folder'], ['mesh', 'Mesh', 2, 'mesh'],
  ['modal', 'Modal (A5)', 1, 'set'], ['pre', 'Pre-Stress (None)', 2, ''], ['as', 'Analysis Settings', 2, 'set'],
  ['fix', 'Fixed Support', 2, 'fix'], ['sol', 'Solution (A6)', 2, 'res'], ['si', 'Solution Information', 3, 'info'],
  ['rv', 'Random Vibration (B5)', 1, 'set'], ['ic', 'Modal (A5)', 2, ''], ['ras', 'Analysis Settings', 2, 'set'],
  ['psd', 'PSD G Acceleration', 2, 'psd'], ['rsol', 'Solution (B6)', 2, 'res'], ['rsi', 'Solution Information', 3, 'info'],
];
// A Mechanical window: outline (top left), details (bottom left), graphics (right), a toolbar with Solve.
// opts.rows: tree rows (default RV_TREE without the ids in opts.hide); opts.details: groups for rvDetails;
// opts.split: the y where the details pane starts (inside the window). Returns { win, tree, det, gfx, gx, gy, gw, gh, solve }.
function rvMech(p, { x = 60, y = 108, w = 1480, h = 670, hide = [], extra = [], details = null, title = 'Details', split = 330, lw = 430, o = 0, rh = 28, drh = 28 } = {}) {
  const win = rvWin(p, { x, y, w, h, title: 'Mechanical（示意畫面）', o });
  const b = win.body;
  // toolbar
  mk('rect', { x: 0, y: 0, width: w, height: 38, fill: '#eceff3' }, b);
  const sb = G(b, { x: lw + 20, y: 6 });
  mk('rect', { width: 96, height: 26, rx: 5, fill: '#fff', stroke: RV.uiEdge }, sb);
  path(sb, 'M14 3L7 14H12L10 23L17 12H12Z', { fill: '#16a34a', stroke: 'none' });
  T(sb, 'Solve', { x: 26, y: 19, size: 17, fill: RV.uiInk, weight: 700 });
  ['Environment', 'Insert', 'Results'].forEach((s, i) => T(b, s, { x: lw + 150 + i * 130, y: 25, size: 16, fill: RV.uiDim }));
  const top = 40;
  const outline = rvPane(b, 6, top, lw, split - top - 6, 'Outline');
  // the outline shows only what fits its pane, like a tree that scrolls
  const clip = `rvk${x}_${y}_${w}_${split}`;
  mk('rect', { x: 0, y: 0, width: lw, height: split - top - 36 }, mk('clipPath', { id: clip }, mk('defs', {}, b)));
  outline.setAttribute('clip-path', `url(#${clip})`);
  const rows = RV_TREE.filter(r => !hide.includes(r[0])).concat(extra);
  const tree = rvTree(outline, 0, 4, lw, rows, { rh, size: 17 });
  const dpane = rvPane(b, 6, split, lw, win.h - split - 6, title);
  const det = details ? rvDetails(dpane, 0, 0, lw, details, { rh: drh, size: 16 }) : null;
  // graphics
  const gx = lw + 16, gy = top, gw = w - lw - 22, gh = win.h - top - 6;
  const grad = `rvg${x}_${y}_${w}_${split}`;   // ids from the geometry: a replay draws the same page
  const defs = mk('defs', {}, b);
  const lg = mk('linearGradient', { id: grad, x1: 0, y1: 0, x2: 0, y2: 1 }, defs);
  mk('stop', { offset: 0, 'stop-color': '#c9d6e6' }, lg); mk('stop', { offset: 1, 'stop-color': '#ffffff' }, lg);
  mk('rect', { x: gx, y: gy, width: gw, height: gh, fill: `url(#${grad})`, stroke: RV.uiEdge }, b);
  const gfx = G(b, { x: gx, y: gy });
  // the axis triad in the corner
  const tri = G(gfx, { x: 50, y: gh - 40 });
  // Z up; Y along the bracket's thin direction (right and down), X left and down
  path(tri, 'M0 0L-30 14', { stroke: '#dc2626', 'stroke-width': 3 }); T(tri, 'X', { x: -44, y: 22, size: 14, fill: '#dc2626', weight: 700 });
  path(tri, 'M0 0L34 14', { stroke: '#16a34a', 'stroke-width': 3 }); T(tri, 'Y', { x: 38, y: 22, size: 14, fill: '#16a34a', weight: 700 });
  path(tri, 'M0 0V-38', { stroke: '#2563eb', 'stroke-width': 3 }); T(tri, 'Z', { x: -4, y: -42, size: 14, fill: '#2563eb', weight: 700 });
  // stage coordinates of a tree row, a details cell, the Solve button
  const ox = x, oy = y + 34;
  const at = {
    row: id => { const r = tree.row(id); return [ox + 6 + r.x + 40, oy + top + 30 + r.cy]; },
    cell: id => { const c = det.cell(id); return [ox + 6 + c.vx + 30, oy + split + 30 + c.cy]; },
    solve: () => [ox + lw + 20 + 48, oy + 6 + 13],
    g: (px, py) => [ox + gx + px, oy + gy + py],
  };
  return { win, tree, det, gfx, gx, gy, gw, gh, at, body: b };
}

// Paint a bracket in result colours: blue at the base rising to red at the mass (a deformation relative to the base).
function rvContour(br, t0, dur = .6) {
  const id = 'rvc1';
  const defs = mk('defs', {}, br.g);
  const [, yb] = br.iso(110, 80, 14), [, yt] = br.iso(110, 80, 260);
  const lg = mk('linearGradient', { id, gradientUnits: 'userSpaceOnUse', x1: 0, y1: yb, x2: 0, y2: yt }, defs);
  RV_RAMP.forEach((c, i) => mk('stop', { offset: i / 9, 'stop-color': c }, lg));
  const over = G(br.g, { o: 0 });
  const face = pts => mk('polygon', { points: pts.map(q => br.iso(...q).map(v => v.toFixed(1)).join(',')).join(' '), stroke: '#0d1520', 'stroke-width': 1.2 }, over);
  for (const pts of [[[0, 0, 14], [220, 0, 14], [220, 160, 14], [0, 160, 14]], [[0, 160, 0], [220, 160, 0], [220, 160, 14], [0, 160, 14]], [[220, 0, 0], [220, 160, 0], [220, 160, 14], [220, 0, 14]]]) face(pts).setAttribute('fill', '#0000ff');
  for (const pts of [[[110, 10, 14], [110, 150, 14], [110, 150, 260], [110, 10, 260]], [[90, 150, 14], [110, 150, 14], [110, 150, 260], [90, 150, 260]]]) face(pts).setAttribute('fill', `url(#${id})`);
  face([[90, 10, 260], [110, 10, 260], [110, 150, 260], [90, 150, 260]]).setAttribute('fill', '#ff4000');
  for (const pts of [[[70, 40, 320], [150, 40, 320], [150, 120, 320], [70, 120, 320]], [[70, 120, 260], [150, 120, 260], [150, 120, 320], [70, 120, 320]], [[150, 40, 260], [150, 120, 260], [150, 120, 320], [150, 40, 320]]]) face(pts).setAttribute('fill', '#ff0000');
  if (t0 !== null) show(over, t0, dur); else put(over, { o: 1 });
  return over;
}
