// src/components/lights.js
//
// At Christmas (data-festive, ThemeToggle.jsx), strings of fairy lights hung
// on the boxes: along the top of each panel of words and each card, from
// just in past one rounded corner to just in past the other, drooping in
// shallow swags across its face under the snow on its top (snowcaps.js). A
// dark wire, big bulbs every so often along it in bright red, green, blue,
// amber and magenta, each lit from within with a glow round it and each twinkling in its own
// time (not at all for anyone with motion turned down). Catches no clicks.
// Drawn for each box's own width, put back if the page drops it, and all
// taken away when Christmas is turned off.

const BOXES = '.about-panel, .text-panel, .feature-card, .carousel-card'
// bright as the old-fashioned big bulbs are: red, green, blue, amber, magenta
const COLOURS = ['#ff1f3d', '#12e05a', '#2b8cff', '#ffb000', '#ff3fbf']
// and each one's lit middle
// the ornaments' glass, each lit at its upper left: red, green, gold, blue, silver
const BALLS = [
  ['#ff8a96', '#e0283f', '#7d0f20'], ['#8ff0b0', '#1f9d55', '#0c4f2a'], ['#fff0b0', '#f0b429', '#8a5a08'],
  ['#a8ccff', '#2b6fd6', '#123873'], ['#ffffff', '#c9d2dc', '#6f7c8a'],
]
const HOT = ['#ff9aa8', '#9dffc0', '#a9d3ff', '#ffe79a', '#ffb3e8']
// the long strings between the bands all one warm incandescent yellow
// instead (gradients xgw, xbw): a golden-white filament glowing through
// amber glass, in a wider, warmer halo
const WARM = 'w'
const festive = () => document.documentElement.dataset.festive === 'christmas'

// A string w px across: swags about `span` wide sagging `sag`, four bulbs
// along each between the hooks
function string(w, span, sag, start) {
  const swags = Math.max(2, Math.round(w / span))
  const L = w / swags
  const H = sag + 24
  let wire = 'M 0 1.5'
  let bulbs = ''
  let c = start
  for (let i = 0; i < swags; i += 1) {
    const x0 = i * L
    wire += ` Q ${(x0 + L / 2).toFixed(1)} ${(1.5 + sag * 2).toFixed(1)} ${(x0 + L).toFixed(1)} 1.5`
    for (const t of [0.22, 0.5, 0.78]) {
      const x = x0 + t * L, y = 1.5 + 4 * t * (1 - t) * sag
      const k = c++ % COLOURS.length
      bulbs += bulb(x, y, k)
    }
  }
  // glass ball ornaments hung on threads of their own lengths from the
  // hooks between swags, every other one, each swaying a little
  let balls = ''
  for (let i = 1; i < swags; i += 2) {
    balls += ornament(i * L, 1.5, (start + i) % BALLS.length)
  }
  const defs = gradients()
  return `<svg width="${Math.round(w)}" height="${H}" viewBox="0 0 ${w.toFixed(1)} ${H}" aria-hidden="true"><defs>${defs}</defs>`
    + `<path d="${wire}" fill="none" stroke="#0f3a1f" stroke-width="2.2" stroke-linecap="round"/>`
    + `<path d="${wire}" fill="none" stroke="rgba(120,200,140,0.35)" stroke-width="0.8" transform="translate(0 -0.5)"/>${balls}${bulbs}</svg>`
}

// a big pointed bulb hanging from its socket at x, y, lit from within, in a
// glow, and every few seconds twinkling: its glow swelling and its glass
// brightening for a moment — at its own pace and moment, so a string
// never blinks as one
const GLASS = 'M0 3 C 4.6 3.8, 5.6 9.6, 0 16 C -5.6 9.6, -4.6 3.8, 0 3 Z'
function bulb(x, y, k) {
  const glow = k === WARM ? 'cy="9.5" r="16"' : 'cy="9" r="13"'
  const flare = k === WARM ? '#fff6dc' : HOT[k]
  const style = `--twinkle:${(2.6 + Math.random() * 3.4).toFixed(2)}s;--twinkle-at:-${(Math.random() * 6).toFixed(2)}s`
  return `<g class="xmas-bulb" style="${style}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)})">`
    + `<circle class="xmas-glow" ${glow} fill="url(#xg${k})"/>`
    + `<rect x="-2.6" y="-0.8" width="5.2" height="4.4" rx="1.2" fill="#123a22"/>`
    + `<path d="${GLASS}" fill="url(#xb${k})"/>`
    + `<path class="xmas-flare" d="${GLASS}" fill="${flare}"/>`
    + `<ellipse cx="-1.5" cy="7.4" rx="1" ry="2.2" fill="rgba(255,255,255,0.7)"/>`
    + `</g>`
}

// a glass ball hung by a thread of its own length from a hook at x, y,
// swaying a little
function ornament(x, y, k) {
  const r = 5.6 + Math.random() * 1.6, drop = 3 + Math.random() * 7
  const cy = y + drop + 3 + r
  return `<g class="xmas-ornament" style="transform-origin:${x.toFixed(1)}px ${y.toFixed(1)}px;animation-duration:${(3 + Math.random() * 2).toFixed(2)}s;animation-delay:-${(Math.random() * 4).toFixed(2)}s">`
    + `<line x1="${x.toFixed(1)}" y1="${y.toFixed(1)}" x2="${x.toFixed(1)}" y2="${(y + drop).toFixed(1)}" stroke="#c9a24a" stroke-width="0.8"/>`
    + `<rect x="${(x - 2.2).toFixed(1)}" y="${(y + drop).toFixed(1)}" width="4.4" height="3.4" rx="0.8" fill="url(#xo-cap)"/>`
    + `<circle cx="${x.toFixed(1)}" cy="${cy.toFixed(1)}" r="${r.toFixed(1)}" fill="url(#xo${k})"/>`
    + (Math.random() < 0.5 ? `<path d="M ${(x - r).toFixed(1)} ${cy.toFixed(1)} Q ${x.toFixed(1)} ${(cy + r * 0.45).toFixed(1)} ${(x + r).toFixed(1)} ${cy.toFixed(1)}" fill="none" stroke="rgba(255,240,200,0.85)" stroke-width="1.3"/>` : '')
    + `<ellipse cx="${(x - r * 0.35).toFixed(1)}" cy="${(cy - r * 0.4).toFixed(1)}" rx="${(r * 0.28).toFixed(1)}" ry="${(r * 0.2).toFixed(1)}" fill="rgba(255,255,255,0.75)" transform="rotate(-30 ${(x - r * 0.35).toFixed(1)} ${(cy - r * 0.4).toFixed(1)})"/>`
    + `</g>`
}

// the bulbs' glows and glass, and the ornaments'
function gradients() {
  return BALLS.map(([hi, mid, lo], i) => `<radialGradient id="xo${i}" cx="0.38" cy="0.35" r="0.7"><stop offset="0" stop-color="${hi}"/><stop offset="0.5" stop-color="${mid}"/><stop offset="1" stop-color="${lo}"/></radialGradient>`).join('')
    + `<linearGradient id="xo-cap" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#8a6a22"/><stop offset="0.5" stop-color="#f3d27a"/><stop offset="1" stop-color="#8a6a22"/></linearGradient>`
    + COLOURS.map((col, i) => `<radialGradient id="xg${i}"><stop offset="0" stop-color="${col}" stop-opacity="0.85"/><stop offset="0.45" stop-color="${col}" stop-opacity="0.35"/><stop offset="1" stop-color="${col}" stop-opacity="0"/></radialGradient>`
    + `<radialGradient id="xb${i}" cx="0.45" cy="0.45" r="0.65"><stop offset="0" stop-color="${HOT[i]}"/><stop offset="0.55" stop-color="${col}"/><stop offset="1" stop-color="${col}"/></radialGradient>`).join('')
    + `<radialGradient id="xgw"><stop offset="0" stop-color="#ffd27a" stop-opacity="0.95"/><stop offset="0.3" stop-color="#ffc157" stop-opacity="0.6"/><stop offset="0.65" stop-color="#ffbe50" stop-opacity="0.22"/><stop offset="1" stop-color="#ffbe50" stop-opacity="0"/></radialGradient>`
    + `<radialGradient id="xbw" cx="0.45" cy="0.5" r="0.65"><stop offset="0" stop-color="#fff6dc"/><stop offset="0.3" stop-color="#ffe19f"/><stop offset="0.7" stop-color="#ffb945"/><stop offset="1" stop-color="#ffb43c"/></radialGradient>`
}

// One long string w px across, hung only at its two ends and sagging `sag`
// in the middle — a plain wire, the guide — and the string of lights hung
// along it from hooks on it every `span` or so, in shallow swags of its own
// (`droop` deep) that follow the guide's curve down and up again: three
// warm yellow bulbs to a swag, and a glass ornament on every other hook
function longString(w, sag, span, droop, start) {
  const swags = Math.max(3, Math.round(w / span))
  const L = w / swags
  const on = (x) => { const t = x / w; return 1.5 + 4 * t * (1 - t) * sag }
  const H = sag + droop + 30
  const guide = `M 0 1.5 Q ${(w / 2).toFixed(1)} ${(1.5 + sag * 2).toFixed(1)} ${w.toFixed(1)} 1.5`
  let wire = `M 0 ${on(0).toFixed(1)}`
  let bulbs = '', balls = ''
  for (let i = 0; i < swags; i += 1) {
    const x0 = i * L, x1 = x0 + L, y0 = on(x0), y1 = on(x1)
    // (the swag's own droop below the line between its two hooks)
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2 + droop * 2
    wire += ` Q ${cx.toFixed(1)} ${cy.toFixed(1)} ${x1.toFixed(1)} ${y1.toFixed(1)}`
    for (const t of [0.22, 0.5, 0.78]) {
      const u = 1 - t
      const x = u * u * x0 + 2 * u * t * cx + t * t * x1
      const y = u * u * y0 + 2 * u * t * cy + t * t * y1
      bulbs += bulb(x, y, WARM)
    }
    if (i % 2 === 1) balls += ornament(x0, y0, (start + i) % BALLS.length)
  }
  const line = (d, width) => `<path d="${d}" fill="none" stroke="#0f3a1f" stroke-width="${width}" stroke-linecap="round"/>`
    + `<path d="${d}" fill="none" stroke="rgba(120,200,140,0.35)" stroke-width="0.8" transform="translate(0 -0.5)"/>`
  return `<svg width="${Math.round(w)}" height="${H}" viewBox="0 0 ${w.toFixed(1)} ${H}" aria-hidden="true"><defs>${gradients()}</defs>`
    + line(guide, 1.6) + line(wire, 2.2) + balls + bulbs + `</svg>`
}

function hang(el, k) {
  const s = getComputedStyle(el)
  const w = el.offsetWidth
  if (w < 120 || s.display === 'none') return
  // hooked just in past the rounded corners, where the snow begins
  const r = Math.min(parseFloat(s.borderTopLeftRadius) || 0, el.offsetHeight / 2)
  const inset = Math.min(w * 0.3, r * 0.75 + 2)
  const div = document.createElement('div')
  div.className = 'xmas-lights'
  div.setAttribute('aria-hidden', 'true')
  if (s.position === 'static') el.classList.add('snowcap-host')
  div.style.left = `${inset.toFixed(1)}px`
  div.style.right = `${inset.toFixed(1)}px`
  const span = w < 420 ? 120 : 170
  div.innerHTML = string(w - inset * 2, span, w < 420 ? 7 : 10, k * 2)
  el.appendChild(div)
}

// And on the hubs (Projects, Solutions), one long string right across the
// screen, hung from its two sides, at each edge where the bands turn from the page's colour to their
// own and back, and between the title and the first band: hung at the top of the section below the edge, so it hangs
// down into it (an inverted band cuts off what reaches out of it). Drawn
// again when the window changes width.
const SEAMS = '.home-backdrop section[data-inverted]'
function garland(el, k) {
  const w = el.offsetWidth
  if (w < 120 || el.closest('.page-ghost')) return
  if (getComputedStyle(el).position === 'static') el.classList.add('snowcap-host')
  const div = document.createElement('div')
  div.className = 'xmas-lights xmas-garland'
  div.setAttribute('aria-hidden', 'true')
  div.innerHTML = longString(w, w < 520 ? 34 : 64, w < 520 ? 120 : 190, w < 520 ? 8 : 11, k * 3)
  el.appendChild(div)
}
function seams() {
  const out = new Set()
  for (const band of document.querySelectorAll(SEAMS)) {
    // the edge above it: from the band before it, or for the first, from
    // the title
    if (band.previousElementSibling) out.add(band)
    // and the edge below it, on the section after it
    const next = band.nextElementSibling
    if (next?.tagName === 'SECTION') out.add(next)
  }
  return [...out]
}

export function watchLights() {
  if (typeof document === 'undefined') return
  let pending = false
  const run = () => {
    pending = false
    if (!festive()) {
      for (const el of document.querySelectorAll('.xmas-lights')) el.remove()
      return
    }
    let k = 0
    for (const el of seams()) {
      k += 1
      if (!el.querySelector(':scope > .xmas-garland')) garland(el, k)
    }
    for (const el of document.querySelectorAll(BOXES)) {
      k += 1
      if (el.querySelector(':scope > .xmas-lights') || el.closest('.page-ghost')) continue
      hang(el, k)
    }
  }
  const soon = () => { if (!pending) { pending = true; requestAnimationFrame(run) } }
  new MutationObserver((changes) => {
    if (!festive() && !document.querySelector('.xmas-lights')) return
    // (not for the lights' own coming and going, nor the snow's)
    if (changes.every((c) => [...c.addedNodes, ...c.removedNodes].every((n) => n.classList?.contains('xmas-lights') || n.classList?.contains('snowcap') || n.classList?.contains('snowcap-cane') || n.classList?.contains('snowcap-bauble')))) return
    soon()
  }).observe(document.body, { childList: true, subtree: true })
  new MutationObserver(soon).observe(document.documentElement, { attributes: true, attributeFilter: ['data-festive'] })
  // (the strings across the screen drawn again for a new width)
  let wide = window.innerWidth
  window.addEventListener('resize', () => {
    if (window.innerWidth === wide) return
    wide = window.innerWidth
    for (const el of document.querySelectorAll('.xmas-garland')) el.remove()
    soon()
  })
  soon()
}
