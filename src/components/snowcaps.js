// src/components/snowcaps.js
//
// At Christmas (data-festive, ThemeToggle.jsx), snow lying along the tops of
// the site's boxes: the panels of words, the cards, the chips under the
// titles. Each drift is drawn for its own box, so no two are the same: a soft
// mound on the flat of the top, thin where it begins and ends and fuller
// between, a little lumpy along its length — and none on the rounded corners,
// which it would slide off, nor down the sides; white, a little blue in its
// shade, with a line of shadow where it meets the box. It sits on the box from
// above, over its edge. Laid on as an element of its own in each box, put back
// if the page drops it, and all taken away when Christmas is turned off.

import { cane, TALL, CROOK } from './candycane'

const BOXES = '.about-panel, .text-panel, .shop-card, .carousel-card, .text-chip, .contact-panel, .site-footer'
const H = 12            // the drift's drawing, px tall
const DEEP_H = 19       // the footer's, deeper
const DEEP_BASE = 17
const CANE_H = 46       // a cane's picture, px tall, its foot at the bottom
const BIG = 4.3          // the footer's canes, at their largest
const OURS = '.snowcap, .snowcap-cane, .snowcap-bauble, .xmas-lights, .xmas-title, .xmas-town'
const CANED = '.about-panel, .text-panel, .contact-panel, .site-footer'
const BASE = 10         // where in it the box's top edge is
const festive = () => document.documentElement.dataset.festive === 'christmas'
const isDark = () => {
  const root = document.documentElement
  return root.dataset.theme === 'dark' || ((root.dataset.theme === 'auto' || !root.dataset.theme) && matchMedia('(prefers-color-scheme: dark)').matches)
}

// A smooth line through points (Catmull-Rom as cubic Béziers)
const through = (pts) => {
  let d = ''
  for (let i = 0; i < pts.length - 1; i += 1) {
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)]
    d += ` C ${(p1[0] + (p2[0] - p0[0]) / 6).toFixed(1)} ${(p1[1] + (p2[1] - p0[1]) / 6).toFixed(1)}, ${(p2[0] - (p3[0] - p1[0]) / 6).toFixed(1)} ${(p2[1] - (p3[1] - p1[1]) / 6).toFixed(1)}, ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`
  }
  return d
}

// The drift for a box w px across, as a picture; open, running full to both
// ends without thinning (the footer's, across the whole page)
function drift(w, dark, open = false) {
  // fuller on a longer box, never much; the footer's deepest of all
  const deep = open ? 11 + Math.random() : Math.max(3, Math.min(7, 2 + w * 0.007))
  const base = open ? DEEP_BASE : BASE, tall = open ? DEEP_H : H
  // how far in from each end it takes to reach its depth: further at one end
  // than the other, as the wind leaves it
  const ramp = open ? [1e-6, 1e-6] : [0.1 + Math.random() * 0.14, 0.1 + Math.random() * 0.14]
  // lumpy along its length as a card's is, whatever the box's width: each
  // lump a card's lump across, and standing up in proportion to the depth
  // (so a deep drift is no smoother than a shallow one)
  const lift = Math.max(1, deep / 4.5)
  const lumps = Array.from({ length: Math.max(2, Math.round(w / 80)) }, () => ({
    at: open ? Math.random() : 0.15 + Math.random() * 0.7,
    size: (Math.random() - 0.35) * 1.6 * lift,
    reach: Math.min(0.15, (22 + Math.random() * 45) / w),
  }))
  const ease = (t) => t * t * (3 - 2 * t)
  const pts = []
  const n = Math.max(10, Math.round(w / 10))
  for (let i = 0; i <= n; i += 1) {
    const t = i / n
    const up = open ? 1 : ease(Math.min(1, t / ramp[0])) * ease(Math.min(1, (1 - t) / ramp[1]))
    let y = deep * Math.sqrt(up)
    for (const l of lumps) y += l.size * Math.exp(-(((t - l.at) / l.reach) ** 2)) * up
    pts.push([t * w, base - Math.max(0, Math.min(base - 0.5, y))])
  }
  // (the footer's runs full depth off both ends of the page; a box's
  // thins to nothing at each end)
  const d = open
    ? `M 0 ${base} L ${pts[0][0]} ${pts[0][1].toFixed(1)}` + through(pts) + ` L ${w} ${base} Z`
    : `M 0 ${base}` + ` L ${pts[1][0].toFixed(1)} ${pts[1][1].toFixed(1)}` + through(pts.slice(1, -1)) + ` L ${w} ${base} Z`
  const [hi, lo, shade] = dark ? ['#f2f6fa', '#cdd8e3', 'rgba(0, 0, 0, 0.14)'] : ['#ffffff', '#dbe5f1', 'rgba(70, 90, 120, 0.16)']
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='${Math.round(w)}' height='${tall}' viewBox='0 0 ${w.toFixed(1)} ${tall}' preserveAspectRatio='none'>`
    + `<defs><linearGradient id='s' x1='0' y1='0' x2='0' y2='1'><stop offset='0.35' stop-color='${hi}'/><stop offset='1' stop-color='${lo}'/></linearGradient></defs>`
    + `<path d='${d}' fill='${shade}' transform='translate(0 1.2)'/>`
    + `<path d='${d}' fill='url(#s)'/>`
    + `</svg>`
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`
}

// Everything on the page measured once, and kept until the work in hand is
// done (the end of the task): each box a cane is stood on looked for what
// is above it, and each measured every word and picture on the page again
// to find out — the most of the work of the season coming in, in the frame
// its ornament bursts in. Each box now picks its own out of the one list.
let seen = null
function everything() {
  if (seen) return seen
  const fixed = new Map()
  const pinned = (e) => {
    if (!e || e === document.body) return false
    if (fixed.has(e)) return fixed.get(e)
    const v = getComputedStyle(e).position === 'fixed' || pinned(e.parentElement)
    fixed.set(e, v)
    return v
  }
  // (each where it will come to rest: a picture or a box still rising into
  // place as it fades in with the scroll stands lower than it will stay, as
  // far as into the box below it, and would seem not to be above it at all)
  const lifts = new Map()
  const rising = (e) => {
    if (!e || e === document.body || e === document.documentElement) return 0
    if (lifts.has(e)) return lifts.get(e)
    const s = getComputedStyle(e)
    let v = rising(e.parentElement)
    if (s.transform !== 'none' && parseFloat(s.opacity) < 1) {
      const m = new DOMMatrixReadOnly(s.transform)
      if (m.a === 1 && m.d === 1 && !m.b && !m.c) v += m.m42
    }
    lifts.set(e, v)
    return v
  }
  const items = []
  const see = (r, e) => {
    if (!r.width || !r.height) return
    const dy = rising(e)
    items.push({ e, r: dy ? new DOMRect(r.x, r.y - dy, r.width, r.height) : r })
  }
  const range = document.createRange()
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
  for (let n = walk.nextNode(); n; n = walk.nextNode()) {
    const p = n.parentElement
    if (!n.textContent.trim() || !p || p.closest(OURS) || pinned(p)) continue
    range.selectNodeContents(n)
    for (const r of range.getClientRects()) see(r, p)
  }
  for (const e of document.querySelectorAll(`${BOXES}, img, video, canvas, button, input`)) {
    if (e.closest(OURS) || pinned(e)) continue
    see(e.getBoundingClientRect(), e)
  }
  seen = { items, rising }
  queueMicrotask(() => { seen = null })
  return seen
}

// What stands above el on the page (its words, pictures and boxes, as
// rectangles, within 600px over its top), not counting what stays put as the
// page scrolls (the menu, the theme switch) nor the season's own trimmings
export function inTheWayAbove(el) {
  const { items, rising } = everything()
  const top = el.getBoundingClientRect().top - rising(el)
  const out = []
  for (const { e, r } of items) {
    if (el.contains(e)) continue
    if (r.bottom <= top + 1 && r.bottom > top - 600) out.push(r)
  }
  return { top, rects: out }
}
// How far up from the top it is clear between x0 and x1 (on the page)
export const roomIn = ({ top, rects }, x0, x1) => rects.reduce((room, r) => (r.right > x0 && r.left < x1 ? Math.min(room, top - r.bottom) : room), 1e9)

function cap(el, dark) {
  const s = getComputedStyle(el)
  const w = el.offsetWidth
  if (w < 60 || s.display === 'none') return
  // only on the flat of the top: in past the rounded corners
  const r = Math.min(parseFloat(s.borderTopLeftRadius) || 0, el.offsetHeight / 2)
  const open = el.matches('.site-footer')
  const inset = open ? 0 : Math.min(w * 0.3, r * 0.9 + 2)
  const span = document.createElement('span')
  span.className = 'snowcap'
  span.setAttribute('aria-hidden', 'true')
  if (s.position === 'static') el.classList.add('snowcap-host')
  span.style.left = `${inset.toFixed(1)}px`
  span.style.right = `${inset.toFixed(1)}px`
  span.style.backgroundImage = drift(w - inset * 2, dark, open)
  if (open) { span.style.top = `${-DEEP_BASE}px`; span.style.height = `${DEEP_H}px` }
  el.appendChild(span)
  canes(el)
}

// Candy canes stuck in a box's snow (again, as the page settles: what is
// above a box moves as the page fills in)
function canes(el) {
  for (const old of el.querySelectorAll(':scope > .snowcap-cane')) old.remove()
  const s = getComputedStyle(el)
  const w = el.offsetWidth
  if (s.display === 'none') return
  const r = Math.min(parseFloat(s.borderTopLeftRadius) || 0, el.offsetHeight / 2)
  const open = el.matches('.site-footer')
  const inset = open ? 0 : Math.min(w * 0.3, r * 0.9 + 2)
  // candy canes stuck in the snow, standing up out of it above the box: one
  // where a panel's drift is deep, a pair apart on the footer's. (None on the
  // cards in a row, whose row would cut them off above.)
  if (w < 240 || !el.matches(CANED)) return
  // (and none where what is above the box comes down too close for one to
  // stand clear of it)
  let above = el, prev = null
  for (let i = 0; i < 4 && above && !(prev = above.previousElementSibling); i += 1) above = above.parentElement
  // (the footer's stand over the page's own foot, which is wallpaper)
  if (prev && !open) {
    const me = el.getBoundingClientRect(), it = prev.getBoundingClientRect()
    // (what is above it, that is, not beside it)
    const over = it.height > 0 && it.bottom <= me.top + 2 && it.right > me.left && it.left < me.right
    if (over && me.top - it.bottom < CANE_H + 4) return
  }
  const across = w - inset * 2
  // (each its own height; on the footer one large one toward either end,
  // leaning in a little; chosen once for the box, so standing them again
  // stands the same ones)
  const side = w >= 700 ? 0.1 : 0.13
  // (the footer's in proportion to the page: as large on a phone as on a
  // computer, the pair of them took up two thirds of its width, the town
  // between them a church and a house)
  const big = Math.max(2.5, Math.min(BIG, 2.5 + ((w - 360) * (BIG - 2.5)) / 340))
  const draw = el.__canes || (el.__canes = [Math.random(), Math.random(), Math.random(), Math.random(), Math.random()])
  const near = draw[0] < 0.5
  const stood = open
    ? [[side, 6, false, big + draw[1] * 0.3], [1 - side, -6, true, big + draw[2] * 0.3]]
    : [[near ? 0.28 + draw[1] * 0.1 : 0.62 + draw[1] * 0.1, (near ? -1 : 1) * (6 + draw[2] * 6), near, 0.95 + draw[3] * 0.5]]
  const box = el.getBoundingClientRect()
  // what is above the box, looked for once: every word and picture on the
  // page is measured to find it, and it was, for each place a cane was tried
  // (five on the footer) — most of a frame as the season went on
  let way = null
  const roomAbove = (x0, x1) => roomIn(way || (way = inTheWayAbove(el)), x0, x1)
  for (const stand of stood) {
    const [, turn, flip] = stand
    let [at, , , size] = stand
    const rad = (turn * Math.PI) / 180
    // the picture wide enough for the whole crook however the cane leans
    const halfOf = (z) => Math.ceil(TALL * z * Math.abs(Math.sin(rad)) + CROOK * 2 * z + 8)
    // (the footer's: in from its end, but no further out than keeps the whole
    // cane on the page, and where it stands tallest clear of what is above,
    // the whole width of it, the crook and all; never taller than the room)
    if (open) {
      const edge = halfOf(size) / across
      const tries = [0, 0.25, 0.5, 0.75, 1].map((f) => {
        const a = Math.max(edge, side - (side - edge) * f)
        return at < 0.5 ? a : 1 - a
      })
      let best = null
      for (const a of tries) {
        const mid = box.left + inset + a * across, half = halfOf(size)
        const z = Math.min(size, (roomAbove(mid - half - 12, mid + half + 12) - 10) / TALL)
        if (!best || z > best[1] + 0.05) best = [a, z]
        if (z >= size) break
      }
      ;[at, size] = best
      if (size < 1.2) continue
    } else {
      // (a panel's: clear of anything above it, the whole width of it, as
      // where a picture sits close over a caption on a phone; shorter if it
      // must be, none if it would be too short)
      const mid = box.left + inset + at * across, half = halfOf(size)
      size = Math.min(size, (roomAbove(mid - half - 6, mid + half + 6) - 6) / TALL)
      if (size < 0.85) continue
    }
    const high = Math.max(CANE_H, Math.ceil(TALL * size + 10))
    const half = halfOf(size)
    // the foot at the middle of the picture's bottom, the cane turned about it
    const x = half + TALL * size * Math.sin(rad), y = high - TALL * size * Math.cos(rad)
    const holder = document.createElement('span')
    holder.className = 'snowcap-cane'
    holder.setAttribute('aria-hidden', 'true')
    holder.style.left = `${(inset + at * across - half).toFixed(1)}px`
    holder.style.height = `${high}px`
    holder.innerHTML = `<svg width="${half * 2}" height="${high}" viewBox="0 0 ${half * 2} ${high}">${cane(x, y, { turn, size, flip })}</svg>`
    el.appendChild(holder)
  }
}

export function watchSnowcaps() {
  if (typeof document === 'undefined') return
  let pending = false
  let wasDark = null
  const run = () => {
    pending = false
    if (!festive()) {
      for (const s of document.querySelectorAll('.snowcap, .snowcap-cane')) s.remove()
      return
    }
    // (drawn again in the other theme's snow when the theme turns)
    const dark = isDark()
    if (wasDark !== null && dark !== wasDark) for (const s of document.querySelectorAll('.snowcap, .snowcap-cane')) s.remove()
    wasDark = dark
    for (const el of document.querySelectorAll(BOXES)) {
      if (el.querySelector(':scope > .snowcap') || el.closest('.page-ghost')) continue
      cap(el, dark)
    }
  }
  const soon = () => { if (!pending) { pending = true; requestAnimationFrame(run) } }
  new MutationObserver((changes) => {
    if (!festive() && !document.querySelector('.snowcap')) return
    // (not for the drifts' own coming and going, nor the lights')
    if (changes.every((c) => [...c.addedNodes, ...c.removedNodes].every((n) => n.classList?.contains('snowcap') || n.classList?.contains('snowcap-cane') || n.classList?.contains('snowcap-bauble') || n.classList?.contains('xmas-lights')))) return
    soon()
  }).observe(document.body, { childList: true, subtree: true })
  new MutationObserver(soon).observe(document.documentElement, { attributes: true, attributeFilter: ['data-festive', 'data-theme'] })
  matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', soon)
  // the canes stood again once the page has settled after it changes size
  // (its words and pictures arriving, the window turning)
  let settle = 0
  const restand = () => {
    if (!festive()) return
    clearTimeout(settle)
    settle = setTimeout(() => {
      for (const el of document.querySelectorAll(CANED)) if (el.querySelector(':scope > .snowcap') && !el.closest('.page-ghost')) canes(el)
    }, 250)
  }
  new ResizeObserver(restand).observe(document.body)
  // (and as each picture arrives: one in a box of its own size moves nothing
  // and grows nothing, but it is something a cane can no longer stand over)
  document.addEventListener('load', (e) => { if (e.target.tagName === 'IMG' || e.target.tagName === 'VIDEO') restand() }, true)
  document.addEventListener('loadeddata', (e) => { if (e.target.tagName === 'VIDEO') restand() }, true)
  soon()
}
