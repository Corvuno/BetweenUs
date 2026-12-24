// The drawing of the new look: the card's frame, its crown on its own (Spotlight), the title's
// divider, the counter and the signs. Pure functions that return SVG text; nothing here reads the
// page or the game. Every number belongs to the drawing itself and is in card units (the card is
// 350 x 490 upright, 490 x 350 wide), so the frame scales as one thing.
//
// The frame comes in three layers, because the movement (motion.js) needs them apart:
//   under   dark gold and the fans, stays from card to card
//   colour  what wears the category's colour, one layer per card
//   over    bright gold and the light blades, stays from card to card
// Pieces carry data-at="from to": where they lie along the bright line, measured from the crown.

const INK = {
  ground: '#0e0c0a', surface: '#1a150f', bright: '#e2c27e', dark: '#a48047', fine: '#94784a',
  light: '#efd9a6', heart: '#e8c97a', facetDark: '#13100d', facetLight: '#2b261e',
  empty: '#1a1612', emptyLine: '#86693a', off: '#39301f', stone: '#b5a892', mark: '#c1272d',
};

// ---- numbers, points and colour ----
const n2 = x => +x.toFixed(2);
const pt = p => `${n2(p[0])} ${n2(p[1])}`;
const poly = (points, closed) => 'M' + points.map(pt).join('L') + (closed ? 'Z' : '');
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const smooth = t => t * t * (3 - 2 * t);
const lerpPt = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
const tanDeg = d => Math.tan(d * Math.PI / 180);
const polar = (o, r, deg, base = -90) => {
  const a = (deg + base) * Math.PI / 180;
  return [o[0] + r * Math.cos(a), o[1] + r * Math.sin(a)];
};
const hexRgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const rgbHex = a => '#' + a.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
const mixHex = (from, to, share) => rgbHex(hexRgb(from).map((v, i) => v + (hexRgb(to)[i] - v) * share));

const hexHsl = hex => {
  const [r, g, b] = hexRgb(hex).map(v => v / 255), max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min, l = (max + min) / 2;
  if (!d) return [0, 0, l];
  let h = (r - g) / d + 4;
  if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
  else if (max === g) h = (b - r) / d + 2;
  return [h * 60, d / (1 - Math.abs(2 * l - 1)), l];
};
const hslCss = ([h, s, l]) => `hsl(${n2(h)} ${n2(s * 100)}% ${n2(l * 100)}%)`;
// A category's colour as it is written in: a deep one (Carnal) is lifted, in its own hue, until it reads on the dark.
const READABLE_FROM = .34;
function labelColor(hex) {
  const [h, s, l] = hexHsl(hex);
  if (l >= READABLE_FROM) return hex;
  const S = Math.max(.35, s * .72), a = S * .49, channel = n => { const k = (n + h / 30) % 12; return 255 * (.51 - a * clamp(Math.min(k - 3, 9 - k), -1, 1)); };
  return rgbHex([channel(0), channel(8), channel(4)]);
}

// OKLab, so a colour gets lighter or darker without changing hue
const toLinear = v => (v /= 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4;
const toGamma = v => 255 * clamp(v <= .0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - .055, 0, 1);
const oklab = hex => {
  const [r, g, b] = hexRgb(hex).map(toLinear);
  const l = Math.cbrt(.4122214708 * r + .5363325363 * g + .0514459929 * b);
  const m = Math.cbrt(.2119034982 * r + .6806995451 * g + .1073969566 * b);
  const s = Math.cbrt(.0883024619 * r + .2817188376 * g + .6299787005 * b);
  return [.2104542553 * l + .793617785 * m - .0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + .4505937099 * s,
    .0259040371 * l + .7827717662 * m - .808675766 * s];
};
const fromOklab = ([L, A, B]) => {
  const l = (L + .3963377774 * A + .2158037573 * B) ** 3;
  const m = (L - .1055613458 * A - .0638541728 * B) ** 3;
  const s = (L - .0894841775 * A - 1.291485548 * B) ** 3;
  return rgbHex([4.0767416621 * l - 3.3077115913 * m + .2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - .3413193965 * s,
    -.0041960863 * l - .7034186147 * m + 1.707614701 * s].map(toGamma));
};
const colourGap = (a, b) => { const x = oklab(a), y = oklab(b); return Math.hypot(...x.map((v, i) => v - y[i])); };
const lifted = (hex, d) => { const [L, A, B] = oklab(hex), k = 1 + d * .6; return fromOklab([L + d, A * k, B * k]); };
// the colour along the top line: a touch deeper at the corner, lit where it meets the crown
const shineAt = (hex, t) => {
  if (hex === INK.dark) return t < .5 ? mixHex(INK.dark, INK.fine, smooth(t * 2)) : mixHex(INK.fine, INK.bright, smooth(t * 2 - 1));
  const up = clamp(.8 - oklab(hex)[0], .08, .2);
  return lifted(hex, t < .2 ? -.05 * smooth(t / .2) : -.05 + (.05 + up) * smooth(Math.min(1, (t - .2) / .62)));
};
// the crown's lit halves: the colour laid deep into the card's dark
const washOf = hex => {
  if (hex === INK.dark) return '#4a3a20';
  let share = .3;
  while (share < .8 && oklab(mixHex(hex, INK.facetDark, share))[0] > .42) share += .01;
  return mixHex(hex, INK.facetDark, share);
};

// ---- strokes ----
const stroke = (d, w, c, more = '') =>
  `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linejoin="miter" stroke-miterlimit="12" ${more}/>`;
const fill = (d, c) => `<path d="${d}" fill="${c}"/>`;
const facet = (k, c = INK.facetLight) => fill(poly([k.o, k.l, k.t], 1), INK.facetDark) + fill(poly([k.o, k.t, k.r], 1), c);
const fineLine = d => stroke(d, .65, INK.fine);
const edge = (d, c) => stroke(d, 1.15, c);
const blade = (o, a0, a1, tip, s0, s1, base) =>
  ({ o, l: polar(o, s0, a0, base), t: polar(o, tip, (a0 + a1) / 2, base), r: polar(o, s1, a1, base) });
const SLANT = 20.4 / 37;            // the one slope of the look: feet, line ends, bars

// ---- the frame ----
// out / a / b: the dark gold, the bright gold and the colour line, from the edge inwards
const OUT = 6.1, A = 12, B = 18.6, SCOOP = 26, CORNER = A + SCOOP, SIDE = 27, SIDE_IN = 24.6, SIDE_OUT = 7;
const FRAMES = {
  upright: { W: 346.7, H: 486.7, sweep: 70, tip: 37, rays: 3, foot: 37, straight: 60.35 },
  wide: { W: 486.7, H: 346.7, sweep: 100, tip: 39, rays: 4, foot: 47, straight: A + SCOOP * Math.SQRT1_2 - .9 },
};
const RAIL = [[0, INK.bright], [.08, '#ecd091'], [.2, '#d5af68'], [.33, '#b89152'], [.44, INK.bright], [.5, '#ecd091'],
  [.56, INK.bright], [.67, '#b89152'], [.8, '#d5af68'], [.93, '#ecd091'], [1, INK.bright]];
// the light on the bright line: length, strength, width. On the wide card it goes far round the question, at the edge
// of what the eye takes in, so it is longer and firmer there.
const RUN_LIGHTS = { upright: [[120, .3, 2], [64, .45, 2], [24, .95, 2.1]], wide: [[160, .4, 2.6], [96, .6, 2.6], [44, 1, 2.8]] };

function frameGeometry({ W, H, sweep, tip, rays, foot, straight }) {
  const cx = W / 2, cy = H / 2, dy = tip - A, R = (sweep * sweep + dy * dy) / (2 * dy);
  // crown: three blades standing in the point, the outer ones wear the colour
  const root = [cx, tip - 1.6], lift = tip - 37;
  const crown = [
    blade(root, -49, -29, (root[1] - B) / Math.cos(39 * Math.PI / 180), 18.4, 20.2),
    blade(root, -29, -9.5, 26 + lift, 23.2, 24.6 + lift * .5),
    blade(root, -9.5, 9.5, 30.2 + lift, 26.4 + lift * .6, 26.4 + lift * .6)];
  // the fan behind it: from the line that touches the sweep to the one beside the blades
  const fanY = OUT + 10.9, down = A + R - fanY, dist = Math.hypot(sweep, down), th = Math.asin(R / dist) - Math.atan2(down, sweep);
  const first = th * 180 / Math.PI, step = (32.7 - first) / rays, reach = Math.sqrt(dist * dist - R * R);
  const fan = [...Array(rays)].map((_, i) => 10.9 / tanDeg(first + (i + 1) * step));
  // foot
  const y = v => H - v, footTip = A + foot * SLANT, z = (footTip - 5) / 27.4, seed = [cx, y(5)];
  const footMid = blade(seed, -14, 14, 24.4 * z, 16.6 * z, 16.6 * z), footSide = blade(seed, -46, -14, 18.8 * z, 14 * z, 17 * z);
  const footOpen = [blade(seed, -78, -46, 22 * z, 15 * z, 18 * z), blade(seed, -46, -14, 21 * z, 15 * z, 18 * z)];   // the last card of an arc
  const slope = (H - A - footSide.l[1]) / (footSide.l[0] - (cx - foot)), rise = (A - OUT) + slope * foot;
  const footFan = [1, 2].map(i => rise / tanDeg(Math.atan(slope) * 180 / Math.PI + i * 12.7));
  // where each piece lies along the bright line, from the crown to the foot
  const arc = R * Math.asin(sweep / R), c1 = arc + cx - sweep - CORNER, quarter = SCOOP * Math.PI / 2;
  const half = cy - SIDE - CORNER, leg = Math.hypot(SIDE_IN - A, SIDE), mid = c1 + quarter + half + leg, c2 = mid + leg + half;
  const length = c2 + quarter + cx - foot - CORNER;
  const at = { top: [14, c1 - 2], c1: [c1 - 2, c1 + quarter], side: [c1 + 24, c2 + 14], point: [mid - 14, mid + 13],
    c2: [c2 - 2, c2 + quarter], base: [c2 + 31, length], foot: [length - 14, length + 36] };
  return { W, H, cx, cy, R, tip, sweep, foot, straight, root, crown, fanY, reach, th, fan, y, footTip, footMid, footSide, footOpen, rise, footFan, at, length, end: length + 36 };
}
const GEO = { upright: frameGeometry(FRAMES.upright), wide: frameGeometry(FRAMES.wide) };

const CORNER_BLADES = (() => {
  const v = A + SCOOP * Math.SQRT1_2, q = [v, v], swap = p => [p[1], p[0]];
  const mid = blade(q, -14.5, 14.5, (v - OUT - 2) * Math.SQRT2, 18.4, 18.4, -135);
  const s0 = { o: q, l: [B, v - .9], t: [A + .7, 24.6] };
  s0.r = lerpPt(q, mid.l, .98);
  return { q, mid, s0, s1: { o: q, l: swap(s0.r), t: swap(s0.t), r: swap(s0.l) } };
})();

const piece = (name, range, body) => `<g class="fr-${name}" data-at="${range.map(n2).join(' ')}">${body}</g>`;
const runLine = (name, range, d, w, c) =>
  `<path class="fr-run fr-${name}" data-at="${range.map(n2).join(' ')}" pathLength="1" d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-miterlimit="12"/>`;
const mirror = (W, s) => s + `<g transform="translate(${W} 0) scale(-1 1)">${s}</g>`;
const toFoot = (H, s) => `<g transform="translate(0 ${H}) scale(1 -1)">${s}</g>`;

// the crown's own part of the dark: the fan in the sweep. Shared with Spotlight.
function crownFan(g, id) {
  const lead = (A - OUT) / SLANT, gap = g.fan[g.fan.length - 1], { cx, sweep, R } = g;
  const touch = [cx - g.reach * Math.cos(g.th), g.fanY - g.reach * Math.sin(g.th)];
  return fill(`M${n2(cx - sweep)} ${OUT}H${n2(cx - gap)}L${cx} ${g.fanY}V${g.tip}A${n2(R)} ${n2(R)} 0 0 0 ${n2(cx - sweep)} ${A}H${n2(cx - sweep + lead)}Z`, INK.facetDark)
    + stroke(poly([touch, [cx, g.fanY]]) + g.fan.slice(0, -1).map(x => poly([[cx - x, OUT], [cx, g.fanY]])).join(''), .9, INK.dark)
    + `<g clip-path="url(#${id}in)">${stroke(poly([[cx - sweep - 4, OUT - 4 * SLANT], [cx - sweep + lead + 1, A + SLANT]]), 1.5, INK.dark)}</g>`;
}

function frameDefs(g, id) {
  const { W, H, cy } = g, bend = k => poly([[A, cy - k * (SIDE + 7)], [A, cy - k * SIDE], [SIDE_IN, cy]]);
  return `<defs><linearGradient id="${id}rail" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="${H}">${RAIL.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join('')}</linearGradient>`
    + `<clipPath id="${id}in"><path d="M0 ${OUT - .75}H${W}V${H - OUT - .75}H0Z"/></clipPath>`
    + `<mask id="${id}cross" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}"><path d="M0 0H${W}V${H}H0Z" fill="#fff"/><path d="${bend(1) + bend(-1)}" fill="none" stroke="#000" stroke-width="2.45" stroke-miterlimit="12"/></mask></defs>`;
}

function frameUnder(g, id) {
  const { W, H, cx, cy, y, at } = g, drop = SIDE * (SIDE_IN - OUT) / (SIDE_IN - A), yc = SIDE * (1 - (B - A) / (SIDE_IN - A));
  const gap = g.fan[g.fan.length - 1], footGap = g.footFan[1], hub = [cx, y(OUT + g.rise)], wide = g.foot + (A - OUT) / SLANT;
  const outer = `M${cx} ${n2(g.fanY)}L${n2(cx - gap)} ${OUT}H${OUT}V${n2(cy - drop)}L${A} ${cy - SIDE}V${cy + SIDE}L${OUT} ${n2(cy + drop)}V${H - OUT}H${n2(cx - footGap)}L${cx} ${n2(hub[1])}`;
  return mirror(W, crownFan(g, id)
    + piece('foot', at.foot, fill(`M${cx} ${n2(y(g.footTip))}L${n2(cx - wide)} ${y(OUT)}H${n2(cx - footGap)}L${cx} ${n2(hub[1])}Z`, INK.facetDark)
      + stroke(poly([[cx - g.foot, y(A)], hub]) + poly([[cx - g.footFan[0], y(OUT)], hub]), .9, INK.dark))
    + `<g mask="url(#${id}cross)">${runLine('outer', [0, g.length], outer, 1.5, INK.dark)}</g>`
    + piece('point', at.point, fill(poly([[B, cy - yc], [SIDE_IN, cy], [B, cy + yc], [SIDE_OUT, cy]], 1), INK.facetDark)));
}

// The foot on the last card of an arc: open like the crown and in its colours, so the card ends the way it began.
function openFoot(g, colour) {
  const wash = washOf(colour), hot = shineAt(colour, 1);
  return g.footOpen.map((k, i) => `<g class="fr-blade at-foot" data-fold="${[62, 30][i]}" style="transform-origin:${pt(k.o).replace(' ', 'px ')}px">${facet(k, wash)
    + fineLine(poly([k.o, k.t])) + edge(poly([k.o, k.l, k.t, k.r, k.o]), hot)}</g>`).join('');
}

function frameColour(g, colour, id, last = false) {
  const { W, H, cx, cy, y, at, straight, root, crown } = g, { q, s0, s1 } = CORNER_BLADES;
  const hot = shineAt(colour, 1), wash = washOf(colour), line = d => edge(d, colour), yc = SIDE * (1 - (B - A) / (SIDE_IN - A));
  // the top line swells from the corner to the crown
  const N = 24, end = crown[0].t[0], xAt = t => straight + (end - straight) * t, half = t => (1.15 + .6 * smooth(Math.min(1, t / .82))) / 2;
  const up = [...Array(N + 1)].map((_, i) => [xAt(i / N), B - half(i / N)]), back = [...Array(N + 1)].map((_, i) => [xAt(1 - i / N), B + half(1 - i / N)]);
  const top = fill(poly([...up, [end + 4, B - half(1)], [end + 4, B + half(1)], ...back], 1), `url(#${id}top)`);
  const corner = facet(s0) + facet(s1) + fineLine(poly([s0.o, s0.t]) + poly([s1.o, s1.t]))
    + line(poly([[B, Math.max(straight, s0.l[1] + 1.5)], s0.l, s0.t, s0.r]) + poly([s0.l, q]) + poly([[Math.max(straight, s1.r[0] + 1.5), B], s1.r, s1.t, s1.l]) + poly([s1.r, q]));
  const blades = crown.slice(0, 2).map((k, i) => `<g class="fr-blade" data-fold="${[39, 19.25][i]}" style="transform-origin:${n2(cx)}px ${n2(root[1])}px">${facet(k, wash) + fineLine(poly([k.o, k.t]))
    + (i ? edge(poly([k.l, k.t, k.r]), hot) + edge(poly([root, k.l]), INK.bright) : edge(poly([root, k.l, k.t, k.r]), hot))}</g>`).join('');
  return `<defs><linearGradient id="${id}top" gradientUnits="userSpaceOnUse" x1="${n2(straight)}" y1="0" x2="${n2(end)}" y2="0">${[...Array(N + 1)].map((_, i) => `<stop offset="${n2(i / N)}" stop-color="${shineAt(colour, i / N)}"/>`).join('')}</linearGradient></defs>`
    + mirror(W, `<g class="fr-top" data-at="${at.top.map(n2).join(' ')}" style="transform-origin:${n2(end)}px 0">${top}</g>`
      + piece('corner', at.c1, corner) + piece('corner', at.c2, toFoot(H, corner))
      + runLine('side', at.side, `M${B} ${n2(straight)}V${n2(cy - yc)}L${SIDE_OUT} ${cy}L${B} ${n2(cy + yc)}V${n2(H - straight)}`, 1.15, colour)
      + runLine('base', at.base, `M${n2(straight)} ${y(B)}H${n2(cx - g.foot + (B - A) / SLANT + 3)}L${pt(g.footSide.l)}`, 1.15, colour)
      + piece('foot', at.foot, last ? openFoot(g, colour) : facet(g.footSide) + fineLine(poly([g.footSide.o, g.footSide.t])) + line(poly([g.footSide.o, g.footSide.l, g.footSide.t, g.footSide.r])))
      + blades);
}

// the crown's middle blade, in light gold on every card
function crownMiddle(g) {
  const [x, y] = g.root, k = g.crown[2], jewel = `M${x} ${n2(y - 14)}L${n2(x + 4.4)} ${n2(y - 8.4)}L${x} ${y}`;
  return facet(k) + fineLine(poly([g.root, k.t])) + edge(poly([g.root, k.l, k.t, k.r, g.root]), INK.light)
    + fill(jewel + 'Z', INK.facetLight) + fill(`M${x} ${n2(y - 14)}L${n2(x - 4.4)} ${n2(y - 8.4)}L${x} ${y}Z`, INK.facetDark) + edge(jewel + `L${n2(x - 4.4)} ${n2(y - 8.4)}Z`, INK.light);
}

// the foot's middle blade, in light gold on every card
const footMiddle = g => facet(g.footMid) + fineLine([-7, 0, 7].map(d => poly([g.footMid.o, polar(g.footMid.o, (d ? 19.4 : 23) * (g.footTip - 5) / 27.4, d)])).join(''))
  + edge(poly([g.footMid.o, g.footMid.l, g.footMid.t, g.footMid.r, g.footMid.o]), INK.light);

// the bright line over it
const footRoof = (g, c) => {
  const x = g.foot + (A - OUT) / SLANT + 4, y = n2(g.y(OUT) + 4 * SLANT);
  return stroke(`M${n2(g.cx - x)} ${y}L${g.cx} ${n2(g.y(g.footTip))}L${n2(g.cx + x)} ${y}`, 1.75, c);
};

function frameOver(g, id) {
  const { W, H, cx, cy, at } = g, { mid } = CORNER_BLADES, r = n2(g.R), gold = `url(#${id}rail)`;
  const rail = `M${cx} ${g.tip}A${r} ${r} 0 0 0 ${n2(cx - g.sweep)} ${A}H${CORNER}A${SCOOP} ${SCOOP} 0 0 1 ${A} ${CORNER}V${cy - SIDE}L${SIDE_IN} ${cy}L${A} ${cy + SIDE}V${H - CORNER}A${SCOOP} ${SCOOP} 0 0 1 ${CORNER} ${H - A}H${n2(cx - g.foot)}`;
  const corner = facet(mid) + fineLine(poly([mid.o, mid.t])) + edge(poly([mid.o, mid.l, mid.t, mid.r, mid.o]), INK.light);
  return mirror(W, piece('corner', at.c1, corner) + piece('corner', at.c2, toFoot(H, corner))
      + piece('point', at.point, fill(`M15.8 ${n2(cy - 5.4)}L18.5 ${cy}L15.8 ${n2(cy + 5.4)}L13.1 ${cy}Z`, INK.light)))
    + piece('foot', at.foot, footMiddle(g)
      + `<g clip-path="url(#${id}in)">${footRoof(g, gold)}</g>`)
    + `<g class="fr-mid" style="transform-origin:${n2(cx)}px ${n2(g.root[1])}px">${crownMiddle(g)}</g>`
    + mirror(W, runLine('rail', [0, g.length], rail, 1.75, gold)
      + RUN_LIGHTS[g === GEO.wide ? 'wide' : 'upright'].map(([len, o, w]) => `<path class="fr-light" data-len="${len}" d="${rail}" fill="none" stroke="#fff3d2" stroke-opacity="${o}" stroke-width="${w}"/>`).join(''));
}

// ---- the crown alone: Spotlight ---- 0,0 is the middle, on the bright line. The lines run out to
// `reach` on both sides; the dark and the colour keep their share of it.
const CROWN_REACH = 167.25;
function crownAlone(colour, reach, id) {
  const g = GEO.upright, dark = 150 * reach / CROWN_REACH, tint = 112 * reach / CROWN_REACH, hot = shineAt(colour, 1);
  const cut = (x0, x1, y, t, c, k, rising) => fill(`M${n2(x0)} ${n2(y - t / 2)}H${n2(rising ? x1 : x1 - k)}L${n2(rising ? x1 - k : x1)} ${n2(y + t / 2)}H${n2(x0)}Z`, c);
  const right = s => `<g transform="scale(-1 1)">${s}</g>`, both = s => s + right(s), centred = s => `<g transform="translate(${-g.cx} ${-A})">${s}</g>`;
  const blades = g.crown.slice(0, 2).map((k, i) => `<g class="fr-blade" data-fold="${[39, 19.25][i]}" style="transform-origin:${n2(g.cx)}px ${n2(g.root[1])}px">${facet(k, washOf(colour)) + fineLine(poly([k.o, k.t]))
    + (i ? edge(poly([k.l, k.t, k.r]), hot) + edge(poly([g.root, k.l]), INK.bright) : edge(poly([g.root, k.l, k.t, k.r]), hot))}</g>`).join('');
  return `<defs><linearGradient id="${id}run" gradientUnits="userSpaceOnUse" x1="14" y1="0" x2="${n2(tint)}" y2="0"><stop offset="0" stop-color="${hot}"/><stop offset="1" stop-color="${colour}"/></linearGradient>`
    + `<clipPath id="${id}in"><path d="M0 ${OUT - .75}H${g.W}V${g.H}H0Z"/></clipPath></defs>`
    + centred(mirror(g.W, crownFan(g, id)))
    + both(stroke(`M0 5L-16.98 -5.9H${n2(9 - dark)}`, 1.5, INK.dark) + right(cut(dark - 9.1, dark, -5.9, 1.5, INK.dark, 9, true)))
    + `<g class="cr-tint">${both(right(cut(10, tint, 6.6, 1.25, `url(#${id}run)`, 9)))}</g>`
    + centred(mirror(g.W, blades) + `<g class="fr-mid" style="transform-origin:${n2(g.cx)}px ${n2(g.root[1])}px">${crownMiddle(g)}</g>`)
    + stroke(`M${n2(13.25 - reach)} 0H-70A${n2(g.R)} ${n2(g.R)} 0 0 1 0 25A${n2(g.R)} ${n2(g.R)} 0 0 1 70 0H${n2(reach - 13.25)}`, 1.75, INK.bright)
    + both(fill(`M${n2(reach - 13.35)} -.875H${n2(reach - 12)}L${n2(reach)} 0L${n2(reach - 12)} .875H${n2(reach - 13.35)}Z`, INK.bright));
}

// The open foot alone: Spotlight on the last card of an arc. 0,0 is the middle of the edge it stands on.
function footAlone(colour) {
  const g = GEO.upright;
  return `<g transform="translate(${-g.cx} ${-g.footMid.o[1]})">${mirror(g.W, openFoot(g, colour))}${footMiddle(g)}${footRoof(g, INK.bright)}</g>`;
}

// ---- the two lines beside a category's name ---- from x outwards, `length` long, y is the name's middle
const besideName = (x, y, length, colour) =>
  stroke(`M${n2(x)} ${n2(y - 1.5)}H${n2(x - length)}`, 1, colour)
  + stroke(`M${n2(x)} ${n2(y + 1.7)}H${n2(x - length * .6)}L${n2(x - length * .6 - 3.2 / SLANT)} ${n2(y - 1.5)}`, .8, colour);
const nameLines = (cx, y, halfName, colour, gap = 15, length = 50) => {
  const one = besideName(-halfName - gap, 0, length, colour);
  return `<g transform="translate(${n2(cx)} ${n2(y)})">${one}<g transform="scale(-1 1)">${one}</g></g>`;
};

// ---- the divider under the title ---- cols: the deck's colour, or Custom's from left to right
const gradientStops = cols => cols.map((c, i) => `<stop offset="${n2(i / (cols.length - 1))}" stop-color="${c}"/>`).join('');
function dividerSvg(cols) {
  const c = cols.length > 1 ? 'url(#dvTint)' : cols[0], w = 167.25, darkEnd = 120, tintEnd = 78, cut = 2.4, y1 = 6, y2 = 12;
  const k = y1 / SLANT, x = 48, xi = x - k / 2, xo = x + k / 2, u = y2 / 36, off = 10 * u, side = y2 + off, H = y2 + 2;
  const four = f => [[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, b]) => f((px, py) => `${n2(px * a)} ${n2(py * b)}`, a * b)).join('');
  const end = (P, xe, y, t, ink) => fill(`M${P(xe - cut * t - .3, y - t / 2)}L${P(xe - cut * t, y - t / 2)}L${P(xe, y + t / 2)}L${P(xe - cut * t - .3, y + t / 2)}Z`, ink);
  const th = Math.atan(SLANT), ya = 6, r = (y2 - ya) / (1 - Math.cos(th)), xb = x + 3 / SLANT, xa = xb - r * Math.sin(th);
  const dark = four((P, s) => stroke(`M${P(off, y2)}L${P(xa, y2)}A${n2(r)} ${n2(r)} 0 0 ${s > 0 ? 0 : 1} ${P(xb, ya)}L${P(xo, y1)}L${P(darkEnd - cut * 1.4, y1)}`, 1.4, INK.dark) + end(P, darkEnd, y1, 1.4, INK.dark));
  const tint = four(P => stroke(`M${P(xi + 1, y1 + SLANT)}L${P(xo - 1, y2 - SLANT)}`, 2.05, INK.ground)
    + stroke(`M${P(side - y1, y1)}L${P(xi, y1)}L${P(xo, y2)}L${P(tintEnd - cut * 1.25, y2)}`, 1.25, c) + end(P, tintEnd, y2, 1.25, c));
  const arm = s => fill(`M${n2(s * (side - 1))} -.8H${s * (w - 12)}L${s * w} 0L${s * (w - 12)} .8H${n2(s * (side - 1))}Z`, INK.bright);
  const dia = (px, q) => `M${n2(px - q)} 0L${n2(px)} ${n2(-q)}L${n2(px + q)} 0L${n2(px)} ${n2(q)}Z`, two = dia(-off, y2) + dia(off, y2);
  return `<svg viewBox="${-w} ${-H} ${2 * w} ${2 * H}" aria-hidden="true">${cols.length > 1 ? `<defs><linearGradient id="dvTint" gradientUnits="userSpaceOnUse" x1="${-tintEnd}" y1="0" x2="${tintEnd}" y2="0">${gradientStops(cols)}</linearGradient></defs>` : ''}`
    + dark + tint + arm(1) + arm(-1) + fill(two, INK.ground) + fill(dia(0, 26 * u), INK.heart) + stroke(dia(0, 26 * u), 2.9, INK.ground) + stroke(two, 1.6, INK.bright) + '</svg>';
}

// ---- the counter ---- cols: one colour per card of the hand (null = not drawn yet), cur: where we are.
// The cards to come swell away from both ends of the row; the played ones shrink back into the past. A hand longer
// than ten shows the ten around the current card.
const STONES_SHOWN = 10, STONE_STEP = 9.5, TO_COME = [2, 3, 3.6], PLAYED = [0, 1, 2, 2, 3];
const stoneSize = (i, shown, played) => (played ? PLAYED[Math.min(i, PLAYED.length - 1)] : TO_COME[Math.min(i, shown - 1 - i, TO_COME.length - 1)]);
function counterSvg(total, cur, colourAt, current) {
  const shown = Math.min(total, STONES_SHOWN), first = clamp(cur - Math.floor(shown / 2), 0, total - shown);
  let body = '';
  for (let i = 0; i < shown; i++) {
    const card = first + i, x = 7 + i * STONE_STEP, h = (2.4 + stoneSize(i, shown, card < cur) * 1.15) * 1.035;
    if (card === cur) {
      body += stroke(`M${x} -10.8L${x - 5.4} 0L${x} 10.8L${x + 5.4} 0Z`, 1.2, INK.bright) + fill(`M${x} -5.4L${x + 2.7} 0L${x} 5.4L${x - 2.7} 0Z`, current);
    } else {
      body += `<path d="M${x} ${n2(-h)}L${n2(x + h / 2)} 0L${x} ${n2(h)}L${n2(x - h / 2)} 0Z" ${card < cur ? `fill="${colourAt(card)}"` : `fill="${INK.empty}" stroke="${INK.emptyLine}" stroke-width=".9"`}/>`;
    }
  }
  const w = 14 + STONE_STEP * (shown - 1);
  return `<svg viewBox="0 -13 ${w} 26" style="--w:${w}">${body}</svg>`;
}

// ---- signs ----
const icon = (body, size = 26) => `<svg viewBox="0 0 ${size} ${size}" aria-hidden="true">${body}</svg>`;
const twice = half => icon(`${half}<g transform="rotate(180 13 13)">${half}</g>`);   // the same corner, turned round the middle
const STAR_PATH = 'M12 2.2L14.38 9.32L21.89 9.39L15.85 13.85L18.11 21.01L12 16.65L5.89 21.01L8.15 13.85L2.11 9.39L9.62 9.32Z';
const SPARK_PATH = 'M0 -12L2.6 -2.6L12 0L2.6 2.6L0 12L-2.6 2.6L-12 0L-2.6 -2.6Z';
const VEE = 'M0 0V2.5L7 6.84L14 2.5V0L7 4.34Z';
const THREE_CARDS = ['M1 7.33L9.94 3.35L15.52 15.87L6.57 19.85Z', 'M7.11 3.95H16.89V17.66H7.11Z', 'M14.06 3.35L23 7.33L17.43 19.85L8.48 15.87Z'];
const SIGN = {
  menu: icon([{ x: 2.4, y: 7, c: INK.bright }, { x: 7.6, y: 13, c: INK.dark }, { x: 12.8, y: 19, c: INK.dark }].map(({ x, y, c }) => fill(`M${x} ${y - .875}H24V${y + .875}H${x + 4.2}Z`, c)).join('')),
  spotlight: twice(
    stroke('M12.6 3.35H22.65V13.4', 1.5, INK.dark) + fill('M13.6 12.4L15.12 7.98L21.52 4.48Z', INK.bright) + fill('M13.6 12.4L18.02 10.88L21.52 4.48Z', INK.dark)),
  leave: (() => {
    const c = Math.SQRT1_2, p = (a, b) => `${n2(22.65 + (-a - b) * c)} ${n2(3.35 + (a - b) * c)}`;
    const half = stroke('M14.4 2.6V11.6H23.4', 1.5, INK.dark) + fill(`M${p(0, 0)}L${p(4.2, 2.05)}L${p(9.5, 0)}Z`, INK.bright) + fill(`M${p(0, 0)}L${p(4.2, -2.05)}L${p(9.5, 0)}Z`, INK.dark);
    return twice(half);
  })(),
  star: icon(`<path class="sg-star" d="${STAR_PATH}" stroke-width="1.5" stroke-miterlimit="12"/>`, 24),
  // three cards, each one lying over the one before it; lit, a dark seam keeps them apart
  three: id => icon(`<defs>${[[1, 2], [2]].map((over, i) => `<mask id="${id}${i}" maskUnits="userSpaceOnUse" x="-6" y="-6" width="36" height="36"><path d="M-6 -6H30V30H-6Z" fill="#fff"/><path class="sg-seam" d="${over.map(j => THREE_CARDS[j]).join('')}" fill="#000"/></mask>`).join('')}</defs>`
    + THREE_CARDS.map((d, i) => `<path class="sg-card" d="${d}" stroke-width="1.5" ${i < 2 ? `mask="url(#${id}${i})"` : ''}/>`).join(''), 24),
  spark: `<svg class="spark" viewBox="-12 -12 24 24" aria-hidden="true"><path d="${SPARK_PATH}" fill="currentColor"/></svg>`,
  caret: '<svg class="caret" viewBox="0 0 11 5.41" aria-hidden="true"><path d="M0 0V2L5.5 5.41L11 2V0L5.5 3.41Z" fill="currentColor"/></svg>',
  arrow: dir => `<svg class="arrow" viewBox="0 0 6.84 14" aria-hidden="true"><path transform="${dir > 0 ? 'translate(0 14) rotate(-90)' : 'translate(6.84 0) rotate(90)'}" d="${VEE}" fill="currentColor"/></svg>`,
};
