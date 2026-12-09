// src/components/Snowfall.jsx
//
// Snow falling over the site while Christmas is on (ThemeToggle.jsx): a
// screen of flakes on one canvas laid over everything and catching nothing,
// so the page is used exactly as it is. Few flakes, small and slow, drifting
// as they fall, the larger ones nearer and faster and a little soft; white
// with a faint shade under each on the light page, so they show on the cream
// of it, and white alone at night. Stops while the tab is away, and for
// anyone with motion turned down there is no snow at all. Put on the page's
// body rather than in the app, so a page changing (page-sweep.js, which
// takes whatever is put in under the app's root to be the page coming) never
// takes it for the next page.
//
// It falls over the page rather than over the screen: scrolled, the flakes
// go by with the page and its wallpaper, as snow falling in front of a
// house would, those carried off one edge coming back in at the other —
// and held still with the wallpaper through a pinned section, where the page
// stays put while its picture plays. The canvas is on the page itself (a
// band half a screen past the screen each way, index.css), so the browser
// scrolls it with the wallpaper, locked to it however fast the scroll: drawn
// over the screen and moved by the script, it trailed the page by a frame
// and wobbled against it.
import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'

const DENSITY = 1 / 16000     // flakes a square pixel
const MOST = 90

const isDark = () => {
  const root = document.documentElement
  return root.dataset.theme === 'dark' || ((root.dataset.theme === 'auto' || !root.dataset.theme) && matchMedia('(prefers-color-scheme: dark)').matches)
}

export default function Snowfall() {
  const ref = useRef(null)
  const clipRef = useRef(null)

  useEffect(() => {
    const canvas = ref.current, clip = clipRef.current
    if (!canvas || !clip || matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined
    const ctx = canvas.getContext('2d')
    // w, h the screen; M the band past it each way; flakes' y on the page
    let w = 0, h = 0, M = 0, band = 0, dpr = 1, flakes = []
    let dark = isDark()
    const flake = (y) => {
      const near = Math.random() ** 2                       // most far off, a few near
      return {
        x: Math.random() * w,
        y,
        r: 1 + near * 2.6,
        v: 16 + near * 34 + Math.random() * 8,               // px a second
        sway: 8 + Math.random() * 18, phase: Math.random() * Math.PI * 2, rate: 0.4 + Math.random() * 0.6,
        a: 0.55 + near * 0.4,
      }
    }
    const size = () => {
      dpr = Math.min(1.5, window.devicePixelRatio || 1)
      w = window.innerWidth; h = window.innerHeight
      M = Math.round(h / 2); band = h + 2 * M
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(band * dpr)
      canvas.style.height = `${band}px`
      const n = Math.min(MOST * 2, Math.round(w * band * DENSITY))
      const from = window.scrollY - M
      while (flakes.length < n) flakes.push(flake(from + Math.random() * band))
      flakes.length = n
    }
    size()
    window.addEventListener('resize', size)
    const themed = new MutationObserver(() => { dark = isDark() })
    themed.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })

    // the pinned sections' runs of scroll (from, to, px), where the page
    // stays put and its picture plays (wallpaper.js measures them)
    const holds = () => {
      const host = [...document.querySelectorAll('.wall-page')].find((e) => !e.closest('.page-ghost'))
      const list = host?.__holds
      if (!list?.length) return []
      const top = host.getBoundingClientRect().top + window.scrollY
      return list.map((hold) => [top + hold.top, top + hold.top + (hold.bottom - hold.top - hold.h)])
    }
    // how much of the scroll up to s the page has held still for
    const heldTo = (runs, s) => runs.reduce((n, [a, b]) => n + Math.max(0, Math.min(s, b) - a), 0)
    const root = document.getElementById('root')
    let raf = 0, last = performance.now(), was = window.scrollY, pinned = false, long = 0, top = null
    const frame = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      const s = window.scrollY
      const runs = s === was && !pinned ? null : holds()
      // (scrolled through a pinned section: the flakes kept where they were
      // on the screen, as the page behind them is)
      const still = runs ? heldTo(runs, s) - heldTo(runs, was) : 0
      const inHold = runs ? runs.some(([a, b]) => s > a + 0.5 && s < b - 0.5) : pinned
      was = s
      // the band: on the page (scrolled with it by the browser itself, so
      // never a frame behind), or fixed to the screen while the page holds
      if (inHold !== pinned) { pinned = inHold; canvas.classList.toggle('snowfall-held', pinned); top = null }
      const at = pinned ? -M : Math.round(s - M)
      if (at !== top) { top = at; canvas.style.top = `${at}px` }
      // (kept to the page's own length, so it never makes the page longer)
      const end = root ? Math.round(root.getBoundingClientRect().bottom + s) : 0
      if (end && end !== long) { long = end; clip.style.height = `${end}px` }
      const from = s - M
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.clearRect(0, 0, w, band)
      const t = now / 1000
      for (const f of flakes) {
        f.y += f.v * dt + still
        // (fallen out of the band, or the band scrolled past it: on round
        // to the other end)
        if (f.y > from + band + 10) { f.y -= band + 20; f.x = Math.random() * w }
        else if (f.y < from - 10) { f.y += band + 20; f.x = Math.random() * w }
        const x = f.x + Math.sin(t * f.rate + f.phase) * f.sway, y = f.y - from
        if (!dark) {
          // a faint shade under it, so white shows on cream
          ctx.fillStyle = `rgba(96, 112, 140, ${(f.a * 0.35).toFixed(2)})`
          ctx.beginPath(); ctx.arc(x + 0.4, y + 0.7, f.r + 0.6, 0, Math.PI * 2); ctx.fill()
        }
        ctx.fillStyle = `rgba(255, 255, 255, ${f.a.toFixed(2)})`
        ctx.beginPath(); ctx.arc(x, y, f.r, 0, Math.PI * 2); ctx.fill()
      }
      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', size)
      themed.disconnect()
    }
  }, [])

  return createPortal(
    <div ref={clipRef} className="snowfall-clip" aria-hidden="true"><canvas ref={ref} className="snowfall" /></div>,
    document.body,
  )
}
