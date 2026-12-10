// worker/src/pages.js
//
// The site's pages, for search engines: read from the routes in the app
// itself (src/App.jsx) when the Worker is built, so a page added there is
// known here at the next deploy, with nothing to keep in step by hand.
//
// From them: which addresses are pages (anything else answers 404, rather
// than the app's own not-found page with a 200, which search engines count
// against a site); the old addresses the app sends on (sent on here, for
// good, before the app is even loaded); and the sitemap: every page a
// visitor is meant to find (not the games, which are found by their bubbles,
// nor the loading screen, nor /contact, the same page as /services).

import app from '../../src/App.jsx?raw'

export const SITE = 'https://www.acsolutiondesigns.com'
export const DESCRIPTION = "Alex's design portfolio: 3D-printed models and props, repairs, and everyday problems solved with things designed and built from scratch."

export const PAGES = new Set()
export const REDIRECTS = new Map()
const LISTED = []
for (const [, path, element] of app.matchAll(/<Route\s+path="([^"]+)"\s+element=\{([^}]*)\}/g)) {
  if (path === '*') continue
  const to = /<Navigate\s+to="([^"]+)"/.exec(element)
  if (to) { REDIRECTS.set(path, to[1]); continue }
  PAGES.add(path)
  if (!element.startsWith('<Loads>') && path !== '/loading' && path !== '/contact') LISTED.push(path)
}

export const robots = () => `User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`

export const sitemap = () => '<?xml version="1.0" encoding="UTF-8"?>\n'
  + '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
  + LISTED.map((p) => `  <url><loc>${SITE}${p}</loc></url>\n`).join('')
  + '</urlset>\n'

// what goes in a page's head here: the address that is its own (this one,
// not the copy on GitHub), and what the site is, for a search result
export const headFor = (path) => `<link rel="canonical" href="${SITE}${path}" />`
  + `<meta name="description" content="${DESCRIPTION.replace(/"/g, '&quot;')}" />`
