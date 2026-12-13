// src/components/wallpaper.js
//
// The wallpaper under the home page and the hubs (.home-backdrop): one of a
// few hand-laid patterns, as Apple's are — a handful of large shapes
// overlapping at different slants, crisp-edged, smooth colour within and a
// soft shadow of their own colour for depth. A page takes the next in turn
// each visit (remembered for the session), so it changes from one visit to
// the next without ever being a jumble.
//
// Each pattern is three pages wide and runs on forever: its right edge
// carries on into its left, its foot into its head. A page shows a window
// onto it a page wide — the middle third, when it is opened — at the
// page's own width, the same scale on every page. A page reached by a
// slide (page-sweep.js) takes up the pattern where the page it slid from
// left it: the third beside the one that page showed, from the row of it
// that was at the top of the screen, so the shapes run straight on across
// the seam between the two as they pass.
//
// Drawn twice from the same shapes: in the light page's colours and in the
// dark page's (--home-wall-light, --home-wall-dark). The page wears the one
// for its theme; a hub's inverted band wears the other, laid exactly over
// where the page's lies (CategoryBand.jsx), so the shapes run on across it.
import { screenHeight } from './screen-height'

// The light and dark colours each shape is shaded in, by name
// (the ground the page's own colour, --bg, so the pages without the
// wallpaper's shapes are on the same colour as the pages with them)
const LIGHT = {
  ground: '#ffeed8',
  gold: ['#ffd66e', '#ffb648'], cream: ['#fff0bf', '#ffd98c'], coral: ['#ffb26b', '#ff8a96'],
  peach: ['#ffc49a', '#ff9f7a'], apricot: ['#ffd4b0', '#ffc095'], amber: ['#ffdf8a', '#ffab5c'], honey: ['#ffe39a', '#ffc76a'],
  shadows: ['#d9822a', '#d99a3a', '#c8603f', '#c9754a', '#cf8a2e'], shadowA: 0.28,
}
const DARK = {
  ground: '#0c162a',
  gold: ['#2a6fe0', '#1d4aa8'], cream: ['#1f3f86', '#14295c'], coral: ['#1aa7a8', '#4a3bb5'],
  peach: ['#2a4fb8', '#1a2f7a'], apricot: ['#283d8f', '#1a2b6b'], amber: ['#1d7fc2', '#16a0a0'], honey: ['#1fc9c0', '#128a92'],
  shadows: ['#020814'], shadowA: 0.55,
}

// And at Christmas (data-festive on the page, ThemeToggle.jsx), the same
// shapes in the season's colours, in the same families as before so no two
// that overlap run into one another: by day pine greens and snow, berry reds
// and gold on a cream of fresh snow; by night spruce and deep pine, crimson
// and candle gold on a winter night. The band behind the title is red.
const XMAS_LIGHT = {
  ground: '#fff8ef',
  gold: ['#5bb77a', '#2f8a50'], cream: ['#fffaf3', '#efe2d2'], coral: ['#d93a4a', '#a3203a'],
  peach: ['#ff8f80', '#e8505a'], apricot: ['#ffe6ad', '#f6c766'], amber: ['#f7c95a', '#e29a2a'], honey: ['#a3dcae', '#5fbb7c'],
  shadows: ['#7a1f26', '#2b5a3a', '#8a5a1a', '#5a2a2a', '#3a6a3a'], shadowA: 0.24,
  snow: ['#ffffff', 'rgba(150, 168, 196, 0.55)'],
}
const XMAS_DARK = {
  ground: '#11251f',
  gold: ['#24784e', '#175638'], cream: ['#1d4a40', '#13342d'], coral: ['#c8304a', '#7a1834'],
  peach: ['#9e2a3f', '#64182b'], apricot: ['#236a4a', '#144631'], amber: ['#d4952a', '#94611a'], honey: ['#31a86e', '#1d7553'],
  shadows: ['#010605'], shadowA: 0.55,
  snow: ['#e4ebf2', 'rgba(4, 14, 12, 0.45)'],
}
// and the same night in the other colour, for the hubs' bands painted the
// inverse of the page (as the light page's are painted in the dark's): berry
// red where the night is spruce, the greens and the reds traded, the gold
// as it was (not drawn while the bands are the page's own colour; to put
// them back, wear drawn(host, [XMAS_RED])[0] as --home-wall-red in paper()
// and paint the bands with it in index.css)
const XMAS_RED = {
  ground: '#2a1018',
  gold: ['#a8283f', '#741a2c'], cream: ['#4a1a26', '#33121b'], coral: ['#2f9a62', '#1b6a43'],
  peach: ['#2a7a52', '#174f35'], apricot: ['#8e2236', '#5c1424'], amber: ['#d4952a', '#94611a'], honey: ['#c8445a', '#8e2a3e'],
  shadows: ['#080102'], shadowA: 0.55,
  snow: ['#e4ebf2', 'rgba(14, 4, 6, 0.45)'],
}
// (and while the season's wallpaper is drawn ahead, unseen: see rehearse)
let rehearsing = false
const festive = () => rehearsing || (typeof document !== 'undefined' && document.documentElement.dataset.festive === 'christmas')
// the colours for a theme, as the season has them
const paletteFor = (dark) => (festive() ? (dark ? XMAS_DARK : XMAS_LIGHT) : (dark ? DARK : LIGHT))

// The pattern's units: a page is 400 across; the whole is three pages wide
// (x from -400 to 800, the middle third 0 to 400) and 1000 deep, and both
// ways it repeats.
const W = 400
const WIDE = 1200
const DEEP = 1000

// A shape of a pattern is one of:
//   { d, colour, dir }            a closed outline, drawn as it is
//   { band: [top, foot], ... }    a band right round the pattern: its two
//                                 edges each a smooth curve through the
//                                 points given (x from -400 to 800), joined
//                                 up end to start
//   { hero: true, ... }           the band behind the page's title (below)
// colour by name; dir the run of its shading, x1 y1 x2 y2.

// The first: a sheet from the top right, a disc off the upper left, a
// ribbon at a slant; a bulge from the right by the words, a mound from the
// lower left; a band across under the cards and a blob at the foot — and
// beyond them, the sheet running on to the right and over the top, a bulge
// and a disc in the third to the right, a blob and a pebble in the third to
// the left
const FIRST = [
  { d: 'M 150 -30 C 200 42, 302 30, 430 112 C 540 180, 640 150, 690 70 C 730 0, 700 -90, 610 -130 C 480 -185, 260 -170, 175 -100 C 140 -72, 135 -50, 150 -30 Z', colour: 'gold', dir: [0.2, 0, 0.8, 1] },
  { d: 'M -120 120 A 110 96 0 1 0 100 120 A 110 96 0 1 0 -120 120 Z', colour: 'cream', dir: [0.3, 0.2, 0.9, 0.9] },
  { d: 'M -370 300 C -300 240, -170 260, -140 360 C -115 450, -200 520, -300 500 C -390 482, -440 360, -370 300 Z', colour: 'gold', dir: [0.2, 0, 0.8, 1] },
  { d: 'M 550 330 A 90 84 0 1 0 730 330 A 90 84 0 1 0 550 330 Z', colour: 'honey', dir: [0.3, 0.2, 0.9, 0.9] },
  { hero: true, colour: 'coral', dir: [0, 0.3, 1, 0.6] },
  { d: 'M 430 392 C 336 410, 300 500, 356 566 C 388 600, 418 610, 460 612 C 540 612, 600 560, 590 490 C 580 420, 510 380, 430 392 Z', colour: 'peach', dir: [1, 0, 0.2, 1] },
  { d: 'M -30 560 C 62 520, 172 592, 252 700 L -260 700 C -250 640, -104 592, -30 560 Z', colour: 'apricot', dir: [0, 0, 0.7, 1] },
  { d: 'M -330 880 C -280 820, -150 830, -120 900 C -95 960, -180 1010, -260 990 C -340 970, -370 920, -330 880 Z', colour: 'peach', dir: [1, 0, 0.2, 1] },
  { band: [
    [[-400, 700], [-260, 650], [-120, 672], [-30, 664], [92, 640], [202, 672], [322, 652], [430, 626], [560, 640], [690, 690]],
    [[-400, 805], [-250, 770], [-120, 795], [-30, 782], [62, 752], [222, 742], [322, 728], [430, 702], [560, 730], [690, 800]],
  ], colour: 'amber', dir: [0, 0.4, 1, 0.6] },
  { d: 'M 232 830 C 252 742, 332 702, 430 716 C 520 728, 600 790, 600 860 C 600 930, 520 960, 420 950 C 320 940, 225 900, 232 830 Z', colour: 'apricot', dir: [0.1, 0, 0.9, 1] },
]

// The third: two ribbons crossing the page at gentle slants with a disc
// between them, a sheet from the top left, and blobs low on either side —
// and beyond them, the sheet running on to the left and over the top, a
// pebble high and a blob low in the third to the right, a disc in the
// third to the left
const THIRD = [
  { d: 'M 260 -30 C 230 30, 120 70, -30 60 C -150 52, -260 20, -300 -50 C -330 -110, -260 -170, -130 -170 C 20 -170, 290 -140, 290 -90 C 290 -65, 275 -55, 260 -30 Z', colour: 'cream', dir: [0, 0, 0.9, 1] },
  { d: 'M 520 120 C 580 60, 720 70, 760 150 C 795 225, 730 300, 640 290 C 550 280, 460 180, 520 120 Z', colour: 'apricot', dir: [0, 0, 0.9, 1] },
  { d: 'M -330 330 A 80 76 0 1 0 -170 330 A 80 76 0 1 0 -330 330 Z', colour: 'honey', dir: [0.2, 0.1, 0.9, 1] },
  { hero: true, colour: 'coral', dir: [0, 0.3, 1, 0.7] },
  { d: 'M 250 430 A 96 90 0 1 0 442 430 A 96 90 0 1 0 250 430 Z', colour: 'gold', dir: [0.2, 0.1, 0.9, 1] },
  { d: 'M 560 470 C 620 430, 740 450, 760 530 C 780 600, 700 650, 620 630 C 540 612, 500 510, 560 470 Z', colour: 'peach', dir: [1, 0, 0, 1] },
  { d: 'M -30 470 C 40 450, 110 500, 120 560 C 128 610, 60 640, -30 630 C -110 622, -170 580, -165 540 C -160 495, -100 490, -30 470 Z', colour: 'peach', dir: [0, 0, 1, 1] },
  { band: [
    [[-400, 650], [-250, 700], [-120, 676], [-30, 690], [100, 664], [210, 700], [330, 676], [430, 652], [560, 630], [690, 640]],
    [[-400, 760], [-250, 812], [-120, 790], [-30, 800], [60, 772], [220, 760], [320, 760], [430, 724], [560, 712], [690, 735]],
  ], colour: 'amber', dir: [0, 0.5, 1, 0.5] },
  { d: 'M 300 830 C 312 776, 370 750, 430 756 C 510 764, 560 820, 545 880 C 530 940, 450 960, 380 935 C 320 915, 292 870, 300 830 Z', colour: 'apricot', dir: [0.2, 0, 0.8, 1] },
]

// Each pattern: its shapes, turned about (the second and fourth are the
// first and third in a mirror, the middle of the page staying where it is),
// what each colour becomes in it, and which way the band behind the title
// leans (tilt, +1 rising to the right). The band lies round the whole title
// on a page opened afresh (heroPath).
// How the colours are given out. In both themes the colours fall into a few
// families — on the light page yellows and oranges, on the dark bright blues,
// deep blues and teals — and two shapes that overlap are always given
// colours of different families in both, so neither runs into the other.
// The band behind the title is coral (orange to pink; teal to indigo) and
// nothing else is, since it may lie over any of them. The mirrored patterns
// trade the bright for the deep and the one teal for the other, which keeps
// all of that true.
const SAME = (c) => c
const TRADE = { gold: 'cream', cream: 'gold', peach: 'apricot', apricot: 'peach', amber: 'honey', honey: 'amber', coral: 'coral' }
const PATTERNS = [
  { shapes: FIRST, mirror: false, colour: SAME,
    hero: { tilt: -1 } },
  { shapes: FIRST, mirror: true, colour: (c) => TRADE[c],
    hero: { tilt: 1 } },
  { shapes: THIRD, mirror: false, colour: SAME,
    hero: { tilt: 1 } },
  { shapes: THIRD, mirror: true, colour: (c) => TRADE[c],
    hero: { tilt: -1 } },
]

const fmt = (p) => p.map((v) => v.toFixed(1)).join(' ')

// A smooth curve through points (a Catmull-Rom spline as cubic Béziers),
// from the second point to the second last, as path commands after a move
// to the second
const smooth = (pts) => {
  let d = ''
  for (let i = 1; i < pts.length - 2; i += 1) {
    const [p0, p1, p2, p3] = [pts[i - 1], pts[i], pts[i + 1], pts[i + 2]]
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6]
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6]
    d += ` C ${fmt(c1)}, ${fmt(c2)}, ${fmt(p2)}`
  }
  return d
}
// One edge of a band, the pattern's points repeated a whole width each way
// so it runs on round the pattern, covering x0 to x1 with a point to spare
// each side
const edge = (pts, x0, x1) => {
  const all = []
  for (let k = Math.floor((x0 + 400) / WIDE) - 1; k <= Math.floor((x1 + 400) / WIDE) + 1; k += 1) {
    for (const [x, y] of pts) all.push([x + k * WIDE, y])
  }
  const i0 = Math.max(0, all.findIndex(([x]) => x > x0) - 3)
  const i1 = Math.min(all.length - 1, all.findIndex(([x]) => x > x1) + 2)
  return all.slice(i0, i1 + 1)
}
// A closed band between two smooth edges
const between = (top, foot) => `M ${fmt(top[1])}${smooth(top)} L ${fmt(foot[1])}${smooth(foot)} Z`
const bandPath = ([top, foot], x0, x1) => between(edge(top, x0, x1), edge(foot, x0, x1).reverse())

// The band behind the title of the page opened afresh, laid right round
// the pattern, so the pages that carry on from it carry it on too
let bands = []

// A band behind a title, for a page `unit` pattern units to the pixel with
// titles `fs` pixels high: its upper edge a long, gentle wave right round
// the pattern, crossing the title at y where the title's middle is (x = c),
// leaning there as the pattern asks, and as broad as it was when it was
// laid across each title in pixels
function heroPath(hero, band, unit, fs, x0, x1) {
  const lean = (40 * unit * hero.tilt) / 0.866
  // The whole title inside it, with room round it: how far the band's wave
  // rises and falls across the title's width, and a margin past that, is
  // the least it may clear the title by above and below; its foot may come
  // in by 6% of its breadth where its own wave does
  const swing = Math.abs(lean) * Math.sin(Math.min(Math.PI / 2, (2 * Math.PI * (band.w / 2)) / WIDE))
  const margin = swing + 26 * unit
  const T = Math.max(190 * unit, fs * 1.1 * 2.8 * unit, (band.h + 2 * margin) / 0.94)
  const slack = T * 0.94 - band.h - 2 * margin
  const top0 = band.y - band.h / 2 - margin - slack / 2
  const at = (x) => top0 - lean * Math.sin((2 * Math.PI * (x - band.c)) / WIDE)
  const top = [], foot = []
  for (let x = Math.floor(x0 / 50) * 50 - 100; x <= x1 + 100; x += 50) {
    top.push([x, at(x)])
    foot.push([x, at(x) + T * (1 + 0.06 * Math.sin((2 * Math.PI * (x + 100)) / WIDE))])
  }
  return between(top, foot.reverse())
}

// HELD STILL. A section that pins a panel to the screen while the page
// scrolls on under it (the scroll-scrubbed animations) holds the wallpaper
// still too: the panel wears the stretch of the wallpaper where it pinned,
// and the wallpaper under the rest of the page goes on from where that
// stretch ends — the scroll spent while it was held taken out of it — so
// nothing slides behind the animation, and there is no seam when it lets go.
//
// The pinned panels on a page, from its top (px): where each section starts
// and ends, and how tall its panel is
function measureHolds(host) {
  if (!host.classList.contains('wall-page')) return []
  const hr = host.getBoundingClientRect()
  const out = []
  for (const panel of host.querySelectorAll('[style*="position: sticky"]')) {
    const box = panel.parentElement
    const br = box.getBoundingClientRect()
    // (its height as the pinning counts it: less any margin it reaches up
    // over the section before, pin-ease.js)
    const ph = panel.offsetHeight + (parseFloat(getComputedStyle(panel).marginTop) || 0)
    const runway = br.height - ph
    if (runway < 10) continue
    out.push({ panel, top: br.top - hr.top, bottom: br.bottom - hr.top, h: ph, left: br.left - hr.left })
  }
  return out.sort((a, b) => a.top - b.top)
}
// The scroll held still above a point on the page (px)
const heldAbove = (holds, y) => holds.reduce((n, h) => n + (h.bottom <= y ? h.bottom - h.top - h.h : 0), 0)
// A point on the page (px) as a row of the pattern
const rowAt = (host, y) => host.__offY + (y - heldAbove(host.__holds || [], y)) * host.__unit

// The pattern behind a window onto it — x, y, w, h in pattern units — in a
// palette: the ground, then each shape in turn, as many times over as it
// takes to fill the window both ways
// The soft shadow each shape once cast on the ground (an feDropShadow). Off:
// Safari draws an SVG's filters on the page's own thread as it paints, and a
// page-tall wallpaper of shadowed shapes took a quarter to two thirds of a
// second to paint — the moment a page arrived, in the middle of its slide —
// so the switches stuck and skipped. True puts them back.
const SHADOWS = false
// At Christmas, snow settled on the shapes, as snow lies: only where a shape
// faces up, deepest on the flat of its top and thinning to nothing as the
// slope steepens, none down the sides. Drawn as the shape in white with the
// shape again over it in its own colour, twice — moved down by the depth and
// across to either side, both cut to the shape — so the white is left only
// where neither covers it: the sideways move is what clears the slopes, and
// it is more to one side than the other, as wind leaves snow lying deeper on
// one side of a thing. (No line of shade where the snow meets the colour: it
// read as a grey rule under every fall.) Much the same on every shape, a little more or less: an even fall. Chosen
// by the shape and the pattern, not at random each time, so the page and
// the glass seeing it through agree. In pattern units (a page is 400
// across).
const snowFor = (pat, k) => {
  const salt = k * 7919 + (pat.mirror ? 31 : 0) + (pat.shapes === THIRD ? 1013 : 0)
  const rand = (i) => { const v = Math.sin(salt * 12.9898 + i * 78.233) * 43758.5453; return v - Math.floor(v) }
  const deep = 2.6 + rand(2) * 1.4
  // the steepest slope it lies on, each side: the sideways move against the
  // depth (small, so it thins gently down a slope and is gone only past
  // about 55 degrees, a little sooner on one side than the other)
  const left = deep * (0.55 + rand(3) * 0.2), right = deep * (0.55 + rand(4) * 0.2)
  return [[right, deep], [-left, deep]]
}

// The snow on a disc or a blob a little lumpy along its top, as the drifts
// on the boxes are (snowcaps.js): soft mounds standing up from the shape's
// edge where the snow lies, the size of the boxes' lumps, flattening out as
// the slope steepens and the snow thins. Found along the shape's outline
// once (each lump where the pattern says, not at random each time, so the
// page and the glass seeing it through agree), as a path in the shape's own
// units to be drawn with it.
const LUMP_STEEP = 0.62           // where the lumps end: the slope's cosine
const lumpCache = new Map()
let measurer = null
function lumpsFor(pat, k, d) {
  if (typeof document === 'undefined') return ''
  const key = `${PATTERNS.indexOf(pat)}|${k}|${d.length}`
  if (lumpCache.has(key)) return lumpCache.get(key)
  if (!measurer) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
    svg.setAttribute('aria-hidden', 'true')
    svg.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden;visibility:hidden'
    measurer = document.createElementNS('http://www.w3.org/2000/svg', 'path')
    svg.appendChild(measurer)
    document.body.appendChild(svg)
  }
  measurer.setAttribute('d', d)
  const total = measurer.getTotalLength()
  const n = Math.max(40, Math.round(total / 1.5))
  const pts = []
  for (let i = 0; i < n; i += 1) { const q = measurer.getPointAtLength((i / n) * total); pts.push([q.x, q.y]) }
  // which way is out: by the outline's turning
  let area = 0
  for (let i = 0; i < n; i += 1) { const [x0, y0] = pts[i], [x1, y1] = pts[(i + 1) % n]; area += x0 * y1 - x1 * y0 }
  const turn = area > 0 ? 1 : -1
  const normals = pts.map((_, i) => {
    const [xa, ya] = pts[(i - 1 + n) % n], [xb, yb] = pts[(i + 1) % n]
    const tx = xb - xa, ty = yb - ya, l = Math.hypot(tx, ty) || 1
    return [(turn * ty) / l, (-turn * tx) / l]
  })
  // how much snow lies there: none past the steep, full on the flat
  const lie = normals.map(([, ny]) => { const c = -ny; const t = Math.max(0, Math.min(1, (c - LUMP_STEEP) / (1 - LUMP_STEEP))); return t * t * (3 - 2 * t) })
  // the lumps along the outline, by the pattern
  const salt = k * 4271 + PATTERNS.indexOf(pat) * 131
  const rand = (i) => { const v = Math.sin(salt * 12.9898 + i * 78.233) * 43758.5453; return v - Math.floor(v) }
  const mounds = []
  for (let at = 0, i = 0; at < total; i += 1) {
    mounds.push({ at, high: 0.45 + rand(i * 3) * 0.75, wide: 4 + rand(i * 3 + 1) * 6 })
    at += 9 + rand(i * 3 + 2) * 10
  }
  const rise = pts.map((_, i) => {
    const s0 = (i / n) * total
    let h = 0
    for (const m of mounds) {
      let ds = Math.abs(s0 - m.at); ds = Math.min(ds, total - ds)
      if (ds < m.wide * 3) h += m.high * Math.exp(-((ds / m.wide) ** 2))
    }
    return h * lie[i]
  })
  // each run of the outline where snow lies, as a band from just inside
  // the edge (under the snow) out to the lumps' tops
  let out = ''
  const on = (i) => lie[i] > 0.02
  let start = pts.findIndex((_, i) => !on(i))
  if (start < 0) start = 0
  for (let c = 0; c < n; c += 1) {
    const i0 = (start + c) % n
    if (!on(i0) || on((i0 - 1 + n) % n)) continue
    const run = []
    for (let m = 0; m < n && on((i0 + m) % n); m += 1) run.push((i0 + m) % n)
    if (run.length < 4) continue
    const ends = [(i0 - 1 + n) % n, (run[run.length - 1] + 1) % n]
    const idx = [ends[0], ends[0], ...run, ends[1], ends[1]]
    const top = idx.map((i) => [pts[i][0] + normals[i][0] * rise[i], pts[i][1] + normals[i][1] * rise[i]])
    const foot = idx.map((i) => { const b = Math.min(0.6, rise[i]); return [pts[i][0] - normals[i][0] * b, pts[i][1] - normals[i][1] * b] }).reverse()
    out += `M ${fmt(top[1])}${smooth(top)} L ${fmt(foot[1])}${smooth(foot)} Z `
  }
  lumpCache.set(key, out)
  return out
}

// AT CHRISTMAS THE DISCS ARE GIANT ORNAMENTS: glass baubles hung on the
// page, each shaded round, its rim darker and a window's shine high on its
// lit side; a band of decoration round it — gold on the greens, red on a
// gold ball or a white one — curving as lines round a ball do seen from a
// little above (the front halves of its circles of latitude); a ridged
// gold cap at its top, with a ring and a thread rising out of sight (behind
// every shape, so it runs on up only where nothing lies over it), and a
// little snow on the cap as on the ball. The decoration lies under the
// snow: drawn only where the snow leaves the ball showing (the shape moved
// as the snow's covers are). Each ball's the pattern's, not chosen at
// random, so the page and the glass seeing it through agree. In pattern
// units, as the shapes are.
const DISC = /^M\s*(-?[\d.]+)\s+(-?[\d.]+)\s+A\s*([\d.]+)\s+([\d.]+)\s+0\s+1\s+0\s+(-?[\d.]+)\s+(-?[\d.]+)/
const TILT = 0.31                 // the sine of the angle the balls are seen from above at
const METAL = ['#8a6420', '#f6dc8e', '#d8b052', '#7a561a']
function ornament(pat, k, s, id, palette, covers) {
  const m = DISC.exec(s.d)
  if (!m) return null
  const [x0, cy, rx, ry, x1] = [m[1], m[2], m[3], m[4], m[5]].map(Number)
  const cx = (x0 + x1) / 2
  const f = (v) => v.toFixed(2)
  // red on a gold ball or a pale one, gold on the deeper greens; and the
  // snowflakes white, but on a white ball red
  const [c0] = palette[pat.colour(s.colour)]
  const rgb = [1, 3, 5].map((i) => parseInt(c0.slice(i, i + 2), 16))
  const white = Math.min(...rgb) > 225
  const warm = (rgb[0] > 170 && rgb[1] > 110 && rgb[2] < 140) || white || 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2] > 190
  const deco = warm ? '#c8304a' : '#f0c862'
  const pale = '#fff7e6'
  const [snow] = palette.snow
  // a circle of latitude round the ball at h (-1 its top, 1 its foot) as
  // seen from a little above: the point phi round it from the left (0 its
  // left, a half turn its right, the front between), and how much of it is
  // in sight: below the middle a little less than its front half, above it
  // a little more, the rest being round the back of the ball. (All of its
  // front half drawn, the ends of a band low on the ball turned up into
  // hooks at the edge.)
  const cosT = Math.sqrt(1 - TILT * TILT), tanT = TILT / cosT
  const on = (h, phi) => { const w = Math.sqrt(1 - h * h); return [cx - rx * w * Math.cos(phi), cy + ry * (h * cosT + w * Math.sin(phi) * TILT)] }
  const seen = (h) => Math.asin(Math.max(-1, Math.min(1, (h * tanT) / Math.sqrt(1 - h * h))))
  const arc = (h, n = 72) => { const p0 = seen(h), out = []; for (let i = 0; i <= n; i += 1) out.push(on(h, p0 + ((Math.PI - 2 * p0) * i) / n)); return out }
  // a point carried on out past the ball's edge (where a band's ends meet
  // the edge, so nothing of the edge is left between them)
  const past = ([x, y]) => { const u = (x - cx) / rx, v = (y - cy) / ry, l = Math.hypot(u, v) || 1; return [cx + (u / l) * rx * 1.15, cy + (v / l) * ry * 1.15] }
  const line = (pts) => pts.map(([x, y]) => `${f(x)} ${f(y)}`).join(' L ')
  const band = (h1, h2, fill) => {
    const top = arc(h1), foot = arc(h2).reverse()
    return `<path d='M ${line([past(top[0]), ...top, past(top[top.length - 1]), past(foot[0]), ...foot, past(foot[foot.length - 1])])} Z' fill='${fill}'/>`
  }
  // how squarely a point on it faces the eye (a spot on it narrows toward the edge)
  const facing = (h, phi) => Math.sqrt(1 - h * h) * Math.sin(phi) * cosT - h * TILT
  const flake = (x, y, r) => {
    let d = ''
    for (let i = 0; i < 6; i += 1) {
      const a = (i * Math.PI) / 3, ca = Math.cos(a), sa = Math.sin(a)
      d += `M ${f(x)} ${f(y)} L ${f(x + r * ca)} ${f(y + r * sa)} `
      const bx = x + r * 0.56 * ca, by = y + r * 0.56 * sa
      for (const t of [-0.75, 0.75]) d += `M ${f(bx)} ${f(by)} L ${f(bx + r * 0.3 * Math.cos(a + t))} ${f(by + r * 0.3 * Math.sin(a + t))} `
    }
    return d
  }
  let deck = ''
  const kind = (PATTERNS.indexOf(pat) + k) % 3
  if (kind === 0) {
    // a broad band with a row of pearls along it, a fine line either side
    deck += band(-0.05, 0.17, deco) + band(-0.22, -0.185, deco) + band(0.34, 0.375, deco)
    const h = 0.06, p0 = seen(h)
    for (let i = 1; i < 12; i += 1) {
      const phi = p0 + ((Math.PI - 2 * p0) * i) / 12, [x, y] = on(h, phi), r = rx * 0.034
      deck += `<ellipse cx='${f(x)}' cy='${f(y)}' rx='${f(r * Math.max(0.2, facing(h, phi)) ** 0.8)}' ry='${f(r * 0.92)}' fill='${pale}'/>`
    }
  } else if (kind === 1) {
    // a zigzag between two fine lines, carried on to the edge
    deck += band(-0.17, -0.135, deco) + band(0.31, 0.345, deco)
    const p0 = seen(0.2), pts = []
    for (let i = 0; i <= 16; i += 1) pts.push(on(i % 2 ? 0.2 : -0.04, p0 + ((Math.PI - 2 * p0) * i) / 16))
    deck += `<path d='M ${line([past(pts[0]), ...pts, past(pts[pts.length - 1])])}' fill='none' stroke='${deco}' stroke-width='${f(ry * 0.042)}' stroke-linejoin='round' stroke-linecap='round'/>`
  } else {
    // snowflakes over it, clear of its shine, and a band low on it
    deck += band(0.5, 0.55, deco)
    let d = ''
    for (const [u, v, r] of [[-0.55, -0.02, 0.12], [-0.12, 0.22, 0.1], [0.3, -0.12, 0.14], [0.62, 0.24, 0.08], [0.06, -0.42, 0.07], [-0.42, 0.4, 0.07]]) d += flake(cx + u * rx, cy + v * ry, r * rx)
    deck += `<path d='${d}' fill='none' stroke='${white ? deco : pale}' stroke-width='${f(rx * 0.014)}' stroke-linecap='round' opacity='0.9'/>`
  }
  const defs = `<clipPath id='${id}u'>${covers.map(([dx, dy]) => `<use href='#${id}' transform='translate(${f(dx)} ${f(dy)})'/>`).join('')}</clipPath>`
    // round: lit high on one side, darker to its rim
    + `<radialGradient id='${id}o' cx='0.38' cy='0.34' r='0.74' fx='0.34' fy='0.28'><stop offset='0' stop-color='#fff' stop-opacity='0.24'/><stop offset='0.4' stop-color='#fff' stop-opacity='0'/><stop offset='0.72' stop-color='#000' stop-opacity='0'/><stop offset='1' stop-color='#000' stop-opacity='0.34'/></radialGradient>`
    + `<radialGradient id='${id}w'><stop offset='0' stop-color='#fff' stop-opacity='0.7'/><stop offset='1' stop-color='#fff' stop-opacity='0'/></radialGradient>`
    + `<linearGradient id='${id}m' x1='0' y1='0' x2='1' y2='0'>${METAL.map((c, i) => `<stop offset='${[0, 0.36, 0.62, 1][i]}' stop-color='${c}'/>`).join('')}</linearGradient>`
    + `<linearGradient id='${id}t' x1='0' y1='1' x2='0' y2='0'><stop offset='0' stop-color='${METAL[2]}' stop-opacity='0.95'/><stop offset='1' stop-color='${METAL[2]}' stop-opacity='0'/></linearGradient>`
  const sx = cx - rx * 0.36, sy = cy - ry * 0.4
  const under = `<g clip-path='url(#${id}u)'>${deck}`
    + `<use href='#${id}' fill='url(#${id}o)'/>`
    + `<ellipse cx='${f(sx)}' cy='${f(sy)}' rx='${f(rx * 0.24)}' ry='${f(ry * 0.13)}' transform='rotate(-38 ${f(sx)} ${f(sy)})' fill='url(#${id}w)'/>`
    + `<ellipse cx='${f(sx - rx * 0.06)}' cy='${f(sy - ry * 0.05)}' rx='${f(rx * 0.055)}' ry='${f(ry * 0.03)}' transform='rotate(-38 ${f(sx)} ${f(sy)})' fill='#fff' opacity='0.75'/>`
    + `</g>`
  // the cap, sat into the top of the ball, its ring behind it and the
  // thread it hangs by rising from that
  const cw = rx * 0.3, ch = ry * 0.15, foot = cy - ry + ry * 0.045, top = foot - ch
  const lr = cw * 0.2, ly = top - lr * 0.55
  let ridges = ''
  for (let i = 1; i < 6; i += 1) { const x = cx - cw / 2 + (cw * i) / 6; ridges += `M ${f(x)} ${f(top + 1.2)} L ${f(x)} ${f(foot - ry * 0.06)} ` }
  // (the thread drawn apart, behind every shape on the page: it rises out of
  // sight behind whatever lies over it, rather than across it — except over
  // a shape the ball itself lies on, where it is drawn with the ball: scene())
  const thread = `<rect x='${f(cx - 0.45)}' y='${f(ly - lr - ry * 1.7)}' width='0.9' height='${f(ry * 1.7)}' fill='url(#${id}t)'/>`
  const over = `<circle cx='${f(cx)}' cy='${f(ly)}' r='${f(lr)}' fill='none' stroke='${METAL[2]}' stroke-width='${f(cw * 0.075)}'/>`
    + `<rect x='${f(cx - cw / 2)}' y='${f(top)}' width='${f(cw)}' height='${f(ch)}' rx='1.2' fill='url(#${id}m)'/>`
    + `<path d='${ridges}' stroke='#6e4c14' stroke-opacity='0.45' stroke-width='0.7'/>`
    + `<rect x='${f(cx - cw * 0.56)}' y='${f(foot - ry * 0.055)}' width='${f(cw * 1.12)}' height='${f(ry * 0.065)}' rx='${f(ry * 0.03)}' fill='url(#${id}m)'/>`
    + `<path d='M ${f(cx - cw / 2 - 0.6)} ${f(top + 1.4)} C ${f(cx - cw * 0.45)} ${f(top - 2.2)}, ${f(cx - cw * 0.1)} ${f(top - 3)}, ${f(cx + cw * 0.05)} ${f(top - 2.4)} C ${f(cx + cw * 0.25)} ${f(top - 3.2)}, ${f(cx + cw * 0.5)} ${f(top - 1.6)}, ${f(cx + cw / 2 + 0.6)} ${f(top + 1.4)} Z' fill='${snow}'/>`
  return { defs: defs + `<g id='${id}h'>${thread}</g>`, under, over, cap: [cx, top + ch / 2] }
}

// WHERE SHAPES MEET, the snow gathers as if slid down the nearer one: where
// one shape's side comes down onto the snowy top of a shape behind it, a
// pile lies at its foot, its top running on down the side from where the
// snow still clings to it, hollowed as it comes off, and out in a long tail
// into the snow on the top. Never on a top too steep for snow to lie on,
// and never where the side is too low or rises too gently to have shed any
// (there it would sit on the shape as a lump).
//
// Found by drawing each shape's silhouette into a canvas (in pattern units,
// on a grid fixed to the pattern so every window onto it finds the same),
// finding where the nearer shape's outline touches the farther one's top,
// fitting that top as a smooth curve on the open side, and laying the drift
// on it as a curve of its own: nothing of it traced from pixels. Each drift
// is drawn just under the nearer shape, which covers its end against it.
const DRIFT_S = 0.5               // the canvas's pixels to a pattern unit
const DRIFT_H = 7                 // the deepest a drift gets, in pattern units
const DRIFT_STEEP = 0.55          // the steepest top snow drifts on (rise over run)
const SLIDE_H = 11                // the highest up a side a pile reaches, in pattern units
const SLIDE_STEEP = 1.2           // the steepest side snow clings to (rise over run)
const SLIDE_BACK = 40             // how far back into a side to look, in the canvas's pixels
let driftCanvas = null
const driftCache = new Map()

// the copies of a shape that land in a window, as scene() lays them
function copiesOf(host, s, x, y, w, h) {
  const pat = host.__pattern
  const r0 = Math.floor((y - 300) / DEEP), r1 = Math.floor((y + h + 300) / DEEP)
  const rows = []
  for (let r = r0; r <= r1; r += 1) rows.push(r * DEEP)
  const sx0 = pat.mirror ? W - (x + w) : x, sx1 = sx0 + w
  const out = []
  const put = (d, across, flip) => { for (const dy of rows) for (const dx of across) out.push({ d, dx, dy, flip }) }
  if (s.hero) bands.forEach((b) => put(heroPath(pat.hero, b, host.__unit, host.__fs, x - 20, x + w + 20), [0], false))
  else if (s.band) put(bandPath(s.band, sx0 - 20, sx1 + 20), [0], pat.mirror)
  else put(s.d, [-WIDE, 0, WIDE], pat.mirror)
  return out
}

// least squares: y = a + b t + c t² through [t, y] points
function fit2(pts) {
  let s0 = 0, s1 = 0, s2 = 0, s3 = 0, s4 = 0, y0 = 0, y1 = 0, y2 = 0
  for (const [t, y] of pts) { const t2 = t * t; s0 += 1; s1 += t; s2 += t2; s3 += t2 * t; s4 += t2 * t2; y0 += y; y1 += y * t; y2 += y * t2 }
  const det = (m) => m[0] * (m[4] * m[8] - m[5] * m[7]) - m[1] * (m[3] * m[8] - m[5] * m[6]) + m[2] * (m[3] * m[7] - m[4] * m[6])
  const A = [s0, s1, s2, s1, s2, s3, s2, s3, s4], D = det(A)
  if (Math.abs(D) < 1e-9) return null
  const a = det([y0, s1, s2, y1, s2, s3, y2, s3, s4]) / D
  const b = det([s0, y0, s2, s1, y1, s3, s2, y2, s4]) / D
  const c = det([s0, s1, y0, s1, s2, y1, s2, s3, y2]) / D
  return (t) => a + b * t + c * t * t
}

// The drifts in a window, for each shape the outline of those drawn under it
function driftsIn(host, x, y, w, h) {
  if (typeof document === 'undefined') return null
  const pat = host.__pattern
  const S = DRIFT_S
  const HP = DRIFT_H * S, LP = DRIFT_H * 8 * S       // depth and tail, px
  const M = DRIFT_H * 10 + 4
  // the canvas's window, on a grid fixed to the pattern (its top on a
  // coarser one, so a window come a little way up or down starts at the
  // same place)
  const X0 = Math.floor((x - M) / 2) * 2, Y0 = Math.floor((y - M) / 40) * 40
  const RW = Math.ceil((x + w + M - X0) * S), need = Math.ceil((y + h + M - Y0) * S)
  // Kept by all but its height: one found for a longer window does for a
  // shorter one. The season makes a page longer as it comes in (its lights,
  // its town), so those found ahead (rehearse) reach a good way further
  // down than the page did then, and are the ones used when it comes.
  const key = [PATTERNS.indexOf(pat), pat.shapes.length, X0, Y0, RW, host.__unit, host.__fs,
    bands.map((b) => [b.y, b.h, b.w, b.c].map((v) => v.toFixed(2)).join(',')).join(';')].join('|')
  const had = driftCache.get(key)
  if (had && had.RH >= need) return had.paths
  const RH = rehearsing ? need + Math.ceil(200 * S) : need
  if (RW * RH > 4e6) return null
  driftCanvas = driftCanvas || document.createElement('canvas')
  driftCanvas.width = RW; driftCanvas.height = RH
  const ctx = driftCanvas.getContext('2d', { willReadFrequently: true })
  if (!ctx) return null
  // each shape's silhouette, as coverage (0–255)
  const cover = pat.shapes.map((s) => {
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.clearRect(0, 0, RW, RH)
    ctx.fillStyle = '#000'
    for (const c of copiesOf(host, s, X0, Y0, RW / S, RH / S)) {
      ctx.setTransform(S, 0, 0, S, -X0 * S, -Y0 * S)
      if (c.flip) ctx.transform(-1, 0, 0, 1, W, 0)
      ctx.translate(c.dx, c.dy)
      ctx.fill(new Path2D(c.d))
    }
    const px = ctx.getImageData(0, 0, RW, RH).data
    const m = new Uint8Array(RW * RH)
    for (let i = 0, j = 3; i < m.length; i += 1, j += 4) m[i] = px[j]
    return m
  })
  const inside = (m, i, j) => i >= 0 && j >= 0 && i < RW && j < RH && m[j * RW + i] > 127
  // the top of a shape in column i near row j (to within a few rows), to a
  // fraction of a pixel; null if there is none there
  const topOf = (m, i, j) => {
    if (i < 0 || i >= RW) return null
    let r = Math.round(j)
    if (inside(m, i, r)) { let n = 0; while (inside(m, i, r - 1) && n < 8) { r -= 1; n += 1 } if (n >= 8) return null }
    else { let n = 0; while (!inside(m, i, r) && n < 8) { r += 1; n += 1 } if (n >= 8) return null }
    if (r < 1) return null
    return r + 1 - (m[r * RW + i] + m[(r - 1) * RW + i]) / 255
  }
  const paths = pat.shapes.map(() => '')
  // each shape's tops, column by column: the rows where it begins under sky
  const tops = cover.map((m) => {
    const out = []
    for (let i = 0; i < RW; i += 1) {
      const col = []
      for (let j = 1; j < RH; j += 1) if (inside(m, i, j) && !inside(m, i, j - 1)) col.push(j)
      out.push(col)
    }
    return out
  })
  const U = (i) => X0 + i / S, V = (j) => Y0 + j / S
  for (let F = 1; F < cover.length; F += 1) {
    for (let B = 0; B < F; B += 1) {
      const mF = cover[F], mB = cover[B]
      // follow the farther shape's tops column by column for where the
      // nearer one starts or stops sitting on them: there an edge of it
      // stands on the top, the open side away from it
      const found = []
      for (let i = 2; i < RW - 3; i += 1) {
        for (const j of tops[B][i]) {
          const k = tops[B][i + 1].find((j2) => Math.abs(j2 - j) <= 3)
          if (k === undefined) continue
          const here = inside(mF, i, j - 1), next = inside(mF, i + 1, k - 1)
          if (here === next) continue
          const at = here ? [i + 1, k, 1] : [i, j, -1]
          if (found.some(([di, dj]) => Math.abs(di - at[0]) < 12 && Math.abs(dj - at[1]) < 12)) continue
          found.push(at)
        }
      }
      for (const [i, j, s] of found) {
        // the top on the open side, followed while it is clear, snowable
        // and nothing else lies on it
        const pts = []
        let yy = j
        for (let d = 0; d <= LP + 2; d += 1) {
          const c = i + s * d
          const t = topOf(mB, c, yy)
          // (only under open sky: none under a nearer shape's bulge)
          if (t === null) break
          let under = false
          for (let r = Math.floor(t) - 1; r > Math.floor(t) - 80 && !under; r -= 2) if (inside(mF, c, r)) under = true
          if (under) break
          let blocked = false
          // (a shape drawn between the two would be painted over; one
          // drawn after covers the drift where it lies)
          for (let k = B + 1; k < F && !blocked; k += 1) if (inside(cover[k], c, Math.floor(t) - 2)) blocked = true
          if (blocked) break
          if (pts.length > 2 && Math.abs(t - pts[pts.length - 3][1]) / 3 > DRIFT_STEEP) break
          pts.push([d, t]); yy = t
        }
        if (pts.length < 10) continue
        const top = fit2(pts)
        if (!top) continue
        const run = pts[pts.length - 1][0]
        // too steep at the wall for snow to lie
        if (Math.abs(top(1) - top(0)) > DRIFT_STEEP) continue
        // the nearer shape's side going back into it: in each column its
        // outline and the farther shape's top under it (d is from the
        // meeting out onto the open top, so back into the side is d < 0)
        const side = []
        for (let k = 0; k <= SLIDE_BACK; k += 1) {
          const c = i - s * k
          const base = topOf(mB, c, top(-k)) ?? top(-k)
          let r = Math.floor(base) - 1, n = 0
          while (inside(mF, c, r) && n < 60) { r -= 1; n += 1 }
          if (n >= 60) break
          const y = n ? topOf(mF, c, r + 1) ?? r + 1 : base
          side.push({ d: -k, y, base, h: base - y })
        }
        // where up the side the snow still clings (its slope no steeper than
        // snow lies on) and stands high enough to have shed a pile, or as
        // high as a pile reaches: there the pile leaves the side
        const slopeAt = (k) => {
          const near = side.slice(Math.max(0, k - 3), k + 4).map((p) => [p.d, p.y])
          const f = near.length > 3 && fit2(near)
          return f ? (f(-k + 0.5) - f(-k - 0.5)) : Infinity
        }
        const cap = Math.min(SLIDE_H * S, run / 3)
        let k0 = -1
        for (let k = 2; k < side.length - 1; k += 1) {
          if (side[k].h >= cap || (side[k].h >= HP * 0.8 && slopeAt(k) <= SLIDE_STEEP)) { k0 = k; break }
        }
        // (the side too low to hold a pile back, or rising too gently from
        // the top to stand as a side at all: there the two edges run on
        // together, and the snow on them meets as it lies)
        if (k0 < 0 || side[k0].h < Math.min(HP * 0.8, cap)) continue
        const near = Math.ceil(HP * 1.4)
        if (k0 > near && side[near].h < HP * 0.8) continue
        // THE PILE: the snow that slid down the side, its top a curve from
        // the side (along it, so it runs on from the snow there) down onto
        // the open top (along that, so it runs out into the snow there):
        // hollowed between, as snow lies in the foot of a slope. On a steep
        // side it leaves the side at the height a pile reaches, found
        // between the columns that height falls between
        const a = side[k0 - 1], z = side[k0]
        const h0 = Math.min(z.h, cap)
        const f = z.h > a.h ? Math.max(0, Math.min(1, (h0 - a.h) / (z.h - a.h))) : 1
        const P0 = [a.d - f, (a.base + (z.base - a.base) * f) - h0]
        const m0 = Math.min(6, Math.max(0, z.h >= cap ? z.h - a.h : slopeAt(k0)))
        const L = Math.min(run - 1, Math.max(h0 * 5, k0 * 2.5), LP * 1.6)
        if (L < k0) continue
        const P3 = [L, top(L) + 0.35]         // (sunk into the snow there: no step)
        const m3 = top(L + 0.5) - top(L - 0.5)
        // the tangents' meeting, the curve's control; where it falls outside
        // the span, the curve's ends a third of the way along their tangents
        let Q = null
        if (m0 - m3 > 0.05) {
          const qd = (P3[1] - P0[1] - m3 * P3[0] + m0 * P0[0]) / (m0 - m3)
          if (qd > P0[0] && qd < P3[0]) Q = [qd, P0[1] + m0 * (qd - P0[0])]
        }
        const span = P3[0] - P0[0]
        const C1 = Q ? [P0[0] + (Q[0] - P0[0]) * 0.7, P0[1] + (Q[1] - P0[1]) * 0.7] : [P0[0] + span / 3, P0[1] + m0 * span / 3]
        const C2 = Q ? [P3[0] + (Q[0] - P3[0]) * 0.85, P3[1] + (Q[1] - P3[1]) * 0.85] : [P3[0] - span / 3, P3[1] - m3 * span / 3]
        const at = (d, y) => [U(i + 0.5 + s * d), V(y)]
        // the outline: the curve out, the open top back to the meeting, and
        // back up inside the side (which covers it) to where it began, a
        // column further in (filling the foot of a side that leans back)
        let ring = `M ${fmt(at(...P0))} C ${fmt(at(...C1))}, ${fmt(at(...C2))}, ${fmt(at(...P3))}`
        for (let d = Math.floor(L); d >= 0; d -= 2) ring += ` L ${fmt(at(d, top(d) + 0.15))}`
        for (let k = 0; k <= k0; k += 1) ring += ` L ${fmt(at(-k - 1, Math.min(side[k].base + 0.15, Math.max(side[k].y + 1.2, P0[1] + 1))))}`
        paths[F] += `${ring} Z `
      }
    }
  }
  if (driftCache.size > 24) driftCache.clear()
  driftCache.set(key, { RH, paths })
  return paths
}

// Whether a point (in a shape's own units) is inside its outline
let probe = null
const outlines = new Map()
function inside(d, x, y) {
  if (!probe) probe = document.createElement('canvas').getContext('2d')
  let path = outlines.get(d)
  if (!path) {
    path = new Path2D(d)
    if (outlines.size > 200) outlines.clear()
    outlines.set(d, path)
  }
  return probe.isPointInPath(path, x, y)
}

function scene(host, palette, x, y, w, h) {
  const pat = host.__pattern
  // the window as the unmirrored shapes see it
  const sx0 = pat.mirror ? W - (x + w) : x, sx1 = sx0 + w
  const flip = pat.mirror ? ` transform='matrix(-1 0 0 1 ${W} 0)'` : ''
  let defs = ''
  const ground = `<rect x='${(x - 2).toFixed(2)}' y='${(y - 2).toFixed(2)}' width='${(w + 4).toFixed(2)}' height='${(h + 4).toFixed(2)}' fill='${palette.ground}'/>`
  let body = ''
  // the threads the ornaments hang by, under everything: seen only where
  // nothing lies over them (ornament())
  let threads = ''
  // the shapes laid so far, for a ball to find which it lies on
  const laid = []
  const clips = new Map()
  // the rows of the pattern the window reaches (no shape reaches more than
  // a quarter of the depth past its own row)
  const r0 = Math.floor((y - 300) / DEEP), r1 = Math.floor((y + h + 300) / DEEP)
  const drifts = palette.snow ? driftsIn(host, x, y, w, h) : null
  pat.shapes.forEach((s, k) => {
    // (the snow gathered where this shape meets one drawn before it)
    if (drifts && drifts[k]) body += `<path d='${drifts[k]}' fill='${palette.snow[0]}'/>`
    const [c0, c1] = palette[pat.colour(s.colour)]
    const [x1, y1, x2, y2] = s.dir
    if (s.band || s.hero) {
      // a band right round the pattern is shaded by where on the pattern it
      // is, not by the piece of it a page draws (that started over at every
      // seam): from one of its colours to the other and back across each
      // page's width — so a page sees it change along its length, not one
      // flat stretch of a slow turn — three times round, so its ends meet
      const [a, b] = s.hero && pat.mirror === (x1 < x2) ? [c1, c0] : [c0, c1]
      defs += `<linearGradient id='g${k}' gradientUnits='userSpaceOnUse' x1='-400' y1='0' x2='-200' y2='0' spreadMethod='reflect'>`
        + `<stop offset='0' stop-color='${a}'/><stop offset='1' stop-color='${b}'/></linearGradient>`
    } else {
      defs += `<linearGradient id='g${k}' x1='${x1}' y1='${y1}' x2='${x2}' y2='${y2}'><stop offset='0' stop-color='${c0}'/><stop offset='1' stop-color='${c1}'/></linearGradient>`
    }
    if (SHADOWS) defs += `<filter id='s${k}' x='-20%' y='-20%' width='140%' height='150%'><feDropShadow dx='0' dy='${2 + (k % 2)}' stdDeviation='${4 + (k % 3)}' flood-color='${palette.shadows[k % palette.shadows.length]}' flood-opacity='${palette.shadowA}'/></filter>`
    const lay = (id, d, across, turn) => {
      defs += `<path id='${id}' d='${d}'/>`
      // (snowed: the shape with its snow on, drawn wherever the shape is)
      let href = id
      const covers = palette.snow && snowFor(pat, k)
      let bauble = null
      if (covers) {
        const [snow] = palette.snow
        const at = (dx, dy, fill) => `<use href='#${id}' fill='${fill}' transform='translate(${dx.toFixed(2)} ${dy.toFixed(2)})'/>`
        // (a disc a giant ornament)
        bauble = s.d ? ornament(pat, k, s, id, palette, covers) : null
        if (bauble) defs += bauble.defs
        defs += `<clipPath id='${id}c'><path d='${d}'/></clipPath>`
          + `<g id='${id}s'><use href='#${id}' fill='url(#g${k})'/><g clip-path='url(#${id}c)'>`
          + `<use href='#${id}' fill='${snow}'/>`
          + covers.map(([dx, dy]) => at(dx, dy, `url(#g${k})`)).join('')
          + (bauble ? bauble.under : '')
          + `</g>`
          // (lumpy along its top, a disc's or a blob's)
          + (s.d ? `<path d='${lumpsFor(pat, k, d)}' fill='${snow}'/>` : '')
          + (bauble ? bauble.over : '')
          + `</g>`
        href = `${id}s`
      }
      for (let r = r0; r <= r1; r += 1) {
        for (const dx of across) {
          if (bauble) {
            threads += `<use href='#${id}h'${turn} x='${dx}' y='${r * DEEP}'/>`
            // a ball lying over a shape drawn before it (its cap on the
            // shape): its thread over that shape too, up to the shape's edge
            const [ux, uy] = bauble.cap
            const wx = turn ? W - (ux + dx) : ux + dx, wy = uy + r * DEEP
            for (const o of laid) {
              for (let rr = r0; rr <= r1; rr += 1) {
                for (const ox of o.across) {
                  const lx = o.turn ? W - wx - ox : wx - ox
                  if (!inside(o.d, lx, wy - rr * DEEP)) continue
                  const key = `${o.id} ${ox} ${rr}`
                  if (!clips.has(key)) {
                    clips.set(key, `t${k}-${clips.size}`)
                    defs += `<clipPath id='${clips.get(key)}'><use href='#${o.id}'${o.turn} x='${ox}' y='${rr * DEEP}'/></clipPath>`
                  }
                  body += `<g clip-path='url(#${clips.get(key)})'><use href='#${id}h'${turn} x='${dx}' y='${r * DEEP}'/></g>`
                }
              }
            }
          }
          body += `<use href='#${href}'${turn} x='${dx}' y='${r * DEEP}' fill='url(#g${k})'${SHADOWS ? ` filter='url(#s${k})'` : ''}/>`
        }
      }
      laid.push({ id, d, across, turn })
    }
    if (s.hero) {
      // the titles' bands: not mirrored with the shapes, and drawn just over
      // the window, which each crosses whole
      bands.forEach((b, i) => lay(`p${k}-${i}`, heroPath(pat.hero, b, host.__unit, host.__fs, x - 20, x + w + 20), [0], ''))
    } else if (s.band) {
      lay(`p${k}`, bandPath(s.band, sx0 - 20, sx1 + 20), [0], flip)
    } else {
      // an outline near either end of the pattern shows again at the other
      lay(`p${k}`, s.d, [-WIDE, 0, WIDE], flip)
    }
  })
  return { defs, body: ground + threads + body }
}

const svgOf = (host, palette, x, y, w, h, wPx, hPx) => {
  const { defs, body } = scene(host, palette, x, y, w, h)
  return `<svg xmlns='http://www.w3.org/2000/svg' width='${Math.round(wPx)}' height='${Math.round(hPx)}' viewBox='${x.toFixed(2)} ${y.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)}' preserveAspectRatio='none'><defs>${defs}</defs>${body}</svg>`
}

// The next pattern in turn for this visit: each page load moves one on
// (remembered for the tab), so it changes every time and never repeats twice
// running; a page where storage is shut out starts somewhere at random.
let chosen = null
function nextPattern() {
  if (chosen !== null) return chosen
  let i
  try {
    const last = Number(sessionStorage.getItem('wallpaper'))
    i = Number.isInteger(last) && sessionStorage.getItem('wallpaper') !== null ? (last + 1) % PATTERNS.length : Math.floor(Math.random() * PATTERNS.length)
    sessionStorage.setItem('wallpaper', String(i))
  } catch {
    i = Math.floor(Math.random() * PATTERNS.length)
  }
  chosen = i
  return i
}

// The band across a page's title: where on the pattern its edge crosses the
// title's middle, from the page's window onto it
function ownBand(host) {
  const h1 = host.querySelector('h1')
  if (!h1) return null
  const hr = host.getBoundingClientRect(), r = h1.getBoundingClientRect()
  return {
    // the title's middle, height and width, on the pattern
    y: host.__offY + (r.top - hr.top + r.height / 2) * host.__unit,
    h: r.height * host.__unit,
    w: r.width * host.__unit,
    c: host.__x + (r.left - hr.left + r.width / 2) * host.__unit,
  }
}

// The page's wallpaper as drawn now, in both themes' colours
// Drawn in pieces where the page holds the wallpaper still: the pattern
// drawn once, for the rows the page shows, and laid down a piece at a time,
// each piece set back by the scroll held still above it.
// The last few drawings of the page's own, kept by everything they are drawn
// from: the season's drawn ahead, unseen (rehearse), is the one put on when
// it comes, rather than drawn then, in the frame the ornament bursts in
const drawings = new Map()
function drawn(host, pals) {
  if (pals) return draw(host, pals)
  const key = [PATTERNS.indexOf(host.__pattern), festive(), host.__unit, host.__fs, host.__x, host.__offY, host.offsetWidth, host.offsetHeight,
    (host.__holds || []).map((h) => [h.top, h.bottom, h.h].map((v) => v.toFixed(1)).join(',')).join(';'),
    bands.map((b) => [b.y, b.h, b.w, b.c].map((v) => v.toFixed(2)).join(',')).join(';')].join('|')
  if (drawings.has(key)) return drawings.get(key)
  const out = draw(host, [paletteFor(false), paletteFor(true)])
  drawings.set(key, out)
  if (drawings.size > 4) drawings.delete(drawings.keys().next().value)
  return out
}
function draw(host, pals) {
  const u = host.__unit, Hs = host.offsetHeight * u
  const x = host.__x, pw = host.offsetWidth * u
  const holds = host.__holds || []
  if (!holds.length) {
    return pals.map((pal) => `url("data:image/svg+xml,${encodeURIComponent(svgOf(host, pal, x, host.__offY, pw, Hs, pw, Hs))}")`)
  }
  const ends = [...holds.map((h) => h.bottom), host.offsetHeight]
  const y0 = host.__offY, rows = rowAt(host, host.offsetHeight) - y0
  return pals.map((pal) => {
    const { defs, body } = scene(host, pal, x, y0, pw, rows)
    let from = 0, laid = ''
    ends.forEach((end, i) => {
      if (end <= from) return
      const shift = heldAbove(holds, from) * u
      laid += `<clipPath id='piece${i}'><rect x='0' y='${(from * u).toFixed(2)}' width='${pw.toFixed(2)}' height='${((end - from) * u + 0.5).toFixed(2)}'/></clipPath>`
        + `<g clip-path='url(#piece${i})'><use href='#all' transform='translate(${(-x).toFixed(2)} ${(shift - y0).toFixed(2)})'/></g>`
      from = end
    })
    const svg = `<svg xmlns='http://www.w3.org/2000/svg' xmlns:xlink='http://www.w3.org/1999/xlink' width='${Math.round(pw)}' height='${Math.round(Hs)}' viewBox='0 0 ${pw.toFixed(2)} ${Hs.toFixed(2)}' preserveAspectRatio='none'><defs>${defs}<g id='all'>${body}</g></defs>${laid}</svg>`
    return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`
  })
}
// Each pinned panel wearing its stretch of the wallpaper (.wall-hold)
function holdStill(host) {
  for (const h of host.__holds || []) {
    h.panel.classList.add('wall-hold')
    h.panel.style.setProperty('--hold-size', `${host.offsetWidth}px ${host.offsetHeight}px`)
    h.panel.style.setProperty('--hold-at', `${(-h.left).toFixed(1)}px ${(-h.top).toFixed(1)}px`)
    h.panel.style.setProperty('--hold-x', `${(-h.left).toFixed(1)}px`)
    h.panel.style.setProperty('--hold-y', `${(-h.top).toFixed(1)}px`)
  }
}
// HELD STILL FROM A POINT ON. The home page holds its wallpaper still from
// the words about me down (.wall-lock-zone, Home.jsx): a layer under that
// part of the page, the height of the screen and pinned to it, wearing the
// stretch of the wallpaper where it takes hold. Until then the layer sits
// where that stretch is anyway, so there is no seam as it takes hold; after,
// the page goes on up over it. Every other page holds it for the footer
// alone: from the moment the footer starts to come up, the wallpaper stays
// and the footer slides up over it, as it does at the foot of the home page.
// The layer then lies in the page itself, its last screen and the footer's
// height on (.wall-foot-held).
function lockStill(host) {
  host.__lockTop = null
  const foot = document.querySelector('.site-footer')
  const zone = host.querySelector('.wall-lock-zone')
  const top = host.getBoundingClientRect().top
  let box, from
  if (zone) {
    box = zone
    from = zone.getBoundingClientRect().top - top
    // (or, where it names something above it — the home page's bubbles —
    // just after the last of them has gone up out of sight, a fortieth of a
    // screen on: the layer then reaches up a little into the opening screen,
    // which stands over it)
    const after = zone.dataset.lockAfter
    const last = after ? Math.max(0, ...[...host.querySelectorAll(after)].map((e) => e.getBoundingClientRect().bottom - top)) : 0
    host.__lockTop = last ? last + 0.025 * screenHeight() : from
  } else {
    // (a page with no footer, or less than a screen of itself, has nothing
    // to hold it for; one of exactly a screen — the games, the loading
    // page — holds it from the first of the scrolling)
    const at = host.offsetHeight - window.innerHeight
    let layer = host.querySelector(':scope > .wall-lock')
    if (!foot || at < -1 || host.closest('.page-ghost')) { layer?.remove(); host.classList.remove('wall-foot-held'); return }
    if (!layer) {
      layer = document.createElement('div')
      layer.className = 'wall-lock'
      layer.setAttribute('aria-hidden', 'true')
      layer.appendChild(document.createElement('i'))
      host.appendChild(layer)
    }
    host.classList.add('wall-foot-held')
    box = layer
    from = 0
    host.__lockTop = Math.max(0, at)
  }
  box.style.setProperty('--lock-in', `${(host.__lockTop - from).toFixed(1)}px`)
  box.style.setProperty('--hold-size', `${host.offsetWidth}px ${host.offsetHeight}px`)
  box.style.setProperty('--hold-at', `0px ${(-host.__lockTop).toFixed(1)}px`)
  // held right to the end: the layer reaches on under the footer below the
  // page, which goes up over it, rather than letting go as the footer came
  // (from the foot of what the layer hangs from: the home page's held part,
  // where it has one, not the page — at Christmas the page reaches 44px past
  // the held part, and the layer, falling that far short of the footer's
  // foot, was carried up with the footer for the last of the page)
  const past = foot ? Math.floor(foot.getBoundingClientRect().bottom - (zone || host).getBoundingClientRect().bottom) : 0
  box.style.setProperty('--lock-past', `${Math.max(0, past)}px`)
  if (!zone) holdBands(host, foot)
}
// THE FOOT OF THE SCREEN ON AN IPHONE. Safari there (iOS 26) does not draw
// what is pinned to the screen behind its toolbar at the foot: it shows the
// page itself there instead, scrolling on — under a pinned panel, its
// section's own wallpaper, and under the home page's held layer, the page's,
// which nothing else ever shows. So there the wallpaper is laid as the row
// the held stretch ends on (at the foot of the screen with the toolbar
// showing), drawn on down: the same all the way down, it looks still
// however far it scrolls (.wall-smear). Each its own drawing of a sliver of
// the row, repeated down; never seen anywhere else.
const SLIVER = 0.25               // px of the row, drawn a pixel tall
function smearUnder(host) {
  const S = screenHeight()
  const hr = host.getBoundingClientRect()
  const lay = (parent, y, before) => {
    let el = parent.querySelector(':scope > .wall-smear')
    if (!el) {
      el = document.createElement('div')
      el.className = 'wall-smear'
      el.setAttribute('aria-hidden', 'true')
      // (first, under the panel; it paints before what comes after it)
      if (before) parent.insertBefore(el, parent.firstChild)
      else parent.appendChild(el)
    }
    const w = parent.offsetWidth, x = parent.getBoundingClientRect().left - hr.left
    for (const dark of [false, true]) {
      const svg = wallRegion(host, x, y, w, SLIVER, w, 1, dark)
      if (svg) el.style.setProperty(dark ? '--smear-dark' : '--smear-light', `url("${svg}")`)
    }
  }
  for (const h of host.__holds || []) lay(h.panel.parentElement, h.top + S, true)
  const zone = host.querySelector('.wall-lock-zone')
  if (zone && host.__lockTop != null) lay(zone, host.__lockTop + S, false)
}
// The hubs' inverted bands paint the wallpaper again for themselves, in the
// other theme's colours, and that copy has to be held as well. Each gets a
// layer of its own like the page's: pinned to the screen from the moment
// the page's is, wearing its copy where the page holds it, cut to the band
// (.band-hold). Set back from the page's scroll by script instead, a frame
// behind the scrolling, the copy shook against the wallpaper round it.
function holdBands(host, foot) {
  const hr = host.getBoundingClientRect()
  const end = foot ? foot.getBoundingClientRect().bottom : hr.bottom
  for (const band of host.querySelectorAll('[data-inverted]')) {
    let layer = band.querySelector(':scope > .band-hold')
    if (!layer) {
      layer = document.createElement('div')
      layer.className = 'band-hold'
      layer.setAttribute('aria-hidden', 'true')
      layer.appendChild(document.createElement('i'))
      band.appendChild(layer)
    }
    const br = band.getBoundingClientRect()
    layer.style.setProperty('--band-in', `${(hr.top + host.__lockTop - br.top).toFixed(1)}px`)
    layer.style.setProperty('--band-past', `${Math.max(0, Math.floor(end - br.bottom))}px`)
    layer.style.setProperty('--band-y', `${(-host.__lockTop).toFixed(1)}px`)
  }
}
// The copy of the wallpaper a pinned panel paints for itself held with the
// rest
// as the footer comes up: set back, as it scrolls, by as far as the page has
// gone on over the held wallpaper (--locked-by, read by index.css). Only
// while the footer is coming up does it change.
function holdCopies() {
  for (const host of document.querySelectorAll('.home-backdrop.wall-foot-held')) {
    const by = `${lockedBy(host).toFixed(1)}px`
    if (host.__lockedBy === by) continue
    host.__lockedBy = by
    for (const el of host.querySelectorAll('.wall-hold')) el.style.setProperty('--locked-by', by)
  }
}
// How far the page has scrolled on over the wallpaper held still (px)
export function lockedBy(host) {
  if (host.__lockTop == null) return 0
  return Math.max(0, -host.getBoundingClientRect().top - host.__lockTop)
}
function wear(host, [light, dark]) {
  host.style.setProperty('--home-wall-light', light)
  host.style.setProperty('--home-wall-dark', dark)
  host.__wallKey = `${host.__wallSeq = (host.__wallSeq || 0) + 1}`
}

// How many of the pattern's units a pixel is: the pattern laid so that the
// screen's diagonal takes as much of it as a laptop's does — a page 400 units
// across at 1280 by 820. Fitted to the page's width alone, a phone, a third
// as wide, showed every shape a third the size. The screen's height is taken
// once, so a phone's address bar coming and going does not redraw it.
let screenH = 0
const DIAGONAL = 1280 / Math.hypot(1280, 820)
function unitFor(hw) {
  if (!screenH) screenH = window.innerHeight
  return W / Math.max(hw, DIAGONAL * Math.hypot(window.innerWidth, screenH))
}
// Where the pattern wraps round, side to side
const wrapX = (x) => ((((x + 400) % WIDE) + WIDE) % WIDE) - 400

function paper(host) {
  let drawnH = 0, drawnW = 0
  // (drawn again, words measured again, once the fonts and the pictures have
  // settled where the words fall)
  const again = () => { drawnH = 0; if (host.isConnected) host.__paint?.() }
  document.fonts?.ready.then(again)
  setTimeout(again, 1500)
  let drawnFestive = festive()
  return () => {
    const hw = host.offsetWidth || 1, hh = host.offsetHeight || 1
    const unit = unitFor(hw), Hs = hh * unit
    if (hw === drawnW && Math.abs(Hs - drawnH) < 6 && drawnFestive === festive()) return
    drawnH = Hs; drawnW = hw; drawnFestive = festive()
    host.__unit = unit
    const h1 = host.querySelector('h1')
    host.__fs = h1 ? parseFloat(getComputedStyle(h1).fontSize) || 96 : 96
    if (!host.__banded) {
      host.__banded = true
      if (host.__offY === undefined) {
        // A page opened afresh: anywhere on the pattern — any of its three
        // thirds, from any row of it — so it is not the same place each
        // time; and the band laid across its title there
        // (in the middle of a third, the page's width of it)
        host.__x = (Math.floor(Math.random() * 3) - 1) * W + (W - hw * unit) / 2
        host.__offY = Math.random() * DEEP
        const b = ownBand(host)
        bands = b ? [b] : []
      }
      // (a page come in carrying on from the one before keeps the pattern
      // as it found it, the last page's band and all)
    }
    host.__holds = measureHolds(host)
    wear(host, drawn(host))
    holdStill(host)
    lockStill(host)
    smearUnder(host)
  }
}

// A part of a page's wallpaper, drawn sharp at a given size: the box x, y,
// w, h (px, from the page's top left), for the glass of a title on it to
// see through (liquid-glass.js). Its own small drawing, not the page-sized
// one cut down, so it is crisp at any screen density.
export function wallRegion(host, x, y, w, h, wPx, hPx, dark) {
  if (!host.__pattern || host.__unit === undefined) return null
  const u = host.__unit
  const svg = svgOf(host, paletteFor(dark), host.__x + x * u, rowAt(host, y), w * u, h * u, wPx, hPx)
  return `data:image/svg+xml,${encodeURIComponent(svg)}`
}

// The snow's lumps found ahead, before the season is put on (xmas-switch.js,
// ThemeToggle.jsx): the first wallpaper drawn in its colours found them all
// at once, a quarter of a second in the middle of the ornament's burst that
// stood the show still. A shape at a time while the page is idle, or (now)
// what is left of them all at once. And with them (drifts), the drifts
// where the shapes meet: see rehearse.
let warming = null
export function warmSnow(now = false, drifts = false) {
  if (typeof document === 'undefined' || chosen === null) return
  if (!warming) {
    const pat = PATTERNS[chosen]
    warming = { pat, todo: pat.shapes.map((sh, k) => [sh, k]).filter(([sh, k]) => sh.d && snowFor(pat, k)), queued: false }
  }
  const w = warming
  const one = () => { const [sh, k] = w.todo.shift(); lumpsFor(w.pat, k, sh.d) }
  if (drifts) w.drifts = true
  if (now) { while (w.todo.length) one(); if (w.drifts) rehearse(); return }
  const idle = window.requestIdleCallback || ((fn) => setTimeout(() => fn({ timeRemaining: () => 10 }), 30))
  if (w.queued) return
  if (!w.todo.length) { if (w.drifts) idle(rehearse); return }
  const step = (dl) => {
    while (w.todo.length && dl.timeRemaining() > 2) one()
    if (w.todo.length) idle(step)
    else { w.queued = false; if (w.drifts) idle(rehearse) }
  }
  w.queued = true
  idle(step)
}
// The drifts found ahead too: each page's wallpaper drawn in the season's
// colours, unseen, as it would be put on now — the page itself, kept to be
// put on (drawn), and the slivers laid under its held stretches
// (smearUnder), thrown away once their drifts are found (driftsIn's cache). Found for the
// first time as the season went on, they were most of a seventh of a second
// in the frame the ornament bursts in, the show standing still with the
// ornament at its brightest. Once for a page at a size: again only when it
// has changed.
function rehearse() {
  if (typeof document === 'undefined' || festive()) return
  rehearsing = true
  try {
    for (const host of document.querySelectorAll('.home-backdrop')) {
      if (!host.__pattern || host.__unit === undefined || host.closest('.page-ghost')) continue
      const size = `${host.offsetWidth}|${host.offsetHeight}|${host.__lockTop}|${(host.__holds || []).length}`
      if (host.__rehearsed === size) continue
      host.__rehearsed = size
      drawn(host)
      const S = screenHeight(), hr = host.getBoundingClientRect()
      const sliver = (parent, y) => wallRegion(host, parent.getBoundingClientRect().left - hr.left, y, parent.offsetWidth, SLIVER, parent.offsetWidth, 1, false)
      for (const h of host.__holds || []) sliver(h.panel.parentElement, h.top + S)
      const zone = host.querySelector('.wall-lock-zone')
      if (zone && host.__lockTop != null) sliver(zone, host.__lockTop + S)
    }
  } finally { rehearsing = false }
}

// A stretch of the wallpaper on its own, for a floor rather than a page (the
// tank game's arena, TanksGame.jsx): the pattern this visit wears, the
// window x, y, w, h of it (in its own units, a page 400 across), drawn
// wPx by hPx — without the bands across titles, which belong to pages
export function floorPaper(dark, x, y, w, h, wPx, hPx) {
  const pat = PATTERNS[nextPattern()]
  const host = { __pattern: { ...pat, shapes: pat.shapes.filter((s) => !s.hero) }, __unit: 1, __fs: 96 }
  return `data:image/svg+xml,${encodeURIComponent(svgOf(host, paletteFor(dark), x, y, w, h, wPx, hPx))}`
}

// The same part of it as a panel of glass over it shows it (.about-panel):
// blurred as the panel's backdrop blurs it, its colour lifted as the panel
// lifts it, under the panel's wash of the page's own colour — for letters on
// the panel to take their colour from the panel rather than from the bare
// wallpaper (glass-titles.js). Drawn a blur's reach past the box on every
// side, so its edges are not blurred in from nothing.
const PANEL_BLUR = 7              // px: the panel's blur, with its lens's own
const PANEL_FILL = 0.62           // the share of the page's colour over it (--lg-fill)
export function panelRegion(host, x, y, w, h, wPx, hPx, dark) {
  if (!host.__pattern || host.__unit === undefined) return null
  const u = host.__unit
  const b = PANEL_BLUR * u, e = b * 3
  const X = host.__x + x * u, Y = rowAt(host, y), W = w * u, H = h * u
  const { defs, body } = scene(host, paletteFor(dark), X - e, Y - e, W + 2 * e, H + 2 * e)
  const bg = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim() || (dark ? '#0c162a' : '#ffeed8')
  const glass = `<filter id='panel' filterUnits='userSpaceOnUse' x='${(X - e).toFixed(2)}' y='${(Y - e).toFixed(2)}' width='${(W + 2 * e).toFixed(2)}' height='${(H + 2 * e).toFixed(2)}' color-interpolation-filters='sRGB'>`
    + `<feGaussianBlur stdDeviation='${b.toFixed(2)}'/><feColorMatrix type='saturate' values='1.6'/>`
    + `<feComponentTransfer><feFuncR type='linear' slope='1.04'/><feFuncG type='linear' slope='1.04'/><feFuncB type='linear' slope='1.04'/></feComponentTransfer></filter>`
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='${Math.round(wPx)}' height='${Math.round(hPx)}' viewBox='${X.toFixed(2)} ${Y.toFixed(2)} ${W.toFixed(2)} ${H.toFixed(2)}' preserveAspectRatio='none'><defs>${defs}${glass}</defs>`
    + `<g filter='url(#panel)'>${body}</g>`
    + `<rect x='${(X - e).toFixed(2)}' y='${(Y - e).toFixed(2)}' width='${(W + 2 * e).toFixed(2)}' height='${(H + 2 * e).toFixed(2)}' fill='${bg}' fill-opacity='${PANEL_FILL}'/></svg>`
  return `data:image/svg+xml,${encodeURIComponent(svg)}`
}

// Called as a page slides away (page-sweep.js), `way` +1 onward and -1
// back, or as the next grows over it (0): where the next page is to take
// the pattern up — the third beside this one, on the side the next comes
// in from, or this same one for a page growing over it — from the row of
// it at the top of the screen, so the two meet at the seam.
// The row of the pattern at the top of the screen, held still or not
function screenTopRow(host) {
  const y = -host.getBoundingClientRect().top
  const h = (host.__holds || []).find((k) => y >= k.top && y < k.bottom)
  // pinned: the panel at the top of the screen shows its stretch from its top
  if (h) return rowAt(host, h.top) + Math.max(0, y - (h.bottom - h.h)) * host.__unit
  // held still from a point on: the stretch where it was held
  return rowAt(host, y - lockedBy(host))
}

export function handWallOn(page, way) {
  const host = page && (page.matches('.home-backdrop') ? page : page.querySelector('.home-backdrop'))
  if (!host || !host.__pattern || host.__unit === undefined) { window.__wallNext = null; return }
  window.__wallNext = {
    offY: screenTopRow(host),
    // the stretch beside this one, a page's width over, on the side the
    // next comes in from
    x: wrapX(host.__x + way * host.offsetWidth * host.__unit),
    at: performance.now(),
  }
}

export function watchWallpapers() {
  if (typeof document === 'undefined') return
  window.addEventListener('scroll', holdCopies, { passive: true })
  const seen = new WeakSet()
  const sizes = new ResizeObserver((entries) => {
    for (const e of entries) e.target.__paint?.()
  })
  const scan = () => {
    for (const host of document.querySelectorAll('.home-backdrop')) {
      if (seen.has(host)) continue
      seen.add(host)
      // (a picture of a page sliding away keeps the drawing it was taken with)
      if (host.closest('.page-ghost')) continue
      host.__pattern = PATTERNS[nextPattern()]
      // reached by a slide: the pattern taken up where the last page left it
      const next = window.__wallNext
      if (next && performance.now() - next.at < 4000) {
        host.__offY = next.offY
        host.__x = next.x
        window.__wallNext = null
      }
      host.__paint = paper(host)
      host.__paint()
      sizes.observe(host)
    }
  }
  new MutationObserver(scan).observe(document.body, { childList: true, subtree: true })
  scan()
  // the season turned on or off: every wallpaper drawn again in its colours
  new MutationObserver(() => {
    for (const host of document.querySelectorAll('.home-backdrop')) host.__paint?.()
  }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-festive'] })
}
