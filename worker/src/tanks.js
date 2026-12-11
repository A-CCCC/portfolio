// worker/src/tanks.js
//
// Glass Tanks, one against one: two people, each at their own computer.
//
// The lobby (one for everyone) is where each waits to be paired: the first
// to come waits, and the next one in is paired with them and both are sent
// the name of a room of their own, made up on the spot, and which side each
// is (left or right). Each then joins that room, with the tank they chose in
// the shop, which runs the match: the
// same rules as the game in the page (src/components/tanks-rules.js), thirty
// steps a second, with what each player is pressing as they send it, and
// what happens sent to both after every step for their screens to draw.
//
// A room's name is a random UUID handed only to its two players, so no one
// else can find their way into it. Neither keeps anything once the match is
// over: there is nothing stored.

import { DurableObject } from 'cloudflare:workers'
import * as R from '../../src/components/tanks-rules.js'

const TICK_MS = 1000 / 30
const INTRO = 2.4            // seconds of "Round n" before it starts
const AFTER = 2.5            // seconds of a round's result before the next
const NO_SHOW = 20000        // ms to wait for the other player to come into the room
const MAX_MESSAGE = 512      // bytes: an input is far smaller

const json = (o) => JSON.stringify(o)
const r3 = (v) => Math.round(v * 1000) / 1000
const blank = () => ({ move: { x: 0, y: 0 }, aim: null, fire: false, mine: false })

// a WebSocket for the client, and its other end for here
function socketPair() {
  const pair = new WebSocketPair()
  const [client, server] = Object.values(pair)
  server.accept()
  return { client, server, response: new Response(null, { status: 101, webSocket: client }) }
}
const isUpgrade = (request) => request.headers.get('Upgrade')?.toLowerCase() === 'websocket'
const safeSend = (ws, message) => { try { ws.send(message); return true } catch { return false } }

export class TanksLobby extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env)
    this.waiting = null
  }

  async fetch(request) {
    if (!isUpgrade(request)) return new Response('A WebSocket is expected here', { status: 426 })
    const { server, response } = socketPair()
    const other = this.waiting
    // (someone already waiting, and still there: the two are a match)
    if (other && other !== server && safeSend(other, json({ type: 'ping' }))) {
      this.waiting = null
      const room = crypto.randomUUID()
      const left = Math.random() < 0.5 ? 0 : 1
      safeSend(other, json({ type: 'matched', room, side: left }))
      safeSend(server, json({ type: 'matched', room, side: 1 - left }))
      return response
    }
    this.waiting = server
    safeSend(server, json({ type: 'queued' }))
    const gone = () => { if (this.waiting === server) this.waiting = null }
    server.addEventListener('close', gone)
    server.addEventListener('error', gone)
    return response
  }
}

export class TanksRoom extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env)
    this.socks = [null, null]
    this.inputs = [blank(), blank()]
    this.phase = 'waiting'   // waiting | intro | play | point | over | left
    this.score = [0, 0]
    this.round = 0
    this.timer = 0
    this.winner = null       // of the round just played (0, 1, or -1 for both hit), then of the match
    this.rematch = [false, false]
    this.world = null
    this.arena = Math.floor(Math.random() * R.VERSUS.length)
    this.loop = null
    this.noShow = null
    this.events = []
    this.gridSent = false
    this.brought = ['glass', 'glass']
  }

  async fetch(request) {
    if (!isUpgrade(request)) return new Response('A WebSocket is expected here', { status: 426 })
    const asked = new URL(request.url).searchParams
    const side = Number(asked.get('side'))
    if (side !== 0 && side !== 1) return new Response('Which side?', { status: 400 })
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

    if (this.socks[0] && this.socks[1]) {
      clearTimeout(this.noShow)
      this.score = [0, 0]
      this.nextRound()
      if (!this.loop) this.loop = setInterval(() => this.tick(), TICK_MS)
    } else {
      // (the other never comes: whoever is here is told, to find someone else)
      this.noShow = setTimeout(() => {
        if (this.socks[0] && this.socks[1]) return
        for (const ws of this.socks) if (ws) { safeSend(ws, json({ type: 'no-show' })); try { ws.close(1000, 'no-show') } catch { /* gone */ } }
        this.socks = [null, null]
        this.phase = 'left'
      }, NO_SHOW)
    }
    return response
  }

  // what a player sends: what they are pressing, or that they would play again
  heard(side, data) {
    if (typeof data !== 'string' || data.length > MAX_MESSAGE) return
    let m
    try { m = JSON.parse(data) } catch { return }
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
      if (this.rematch[0] && this.rematch[1]) {
        this.score = [0, 0]
        this.round = 0
        this.rematch = [false, false]
        this.nextRound()
      }
    }
  }

  leave(side, ws) {
    if (this.socks[side] !== ws) return
    this.socks[side] = null
    const other = this.socks[1 - side]
    if (other && this.phase !== 'left') {
      this.phase = 'left'
      safeSend(other, json({ type: 'left' }))
    }
    if (!this.socks[0] && !this.socks[1]) { clearInterval(this.loop); this.loop = null; clearTimeout(this.noShow) }
  }

  nextRound() {
    this.round += 1
    this.arena = (this.arena + 1) % R.VERSUS.length
    this.world = R.newVersus(R.VERSUS[this.arena], this.brought)
    this.inputs = [blank(), blank()]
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
    const [a, b] = w.tanks
    let events = []
    if (this.phase === 'play') events = R.step(w, dt, { byTank: { 1: this.take(0), 2: this.take(1) } })
    // (a round over: nothing more moves, and what is in the air fades)
    else if (this.phase === 'point') R.settle(w, dt)
    if (this.phase === 'intro') {
      this.timer -= dt
      if (this.timer <= 0) this.phase = 'play'
    } else if (this.phase === 'play') {
      // the round over at the first hit: the shells still out burst where they
      // are, and it goes to whoever is still there (to neither if both were hit at once)
      if (!a.alive || !b.alive) {
        this.phase = 'point'; this.timer = AFTER
        R.stopShells(w)
        this.winner = a.alive ? 0 : b.alive ? 1 : -1
        if (this.winner >= 0) this.score[this.winner] += 1
      }
    } else if (this.phase === 'point') {
      this.timer -= dt
      if (this.timer <= 0) {
        if (this.score[0] >= R.WIN_AT || this.score[1] >= R.WIN_AT) {
          this.phase = 'over'
          this.winner = this.score[0] >= R.WIN_AT ? 0 : 1
        } else this.nextRound()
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
      else if (e.type === 'overheat' || e.type === 'cooled') ev.push({ e: e.type, id: e.tank.id })
      else if (e.type === 'boom') { ev.push({ e: 'boom', x: r3(e.x), y: r3(e.y) }); gridChanged = true }
      else if (e.type === 'kill') ev.push({ e: 'kill', id: e.tank.id, x: r3(e.tank.x), y: r3(e.tank.y) })
    }
    const out = {
      type: 'state', phase: this.phase, round: this.round, arena: this.arena, score: this.score, brought: this.brought,
      winner: this.winner, timer: r3(Math.max(0, this.timer)), rematch: this.rematch,
      // (and how hot its barrels are, and whether overheated: the minigun's)
      tanks: w.tanks.map((t) => [t.id, r3(t.x), r3(t.y), r3(t.body), r3(t.turret), t.alive ? 1 : 0, r3(t.heat || 0), t.hot ? 1 : 0]),
      shells: w.shells.map((s) => [s.id, r3(s.x), r3(s.y), r3(s.vx), r3(s.vy), s.owner]),
      mines: w.mines.map((m) => [m.id, r3(m.x), r3(m.y), r3(m.age), m.owner]),
      ev,
    }
    if (gridChanged) { out.grid = w.grid.map((row) => row.join('')).join(''); this.gridSent = true }
    this.send(out)
  }
}
