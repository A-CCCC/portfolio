// www.acsolutiondesigns.com — the portfolio, as GitHub Pages publishes it.
//
// The site is built and published by the portfolio repository's own workflow
// to https://a-cccc.github.io/portfolio/, built to live under /portfolio/.
// Here it is served from the domain's root instead: each request is fetched
// from the same path under /portfolio/ on GitHub, and the few places the build
// names its own folder (in quotes, in the page and its scripts: where its
// files are, and the router's base) are rewritten to the root. Nothing else in
// the site changes, so a push to the repository shows up here as it does on
// GitHub, within GitHub's ten minutes of caching.
//
// And one thing of its own: Glass Tanks played one against one, by two people
// at their own computers, under /api/tanks/ (tanks.js): a lobby where they
// wait to be paired, and a room for each match.

import { TanksLobby, TanksRoom } from './tanks.js'
import { PAGES, REDIRECTS, robots, sitemap, headFor } from './pages.js'
export { TanksLobby, TanksRoom }

const ORIGIN = 'https://a-cccc.github.io'
const BASE = '/portfolio'

// the build's own folder, as it is written into its files: only at the start
// of a quoted path or a CSS url(...), never inside a longer word or address
const PREFIXES = ['"', "'", '`', '(']
const rewrite = (text) => PREFIXES.reduce((t, p) => t.replaceAll(`${p}${BASE}/`, `${p}/`), text)
const REWRITTEN = /^(text\/html|text\/css|text\/javascript|application\/javascript)/

// a page, as against a file: no extension on the last part of the path
const isPage = (pathname) => !/\.[a-z0-9]+$/i.test(pathname)

// /api/tanks/queue, the lobby; /api/tanks/room/<its name>?side=0|1, a match
const ROOM = /^\/api\/tanks\/room\/([0-9a-f-]{36})$/
function tanks(request, url, ctx) {
  if (url.pathname === '/api/tanks/queue') {
    const lobby = ctx.exports.TanksLobby
    return lobby.get(lobby.idFromName('lobby')).fetch(request)
  }
  const room = ROOM.exec(url.pathname)
  if (room) {
    const rooms = ctx.exports.TanksRoom
    return rooms.get(rooms.idFromName(room[1])).fetch(request)
  }
  return new Response('Not found', { status: 404 })
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url)
    if (url.pathname.startsWith('/api/tanks/')) return tanks(request, url, ctx)
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      return new Response('Method not allowed', { status: 405, headers: { allow: 'GET, HEAD' } })
    }
    // links carrying the GitHub folder: the same page at the root
    if (url.pathname === BASE || url.pathname.startsWith(`${BASE}/`)) {
      url.pathname = url.pathname.slice(BASE.length) || '/'
      return Response.redirect(url.toString(), 301)
    }
    // one address for each page: without a slash at its end
    if (url.pathname.length > 1 && url.pathname.endsWith('/')) {
      url.pathname = url.pathname.replace(/\/+$/, '') || '/'
      return Response.redirect(url.toString(), 301)
    }
    // for search engines: where the pages are (pages.js), and old addresses sent on for good
    if (url.pathname === '/robots.txt') return new Response(robots(), { headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'max-age=3600' } })
    if (url.pathname === '/sitemap.xml') return new Response(sitemap(), { headers: { 'content-type': 'application/xml; charset=utf-8', 'cache-control': 'max-age=3600' } })
    if (REDIRECTS.has(url.pathname)) return Response.redirect(new URL(REDIRECTS.get(url.pathname), url.origin).toString(), 301)

    const cache = caches.default
    const key = new Request(url.toString(), { method: 'GET' })
    const hit = await cache.match(key)
    if (hit) return request.method === 'HEAD' ? new Response(null, hit) : hit

    const upstream = await fetch(`${ORIGIN}${BASE}${url.pathname}${url.search}`, {
      redirect: 'manual',
      cf: { cacheEverything: true, cacheTtl: 600 },
    })

    // GitHub's own redirects (a folder without its slash): kept on this domain
    if (upstream.status >= 300 && upstream.status < 400) {
      const to = upstream.headers.get('location') || '/'
      const there = new URL(to, `${ORIGIN}${BASE}${url.pathname}`)
      const back = there.origin === ORIGIN && there.pathname.startsWith(`${BASE}/`)
        ? new URL(there.pathname.slice(BASE.length) + there.search, url.origin).toString()
        : there.toString()
      return Response.redirect(back, upstream.status === 301 ? 301 : 302)
    }

    // Every page of the site is drawn in the browser, and GitHub knows none of
    // them: for a page it does not have it serves its 404.html, which the
    // workflow makes a copy of the app. Served here as the page it is, if it
    // is one of the app's pages, and as not found (the app still showing its
    // own not-found page) if not.
    const page = isPage(url.pathname)
    let status = upstream.status
    if (page && (status === 200 || status === 404)) status = PAGES.has(url.pathname) ? 200 : 404

    const headers = new Headers(upstream.headers)
    for (const h of ['x-github-request-id', 'via', 'x-served-by', 'x-cache', 'x-cache-hits', 'x-timer', 'x-fastly-request-id', 'x-proxy-cache']) headers.delete(h)

    let body = upstream.body
    if (REWRITTEN.test(headers.get('content-type') || '')) {
      const text = await upstream.text()
      body = text.includes(`${BASE}/`) ? rewrite(text) : text
      // (a page: its own address and what the site is, in its head)
      if (page && status === 200) body = body.replace('</head>', `${headFor(url.pathname)}</head>`)
      headers.delete('content-length')
      headers.delete('content-encoding')
    }

    const response = new Response(body, { status, headers })
    // kept, rewritten, for as long as GitHub says its own copy is good
    if (status === 200 && request.method === 'GET') ctx.waitUntil(cache.put(key, response.clone()))
    return request.method === 'HEAD' ? new Response(null, response) : response
  },
}
