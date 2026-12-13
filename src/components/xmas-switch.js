// src/components/xmas-switch.js
//
// Going into holiday mode and out of it (ThemeToggle.jsx), each with a show
// of its own over the browser's page transition, where the browser has one:
//
// IN: a glass ornament pops up in the middle of the screen, swings, and
// bursts; the holiday page opens out of it in a widening circle while
// shards of its glass, gold sparks, snow, little ornaments and stars fly
// out from where it was.
//
// OUT: an empty snow globe pops up; the holiday page shrinks down into it,
// upright, the plain page left behind; it stays in there, a little copy of
// itself with snow falling over it, as the globe is given a shake, and it is
// gone in a puff of sparkle.
//
// `apply` puts the new theme on the page at once (it is run inside the
// transition, so the browser has a picture of the page before and after).

import { warmSnow } from './wallpaper'

const ORNAMENT_SVG = `
<svg viewBox="0 0 200 250" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <defs>
    <radialGradient id="xo-ball" cx="0.36" cy="0.32" r="0.75">
      <stop offset="0" stop-color="#ff8a96"/>
      <stop offset="0.35" stop-color="#e03246"/>
      <stop offset="0.8" stop-color="#9c1428"/>
      <stop offset="1" stop-color="#5e0a17"/>
    </radialGradient>
    <linearGradient id="xo-gold" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#a9741c"/>
      <stop offset="0.45" stop-color="#ffe39a"/>
      <stop offset="1" stop-color="#b07a1e"/>
    </linearGradient>
  </defs>
  <circle cx="100" cy="17" r="9" fill="none" stroke="url(#xo-gold)" stroke-width="4"/>
  <rect x="81" y="25" width="38" height="24" rx="5" fill="url(#xo-gold)"/>
  <path d="M88 27v20M95 27v20M102 27v20M109 27v20" stroke="#8a5a12" stroke-opacity="0.45" stroke-width="2"/>
  <circle cx="100" cy="143" r="94" fill="url(#xo-ball)"/>
  <path d="M8 138 Q 30 120 54 138 T 100 138 T 146 138 T 192 138" fill="none" stroke="url(#xo-gold)" stroke-width="8" stroke-linecap="round"/>
  <path d="M14 165 Q 36 182 58 165 T 102 165 T 146 165 T 186 165" fill="none" stroke="#ffe39a" stroke-opacity="0.8" stroke-width="3" stroke-linecap="round"/>
  <g fill="#ffe39a"><circle cx="54" cy="112" r="4"/><circle cx="100" cy="108" r="5"/><circle cx="146" cy="112" r="4"/><circle cx="77" cy="190" r="3.5"/><circle cx="123" cy="190" r="3.5"/></g>
  <ellipse cx="64" cy="96" rx="24" ry="12" fill="#fff" opacity="0.55" transform="rotate(-38 64 96)"/>
  <circle cx="48" cy="122" r="5" fill="#fff" opacity="0.45"/>
</svg>`

// (a ring of snow dots, drawn twice one above the other, so moving it down
// by its own height and starting over looks like snow falling for ever)
const snowDots = (() => {
  let s = ''
  let seed = 7
  const rand = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280 }
  for (let i = 0; i < 34; i += 1) {
    const x = 20 + rand() * 180, y = rand() * 200, r = 1.2 + rand() * 2
    s += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r.toFixed(1)}"/><circle cx="${x.toFixed(1)}" cy="${(y - 200).toFixed(1)}" r="${r.toFixed(1)}"/>`
  }
  return s
})()

const GLOBE_SVG = `
<svg viewBox="0 0 220 262" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <defs>
    <clipPath id="xg-dome"><circle cx="110" cy="108" r="94"/></clipPath>
    <radialGradient id="xg-night" cx="0.5" cy="0.35" r="0.8">
      <stop offset="0" stop-color="#2a5e43"/>
      <stop offset="1" stop-color="#0f261c"/>
    </radialGradient>
    <radialGradient id="xg-glass" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0.7" stop-color="#fff" stop-opacity="0"/>
      <stop offset="1" stop-color="#e8f4ff" stop-opacity="0.38"/>
    </radialGradient>
    <linearGradient id="xg-base" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#9c1c30"/>
      <stop offset="1" stop-color="#4f0a17"/>
    </linearGradient>
    <linearGradient id="xg-gold" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#a9741c"/>
      <stop offset="0.5" stop-color="#ffe39a"/>
      <stop offset="1" stop-color="#a9741c"/>
    </linearGradient>
  </defs>
  <path d="M38 196 L182 196 L200 252 Q 110 266 20 252 Z" fill="url(#xg-base)"/>
  <rect x="34" y="200" width="152" height="9" rx="3" fill="url(#xg-gold)"/>
  <g clip-path="url(#xg-dome)">
    <g class="xmas-globe-scene">
      <g class="xmas-globe-snow" fill="#fff" opacity="0.92">${snowDots}</g>
    </g>
  </g>
  <circle cx="110" cy="108" r="94" fill="url(#xg-glass)" stroke="#f2f8ff" stroke-opacity="0.85" stroke-width="3"/>
  <path d="M42 78 A 76 76 0 0 1 96 30" fill="none" stroke="#fff" stroke-opacity="0.75" stroke-width="7" stroke-linecap="round"/>
  <circle cx="50" cy="104" r="5" fill="#fff" opacity="0.6"/>
</svg>`

const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
export const canPlay = () => typeof document !== 'undefined' && !!document.startViewTransition && !reduced()

// One show at a time. A theme chosen while one plays waits for it, and then
// turns as any other choice does (the last chosen, if more than one); it
// used to go on at once, with no fade, and the show then put its own theme
// back over it, so the press seemed not to have taken
let busy = false
let next = null
export const fxBusy = () => busy
export const afterFx = (fn) => { next = fn }
const release = () => {
  busy = false
  const fn = next
  next = null
  if (fn) setTimeout(fn, 0)
}
const wait = (ms) => new Promise((r) => setTimeout(r, ms))

// --- the burst: bits flying out from a point, drawn on a sheet over everything
const GLASS = ['#e03246', '#ff8a96', '#9c1428', '#c8243a', '#ff6a7a']
const GOLD = ['#ffe39a', '#ffd66e', '#f2c14e']
const TOYS = ['#e03246', '#2f8a52', '#f2c14e', '#3a7bd5']
function burst(x, y, { name, kinds, scale = 1 }) {
  const canvas = document.createElement('canvas')
  canvas.className = 'xmas-fx-sheet'
  if (name) canvas.style.viewTransitionName = name
  const dpr = Math.min(2, window.devicePixelRatio || 1)
  const W = window.innerWidth, H = window.innerHeight
  canvas.width = W * dpr; canvas.height = H * dpr
  document.body.appendChild(canvas)
  const g = canvas.getContext('2d')
  g.scale(dpr, dpr)
  const span = Math.hypot(W, H) * scale
  const bits = []
  const rand = (a, b) => a + Math.random() * (b - a)
  const pick = (list) => list[Math.floor(Math.random() * list.length)]
  const add = (n, make) => { for (let i = 0; i < n; i += 1) { const a = Math.random() * Math.PI * 2; bits.push({ x, y, a, ...make(a) }) } }
  for (const [kind, n] of Object.entries(kinds)) {
    if (kind === 'shard') add(n, (a) => { const v = rand(0.25, 0.7) * span; return { kind, vx: Math.cos(a) * v, vy: Math.sin(a) * v, s: rand(5, 15) * scale, spin: rand(-12, 12), r: Math.random() * 6, c: pick(GLASS), life: rand(0.9, 1.4), g: 700 } })
    if (kind === 'spark') add(n, (a) => { const v = rand(0.35, 0.95) * span; return { kind, vx: Math.cos(a) * v, vy: Math.sin(a) * v, s: rand(1.5, 3.5), c: pick(GOLD), life: rand(0.5, 0.9), g: 120 } })
    if (kind === 'snow') add(n, (a) => { const v = rand(0.1, 0.5) * span; return { kind, vx: Math.cos(a) * v, vy: Math.sin(a) * v, s: rand(2, 5) * scale, c: '#fff', life: rand(1.4, 2.2), g: 60, sway: rand(0, 6) } })
    if (kind === 'toy') add(n, (a) => { const v = rand(0.25, 0.6) * span; return { kind, vx: Math.cos(a) * v, vy: Math.sin(a) * v, s: rand(7, 12) * scale, c: pick(TOYS), life: rand(1.1, 1.6), g: 520, spin: rand(-4, 4), r: 0 } })
    if (kind === 'star') add(n, (a) => { const v = rand(0.25, 0.65) * span; return { kind, vx: Math.cos(a) * v, vy: Math.sin(a) * v, s: rand(6, 11) * scale, c: pick(GOLD), life: rand(1, 1.5), g: 300, spin: rand(-6, 6), r: 0 } })
  }
  const ring = kinds.ring ? { r: 0, life: 0.55 } : null
  const star = (s) => { g.beginPath(); for (let i = 0; i < 10; i += 1) { const rr = i % 2 ? s * 0.45 : s, an = (i / 10) * Math.PI * 2 - Math.PI / 2; g.lineTo(Math.cos(an) * rr, Math.sin(an) * rr) } g.closePath(); g.fill() }
  let last = performance.now(), age = 0
  return new Promise((done) => {
    const frame = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000); last = now; age += dt
      g.clearRect(0, 0, W, H)
      if (ring && age < ring.life) {
        const k = age / ring.life
        g.strokeStyle = `rgba(255, 244, 214, ${0.8 * (1 - k)})`
        g.lineWidth = 10 * (1 - k) + 1
        g.beginPath(); g.arc(x, y, span * 0.45 * (1 - (1 - k) ** 3), 0, Math.PI * 2); g.stroke()
      }
      let alive = 0
      for (const b of bits) {
        b.age = (b.age || 0) + dt
        if (b.age > b.life) continue
        alive += 1
        const drag = Math.pow(b.kind === 'snow' ? 0.15 : 0.32, dt)
        b.vx *= drag; b.vy = b.vy * drag + b.g * dt
        b.x += b.vx * dt + (b.sway ? Math.sin(b.age * 3 + b.sway) * 12 * dt : 0); b.y += b.vy * dt
        if (b.spin) b.r += b.spin * dt
        const k = b.age / b.life
        g.globalAlpha = k < 0.7 ? 1 : 1 - (k - 0.7) / 0.3
        g.fillStyle = b.c
        g.save(); g.translate(b.x, b.y)
        if (b.kind === 'shard') { g.rotate(b.r); g.beginPath(); g.moveTo(0, -b.s); g.lineTo(b.s * 0.6, b.s * 0.5); g.lineTo(-b.s * 0.5, b.s * 0.3); g.closePath(); g.fill(); g.fillStyle = 'rgba(255,255,255,0.45)'; g.fillRect(-1, -b.s * 0.5, 2, b.s * 0.5) }
        else if (b.kind === 'spark') { g.beginPath(); g.arc(0, 0, b.s, 0, Math.PI * 2); g.fill(); g.globalAlpha *= 0.35; g.beginPath(); g.arc(0, 0, b.s * 3, 0, Math.PI * 2); g.fill() }
        else if (b.kind === 'snow') { g.beginPath(); g.arc(0, 0, b.s, 0, Math.PI * 2); g.fill() }
        else if (b.kind === 'toy') { g.rotate(b.r); g.beginPath(); g.arc(0, 0, b.s, 0, Math.PI * 2); g.fill(); g.fillStyle = '#ffe39a'; g.fillRect(-b.s * 0.3, -b.s * 1.3, b.s * 0.6, b.s * 0.4); g.fillStyle = 'rgba(255,255,255,0.5)'; g.beginPath(); g.arc(-b.s * 0.35, -b.s * 0.35, b.s * 0.3, 0, Math.PI * 2); g.fill() }
        else if (b.kind === 'star') { g.rotate(b.r); star(b.s) }
        g.restore()
      }
      g.globalAlpha = 1
      if (alive || (ring && age < ring.life)) requestAnimationFrame(frame)
      else { canvas.remove(); done() }
    }
    requestAnimationFrame(frame)
  })
}

// A thing laid over the middle of the screen (the ornament, the globe)
function overlay(cls, svg) {
  const el = document.createElement('div')
  el.className = `xmas-fx ${cls}`
  el.setAttribute('aria-hidden', 'true')
  el.innerHTML = svg
  document.body.appendChild(el)
  return el
}

// INTO HOLIDAY MODE
export async function burstInto(apply) {
  busy = true
  const root = document.documentElement
  // (any of the season's snow not yet found, found now, before the show
  // starts, rather than standing it still halfway — its drifts as well)
  warmSnow(true, true)
  try {
    const orn = overlay('xmas-ornament', ORNAMENT_SVG)
    // pops up and swings, then trembles, about to go
    await orn.animate([
      { transform: 'translate(-50%, -50%) scale(0) rotate(-20deg)', opacity: 0 },
      { transform: 'translate(-50%, -50%) scale(1.14) rotate(8deg)', opacity: 1, offset: 0.45 },
      { transform: 'translate(-50%, -50%) scale(0.96) rotate(-5deg)', offset: 0.68 },
      { transform: 'translate(-50%, -50%) scale(1) rotate(2deg)', offset: 0.85 },
      { transform: 'translate(-50%, -50%) scale(1) rotate(0deg)', opacity: 1 },
    ], { duration: 700, easing: 'ease-out', fill: 'forwards' }).finished
    await orn.animate([
      { transform: 'translate(-50%, -50%) scale(1) rotate(0deg)', filter: 'brightness(1)' },
      { transform: 'translate(-50%, -50%) scale(1.03) rotate(-3deg)', offset: 0.25 },
      { transform: 'translate(-50%, -50%) scale(1.05) rotate(3deg)', offset: 0.5 },
      { transform: 'translate(-50%, -50%) scale(1.08) rotate(-2deg)', offset: 0.75 },
      { transform: 'translate(-50%, -50%) scale(1.14) rotate(0deg)', filter: 'brightness(1.35)' },
    ], { duration: 320, easing: 'ease-in', fill: 'forwards' }).finished
    const r = orn.getBoundingClientRect()
    const cx = r.left + r.width / 2, cy = r.top + r.height * 0.57
    root.classList.add('theme-fx', 'theme-fx-in')
    const turn = document.startViewTransition(() => {
      orn.remove()
      apply()
      burst(cx, cy, { name: 'xmas-burst', kinds: { ring: 1, shard: 46, spark: 60, snow: 70, toy: 16, star: 14 } })
    })
    await turn.ready
    const far = Math.hypot(Math.max(cx, window.innerWidth - cx), Math.max(cy, window.innerHeight - cy))
    root.animate([
      { clipPath: `circle(0px at ${cx}px ${cy}px)` },
      { clipPath: `circle(${far}px at ${cx}px ${cy}px)` },
    ], { duration: 900, easing: 'cubic-bezier(0.2, 0.7, 0.2, 1)', pseudoElement: '::view-transition-new(root)', fill: 'both' })
    await turn.finished
  } catch { apply() } finally {
    root.classList.remove('theme-fx', 'theme-fx-in')
    document.querySelectorAll('.xmas-ornament').forEach((e) => e.remove())
    release()
  }
}

// OUT OF HOLIDAY MODE
export async function globeAway(apply) {
  busy = true
  const root = document.documentElement
  let globe = null
  let applied = false
  let onPress = null
  try {
    globe = overlay('xmas-globe', GLOBE_SVG)
    globe.style.viewTransitionName = 'xmas-globe'
    const scene = globe.querySelector('.xmas-globe-scene')
    scene.style.opacity = '0'
    await globe.animate([
      { transform: 'translate(-50%, -50%) scale(0)', opacity: 0 },
      { transform: 'translate(-50%, -50%) scale(1.1)', opacity: 1, offset: 0.6 },
      { transform: 'translate(-50%, -50%) scale(0.97)', offset: 0.82 },
      { transform: 'translate(-50%, -50%) scale(1)', opacity: 1 },
    ], { duration: 520, easing: 'ease-out', fill: 'forwards' }).finished
    const r = globe.getBoundingClientRect()
    const k = r.width / 220
    const dx = r.left + 110 * k, dy = r.top + 108 * k, dr = 94 * k
    const gx = r.left + r.width / 2, gy = r.top + r.height / 2
    const W = window.innerWidth, H = window.innerHeight
    const s = (dr * 2) / Math.min(W, H) * 1.05
    const R = dr / s
    // (the page's picture shrunk about the dome's middle, and then turned or
    // grown about the globe's as the globe itself is, so it moves with it)
    const into = (sc) => `translate(${dx}px, ${dy}px) scale(${sc}) translate(${-dx}px, ${-dy}px)`
    const withGlobe = (op) => `translate(${gx}px, ${gy}px) ${op} translate(${-gx}px, ${-gy}px) ${into(s)}`
    const old = { pseudoElement: '::view-transition-old(root)' }
    root.classList.add('theme-fx', 'theme-fx-out')
    const turn = document.startViewTransition(() => { applied = true; apply() })
    await turn.ready
    // (the transition kept going for the whole show, the page's picture in
    // the globe till the end. Meanwhile the browser hands every press to the
    // page as a whole, none reaching the theme switch: one on its circle
    // kept, and made once the show is over)
    root.animate([{ opacity: 1 }, { opacity: 1 }], { ...old, duration: 6000 })
    onPress = (e) => {
      const orb = document.querySelector('.theme-orb')?.getBoundingClientRect()
      if (orb && e.clientX >= orb.left && e.clientX <= orb.right && e.clientY >= orb.top && e.clientY <= orb.bottom) {
        afterFx(() => document.querySelector('.theme-orb')?.click())
      }
    }
    document.addEventListener('click', onPress)
    const far = Math.hypot(Math.max(dx, W - dx), Math.max(dy, H - dy))
    // the holiday page shrinks down into the dome, upright, cut round to fit it
    const both = (keys, opts) => Promise.all([
      globe.animate(keys.map((f) => ({ transform: f.globe, ...(f.filter && { filter: f.filter }), ...(f.opacity != null && { opacity: f.opacity }), ...(f.offset != null && { offset: f.offset }) })), { ...opts, fill: 'forwards' }).finished,
      root.animate(keys.map((f) => ({ transformOrigin: '0 0', transform: withGlobe(f.op), clipPath: `circle(${R}px at ${dx}px ${dy}px)`, ...(f.filter && { filter: f.filter }), ...(f.opacity != null && { opacity: f.opacity }), ...(f.offset != null && { offset: f.offset }) })), { ...old, ...opts, fill: 'forwards' }).finished,
    ])
    scene.animate([{ opacity: 0 }, { opacity: 0, offset: 0.72 }, { opacity: 1 }], { duration: 1000, fill: 'forwards' })
    await root.animate([
      { transformOrigin: '0 0', transform: into(1), clipPath: `circle(${far}px at ${dx}px ${dy}px)` },
      { transformOrigin: '0 0', transform: into(s), clipPath: `circle(${R}px at ${dx}px ${dy}px)` },
    ], { ...old, duration: 1000, easing: 'cubic-bezier(0.55, 0, 0.3, 1)', fill: 'forwards' }).finished
    await wait(150)
    // a shake of the globe, the snow whirling up
    globe.classList.add('xmas-globe-shaken')
    const shake = (deg, offset) => ({ globe: `translate(-50%, -50%) rotate(${deg}deg)`, op: `rotate(${deg}deg)`, offset })
    await both([shake(0), shake(-9, 0.15), shake(8, 0.35), shake(-6, 0.55), shake(3, 0.75), shake(0)], { duration: 700, easing: 'ease-in-out' })
    await wait(250)
    // and gone, in a puff of sparkle
    burst(gx, r.top + r.height * 0.42, { kinds: { spark: 40, snow: 30, star: 6 }, scale: 0.45 })
    const gone = (sc, opacity, bright, offset) => ({ globe: `translate(-50%, -50%) scale(${sc})`, op: `scale(${sc})`, opacity, filter: `brightness(${bright})`, offset })
    await both([gone(1, 1, 1), gone(1.08, 1, 1.4, 0.3), gone(0, 0, 2)], { duration: 420, easing: 'ease-in' })
    turn.skipTransition()
    await turn.finished.catch(() => {})
  } catch { if (!applied) apply() } finally {
    globe?.remove()
    if (onPress) document.removeEventListener('click', onPress)
    root.classList.remove('theme-fx', 'theme-fx-out')
    release()
  }
}
