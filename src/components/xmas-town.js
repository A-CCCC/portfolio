// src/components/xmas-town.js
//
// At Christmas (data-festive, ThemeToggle.jsx), a little town on a snowy
// night standing along the top of the footer, the footer its road: houses
// under thick snow on their roofs, windows lit warm (a few dark), wreaths on
// the doors, a chimney or two with smoke, a string of lights along an eave
// here and there; pine trees between them with stars on top, lamp posts
// glowing; their feet in the footer's drift (snowcaps.js). Each house, tree
// and lamp only as tall as the room over it, clear of what is on the page
// above (drawn smaller where there is less, left out where there is none),
// and none where the footer's candy canes stand. The same town every time,
// laid out from a fixed seed to fill the footer's width; drawn again as the
// page settles or changes size, and taken away when Christmas is turned off.

import { inTheWayAbove, roomIn } from './snowcaps'

const H = 124                      // the town's picture, px tall
const GROUND = 6                   // its own snow underfoot, over the footer's
const LIFT = 4                     // its foot above the footer's top edge
const festive = () => document.documentElement.dataset.festive === 'christmas'

// the same run of numbers every time
function seeded(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const WALLS = [['#7a2433', '#5c1825'], ['#25574a', '#1a4036'], ['#2c3f63', '#1f2d49'], ['#6b4630', '#4f3322'], ['#8a6a3a', '#664c27']]
const DOORS = ['#3b1a12', '#5a1622', '#173a2c', '#1e2a44']
// roofs: dark brown, rust, slate, plum (each edged a shade lighter)
const ROOFS = [['#2a1e22', '#4a3236'], ['#5a2e1c', '#8a4a26'], ['#26303e', '#3e4c60'], ['#3a1f30', '#5c3449']]
// the chimney smoke: how long a puff takes to rise and go, and how many are
// on their way at once
const SMOKE_S = 6.4
const PUFFS = 4
const SNOW = '#eef3f8', SNOW_SHADE = '#c9d6e3'
const LIGHTS = ['#ff3b4f', '#2ee06f', '#4d9cff', '#ffc233', '#ff5fcf']
const f = (v) => v.toFixed(1)

// a window, lit or not, with its panes
function pane(x, y, w, h, lit) {
  let out = ''
  if (lit) out += `<rect x="${f(x - 5)}" y="${f(y - 5)}" width="${f(w + 10)}" height="${f(h + 10)}" rx="6" fill="url(#xt-glow)"/>`
  out += `<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" rx="1.5" fill="${lit ? 'url(#xt-lit)' : '#1b2638'}"/>`
  out += `<path d="M ${f(x + w / 2)} ${f(y)} V ${f(y + h)} M ${f(x)} ${f(y + h * 0.48)} H ${f(x + w)}" stroke="rgba(40,22,14,0.55)" stroke-width="1"/>`
  // (snow on the sill)
  out += `<rect x="${f(x - 1.2)}" y="${f(y + h - 0.6)}" width="${f(w + 2.4)}" height="2.2" rx="1.1" fill="${SNOW}"/>`
  return out
}

// a house standing on the ground at x, w wide: by default a cottage of a
// storey or two; o.tall and o.pitch for its walls' height and its roof's,
// o.timber for a timbered gable with a window in it, o.door false for none
// (a wing, its door round the side)
function house(x, w, base, rand, o = {}) {
  const [wall, shade] = WALLS[Math.floor(rand() * WALLS.length)]
  const [roof, eave] = ROOFS[Math.floor(rand() * ROOFS.length)]
  const tall = o.tall ?? 30 + rand() * 24
  const top = base - tall
  const pitch = o.pitch ?? 16 + rand() * 14
  const over = 4
  const apex = top - pitch
  let high = apex - 3
  let out = ''
  // chimney, behind the roof
  const chim = rand() < 0.55
  const cx = x + w * (rand() < 0.5 ? 0.25 : 0.68)
  if (chim) {
    const cTop = apex + pitch * 0.25 - 8
    out += `<rect x="${f(cx - 4)}" y="${f(cTop)}" width="8" height="${f(top - cTop)}" fill="#3a2a26"/>`
    out += `<rect x="${f(cx - 5.5)}" y="${f(cTop - 3)}" width="11" height="5" rx="2.5" fill="${SNOW}"/>`
    // a wisp of smoke
    high = Math.min(high, cTop - 3)
    if (rand() < 0.7) {
      // (room for the puffs as they rise: index.css, .xmas-puff)
      high = Math.min(high, cTop - 40)
      // puffs rising from the chimney's mouth one after another, each
      // drifting up and off with the wind, swelling and thinning as it goes
      // (index.css, .xmas-puff); each chimney at its own point in the cycle
      const phase = rand() * SMOKE_S
      let puffs = ''
      for (let k = 0; k < PUFFS; k += 1) {
        puffs += `<circle class="xmas-puff" cx="${f(cx + 1)}" cy="${f(cTop - 6)}" r="4" style="animation-delay:${(-(phase + (k * SMOKE_S) / PUFFS)).toFixed(2)}s"/>`
      }
      out += `<g class="xmas-smoke" fill="rgba(214,222,232,0.24)">${puffs}</g>`
    }
  }
  // walls, shaded on one side
  out += `<rect x="${f(x)}" y="${f(top)}" width="${f(w)}" height="${f(tall)}" fill="${wall}"/>`
  out += `<rect x="${f(x + w * 0.72)}" y="${f(top)}" width="${f(w * 0.28)}" height="${f(tall)}" fill="${shade}" opacity="0.55"/>`
  // the roof, and the snow lying thick on it, lumpy, hanging over the eaves
  const l = x - over, r = x + w + over, mid = x + w / 2
  out += `<path d="M ${f(l)} ${f(top + 2)} L ${f(mid)} ${f(apex)} L ${f(r)} ${f(top + 2)} Z" fill="${roof}"/>`
  out += `<path d="M ${f(l)} ${f(top + 2)} L ${f(mid)} ${f(apex)} L ${f(r)} ${f(top + 2)}" fill="none" stroke="${eave}" stroke-width="2.2" stroke-linejoin="round"/>`
  // (a timbered gable: the wall carried up into the roof, crossed with
  // beams, a lit window in it)
  if (o.timber) {
    const gy = top + 2, gh = pitch * 0.62, gw = w * 0.62 * 0.5
    out += `<path d="M ${f(mid - gw)} ${f(gy)} L ${f(mid)} ${f(gy - gh)} L ${f(mid + gw)} ${f(gy)} Z" fill="${wall}"/>`
    out += `<path d="M ${f(mid - gw)} ${f(gy)} L ${f(mid)} ${f(gy - gh)} L ${f(mid + gw)} ${f(gy)} M ${f(mid - gw * 0.5)} ${f(gy)} L ${f(mid)} ${f(gy - gh * 0.5)} L ${f(mid + gw * 0.5)} ${f(gy)} M ${f(mid - gw)} ${f(gy - 0.5)} H ${f(mid + gw)}" fill="none" stroke="#2a1810" stroke-width="1.4"/>`
    out += pane(mid - 3.5, gy - gh * 0.62, 7, 7, true)
  }
  const deep = 5 + rand() * 2
  const lump = (a, b, n) => {
    let d = ''
    for (let i = 1; i <= n; i += 1) {
      const t = i / n
      const px = a[0] + (b[0] - a[0]) * t, py = a[1] + (b[1] - a[1]) * t
      d += ` Q ${f(px - (b[0] - a[0]) / n / 2)} ${f(py - (b[1] - a[1]) / n / 2 - 1.6 - rand() * 1.6)} ${f(px)} ${f(py)}`
    }
    return d
  }
  const nL = Math.max(2, Math.round((mid - l) / 12))
  const snowTop = `M ${f(l - 1)} ${f(top + 2)}` + lump([l - 1, top + 2], [mid, apex - 2], nL) + lump([mid, apex - 2], [r + 1, top + 2], nL)
  out += `<path d="${snowTop} L ${f(r + 1)} ${f(top + 2 + deep * 0.6)} Q ${f(r - 3)} ${f(top + deep + 1)} ${f(r - 6)} ${f(top + 2 + deep * 0.4)} L ${f(mid)} ${f(apex - 2 + deep)} L ${f(l + 6)} ${f(top + 2 + deep * 0.4)} Q ${f(l + 3)} ${f(top + deep + 1)} ${f(l - 1)} ${f(top + 2 + deep * 0.6)} Z" fill="${SNOW}"/>`
  // (a shadow line under the snow's lip)
  out += `<path d="M ${f(x)} ${f(top + 3.5)} H ${f(x + w)}" stroke="rgba(0,0,0,0.25)" stroke-width="1.4"/>`
  // icicles off the eave
  for (let ix = x + 4; ix < x + w - 3; ix += 5 + rand() * 6) {
    if (rand() < 0.45) out += `<path d="M ${f(ix - 1.2)} ${f(top + 3)} L ${f(ix)} ${f(top + 6 + rand() * 5)} L ${f(ix + 1.2)} ${f(top + 3)} Z" fill="#dbe8f4" opacity="0.85"/>`
  }
  // lights along the eave, now and then
  if (rand() < 0.45) {
    let k = Math.floor(rand() * LIGHTS.length)
    out += `<path d="M ${f(l + 3)} ${f(top + 4)} Q ${f(mid)} ${f(top + 9)} ${f(r - 3)} ${f(top + 4)}" fill="none" stroke="#173322" stroke-width="0.9"/>`
    const n = Math.max(3, Math.round(w / 9))
    for (let i = 1; i < n; i += 1) {
      const t = i / n, bx = l + 3 + (r - l - 6) * t, by = top + 4 + 4 * 4 * t * (1 - t) * 1.25 + 1.6
      const c = LIGHTS[k++ % LIGHTS.length]
      out += `<circle class="xmas-bulb" style="animation-duration:${(1.4 + rand() * 2).toFixed(2)}s;animation-delay:-${(rand() * 3).toFixed(2)}s" cx="${f(bx)}" cy="${f(by)}" r="1.8" fill="${c}"/>`
    }
  }
  // the door, a wreath on it half the time
  const dw = 10, dh = Math.min(17, tall * 0.42)
  const dx = o.door === false ? -1e3 : x + (w - dw) / 2 + (rand() - 0.5) * w * 0.3
  if (o.door !== false) out += `<path d="M ${f(dx)} ${f(base)} V ${f(base - dh + dw / 2)} A ${f(dw / 2)} ${f(dw / 2)} 0 0 1 ${f(dx + dw)} ${f(base - dh + dw / 2)} V ${f(base)} Z" fill="${DOORS[Math.floor(rand() * DOORS.length)]}"/>`
  if (o.door !== false) out += `<circle cx="${f(dx + dw - 2.5)}" cy="${f(base - dh * 0.45)}" r="0.8" fill="#e8c35a"/>`
  if (o.door !== false && rand() < 0.6) {
    const wy = base - dh + 6
    out += `<circle cx="${f(dx + dw / 2)}" cy="${f(wy)}" r="3.2" fill="none" stroke="#1f7a3e" stroke-width="2"/>`
    out += `<path d="M ${f(dx + dw / 2 - 1.6)} ${f(wy + 3.4)} l 1.6 -1.2 l 1.6 1.2 z" fill="#e0263d"/>`
  }
  // windows, a row or two, most lit; none where the door is
  const rows = Math.max(1, Math.min(3, Math.floor((tall - 14) / 16)))
  const across = Math.max(1, Math.floor((w - 8) / 17))
  for (let ry = 0; ry < rows; ry += 1) {
    for (let i = 0; i < across; i += 1) {
      const wx = x + (w - across * 17) / 2 + i * 17 + 4
      const wy = top + 9 + ry * 16
      if (ry === rows - 1 && wx + 9 > dx - 3 && wx < dx + dw + 3 && wy + 11 > base - dh - 2) continue
      if (wy + 11 > base - 3) continue
      out += pane(wx, wy, 9, 11, rand() < 0.78)
    }
  }
  return { svg: out, top: high, x0: x - over - 2, x1: x + w + over + 2 }
}

// a tall narrow house of three storeys, a steep roof
const townhouse = (x, w, base, rand) => house(x, w, base, rand, { tall: 52 + rand() * 12, pitch: 18 + rand() * 8 })
// a wide low chalet under a big roof, its gable timbered
const chalet = (x, w, base, rand) => house(x, w, base, rand, { tall: 26 + rand() * 6, pitch: 30 + rand() * 8, timber: true })
// a house with a lower wing off one side
function winged(x, w, base, rand) {
  const left = rand() < 0.5
  const ww = w * 0.38, mw = w - ww
  const wing = house(left ? x : x + mw, ww, base, rand, { tall: 22 + rand() * 6, pitch: 10 + rand() * 5, door: false })
  const main = house(left ? x + ww : x, mw, base, rand, { tall: 42 + rand() * 12, pitch: 18 + rand() * 8 })
  return { svg: wing.svg + main.svg, top: Math.min(wing.top, main.top), x0: Math.min(wing.x0, main.x0), x1: Math.max(wing.x1, main.x1) }
}
// a house with a slender tower at one end, a spire on it and a round window
function towered(x, w, base, rand) {
  const body = house(x, w, base, rand, { tall: 30 + rand() * 8, pitch: 16 + rand() * 6 })
  const tw = 15, tx = rand() < 0.5 ? x - tw + 4 : x + w - 4
  const tt = 62 + rand() * 10, top = base - tt, spire = 22
  const [wall, shade] = WALLS[Math.floor(rand() * WALLS.length)]
  let out = `<rect x="${f(tx)}" y="${f(top)}" width="${tw}" height="${f(tt)}" fill="${wall}"/>`
    + `<rect x="${f(tx + tw * 0.66)}" y="${f(top)}" width="${f(tw * 0.34)}" height="${f(tt)}" fill="${shade}" opacity="0.55"/>`
    + `<path d="M ${f(tx - 2.5)} ${f(top + 1)} L ${f(tx + tw / 2)} ${f(top - spire)} L ${f(tx + tw + 2.5)} ${f(top + 1)} Z" fill="#26303e"/>`
    + `<path d="M ${f(tx - 3)} ${f(top + 1.5)} Q ${f(tx + tw / 2)} ${f(top - 3.5)} ${f(tx + tw + 3)} ${f(top + 1.5)} Q ${f(tx + tw / 2)} ${f(top + 3)} ${f(tx - 3)} ${f(top + 1.5)} Z" fill="${SNOW}"/>`
    + `<circle cx="${f(tx + tw / 2)}" cy="${f(top - spire - 2)}" r="1.6" fill="#e8c35a"/>`
  out += `<circle cx="${f(tx + tw / 2)}" cy="${f(top + 11)}" r="8" fill="url(#xt-glow)"/><circle cx="${f(tx + tw / 2)}" cy="${f(top + 11)}" r="3.6" fill="url(#xt-lit)"/>`
  out += pane(tx + tw / 2 - 3, top + 22, 6, 9, rand() < 0.7)
  return { svg: out + body.svg, top: top - spire - 4, x0: Math.min(body.x0, tx - 4), x1: Math.max(body.x1, tx + tw + 4) }
}
// a deer in the snow, head up
function deer(x, base, rand) {
  const s = rand() < 0.5 ? 1 : -1, c = '#a8774c', b = '#e9d2b4'
  const at = (dx, dy) => `${f(x + s * dx)} ${f(base + dy)}`
  const svg = `<g stroke="${c}" stroke-width="1.4" stroke-linecap="round" fill="none">`
    + `<path d="M ${at(-5, -8)} L ${at(-6, 0)} M ${at(-2.5, -8)} L ${at(-2, 0)} M ${at(3.5, -8)} L ${at(3, 0)} M ${at(5.5, -8)} L ${at(6.5, 0)}"/>`
    + `<path d="M ${at(7, -17)} L ${at(5.5, -20.5)} M ${at(5.9, -19)} L ${at(4, -19.6)} M ${at(8.4, -17)} L ${at(9.6, -20.6)} M ${at(9.2, -19)} L ${at(11, -19.4)}" stroke-width="1"/></g>`
    + `<path d="M ${at(-7, -11)} Q ${at(-7, -14)} ${at(-3, -14)} L ${at(4, -14)} Q ${at(6, -14)} ${at(6.5, -16)} L ${at(7, -17)} Q ${at(9.5, -17.5)} ${at(10.5, -15.5)} L ${at(8, -14.5)} Q ${at(7.5, -11)} ${at(5, -9)} Q ${at(0, -7)} ${at(-5, -8)} Q ${at(-7.5, -8.5)} ${at(-7, -11)} Z" fill="${c}"/>`
    + `<ellipse cx="${f(x - s * 6.6)}" cy="${f(base - 11.6)}" rx="1.2" ry="1.4" fill="${b}"/>`
  return { svg, top: base - 22, x0: x - 12, x1: x + 12 }
}
// a sled with a little tree on it
function sled(x, base) {
  const svg = `<path d="M ${f(x - 11)} ${f(base - 1)} H ${f(x + 9)} Q ${f(x + 13)} ${f(base - 1)} ${f(x + 12)} ${f(base - 4)}" fill="none" stroke="#c9a24a" stroke-width="1.4" stroke-linecap="round"/>`
    + `<path d="M ${f(x - 7)} ${f(base - 1)} V ${f(base - 4)} M ${f(x + 5)} ${f(base - 1)} V ${f(base - 4)}" stroke="#c9a24a" stroke-width="1.2"/>`
    + `<rect x="${f(x - 10)}" y="${f(base - 6)}" width="19" height="2.6" rx="1" fill="#8a2a22"/>`
    + `<path d="M ${f(x - 6)} ${f(base - 6)} L ${f(x - 1)} ${f(base - 17)} L ${f(x + 4)} ${f(base - 6)} Z" fill="#1d6b42"/>`
    + `<path d="M ${f(x - 4)} ${f(base - 9)} Q ${f(x - 1)} ${f(base - 11)} ${f(x + 2)} ${f(base - 9)}" stroke="${SNOW}" stroke-width="1.4" fill="none" stroke-linecap="round"/>`
  return { svg, top: base - 18, x0: x - 13, x1: x + 14 }
}

// a pine tree on the ground at x, snow on its boughs, a star on top
function tree(x, base, rand, back = false) {
  const tall = back ? 56 + rand() * 30 : 34 + rand() * 26, wide = tall * (back ? 0.5 : 0.62)
  let out = `<rect x="${f(x - 2)}" y="${f(base - 6)}" width="4" height="6" fill="#3a2618"/>`
  const tiers = 3
  for (let i = 0; i < tiers; i += 1) {
    const t0 = base - 4 - (tall - 4) * (i / tiers) , tw = wide * (1 - i * 0.24) / 2
    const ty = base - 4 - (tall - 4) * ((i + 1.35) / tiers)
    out += `<path d="M ${f(x - tw)} ${f(t0)} Q ${f(x)} ${f(t0 + 3)} ${f(x + tw)} ${f(t0)} L ${f(x)} ${f(Math.max(ty, base - tall))} Z" fill="${back ? (i % 2 ? '#174a34' : '#123f2c') : (i % 2 ? '#1d6b42' : '#18593a')}"/>`
    // (snow along the tier's lower edge)
    out += `<path d="M ${f(x - tw)} ${f(t0)} Q ${f(x - tw / 2)} ${f(t0 - 3)} ${f(x)} ${f(t0 - 1.5)} Q ${f(x + tw / 2)} ${f(t0 - 3.5)} ${f(x + tw)} ${f(t0)} Q ${f(x)} ${f(t0 + 2.2)} ${f(x - tw)} ${f(t0)} Z" fill="${SNOW}" opacity="0.92"/>`
  }
  // (the trees behind: no baubles, no star, darker)
  if (back) return { svg: out, top: base - tall - 1, x0: x - wide / 2 - 2, x1: x + wide / 2 + 2 }
  // a few baubles
  for (let i = 0; i < 4; i += 1) {
    const by = base - 8 - rand() * (tall - 18), spread = (base - by) / tall * wide * 0.38
    out += `<circle cx="${f(x + (rand() - 0.5) * 2 * spread)}" cy="${f(by)}" r="1.5" fill="${LIGHTS[Math.floor(rand() * LIGHTS.length)]}"/>`
  }
  const sy = base - tall - 1
  out += `<circle cx="${f(x)}" cy="${f(sy)}" r="6" fill="url(#xt-glow)"/>`
  const star = `<path d="M ${f(x)} ${f(sy - 4)} L ${f(x + 1.2)} ${f(sy - 1.2)} L ${f(x + 4)} ${f(sy - 1.2)} L ${f(x + 1.8)} ${f(sy + 0.6)} L ${f(x + 2.6)} ${f(sy + 3.6)} L ${f(x)} ${f(sy + 1.8)} L ${f(x - 2.6)} ${f(sy + 3.6)} L ${f(x - 1.8)} ${f(sy + 0.6)} L ${f(x - 4)} ${f(sy - 1.2)} L ${f(x - 1.2)} ${f(sy - 1.2)} Z" fill="#ffd34d"/>`
  return { svg: out + star, top: sy - 6, x0: x - wide / 2 - 2, x1: x + wide / 2 + 2 }
}

// a lamp post glowing
function lamp(x, base) {
  const svg = `<circle cx="${f(x)}" cy="${f(base - 40)}" r="16" fill="url(#xt-glow)"/>`
    + `<rect x="${f(x - 1.2)}" y="${f(base - 38)}" width="2.4" height="38" fill="#1c1c22"/>`
    + `<rect x="${f(x - 3)}" y="${f(base - 3)}" width="6" height="3" fill="#1c1c22"/>`
    + `<path d="M ${f(x - 4)} ${f(base - 38)} L ${f(x + 4)} ${f(base - 38)} L ${f(x + 3)} ${f(base - 46)} L ${f(x - 3)} ${f(base - 46)} Z" fill="#ffe39a"/>`
    + `<path d="M ${f(x - 5)} ${f(base - 46)} L ${f(x)} ${f(base - 50)} L ${f(x + 5)} ${f(base - 46)} Z" fill="#1c1c22"/>`
    + `<ellipse cx="${f(x)}" cy="${f(base - 50.5)}" rx="4" ry="1.8" fill="${SNOW}"/>`
  return { svg, top: base - 56, x0: x - 16, x1: x + 16 }
}

// The town for a footer w px across: each thing in it only as tall as the
// room over it (room(x0, x1), px above the footer's top), none in keep
// (the stretches where the canes stand)
function town(w, room, keep) {
  const rand = seeded(1225)
  const base = H - GROUND + 2
  const things = [], behind = []
  // along the width: houses of every kind, a tree or a lamp between now
  // and then, a deer or a sled in the snow (never two lamps running, nor
  // three trees, nor the same kind of house twice running; one tower)
  let x = 6 + rand() * 10
  let was = '', kind = '', tower = false
  // (stepping past where a cane stands rather than putting anything there)
  const clear = (a, b) => { for (const [k0, k1] of keep) if (b > k0 && a < k1) return k1 + 6; return 0 }
  while (x < w - 20) {
    const past = clear(x, x + 30)
    if (past) { x = past; continue }
    let pick = rand()
    if ((was === 'lamp' && pick >= 0.84 && pick < 0.92) || (was === 'trees' && pick >= 0.6 && pick < 0.84) || (was === 'small' && pick >= 0.92)) pick = 0
    was = pick < 0.6 ? '' : pick < 0.84 ? (was === 'tree' ? 'trees' : 'tree') : pick < 0.92 ? 'lamp' : 'small'
    if (pick < 0.6) {
      const kinds = ['cottage', 'cottage', 'townhouse', 'chalet', 'winged', tower ? 'winged' : 'towered'].filter((k) => k !== kind)
      kind = kinds[Math.floor(rand() * kinds.length)]
      // (the tower somewhere about the middle, if it has not come up)
      if (!tower && x > w * 0.42) kind = 'towered'
      let hw = { cottage: 44 + rand() * 22, townhouse: 30 + rand() * 10, chalet: 70 + rand() * 20, winged: 70 + rand() * 18, towered: 50 + rand() * 12 }[kind]
      // (near the end, whatever still fits: a narrow house, or nothing)
      if (x + hw + (kind === 'towered' ? 11 : 0) > w - 4) { kind = 'townhouse'; hw = 30 }
      if (x + hw > w - 4) break
      const over = clear(x, x + hw + (kind === 'towered' ? 11 : 0))
      if (over) { x = over; kind = ''; continue }
      const make = { cottage: house, townhouse, chalet, winged, towered }[kind]
      if (kind === 'towered') tower = true
      things.push(make(x + (kind === 'towered' ? 11 : 0), hw, base, rand))
      x += hw + (kind === 'towered' ? 11 : 0) + 8 + rand() * 14
      // (a tall pine behind, now and then, between this house and the next)
      if (rand() < 0.45) behind.push(tree(x - 4 - rand() * 8, base - 1, rand, true))
    } else if (pick < 0.84) {
      things.push(tree(x + 14, base, rand))
      x += 30 + rand() * 10
    } else if (pick < 0.92) {
      things.push(lamp(x + 8, base))
      x += 22 + rand() * 10
    } else {
      things.push(rand() < 0.6 ? deer(x + 12, base, rand) : sled(x + 13, base))
      x += 28 + rand() * 8
    }
  }
  let front = ''
  for (const t of [...behind, ...things]) {
    if (keep.some(([a, b]) => t.x1 > a && t.x0 < b)) continue
    // (how high it reaches over the footer's top, and the room there)
    const reach = H - t.top + LIFT
    const k = Math.min(1, (room(t.x0, t.x1) - 8) / reach)
    if (k < 0.55) continue
    const mid = (t.x0 + t.x1) / 2
    front += k < 1 ? `<g transform="translate(${f(mid)} ${f(base)}) scale(${k.toFixed(3)}) translate(${f(-mid)} ${f(-base)})">${t.svg}</g>` : t.svg
  }
  // the snow underfoot, a little lumpy, running into the footer's
  let ground = `M 0 ${H} V ${f(base - 1)}`
  for (let gx = 0; gx <= w; gx += 24) ground += ` Q ${f(gx + 12)} ${f(base - 3 - rand() * 2)} ${f(Math.min(w, gx + 24))} ${f(base - 1)}`
  ground += ` V ${H} Z`
  return `<svg width="${Math.round(w)}" height="${H}" viewBox="0 0 ${Math.round(w)} ${H}" aria-hidden="true">`
    + `<defs><radialGradient id="xt-glow"><stop offset="0" stop-color="#ffcf6a" stop-opacity="0.55"/><stop offset="0.5" stop-color="#ffb347" stop-opacity="0.18"/><stop offset="1" stop-color="#ffb347" stop-opacity="0"/></radialGradient>`
    + `<linearGradient id="xt-lit" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe7a0"/><stop offset="1" stop-color="#f4a93c"/></linearGradient></defs>`
    + front
    + `<path d="${ground}" fill="${SNOW}"/>`
    + `</svg>`
}

function build(el) {
  for (const old of el.querySelectorAll(':scope > .xmas-town')) old.remove()
  const w = el.offsetWidth
  if (!w) return
  const box = el.getBoundingClientRect()
  const above = inTheWayAbove(el)
  const room = (x0, x1) => roomIn(above, box.left + x0, box.left + x1)
  // (clear of the canes, with a little room either side)
  const keep = [...el.querySelectorAll(':scope > .snowcap-cane svg')].map((c) => {
    const r = c.getBoundingClientRect()
    return [r.left - box.left + 4, r.right - box.left - 4]
  })
  const div = document.createElement('div')
  div.className = 'xmas-town'
  div.setAttribute('aria-hidden', 'true')
  div.innerHTML = town(w, room, keep)
  el.appendChild(div)
}

export function watchTown() {
  if (typeof document === 'undefined') return
  let pending = false
  const run = () => {
    pending = false
    if (!festive()) {
      for (const t of document.querySelectorAll('.xmas-town')) t.remove()
      return
    }
    for (const el of document.querySelectorAll('.site-footer')) if (!el.querySelector(':scope > .xmas-town')) build(el)
  }
  const soon = () => { if (!pending) { pending = true; requestAnimationFrame(run) } }
  // drawn again once the page has settled after it changes size (its words
  // and pictures arriving, the window turning), after the canes are stood
  let settle = 0
  const again = () => {
    if (!festive()) return
    clearTimeout(settle)
    settle = setTimeout(() => { for (const el of document.querySelectorAll('.site-footer')) build(el) }, 450)
  }
  new ResizeObserver(again).observe(document.body)
  new MutationObserver((changes) => {
    if (changes.every((c) => [...c.addedNodes, ...c.removedNodes].every((n) => n.classList?.contains('xmas-town')))) return
    // (and when the canes come or go, to keep clear of them)
    if (changes.some((c) => [...c.addedNodes, ...c.removedNodes].some((n) => n.classList?.contains('snowcap-cane') && c.target.matches?.('.site-footer')))) again()
    soon()
  }).observe(document.body, { childList: true, subtree: true })
  new MutationObserver(soon).observe(document.documentElement, { attributes: true, attributeFilter: ['data-festive'] })
  soon()
}
