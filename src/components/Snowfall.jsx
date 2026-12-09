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
// house would, those carried off one edge coming back in at the other.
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

  useEffect(() => {
    const canvas = ref.current
    if (!canvas || matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined
    const ctx = canvas.getContext('2d')
    let w = 0, h = 0, dpr = 1, flakes = []
    let dark = isDark()
    const flake = (anywhere) => {
      const near = Math.random() ** 2                       // most far off, a few near
      return {
        x: Math.random() * w,
        y: anywhere ? Math.random() * h : -10,
        r: 1 + near * 2.6,
        v: 16 + near * 34 + Math.random() * 8,               // px a second
        sway: 8 + Math.random() * 18, phase: Math.random() * Math.PI * 2, rate: 0.4 + Math.random() * 0.6,
        a: 0.55 + near * 0.4,
      }
    }
    const size = () => {
      dpr = Math.min(1.5, window.devicePixelRatio || 1)
      w = window.innerWidth; h = window.innerHeight
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr)
      const n = Math.min(MOST, Math.round(w * h * DENSITY))
      while (flakes.length < n) flakes.push(flake(true))
      flakes.length = n
    }
    size()
    window.addEventListener('resize', size)
    const themed = new MutationObserver(() => { dark = isDark() })
    themed.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })

    let raf = 0, last = performance.now(), was = window.scrollY
    const frame = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      // the page scrolled since: the flakes carried with it
      const moved = window.scrollY - was
      was = window.scrollY
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.clearRect(0, 0, w, h)
      const t = now / 1000
      for (const f of flakes) {
        f.y += f.v * dt - moved
        if (f.y > h + 10) Object.assign(f, flake(false))
        else if (f.y < -12) { f.y += h + 20; f.x = Math.random() * w }
        const x = f.x + Math.sin(t * f.rate + f.phase) * f.sway
        if (!dark) {
          // a faint shade under it, so white shows on cream
          ctx.fillStyle = `rgba(96, 112, 140, ${(f.a * 0.35).toFixed(2)})`
          ctx.beginPath(); ctx.arc(x + 0.4, f.y + 0.7, f.r + 0.6, 0, Math.PI * 2); ctx.fill()
        }
        ctx.fillStyle = `rgba(255, 255, 255, ${f.a.toFixed(2)})`
        ctx.beginPath(); ctx.arc(x, f.y, f.r, 0, Math.PI * 2); ctx.fill()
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

  return createPortal(<canvas ref={ref} className="snowfall" aria-hidden="true" />, document.body)
}
