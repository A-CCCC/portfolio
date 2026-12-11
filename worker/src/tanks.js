// worker/src/tanks.js
//
// Glass Tanks online: people each at their own computer, one against one,
// two against one, or every one for themselves (two to four of them).
//
// One against one has a queue (one for everyone): the first to come waits,
// and the next one in is paired with them. Two against one and every one for
// themselves each have a lobby (one for everyone) of seats, which all who
// come see and take one of: a match begins once every seat is taken, or,
// every one for themselves, once two or more are sat down and one of them
// says to start. Either way those playing are each sent the name of a room of
// their own, made up on the spot, and their seat in it. Each then joins that
// room, with the tank they chose in the shop, which runs the match: the same
// rules as the game in the page (src/components/tanks-rules.js), thirty
// steps a second, with what each player is pressing as they send it, and
// what happens sent to them all after every step for their screens to draw.
//
// A room's name is a random UUID handed only to its players, so no one else
// can find their way into it. Nothing is kept once a match is over: there is
// nothing stored.

import { DurableObject } from 'cloudflare:workers'
import * as R from '../../src/components/tanks-rules.js'

const TICK_MS = 1000 / 30
const INTRO = 2.4            // seconds of "Round n" before it starts
const AFTER = 2.5            // seconds of a round's result before the next
const NO_SHOW = 20000        // ms to wait for the others to come into the room
const MAX_MESSAGE = 512      // bytes: an input is far smaller

const json = (o) => JSON.stringify(o)
const r3 = (v) => Math.round(v * 1000) / 1000
const blank = () => ({ move: { x: 0, y: 0 }, aim: null, fire: false, mine: false })
const readJson = (data) => {
  if (typeof data !== 'string' || data.length > MAX_MESSAGE) return null
  try { return JSON.parse(data) } catch { return null }
}

// a WebSocket for the client, and its other end for here
function socketPair() {
  const pair = new WebSocketPair()
  const [client, server] = Object.values(pair)
  server.accept()
  return { client, server, response: new Response(null, { status: 101, webSocket: client }) }
}
const isUpgrade = (request) => request.headers.get('Upgrade')?.toLowerCase() === 'websocket'
const safeSend = (ws, message) => { try { ws.send(message); return true } catch { return false } }

// The queue for one against one, and (as other objects of the same kind, one
// for each) the lobbies of seats for the other ways to play
export class TanksLobby extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env)
    this.waiting = null
    this.mode = null
    this.seats = null
    this.here = new Set()
  }

  async fetch(request) {
    if (!isUpgrade(request)) return new Response('A WebSocket is expected here', { status: 426 })
    const mode = new URL(request.url).searchParams.get('mode')
    if (mode === '2v1' || mode === 'ffa') return this.seated(mode)
    const { server, response } = socketPair()
    const other = this.waiting
    // (someone already waiting, and still there: the two are a match)
    if (other && other !== server && safeSend(other, json({ type: 'ping' }))) {
      this.waiting = null
      const room = crypto.randomUUID()
      const left = Math.random() < 0.5 ? 0 : 1
      safeSend(other, json({ type: 'matched', room, side: left, mode: '1v1', n: 2 }))
      safeSend(server, json({ type: 'matched', room, side: 1 - left, mode: '1v1', n: 2 }))
      return response
    }
    this.waiting = server
    safeSend(server, json({ type: 'queued' }))
    const gone = () => { if (this.waiting === server) this.waiting = null }
    server.addEventListener('close', gone)
    server.addEventListener('error', gone)
    return response
  }

  // A lobby of seats: all who are in it, and who is sat where with which tank
  seated(mode) {
    const M = R.MODES[mode]
    this.mode = mode
    this.seats ??= Array(M.seats).fill(null)
    const { server, response } = socketPair()
    this.here.add(server)
    const stand = () => { this.seats = this.seats.map((s) => (s?.ws === server ? null : s)) }
    server.addEventListener('message', (e) => {
      const m = readJson(e.data)
      if (m?.t === 'ping') { safeSend(server, json({ type: 'pong', c: m.c })); return }
      if (m?.t === 'sit' && Number.isInteger(m.seat) && m.seat >= 0 && m.seat < M.seats && !this.seats[m.seat]) {
        stand()
        this.seats[m.seat] = { ws: server, tank: Object.hasOwn(R.GARAGE, m.tank) ? m.tank : 'glass' }
        this.begin(false)
      } else if (m?.t === 'stand') { stand(); this.tell() }
      else if (m?.t === 'start' && this.seats.some((s) => s?.ws === server)) this.begin(true)
    })
    const gone = () => { if (!this.here.delete(server)) return; stand(); this.tell() }
    server.addEventListener('close', gone)
    server.addEventListener('error', gone)
    this.tell()
    return response
  }

  // a match from the seats: every one of them taken, or (asked to start)
  // enough of them
  begin(asked) {
    const M = R.MODES[this.mode]
    // (anyone sat down but gone: their seat empty again)
    this.seats = this.seats.map((s) => (s && safeSend(s.ws, json({ type: 'ping' })) ? s : null))
    const sat = this.seats.filter(Boolean)
    if (sat.length === M.seats || (asked && sat.length >= M.least)) {
      const room = crypto.randomUUID()
      // (every one for themselves: those sat down numbered from the first, so
      // the room has no empty places; two against one, by their seats)
      const order = this.mode === 'ffa' ? sat : this.seats
      order.forEach((s, side) => {
        safeSend(s.ws, json({ type: 'matched', room, side, mode: this.mode, n: order.length }))
        this.here.delete(s.ws)
      })
      this.seats = Array(M.seats).fill(null)
    }
    this.tell()
  }

  // everyone in the lobby told who is sat where (their own seat marked)
  tell() {
    for (const ws of this.here) {
      safeSend(ws, json({
        type: 'lobby', mode: this.mode, people: this.here.size,
        seats: this.seats.map((s) => (s ? { tank: s.tank, you: s.ws === ws } : null)),
      }))
    }
  }
}

// A match: its players (by seat), what each is pressing, and the rounds
export class TanksRoom extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env)
    this.mode = null
    this.n = 0
    this.socks = []
    this.inputs = []
    this.phase = 'waiting'   // waiting | intro | play | point | over | left
    this.score = []          // by side (`team`)
    this.round = 0
    this.timer = 0
    this.winner = null       // the side that took the round just played (-1 for none left), then the match
    this.rematch = []
    this.world = null
    this.arena = Math.floor(Math.random() * R.VERSUS.length)
    this.loop = null
    this.noShow = null
    this.gridSent = false
    this.brought = []
  }

  async fetch(request) {
    if (!isUpgrade(request)) return new Response('A WebSocket is expected here', { status: 426 })
    const asked = new URL(request.url).searchParams
    // (the way to play and how many, from the first to come in; any after
    // that must say the same)
    const mode = Object.hasOwn(R.MODES, asked.get('mode')) ? asked.get('mode') : '1v1'
    const M = R.MODES[mode]
    const n = mode === 'ffa' ? Number(asked.get('n')) : M.seats
    if (!Number.isInteger(n) || n < M.least || n > M.seats) return new Response('How many?', { status: 400 })
    if (!this.mode) {
      this.mode = mode; this.n = n
      this.socks = Array(n).fill(null)
      this.inputs = Array.from({ length: n }, blank)
      this.rematch = Array(n).fill(false)
      this.brought = Array(n).fill('glass')
      this.score = Array(Math.max(...M.teams.slice(0, n)) + 1).fill(0)
    } else if (mode !== this.mode || n !== this.n) return new Response('Not this room', { status: 409 })
    const side = Number(asked.get('side'))
    if (!Number.isInteger(side) || side < 0 || side >= n) return new Response('Which side?', { status: 400 })
    if (this.socks[side] || this.phase === 'left' || this.phase === 'over') return new Response('That place is taken', { status: 409 })
    const { server, response } = socketPair()
    this.socks[side] = server
    // the tank this player brought from the shop (any name it does not know: the glass one)
    const tank = asked.get('tank')
    this.brought[side] = Object.hasOwn(R.GARAGE, tank) ? tank : 'glass'
    server.addEventListener('message', (e) => this.heard(side, e.data))
    const gone = () => this.leave(side, server)
    server.addEventListener('close', gone)
    server.addEventListener('error', gone)
    safeSend(server, json({ type: 'joined', side }))

    if (this.socks.every(Boolean)) {
      clearTimeout(this.noShow)
      this.score.fill(0)
      this.nextRound()
      if (!this.loop) this.loop = setInterval(() => this.tick(), TICK_MS)
    } else if (!this.noShow) {
      // (the others never all come: whoever is here is told, to find a match again)
      this.noShow = setTimeout(() => {
        if (this.socks.every(Boolean)) return
        for (const ws of this.socks) if (ws) { safeSend(ws, json({ type: 'no-show' })); try { ws.close(1000, 'no-show') } catch { /* gone */ } }
        this.socks.fill(null)
        this.phase = 'left'
      }, NO_SHOW)
    }
    return response
  }

  // what a player sends: what they are pressing, or that they would play again
  heard(side, data) {
    const m = readJson(data)
    if (m?.t === 'in') {
      const n = (v, lo, hi) => (Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : 0)
      const I = this.inputs[side]
      I.move = { x: n(m.mx, -1, 1), y: n(m.my, -1, 1) }
      I.aim = Number.isFinite(m.ax) && Number.isFinite(m.ay) ? { x: n(m.ax, -5, R.COLS + 5), y: n(m.ay, -5, R.ROWS + 5) } : null
      // (a shot or a mine asked for is kept until a step takes it)
      if (m.f) I.fire = true
      if (m.m) I.mine = true
      // (the fire button held, for a tank that fires as long as it is: firing
      // whenever it can until a message says it has been let go)
      I.hold = !!m.h
    } else if (m?.t === 'ping') {
      // (asked back at once: how long the way there and back takes)
      safeSend(this.socks[side], json({ type: 'pong', c: m.c }))
    } else if (m?.t === 'rematch' && this.phase === 'over') {
      this.rematch[side] = true
      this.send({ type: 'rematch', want: this.rematch })
      if (this.rematch.every(Boolean)) {
        this.score.fill(0)
        this.round = 0
        this.rematch.fill(false)
        this.nextRound()
      }
    }
  }

  leave(side, ws) {
    if (this.socks[side] !== ws) return
    this.socks[side] = null
    if (this.phase !== 'left' && this.phase !== 'waiting') {
      this.phase = 'left'
      this.send({ type: 'left', side })
    }
    if (!this.socks.some(Boolean)) { clearInterval(this.loop); this.loop = null; clearTimeout(this.noShow) }
  }

  nextRound() {
    this.round += 1
    this.arena = (this.arena + 1) % R.VERSUS.length
    this.world = R.newVersus(R.VERSUS[this.arena], this.brought, this.mode)
    this.inputs = Array.from({ length: this.n }, blank)
    this.phase = 'intro'
    this.timer = INTRO
    this.winner = null
    this.gridSent = false
  }

  send(o) {
    const message = json(o)
    for (const ws of this.socks) if (ws) safeSend(ws, message)
  }

  take(side) {
    const I = this.inputs[side]
    const out = { move: I.move, aim: I.aim, fire: I.fire || I.hold, mine: I.mine }
    I.fire = false; I.mine = false
    return out
  }

  tick() {
    // (a fixed step: the Worker's clock stands still between messages, so the
    // time gone by cannot be read from it)
    const dt = TICK_MS / 1000
    const w = this.world
    if (!w || this.phase === 'waiting' || this.phase === 'left') return
    // (a match over: nothing moves, and it has been sent as it ended)
    if (this.phase === 'over' && this.sentOver) return
    let events = []
    if (this.phase === 'play') {
      const byTank = {}
      for (let side = 0; side < this.n; side += 1) byTank[side + 1] = this.take(side)
      events = R.step(w, dt, { byTank })
    } else if (this.phase === 'point') R.settle(w, dt)
    // (a round over: nothing more moves, and what is in the air fades)
    if (this.phase === 'intro') {
      this.timer -= dt
      if (this.timer <= 0) this.phase = 'play'
    } else if (this.phase === 'play') {
      // the round over once one side or none has a tank left: the shells still
      // out burst where they are, and it goes to that side (to none if the
      // last were hit at once)
      const standing = R.sidesStanding(w)
      if (standing.length <= 1) {
        this.phase = 'point'; this.timer = AFTER
        R.stopShells(w)
        this.winner = standing.length ? standing[0] : -1
        if (this.winner >= 0) this.score[this.winner] += 1
      }
    } else if (this.phase === 'point') {
      this.timer -= dt
      if (this.timer <= 0) {
        const best = this.score.findIndex((s) => s >= R.WIN_AT)
        if (best >= 0) { this.phase = 'over'; this.winner = best } else this.nextRound()
      }
    }
    this.broadcast(events)
    this.sentOver = this.phase === 'over'
  }

  broadcast(events) {
    const w = this.world
    const ev = []
    let gridChanged = !this.gridSent
    for (const e of events) {
      if (e.type === 'fire') ev.push({ e: 'fire', id: e.tank.id })
      else if (e.type === 'bounce') ev.push({ e: 'bounce' })
      else if (e.type === 'clink') ev.push({ e: 'clink', x: r3(e.x), y: r3(e.y) })
      else if (e.type === 'mine') ev.push({ e: 'mine', id: e.tank.id })
      else if (e.type === 'overheat' || e.type === 'cooled' || e.type === 'hurt') ev.push({ e: e.type, id: e.tank.id })
      else if (e.type === 'boom') { ev.push({ e: 'boom', x: r3(e.x), y: r3(e.y), r: e.r }); gridChanged = true }
      else if (e.type === 'kill') ev.push({ e: 'kill', id: e.tank.id, x: r3(e.tank.x), y: r3(e.tank.y) })
    }
    const out = {
      type: 'state', mode: this.mode, phase: this.phase, round: this.round, arena: this.arena, score: this.score, brought: this.brought,
      winner: this.winner, timer: r3(Math.max(0, this.timer)), rematch: this.rematch,
      // (and how hot its barrels are, and whether overheated: the minigun's;
      // and the hits it has left)
      // (and the seconds until each of its loaded shells is ready: the artillery's)
      tanks: w.tanks.map((t) => [t.id, r3(t.x), r3(t.y), r3(t.body), r3(t.turret), t.alive ? 1 : 0, r3(t.heat || 0), t.hot ? 1 : 0, t.hp ?? 1,
        R.loadsLeft(w, t)?.map(r3) ?? 0]),
      // (an artillery shell's, lobbed: how high, where it comes down, and how far along)
      shells: w.shells.map((s) => [s.id, r3(s.x), r3(s.y), r3(s.vx), r3(s.vy), s.owner,
        ...(s.lob ? [r3(s.z || 0), r3(s.tx), r3(s.ty), r3(Math.min(1, s.age / s.dur))] : [])]),
      mines: w.mines.map((m) => [m.id, r3(m.x), r3(m.y), r3(m.age), m.owner]),
      ev,
    }
    if (gridChanged) { out.grid = w.grid.map((row) => row.join('')).join(''); this.gridSent = true }
    this.send(out)
  }
}
