// src/components/TanksGame.jsx
//
// A tank game in the spirit of Wii Play's: your tank against rounds of
// enemy tanks in an arena seen from above, shells that bounce off the
// walls, and mines. Drive with WASD or the arrow keys, aim with the mouse,
// click to fire, space (or right click) to lay a mine; F for full screen.
// While a game is on the mouse is kept in the arena (the browser's pointer
// lock): Escape lets it go, and pauses. On a touch screen,
// two thumbs, the way mobile shooters like Brawl Stars do it: a stick under
// the left thumb to drive (wherever it goes down on the left half of the
// screen), and one under the right to aim — the shot's path shown, bounce
// and all, while it is held, and fired when it is let go; a quick tap there
// fires at the nearest tank in sight. One hit and a tank is gone, yours included: three lives, and one
// more every fifth round. Twelve arenas are made by hand (tanks-rules.js), and
// after them they come round again, turned about, with new enemies in them.
//
// People can also play each other, each at their own computer: one against
// one, queued on the server (worker/src/tanks.js), which pairs them; or two
// against one (the one taking three hits), or every one for themselves (two
// to four), from a lobby of seats where each picks their place. The server
// runs the match on these same rules and sends each screen what happens,
// first to five rounds. And
// a shop: the coins a game earns buy tanks built after the enemies (the
// rocket tank's missiles, the banker's two bounces, the sapper's mines, the
// hunter), to drive in the rounds or bring to a match.
//
// Drawn in the site's own look rather than Wii Play's: the arena floor the
// page's colour, its walls blocks of the bright glass, the tanks the site's
// colours. Its sounds are made as it plays (Web Audio), and can be turned off.
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { TYPE } from '../styles/type'
import { useIsTouch, useIsShort } from '../hooks/useIsPhone'
import * as R from './tanks-rules'
import { floorPaper } from './wallpaper'
import TankIcon from './TankIcon'

const S = 40                          // px a square, before the screen's own scaling
// The arena seen as Wii Play's is, from above and in front, the camera
// tipped forward: the floor foreshortened (by TILT_C), and anything with
// height rising up the screen (by TILT_S for each square of height). The
// blocks stand BLOCK_H squares high, and a wall of them BORDER thick goes
// round the arena.
const TILT_C = 0.8
// how high off the floor the barrels are, and the shells fly (in squares):
// the aim taken at that height, so a shell passes under the pointer
const BARREL_Z = 0.38
const TILT_S = 0.6
const BLOCK_H = 0.8
const BORDER = 0.6
// the canvas, in px before scaling, lying down or stood on end
const viewOf = (up) => {
  const across = (up ? R.ROWS : R.COLS) + BORDER * 2, along = (up ? R.COLS : R.ROWS) + BORDER * 2
  return { w: across * S, h: (along * TILT_C + BLOCK_H * TILT_S) * S, across: up ? R.ROWS : R.COLS, along: up ? R.COLS : R.ROWS }
}
const VIEW = { flat: viewOf(false), up: viewOf(true) }
const BEST_KEY = 'tanks-best'
const SOUND_KEY = 'tanks-sound'
// The shop: the coins earned playing, the tanks bought with them, and the one
// driven; and what earns them (each enemy tank, each round cleared, each
// round won one against one, and the match won)
const COINS_KEY = 'tanks-coins'
const OWNED_KEY = 'tanks-owned'
const CHOSEN_KEY = 'tanks-chosen'
// (whether the final boss has been beaten here, which puts the minigun on sale)
const BOSS_KEY = 'tanks-boss-beaten'
// how many of the enemies' artillery you have destroyed (five, and yours is for sale)
const ARTY_KEY = 'tanks-artillery-kills'
// On the dev server (localhost) coins without end, to try every tank: none
// spent, none kept, the count left as it was for the built site (and a
// picker to go straight to any round)
const UNLIMITED = import.meta.env.DEV
// a kind of tank, more than one (artillery the same either way)
const many = (name) => (name === 'Artillery' ? name : name.endsWith('y') ? `${name.slice(0, -1)}ies` : `${name}s`)
const coinsSaid = (n, word) => (n === Infinity ? `∞ ${word}s` : `${n} ${n === 1 ? word : `${word}s`}`)
const EARN = { kill: 1, clear: 2, round: 3, match: 5, boss: 15 }
const readStore = (key, fallback) => { try { const v = localStorage.getItem(key); return v == null ? fallback : JSON.parse(v) } catch { return fallback } }
const writeStore = (key, v) => { try { localStorage.setItem(key, JSON.stringify(v)) } catch { /* kept for this visit only */ } }
// a tank's numbers, for its place in the shop
const statsOf = (k) => [
  `Speed ${k.speed.toFixed(1)}`,
  k.rounds ? `${k.rounds} shells, ${k.reloadEach} s to reload each` : k.maxShells === Infinity ? 'unlimited shells' : `${k.maxShells} ${k.shellSpeed > 7 ? 'missiles' : 'shells'}`,
  k.lob ? `over walls, ${k.range} squares` : k.bounces === 0 ? 'no bounce' : k.bounces === 1 ? '1 bounce' : `${k.bounces} bounces`,
  k.mines === 0 ? 'no mines' : `${k.mines} ${k.mines === 1 ? 'mine' : 'mines'}`,
  ...(k.auto ? ['holds fire'] : []),
  ...(k.tough > 1 ? [`missiles take ${k.tough} hits`] : []),
  ...(k.hp > 1 ? [`takes ${k.hp} hits`] : []),
  ...(k.bossHit > 1 ? [`${k.bossHit}× on the boss`] : []),
].join('  ·  ')
// who is in a seat online, as the player in `me` sees them
const seatLabel = (mode, side, me) => (side === me
  ? 'You'
  : mode === '2v1'
    ? (R.MODES['2v1'].teams[side] === R.MODES['2v1'].teams[me] ? 'Teammate' : 'Them')
    : mode === 'ffa' ? `Player ${side + 1}` : 'Them')
// One against one: the server that pairs players and runs the match
// (worker/src/tanks.js), on the site's own domain wherever the page is served
// from (VITE_TANKS_SERVER to try a local one, ws://localhost:8799)
const SERVER = import.meta.env.VITE_TANKS_SERVER
  || (typeof location !== 'undefined' && location.hostname.endsWith('acsolutiondesigns.com') ? `wss://${location.host}` : 'wss://www.acsolutiondesigns.com')
const BEHIND = 80                     // ms the screen is drawn behind the server's newest state, to glide between them
const SEND_EVERY = 50                 // ms between sendings of what you are pressing
// A screen taller than it is wide has the arena stood on end, you at the
// bottom, so it is as big as the screen allows (the rules never know: only
// the drawing, and which way the controls point, turn with it)
const TALL = '(max-aspect-ratio: 4/5)'
const LIVES = 3
const MAX_LIVES = 9

const readBest = () => { try { return Number(localStorage.getItem(BEST_KEY)) || 0 } catch { return 0 } }
const saveBest = (n) => { try { localStorage.setItem(BEST_KEY, String(n)) } catch { /* kept for this visit only */ } }

// Any CSS colour the site uses (a hex, an rgb(), a color-mix() or a
// var() resolved to one) as its red, green and blue, read back off a canvas
const probe = typeof document !== 'undefined' ? document.createElement('canvas').getContext('2d', { willReadFrequently: true }) : null
const channels = new Map()
function rgbOf(colour) {
  if (channels.has(colour)) return channels.get(colour)
  probe.canvas.width = 1; probe.canvas.height = 1
  probe.clearRect(0, 0, 1, 1)
  probe.fillStyle = '#888888'
  probe.fillStyle = colour
  probe.fillRect(0, 0, 1, 1)
  const [r, g, b] = probe.getImageData(0, 0, 1, 1).data
  const out = [r, g, b]
  channels.set(colour, out)
  return out
}
// A colour lighter (k > 0) or darker (k < 0), for the tanks' parts
function shade(colour, k) {
  const ch = rgbOf(colour).map((c) => Math.round(k < 0 ? c * (1 + k) : c + (255 - c) * k))
  return `rgb(${ch.join(',')})`
}
const rgba = (colour, a) => `rgba(${rgbOf(colour).join(', ')}, ${a})`
// (between two colours as [r, g, b], k of the way: the minigun's barrels
// heating; and a colour lighter or darker as [r, g, b], as shade() makes it)
const mix = (a, b, k) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * k)).join(',')})`
const shadeOf = (colour, k) => rgbOf(colour).map((c) => (k < 0 ? c * (1 + k) : c + (255 - c) * k))

// The sounds, made rather than loaded: a shot's thump, a shell's tick off a
// wall, a mine set down, two shells meeting, and a blast
function makeSounds() {
  let ac = null, noise = null
  const ready = () => {
    if (!ac) {
      const AC = window.AudioContext || window.webkitAudioContext
      if (!AC) return null
      ac = new AC()
      noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate)
      const d = noise.getChannelData(0)
      for (let i = 0; i < d.length; i += 1) d[i] = Math.random() * 2 - 1
    }
    if (ac.state === 'suspended') ac.resume()
    return ac
  }
  const tone = (freq, to, len, vol, type = 'square') => {
    const a = ready(); if (!a) return
    const o = a.createOscillator(), g = a.createGain(), t = a.currentTime
    o.type = type
    o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(to, t + len)
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + len)
    o.connect(g).connect(a.destination); o.start(t); o.stop(t + len + 0.02)
  }
  const hiss = (len, vol, cut, to = cut) => {
    const a = ready(); if (!a) return
    const n = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain(), t = a.currentTime
    n.buffer = noise
    f.type = 'lowpass'; f.frequency.setValueAtTime(cut, t); f.frequency.exponentialRampToValueAtTime(to, t + len)
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + len)
    n.connect(f).connect(g).connect(a.destination); n.start(t); n.stop(t + len + 0.02)
  }
  return {
    wake: ready,
    fire: (fast) => { hiss(0.12, 0.22, fast ? 5000 : 2600, 400); tone(fast ? 420 : 220, 70, 0.12, 0.12, 'triangle') },
    bounce: () => tone(1400, 900, 0.05, 0.05, 'square'),
    // (the minigun's barrels overheated: a hiss and a falling whine; cold
    // again: a small ping)
    overheat: () => { hiss(0.9, 0.2, 3200, 500); tone(520, 140, 0.5, 0.06, 'sawtooth') },
    cooled: () => tone(1300, 1700, 0.09, 0.05, 'sine'),
    // (the boss hit, and still going: a heavy clang)
    hurt: () => { tone(260, 90, 0.25, 0.14, 'square'); hiss(0.2, 0.15, 3000, 600) },
    clink: () => { tone(2200, 1600, 0.08, 0.06, 'triangle'); hiss(0.06, 0.08, 6000) },
    mine: () => tone(520, 760, 0.1, 0.07, 'sine'),
    boom: () => { hiss(0.7, 0.5, 1800, 60); tone(110, 30, 0.6, 0.35, 'sine') },
    win: () => { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, f, 0.16, 0.08, 'triangle'), i * 110)) },
    lose: () => { [392, 330, 262].forEach((f, i) => setTimeout(() => tone(f, f * 0.97, 0.22, 0.08, 'triangle'), i * 160)) },
  }
}

const AIM_REACH = 9                   // squares: how far from your tank the crosshair goes
const AIM_DOTS = 12                   // the dots from the barrel to the crosshair
const STICK = 52                     // px: how far a thumb pushes a stick to its full
const AIMED = 16                      // px the aiming thumb moves before it is aiming, not tapping

const GAME_KEYS = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'])

export default function TanksGame() {
  const touch = useIsTouch()
  const short = useIsShort()
  const [upright, setUpright] = useState(() => typeof window !== 'undefined' && window.matchMedia(TALL).matches)
  const uprightRef = useRef(upright)
  const fullRef = useRef(false)
  useEffect(() => {
    const mq = window.matchMedia(TALL)
    const look = () => setUpright(mq.matches)
    mq.addEventListener('change', look)
    return () => mq.removeEventListener('change', look)
  }, [])
  const canvasRef = useRef(null)
  const game = useRef(null)
  const input = useRef({ keys: new Set(), pointer: null, fire: false, firing: false, mine: false, move: null, aim: null, aimAngle: null })
  const pageRef = useRef(null)
  const stageRef = useRef(null)
  // Full screen: the browser's own where it has it, or else (an iPhone, which
  // keeps it for video) the game laid over the whole window
  const [full, setFull] = useState(false)
  useEffect(() => {
    const on = () => setFull(!!document.fullscreenElement)
    document.addEventListener('fullscreenchange', on)
    return () => document.removeEventListener('fullscreenchange', on)
  }, [])
  const toggleFull = () => {
    if (full) {
      if (document.fullscreenElement) document.exitFullscreen?.()
      else setFull(false)
      return
    }
    const el = stageRef.current
    if (el?.requestFullscreen && document.fullscreenEnabled) el.requestFullscreen({ navigationUI: 'hide' }).catch(() => setFull(true))
    else setFull(true)
  }
  // F, for full screen, either way
  const toggleRef = useRef(toggleFull)
  useEffect(() => { toggleRef.current = toggleFull })
  useEffect(() => {
    const key = (e) => {
      if (e.code !== 'KeyF' || e.repeat || e.metaKey || e.ctrlKey || e.altKey) return
      e.preventDefault()
      toggleRef.current()
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [])
  useEffect(() => {
    if (!full || document.fullscreenElement) return undefined
    // (laid over the window: the page held still under it, and Escape to leave)
    const root = document.documentElement, was = root.style.overflow
    root.style.overflow = 'hidden'
    const key = (e) => { if (e.code === 'Escape') setFull(false) }
    window.addEventListener('keydown', key)
    return () => { root.style.overflow = was; window.removeEventListener('keydown', key) }
  }, [full])
  const stickRefs = useRef({ move: null, aim: null })
  const [hud, setHud] = useState({
    phase: 'ready', round: 1, lives: LIVES, left: 1, kinds: [], extra: false, kills: 0,
    mode: 'solo', vphase: 'off', score: [0, 0], side: 0, winner: null, want: [false, false], brought: ['glass', 'glass'], vround: 0,
    vmode: '1v1', team: 0, lobby: null, leftSide: null,
  })
  // the shop: coins, the tanks bought, and the one driven
  const [coins, setCoins] = useState(() => (UNLIMITED ? Infinity : Number(readStore(COINS_KEY, 0)) || 0))
  const [owned, setOwned] = useState(() => { const o = readStore(OWNED_KEY, ['glass']); return Array.isArray(o) ? o : ['glass'] })
  const [beaten, setBeaten] = useState(() => readStore(BOSS_KEY, false) === true)
  const beatenRef = useRef(beaten)
  const [artyKills, setArtyKills] = useState(() => Number(readStore(ARTY_KEY, 0)) || 0)
  const artyRef = useRef(artyKills)
  // (a tank for sale only once it has been earned: the minigun by beating the
  // boss, the artillery by destroying `earnedBy` of the enemy's)
  const locked = (k) => (k.afterBoss && !beaten) || (k.earnedBy && artyKills < k.earnedBy.n)
  const [chosen, setChosen] = useState(() => { const c = readStore(CHOSEN_KEY, 'glass'); return R.GARAGE[c] ? c : 'glass' })
  const chosenRef = useRef(chosen)
  const [shop, setShop] = useState(false)
  const shopRef = useRef(false)
  useEffect(() => { shopRef.current = shop }, [shop])
  const drive = (id) => {
    setChosen(id); chosenRef.current = id; writeStore(CHOSEN_KEY, id)
    game.current?.setTank()
  }
  const buy = (id) => {
    const k = R.GARAGE[id]
    if (!k || owned.includes(id) || coins < k.price || locked(k)) return
    const left = coins - k.price
    setCoins(left); if (!UNLIMITED) writeStore(COINS_KEY, left)
    const now = [...owned, id]
    setOwned(now); writeStore(OWNED_KEY, now)
    drive(id)
  }
  const [best, setBest] = useState(readBest)
  const [sound, setSound] = useState(() => { try { return localStorage.getItem(SOUND_KEY) !== 'off' } catch { return true } })
  const soundOn = useRef(sound)
  useEffect(() => { soundOn.current = sound }, [sound])
  const toggleSound = () => setSound((on) => {
    try { localStorage.setItem(SOUND_KEY, on ? 'off' : 'on') } catch { /* this visit only */ }
    return !on
  })

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')
    let pal = null
    const hues = new Map()
    const palette = () => {
      const css = getComputedStyle(document.documentElement)
      const v = (n, f) => css.getPropertyValue(n).trim() || f
      const root = document.documentElement
      const dark = root.dataset.theme === 'dark' || ((root.dataset.theme === 'auto' || !root.dataset.theme) && matchMedia('(prefers-color-scheme: dark)').matches)
      hues.clear()
      channels.clear()
      return {
        dark,
        bg: v('--bg', dark ? '#0c162a' : '#ffeed8'),
        text: v('--text', dark ? '#e8eefc' : '#222222'),
        a: v('--vivid-a', dark ? '#4f94ff' : '#ffd23f'),
        b: v('--vivid-b', dark ? '#3ccf78' : '#ff8c5a'),
        shadow: dark ? '#000000' : '#78401a',
        resolve: (h) => {
          if (!hues.has(h)) { const m = /^var\((--[\w-]+)\)$/.exec(h); hues.set(h, m ? v(m[1], '#888888') : h) }
          return hues.get(h)
        },
      }
    }
    // The floor: a stretch of the site's own wallpaper (as the home page and
    // the hubs wear it), somewhere on the pattern this visit wears, the
    // arena's shape; drawn again for the other theme
    let floorImg = null
    const floorAt = { x: Math.random() * 400 - 400, y: Math.random() * 1000 }
    const loadFloor = () => {
      const dark = pal.dark
      const img = new Image()
      img.onload = () => { if (pal.dark === dark) floorImg = img }
      img.src = floorPaper(dark, floorAt.x, floorAt.y, 400, (400 * R.ROWS) / R.COLS, R.COLS * S * 2, R.ROWS * S * 2)
    }
    let dpr = 1
    const fit = () => {
      const up = uprightRef.current
      // drawn at the size it is shown (bigger in full screen), at the
      // screen's own pixel density
      const v = up ? VIEW.up : VIEW.flat
      const shown = canvas.getBoundingClientRect().width || v.w
      const r = Math.min(3, (window.devicePixelRatio || 1) * Math.max(1, shown / v.w))
      canvas.width = Math.round(v.w * r); canvas.height = Math.round(v.h * r)
      dpr = r
      const was = pal?.dark
      pal = palette()
      if (was !== pal.dark) loadFloor()
    }
    fit()
    window.addEventListener('resize', fit)
    // (the theme switched while playing: the colours again)
    const themeWatch = new MutationObserver(() => { const was = pal.dark; pal = palette(); if (was !== pal.dark) loadFloor() })
    themeWatch.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })

    // --- the game around the rules: rounds, lives, and what is shown ---
    const G = {
      phase: 'ready', round: 1, lives: LIVES, timer: 0, extra: false, kills: 0,
      rows: R.arenaFor(1), world: null, was: null, mode: 'solo',
    }
    G.world = R.newRound(G.rows, new Set(), chosenRef.current)
    game.current = G
    const sfx = makeSounds()
    const play = (name, ...a) => { if (soundOn.current) sfx[name](...a) }
    const earn = (n) => setCoins((c) => { const v = c + n; if (!UNLIMITED) writeStore(COINS_KEY, v); return v })
    // (the boss beaten: the minigun on sale from now on, and said so the first time)
    const beatBoss = () => {
      G.unlocked = !beatenRef.current
      beatenRef.current = true
      setBeaten(true); writeStore(BOSS_KEY, true)
    }
    // the enemies still in the round, by kind, for the banner that starts it
    const kinds = () => {
      const by = new Map()
      for (const t of G.world.tanks) {
        if (t.player || !t.alive) continue
        const k = by.get(t.type) || { name: t.kind.name, hue: t.kind.hue, n: 0 }
        k.n += 1
        by.set(t.type, k)
      }
      return [...by.values()]
    }
    const show = () => setHud({
      phase: G.phase, round: G.round, lives: G.lives, extra: G.extra, kills: G.kills, unlocked: !!G.unlocked, earned: G.earned || '',
      left: R.enemiesLeft(G.world), kinds: kinds(),
      mode: G.mode, vphase: V.phase, score: [...V.score], side: V.side, winner: V.winner, want: [...V.want], brought: [...V.brought], vround: V.round,
      vmode: V.mode, team: V.team, lobby: V.lobby, leftSide: V.leftSide,
    })
    const begin = (round, fresh) => {
      G.round = round
      G.earned = ''
      if (fresh) G.rows = R.arenaFor(round)
      // (the round again after you were hit: a boss you had hurt gets back
      // only half of what it had lost, rounded your way)
      const hurt = fresh ? [] : G.world.tanks.filter((t) => !t.player && t.kind.hp > 1 && t.alive && t.hp < t.kind.hp)
      G.world = R.newRound(G.rows, fresh ? new Set() : G.world.down, chosenRef.current)
      for (const was of hurt) {
        const t = G.world.tanks.find((n) => n.si === was.si)
        if (t) t.hp = was.hp + Math.floor((t.kind.hp - was.hp) / 2)
      }
      G.phase = 'intro'
      G.timer = 2
      G.extra = false
      show()
    }
    G.refit = () => { fit(); draw() }
    G.start = () => { G.lives = LIVES; G.kills = 0; begin(1, true) }
    // (the dev server's round picker: a new game from that round)
    G.startAt = (round) => { if (G.mode === 'solo') { G.lives = LIVES; G.kills = 0; begin(round, true) } }
    if (import.meta.env.DEV) { window.__tanks = G; G.begin = begin; G.input = input.current }   // (for trying rounds out while working on it)
    G.pause = (on) => {
      // (a match online goes on regardless: only the mouse is let go)
      if (G.mode === 'versus') { if (on) unlock(); return }
      if (on) unlock()
      if (on && G.phase !== 'paused' && G.phase !== 'ready' && G.phase !== 'over' && G.phase !== 'won') { G.was = G.phase; G.phase = 'paused'; show() }
      else if (!on && G.phase === 'paused') { G.phase = G.was; show() }
    }

    // (a tank chosen in the shop between games: on the arena at once)
    G.setTank = () => {
      if (G.mode === 'solo' && (G.phase === 'ready' || G.phase === 'over' || G.phase === 'won')) G.world = R.newRound(G.rows, new Set(), chosenRef.current)
    }

    // --- one against one, online ---
    // The match is run by the server (worker/src/tanks.js). Here what it sends
    // is drawn, a moment behind its newest so the tanks glide from one state to
    // the next (your turret turned to your mouse at once), and what you press
    // is sent back to it.
    const V = {
      ws: null, phase: 'off', side: 0, round: 0, score: [0, 0], winner: null, want: [false, false],
      // (the way to play, how many there are, and your side: two against one,
      // the two on the left are one side)
      mode: '1v1', n: 2, team: 0, lobby: null, leftSide: null,
      brought: ['glass', 'glass'], states: [], aim: null, sentAt: 0, fire: false, mine: false,
      // your own tank, driven here as you press (as in a round alone), and
      // where it was a moment ago, to check against the server's word for it
      me: null, hist: [], fix: { x: 0, y: 0 }, rtt: 100, pongs: 0, pingAt: 0, sentMove: '',
    }
    // who is in a seat, as you see them
    const seatName = (side) => seatLabel(V.mode, side, V.side)
    const shut = () => {
      const ws = V.ws
      V.ws = null
      if (ws) { ws.onclose = null; ws.onerror = null; ws.onmessage = null; try { ws.close() } catch { /* already gone */ } }
    }
    // (the line to the server gone, other than by the match ending)
    const lost = (ws) => () => {
      if (V.ws !== ws) return
      V.ws = null
      if (V.phase !== 'over' && V.phase !== 'left') { V.phase = 'error'; G.phase = 'vs'; unlock(); show() }
    }
    G.queue = () => {
      shut()
      if (soundOn.current) sfx.wake()
      Object.assign(V, { phase: 'queue', mode: '1v1', round: 0, score: [0, 0], winner: null, want: [false, false], states: [], lobby: null, leftSide: null })
      G.mode = 'versus'; G.phase = 'vs'
      unlock(); show()
      const ws = new WebSocket(`${SERVER}/api/tanks/queue`)
      V.ws = ws
      ws.onmessage = (m) => {
        const d = JSON.parse(m.data)
        if (d.type === 'matched') { shut(); join(d.room, d.side) }
      }
      ws.onclose = lost(ws); ws.onerror = lost(ws)
    }
    // two against one, or every one for themselves: the lobby of seats, who
    // is sat where, and a seat taken (with the tank you drive), given up, or
    // (every one for themselves, two or more sat down) the match started
    G.lobby = (mode) => {
      shut()
      if (soundOn.current) sfx.wake()
      Object.assign(V, { phase: 'lobby', mode, round: 0, score: [0, 0], winner: null, want: [], states: [], lobby: null, leftSide: null })
      G.mode = 'versus'; G.phase = 'vs'
      unlock(); show()
      const ws = new WebSocket(`${SERVER}/api/tanks/seats?mode=${mode}`)
      V.ws = ws
      ws.onmessage = (m) => {
        const d = JSON.parse(m.data)
        if (d.type === 'lobby') { V.lobby = { seats: d.seats, people: d.people }; show() }
        else if (d.type === 'matched') { shut(); join(d.room, d.side, d.mode, d.n) }
      }
      ws.onclose = lost(ws); ws.onerror = lost(ws)
    }
    const say = (o) => { if (V.phase === 'lobby' && V.ws?.readyState === 1) V.ws.send(JSON.stringify(o)) }
    G.sit = (seat) => say({ t: 'sit', seat, tank: chosenRef.current })
    G.stand = () => say({ t: 'stand' })
    G.startNow = () => say({ t: 'start' })
    const join = (room, side, mode = '1v1', n = 2) => {
      V.side = side; V.phase = 'joining'; V.states = []
      V.mode = mode; V.n = n; V.team = R.modeOf(mode).teams[side]
      V.score = Array(mode === 'ffa' ? n : 2).fill(0); V.want = Array(n).fill(false)
      show()
      const ws = new WebSocket(`${SERVER}/api/tanks/room/${room}?side=${side}&mode=${mode}&n=${n}&tank=${encodeURIComponent(chosenRef.current)}`)
      V.ws = ws
      ws.onmessage = (m) => heard(JSON.parse(m.data))
      ws.onclose = lost(ws); ws.onerror = lost(ws)
    }
    G.leave = () => {
      shut()
      V.phase = 'off'; G.mode = 'solo'
      G.phase = 'ready'; G.round = 1; G.rows = R.arenaFor(1)
      G.world = R.newRound(G.rows, new Set(), chosenRef.current)
      unlock(); show()
    }
    G.vs = V
    G.rematch = () => { if (V.ws?.readyState === 1) V.ws.send(JSON.stringify({ t: 'rematch' })) }
    const heard = (d) => {
      // (the other never came into the room: back in the queue for someone else)
      if (d.type === 'no-show') { if (V.mode === '1v1') G.queue(); else G.lobby(V.mode); return }
      if (d.type === 'left') { shut(); V.phase = 'left'; V.leftSide = d.side ?? null; G.phase = 'vs'; unlock(); show(); return }
      if (d.type === 'rematch') { V.want = d.want; show(); return }
      if (d.type === 'pong') {
        const rtt = performance.now() - d.c
        if (rtt >= 0 && rtt < 3000) { V.rtt = V.pongs ? V.rtt + (rtt - V.rtt) * 0.3 : rtt; V.pongs = V.pongs + 1 }
        return
      }
      if (d.type !== 'state') return
      // a new round (or the first): its arena, and the two tanks, yours marked as yours
      if (d.round !== V.round || !G.world.versus) {
        V.round = d.round
        V.brought = d.brought
        G.world = R.newVersus(R.VERSUS[d.arena], d.brought, d.mode || '1v1')
        G.world.versus = true
        for (const t of G.world.tanks) t.player = t.side === V.side
        V.states = []
        V.me = null; V.hist = []; V.fix = { x: 0, y: 0 }
      }
      const w = G.world
      if (d.grid) for (let y = 0; y < R.ROWS; y += 1) for (let x = 0; x < R.COLS; x += 1) w.grid[y][x] = Number(d.grid[y * R.COLS + x])
      // shells gone since the last state: burst where they were
      const before = V.states[V.states.length - 1]
      if (before) {
        const still = new Set(d.shells.map((sh) => sh[0]))
        for (const sh of before.d.shells) if (!still.has(sh[0])) R.puff(w, sh[1], sh[2], 5)
      }
      // what happened since, heard and seen
      for (const e of d.ev) {
        const t = w.tanks.find((k) => k.id === e.id)
        if (e.e === 'fire') { play('fire', t?.kind.shellSpeed > 7); if (t) t.firedAt = performance.now() }
        else if (e.e === 'bounce') play('bounce')
        else if (e.e === 'clink') { play('clink'); R.puff(w, e.x, e.y, 8) }
        else if (e.e === 'mine') play('mine')
        else if (e.e === 'overheat' || e.e === 'cooled') play(e.e)
        else if (e.e === 'hurt') { play('hurt'); if (t) { t.hurtAt = w.t; R.puff(w, t.x, t.y, 12, true) } }
        else if (e.e === 'boom') { play('boom'); R.blastAt(w, e.x, e.y, e.r || R.BLAST_R) }
        else if (e.e === 'kill') { play('boom'); if (t) { t.alive = false; R.blastAt(w, e.x, e.y, 1.1, t.kind.hue) } }
      }
      V.states.push({ at: performance.now(), d })
      if (V.states.length > 12) V.states.shift()
      // your tank as the server has it, against where it was here when the
      // server had it so (a there-and-back ago): what is off, put right a
      // little at a time, or at once if far out
      const mine = d.tanks.find((q) => q[0] === V.side + 1)
      if (V.me && mine && V.hist.length) {
        const then = performance.now() - V.rtt
        let h = V.hist[0]
        for (const e of V.hist) { if (e.at <= then) h = e; else break }
        const ex = mine[1] - h.x, ey = mine[2] - h.y
        if (Math.hypot(ex, ey) > 1.5) { V.me.x += ex; V.me.y += ey; for (const e of V.hist) { e.x += ex; e.y += ey }; V.fix = { x: 0, y: 0 } }
        else V.fix = { x: ex, y: ey }
      }
      // the match's turns: a banner for each, and coins for each round you take
      const was = { phase: V.phase, winner: V.winner, score: V.score.join() }
      V.phase = d.phase; V.winner = d.winner; V.score = d.score
      if (d.rematch) V.want = d.rematch
      G.phase = d.phase === 'play' ? 'play' : d.phase === 'intro' ? 'intro' : 'vs'
      if (d.phase === 'point' && was.winner === null && d.winner !== null) {
        if (d.winner === V.team) { play('win'); earn(EARN.round) } else if (d.winner >= 0) play('lose')
      }
      if (d.phase === 'over' && was.phase !== 'over') { unlock(); if (d.winner === V.team) earn(EARN.match) }
      if (was.phase !== V.phase || was.winner !== V.winner || was.score !== V.score.join()) show()
    }
    const turn = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k
    const vsFrame = (now, dt) => {
      const w = G.world
      if (!w.versus || !V.states.length) return
      // what you are pressing, to the server (a shot or a mine at once)
      let move = null
      if (V.phase === 'play' && V.ws?.readyState === 1) {
        const I = readInput()
        move = I.move
        V.fire = V.fire || I.fire; V.mine = V.mine || I.mine
        V.aim = I.aim
        const r = (v) => (v == null ? undefined : Math.round(v * 1000) / 1000)
        // (and the fire button held, for the server to go on firing as long as it is)
        const said = `${r(move.x)},${r(move.y)},${I.hold ? 1 : 0}`
        // (sent at once when the keys change, so the server drives as you do)
        if (now - V.sentAt >= SEND_EVERY || V.fire || V.mine || said !== V.sentMove) {
          V.ws.send(JSON.stringify({ t: 'in', mx: r(move.x), my: r(move.y), ax: r(I.aim?.x), ay: r(I.aim?.y), f: V.fire ? 1 : 0, m: V.mine ? 1 : 0, h: I.hold ? 1 : 0 }))
          V.sentAt = now; V.fire = false; V.mine = false; V.sentMove = said
        }
      } else V.aim = null
      if (V.ws?.readyState === 1 && now - V.pingAt > (V.pongs > 3 ? 1000 : 250)) { V.pingAt = now; V.ws.send(JSON.stringify({ t: 'ping', c: now })) }
      // the two states either side of a moment ago, and how far between them
      const at = now - BEHIND
      let a = V.states[0], b = null
      for (const st of V.states) { if (st.at <= at) a = st; else { b = st; break } }
      const k = b ? Math.max(0, Math.min(1, (at - a.at) / Math.max(1, b.at - a.at))) : 0
      const B = b || a
      const newest = V.states[V.states.length - 1].d
      for (const t of w.tanks) {
        const p = a.d.tanks.find((q) => q[0] === t.id)
        if (!p) continue
        const q = B.d.tanks.find((r) => r[0] === t.id) || p
        const nq = newest.tanks.find((r) => r[0] === t.id)
        t.alive = !!nq?.[5]
        // (the minigun's barrels: how hot, and whether overheated)
        t.heat = nq?.[6] || 0; t.hot = !!nq?.[7]
        // (and the hits it has left: the one alone, two against one; and how
        // long its loaded shells have to go, the artillery's)
        t.hp = nq?.[8] ?? 1
        t.loadsLeft = nq?.[9] || null
        let x = p[1] + (q[1] - p[1]) * k, y = p[2] + (q[2] - p[2]) * k
        const yours = t.side === V.side
        // yours driven here while a round is on (and stood still as it ends,
        // put right to where the server has it); between rounds as sent
        if (yours && t.alive && (V.phase === 'play' || (V.phase === 'point' && V.me))) {
          if (!V.me) V.me = { x, y, body: t.body }
          const drove = { ...t, x: V.me.x, y: V.me.y, body: V.me.body }
          R.drive(w, drove, move || { x: 0, y: 0 }, dt)
          const c = Math.min(1, dt * 8), cx = V.fix.x * c, cy = V.fix.y * c
          drove.x += cx; drove.y += cy; V.fix.x -= cx; V.fix.y -= cy
          for (const e of V.hist) { e.x += cx; e.y += cy }
          V.me = { x: drove.x, y: drove.y, body: drove.body }
          V.hist.push({ at: now, x: drove.x, y: drove.y })
          while (V.hist.length && now - V.hist[0].at > 1500) V.hist.shift()
          x = drove.x; y = drove.y
          t.body = drove.body; t.turret = turn(p[4], q[4], k)
        } else {
          if (yours) { V.me = null; V.hist = [] }
          t.body = turn(p[3], q[3], k); t.turret = turn(p[4], q[4], k)
        }
        const moved = Math.hypot(x - t.x, y - t.y)
        t.x = x; t.y = y
        // (its tread marks, as the rules leave them)
        if (moved > 0.0005 && moved < 1) {
          t.travel += moved
          if (t.travel - t.mark > 0.2) {
            t.mark = t.travel
            w.marks.push({ x: t.x, y: t.y, a: t.body, t: w.t })
            if (w.marks.length > 900) w.marks.shift()
          }
        }
      }
      const me = w.tanks.find((t) => t.side === V.side)
      if (me?.alive && V.aim) me.turret = Math.atan2(V.aim.y - me.y, V.aim.x - me.x)
      const kindOf = (id) => w.tanks.find((t) => t.id === id)?.kind || R.GARAGE.glass
      w.shells = a.d.shells.map((p) => {
        const q = B.d.shells.find((r) => r[0] === p[0])
        if (!q && b) return null
        const r = q || p, kd = kindOf(p[5])
        const sh = { id: p[0], x: p[1] + (r[1] - p[1]) * k, y: p[2] + (r[2] - p[2]) * k, vx: r[3], vy: r[4], owner: p[5], hue: kd.shellHue || kd.hue, fast: kd.shellSpeed > 7 }
        // (one lobbed: how high, where it comes down, and how far along)
        if (p.length > 6) Object.assign(sh, { lob: true, z: p[6] + (r[6] - p[6]) * k, tx: p[7], ty: p[8], p: p[9] + (r[9] - p[9]) * k })
        return sh
      }).filter(Boolean)
      const since = (now - B.at) / 1000
      w.mines = B.d.mines.map((m) => ({ id: m[0], x: m[1], y: m[2], age: m[3] + since, owner: m[4], hue: kindOf(m[4]).hue }))
      for (const sh of w.shells) if (!sh.lob && Math.random() < 0.7) w.smoke.push({ x: sh.x, y: sh.y, age: 0 })
      w.t += dt
      R.settle(w, dt)
    }

    // --- the camera ---
    // the arena's squares as seen: across the screen and down it (stood on
    // end, the arena's length runs up the screen, you at the bottom)
    const view = () => (uprightRef.current ? VIEW.up : VIEW.flat)
    const toView = (x, y) => (uprightRef.current ? { x: y, y: R.COLS - x } : { x, y })
    const fromView = (vx, vy) => (uprightRef.current ? { x: R.COLS - vy, y: vx } : { x: vx, y: vy })
    const TOP = BLOCK_H * TILT_S + BORDER * TILT_C        // where the arena's far edge is on the canvas, in squares
    // a point seen (across, down, at a height) to the canvas, in squares
    const proj = (vx, vy, z = 0) => ({ x: BORDER + vx, y: TOP + vy * TILT_C - z * TILT_S })
    // drawn in the canvas's own squares (for faces that rise)
    const flat = () => ctx.setTransform(dpr * S, 0, 0, dpr * S, 0, 0)
    // drawn on the floor, or on a level that high above it, in the arena's
    // own squares: everything there tipped as the floor is
    const plane = (z = 0) => {
      ctx.setTransform(dpr * S, 0, 0, dpr * S, 0, 0)
      ctx.translate(BORDER, TOP - z * TILT_S)
      ctx.scale(1, TILT_C)
      if (uprightRef.current) { ctx.translate(0, R.COLS); ctx.rotate(-Math.PI / 2) }
    }
    // (for trying it out while working on it: where a point of the floor is on the screen)
    if (import.meta.env.DEV) {
      G.screenOf = (x, y) => {
        const r = canvas.getBoundingClientRect(), v = view(), q = toView(x, y), c = proj(q.x, q.y, 0)
        return { x: r.left + (c.x * S / v.w) * r.width, y: r.top + (c.y * S / v.h) * r.height }
      }
    }
    // the floor under a point on the screen
    // (where a point of the screen is in the arena, at height z: on the
    // floor, or as high as the barrels)
    const toWorld = (p, z = 0) => {
      const r = canvas.getBoundingClientRect(), v = view()
      const X = ((p.x - r.left) / r.width) * (v.w / S), Y = ((p.y - r.top) / r.height) * (v.h / S)
      return fromView(X - BORDER, (Y - TOP + z * TILT_S) / TILT_C)
    }
    const readInput = () => {
      const I = input.current, k = I.keys
      let x = (k.has('KeyD') || k.has('ArrowRight') ? 1 : 0) - (k.has('KeyA') || k.has('ArrowLeft') ? 1 : 0)
      let y = (k.has('KeyS') || k.has('ArrowDown') ? 1 : 0) - (k.has('KeyW') || k.has('ArrowUp') ? 1 : 0)
      if (I.move) { x = I.move.x; y = I.move.y }
      // (up the screen is along the arena, stood on end)
      if (uprightRef.current) [x, y] = [-y, x]
      // aimed by the thumb (an angle) or the mouse (a point)
      const P = R.playerOf(G.world)
      let aim = I.pointer && !touchNow ? toWorld(I.pointer, BARREL_Z) : null
      if (I.aimAngle != null && P) {
        // (artillery: as far as the thumb pushed, out of its range; tapped,
        // as far as the nearest tank)
        let far = 4
        if (P.kind.lob) far = I.aimReach != null ? P.kind.range * Math.max(0.15, I.aimReach) : nearestFar(P)
        aim = { x: P.x + Math.cos(I.aimAngle) * far, y: P.y + Math.sin(I.aimAngle) * far }
      }
      // (a tank that fires as long as it is held: the button down, or the
      // right thumb aiming)
      const hold = !!(P?.kind.auto && (I.firing || I.aim?.aiming))
      const out = { move: { x, y }, aim, fire: I.fire, mine: I.mine, hold }
      I.fire = false; I.mine = false
      return out
    }

    let touchNow = false                 // (the last press a finger's: no aiming line)

    // The mouse kept in the arena while a game is on: the pointer locked to
    // the canvas, and a pointer of the game's own moved by the mouse's
    // movement, held inside the arena's edges (where it is, as a share of
    // the arena across and down, so a resize keeps it in place)
    const clamp01 = (v) => Math.max(0, Math.min(1, v))
    const locked = () => document.pointerLockElement === canvas
    let freed = 0                          // when the lock was last let go
    const lock = () => {
      if (touchNow || locked() || !canvas.requestPointerLock) return
      try { canvas.requestPointerLock()?.catch?.(() => {}) } catch { /* not allowed now: the mouse stays free */ }
    }
    const unlock = () => { if (locked()) document.exitPointerLock?.() }
    const onLockChange = () => {
      const I = input.current
      if (locked()) {
        const r = canvas.getBoundingClientRect()
        const p = I.pointer || { x: r.left + r.width / 2, y: r.top + r.height / 2 }
        I.held = { u: clamp01((p.x - r.left) / r.width), v: clamp01((p.y - r.top) / r.height) }
      } else {
        I.held = null
        freed = performance.now()
        // (let go with Escape mid-game: paused)
        if (G.phase === 'play' || G.phase === 'intro' || G.phase === 'hit' || G.phase === 'clear') G.pause(true)
      }
    }
    const heldPointer = () => {
      const I = input.current
      if (!I.held) return
      const r = canvas.getBoundingClientRect()
      I.pointer = { x: r.left + I.held.u * r.width, y: r.top + I.held.v * r.height }
    }
    // the line round the blocks and the arena, where shells bounce
    const rim = () => (pal.dark ? 'rgba(235, 242, 255, 0.92)' : shade(pal.a, -0.5))
    // which way a shadow falls in the arena for it to fall down and to the
    // right on the screen, however the arena is turned
    const fall = (k) => (uprightRef.current ? { x: -0.18 * k, y: 0.12 * k } : { x: 0.12 * k, y: 0.18 * k })

    // --- drawing ---
    // The floor: the page's colour, warmed by the bright one, a dot at each
    // corner of the squares; the tread marks and where tanks were hit
    const drawFloor = (w) => {
      plane(0)
      ctx.fillStyle = pal.bg
      ctx.fillRect(0, 0, R.COLS, R.ROWS)
      if (floorImg) {
        ctx.drawImage(floorImg, 0, 0, R.COLS, R.ROWS)
        // softened, so what is on it reads first
        ctx.fillStyle = rgba(pal.bg, pal.dark ? 0.32 : 0.38)
        ctx.fillRect(0, 0, R.COLS, R.ROWS)
      } else {
        ctx.fillStyle = rgba(pal.a, pal.dark ? 0.07 : 0.16)
        ctx.fillRect(0, 0, R.COLS, R.ROWS)
      }
      ctx.fillStyle = rgba(pal.text, 0.07)
      for (let y = 1; y < R.ROWS; y += 1) for (let x = 1; x < R.COLS; x += 1) ctx.fillRect(x - 0.03, y - 0.03, 0.06, 0.06)
      for (const m of w.marks) {
        const k = 1 - (w.t - m.t) / 12
        if (k <= 0) continue
        ctx.save()
        ctx.translate(m.x, m.y); ctx.rotate(m.a)
        // (each as wide as the tread that left it, a little gap to the next)
        ctx.fillStyle = rgba(pal.shadow, (pal.dark ? 0.38 : 0.2) * k)
        ctx.fillRect(-0.065, -0.395, 0.13, 0.17); ctx.fillRect(-0.065, 0.225, 0.13, 0.17)
        ctx.restore()
      }
      for (const s of w.scorch) {
        const g = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, s.r)
        g.addColorStop(0, rgba(pal.shadow, pal.dark ? 0.5 : 0.3)); g.addColorStop(1, rgba(pal.shadow, 0))
        ctx.fillStyle = g
        ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill()
        ctx.strokeStyle = rgba(pal.resolve(s.hue), 0.5); ctx.lineWidth = 0.06
        ctx.beginPath(); ctx.moveTo(s.x - 0.18, s.y - 0.18); ctx.lineTo(s.x + 0.18, s.y + 0.18)
        ctx.moveTo(s.x + 0.18, s.y - 0.18); ctx.lineTo(s.x - 0.18, s.y + 0.18); ctx.stroke()
      }
      // holes: pits in the floor (shells fly over them)
      for (let y = 0; y < R.ROWS; y += 1) {
        for (let x = 0; x < R.COLS; x += 1) {
          if (w.grid[y][x] !== R.HOLE) continue
          const pit = ctx.createRadialGradient(x + 0.45, y + 0.4, 0.05, x + 0.5, y + 0.5, 0.6)
          pit.addColorStop(0, pal.dark ? '#01040c' : '#2a1208'); pit.addColorStop(1, pal.dark ? '#13234a' : '#7a3a1c')
          ctx.fillStyle = pit
          ctx.beginPath(); ctx.roundRect(x + 0.08, y + 0.08, 0.84, 0.84, 0.28); ctx.fill()
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)'; ctx.lineWidth = 0.04
          ctx.beginPath(); ctx.roundRect(x + 0.1, y + 0.1, 0.8, 0.8, 0.26); ctx.stroke()
        }
      }
      // the blocks' shadows on it (and the wall round it's)
      const sh = shadowsOf(w)
      ctx.save()
      ctx.beginPath(); ctx.rect(0, 0, R.COLS, R.ROWS); ctx.clip()
      ctx.drawImage(sh, -1, -1, R.COLS + 2, R.ROWS + 2)
      ctx.restore()
    }
    const solidAt = (w, x, y) => { const c = R.cellAt(w.grid, x, y); return c === R.WALL || c === R.SOFT }
    // The shadows the blocks throw on the floor, as the light from up and
    // to the left of the screen throws them: each block's long and soft, down
    // and to the right as far as it stands high, and a darker, tighter shade
    // close round its foot where the floor meets it, so a block stands out
    // from whatever of the wallpaper is behind it. Drawn once for the
    // arena's blocks as they stand (and again when one is blown away, the
    // theme changes or the arena is turned), not every frame.
    let shadows = null, shadowsKey = ''
    const shadowsOf = (w) => {
      const up = uprightRef.current
      let key = `${pal.dark}${up}`
      for (let y = 0; y < R.ROWS; y += 1) for (let x = 0; x < R.COLS; x += 1) key += solidAt(w, x, y) ? 1 : 0
      if (shadows && key === shadowsKey) return shadows
      shadowsKey = key
      const Q = 48   // px a square: blurred, it needs no more
      shadows ??= document.createElement('canvas')
      shadows.width = (R.COLS + 2) * Q; shadows.height = (R.ROWS + 2) * Q
      const c = shadows.getContext('2d')
      c.clearRect(0, 0, shadows.width, shadows.height)
      // (blurred by drawing each shape far off to the left and only its
      // shadow, `off` px to the right, where it belongs: a canvas's shadow
      // blur works everywhere, its filters not yet in Safari)
      const off = shadows.width + 100
      const cast = fall(3.2)
      const pass = (alpha, blur, grow, d) => {
        c.setTransform(Q, 0, 0, Q, Q - off, Q)
        c.shadowColor = rgba(pal.shadow, alpha); c.shadowBlur = blur * Q; c.shadowOffsetX = off; c.shadowOffsetY = 0
        c.fillStyle = '#000'
        c.beginPath()
        // (the wall round the arena too: the squares just outside it)
        for (let y = -1; y <= R.ROWS; y += 1) {
          for (let x = -1; x <= R.COLS; x += 1) {
            if (!solidAt(w, x, y)) continue
            const x0 = x - grow, y0 = y - grow, x1 = x + 1 + grow, y1 = y + 1 + grow
            if (!d) { c.rect(x0, y0, x1 - x0, y1 - y0); continue }
            // the square swept along the way its shadow falls (towards +x
            // and +y, or -x and +y when the arena is turned)
            c.moveTo(x0, y0)
            if (d.x >= 0) {
              c.lineTo(x1, y0); c.lineTo(x1 + d.x, y0 + d.y); c.lineTo(x1 + d.x, y1 + d.y); c.lineTo(x0 + d.x, y1 + d.y); c.lineTo(x0, y1)
            } else {
              c.lineTo(x1, y0); c.lineTo(x1, y1); c.lineTo(x1 + d.x, y1 + d.y); c.lineTo(x0 + d.x, y1 + d.y); c.lineTo(x0 + d.x, y0 + d.y)
            }
            c.closePath()
          }
        }
        c.fill('nonzero')
      }
      pass(pal.dark ? 0.7 : 0.4, 0.2, 0, cast)
      pass(pal.dark ? 0.7 : 0.4, 0.09, 0.02, null)
      c.setTransform(1, 0, 0, 1, 0, 0); c.shadowColor = 'transparent'
      return shadows
    }

    // A block (or a run of the wall round the arena), seen: its front, the
    // face towards the camera, darker, and its top, lit, with a crisp rim
    // along the foot of its front, the line a shell turns back at. `open` says which of its sides face open floor.
    const looks = () => {
      const top = ctx.createLinearGradient(0, 0, view().w / S, view().h / S)
      top.addColorStop(0, rgba(pal.a, 0.97)); top.addColorStop(1, rgba(pal.b, 0.97))
      const front = ctx.createLinearGradient(0, 0, view().w / S, view().h / S)
      front.addColorStop(0, shade(pal.a, -0.28)); front.addColorStop(1, shade(pal.b, -0.28))
      return {
        wall: { top, front, rim: rim() },
        soft: {
          top: pal.dark ? 'rgba(170, 190, 225, 0.55)' : 'rgba(255, 250, 244, 0.97)',
          front: pal.dark ? 'rgba(110, 128, 165, 0.75)' : shade(pal.b, -0.1),
          hatch: rgba(pal.b, pal.dark ? 0.55 : 0.45),
          rim: pal.dark ? rgba(pal.b, 0.95) : shade(pal.b, -0.35),
        },
      }
    }
    const drawBox = (vx0, vy0, vx1, vy1, look, open) => {
      flat()
      const h = BLOCK_H
      if (open.near) {
        const a = proj(vx0, vy1, 0), b = proj(vx1, vy1, 0), c = proj(vx1, vy1, h), d = proj(vx0, vy1, h)
        ctx.fillStyle = look.front
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.lineTo(c.x, c.y); ctx.lineTo(d.x, d.y); ctx.closePath(); ctx.fill()
        // a little light down its face, and its foot on the floor
        const sheen = ctx.createLinearGradient(0, d.y, 0, a.y)
        sheen.addColorStop(0, 'rgba(255, 255, 255, 0.28)'); sheen.addColorStop(1, 'rgba(255, 255, 255, 0)')
        ctx.fillStyle = sheen
        ctx.fill()
        // and darker towards its foot, out of the light
        const foot = ctx.createLinearGradient(0, d.y, 0, a.y)
        foot.addColorStop(0.35, rgba(pal.shadow, 0)); foot.addColorStop(1, rgba(pal.shadow, pal.dark ? 0.35 : 0.22))
        ctx.fillStyle = foot
        ctx.fill()
        ctx.strokeStyle = look.rim; ctx.lineWidth = 0.06; ctx.lineCap = 'square'
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke()
      }
      const p0 = proj(vx0, vy0, h), p1 = proj(vx1, vy1, h)
      ctx.fillStyle = look.top
      ctx.fillRect(p0.x, p0.y, p1.x - p0.x, p1.y - p0.y)
      if (look.hatch) {
        ctx.save()
        ctx.beginPath(); ctx.rect(p0.x, p0.y, p1.x - p0.x, p1.y - p0.y); ctx.clip()
        ctx.strokeStyle = look.hatch; ctx.lineWidth = 0.03
        ctx.beginPath()
        for (let k = -1; k < 2; k += 0.2) { ctx.moveTo(p0.x + k, p1.y); ctx.lineTo(p0.x + k + (p1.y - p0.y), p0.y) }
        ctx.stroke()
        ctx.restore()
      }
      // lit along its far and left edges where they are open
      ctx.fillStyle = 'rgba(255, 255, 255, 0.55)'
      if (open.far) ctx.fillRect(p0.x, p0.y, p1.x - p0.x, 0.07)
      if (open.left) ctx.fillRect(p0.x, p0.y, 0.07, p1.y - p0.y)
      // a faint seam where it meets the next block along
      ctx.fillStyle = 'rgba(255, 255, 255, 0.3)'
      if (!open.right && open.seamRight) ctx.fillRect(p1.x - 0.015, p0.y + 0.1, 0.03, p1.y - p0.y - 0.2)
      if (!open.near && open.seamNear) ctx.fillRect(p0.x + 0.1, p1.y - 0.015, p1.x - p0.x - 0.2, 0.03)
      // (no outline round the top: its edges told by the light along the
      // far and left ones, a little shade along the right, and the front)
      ctx.fillStyle = rgba(pal.shadow, pal.dark ? 0.3 : 0.16)
      if (open.right) ctx.fillRect(p1.x - 0.06, p0.y, 0.06, p1.y - p0.y)
      // and along its near edge, turning down to the front
      if (open.near) ctx.fillRect(p0.x, p1.y - 0.05, p1.x - p0.x, 0.05)
    }
    // a block of the arena's, by its square: which of its sides, as seen,
    // face open floor
    const drawBlock = (w, x, y, L) => {
      const up = uprightRef.current
      // the square beside it, as seen: further, nearer, left and right
      const by = up
        ? { far: [x + 1, y], near: [x - 1, y], left: [x, y - 1], right: [x, y + 1] }
        : { far: [x, y - 1], near: [x, y + 1], left: [x - 1, y], right: [x + 1, y] }
      const inside = ([a, b]) => a >= 0 && b >= 0 && a < R.COLS && b < R.ROWS
      const open = {}
      for (const side of ['far', 'near', 'left', 'right']) open[side] = inside(by[side]) && !solidAt(w, ...by[side])
      open.seamRight = inside(by.right); open.seamNear = inside(by.near)
      const v = toView(x, y), v2 = toView(x + 1, y + 1)
      drawBox(Math.min(v.x, v2.x), Math.min(v.y, v2.y), Math.max(v.x, v2.x), Math.max(v.y, v2.y), w.grid[y][x] === R.SOFT ? L.soft : L.wall, open)
    }
    // the wall round the arena: the far side and the two ends behind
    // everything, the near side in front of it all
    const drawBorder = (L, part) => {
      const { across: A, along: D } = view(), B = BORDER
      const all = { far: true, near: true, left: true, right: true }
      if (part === 'back') {
        drawBox(-B, -B, A + B, 0, L.wall, { ...all })
        drawBox(-B, 0, 0, D, L.wall, { ...all, far: false, near: false, left: false })
        drawBox(A, 0, A + B, D, L.wall, { ...all, far: false, near: false, right: false })
      } else drawBox(-B, D, A + B, D + B, L.wall, { ...all, far: true })
    }

    // A tank, built up in layers as it is seen from above and in front:
    // its treads, its hull on them, its turret and barrel on top
    const drawTank = (t) => {
      const hue = pal.resolve(t.kind.hue)
      // (how much shine it has: a matte tank's lights barely lifted)
      const gloss = t.kind.matte ? 0.3 : 1
      plane(0)
      // (the boss drawn a size up)
      const big = t.kind.boss ? 1.2 : 1
      // its shadow, thrown the way the blocks' are, as far as it stands
      // high (half as high as a block), soft at its edge; and the shade
      // close under it
      const f = fall(1.5 * big)
      const soft = ctx.createRadialGradient(t.x + f.x, t.y + f.y, 0.1 * big, t.x + f.x, t.y + f.y, 0.62 * big)
      soft.addColorStop(0, rgba(pal.shadow, pal.dark ? 0.6 : 0.34)); soft.addColorStop(0.6, rgba(pal.shadow, pal.dark ? 0.45 : 0.24)); soft.addColorStop(1, rgba(pal.shadow, 0))
      ctx.fillStyle = soft
      ctx.beginPath(); ctx.arc(t.x + f.x, t.y + f.y, 0.62 * big, 0, Math.PI * 2); ctx.fill()
      ctx.fillStyle = rgba(pal.shadow, pal.dark ? 0.4 : 0.2)
      ctx.beginPath(); ctx.ellipse(t.x, t.y, 0.46 * big, 0.4 * big, 0, 0, Math.PI * 2); ctx.fill()
      const at = (z, rot) => { plane(z * big); ctx.translate(t.x, t.y); ctx.rotate(rot); if (big !== 1) ctx.scale(big, big) }
      const tread = shade(hue, -0.6)
      const treads = (links) => {
        for (const side of [-1, 1]) {
          ctx.fillStyle = tread
          ctx.beginPath(); ctx.roundRect(-0.44, side > 0 ? 0.21 : -0.41, 0.88, 0.2, 0.07); ctx.fill()
          if (!links) continue
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)'; ctx.lineWidth = 0.03
          ctx.beginPath()
          const off = (t.travel * 1.6) % 0.14
          for (let x = -0.44 + off; x < 0.44; x += 0.14) { ctx.moveTo(x, side > 0 ? 0.22 : -0.4); ctx.lineTo(x, side > 0 ? 0.4 : -0.22) }
          ctx.stroke()
        }
      }
      for (const z of [0, 0.05, 0.1]) { at(z, t.body); treads(false) }
      at(0.13, t.body); treads(true)
      // the hull: its sides, then its deck
      const hull = () => { ctx.beginPath(); ctx.roundRect(-0.37, -0.26, 0.74, 0.52, 0.1) }
      ctx.fillStyle = shade(hue, -0.38)
      for (const z of [0.13, 0.17, 0.21, 0.25]) { at(z, t.body); hull(); ctx.fill() }
      at(0.29, t.body)
      const deck = ctx.createLinearGradient(0, -0.28, 0, 0.28)
      deck.addColorStop(0, shade(hue, 0.28 * gloss)); deck.addColorStop(1, shade(hue, -0.12))
      ctx.fillStyle = deck; hull(); ctx.fill()
      ctx.strokeStyle = `rgba(255, 255, 255, ${0.55 * gloss})`; ctx.lineWidth = 0.035
      ctx.beginPath(); ctx.roundRect(-0.35, -0.24, 0.7, 0.48, 0.09); ctx.stroke()
      // the turret: its side, the barrel at its height, its top
      ctx.fillStyle = shade(hue, -0.3)
      for (const z of [0.29, 0.33, 0.37]) { at(z, t.turret); ctx.beginPath(); ctx.arc(0, 0, 0.21, 0, Math.PI * 2); ctx.fill() }
      at(0.38, t.turret)
      if (t.kind.auto) {
        // (the minigun's: three round barrels turning about one another,
        // spun up as it fires and running down after, through two collars;
        // glowing orange and then red as they heat, flickering, with a glow
        // about them, once overheated)
        const warm = t.hot ? 0.85 + 0.15 * Math.sin(performance.now() / 55) : Math.max(0, ((t.heat || 0) - 0.35) / 0.6) ** 1.3
        const ms = performance.now(), step = Math.min(0.05, (ms - (t.spunAt || ms)) / 1000)
        t.spunAt = ms
        t.spinV = ms - (t.firedAt || -1e9) < 350 ? Math.min(22, (t.spinV || 0) + step * 70) : Math.max(0, (t.spinV || 0) - step * 12)
        t.spin = ((t.spin || 0) + t.spinV * step) % (Math.PI * 2)
        const HOT = [255, 112, 40]
        const tone = (k, heat = 1) => mix(shadeOf(hue, k), HOT, warm * heat)
        const collars = (z) => { at(z, t.turret); ctx.fillRect(0.28, -0.125, 0.07, 0.25); ctx.fillRect(0.58, -0.125, 0.07, 0.25) }
        ctx.fillStyle = tone(-0.62, 0.6)
        for (const z of [0.3, 0.33, 0.36]) collars(z)
        // (the three, the furthest down drawn first)
        const bars = [0, 1, 2].map((i) => { const a = t.spin + (i * Math.PI * 2) / 3; return { y: Math.cos(a) * 0.075, z: 0.375 + Math.sin(a) * 0.05, up: Math.sin(a) } })
        bars.sort((p, q) => p.z - q.z)
        for (const b of bars) {
          at(b.z - 0.018, t.turret)
          ctx.fillStyle = tone(-0.7, 0.8)
          ctx.beginPath(); ctx.roundRect(0, b.y - 0.034, 0.72, 0.068, 0.034); ctx.fill()
          at(b.z, t.turret)
          const g = ctx.createLinearGradient(0, b.y - 0.034, 0, b.y + 0.034)
          g.addColorStop(0, tone(-0.62)); g.addColorStop(0.4, tone(0.1 + 0.22 * (b.up + 1) / 2 * gloss)); g.addColorStop(1, tone(-0.55))
          ctx.fillStyle = g
          ctx.beginPath(); ctx.roundRect(0, b.y - 0.034, 0.72, 0.068, 0.034); ctx.fill()
          // (its bore, at the end)
          ctx.fillStyle = warm > 0.5 ? mix([20, 10, 8], [255, 190, 90], warm) : '#0b0c0e'
          ctx.beginPath(); ctx.arc(0.7, b.y, 0.02, 0, Math.PI * 2); ctx.fill()
        }
        // (the collars' tops, over the barrels running through them)
        ctx.fillStyle = tone(-0.42, 0.6)
        collars(0.42)
        if (warm > 0.3) {
          at(0.4, t.turret)
          const g = ctx.createRadialGradient(0.42, 0, 0, 0.42, 0, 0.42)
          g.addColorStop(0, `rgba(255, 140, 60, ${0.5 * warm})`); g.addColorStop(1, 'rgba(255, 140, 60, 0)')
          ctx.fillStyle = g; ctx.fillRect(0, -0.42, 0.84, 0.84)
        }
      } else if (!t.kind.salvo && !t.kind.lob) {
        ctx.fillStyle = shade(hue, -0.4)
        ctx.beginPath(); ctx.roundRect(0, -0.07, 0.58, 0.14, 0.04); ctx.fill()
        ctx.fillStyle = shade(hue, -0.55)
        ctx.fillRect(0.5, -0.085, 0.09, 0.17)
      }
      at(0.41, t.turret)
      const top = ctx.createRadialGradient(-0.06, -0.07, 0.02, 0, 0, 0.22)
      top.addColorStop(0, shade(hue, 0.45 * gloss)); top.addColorStop(1, shade(hue, -0.05))
      ctx.fillStyle = top
      ctx.beginPath(); ctx.arc(0, 0, 0.21, 0, Math.PI * 2); ctx.fill()
      ctx.strokeStyle = `rgba(255, 255, 255, ${0.6 * gloss})`; ctx.lineWidth = 0.03
      ctx.stroke()
      if (t.player) { ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(0, 0, 0.065, 0, Math.PI * 2); ctx.fill() }
      // (the boss: a red eye where yours has the white dot)
      if (t.kind.boss) { ctx.fillStyle = '#ff3b2f'; ctx.shadowColor = '#ff3b2f'; ctx.shadowBlur = 8; ctx.beginPath(); ctx.arc(0, 0, 0.06, 0, Math.PI * 2); ctx.fill(); ctx.shadowBlur = 0 }
      // (the launcher's: in place of a barrel, a box of tubes raised on the
      // turret, its back low and its front tipped up, held on two arms; six
      // round mouths in its front face, two rows of three, the nose of each
      // rocket still loaded showing in its mouth, the tubes filling again one
      // by one as it reloads)
      if (t.kind.salvo) {
        const n = t.kind.salvo
        const loaded = t.salvoLeft === 0 ? Math.floor(Math.max(0, Math.min(1, 1 - t.cool / t.kind.reload)) * n) : (t.salvoLeft ?? n)
        const nose = pal.resolve(t.kind.shellHue || t.kind.hue)
        const c = Math.cos(t.turret), s = Math.sin(t.turret)
        // a point by the turret (forward, across, up) to the canvas
        const pt = (x, y, z) => {
          const q = toView(t.x + (c * x - s * y) * big, t.y + (s * x + c * y) * big)
          return proj(q.x, q.y, z * big)
        }
        // whether a face turned that way (by the turret) is seen from above
        // and in front
        const seen = (x, y, z) => {
          const wy = s * x + c * y, vy = uprightRef.current ? -(c * x - s * y) : wy
          return vy * TILT_S + z * TILT_C > 0.001
        }
        // the box: its back bottom edge, its length up the slope, its depth and its width
        const TIP = 0.52, L = 0.56, D = 0.22, W = 0.42, X0 = -0.3, Z0 = 0.44
        const ax = Math.cos(TIP), az = Math.sin(TIP)
        const corner = (a, d, y) => pt(X0 + a * ax - d * az, y, Z0 + a * az + d * ax)
        const quad = (ps) => { ctx.beginPath(); ps.forEach((q, i) => (i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y))); ctx.closePath() }
        flat()
        // the two arms it is raised on
        ctx.strokeStyle = shade(hue, -0.6); ctx.lineWidth = 0.06 * big; ctx.lineCap = 'round'
        for (const y of [-0.13, 0.13]) {
          const a = pt(0, y, 0.41), b = corner(L * 0.62, 0, y)
          ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke()
        }
        const h = W / 2
        const faces = [
          { n: [-az, 0, ax], tone: 0.1 * gloss, ps: [[0, D, -h], [L, D, -h], [L, D, h], [0, D, h]], top: true },
          { n: [az, 0, -ax], tone: -0.55, ps: [[0, 0, -h], [L, 0, -h], [L, 0, h], [0, 0, h]] },
          { n: [-ax, 0, -az], tone: -0.45, ps: [[0, 0, -h], [0, D, -h], [0, D, h], [0, 0, h]] },
          { n: [0, 1, 0], tone: -0.32, ps: [[0, 0, h], [L, 0, h], [L, D, h], [0, D, h]] },
          { n: [0, -1, 0], tone: -0.32, ps: [[0, 0, -h], [L, 0, -h], [L, D, -h], [0, D, -h]] },
          { n: [ax, 0, az], tone: -0.22, ps: [[L, 0, -h], [L, 0, h], [L, D, h], [L, D, -h]], mouth: true },
        ]
        for (const f of faces) {
          if (!seen(...f.n)) continue
          ctx.fillStyle = shade(hue, f.tone)
          quad(f.ps.map(([a, d, y]) => corner(a, d, y))); ctx.fill()
          ctx.strokeStyle = `rgba(255, 255, 255, ${(f.top ? 0.4 : 0.14) * gloss})`; ctx.lineWidth = 0.02 * big
          ctx.stroke()
          if (f.top) {
            // (two bands across its top)
            ctx.strokeStyle = shade(hue, -0.3); ctx.lineWidth = 0.035 * big
            for (const a of [L * 0.22, L * 0.7]) {
              const p0 = corner(a, D, -h), p1 = corner(a, D, h)
              ctx.beginPath(); ctx.moveTo(p0.x, p0.y); ctx.lineTo(p1.x, p1.y); ctx.stroke()
            }
          }
          if (f.mouth) {
            // its front face, drawn in its own squares (across it, and up it)
            const o = corner(L, 0, -h), u = corner(L, 0, h), v = corner(L, D, -h)
            ctx.save()
            ctx.transform(u.x - o.x, u.y - o.y, v.x - o.x, v.y - o.y, o.x, o.y)
            // the tubes in the order they fire: the top row, then the bottom,
            // the outside ones first in each (as POD_TUBES has them, tanks-rules.js)
            const tubes = [[0.75, -0.12], [0.75, 0.12], [0.75, 0], [0.27, -0.12], [0.27, 0.12], [0.27, 0]]
            tubes.forEach(([row, y], i) => {
              const cu = (y + h) / W
              ctx.fillStyle = shade(hue, -0.5)
              ctx.beginPath(); ctx.ellipse(cu, row, 0.058 / W, 0.058 / D, 0, 0, Math.PI * 2); ctx.fill()
              ctx.fillStyle = '#0b0c0e'
              ctx.beginPath(); ctx.ellipse(cu, row, 0.046 / W, 0.046 / D, 0, 0, Math.PI * 2); ctx.fill()
              if (i >= n - loaded) {
                ctx.fillStyle = nose
                ctx.beginPath(); ctx.ellipse(cu, row, 0.036 / W, 0.036 / D, 0, 0, Math.PI * 2); ctx.fill()
                ctx.fillStyle = 'rgba(255, 255, 255, 0.6)'
                ctx.beginPath(); ctx.ellipse(cu - 0.012 / W, row + 0.012 / D, 0.012 / W, 0.012 / D, 0, 0, Math.PI * 2); ctx.fill()
              }
            })
            ctx.restore()
          }
        }
      }
      // (the artillery's: a long barrel from the turret's middle, tipped up,
      // a cradle under it and a wide muzzle at its end)
      if (t.kind.lob) {
        const c = Math.cos(t.turret), s = Math.sin(t.turret)
        const pt = (x, y, z) => {
          const q = toView(t.x + (c * x - s * y) * big, t.y + (s * x + c * y) * big)
          return proj(q.x, q.y, z * big)
        }
        const UP = 0.5, X0 = -0.02, Z0 = 0.45, L = 0.66
        const along = (a, y, dz = 0) => pt(X0 + a * Math.cos(UP), y, Z0 + a * Math.sin(UP) + dz)
        const quad = (ps) => { ctx.beginPath(); ps.forEach((q, i) => (i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y))); ctx.closePath(); ctx.fill() }
        flat()
        // the cradle, a block on the turret it pivots in
        ctx.fillStyle = shade(hue, -0.5)
        quad([pt(-0.12, -0.11, 0.43), pt(0.12, -0.11, 0.43), pt(0.12, 0.11, 0.43), pt(-0.12, 0.11, 0.43)])
        // the barrel: its underside, then its top lit, then the muzzle and bore
        const r = 0.055
        ctx.fillStyle = shade(hue, -0.62)
        quad([along(0, -r, -0.03), along(L, -r, -0.03), along(L, r, -0.03), along(0, r, -0.03)])
        ctx.fillStyle = shade(hue, -0.3 + 0.2 * gloss)
        quad([along(0, -r), along(L, -r), along(L, r), along(0, r)])
        ctx.fillStyle = shade(hue, -0.55)
        quad([along(L - 0.12, -r * 1.5), along(L, -r * 1.5), along(L, r * 1.5), along(L - 0.12, r * 1.5)])
        const m = along(L + 0.005, 0)
        ctx.fillStyle = '#0b0c0e'
        ctx.beginPath(); ctx.arc(m.x, m.y, r * 0.75 * big, 0, Math.PI * 2); ctx.fill()
      }
      // (just hit, and still going: a white flash over it)
      if (t.hurtAt != null && G.world.t - t.hurtAt < 0.18) {
        ctx.fillStyle = `rgba(255, 255, 255, ${0.75 * (1 - (G.world.t - t.hurtAt) / 0.18)})`
        at(0.29, t.body); ctx.beginPath(); ctx.roundRect(-0.44, -0.41, 0.88, 0.82, 0.1); ctx.fill()
        at(0.41, t.turret); ctx.beginPath(); ctx.arc(0, 0, 0.21, 0, Math.PI * 2); ctx.fill()
      }
      // overheated: smoke curling up off the ends of the barrels
      if (t.hot) {
        const tx = t.x + Math.cos(t.turret) * 0.72, ty = t.y + Math.sin(t.turret) * 0.72
        const now = performance.now() / 1000
        for (let i = 0; i < 4; i += 1) {
          const ph = (now * 1.1 + i / 4) % 1
          plane(0.42 + ph * 0.6)
          ctx.fillStyle = `rgba(${pal.dark ? '200, 200, 205' : '90, 90, 95'}, ${(1 - ph) * 0.38})`
          ctx.beginPath(); ctx.arc(tx + Math.sin(ph * 6 + i) * 0.06, ty, 0.05 + ph * 0.13, 0, Math.PI * 2); ctx.fill()
        }
      }
    }
    // Your shots ready, under your tank: five pips, one emptied for each of
    // your shells still out, filled again as each one goes (and the mines
    // you have left beside them)
    const drawReady = (w) => {
      const P = R.playerOf(w)
      if (!P?.alive || (G.phase !== 'play' && G.phase !== 'intro' && G.phase !== 'paused')) return
      plane(0)
      const out = w.shells.filter((s) => s.owner === P.id).length
      const mines = w.mines.filter((m) => m.owner === P.id).length
      // (below the tank on the screen, however the arena is turned)
      const at = (sx, sy) => (uprightRef.current ? { x: P.x - sy, y: P.y + sx } : { x: P.x + sx, y: P.y + sy })
      // (a minigun has no count of shells, only its heat: the bar in the
      // pips' place, as long as five of them)
      // (loaded shells, the artillery's: how long until each is ready, as the
      // rules have it or, online, as the server sent it; each pip filling
      // round as it loads)
      const left = P.kind.rounds ? (w.versus ? P.loadsLeft || [] : R.loadsLeft(w, P)) : null
      const n = left ? P.kind.rounds : P.kind.maxShells === Infinity ? 5 : P.kind.maxShells, gap = 0.21
      for (let i = 0; i < n && !P.kind.heat; i += 1) {
        const q = at((i - (n - 1) / 2) * gap, 0.72)
        // (the ready ones first, then the one soonest ready)
        const wait = left ? [...left].sort((a, b) => a - b)[i] || 0 : 0
        const ready = left ? wait <= 0 : i < n - out
        if (left && !ready) {
          ctx.fillStyle = rgba(pal.text, 0.15)
          ctx.beginPath(); ctx.arc(q.x, q.y, 0.075, 0, Math.PI * 2); ctx.fill()
          ctx.fillStyle = pal.dark ? 'rgba(255, 255, 255, 0.7)' : rgba(pal.resolve(P.kind.hue), 0.75)
          ctx.beginPath(); ctx.moveTo(q.x, q.y); ctx.arc(q.x, q.y, 0.075, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (1 - wait / P.kind.reloadEach)); ctx.closePath(); ctx.fill()
          continue
        }
        ctx.beginPath(); ctx.arc(q.x, q.y, 0.075, 0, Math.PI * 2)
        ctx.fillStyle = ready ? (pal.dark ? '#ffffff' : pal.resolve(P.kind.hue)) : rgba(pal.text, 0.15)
        ctx.fill()
        if (ready) { ctx.strokeStyle = pal.dark ? rgba(pal.resolve(P.kind.hue), 0.9) : 'rgba(255, 255, 255, 0.9)'; ctx.lineWidth = 0.03; ctx.stroke() }
      }
      // (a minigun's barrels: how hot, a bar where the pips would be,
      // filling amber to red, and flashing once overheated)
      if (P.kind.heat) {
        const half = ((n - 1) / 2) * gap, heat = P.heat || 0
        const a0 = at(-half, 0.72), a1 = at(half, 0.72), a2 = at(-half + 2 * half * heat, 0.72)
        ctx.lineCap = 'round'; ctx.lineWidth = 0.08
        ctx.strokeStyle = rgba(pal.text, 0.15)
        ctx.beginPath(); ctx.moveTo(a0.x, a0.y); ctx.lineTo(a1.x, a1.y); ctx.stroke()
        if (heat > 0.01) {
          const on = !P.hot || Math.sin(performance.now() / 90) > -0.3
          ctx.strokeStyle = P.hot ? (on ? '#ff3b2f' : rgba('#ff3b2f', 0.35)) : mix([255, 196, 64], [255, 72, 40], heat)
          ctx.beginPath(); ctx.moveTo(a0.x, a0.y); ctx.lineTo(a2.x, a2.y); ctx.stroke()
        }
      }
      // (a tank that takes more than one hit: a red bar for each it has
      // left, under the rest)
      if (P.kind.hp > 1) {
        const seg = 0.2, gp = 0.05, half = (P.kind.hp * seg + (P.kind.hp - 1) * gp) / 2
        ctx.lineCap = 'round'; ctx.lineWidth = 0.08
        for (let i = 0; i < P.kind.hp; i += 1) {
          const x0 = -half + i * (seg + gp) + 0.04, a0 = at(x0, 0.92), a1 = at(x0 + seg - 0.08, 0.92)
          ctx.strokeStyle = i < (P.hp ?? 1) ? '#ff3b2f' : rgba(pal.text, 0.15)
          ctx.beginPath(); ctx.moveTo(a0.x, a0.y); ctx.lineTo(a1.x, a1.y); ctx.stroke()
        }
      }
      for (let i = 0; i < P.kind.mines; i += 1) {
        const q = at(((n - 1) / 2) * gap + 0.3 + i * 0.2, 0.72)
        ctx.beginPath(); ctx.arc(q.x, q.y, 0.065, 0, Math.PI * 2)
        ctx.fillStyle = i < P.kind.mines - mines ? (pal.dark ? '#ffe27a' : '#c98a00') : rgba(pal.text, 0.15)
        ctx.fill()
      }
    }
    // The boss's hits left, over it on the screen: a segment for each, red
    // while it has them
    // (and online, the one alone two against one the same; and over each
    // other player's tank, two against one or every one for themselves, who
    // they are)
    const drawBossBar = (w) => {
      for (const t of w.tanks) {
        if (!t.alive) continue
        const at = (sx, sy) => (uprightRef.current ? { x: t.x - sy, y: t.y + sx } : { x: t.x + sx, y: t.y + sy })
        // (yours shown under it instead, by drawReady)
        const bar = t.kind.boss || (w.versus && t.maxHp > 1 && t.side !== V.side)
        if (w.versus && V.mode !== '1v1' && t.side !== V.side) {
          const q = at(0, bar ? -1.42 : -1.1), v = toView(q.x, q.y), c = proj(v.x, v.y, 0)
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
          ctx.font = '600 12px system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
          ctx.lineWidth = 3; ctx.lineJoin = 'round'; ctx.strokeStyle = pal.dark ? 'rgba(0, 0, 0, 0.55)' : 'rgba(255, 255, 255, 0.85)'
          ctx.strokeText(seatName(t.side), c.x * S, c.y * S)
          ctx.fillStyle = pal.resolve(t.kind.hue)
          ctx.fillText(seatName(t.side), c.x * S, c.y * S)
          ctx.lineJoin = 'miter'
        }
        if (!bar) continue
        plane(0)
        const n = t.maxHp > 1 ? t.maxHp : t.kind.hp, seg = 0.2, gap = 0.05, half = (n * seg + (n - 1) * gap) / 2
        ctx.lineCap = 'round'; ctx.lineWidth = 0.1
        for (let i = 0; i < n; i += 1) {
          const x0 = -half + i * (seg + gap) + 0.04, x1 = x0 + seg - 0.08
          const a = at(x0, -1.05), b = at(x1, -1.05)
          ctx.strokeStyle = i < t.hp ? '#ff3b2f' : rgba(pal.text, 0.18)
          ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke()
        }
      }
    }
    // A mine: a dome on the floor, its light blinking faster as it nears going off
    const drawMine = (m) => {
      const left = R.mineFuse - m.age
      const blink = left < 3 ? 7 : 1.6
      const on = (m.age * blink) % 1 < 0.5
      plane(0)
      ctx.fillStyle = rgba(pal.shadow, 0.25)
      const f = fall(0.3)
      ctx.beginPath(); ctx.arc(m.x + f.x, m.y + f.y, 0.25, 0, Math.PI * 2); ctx.fill()
      ctx.fillStyle = pal.dark ? '#1c2440' : '#3a3029'
      ctx.beginPath(); ctx.arc(m.x, m.y, 0.23, 0, Math.PI * 2); ctx.fill()
      plane(0.08)
      ctx.fillStyle = pal.dark ? '#2a3350' : '#4a4038'
      ctx.beginPath(); ctx.arc(m.x, m.y, 0.21, 0, Math.PI * 2); ctx.fill()
      ctx.strokeStyle = pal.resolve(m.hue); ctx.lineWidth = 0.06
      ctx.beginPath(); ctx.arc(m.x, m.y, 0.18, 0, Math.PI * 2); ctx.stroke()
      if (on) {
        const glow = ctx.createRadialGradient(m.x, m.y, 0, m.x, m.y, 0.3)
        glow.addColorStop(0, left < 3 ? '#ff5b4a' : '#ffe27a'); glow.addColorStop(1, 'rgba(255, 200, 80, 0)')
        ctx.fillStyle = glow
        ctx.beginPath(); ctx.arc(m.x, m.y, 0.3, 0, Math.PI * 2); ctx.fill()
      }
    }
    // A shell, flying at the height of the barrels, its shadow on the floor
    const SHELL_Z = BARREL_Z
    const drawShell = (s) => {
      if (s.lob) { drawLobbed(s); return }
      const a = Math.atan2(s.vy, s.vx)
      plane(0)
      ctx.fillStyle = rgba(pal.shadow, 0.28)
      ctx.beginPath(); ctx.ellipse(s.x + 0.06, s.y + 0.1, 0.15, 0.07, a, 0, Math.PI * 2); ctx.fill()
      plane(SHELL_Z)
      ctx.translate(s.x, s.y); ctx.rotate(a)
      if (s.fast) { drawMissile(s); return }
      ctx.fillStyle = '#ffffff'
      ctx.beginPath(); ctx.roundRect(-0.14, -0.065, 0.28, 0.13, 0.065); ctx.fill()
      ctx.fillStyle = pal.resolve(s.hue)
      ctx.beginPath(); ctx.roundRect(-0.14, -0.065, 0.1, 0.13, [0.065, 0, 0, 0.065]); ctx.fill()
    }
    // An artillery shell in the air: a round shell in its tank's colour, lit
    // from above, its shadow on the floor under it smaller and fainter the
    // higher it is
    const drawLobbed = (s) => {
      const z = s.z || 0, k = 1 / (1 + z * 0.7)
      plane(0)
      ctx.fillStyle = rgba(pal.shadow, 0.32 * k)
      ctx.beginPath(); ctx.ellipse(s.x, s.y, 0.17 * k, 0.13 * k, 0, 0, Math.PI * 2); ctx.fill()
      plane(SHELL_Z + z)
      const hue = pal.resolve(s.hue)
      const g = ctx.createRadialGradient(s.x - 0.04, s.y - 0.05, 0.01, s.x, s.y, 0.15)
      g.addColorStop(0, shade(hue, 0.55)); g.addColorStop(0.55, hue); g.addColorStop(1, shade(hue, -0.55))
      ctx.fillStyle = g
      ctx.beginPath(); ctx.arc(s.x, s.y, 0.14, 0, Math.PI * 2); ctx.fill()
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.6)'; ctx.lineWidth = 0.025
      ctx.stroke()
    }
    // Where anyone else's artillery shell will burst, on the floor: a red
    // ring as wide as its blast, filling in and closing on it as the shell
    // gets there (yours shown by your crosshair)
    const drawLandings = (w) => {
      plane(0)
      const P = R.playerOf(w)
      for (const s of w.shells) {
        if (!s.lob || (P && s.owner === P.id)) continue
        const p = s.p ?? Math.min(1, s.age / s.dur)
        // (as far as its burst will reach: an enemy's less far than yours)
        const r = s.r ?? R.LOB_R
        const pulse = 0.75 + 0.25 * Math.sin(performance.now() / (p > 0.7 ? 60 : 120))
        ctx.fillStyle = rgba('#ff3b2f', (0.12 + 0.2 * p) * pulse)
        ctx.beginPath(); ctx.arc(s.tx, s.ty, r, 0, Math.PI * 2); ctx.fill()
        ctx.strokeStyle = rgba('#ff3b2f', 0.75 * pulse); ctx.lineWidth = 0.05
        ctx.beginPath(); ctx.arc(s.tx, s.ty, r, 0, Math.PI * 2); ctx.stroke()
        ctx.beginPath(); ctx.arc(s.tx, s.ty, r * (1 - p) + 0.08, 0, Math.PI * 2); ctx.stroke()
      }
    }
    // A missile (the rocket tank's, and the dart's): a long white body with
    // a pointed nose in its tank's colour, fins at its tail, and a flame
    // roaring out behind it, flickering (drawn already turned its way, at
    // the height of the barrels)
    const drawMissile = (s) => {
      const hue = pal.resolve(s.hue)
      const flick = 0.8 + 0.2 * Math.sin(performance.now() / 28 + s.id * 1.7) + 0.08 * Math.sin(performance.now() / 11 + s.id)
      const tail = -0.2, len = 0.46 * flick
      // the flame: a soft glow, an orange plume, and a white-hot core
      const glow = ctx.createRadialGradient(tail - 0.08, 0, 0, tail - 0.08, 0, 0.34)
      glow.addColorStop(0, 'rgba(255, 190, 90, 0.55)'); glow.addColorStop(1, 'rgba(255, 120, 40, 0)')
      ctx.fillStyle = glow
      ctx.beginPath(); ctx.arc(tail - 0.08, 0, 0.34, 0, Math.PI * 2); ctx.fill()
      const plume = ctx.createLinearGradient(tail - len, 0, tail, 0)
      plume.addColorStop(0, 'rgba(255, 70, 20, 0)'); plume.addColorStop(0.5, 'rgba(255, 110, 30, 0.85)'); plume.addColorStop(1, 'rgba(255, 190, 70, 1)')
      ctx.fillStyle = plume
      ctx.beginPath(); ctx.moveTo(tail, -0.07)
      ctx.quadraticCurveTo(tail - len * 0.55, -0.1, tail - len, 0)
      ctx.quadraticCurveTo(tail - len * 0.55, 0.1, tail, 0.07); ctx.closePath(); ctx.fill()
      const core = ctx.createLinearGradient(tail - len * 0.55, 0, tail, 0)
      core.addColorStop(0, 'rgba(255, 240, 180, 0)'); core.addColorStop(1, 'rgba(255, 255, 235, 1)')
      ctx.fillStyle = core
      ctx.beginPath(); ctx.moveTo(tail, -0.035)
      ctx.quadraticCurveTo(tail - len * 0.3, -0.045, tail - len * 0.55, 0)
      ctx.quadraticCurveTo(tail - len * 0.3, 0.045, tail, 0.035); ctx.closePath(); ctx.fill()
      // the fins, above and below its tail
      ctx.fillStyle = shade(hue, -0.25)
      for (const side of [-1, 1]) {
        ctx.beginPath(); ctx.moveTo(tail + 0.13, side * 0.055); ctx.lineTo(tail - 0.01, side * 0.15); ctx.lineTo(tail - 0.03, side * 0.055); ctx.closePath(); ctx.fill()
      }
      // its body, lit from above, and the nozzle
      const body = ctx.createLinearGradient(0, -0.065, 0, 0.065)
      body.addColorStop(0, '#ffffff'); body.addColorStop(0.55, '#e4e8ef'); body.addColorStop(1, '#a9b1bf')
      ctx.fillStyle = body
      ctx.beginPath(); ctx.roundRect(tail, -0.06, 0.34, 0.12, 0.03); ctx.fill()
      ctx.fillStyle = '#5b6372'
      ctx.fillRect(tail - 0.025, -0.045, 0.03, 0.09)
      // the nose, in its tank's colour, and a band behind it
      const nose = ctx.createLinearGradient(0, -0.06, 0, 0.06)
      nose.addColorStop(0, shade(hue, 0.35)); nose.addColorStop(1, shade(hue, -0.3))
      ctx.fillStyle = nose
      ctx.beginPath(); ctx.moveTo(0.14, -0.06); ctx.quadraticCurveTo(0.27, -0.05, 0.31, 0); ctx.quadraticCurveTo(0.27, 0.05, 0.14, 0.06); ctx.closePath(); ctx.fill()
      ctx.fillStyle = hue
      ctx.fillRect(0.0, -0.06, 0.035, 0.12)
    }
    const drawSmoke = (w) => {
      plane(SHELL_Z)
      for (const p of w.smoke) {
        const k = p.age / 0.45
        ctx.fillStyle = pal.dark ? `rgba(200, 215, 255, ${0.28 * (1 - k)})` : `rgba(255, 255, 255, ${0.6 * (1 - k)})`
        ctx.beginPath(); ctx.arc(p.x, p.y, 0.05 + k * 0.12, 0, Math.PI * 2); ctx.fill()
      }
    }
    const drawAir = (w) => {
      plane(0.3)
      for (const b of w.bits) {
        const k = b.age / b.life
        ctx.fillStyle = b.hot ? `rgba(255, ${Math.round(220 - k * 140)}, 90, ${1 - k})` : rgba(pal.text, 0.35 * (1 - k))
        ctx.beginPath(); ctx.arc(b.x, b.y, (b.hot ? 0.09 : 0.05) * (1 - k * 0.5), 0, Math.PI * 2); ctx.fill()
      }
      for (const b of w.blasts) {
        const k = b.age / 0.6, r = b.r * (0.35 + 0.65 * (1 - Math.pow(1 - Math.min(1, k * 1.6), 3)))
        const g = ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, r)
        g.addColorStop(0, `rgba(255, 255, 240, ${0.95 * (1 - k)})`)
        g.addColorStop(0.45, rgba(pal.b, 0.75 * (1 - k)))
        g.addColorStop(1, rgba(pal.b, 0))
        ctx.fillStyle = g
        ctx.beginPath(); ctx.arc(b.x, b.y, r, 0, Math.PI * 2); ctx.fill()
        ctx.strokeStyle = `rgba(255, 255, 255, ${0.8 * (1 - k)})`; ctx.lineWidth = 0.05
        ctx.beginPath(); ctx.arc(b.x, b.y, r, 0, Math.PI * 2); ctx.stroke()
      }
    }
    // where you are aiming: a line of dots from the barrel to the pointer
    const drawAim = (w) => {
      const I = input.current
      const P = R.playerOf(w)
      if (!P?.alive || G.phase !== 'play') return
      // (drawn at the barrels' height, where the shells fly)
      plane(SHELL_Z)
      // the aiming thumb: where the shot would go, off the walls and all
      if (I.aim?.aiming) {
        const path = R.traceShot(w, P, P.turret, P.kind.bounces, 30).path
        ctx.save()
        ctx.strokeStyle = rgba(pal.text, 0.5); ctx.lineWidth = 0.09; ctx.lineCap = 'round'
        ctx.setLineDash([0.01, 0.3])
        ctx.beginPath(); ctx.moveTo(path[0].x, path[0].y)
        for (const q of path.slice(1)) ctx.lineTo(q.x, q.y)
        ctx.stroke()
        ctx.restore()
        return
      }
      if (!I.pointer || touchNow) return
      // the crosshair goes only so far from the tank, however far off the
      // pointer is: on the line towards it, at most AIM_REACH squares out
      // (and never past the arena's edge)
      let to = toWorld(I.pointer, SHELL_Z)
      const mouse = to
      const m = 0.35, dx = to.x - P.x, dy = to.y - P.y
      // (artillery: no further than its shells go)
      let k = Math.min(1, Math.min(AIM_REACH, P.kind.range || AIM_REACH) / (Math.hypot(dx, dy) || 1))
      if (dx > 0) k = Math.min(k, (R.COLS - m - P.x) / dx)
      if (dx < 0) k = Math.min(k, (m - P.x) / dx)
      if (dy > 0) k = Math.min(k, (R.ROWS - m - P.y) / dy)
      if (dy < 0) k = Math.min(k, (m - P.y) / dy)
      to = { x: P.x + dx * Math.max(0, k), y: P.y + dy * Math.max(0, k) }
      const d = Math.hypot(to.x - P.x, to.y - P.y)
      ctx.fillStyle = rgba(pal.text, 0.35)
      // (always the same dots, spread evenly from the barrel to the
      // crosshair: drawn closer together or further apart as it moves,
      // rather than more of them or fewer)
      const from = 0.7, upTo = Math.max(from, d - 0.3)
      for (let i = 0; i < AIM_DOTS; i += 1) {
        const s = from + ((upTo - from) * i) / (AIM_DOTS - 1)
        ctx.beginPath(); ctx.arc(P.x + Math.cos(P.turret) * s, P.y + Math.sin(P.turret) * s, 0.045, 0, Math.PI * 2); ctx.fill()
      }
      ctx.strokeStyle = rgba(pal.text, 0.7); ctx.lineWidth = 0.05
      ctx.beginPath(); ctx.arc(to.x, to.y, 0.22, 0, Math.PI * 2); ctx.stroke()
      ctx.beginPath(); ctx.moveTo(to.x - 0.34, to.y); ctx.lineTo(to.x - 0.12, to.y); ctx.moveTo(to.x + 0.12, to.y); ctx.lineTo(to.x + 0.34, to.y)
      ctx.moveTo(to.x, to.y - 0.34); ctx.lineTo(to.x, to.y - 0.12); ctx.moveTo(to.x, to.y + 0.12); ctx.lineTo(to.x, to.y + 0.34); ctx.stroke()
      // (artillery: the reach of its burst there, round the crosshair)
      if (P.kind.lob) {
        ctx.strokeStyle = rgba(pal.text, 0.4); ctx.setLineDash([0.14, 0.1])
        ctx.beginPath(); ctx.arc(to.x, to.y, R.LOB_R, 0, Math.PI * 2); ctx.stroke()
        ctx.setLineDash([])
      }
      // (the mouse itself hidden, held in the arena: a faint mark where it
      // is, only while it is pushed out past the arena's edge, where the
      // cursor would have left it; and not in full screen)
      const { u, v } = I.held || {}
      if (I.held && !fullRef.current && (u <= 0 || u >= 1 || v <= 0 || v >= 1) && Math.hypot(mouse.x - to.x, mouse.y - to.y) > 0.4) {
        ctx.fillStyle = rgba(pal.text, 0.35)
        const mx = Math.max(0.35, Math.min(R.COLS - 0.35, mouse.x)), my = Math.max(0.35, Math.min(R.ROWS - 0.35, mouse.y))
        ctx.beginPath(); ctx.arc(mx, my, 0.11, 0, Math.PI * 2); ctx.fill()
      }
    }
    // Everything, back to front: the floor; the far wall; the blocks, tanks
    // and shells in order of how near they are, so a block hides what is
    // behind it; the near wall; then what is in the air, and the aim
    const draw = () => {
      const w = G.world
      ctx.setTransform(1, 0, 0, 1, 0, 0)
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      drawFloor(w)
      for (const m of w.mines) drawMine(m)
      drawLandings(w)
      const L = looks()
      drawBorder(L, 'back')
      const items = []
      for (let y = 0; y < R.ROWS; y += 1) {
        for (let x = 0; x < R.COLS; x += 1) {
          if (!solidAt(w, x, y)) continue
          const a = toView(x, y), b = toView(x + 1, y + 1)
          items.push({ near: Math.max(a.y, b.y), draw: () => drawBlock(w, x, y, L) })
        }
      }
      // (a phantom faded as far as it has gone unseen: none of it, once
      // gone, but its tracks, shells and mines)
      for (const t of w.tanks) {
        if (!t.alive) continue
        const seen = R.seenOf(w, t)
        if (seen < 0.01) continue
        items.push({ near: toView(t.x, t.y).y + 0.45, draw: () => { ctx.globalAlpha = seen; drawTank(t); ctx.globalAlpha = 1 } })
      }
      // (a shell lobbed high, in front of what it is over)
      for (const sh of w.shells) items.push({ near: toView(sh.x, sh.y).y + 0.1 + (sh.lob ? (sh.z || 0) * 4 : 0), draw: () => drawShell(sh) })
      items.sort((p, q) => p.near - q.near)
      for (const it of items) it.draw()
      drawSmoke(w)
      drawBorder(L, 'front')
      drawReady(w)
      drawBossBar(w)
      drawAir(w)
      drawAim(w)
    }

    // --- the loop ---
    let raf = 0, last = performance.now()
    const loop = (now) => {
      raf = requestAnimationFrame(loop)
      const dt = Math.min(0.033, (now - last) / 1000)
      last = now
      heldPointer()
      // (a click or a mine asked for between rounds is not saved for the next)
      if (G.phase !== 'play') { input.current.fire = false; input.current.mine = false }
      if (G.mode === 'versus') { vsFrame(now, dt); draw(); return }
      // (a round over, won or lost: nothing more moves, and what is in the air fades)
      if (G.phase === 'hit' || G.phase === 'clear') R.settle(G.world, dt)
      if (G.phase === 'play') {
        const said = readInput()
        if (said.hold) said.fire = true
        const ev = R.step(G.world, dt, said)
        let killed = false
        for (const e of ev) {
          if (e.type === 'fire') { play('fire', e.tank.kind.shellSpeed > 7); e.tank.firedAt = performance.now() }
          else if (e.type === 'hurt') play('hurt')
          else if (e.type === 'bounce') play('bounce')
          else if (e.type === 'clink') play('clink')
          else if (e.type === 'mine') play('mine')
          else if (e.type === 'overheat' || e.type === 'cooled') play(e.type)
          else if (e.type === 'boom') play('boom')
          else if (e.type === 'kill') {
            killed = true
            play('boom')
            if (!e.tank.player) {
              G.kills += 1; earn(e.tank.kind.boss ? EARN.boss : EARN.kill); if (e.tank.kind.boss) beatBoss()
              // (an enemy artillery: one more towards yours, and said so the time it is earned)
              if (e.tank.type === R.GARAGE.artillery.earnedBy.type) {
                const n = artyRef.current + 1
                artyRef.current = n; setArtyKills(n); writeStore(ARTY_KEY, n)
                if (n === R.GARAGE.artillery.earnedBy.n) G.earned = 'The Artillery is in the shop now'
              }
            }
          }
        }
        if (killed) show()
      }
      if (G.phase === 'play') {
        if (!R.playerOf(G.world).alive) {
          G.phase = 'hit'; G.timer = 2.2; G.lives -= 1; R.stopShells(G.world); show()
          setTimeout(() => play('lose'), 500)
        } else if (R.enemiesLeft(G.world) === 0) {
          G.phase = 'clear'; G.timer = 2.4; R.stopShells(G.world)
          earn(EARN.clear)
          if (G.round % 5 === 0 && G.lives < MAX_LIVES) { G.lives += 1; G.extra = true }
          show()
          play('win')
        }
      } else if (G.phase === 'intro' || G.phase === 'hit' || G.phase === 'clear') {
        G.timer -= dt
        if (G.timer <= 0) {
          if (G.phase === 'intro') { G.phase = 'play'; show() }
          // (round 100 the last: cleared, the game is won)
          else if (G.phase === 'clear' && G.round >= R.FINALE_ROUND) {
            G.phase = 'won'
            unlock()
            setBest((b) => { if (G.round > b) { saveBest(G.round); return G.round } return b })
            show()
          }
          else if (G.phase === 'clear') begin(G.round + 1, true)
          else if (G.lives <= 0) {
            G.phase = 'over'
            unlock()
            // (the best: the furthest round reached, as the game over says)
            setBest((b) => { if (G.round > b) { saveBest(G.round); return G.round } return b })
            show()
          }
          else begin(G.round, false)
        }
      }
      draw()
    }
    raf = requestAnimationFrame(loop)

    // --- input ---
    const go = () => {
      if (G.mode === 'versus' || shopRef.current) return false
      if (soundOn.current) sfx.wake()
      if (G.phase === 'ready' || G.phase === 'over' || G.phase === 'won') { G.start(); return true }
      if (G.phase === 'paused') { G.pause(false); return true }
      return false
    }
    const onKey = (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      if (e.code === 'Escape' && performance.now() - freed < 400) return   // (the Escape that let the mouse go)
      if (e.code === 'Escape' && fullRef.current && !document.fullscreenElement) return   // (the Escape that leaves the window-filling full screen)
      if (shopRef.current) return
      if (e.code === 'Escape' || e.code === 'KeyP') { G.pause(G.phase !== 'paused'); return }
      if (GAME_KEYS.has(e.code) || e.code === 'Enter') e.preventDefault()
      if (e.code === 'Enter' || e.code === 'Space') { if (go()) { lock(); return } }
      if (e.code === 'Space' && !e.repeat) input.current.mine = true
      if (GAME_KEYS.has(e.code)) input.current.keys.add(e.code)
    }
    const onKeyUp = (e) => input.current.keys.delete(e.code)
    const onBlur = () => {
      const I = input.current
      I.keys.clear(); I.move = null; I.aim = null; I.aimAngle = null; I.firing = false
      showStick('move', null); showStick('aim', null)
      G.pause(true)
    }
    const onHidden = () => { if (document.hidden) onBlur() }
    const onDown = (e) => {
      const I = input.current
      if (e.pointerType === 'touch') return          // (the thumbs: onTouchDown)
      touchNow = false
      canvas.focus({ preventScroll: true })
      if (!locked()) I.pointer = { x: e.clientX, y: e.clientY }
      if (go()) { lock(); return }
      if (G.phase !== 'play') return
      lock()
      if (e.button === 2) I.mine = true
      else if (e.button === 0) { I.fire = true; I.firing = true }
    }
    // --- the two thumbs, on a touch screen ---
    // (a stick drawn where its thumb went down: a ring, and the knob pushed)
    const showStick = (which, st) => {
      const el = stickRefs.current[which]
      if (!el) return
      if (!st) { el.style.display = 'none'; return }
      el.style.display = ''
      el.style.left = `${st.ox}px`; el.style.top = `${st.oy}px`
      el.firstChild.style.transform = `translate(${(st.x * STICK).toFixed(1)}px, ${(st.y * STICK).toFixed(1)}px)`
    }
    // a thumb's push, as a share of the stick's reach
    const push = (st, e) => {
      const dx = e.clientX - st.ox, dy = e.clientY - st.oy, d = Math.hypot(dx, dy)
      const k = d > STICK ? STICK / d : 1
      st.x = (dx * k) / STICK; st.y = (dy * k) / STICK
      return d
    }
    // the angle in the arena a push on the screen points (turned with it)
    const screenToArena = (x, y) => (uprightRef.current ? Math.atan2(x, -y) : Math.atan2(y, x))
    // a tap: the nearest enemy a shell would reach straight, or else the nearest
    const nearestAim = () => {
      const w = G.world, P = R.playerOf(w)
      let best = null
      for (const t of w.tanks) {
        // (an unseen tank not given away by where the tap aims)
        if (t.player || !t.alive || R.seenOf(w, t) < 0.5) continue
        const a = Math.atan2(t.y - P.y, t.x - P.x), d = Math.hypot(t.x - P.x, t.y - P.y)
        // (artillery: walls or not)
        const clear = P.kind.lob || R.traceShot(w, P, a, 0).tank === t
        const score = d + (clear ? 0 : 100)
        if (!best || score < best.score) best = { a, score }
      }
      return best ? best.a : P.turret
    }
    // how far off the nearest other tank is (as far as it reaches, if none)
    const nearestFar = (P) => {
      let far = Infinity
      for (const t of G.world.tanks) if (t !== P && t.alive && R.seenOf(G.world, t) >= 0.5) far = Math.min(far, Math.hypot(t.x - P.x, t.y - P.y))
      return Math.min(P.kind.range, far)
    }
    const onTouchDown = (e) => {
      if (e.pointerType !== 'touch' || e.target.closest('button, a, .tanks-shop')) return
      touchNow = true
      e.preventDefault()
      if (go()) return
      if (G.phase !== 'play') return
      const I = input.current
      const st = { id: e.pointerId, ox: e.clientX, oy: e.clientY, x: 0, y: 0, t0: performance.now(), aiming: false }
      if (e.clientX < window.innerWidth / 2) { if (!I.move) { I.move = st; showStick('move', st) } }
      else if (!I.aim) { I.aim = st; showStick('aim', st) }
    }
    const onMove = (e) => {
      const I = input.current
      if (e.pointerType === 'touch') {
        if (I.move?.id === e.pointerId) { push(I.move, e); showStick('move', I.move) }
        else if (I.aim?.id === e.pointerId) {
          const d = push(I.aim, e)
          if (d > AIMED) I.aim.aiming = true
          if (I.aim.aiming) { I.aimAngle = screenToArena(I.aim.x, I.aim.y); I.aimReach = Math.min(1, Math.hypot(I.aim.x, I.aim.y) / STICK) }
          showStick('aim', I.aim)
        }
        return
      }
      touchNow = false
      if (I.held) {
        const r = canvas.getBoundingClientRect()
        I.held.u = clamp01(I.held.u + (e.movementX || 0) / r.width)
        I.held.v = clamp01(I.held.v + (e.movementY || 0) / r.height)
        heldPointer()
        return
      }
      I.pointer = { x: e.clientX, y: e.clientY }
    }
    const onUp = (e) => {
      const I = input.current
      if (e.pointerType !== 'touch' && e.button === 0) I.firing = false
      if (I.move?.id === e.pointerId) { I.move = null; showStick('move', null); return }
      if (I.aim?.id !== e.pointerId) return
      const st = I.aim
      I.aim = null
      showStick('aim', null)
      if (e.type === 'pointerup' && G.phase === 'play') {
        // let go aimed: fired that way; tapped: at the nearest tank
        if (!st.aiming) { I.aimAngle = nearestAim(); I.aimReach = null }
        else { I.aimAngle = screenToArena(st.x, st.y); I.aimReach = Math.min(1, Math.hypot(st.x, st.y) / STICK) }
        I.fire = true
        // (the angle held for the frame that fires, then given back)
        requestAnimationFrame(() => requestAnimationFrame(() => { if (!input.current.aim) { input.current.aimAngle = null; input.current.aimReach = null } }))
      } else I.aimAngle = null
    }
    const noMenu = (e) => e.preventDefault()
    G.layMine = () => { if (G.phase === 'play') input.current.mine = true }

    window.addEventListener('keydown', onKey)
    document.addEventListener('pointerlockchange', onLockChange)
    window.addEventListener('keyup', onKeyUp)
    window.addEventListener('blur', onBlur)
    document.addEventListener('visibilitychange', onHidden)
    canvas.addEventListener('pointerdown', onDown)
    const page = pageRef.current
    page.addEventListener('pointerdown', onTouchDown)
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    window.addEventListener('pointercancel', onUp)
    canvas.addEventListener('contextmenu', noMenu)
    return () => {
      cancelAnimationFrame(raf)
      shut()
      document.removeEventListener('pointerlockchange', onLockChange)
      unlock()
      themeWatch.disconnect()
      window.removeEventListener('resize', fit)
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('keyup', onKeyUp)
      window.removeEventListener('blur', onBlur)
      document.removeEventListener('visibilitychange', onHidden)
      canvas.removeEventListener('pointerdown', onDown)
      page.removeEventListener('pointerdown', onTouchDown)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', onUp)
      canvas.removeEventListener('contextmenu', noMenu)
    }
  }, [])

  // (turned: the canvas sized again, and drawn the new way round)
  useEffect(() => { uprightRef.current = upright; fullRef.current = full; game.current?.refit() }, [upright, full])

  const AW = Math.round((upright ? VIEW.up : VIEW.flat).w), AH = Math.round((upright ? VIEW.up : VIEW.flat).h)
  const tap = touch ? 'Tap' : 'Click'
  const tanks = (n) => `${n} enemy ${n === 1 ? 'tank' : 'tanks'}`
  const banner = {
    ready: { big: 'Glass Tanks', small: `${tap} to start` },
    intro: hud.round === R.FINALE_ROUND
      ? { big: `Round ${hud.round}`, small: `${tanks(hud.left)}. Phantoms vanish once the round starts: watch for their tracks`, kinds: hud.kinds }
      : { big: hud.round === R.BOSS_ROUND ? 'Final boss' : `Round ${hud.round}`, small: hud.round === R.BOSS_ROUND ? 'It takes six hits. Wait for its barrels to overheat' : R.STAPLES[hud.round] ? `${R.STAPLES[hud.round].name}  ·  ${tanks(hud.left)}` : tanks(hud.left), kinds: hud.kinds },
    clear: hud.round === R.FINALE_ROUND
      ? { big: `Round ${hud.round} clear!`, small: `${hud.earned ? `${hud.earned}  ·  ` : ''}That was the last of them` }
      : hud.round === R.BOSS_ROUND
      ? { big: 'Boss down!', small: `+${EARN.boss} coins${hud.unlocked ? '  ·  The Minigun is in the shop now' : ''}${hud.extra ? '  ·  Extra life!' : ''}  ·  On to round ${hud.round + 1}` }
      : { big: 'Round clear!', small: `${hud.earned ? `${hud.earned}  ·  ` : ''}${hud.extra ? 'Extra life!' : `On to round ${hud.round + 1}`}` },
    hit: { big: 'Hit!', small: `${hud.earned ? `${hud.earned}  ·  ` : ''}${hud.lives > 0 ? `${hud.lives} ${hud.lives === 1 ? 'life' : 'lives'} left` : 'No lives left'}` },
    over: {
      big: 'Game over',
      small: `You reached round ${hud.round} and took out ${hud.kills} ${hud.kills === 1 ? 'tank' : 'tanks'}. ${tap} to play again`,
    },
    won: {
      big: 'You beat Glass Tanks!',
      small: `All ${R.FINALE_ROUND} rounds, and ${hud.kills} ${hud.kills === 1 ? 'tank' : 'tanks'} taken out. ${tap} to play again`,
    },
    paused: { big: 'Paused', small: `${tap} or press P to carry on` },
  }[hud.phase]
  // online: the score as you see it, and each player's tank
  const vs = hud.mode === 'versus'
  const M = R.modeOf(hud.vmode), ffa = hud.vmode === 'ffa', two = hud.vmode === '2v1'
  const named = (side) => seatLabel(hud.vmode, side, hud.side)
  // (by side: yours against theirs, or every one for themselves each player's)
  const mine = hud.score[ffa ? hud.side : hud.team] ?? 0, theirs = hud.score[ffa ? -1 : 1 - hud.team] ?? 0
  const scoreSaid = ffa ? hud.score.map((n, i) => `${named(i)} ${n}`).join('  ·  ') : `${mine} – ${theirs}`
  const sides = R.sidesOf(hud.brought)
  const won = hud.winner === hud.team
  const others = hud.want.filter((w, i) => w && i !== hud.side).length
  const vsBanner = vs ? {
    queue: { big: 'Finding an opponent', small: 'Waiting for someone else to join the queue. Keep this tab open.' },
    joining: { big: ffa || two ? 'Match starting!' : 'Opponent found!', small: 'Joining the match' },
    intro: {
      big: `Round ${hud.vround}`, small: `${scoreSaid}  ·  first to ${R.WIN_AT} wins`,
      kinds: sides.map((k, i) => { const hits = Math.max(M.hp?.[i] || 1, k.hp || 1); return { name: `${named(i)} (${k.name}${hits > 1 ? `, ${hits} hits` : ''})`, hue: k.hue, n: 1 } }),
    },
    point: hud.winner === null ? null : {
      big: won
        ? (two && hud.team === 0 ? 'Your side took the round!' : 'You took the round!')
        : hud.winner < 0 ? (ffa ? 'No one left standing' : 'Every tank hit')
          : ffa ? `${named(hud.winner)} took the round` : 'They took the round',
      small: `${scoreSaid}${won ? `  ·  +${EARN.round} coins` : ''}`,
    },
    over: {
      big: won ? (two && hud.team === 0 ? 'Your side wins!' : 'You win!') : ffa ? `${named(hud.winner)} wins` : 'You lose',
      small: `${scoreSaid}${won ? `  ·  +${EARN.match} coins` : ''}. ${hud.want[hud.side]
        ? (hud.want.length > 2 ? 'Waiting for everyone to say yes' : 'Waiting for them to say yes')
        : others ? (hud.want.length > 2 ? `${others} of the others want a rematch!` : 'They want a rematch!') : `Rematch, or ${ffa || two ? 'back to the lobby' : 'find someone new'}?`}`,
    },
    left: ffa || two
      ? { big: `${hud.leftSide != null ? (named(hud.leftSide) === 'Them' ? 'They' : named(hud.leftSide)) : 'A player'} left`, small: 'Back to the lobby, or go back to playing alone.' }
      : { big: 'Your opponent left', small: 'Find someone new, or go back to playing alone.' },
    error: { big: "Couldn't reach the game server", small: 'Check your connection, and try again.' },
  }[hud.vphase] : null
  // the lobby of seats: who is sat where, in its sides
  const lobby = vs && hud.vphase === 'lobby' ? hud.lobby : null
  const lobbyGroups = two
    ? [{ title: 'Team of two', seats: [0, 1] }, { title: `On your own  ·  takes ${M.hp[2]} hits`, seats: [2] }]
    : [{ title: 'Every one for themselves', seats: [0, 1, 2, 3] }]
  const sat = lobby ? lobby.seats.filter(Boolean).length : 0
  const sitting = lobby ? lobby.seats.some((x) => x?.you) : false
  const shown = vs ? (hud.vphase === 'lobby' ? null : vsBanner) : banner
  const how = touch
    ? 'Left thumb drives. Right thumb aims, and fires when you let go (or tap to fire at the nearest tank).'
    : 'WASD or the arrow keys to drive, the mouse to aim, click to fire, space for a mine. Esc frees the mouse; F for full screen.'

  return (
    <div ref={pageRef} style={{
      // (the thumbs hold the page still while a round is on, and only then)
      touchAction: touch && hud.phase !== 'ready' && hud.phase !== 'over' ? 'none' : undefined,
      minHeight: 'var(--screen)',
      background: 'var(--bg)',
      color: 'var(--text)',
      fontFamily: 'system-ui',
      display: 'flex',
      flexDirection: short ? 'row' : 'column',
      alignItems: 'center',
      justifyContent: 'center',
      padding: short ? '70px 24px 20px' : '110px 16px 60px',
    }}>
      <div ref={stageRef} className={`tanks-stage${full ? ' tanks-full' : ''}`} style={{
        display: 'flex',
        flexDirection: short && !full ? 'row' : 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: full ? 10 : short ? 24 : 14,
        width: '100%',
      }}>
      <div style={{
        width: full
          ? `min(100%, calc((100dvh - ${touch ? 96 : 84}px) * ${(AW / AH).toFixed(4)}))`
          : short
            ? `min(${AW}px, calc((var(--screen) - 150px) * ${(AW / AH).toFixed(4)}))`
            : `min(${AW}px, calc((var(--screen) - 250px) * ${(AW / AH).toFixed(4)}))`,
        maxWidth: '100%',
      }}>
        <div style={{
          display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'baseline', gap: '4px 12px',
          marginBottom: 8, fontSize: TYPE.small, color: 'var(--text-muted)', letterSpacing: '0.08em',
        }}>
          <span>{vs ? `GLASS TANKS  ·  ${M.name.toUpperCase()}` : 'GLASS TANKS'}</span>
          <span style={{ whiteSpace: 'nowrap' }}>
            {vs
              ? hud.vphase === 'lobby'
                ? `${lobby?.people ?? 0} IN THE LOBBY`
                : ffa
                  ? `${scoreSaid.toUpperCase()}   ·   FIRST TO ${R.WIN_AT}`
                  : `${two && hud.team === 0 ? 'YOUR SIDE' : 'YOU'} ${mine} – ${theirs} THEM   ·   FIRST TO ${R.WIN_AT}`
              : `ROUND ${hud.round}   ·   LIVES ${Math.max(0, hud.lives)}   ·   ${hud.left} LEFT${best > 0 ? `   ·   BEST ${best}` : ''}`}
            {`   ·   ${coinsSaid(coins, 'coin').toUpperCase()}`}
          </span>
        </div>
        <div style={{ position: 'relative' }}>
          <canvas
            ref={canvasRef}
            tabIndex={-1}
            className="tanks-arena"
            style={{
              width: '100%', height: 'auto', aspectRatio: `${AW} / ${AH}`, display: 'block',
              touchAction: 'none', outline: 'none',
              cursor: hud.phase === 'play' && !touch ? 'none' : 'pointer',
            }}
          />
          {/* the thumbs' sticks, shown where each went down */}
          {['move', 'aim'].map((which) => (
            <div key={which} ref={(el) => { stickRefs.current[which] = el }} className={`tanks-stick tanks-stick-${which}`} style={{ display: 'none' }} aria-hidden="true">
              <i />
            </div>
          ))}
          {shown && !shop && (
            <div className="tanks-banner" aria-live="polite">
              <div className="tanks-banner-card glass nav-glass">
                <strong>{shown.big}</strong>
                <span>{shown.small}</span>
                {shown.kinds?.length > 0 && (
                  <span className="tanks-kinds">
                    {shown.kinds.map((k) => (
                      <span key={k.name}><i style={{ background: k.hue }} />{k.n > 1 ? `${k.n} ${many(k.name)}` : k.name}</span>
                    ))}
                  </span>
                )}
              </div>
            </div>
          )}
          {vs && hud.vphase === 'lobby' && !shop && (
            <div className="tanks-shop" role="dialog" aria-label={`${M.name} lobby`}>
              <div className="tanks-shop-card tanks-lobby-card glass nav-glass">
                <div className="tanks-shop-head">
                  <strong>{M.name} lobby</strong>
                  <span>{lobby ? `${lobby.people} here  ·  ${sat} of ${M.seats} seats taken` : 'Connecting…'}</span>
                </div>
                <p className="tanks-shop-how">
                  {two
                    ? 'Take a seat on a side. The match starts as soon as all three seats are taken. Shells and mines hit everyone, teammates too.'
                    : 'Take a seat. The match starts when all four are taken, or when someone sat down presses Start with two or more in.'}
                  {' '}You play with the tank you drive ({R.garageKind(chosen).name}).
                </p>
                <div className="tanks-lobby-sides">
                  {lobbyGroups.map((g) => (
                    <div key={g.title} className="tanks-lobby-side">
                      <small>{g.title}</small>
                      {g.seats.map((i) => {
                        const seat = lobby?.seats[i]
                        const k = seat && R.garageKind(seat.tank)
                        return (
                          <div key={i} className={`tanks-shop-item tanks-lobby-seat${seat?.you ? ' tanks-shop-chosen' : ''}`}>
                            {k ? <TankIcon size={36} hue={k.hue} guns={k.auto ? 3 : 1} matte={k.matte} lob={k.lob} /> : <span className="tanks-lobby-empty" aria-hidden="true" />}
                            <div className="tanks-shop-words">
                              <strong>{seat ? (seat.you ? 'You' : 'Taken') : 'Empty seat'}</strong>
                              <small>{k ? k.name : ffa ? `Player ${i + 1}` : two && i === 2 ? 'Alone' : `Teammate ${i + 1}`}</small>
                            </div>
                            {seat?.you
                              ? <button type="button" className="pool-button" onClick={() => game.current?.stand()}>Stand up</button>
                              : !seat && <button type="button" className="pool-button pool-button-go" disabled={!lobby} onClick={() => game.current?.sit(i)}>Sit here</button>}
                          </div>
                        )
                      })}
                    </div>
                  ))}
                </div>
                {ffa && (
                  <div className="tanks-lobby-go">
                    <button type="button" className="pool-button pool-button-go" disabled={!sitting || sat < M.least} onClick={() => game.current?.startNow()}>
                      Start{sat >= M.least ? ` with ${sat}` : ''}
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}
          {shop && (
            <div className="tanks-shop" role="dialog" aria-label="Tank shop">
              <div className="tanks-shop-card glass nav-glass">
                <div className="tanks-shop-head">
                  <strong>Shop</strong>
                  <span>{coinsSaid(coins, 'coin')}</span>
                  <button type="button" className="pool-button" onClick={() => setShop(false)}>Done</button>
                </div>
                <p className="tanks-shop-how">
                  Coins come from playing: {EARN.kill} for each enemy tank, {EARN.clear} for each round cleared, and
                  one against one {EARN.round} for each round you take and {EARN.match} more for the match.
                  The tank you drive goes with you into a match.
                </p>
                <div className="tanks-shop-list">
                  {Object.entries(R.GARAGE).map(([id, k]) => {
                    const have = owned.includes(id)
                    return (
                      <div key={id} className={`tanks-shop-item${chosen === id ? ' tanks-shop-chosen' : ''}`}>
                        <TankIcon size={52} hue={k.hue} guns={k.auto ? 3 : 1} matte={k.matte} lob={k.lob} />
                        <div className="tanks-shop-words">
                          <strong>{k.name}</strong>
                          <span>{k.blurb}</span>
                          <small>{statsOf(k)}</small>
                        </div>
                        {chosen === id
                          ? <button type="button" className="pool-button pool-button-on" disabled>Driving</button>
                          : have
                            ? <button type="button" className="pool-button" onClick={() => drive(id)}>Drive</button>
                            : k.afterBoss && !beaten
                              ? <button type="button" className="pool-button" disabled title="Beat the final boss, after round 12, to buy it">Beat the boss</button>
                              : k.earnedBy && artyKills < k.earnedBy.n
                                ? <button type="button" className="pool-button" disabled title={`Destroy ${k.earnedBy.n} enemy artillery tanks, from round ${R.BOSS_ROUND + 3} on, to buy it`}>{artyKills}/{k.earnedBy.n} artillery</button>
                              : <button type="button" className="pool-button pool-button-go" disabled={coins < k.price} onClick={() => buy(id)}>Buy · {k.price}</button>}
                      </div>
                    )
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      <div style={{ textAlign: short && !full ? 'left' : 'center', maxWidth: short && !full ? 220 : 560 }}>
        {!full && <p style={{ margin: 0, fontSize: TYPE.small, color: 'var(--text-muted)' }}>{how}</p>}
        <div style={{ display: 'flex', gap: 8, justifyContent: short && !full ? 'flex-start' : 'center', marginTop: full ? 0 : 12, flexWrap: 'wrap' }}>
          {!vs && (
            <>
              <button type="button" className="pool-button pool-button-go" onClick={() => { setShop(false); game.current?.queue() }}>
                1v1 online
              </button>
              <button type="button" className="pool-button pool-button-go" onClick={() => { setShop(false); game.current?.lobby('2v1') }}>
                2v1 online
              </button>
              <button type="button" className="pool-button pool-button-go" onClick={() => { setShop(false); game.current?.lobby('ffa') }}>
                Free-for-all
              </button>
              <button type="button" className={`pool-button${shop ? ' pool-button-on' : ''}`} aria-pressed={shop}
                onClick={() => { if (!shop) game.current?.pause(true); setShop(!shop) }}>
                Shop
              </button>
              {UNLIMITED && (
                // (on the dev server only: straight to any round, the ones made
                // by hand and then the made-up ones after them)
                <select className="pool-button tanks-round-pick" aria-label="Go to round" value=""
                  onChange={(e) => { const n = Number(e.target.value); if (n) { setShop(false); game.current?.startAt(n); canvasRef.current?.focus({ preventScroll: true }) } }}>
                  <option value="" disabled>Round…</option>
                  {Array.from({ length: R.FINALE_ROUND }, (_, i) => (
                    <option key={i} value={i + 1}>Round {i + 1}{i + 1 === R.BOSS_ROUND ? ' (boss)' : i + 1 === R.FINALE_ROUND ? ' (phantoms)' : R.STAPLES[i + 1] ? ` (${R.STAPLES[i + 1].name})` : i < R.LEVELS.length ? '' : ' (made up)'}</option>
                  ))}
                </select>
              )}
            </>
          )}
          {vs && hud.vphase === 'over' && (
            <button type="button" className="pool-button pool-button-go" disabled={hud.want[hud.side]} onClick={() => game.current?.rematch()}>
              {hud.want[hud.side] ? 'Rematch asked' : 'Rematch'}
            </button>
          )}
          {vs && ['over', 'left', 'error'].includes(hud.vphase) && (
            <button type="button" className="pool-button" onClick={() => (hud.vmode === '1v1' ? game.current?.queue() : game.current?.lobby(hud.vmode))}>
              {hud.vmode === '1v1' ? 'New opponent' : 'Back to the lobby'}
            </button>
          )}
          {vs && (
            <button type="button" className="pool-button" onClick={() => game.current?.leave()}>
              {hud.vphase === 'queue' || hud.vphase === 'joining' ? 'Cancel' : hud.vphase === 'lobby' ? 'Leave the lobby' : ['over', 'left', 'error'].includes(hud.vphase) ? 'Back to solo' : 'Leave match'}
            </button>
          )}
          {touch && R.garageKind(chosen).mines > 0 && (
            <button type="button" className="pool-button"
              onPointerDown={(e) => { e.preventDefault(); game.current?.layMine() }}>
              Lay a mine
            </button>
          )}
          <button type="button" className={`pool-button${sound ? ' pool-button-on' : ''}`} aria-pressed={sound} onClick={toggleSound}>
            Sound {sound ? 'on' : 'off'}
          </button>
          <button type="button" className="pool-button" aria-pressed={full} onClick={toggleFull}>
            {full ? 'Exit full screen' : 'Full screen'}{touch ? '' : ' (F)'}
          </button>
        </div>
        {!full && (
          <p style={{ marginTop: short ? 14 : 20 }}>
            <Link to="/" className="hub-link" style={{ color: 'var(--text-muted)', fontSize: TYPE.small }}>
              Back to home
            </Link>
          </p>
        )}
      </div>
      </div>
    </div>
  )
}
