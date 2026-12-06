// src/lib-outline.js
//
// A page outlined before it is written: its sections laid out as its finished
// neighbours have theirs, each with a note on what goes there (`prompt`).
//
// On the dev server (npm run dev) every section shows, an empty one reading
// "To write: …", so the outline can be seen in place. On the built site only
// what has been written shows: a section with neither words nor photos is left
// out, and so is a title (`title: true`) with nothing left under it, so the
// page stays "coming soon" until there is something to read rather than
// showing empty headings.
export const DRAFT = import.meta.env.DEV

// The note for an empty slot, on the dev server only
export const draft = (prompt) => (DRAFT ? `To write: ${prompt}` : '')

const hasContent = (s) => !!s.body || s.photos.length > 0

// Whether anything on the page has been written yet
export const written = (sections) => sections.some(hasContent)

export function outline(sections) {
  if (DRAFT) {
    return sections.map((s) => (hasContent(s) || s.title ? s : { ...s, body: draft(s.prompt) }))
  }
  const kept = sections.filter((s) => s.title || hasContent(s))
  return kept.filter((s, i) => !s.title || kept[i + 1]?.sub)
}

// Photo rows alternate sides, counted across photo-bearing sections only
export function alternate(sections) {
  let row = 0
  return sections.map((s) => ({ ...s, flip: s.photos.length ? row++ % 2 === 1 : false }))
}
