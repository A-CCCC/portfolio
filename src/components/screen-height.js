// src/components/screen-height.js
//
// The screen's height as the stylesheet has it: --screen (index.css), the
// height there is with a phone's browser bars showing, which stays put as
// they come and go. The window's own height (innerHeight) follows the bars
// as they roll away and back, a toolbar's worth each way, and a pinned
// section measured by it — its panel --screen tall — moved under the finger
// as they did: the container on its page rising from a point 80px lower,
// the glides into the pins lengthening. On a computer the two are the same.
//
// Read from an empty element that height, kept on the page out of sight,
// and measured again only when the window changes size.
let probe = null
let known = 0

const measure = () => {
  if (!probe || !probe.isConnected) {
    probe = document.createElement('div')
    probe.setAttribute('aria-hidden', 'true')
    probe.style.cssText = 'position:absolute;top:0;left:0;width:0;height:var(--screen);visibility:hidden;pointer-events:none'
    document.body.appendChild(probe)
  }
  known = probe.offsetHeight
}

if (typeof window !== 'undefined') {
  // (before anything else hears of the change: those listening read it)
  window.addEventListener('resize', () => { known = 0 }, { capture: true })
}

export function screenHeight() {
  if (typeof document === 'undefined') return 0
  if (!known) measure()
  return known || window.innerHeight
}
