// src/lib-page.js
//
// A page fetched when it is needed rather than with the site: the first
// visit downloads the page it lands on (and the front page, which is most
// of them), not every page and every game behind it. After that, only the
// pages one click away are fetched ahead (preloadLinked): those the page in
// front of the reader has links to, the navbar's among them, and those in a
// menu as it opens. So by the time anyone clicks through, the next page is
// already here and appears at once (the page transitions count on that: they
// wait for the next page to be put in, and a page still being fetched would
// leave a blank moment), without a phone downloading every page of the site
// on the strength of a visit to one.
import { createElement, lazy, useRef } from 'react'

// each address's fetch, for the links that lead there
const byPath = new Map()

// load: the page's import; paths: the addresses it is shown at
export function page(load, ...paths) {
  let loaded = null
  const fetched = () => load().then((m) => { loaded = m.default; return m })
  const Lazy = lazy(fetched)
  for (const p of paths) byPath.set(p, fetched)
  function Page(props) {
    // Whichever it was when it first appeared — swapping the waiting form
    // for the loaded one under a page already showing would start it over
    const kind = useRef(null)
    if (!kind.current) kind.current = loaded || Lazy
    return createElement(kind.current, props)
  }
  return Page
}

// The site's own address of a link, as the routes have it ('/about'), or
// null for a link off the site (mail, LinkedIn, Etsy)
const BASE = (import.meta.env.BASE_URL || '/').replace(/\/$/, '')
function pathOf(a) {
  try {
    const url = new URL(a.href, window.location.href)
    if (url.origin !== window.location.origin || !url.pathname.startsWith(BASE)) return null
    return url.pathname.slice(BASE.length).replace(/\/$/, '') || '/'
  } catch { return null }
}

let started = false

// The pages the current one leads to, fetched one after another when the
// browser has a moment; a link touched, pointed at or tabbed to, at once
export function preloadLinked() {
  if (started || typeof document === 'undefined') return
  started = true
  const idle = window.requestIdleCallback
    ? (fn) => window.requestIdleCallback(fn, { timeout: 2000 })
    : (fn) => setTimeout(fn, 200)
  const asked = new Set()
  const queue = []
  let ready = false     // not before the first page has finished its own loading
  let busy = false
  const fetchOne = (f) => {
    busy = true
    // (a fetch that failed, offline say, may be asked for again)
    f().catch(() => asked.delete(f)).finally(() => { busy = false; idle(pump) })
  }
  const pump = () => {
    if (!ready || busy || !queue.length) return
    fetchOne(queue.shift())
  }
  const want = (a, now) => {
    const path = pathOf(a)
    const f = path && byPath.get(path)
    if (!f) return
    if (now) {
      // (out of the queue if it was waiting there)
      const i = queue.indexOf(f)
      if (i >= 0) queue.splice(i, 1)
      else if (asked.has(f)) return
      asked.add(f)
      f().catch(() => asked.delete(f))
      return
    }
    if (asked.has(f)) return
    asked.add(f)
    queue.push(f)
    pump()
  }
  const scan = (root) => {
    if (root.nodeType !== 1) return
    if (root.matches('a[href]')) want(root)
    for (const a of root.querySelectorAll('a[href]')) want(a)
  }

  // the links there now, and any put in later: the next page's, a menu's as it opens
  scan(document.body)
  new MutationObserver((changes) => {
    for (const c of changes) for (const el of c.addedNodes) scan(el)
  }).observe(document.body, { childList: true, subtree: true })

  // about to be clicked: no waiting in the queue
  const intent = (e) => {
    const a = e.target.closest?.('a[href]')
    if (a) want(a, true)
  }
  for (const type of ['pointerover', 'touchstart', 'focusin']) {
    document.addEventListener(type, intent, { passive: true, capture: true })
  }

  const start = () => setTimeout(() => { ready = true; idle(pump) }, 1500)
  if (document.readyState === 'complete') start()
  else window.addEventListener('load', start, { once: true })
}
