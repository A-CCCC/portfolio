// src/components/ThemeToggle.jsx
import { useState, useEffect, useRef } from 'react'
import { flushSync } from 'react-dom'
import { Sun, Moon, TreePine } from 'lucide-react'
import Snowfall from './Snowfall'
import { canPlay, burstInto, globeAway, fxBusy, afterFx } from './xmas-switch'
import { warmSnow } from './wallpaper'

// Christmas a theme of its own: the dark page in the season's colours, with
// snow falling, lights and canes on the boxes, and the hat on the circle
const options = [
  { value: 'christmas', Icon: TreePine, label: 'Holiday mode', fill: 'none' },
  { value: 'auto',  symbol: '◐',   label: 'Auto'  },
  { value: 'light', Icon: Sun,     label: 'Light', fill: 'currentColor' },
  { value: 'dark',  Icon: Moon,    label: 'Dark',  fill: 'none' },
]

const ITEM = 36   // button height
const GAP = 4     // gap between buttons
// How long the menu takes to fold back into the circle (.theme-menu-leaving);
// it is kept on the page that long after the pointer has gone.
const FOLD_MS = 200

// Kept in step with the snippet in index.html, which reads the same key before
// the page is painted.
const STORE_KEY = 'theme'
// (where Christmas was kept when it was worn over a theme: read once, as
// the Christmas theme, and cleared)
const OLD_FESTIVE_KEY = 'festive'

const savedTheme = () => {
  // Storage throws in private windows and when it is full, and a theme is not
  // worth a blank page.
  try {
    if (localStorage.getItem(OLD_FESTIVE_KEY) === 'christmas') return 'christmas'
    const saved = localStorage.getItem(STORE_KEY)
    if (saved === 'light' || saved === 'dark' || saved === 'auto' || saved === 'christmas') return saved
  } catch { /* fall through to auto */ }
  return 'auto'
}

// A theme put on the page: Christmas is the dark page with the season's
// dress over it (data-festive, which the season's colours, snow, lights and
// glass all look for)
const wear = (value) => {
  const root = document.documentElement
  root.setAttribute('data-theme', value === 'christmas' ? 'dark' : value)
  if (value === 'christmas') root.setAttribute('data-festive', 'christmas')
  else root.removeAttribute('data-festive')
}

// The Santa hat's fur (see the hat below): the brim one smooth rounded band
// along a curve that follows the top of the circle, as a brim sits round a
// head, and the bobble a round ball at the tip
const BRIM = 'M 5 33 Q 28 18 51 33'
const BOBBLE = { x: 57.2, y: 31.5, r: 5.2 }
const INK = '#3b0c15'           // the hat's outline, drawn as a cartoon's is

// Anyone here in the holidays (mid November to early January) not yet in
// holiday mode is asked once whether they would like it — whether or not
// they have been before: every visit keeps its theme (auto, at the least),
// so asking only those with none kept asked no one who had ever been
const ASKED_KEY = 'holiday-asked'
const inSeason = (() => {
  if (typeof window === 'undefined') return false
  const now = new Date(), m = now.getMonth(), d = now.getDate()
  return (m === 10 && d >= 15) || m === 11 || (m === 0 && d <= 6)
})()
const firstInSeason = (() => {
  if (typeof window === 'undefined') return false
  const season = inSeason
  try {
    return season && localStorage.getItem(ASKED_KEY) === null && savedTheme() !== 'christmas'
  } catch { return false }
})()

export default function ThemeToggle() {
  const [theme, setTheme] = useState(savedTheme)
  const festive = theme === 'christmas'
  const [open, setOpen] = useState(false)
  // the season's snow on the wallpaper made ready while the page is idle, so
  // putting the season on does not stall its show: soon after the page
  // opens in the holidays, and whenever the menu is opened
  useEffect(() => {
    if (festive || !inSeason) return
    const t = setTimeout(() => warmSnow(), 2500)
    return () => clearTimeout(t)
  }, [festive])
  // (and its drifts, which take longer, once it is likely to be put on: the
  // menu open, or the question asked)
  useEffect(() => { if (open && !festive) warmSnow(false, true) }, [open, festive])
  // Still on the page while it folds away, after `open` has gone false
  const [shown, setShown] = useState(false)
  // Whether a theme has been chosen here: the icon turns in for a choice,
  // not for every page that loads
  const [chosen, setChosen] = useState(false)
  const [hoverIndex, setHoverIndex] = useState(null)
  const [circleHover, setCircleHover] = useState(false)
  // the first-visit question (above), a moment after the page has opened
  const [asking, setAsking] = useState(false)
  useEffect(() => {
    if (!firstInSeason) return undefined
    const timer = setTimeout(() => setAsking(true), 2600)
    return () => clearTimeout(timer)
  }, [])
  useEffect(() => { if (asking && !festive) warmSnow(false, true) }, [asking, festive])
  const answer = (yes) => {
    setAsking(false)
    try { localStorage.setItem(ASKED_KEY, '1') } catch { /* asked again next time */ }
    if (yes) { setChosen(true); choose('christmas') }
  }

  useEffect(() => {
    wear(theme)
    try {
      localStorage.setItem(STORE_KEY, theme)
      localStorage.removeItem(OLD_FESTIVE_KEY)
    } catch { /* the choice simply will not survive a reload */ }
  }, [theme])

  // On a phone, tucked away while the page is scrolled down, back on the
  // way up or at either end (see .theme-tucked); and on one on its side,
  // where it stands over a good part of the little height there is (the
  // two of useIsPhone.js's PHONE and SHORT)
  const [tucked, setTucked] = useState(false)
  useEffect(() => {
    const phone = window.matchMedia('(max-width: 700px), (max-height: 520px) and (min-width: 560px)')
    let last = window.scrollY
    const look = () => {
      const y = window.scrollY
      // (at the foot only once it is reached: coming back short of it, it
      // stood over the footer's address as that went by under it)
      const end = y < 80 || y + window.innerHeight > document.documentElement.scrollHeight - 4
      if (!phone.matches || end) setTucked(false)
      else if (y > last + 6) setTucked(true)
      else if (y < last - 6) setTucked(false)
      last = y
    }
    window.addEventListener('scroll', look, { passive: true })
    return () => window.removeEventListener('scroll', look)
  }, [])

  useEffect(() => {
    if (open) { setShown(true); return undefined }
    const timer = setTimeout(() => setShown(false), FOLD_MS)
    return () => clearTimeout(timer)
  }, [open])

  // A new theme, under the browser's own cross-fade where there is one: a
  // picture of the page as it was fading into the page as it is, drawn by
  // the graphics chip. Easing forty colours across every element instead,
  // a frame at a time — and the glass redrawn with them — was more than a
  // phone could keep up with. Under it the page turns at once
  // (html.theme-snap). Where there is no such fade, the colours ease as before.
  const choose = (value) => {
    // (one of the holiday shows playing: this choice once it is over, made
    // then as it would be, against the theme it has left)
    if (fxBusy()) { afterFx(() => chooseRef.current(value)); return }
    const root = document.documentElement
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (value === theme || !document.startViewTransition || still) { setTheme(value); return }
    // into holiday mode out of a bursting ornament, and out of it into a
    // snow globe (xmas-switch.js)
    const apply = () => { flushSync(() => setTheme(value)); wear(value) }
    if (canPlay() && value === 'christmas') { burstInto(apply); return }
    if (canPlay() && theme === 'christmas') { globeAway(apply); return }
    root.classList.add('theme-snap')
    const turn = document.startViewTransition(() => {
      flushSync(() => setTheme(value))
      wear(value)
    })
    turn.finished.finally(() => root.classList.remove('theme-snap'))
  }

  const chooseRef = useRef(choose)
  useEffect(() => { chooseRef.current = choose })

  // A touch screen has no hover to open the menu with, and a tap on the
  // circle used to turn the page light or dark with the menu never in
  // reach, Holiday mode in it: there a tap on the circle opens the menu (and
  // shuts it again), a tap on a choice chooses, and a tap anywhere else puts
  // it away. Known by the pointer that arrived, before the mouse events a
  // tap brings with it, which are no pointer coming or going and are let go.
  const touched = useRef(false)
  const pointed = (e) => { touched.current = e.pointerType !== 'mouse' }
  useEffect(() => {
    if (!open) return undefined
    const away = (e) => { if (touched.current && !e.target.closest?.('.theme-switch')) { setOpen(false); setHoverIndex(null) } }
    document.addEventListener('pointerdown', away)
    return () => document.removeEventListener('pointerdown', away)
  }, [open])

  // A click on the circle itself turns to whichever of light and dark is
  // not showing — from Auto, the opposite of what Auto is showing — with a
  // swell of the circle and a ring of light let go from it (.theme-flip)
  const [flips, setFlips] = useState(0)
  const flip = () => {
    if (touched.current) { setOpen((was) => !was); return }
    const showingDark = theme === 'dark' || theme === 'christmas' || (theme === 'auto' && window.matchMedia('(prefers-color-scheme: dark)').matches)
    setChosen(true)
    setFlips((n) => n + 1)
    setOpen(false)
    choose(showingDark ? 'light' : 'dark')
  }

  const current = options.find((o) => o.value === theme)

  return (
    <>
    {asking && (
      <div className="glass glass-vivid nav-glass holiday-ask" role="dialog" aria-label="Holiday mode">
        <p className="holiday-ask-words">
          <TreePine size={18} strokeWidth={2} aria-hidden="true" />
          <span>Happy holidays! See the site in <b>holiday mode</b>?</span>
        </p>
        <div className="holiday-ask-choices">
          <button type="button" className="holiday-ask-yes" onClick={() => answer(true)}>Holiday mode</button>
          <button type="button" className="holiday-ask-no" onClick={() => answer(false)}>Not now</button>
        </div>
      </div>
    )}
    <div
      className={`theme-switch${tucked && !open ? ' theme-tucked' : ''}`}
      onPointerEnter={pointed}
      onPointerDown={pointed}
      onMouseEnter={() => { if (!touched.current) setOpen(true) }}
      onMouseLeave={() => { if (!touched.current) { setOpen(false); setHoverIndex(null) } }}
      style={{
        position: 'fixed',
        bottom: 24,
        left: 24,
        zIndex: 200,
        display: 'flex',
        flexDirection: 'column-reverse',
        alignItems: 'center',
        gap: 8,
      }}
    >

      {/* Collapsed circle — always visible */}
      <div
        key={`orb-${flips}`}
        className={`glass glass-vivid nav-glass theme-orb${flips ? ' theme-flip' : ''}`}
        role="button"
        tabIndex={0}
        aria-label={`Switch to ${(theme === 'dark' || theme === 'christmas' || (theme === 'auto' && typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches)) ? 'light' : 'dark'} mode`}
        onClick={flip}
        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); touched.current = false; flip() } }}
        onMouseEnter={() => setCircleHover(true)}
        onMouseLeave={() => setCircleHover(false)}
        style={{
          width: 44,
          height: 44,
          borderRadius: '50%',
          '--lg-tint': circleHover ? 'var(--hover)' : undefined,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: '1.1rem',
          color: 'var(--text)',
          cursor: 'pointer',
          transition: 'background 0.2s ease',
        }}
      >
        {/* Keyed by the theme, so a new choice is a new icon and turns in
            (.theme-icon) rather than simply replacing the old one */}
        <span key={theme} className={chosen ? 'theme-icon' : undefined} style={{ display: 'inline-flex' }}>
          {current.Icon
            ? <current.Icon size={20} strokeWidth={2} fill={current.fill} />
            : <span style={{ fontSize: '1.1rem' }}>{current.symbol}</span>
          }
        </span>
      </div>

      {/* At Christmas, a Santa hat worn on the circle, put by while the menu is open */}
      {festive && (
        // A cartoon Santa hat worn on the circle as if it were a head (its
        // middle at (28, 42) here, its edge 22 out), every part outlined: a
        // smooth fur brim resting round the top of it, its ends just past
        // the sides, with a shadow where it sits; the red cap above, folding
        // over to the right with its tail hanging down past the brim's end,
        // a deeper red in the fold, and a round bobble on the tip
        <svg className={`theme-hat${open ? ' theme-hat-away' : ''}`} width="66" height="60" viewBox="0 0 66 60" aria-hidden="true">
          <path d="M9 29 C 9.5 16, 18 6.5, 30 5 C 41 3.6, 50 8.5, 54.5 16.5 C 57 21, 57.6 25.5, 56.6 30 C 55 25.8, 52.5 21.8, 49.2 19.6 C 47.4 18.4, 46.1 19.2, 45.7 21 C 45.2 23.5, 45.3 26, 46 28 Z" fill="#dc2a40" stroke={INK} strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M39 8 C 43.5 10.5, 46.3 14.5, 45.7 21 C 45.2 23.5, 45.3 26, 46 28 L 40 28 C 41.8 21, 42 14, 39 8 Z" fill="#a8172c" />
          <path d="M49.2 19.6 C 52.5 21.8, 55 25.8, 56.6 30 C 57.2 27, 57 24, 56 21.5 C 54 20, 51.6 19.4, 49.2 19.6 Z" fill="#b81c31" />
          <path d="M14 22 C 15.6 14, 21 8.8, 28.5 7.2" stroke="rgba(255,255,255,0.45)" strokeWidth="2" fill="none" strokeLinecap="round" />
          <path d={BRIM} fill="none" stroke="rgba(0,0,0,0.22)" strokeWidth="11" strokeLinecap="round" transform="translate(0 2.4)" />
          <path d={BRIM} fill="none" stroke={INK} strokeWidth="12.6" strokeLinecap="round" />
          <path d={BRIM} fill="none" stroke="#d8cfc4" strokeWidth="9.8" strokeLinecap="round" transform="translate(0 0.6)" />
          <path d={BRIM} fill="none" stroke="#fdfbf7" strokeWidth="8.6" strokeLinecap="round" transform="translate(0 -0.5)" />
          <circle cx={BOBBLE.x} cy={BOBBLE.y} r={BOBBLE.r + 1.4} fill={INK} />
          <circle cx={BOBBLE.x} cy={BOBBLE.y + 0.6} r={BOBBLE.r} fill="#d8cfc4" />
          <circle cx={BOBBLE.x - 0.3} cy={BOBBLE.y - 0.5} r={BOBBLE.r - 0.6} fill="#fdfbf7" />
        </svg>
      )}
      {festive && <Snowfall />}

      {/* Expanded menu — opens up out of the circle on hover, its choices
          arriving from the bottom up, and folds back down when left */}
      {shown && (
        <div className={`glass glass-vivid nav-glass theme-menu${open ? '' : ' theme-menu-leaving'}`} style={{
          position: 'relative',
          display: 'flex',
          flexDirection: 'column',
          gap: GAP,
          padding: 4,
          borderRadius: 22,
        }}>

          {/* Sliding highlight */}
          <div style={{
            position: 'absolute',
            top: 4,
            left: 4,
            right: 4,
            height: ITEM,
            borderRadius: '50%',
            background: 'var(--hover)',
            opacity: hoverIndex === null ? 0 : 1,
            transform: `translateY(${(hoverIndex ?? 0) * (ITEM + GAP)}px)`,
            transition: 'transform 0.25s ease, opacity 0.2s ease',
            pointerEvents: 'none',
          }} />


          {options.map((option, index) => (
            <button
              key={option.value}
              onClick={() => { if (asking) answer(false); if (option.value !== theme) setChosen(true); choose(option.value); setOpen(false) }}
              onMouseEnter={() => setHoverIndex(index)}
              aria-label={option.label}
              className="theme-option"
              style={{
                '--from-bottom': options.length - 1 - index,
                position: 'relative',
                width: ITEM,
                height: ITEM,
                borderRadius: '50%',
                border: 'none',
                cursor: 'pointer',
                fontSize: '1rem',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'var(--text)',
                background: 'transparent',
                zIndex: 1,
              }}
            >
              {option.Icon
                ? <option.Icon size={18} strokeWidth={2} fill={option.fill} />
                : <span style={{ fontSize: '1rem' }}>{option.symbol}</span>
              }
            </button>
          ))}
        </div>
      )}
    </div>
    </>
  )
}
