// src/components/xmas-titles.js
//
// At Christmas the big titles are festive letters rather than glass: each
// word in its own colour, by turns snow white into berry red and mint into
// pine green (index.css, .xmas-word). Laid over the title as a copy of its
// words; the title's own text stays beneath, transparent, to be read aloud
// and selected. The glass stands down meanwhile (glass-titles.js).
//
// The copy breaks its lines exactly where the title's own text does,
// measured word by word, and never wraps by itself: left to wrap on its own
// over a title only as wide as its words, it broke a line a word early and
// the title came apart, its words in two places at once.

const festive = () => document.documentElement.dataset.festive === 'christmas'

// the title's words, each with the top of the line it is on
function measure(el) {
  const node = [...el.childNodes].find((n) => n.nodeType === 3 && n.textContent.trim())
  if (!node) return null
  const text = node.textContent
  const range = document.createRange()
  const words = []
  for (const m of text.matchAll(/\S+/g)) {
    range.setStart(node, m.index)
    range.setEnd(node, m.index + m[0].length)
    const r = range.getClientRects()[0]
    words.push({ word: m[0], top: r ? Math.round(r.top) : 0 })
  }
  return words
}

function dress(el) {
  const words = measure(el)
  if (!words || !words.length) return
  // where each new line begins
  const lines = words.map((w, i) => (i > 0 && w.top > words[i - 1].top + 2 ? '|' : ' ') + w.word).join('')
  const have = el.querySelector(':scope > .xmas-title')
  if (have && have.dataset.for === lines) return
  const over = have || document.createElement('span')
  over.className = 'xmas-title'
  over.setAttribute('aria-hidden', 'true')
  over.dataset.for = lines
  over.textContent = ''
  words.forEach((w, i) => {
    if (i > 0) over.append(w.top > words[i - 1].top + 2 ? document.createElement('br') : ' ')
    const word = document.createElement('span')
    word.className = `xmas-word ${i % 2 ? 'xmas-word-g' : 'xmas-word-r'}`
    word.textContent = w.word
    over.append(word)
  })
  if (!have) el.appendChild(over)
}

export function watchXmasTitles() {
  if (typeof document === 'undefined') return
  let pending = false
  // a title changing size may break its lines elsewhere
  const sized = new ResizeObserver(() => soon())
  const watched = new WeakSet()
  const run = () => {
    pending = false
    if (!festive()) {
      for (const o of document.querySelectorAll('.xmas-title')) o.remove()
      return
    }
    for (const el of document.querySelectorAll('.glass-title')) {
      if (el.closest('.page-ghost')) continue
      dress(el)
      if (!watched.has(el)) { watched.add(el); sized.observe(el) }
    }
  }
  function soon() { if (!pending) { pending = true; requestAnimationFrame(run) } }
  new MutationObserver((changes) => {
    if (!festive() && !document.querySelector('.xmas-title')) return
    // (not for its own copies coming and going)
    if (changes.every((c) => c.type === 'childList' && (c.target.closest?.('.xmas-title') || [...c.addedNodes, ...c.removedNodes].every((n) => n.classList?.contains('xmas-title') || n.classList?.contains('snowcap-bauble'))))) return
    soon()
  }).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['data-text'] })
  new MutationObserver(soon).observe(document.documentElement, { attributes: true, attributeFilter: ['data-festive'] })
  window.addEventListener('resize', soon)
  document.fonts?.ready.then(soon)
  document.fonts?.addEventListener?.('loadingdone', soon)
  soon()
}
