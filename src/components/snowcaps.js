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
const DEEP_H = 16       // the footer's, deeper
const DEEP_BASE = 14
const CANE_H = 46       // a cane's picture, px tall, its foot at the bottom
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
  const lumps = Array.from({ length: Math.max(2, Math.round(w / 90)) }, () => ({
    at: 0.15 + Math.random() * 0.7, size: (Math.random() - 0.35) * 1.6, reach: 0.05 + Math.random() * 0.1,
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
  const near = Math.random() < 0.5
  // (each its own height; on the footer one large one toward either end,
  // leaning in a little)
  const side = w >= 700 ? 0.1 : 0.18
  const stood = open
    ? [[side, 6, false, 2.5 + Math.random() * 0.2], [1 - side, -6, true, 2.5 + Math.random() * 0.2]]
    : [[near ? 0.28 + Math.random() * 0.1 : 0.62 + Math.random() * 0.1, (near ? -1 : 1) * (6 + Math.random() * 6), near, 0.95 + Math.random() * 0.5]]
  for (const [at, turn, flip, size] of stood) {
    const rad = (turn * Math.PI) / 180, high = Math.max(CANE_H, Math.ceil(TALL * size + 10))
    // the picture wide enough for the whole crook however the cane leans
    const half = Math.ceil(TALL * size * Math.abs(Math.sin(rad)) + CROOK * 2 * size + 8)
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
  soon()
}
