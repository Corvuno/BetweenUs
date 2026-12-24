// Round 13: five new start card backs, drawn from the brief only.
// Each export: phone => SVG string for the 1640 x 1000 field (phone = the lighter drawing).
// Class "d": a line that draws in (pathLength 1, ordered by --i); class "a": an area, glint or dot that fades in.

const W = 1640, H = 1000, CX = 820, CY = 500;
const GOLD = '#c9a84c', GLINT = '#e8c97a';
const FAM = {
  amethyst: { deep: '#4e276a', base: '#7a4a9e', light: '#a276c5' },
  petrol: { deep: '#004d4c', base: '#2a7a78', light: '#55a19f' },
  garnet: { deep: '#6b1d24', base: '#a03e43', light: '#c96d6e' },
};
const f = n => (+n).toFixed(1);
const STRUCT = .62, MID = .34, FINE = .17;

function kit(phone) {
  const w = (phone ? 1.1 : 1.5) * .7;
  return {
    st: (op, sw = 1, col = GOLD) => `stroke="${col}" stroke-opacity="${op}" fill="none" vector-effect="non-scaling-stroke" stroke-width="${f(w * sw)}"`,
    path(d, op, sw, i = 0, col) { return `<path class="d" style="--i:${i}" pathLength="1" d="${d}" ${this.st(op, sw, col)}/>`; },
  };
}
const area = (d, col, op, i = 0, extra = '') => `<path class="a" style="--i:${i}" d="${d}" fill="${col}" fill-opacity="${f(op)}" ${extra}/>`;
const svg = (b, defs = '') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none"><defs>${defs}</defs>${b}</svg>`;
const fineStroke = (phone, col, op, sw) => `stroke="${col}" stroke-opacity="${op}" fill="none" vector-effect="non-scaling-stroke" stroke-width="${f((phone ? 1.1 : 1.5) * .7 * sw)}"`;
const pt = p => `${f(p[0])} ${f(p[1])}`;
const poly = (P, close = true) => 'M' + P.map(pt).join('L') + (close ? 'Z' : '');
const seg = (a, b) => `M${pt(a)}L${pt(b)}`;
const door = d => `<path d="${d}" style="fill:var(--card-bg)"/>`;
// four-fold mirror of a point about the centre
const mx = p => [W - p[0], p[1]], my = p => [p[0], H - p[1]], mxy = p => [W - p[0], H - p[1]];

// light: an ellipse that is dark (clear) in the middle and glows towards the edges
const glow = (id, col, stops, { cx = CX, cy = CY, r = W * .56, sy = .66 } = {}) =>
  `<radialGradient id="${id}" gradientUnits="userSpaceOnUse" cx="${cx}" cy="${cy}" r="${r}" gradientTransform="translate(${cx} ${cy}) scale(1 ${sy}) translate(${-cx} ${-cy})">`
  + stops.map(([o, op]) => `<stop offset="${o}" stop-color="${col}" stop-opacity="${op}"/>`).join('') + '</radialGradient>';
// a mask that hides what is near the door and shows it towards the edges
const fadeMask = (id, a, b, opt = {}) => glow(id + 'g', '#fff', [[a, 0], [b, 1]], opt)
  + `<mask id="${id}" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}"><rect width="${W}" height="${H}" fill="url(#${id}g)"/></mask>`;

// 2a's glint: a faint long stroke, a brighter middle and a bright core, all along the line's own direction
const GL = { bold: [[.3, 1.1, 1], [.55, 1.7, .55], [.95, 2.2, .22]] };
function glints(phone, list, i = 4) {
  const ds = GL.bold.map(() => '');
  for (const { p, dir, len } of list) {
    GL.bold.forEach(([, , share], j) => {
      const h = len * share / 2;
      ds[j] += seg([p[0] - dir[0] * h, p[1] - dir[1] * h], [p[0] + dir[0] * h, p[1] + dir[1] * h]);
    });
  }
  return GL.bold.map(([op, sw], j) => ds[j] ? `<path class="a" style="--i:${i}" d="${ds[j]}" ${fineStroke(phone, GLINT, op, sw)} stroke-linecap="round"/>` : '').join('');
}
const unit = (a, b) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / L, (b[1] - a[1]) / L]; };
const lerp2 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
// a glint at share t of segment a..b, mirrored left and right
const glintLR = (a, b, t, len) => { const p = lerp2(a, b, t), d = unit(a, b); return [{ p, dir: d, len }, { p: mx(p), dir: [-d[0], d[1]], len }]; };
// a small stone: a diamond in a colour, outlined in gold
const stone = (k, c, r, col, i = 3) => `<path class="a" style="--i:${i}" d="M${f(c[0])} ${f(c[1] - r)}L${f(c[0] + r * 1.3)} ${f(c[1])}L${f(c[0])} ${f(c[1] + r)}L${f(c[0] - r * 1.3)} ${f(c[1])}Z" fill="${col}" fill-opacity=".9" ${k.st(.7, .8)}/>`;

// the frames of the four quadrants: the drawing of the top left quarter, mirrored three times
const QUARTERS = ['', `translate(${W} 0) scale(-1 1)`, `translate(0 ${H}) scale(1 -1)`, `translate(${W} ${H}) scale(-1 -1)`];

/* ------------------------------------------------------------------------------------------------
   1 · Threshold. Doors within doors: stepped door frames nest from the card's edge to the window,
   closer and closer together, so the card reads as a passage going in. Four bold rails run from the
   corners to the window's corners; between alternate frames a fine coffering runs across them.
   Garnet glows in from the edges. Glints: on each bold frame's top and bottom run, straight above and
   below the window's stepped corners (the door's edge throws the light outward); on each bold rail,
   halfway between the window and the card's edge. Bottom glints are shorter: the light is above. */
function threshold(phone, fam = FAM.garnet) {
  const k = kit(phone);
  const N = phone ? 7 : 10, q = phone ? 1.42 : 1.28;
  const L = (a, b, t) => a + (b - a) * t;
  const fr = t => ({ hw: L(470, 940, t), hh: L(300, 640, t), s: L(24, 72, t) });
  const corner = ({ hw, hh, s }) => [[-hw, -hh + 2 * s], [-hw + s, -hh + 2 * s], [-hw + s, -hh + s], [-hw + 2 * s, -hh + s], [-hw + 2 * s, -hh]];
  const outline = F => {
    const c = corner(F);
    const all = [...c, ...c.map(([x, y]) => [-x, y]).reverse(), ...c.map(([x, y]) => [-x, -y]), ...c.map(([x, y]) => [x, -y]).reverse()];
    return all.map(([x, y]) => [CX + x, CY + y]);
  };
  const ts = []; for (let m = 0; m <= N; m++) ts.push((q ** m - 1) / (q ** N - 1));
  const isBold = m => m > 0 && m % 3 === 0;
  let defs = glow('thG', fam.deep, [[.44, 0], [.78, .24], [1, .46]]) + fadeMask('thM', .36, .72);
  let b = `<rect class="a" style="--i:0" width="${W}" height="${H}" fill="url(#thG)"/>`;
  // coffering: rails at even places along each side, only in alternate bands, running across the frames
  const nU = phone ? 7 : 11;
  let cof = '';
  for (let m = 1; m < N; m += 2) {
    const A = fr(ts[m]), B = fr(ts[m + 1]);
    for (let j = 1; j < nU; j++) {
      const u = -1 + 2 * j / nU;
      for (const sy of [-1, 1]) cof += seg([CX + u * (A.hw - 2 * A.s), CY + sy * A.hh], [CX + u * (B.hw - 2 * B.s), CY + sy * B.hh]);
      if (j < nU - 2) { const v = -1 + 2 * j / (nU - 2); for (const sx of [-1, 1]) cof += seg([CX + sx * A.hw, CY + v * (A.hh - 2 * A.s)], [CX + sx * B.hw, CY + v * (B.hh - 2 * B.s)]); }
    }
  }
  b += `<g mask="url(#thM)"><path class="a" style="--i:7" d="${cof}" ${fineStroke(phone, GOLD, .18, .5)}/></g>`;
  for (let m = N; m >= 1; m--) b += k.path(poly(outline(fr(ts[m]))), isBold(m) ? MID + .06 : FINE + .03, isBold(m) ? 2.5 : .6, N - m + 1);
  const far = fr(1.5), win = fr(0);
  const cw = corner(win), cf = corner(far);
  let rail;
  for (const v of [0, 2, 4]) {
    const a = [CX + cw[v][0], CY + cw[v][1]], z = [CX + cf[v][0], CY + cf[v][1]];
    for (const tf of [p => p, mx, my, mxy]) b += k.path(seg(tf(a), tf(z)), v === 2 ? MID + .06 : FINE + .05, v === 2 ? 2.5 : .7, 1);
    if (v === 2) rail = [a, z];
  }
  const gl = [], len = phone ? 72 : 58;
  const [ra, rz] = rail;
  const tOut = Math.min(ra[0] / (ra[0] - rz[0]), ra[1] / (ra[1] - rz[1]));
  gl.push(...glintLR(ra, rz, tOut * .5, len), ...glintLR(my(ra), my(rz), tOut * .5, len * .7));
  const xc = CX - (470 - 48);   // above the window's stepped corner
  for (let m = 1; m <= N; m++) if (isBold(m)) {
    const F = fr(ts[m]); if (F.hh > 480) continue;
    const y = CY - F.hh;
    gl.push(...glintLR([xc - 1, y], [xc + 1, y], .5, len), ...glintLR([xc - 1, H - y], [xc + 1, H - y], .5, len * .7));
  }
  b += glints(phone, gl);
  b += door(poly(outline(win))) + k.path(poly(outline(win)), STRUCT, 1.1, N + 2);
  b += k.path(poly(outline({ hw: 452, hh: 282, s: 22 })), FINE + .05, .6, N + 2);
  for (const sx of [-1, 1]) b += stone(k, [CX + sx * 470, CY], phone ? 10 : 8, FAM.petrol.base);
  return svg(b, defs);
}

/* ------------------------------------------------------------------------------------------------
   2 · Setback. A skyline mirrored about the window: towers of upright pinstripes hang from the top and
   rise from the bottom, stepping nearer the centre, their feet on the window's stepped outline, like the
   setbacks of a deco tower. On the sides a bold bar leads in along the axis. Petrol glows from the top
   and bottom edges inside the towers; fine level lines behind fade towards the window. Glints: on the
   outer edge of every third tower, a set share of the way up from its foot, so they step with the
   skyline; the bottom row takes the towers in between, so top and bottom never repeat each other. */
function setback(phone, fam = FAM.petrol) {
  const k = kit(phone);
  const steps = [[0, 186], [250, 186], [250, 236], [366, 236], [366, 296], [460, 296], [460, 366], [534, 366], [534, CY]];
  const q1 = steps.map(([x, y]) => [CX + x, y]);
  const right = [...q1, ...q1.slice().reverse().map(my)];
  const win = [...right, ...right.slice().reverse().map(mx)];
  // towers: half-width spans from the centre and where their feet are
  const T = [[0, 92, 172], [104, 238, 172], [250, 354, 222], [366, 448, 282], [460, 522, 352], [546, 612, 404], [624, 690, 426], [702, 758, 444], [770, 830, 458]];
  const g = phone ? 17 : 11;
  let defs = `<linearGradient id="sbG" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="${H}">`
    + `<stop offset="0" stop-color="${fam.deep}" stop-opacity=".5"/><stop offset=".22" stop-color="${fam.deep}" stop-opacity=".16"/><stop offset=".4" stop-color="${fam.deep}" stop-opacity="0"/>`
    + `<stop offset=".6" stop-color="${fam.deep}" stop-opacity="0"/><stop offset=".78" stop-color="${fam.deep}" stop-opacity=".16"/><stop offset="1" stop-color="${fam.deep}" stop-opacity=".5"/></linearGradient>`
    + `<linearGradient id="sbF" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="${H}"><stop offset="0" stop-color="#fff"/><stop offset=".3" stop-color="#000"/><stop offset=".7" stop-color="#000"/><stop offset="1" stop-color="#fff"/></linearGradient>`
    + `<mask id="sbM" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}"><rect width="${W}" height="${H}" fill="url(#sbF)"/></mask>`;
  const rects = [];
  T.forEach(([a, z, y], ti) => {
    if (a === 0) rects.push({ x0: CX - z, x1: CX + z, y, ti, outer: null });
    else { rects.push({ x0: CX + a, x1: CX + z, y, ti, outer: CX + z }); rects.push({ x0: CX - z, x1: CX - a, y, ti, outer: CX - z }); }
  });
  // each tower ends in one setback: its outer quarters stop short, its middle half reaches the foot
  const SB = phone ? 30 : 24;
  const shape = ({ x0, x1, y }, top) => {
    const w = x1 - x0, ia = x0 + w / 4, iz = x1 - w / 4, Y = v => top ? v : H - v;
    return [[x0, Y(0)], [x1, Y(0)], [x1, Y(y - SB)], [iz, Y(y - SB)], [iz, Y(y)], [ia, Y(y)], [ia, Y(y - SB)], [x0, Y(y - SB)]];
  };
  let towersD = '';
  for (const r of rects) towersD += poly(shape(r, true)) + poly(shape(r, false));
  defs += `<clipPath id="sbC"><path d="${towersD}"/></clipPath>`;
  let b = `<path class="a" style="--i:0" d="${towersD}" fill="url(#sbG)"/>`;
  let lv = '';
  for (let y = (phone ? 15 : 8); y < CY; y += phone ? 34 : 17) lv += `M0 ${f(y)}H${W}M0 ${f(H - y)}H${W}`;
  let pin = '', edgesD = '';
  for (const r of rects) {
    const { x0, x1, y } = r, w = x1 - x0, ia = x0 + w / 4, iz = x1 - w / 4;
    const n = Math.max(1, Math.round(w / g));
    for (let j = 1; j < n; j++) {
      const x = x0 + w * j / n; if (x <= 0 || x >= W) continue;
      const yy = x > ia + 1 && x < iz - 1 ? y : y - SB;
      pin += `M${f(x)} 0V${f(yy)}M${f(x)} ${H}V${f(H - yy)}`;
    }
    for (const top of [true, false]) {
      const P = shape(r, top);
      // the outline from the frame down one side, across the foot and back up, leaving out what is off the field
      const run = [P[7], P[6], P[5], P[4], P[3], P[2]];
      const d0 = x0 > 0 ? `M${pt(P[0])}L${pt(P[7])}` : '', d1 = x1 < W ? `M${pt(P[1])}L${pt(P[2])}` : '';
      edgesD += d0 + d1 + poly(run.slice(1, 5), false) + seg(x0 > 0 ? P[7] : [0, P[7][1]], P[6]) + seg(P[3], x1 < W ? P[2] : [W, P[2][1]]);
    }
  }
  b += k.path(pin, FINE + .07, .6, 1);
  b += `<g clip-path="url(#sbC)"><g mask="url(#sbM)"><path class="a" style="--i:7" d="${lv}" ${fineStroke(phone, GOLD, .1, .45)}/></g></g>`;
  b += k.path(edgesD, MID + .06, 2.4, 2);
  for (const sx of [-1, 1]) {
    const x0 = sx < 0 ? 0 : W, x1 = CX + sx * 534;
    b += k.path(`M${x0} ${CY}H${x1}`, STRUCT, 1.4, 4);
    for (const dy of [-14, 14]) b += k.path(`M${x0} ${CY + dy}H${x1}`, FINE + .06, .6, 4);
  }
  // glints on the left towers' outer edges (mirrored right), 30% of the tower's height above its foot
  const gl = [], len = phone ? 54 : 44;
  for (const { outer, y, ti } of rects) {
    if (outer === null || outer > CX || outer <= 0) continue;
    if (ti % 3 === 1) gl.push(...glintLR([outer, 0], [outer, y - SB], .7, len));
    if (ti % 3 === 0) gl.push(...glintLR([outer, H], [outer, H - y + SB], .7, len * .8));
  }
  b += glints(phone, gl);
  b += door(poly(win)) + k.path(poly(win), STRUCT, 1.1, 8);
  const inset = steps.map(([x, y], j) => [CX + (x === 0 ? 0 : x - 16), j === steps.length - 1 ? CY : y + 16]);
  const r2 = [...inset, ...inset.slice().reverse().map(my)];
  b += k.path(poly([...r2, ...r2.slice().reverse().map(mx)]), FINE + .05, .6, 8);
  for (const sx of [-1, 1]) b += stone(k, [CX + sx * 534, CY], phone ? 10 : 8, FAM.garnet.base);
  return svg(b, defs);
}

/* ------------------------------------------------------------------------------------------------
   3 · Radiant. The door as a rising sun: rays in threes, a bold one between two fine ones, burst from
   behind an octagonal window to the frame, with a fine ray starting further out in each gap. Alternate
   wedges hold amethyst that deepens towards the edges, like a sunburst inlay. Glints: on every third
   bold ray, alternately halfway and two thirds of the way out; the lower half takes the rays in between. */
function radiant(phone, fam = FAM.amethyst) {
  const k = kit(phone);
  const hw = 490, hh = 300, c = 118;
  const win = [[CX - hw + c, CY - hh], [CX + hw - c, CY - hh], [CX + hw, CY - hh + c], [CX + hw, CY + hh - c], [CX + hw - c, CY + hh], [CX - hw + c, CY + hh], [CX - hw, CY + hh - c], [CX - hw, CY - hh + c]];
  const D = phone ? 12 : 9, del = phone ? 1.9 : 1.4, RR = 1300;
  const rad = d => d * Math.PI / 180;
  const at = (deg, r) => [CX + r * Math.cos(rad(deg)), CY - r * Math.sin(rad(deg))];
  let defs = glow('raG', fam.base, [[.34, 0], [.72, .1], [1, .26]]) + glow('raE', fam.deep, [[.5, 0], [.88, .2], [1, .38]]) + fadeMask('raM', .3, .62);
  const n = Math.round(360 / D);
  let wd = '';
  for (let j = 0; j < n; j += 2) wd += `M${CX} ${CY}L${pt(at(j * D + del, RR))}L${pt(at((j + 1) * D - del, RR))}Z`;
  let b = `<rect class="a" style="--i:0" width="${W}" height="${H}" fill="url(#raE)"/><path class="a" style="--i:0" d="${wd}" fill="url(#raG)"/>`;
  let fine = '', gap = '', bold = '';
  for (let j = 0; j < n; j++) {
    const a = j * D;
    fine += seg(at(a - del, 330), at(a - del, RR)) + seg(at(a + del, 330), at(a + del, RR));
    gap += seg(at(a + D / 2, 420), at(a + D / 2, RR));
    bold += seg(at(a, 300), at(a, RR));
  }
  b += `<g mask="url(#raM)"><path class="a" style="--i:6" d="${gap}" ${fineStroke(phone, GOLD, .2, .5)}/></g>`;
  b += k.path(fine, FINE + .04, .6, 2) + k.path(bold, MID + .06, 2.5, 1);
  const exit = a => { const c0 = Math.abs(Math.cos(rad(a))), s0 = Math.abs(Math.sin(rad(a))); return Math.min(c0 > 1e-6 ? CX / c0 : 1e9, s0 > 1e-6 ? CY / s0 : 1e9); };
  const doorR = a => { const c0 = Math.abs(Math.cos(rad(a))), s0 = Math.abs(Math.sin(rad(a))); return Math.min(hw / Math.max(c0, 1e-6), hh / Math.max(s0, 1e-6), (hw + hh - c) / (c0 + s0)); };
  const gl = [], len = phone ? 64 : 52;
  const put = (a, t, l) => {
    const r0 = doorR(a), r1 = exit(a), p = at(a, r0 + (r1 - r0) * t), dir = [Math.cos(rad(a)), -Math.sin(rad(a))];
    gl.push({ p, dir, len: l }, { p: mx(p), dir: [-dir[0], dir[1]], len: l });
  };
  let alt = 0;
  for (let j = 1; j * D < 90; j++) if (j % 3 === 1) put(j * D, alt++ % 2 ? .66 : .5, len);
  alt = 0;
  for (let j = 1; j * D < 90; j++) if (j % 3 === 2) put(-j * D, alt++ % 2 ? .5 : .66, len * .8);
  b += glints(phone, gl);
  b += door(poly(win)) + k.path(poly(win), STRUCT, 1.1, 0);
  const s = 18, w2 = [[CX - hw + c, CY - hh + s], [CX + hw - c, CY - hh + s], [CX + hw - s, CY - hh + c], [CX + hw - s, CY + hh - c], [CX + hw - c, CY + hh - s], [CX - hw + c, CY + hh - s], [CX - hw + s, CY + hh - c], [CX - hw + s, CY - hh + c]];
  b += k.path(poly(w2), FINE + .05, .6, 0);
  for (const sy of [-1, 1]) b += stone(k, [CX, CY + sy * hh], phone ? 10 : 8, FAM.petrol.base);
  return svg(b, defs);
}

/* ------------------------------------------------------------------------------------------------
   4 · Four lamps. A fan of stepped glass in each corner, lit from behind: rays leave a small quarter
   sun and double at each of two stepped tiers, then run on until they meet the window or their mirror
   on the centre lines, where they close into chevrons that point at the door. Fine compass arcs inside
   the tiers run the other way. The colour is the lamps' light, glowing from the corners. No glints. */
function fourLamps(phone, fam = FAM.petrol) {
  const k = kit(phone);
  const rho = 470, x0 = 350, y0 = 200;
  const xa = Math.sqrt(rho * rho - y0 * y0), ya = Math.sqrt(rho * rho - x0 * x0);
  const bitten = (r, x, y) => { const p = Math.sqrt(r * r - y * y), q = Math.sqrt(r * r - x * x); return `M${f(p)} ${y}H${f(W - p)}A${r} ${r} 0 0 0 ${f(W - x)} ${f(q)}V${f(H - q)}A${r} ${r} 0 0 0 ${f(W - p)} ${f(H - y)}H${f(p)}A${r} ${r} 0 0 0 ${x} ${f(H - q)}V${f(q)}A${r} ${r} 0 0 0 ${f(p)} ${y}Z`; };
  const winD = bitten(rho, x0, y0);
  let defs = `<clipPath id="flQ"><rect width="${CX}" height="${CY}"/></clipPath>`;
  defs += glow('flG', fam.deep, [[0, .7], [.3, .42], [.65, .1], [1, 0]], { cx: 0, cy: 0, r: 820, sy: .8 });
  const r0 = 160, t1 = 290, t2 = 410;
  const ang = a => [Math.cos(a * Math.PI / 180), Math.sin(a * Math.PI / 180)];
  const ray = (a, ra, rb) => { const [c, s] = ang(a); return `M${f(ra * c)} ${f(ra * s)}L${f(rb * c)} ${f(rb * s)}`; };
  const arc = r => `M${f(r)} 0A${r} ${r} 0 0 1 0 ${f(r)}`;
  // 6 rays from the sun, 12 after the first tier, 24 after the second; every second outer ray bold
  const D0 = 90 / 6;
  let inner = '', mid = '', outerB = '', outerF = '', tex = '';
  for (let a = D0 / 2; a < 90; a += D0) inner += ray(a, r0, t1);
  for (let a = D0 / 4; a < 90; a += D0 / 2) mid += ray(a, t1, t2);
  let j = 0;
  for (let a = D0 / 8; a < 90; a += D0 / 4, j++) {
    if (a < 3 || a > 87) continue;
    if (j % 2 === 0) outerB += ray(a, t2, 1500); else outerF += ray(a, t2, 1500);
  }
  for (let r = t1 + (phone ? 24 : 17); r < t2 - 6; r += phone ? 24 : 17) tex += arc(r);
  let q = `<rect class="a" style="--i:0" width="${CX}" height="${CY}" fill="url(#flG)"/>`;
  q += `<path class="a" style="--i:7" d="${tex}" ${fineStroke(phone, GOLD, .16, .45)}/>`;
  q += k.path(outerF, FINE + .05, .6, 3) + k.path(outerB, MID + .04, 2.2, 2);
  q += k.path(mid, FINE + .1, .8, 2) + k.path(inner, MID, 1.2, 2);
  q += k.path(arc(t1), MID + .06, 2.2, 1) + k.path(arc(t2), MID + .06, 2.5, 1);
  q += `<path d="M0 0H${r0}A${r0} ${r0} 0 0 1 0 ${r0}Z" style="fill:var(--card-bg)"/>`;
  q += k.path(arc(r0), STRUCT, 1.1, 0) + k.path(arc(r0 * .6), MID, .7, 0);
  for (let a = 15; a < 90; a += 15) q += k.path(ray(a, r0 * .6, r0), FINE + .08, .5, 0);
  let b = '';
  for (const tf of QUARTERS) b += `<g clip-path="url(#flQ)"${tf ? ` transform="${tf}"` : ''}>${q}</g>`;
  b += door(winD) + k.path(winD, STRUCT, 1.1, 0) + k.path(bitten(rho + 18, x0 + 18, y0 + 18), FINE + .05, .6, 0);
  for (const sy of [-1, 1]) b += stone(k, [CX, CY + sy * 300], phone ? 10 : 8, FAM.garnet.base);
  return svg(b, defs);
}

/* ------------------------------------------------------------------------------------------------
   5 · Winged door (the outlier). The window as a sun disc and four great wings of feather tiers sweeping
   from it to the frame, as on an Egyptian lintel drawn in deco line. Each tier's edge leaves the disc
   square to it and bends towards the frame; fine feathers run across the tiers. Amethyst lies in
   alternate tiers, deepening to the tips. Glints: one on each bold tier edge, at the point where that
   edge bends most; the bold edges take turns between the upper and the lower wings. */
function wingedDoor(phone, fam = FAM.amethyst) {
  const k = kit(phone);
  const rx = 470, ry = 300, K = phone ? 9 : 13;
  const frameAt = u => { const L1 = 470, L2 = 640, s = u * (L1 + L2); return s <= L1 ? [0, 470 - s] : [s - L1, 0]; };
  const curve = j => {
    const u = j / K, phi = (4 + u * 80) * Math.PI / 180;
    const S = [CX - rx * Math.cos(phi), CY - ry * Math.sin(phi)];
    const nrm = unit([0, 0], [-Math.cos(phi) / rx, -Math.sin(phi) / ry]);
    const E = frameAt(.04 + u * .96), d = Math.hypot(E[0] - S[0], E[1] - S[1]);
    return { S, C: [S[0] + nrm[0] * d * .55, S[1] + nrm[1] * d * .55], E };
  };
  const bez = ({ S, C, E }, t) => [(1 - t) ** 2 * S[0] + 2 * (1 - t) * t * C[0] + t * t * E[0], (1 - t) ** 2 * S[1] + 2 * (1 - t) * t * C[1] + t * t * E[1]];
  const tan = ({ S, C, E }, t) => unit([0, 0], [2 * (1 - t) * (C[0] - S[0]) + 2 * t * (E[0] - C[0]), 2 * (1 - t) * (C[1] - S[1]) + 2 * t * (E[1] - C[1])]);
  const bend = ({ S, C, E }) => { // where a quadratic curve bends most
    const a = [C[0] - S[0], C[1] - S[1]], bb = [E[0] - 2 * C[0] + S[0], E[1] - 2 * C[1] + S[1]];
    return Math.max(.15, Math.min(.85, -(a[0] * bb[0] + a[1] * bb[1]) / (bb[0] ** 2 + bb[1] ** 2)));
  };
  const qd = cv => `M${pt(cv.S)}Q${pt(cv.C)} ${pt(cv.E)}`;
  const cvs = []; for (let j = 0; j <= K; j++) cvs.push(curve(j));
  let defs = glow('wdG', fam.deep, [[.4, 0], [.78, .2], [1, .42]]);
  let fills = '', feathers = '';
  const NS = phone ? 9 : 14;
  for (let j = 0; j < K; j++) {
    const A = cvs[j], B = cvs[j + 1];
    {
      let d = `M${pt(A.S)}`;
      for (let s = 1; s <= 24; s++) d += `L${pt(bez(A, s / 24))}`;
      if (A.E[0] === 0 && B.E[0] > 0) d += 'L0 0';
      for (let s = 24; s >= 0; s--) d += `L${pt(bez(B, s / 24))}`;
      fills += d + 'Z';
    }
    if (j % 2 === 0) for (let s = 1; s < NS; s++) { const t = (s / NS) ** .85; feathers += seg(bez(A, t), bez(B, t)); }
  }
  const isBold = j => j % 3 === 0;
  let q = `<path class="a" style="--i:0" d="${fills}" fill="url(#wdG)"/>`;
  q += `<path class="a" style="--i:7" d="${feathers}" ${fineStroke(phone, GOLD, .2, .5)}/>`;
  for (let j = 0; j <= K; j++) q += k.path(qd(cvs[j]), isBold(j) ? MID + .06 : FINE + .04, isBold(j) ? 2.5 : .6, K - j + 1);
  let b = '';
  for (const tf of QUARTERS) b += `<g${tf ? ` transform="${tf}"` : ''}>${q}</g>`;
  for (const sx of [-1, 1]) b += k.path(`M${sx < 0 ? 0 : W} ${CY}H${CX + sx * rx}`, MID, 1, 3);
  const gl = [], len = phone ? 62 : 50;
  const bolds = []; for (let j = 0; j <= K; j++) if (isBold(j)) bolds.push(j);
  bolds.forEach((j, idx) => {
    const cv = cvs[j], t = bend(cv), p0 = bez(cv, t), d0 = tan(cv, t);
    if (idx % 2 === 0) gl.push({ p: p0, dir: d0, len }, { p: mx(p0), dir: [-d0[0], d0[1]], len });
    else { const p = my(p0), d = [d0[0], -d0[1]]; gl.push({ p, dir: d, len: len * .8 }, { p: mx(p), dir: [-d[0], d[1]], len: len * .8 }); }
  });
  b += glints(phone, gl);
  const ell = (a, c) => `M${CX - a} ${CY}A${a} ${c} 0 1 0 ${CX + a} ${CY}A${a} ${c} 0 1 0 ${CX - a} ${CY}Z`;
  b += door(ell(rx, ry)) + k.path(ell(rx, ry), STRUCT, 1.1, 0) + k.path(ell(rx - 18, ry - 18), FINE + .05, .6, 0);
  for (const sx of [-1, 1]) b += stone(k, [CX + sx * rx, CY], phone ? 10 : 8, FAM.petrol.base);
  return svg(b, defs);
}

module.exports = { threshold, setback, radiant, fourLamps, wingedDoor };
