// src/components/baubles.js
//
// At Christmas (data-festive, ThemeToggle.jsx), glass ball ornaments hung
// inside the panels of words from their top edges, a few together toward the
// right, each on a thread of its own length and swaying a little: a red one,
// a green one with a pale band round it, a white one crossed in red, a gold
// one. Only where there is room for them: each hangs in a column the panel's
// words, pictures and buttons leave clear from its top edge down past the
// ball, below the string of lights (lights.js), so none ever covers what the
// panel says; a panel with no such room has none. Hung again whenever a panel
// changes size (its words move then), and all taken away when Christmas is
// turned off.

const PANELS = '.about-panel, .text-panel, .contact-panel'
// what is ours, not the panel's (not in the way)
const DECOR = '.snowcap, .snowcap-cane, .xmas-lights, .snowcap-bauble'
const SOLID = 'img, svg, video, canvas, picture, iframe, button, input, textarea, select, [role="img"]'
const THREAD = [30, 72]   // a thread's shortest and longest, px: past the lights' bulbs
const CLEAR = 10          // room kept under a ball, px
const BESIDE = 20         // and to either side of it (it sways)
const festive = () => document.documentElement.dataset.festive === 'christmas'

// [highlight, body, shade] and what is on it
const KINDS = [
  { glass: ['#ff9aa6', '#e2263d', '#7a0e1f'] },
  { glass: ['#9af3b8', '#24a35a', '#0d5530'], band: '#dff7c8' },
  { glass: ['#ffffff', '#f3f1ee', '#b9b4ad'], cross: '#e2263d' },
  { glass: ['#fff1b3', '#e9ad2a', '#87570a'], band: '#fff6da' },
]

let made = 0

// one ornament as SVG, hung from (x, 0) on a thread `drop` long, r its radius
function bauble(x, drop, r, kind) {
  const id = `bb${made++}`
  const [hi, mid, lo] = kind.glass
  const cy = drop + 4 + r
  let over = ''
  if (kind.band) {
    over += `<path d="M ${-r} -1.6 Q 0 ${r * 0.42 - 1.6} ${r} -1.6 L ${r} 1.6 Q 0 ${r * 0.42 + 1.6} ${-r} 1.6 Z" fill="${kind.band}" opacity="0.9" clip-path="url(#${id}c)"/>`
  }
  if (kind.cross) {
    over += `<g clip-path="url(#${id}c)" fill="${kind.cross}"><rect x="${-r}" y="-1.5" width="${r * 2}" height="3"/><rect x="-1.5" y="${-r}" width="3" height="${r * 2}"/></g>`
  }
  return `<g class="xmas-ornament" style="transform-origin:${x.toFixed(1)}px 0px;animation-duration:${(3.2 + Math.random() * 2).toFixed(2)}s;animation-delay:-${(Math.random() * 4).toFixed(2)}s">`
    + `<defs><radialGradient id="${id}g" cx="0.36" cy="0.32" r="0.75"><stop offset="0" stop-color="${hi}"/><stop offset="0.5" stop-color="${mid}"/><stop offset="1" stop-color="${lo}"/></radialGradient>`
    + `<clipPath id="${id}c"><circle r="${r}"/></clipPath></defs>`
    + `<line x1="${x.toFixed(1)}" y1="0" x2="${x.toFixed(1)}" y2="${(drop + 0.5).toFixed(1)}" stroke="rgba(235,240,236,0.75)" stroke-width="1"/>`
    + `<g transform="translate(${x.toFixed(1)} ${cy.toFixed(1)})">`
    + `<rect x="-2.8" y="${(-r - 4.2).toFixed(1)}" width="5.6" height="4.6" rx="1" fill="url(#xb-cap)"/>`
    + `<circle r="${r}" fill="url(#${id}g)"/>${over}`
    + `<ellipse cx="${(-r * 0.36).toFixed(1)}" cy="${(-r * 0.4).toFixed(1)}" rx="${(r * 0.28).toFixed(1)}" ry="${(r * 0.18).toFixed(1)}" fill="rgba(255,255,255,0.8)" transform="rotate(-32 ${(-r * 0.36).toFixed(1)} ${(-r * 0.4).toFixed(1)})"/>`
    + `</g></g>`
}

// everything in a panel a ball must keep off: its lines of words, its
// pictures and controls (as rectangles on the page)
function inTheWay(el) {
  const out = []
  const range = document.createRange()
  const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT)
  for (let n = walk.nextNode(); n; n = walk.nextNode()) {
    if (!n.textContent.trim() || n.parentElement?.closest(DECOR)) continue
    range.selectNodeContents(n)
    for (const r of range.getClientRects()) if (r.width && r.height) out.push(r)
  }
  for (const e of el.querySelectorAll(SOLID)) {
    if (e.closest(DECOR)) continue
    const r = e.getBoundingClientRect()
    if (r.width && r.height) out.push(r)
  }
  return out
}

function hang(el) {
  for (const old of el.querySelectorAll(':scope > .snowcap-bauble')) old.remove()
  const s = getComputedStyle(el)
  const w = el.offsetWidth
  if (w < 280 || s.display === 'none') return
  const box = el.getBoundingClientRect()
  const things = inTheWay(el)
  // how far down from the top edge is clear round the column at x
  const clear = (x, r) => {
    let free = box.height
    for (const t of things) {
      if (t.right < box.left + x - r - BESIDE || t.left > box.left + x + r + BESIDE) continue
      free = Math.min(free, t.top - box.top)
    }
    return free
  }
  const radius = parseFloat(s.borderTopRightRadius) || 0
  const right = w - Math.max(28, radius + 18), left = Math.max(28, radius + 18)
  const hung = []
  // from the right, as many as three, each where its column is clear enough
  let x = right
  let order = Math.floor(Math.random() * KINDS.length)
  while (x > left && hung.length < 3) {
    const r = 8.5 + Math.random() * 2.5
    const room = clear(x, r) - 4 - 2 * r - CLEAR
    if (room < THREAD[0]) { x -= 6; continue }
    // a different length from its neighbour's
    let drop = THREAD[0] + Math.random() * (Math.min(THREAD[1], room) - THREAD[0])
    const prev = hung[hung.length - 1]
    if (prev && Math.abs(prev.drop - drop) < 12) drop = Math.min(room, prev.drop + (prev.drop + 14 <= room ? 14 : -14))
    if (drop < THREAD[0]) drop = THREAD[0]
    hung.push({ x, drop, r, kind: KINDS[order++ % KINDS.length] })
    x -= 2 * r + 12 + Math.random() * 10
  }
  // (a few together or none: one alone, squeezed in, looks lost)
  if (hung.length < 2) return
  const high = Math.ceil(Math.max(...hung.map((b) => b.drop + 4 + 2 * b.r)) + 2)
  const holder = document.createElement('span')
  holder.className = 'snowcap-bauble'
  holder.setAttribute('aria-hidden', 'true')
  if (s.position === 'static') el.classList.add('snowcap-host')
  holder.innerHTML = `<svg width="${w}" height="${high}" viewBox="0 0 ${w} ${high}">`
    + `<defs><linearGradient id="xb-cap" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#8a6a22"/><stop offset="0.5" stop-color="#f3d27a"/><stop offset="1" stop-color="#8a6a22"/></linearGradient></defs>`
    + hung.map((b) => bauble(b.x, b.drop, b.r, b.kind)).join('') + `</svg>`
  el.appendChild(holder)
}

export function watchBaubles() {
  if (typeof document === 'undefined') return
  const watched = new WeakSet()
  const sized = new ResizeObserver((entries) => {
    if (!festive()) return
    for (const { target } of entries) if (target.isConnected && !target.closest('.page-ghost')) hang(target)
  })
  let pending = false
  const run = () => {
    pending = false
    if (!festive()) {
      for (const b of document.querySelectorAll('.snowcap-bauble')) b.remove()
      return
    }
    for (const el of document.querySelectorAll(PANELS)) {
      if (el.closest('.page-ghost')) continue
      // (watching it hangs them the first time)
      if (!watched.has(el)) { watched.add(el); sized.observe(el) } else if (!el.querySelector(':scope > .snowcap-bauble')) hang(el)
    }
  }
  const soon = () => { if (!pending) { pending = true; requestAnimationFrame(run) } }
  // (again for all once the fonts are in, the words having moved)
  const again = () => { if (festive()) for (const el of document.querySelectorAll(PANELS)) if (!el.closest('.page-ghost')) hang(el) }
  document.fonts?.ready.then(again)
  document.fonts?.addEventListener?.('loadingdone', again)
  // (and again for a panel whose insides change, what is in it moving)
  const ours = (n) => n.classList?.contains('snowcap-bauble') || n.classList?.contains('snowcap') || n.classList?.contains('snowcap-cane') || n.classList?.contains('xmas-lights') || n.classList?.contains('xmas-title')
  const changed = new Set()
  let later = 0
  new MutationObserver((changes) => {
    if (!festive()) return
    const theirs = changes.filter((c) => ![...c.addedNodes, ...c.removedNodes].every(ours) && !c.target.closest?.('.xmas-title'))
    if (!theirs.length) return
    for (const c of theirs) { const el = c.target.closest?.(PANELS); if (el && watched.has(el)) changed.add(el) }
    if (changed.size && !later) {
      later = requestAnimationFrame(() => { later = 0; for (const el of changed) if (el.isConnected) hang(el); changed.clear() })
    }
    soon()
  }).observe(document.body, { childList: true, subtree: true })
  new MutationObserver(() => { if (festive()) for (const el of document.querySelectorAll(PANELS)) if (!el.closest('.page-ghost')) hang(el); soon() })
    .observe(document.documentElement, { attributes: true, attributeFilter: ['data-festive'] })
  soon()
}
