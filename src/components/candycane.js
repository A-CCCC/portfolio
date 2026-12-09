// src/components/candycane.js
//
// A candy cane for Christmas, as SVG markup: a white stick crooked over at
// the top, striped across in red, inked round like the Santa hat
// (ThemeToggle.jsx), with a shine down it. Stuck in the snow on the boxes
// and the footer (snowcaps.js), standing up out of it.
//
// Drawn with its hook's top at y 0 and its stick's foot at y TALL, the stick
// at x 0 and the hook's end at x 2 × CROOK. Each cane brings its own stripes
// and mask under its own ids, so none depends on another still being there.

export const TALL = 30
export const CROOK = 5.4
const THICK = 4.4
const INK = '#3b0c15'
const RED = '#e8132f'

let made = 0

const STICK = `M 0 ${TALL} L 0 ${CROOK} A ${CROOK} ${CROOK} 0 0 1 ${CROOK * 2} ${CROOK} L ${CROOK * 2} ${CROOK * 1.9}`

// the cane as an SVG group, its hook's top at (x, y), turned by turn degrees
// about that point, at scale size, mirrored if flip (the hook to the left)
export function cane(x, y, { turn = 0, size = 1, flip = false } = {}) {
  const id = `cc${made++}`
  const pad = THICK
  const box = `x="${-pad - CROOK}" y="${-pad}" width="${CROOK * 4 + pad * 2}" height="${TALL + pad * 2}"`
  return `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${turn}) scale(${flip ? -size : size} ${size})">`
    + `<defs>`
    + `<pattern id="${id}s" width="6.4" height="6.4" patternUnits="userSpaceOnUse" patternTransform="rotate(-38)">`
    + `<rect width="6.4" height="6.4" fill="#fffdf8"/><rect width="2.9" height="6.4" fill="${RED}"/></pattern>`
    + `<mask id="${id}m" maskUnits="userSpaceOnUse" ${box}>`
    + `<path d="${STICK}" fill="none" stroke="#fff" stroke-width="${THICK}" stroke-linecap="round"/></mask>`
    + `</defs>`
    + `<path d="${STICK}" fill="none" stroke="${INK}" stroke-width="${THICK + 1.6}" stroke-linecap="round"/>`
    + `<rect ${box} fill="url(#${id}s)" mask="url(#${id}m)"/>`
    + `<path d="M -0.9 ${TALL - 3} L -0.9 ${CROOK} A ${CROOK + 0.9} ${CROOK + 0.9} 0 0 1 ${CROOK} -0.9" fill="none" stroke="rgba(255,255,255,0.75)" stroke-width="0.9" stroke-linecap="round"/>`
    + `</g>`
}
