// src/components/page-sweep.js
//
// A link that points onward — one with a → after it, or one marked
// data-sweep that goes where such a link does — moves the reader on
// the way it says: the page is pushed away to the left by the next coming
// in beside it from the right, as a step forward does, the two edge to edge
// the whole way, and the wallpaper running on across the seam between them
// (wallpaper.js, handWallOn). The bar and the theme switch, which are not
// part of the page, stay where they are. Only for links within the site,
// clicked plainly (a new tab is a new tab), and not at all for anyone with
// motion turned down.
//
// The page is the element under #root that holds the link. A picture of it
// is laid over where it is, and the link let go at once, by clicking it
// again, so React Router takes it from there exactly as it would have; the
// page that arrives is the one added under #root while the push is under
// way, and it and the picture move off together.

import { handWallOn } from './wallpaper'

const GROW_MS = 560

// Where in the history we are: React Router keeps an index in each entry's
// state, which says whether a pop went back or forward.
const at = () => (window.history.state && typeof window.history.state.idx === 'number' ? window.history.state.idx : null)

export function sweepOnward() {
  if (typeof document === 'undefined') return
  const root = document.getElementById('root')
  if (!root) return
  let arriving = false            // 'onward' | 'back' | 'grow' | false
  let growFrom = null             // the navbar link's box, for 'grow'
  let growGhost = null            // and the picture of the page it left
  let pushGhost = null            // the picture of the page being pushed away
  let lastIdx = at()
  // Kept up with every move through the history, however it was made — a
  // navbar link, a bubble, an arrow — not only the arrows': a back from a
  // page reached any other way compared against an old place, read it as
  // forward, and swept the wrong way.
  for (const name of ['pushState', 'replaceState']) {
    const orig = window.history[name].bind(window.history)
    window.history[name] = (...args) => { const r = orig(...args); lastIdx = at(); return r }
  }

  // the next page in from the right, as soon as it is put in
  new MutationObserver((changes) => {
    if (!arriving) return
    for (const c of changes) {
      for (const el of c.addedNodes) {
        if (el.nodeType !== 1 || el.classList.contains('page-ghost')) continue
        if (arriving === 'grow') { arriving = false; if (growGhost) document.body.appendChild(growGhost); grow(el, growFrom, growGhost); growGhost = null; return }
        const back = arriving === 'back'
        arriving = false
        const cls = back ? 'page-push-in-back' : 'page-push-in'
        el.classList.add(cls)
        el.addEventListener('animationend', () => el.classList.remove(cls), { once: true })
        // the page left behind goes off the other side in step with it
        const ghost = pushGhost
        pushGhost = null
        if (ghost) {
          ghost.classList.add(back ? 'page-push-out-back' : 'page-push-out')
          ghost.addEventListener('animationend', () => ghost.remove(), { once: true })
          setTimeout(() => ghost.remove(), 1200)
        }
        lastIdx = at()
        return
      }
    }
  }).observe(root, { childList: true })

  document.addEventListener('click', (e) => {
    const a = e.target.closest?.('a[href]')
    if (!a || !(a.querySelector('.count-arrow') || a.hasAttribute('data-sweep'))) return
    if (a.dataset.sweptOnce) { delete a.dataset.sweptOnce; return }   // our own second click: let it through
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
    if (a.target && a.target !== '_self') return
    const url = new URL(a.href, location.href)
    if (url.origin !== location.origin) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const page = a.closest('#root > *')
    if (!page) return
    e.preventDefault()
    e.stopPropagation()
    push(page, 'onward')
    a.dataset.sweptOnce = '1'
    a.click()
    setTimeout(() => { lastIdx = at() }, 0)
  }, true)

  // The page about to go, as a picture laid over it, ready to be pushed off
  // as the next arrives; the next told where to take the wallpaper up. If
  // nothing arrives (the same page, or one slow to come), the picture is
  // simply taken away, the page itself still there beneath it.
  function push(page, way) {
    pushGhost?.remove()
    handWallOn(page, way === 'back' ? -1 : 1)
    const ghost = ghostOf(page)
    document.body.appendChild(ghost)
    pushGhost = ghost
    arriving = way
    setTimeout(() => {
      if (pushGhost !== ghost) return
      pushGhost = null
      ghost.remove()
      if (arriving === way) arriving = false
      window.__wallNext = null
    }, 2500)
  }

  // A link in the navbar, or a button like one — a pill lit the way the
  // navbar's are, or a project's card — with no arrow (an arrow sweeps,
  // above): the next page grows out of what was pressed, as a bubble once
  // grew into its project. The page being left stays where it was, as a
  // picture, sinking back a little while the new one opens over it from the
  // button's own shape to the whole screen.
  //
  // The picture is taken now, while the page is still there, but only put
  // up once the next page has come: a click the link's own handler stops —
  // a carousel's card at the end of a drag — never navigates, and must leave
  // nothing behind.
  document.addEventListener('click', (e) => {
    const a = e.target.closest?.('nav a[href], a.count-link, a.carousel-card, a.shop-card')
    if (!a || a.querySelector('.count-arrow') || a.hasAttribute('data-sweep')) return
    if (a.dataset.grown) { delete a.dataset.grown; return }   // our own second click (growWithin): let it through
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
    if (a.target && a.target !== '_self') return
    const url = new URL(a.href, location.href)
    if (url.origin !== location.origin || url.pathname === location.pathname) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const box = a.getBoundingClientRect()
    const round = parseFloat(getComputedStyle(a).borderTopLeftRadius) || box.height / 2
    // a lit pill — View services — keeps its shape the whole way out
    const how = { box, round: Math.min(round, box.height / 2, box.width / 2), pill: a.matches('.count-link') }
    // Where the browser has page transitions of its own, through those
    // (growWithin, below); elsewhere, by hand
    if (document.startViewTransition && !document.documentElement.classList.contains('vt-grow')) {
      e.preventDefault()
      e.stopPropagation()
      growWithin(a, how)
      return
    }
    const page = pageOf()
    if (!page) return
    handWallOn(page, 0)
    const ghost = ghostOf(page)
    ghost.classList.add('page-recede')
    ghost.style.transformOrigin = `${innerWidth / 2 - parseFloat(ghost.style.left)}px ${innerHeight / 2 - parseFloat(ghost.style.top)}px`
    ghost.style.zIndex = '0'
    growFrom = how
    growGhost = ghost
    arriving = 'grow'
    setTimeout(() => { if (arriving === 'grow') { arriving = false; growGhost = null } }, 1500)
  }, true)

  // The browser's back and forward buttons: the onward push in reverse —
  // the page left pushed off to the right by the page coming in from the
  // left, edge to edge, the wallpaper running on across the seam between
  // them (forward again pushes onward). The bar and the theme switch, not
  // part of the page, stay where they are.
  //
  // Through the browser's own page transitions where there are some: the
  // router is kept from hearing of the move (heard first, before its own
  // listener, and stopped there) until the browser has its picture of the
  // page being left, then told, and the picture of the arrival taken once
  // it is in and at its top; the two pictures are what slide. The screen is
  // held on the page left meanwhile, so the push starts once the arrival is
  // ready and runs whole. Pushed by hand, the page arriving was still being
  // drawn as the push began: the screen stood still for a moment and the
  // push was all but over when it moved — going back, the whole screen
  // seemed swept away at once, and going forward, stuck and then simply there.
  //
  // Where there are none, by hand: a picture of the page laid over it and
  // pushed off by the page coming in.
  let passing = false
  // (heard through main.jsx, whose listener is there before the router's —
  // the first to listen hears first, whichever phase it listens in)
  window.__onPop = (e) => {
    if (passing) return
    const idx = at()
    const back = lastIdx !== null && idx !== null ? idx < lastIdx : true
    lastIdx = idx
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    // (the browser has moved the page itself already: Safari's swipe in
    // from the edge of the screen)
    if (e.hasUAVisualTransition) return
    const page = pageOf()
    if (!page) return
    const html = document.documentElement
    if (document.startViewTransition && !['vt-grow', 'vt-bubble', 'vt-pop', 'theme-snap'].some((c) => html.classList.contains(c))) {
      e.stopImmediatePropagation()
      popWithin(e.state, page, back)
      return
    }
    push(page, back ? 'back' : 'onward')
  }

  function popWithin(state, page, back) {
    const html = document.documentElement
    // the arriving page takes the wallpaper up beside this one's, on the
    // side it comes in from
    handWallOn(page, back ? -1 : 1)
    const way = back ? 'vt-pop-back' : 'vt-pop-on'
    html.classList.add('vt-pop', way)
    let told = false
    // the router told of the move, as the browser would have told it
    const tell = () => {
      if (told) return
      told = true
      passing = true
      try { window.dispatchEvent(new PopStateEvent('popstate', { state })) } finally { passing = false }
    }
    let arrived
    const there = new Promise((r) => { arrived = r })
    const mo = new MutationObserver((changes) => {
      if (changes.some((c) => [...c.addedNodes].some((n) => n.nodeType === 1))) {
        mo.disconnect()
        const since = performance.now()
        const ready = () => (window.scrollY < 1 || performance.now() - since > 40 ? arrived() : setTimeout(ready, 4))
        setTimeout(ready, 0)
      }
    })
    const turn = document.startViewTransition(() => {
      mo.observe(root, { childList: true })
      tell()
      // (nothing came — the same page: the picture is taken anyway)
      return Promise.race([there, new Promise((r) => setTimeout(r, 1500))])
    })
    // (and the router told whatever becomes of the transition)
    setTimeout(tell, 1000)
    turn.finished.catch(() => {}).finally(() => { mo.disconnect(); html.classList.remove('vt-pop', way); tell() })
  }

  // the page: the tallest block under #root that is not fixed in place
  // (the bar, the theme switch and the footer are beside it)
  function pageOf() {
    return [...root.children]
      .filter((k) => k.tagName === 'DIV' && getComputedStyle(k).position !== 'fixed')
      .sort((a, b) => b.offsetHeight - a.offsetHeight)[0]
  }

  // A picture of the page, laid over where it is: its canvases copied
  // across, which a copy leaves blank.
  function ghostOf(page) {
    const r = page.getBoundingClientRect()
    const ghost = page.cloneNode(true)
    const from = page.querySelectorAll('canvas'), to = ghost.querySelectorAll('canvas')
    from.forEach((c, i) => { try { to[i].width = c.width; to[i].height = c.height; to[i].getContext('2d').drawImage(c, 0, 0) } catch { /* a WebGL canvas: left blank */ } })
    // Whatever is moving — the bubbles drifting, a title fading in — held
    // where it is: a copy takes none of the animations along, and a bubble
    // copied without its drift jumped back to where it began.
    const all = [...page.querySelectorAll('*')], copies = ghost.querySelectorAll('*')
    for (const anim of page.getAnimations({ subtree: true })) {
      const t = anim.effect?.target
      const i = t ? all.indexOf(t) : -1
      const c = i >= 0 ? copies[i] : t === page ? ghost : null
      if (!c || c.dataset.held) continue
      c.dataset.held = '1'
      const cs = getComputedStyle(t)
      Object.assign(c.style, { animation: 'none', transition: 'none', transform: cs.transform, translate: cs.translate, scale: cs.scale, rotate: cs.rotate, opacity: cs.opacity })
    }
    ghost.classList.add('page-ghost')
    // The bubbles' CSS glass stands down while the WebGL glass draws them
    // (.lg-gl, on the page's root); the bubbles take that away as the page
    // they are on goes, and their copies, without it, showed the CSS rim
    // and shine around the drawn one. The copy keeps it for itself.
    if (document.documentElement.classList.contains('lg-gl')) ghost.classList.add('lg-gl')
    Object.assign(ghost.style, { position: 'fixed', left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, margin: '0', pointerEvents: 'none', zIndex: '1' })
    ghost.removeAttribute('id')
    return ghost
  }
}

const GROW_TIMING = { duration: GROW_MS, easing: 'cubic-bezier(0.45, 0.05, 0.2, 1)' }

// The shape at each step of the way, from the button's box to the screen's.
// Its corners round as the button's do and square off as it nears the
// screen — or, from a pill, stay a pill (half its height) until the last
// quarter of the way, so it opens as a pill.
function shapesFor(how, vw, vh) {
  const from = how.box
  const STEPS = how.pill ? 16 : 1
  const mix = (p, q, u) => p + (q - p) * u
  const shapes = []
  for (let i = 0; i <= STEPS; i += 1) {
    const u = i / STEPS
    const box = { l: mix(from.left, 0, u), t: mix(from.top, 0, u), w: mix(from.width, vw, u), h: mix(from.height, vh, u) }
    const square = Math.min(1, Math.max(0, (u - 0.75) / 0.25))
    const round = how.pill ? Math.min(box.w, box.h) / 2 * (1 - square * square * (3 - 2 * square)) : mix(how.round, 0, u)
    shapes.push({ ...box, round, u })
  }
  return shapes
}

// The same, through the browser's own page transitions (Safari 18 and
// Chromium): it takes a picture of the page being left and of the page
// arriving, and the arriving one is cut to the growing shape, the one left
// sinking back under it. Done by hand, the cut was made on the arriving
// page itself, and Safari does not cut what it has handed to the graphics
// chip — the glass on the page — so the page seemed to arrive at once,
// with no growing at all; a picture is cut like any other.
//
// The link is let go by clicking it again, inside the transition, so the
// router takes it from there as it would have; the picture of the arrival
// is taken once the new page is in and has been put back to its top. The
// link's own colour is laid over the arriving page at first, clearing as
// it opens — the lit link itself seeming to open.
function growWithin(a, how) {
  const root = document.getElementById('root')
  const html = document.documentElement
  // the page that grows takes the wallpaper up where this one shows it, so
  // what is round the growing shape and what is in it are the one pattern
  handWallOn(root.querySelector('.home-backdrop'), 0)
  // The arriving picture cut to the link's shape from its very first frame,
  // by the stylesheet, before the script's animation takes it over: Safari
  // showed it whole for a frame or two before the animation was attached —
  // the page there, gone, then growing.
  {
    const vw = window.innerWidth, vh = window.innerHeight
    const b = shapesFor(how, vw, vh)[0]
    html.style.setProperty('--grow-from', `inset(${b.t}px ${vw - (b.l + b.w)}px ${vh - (b.t + b.h)}px ${b.l}px round ${b.round}px)`)
  }
  html.classList.add('vt-grow')
  const tint = document.createElement('div')
  tint.className = 'page-grow-tint'
  let arrived
  const there = new Promise((r) => { arrived = r })
  const mo = new MutationObserver((changes) => {
    // The picture of the arrival is taken once the new page is in and back at
    // its top. The screen is held still until then, so not a moment longer:
    // a set 40ms here was a stall at the start of every page's opening. Most
    // often the page is at the top already; otherwise it is, a moment later.
    if (changes.some((c) => [...c.addedNodes].some((n) => n.nodeType === 1))) {
      mo.disconnect()
      const since = performance.now()
      const ready = () => (window.scrollY < 1 || performance.now() - since > 40 ? arrived() : setTimeout(ready, 4))
      setTimeout(ready, 0)
    }
  })
  const turn = document.startViewTransition(() => {
    mo.observe(root, { childList: true })
    document.body.appendChild(tint)
    // Through the router directly, not by clicking the link again: by now a
    // link in a dropdown has gone with its menu (the transition's layer over
    // the page takes the pointer, and the menu closes), and a click on a
    // link no longer in the page is a full load of the next page — no
    // transition, and the site started over.
    const go = window.__siteNavigate
    if (go) {
      const base = (import.meta.env.BASE_URL || '/').replace(/\/$/, '')
      const url = new URL(a.href, location.href)
      go(url.pathname.slice(base.length) + url.search + url.hash || '/')
    } else {
      a.dataset.grown = '1'
      a.click()
    }
    // nothing came (a click its own handler stopped): the picture is taken anyway
    return Promise.race([there, new Promise((r) => setTimeout(r, 1500))])
  })
  turn.ready.then(() => {
    const vw = window.innerWidth, vh = window.innerHeight
    const shapes = shapesFor(how, vw, vh)
    html.animate(shapes.map((b) => ({
      offset: b.u,
      clipPath: `inset(${b.t}px ${vw - (b.l + b.w)}px ${vh - (b.t + b.h)}px ${b.l}px round ${b.round}px)`,
    // held at its end (the whole screen) until the transition is over: let go,
    // the picture fell back to the link's shape the stylesheet starts it
    // at, and the page being left showed again for a frame
    })), { ...GROW_TIMING, fill: 'forwards', pseudoElement: '::view-transition-new(root)' })
    // The page left sinks back by dimming and softening, not by fading or
    // shrinking: Safari draws the live page under the pictures, and an old
    // picture gone see-through or pulled in from the edges let the arriving
    // page show through it before its time
    html.animate([
      { filter: 'none' },
      { filter: 'brightness(0.78) blur(3px)' },
    ], { ...GROW_TIMING, fill: 'forwards', pseudoElement: '::view-transition-old(root)' })
  }).catch(() => {})
  turn.finished.finally(() => { mo.disconnect(); tint.remove(); html.classList.remove('vt-grow'); html.style.removeProperty('--grow-from'); delete a.dataset.grown })
}

// The page opening out of the link it was asked for from: clipped to the
// link's pill (or a card's own shape) at first, the pill widening to the whole screen and its
// corners squaring as it goes. Its edge is drawn by a rim laid over it on
// the same path — tinted like the lit link at first, so the link itself
// seems to open, clearing as it grows — since a page opening over one of
// the same colour has no edge of its own to see. Hidden for the frame
// before, while the scroll is put back to the top, so the box is measured
// where it will be.
function grow(el, how, ghost) {
  if (!how) { ghost?.remove(); return }
  const from = how.box
  const keep = { clipPath: el.style.clipPath, position: el.style.position, zIndex: el.style.zIndex, background: el.style.background }
  Object.assign(el.style, { clipPath: 'inset(0 0 100% 0)', position: keep.position || 'relative', zIndex: '2', background: keep.background || 'var(--bg)' })
  requestAnimationFrame(() => {
    const r = el.getBoundingClientRect()
    const vw = window.innerWidth, vh = window.innerHeight
    // the screen, in the page's own terms: nothing past it needs opening
    const T = Math.max(0, -r.top), B = Math.max(0, r.bottom - vh)
    const timing = GROW_TIMING
    const shapes = shapesFor(how, vw, vh)
    const STEPS = shapes.length - 1
    // the page clipped to it, in the page's own terms (only the screen's
    // part of the page is opened: nothing past it needs to be)
    const a = el.animate(shapes.map((b) => ({
      offset: b.u,
      clipPath: b.u === 1
        ? `inset(${T}px 0px ${B}px 0px round 0px)`
        : `inset(${b.t - r.top}px ${r.width - (b.l + b.w - r.left)}px ${r.height - (b.t + b.h - r.top)}px ${b.l - r.left}px round ${b.round}px)`,
    })), timing)
    const rim = document.createElement('div')
    rim.className = 'page-grow-rim'
    document.body.appendChild(rim)
    // the fill clears by a little past half way, and the rim with it at the end
    const fillAt = (u) => Math.max(0, 0.9 * (1 - u / 0.55))
    const rimFrames = shapes.map((b) => ({ offset: b.u, left: `${b.l}px`, top: `${b.t}px`, width: `${b.w}px`, height: `${b.h}px`, borderRadius: `${b.round}px`, '--fill': fillAt(b.u), opacity: b.u <= 0.55 ? 1 : 1 - (b.u - 0.55) / 0.45 }))
    if (STEPS === 1) rimFrames.splice(1, 0, { offset: 0.55, '--fill': 0, opacity: 1 })
    rim.animate(rimFrames, { ...timing, fill: 'forwards' })
    el.style.clipPath = keep.clipPath
    const done = () => { ghost?.remove(); rim.remove(); Object.assign(el.style, { position: keep.position, zIndex: keep.zIndex, background: keep.background }) }
    a.onfinish = done
    a.oncancel = done
  })
}
