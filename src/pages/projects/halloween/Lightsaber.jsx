// src/pages/projects/halloween/Lightsaber.jsx
//
// Outlined, not yet written, after the solution pages (Backup Camera Wiper, Modular Car Container), there being no finished Halloween page yet, with headings for a costume rather than a problem and its solution.
// Each section waits for its words in `body` and its photos in
// public/photos/lightsaber/, named by the start of the filename — idea-, finished-, design-, prototype-, blade-, hilt-, electronics-
// — in filename order. On the dev server an empty section says what goes
// there; on the built site it is left out (src/lib-outline.js). The stages
// are a guess at the story: rename, add or drop them to fit it. The stage
// folders (public/photos/PAGE-PHOTOS.md) still show as the work in progress.
import StoryPage from '../../../components/StoryPage'

const SECTIONS = [
  { heading: 'The Idea', centered: true, prefix: 'idea-', body: '',
    prompt: "which Halloween it was for, why this one, and what it had to do (be worn? light up?)" },
  { heading: 'The Finished Lightsaber', layout: 'carousel', aspect: '4 / 3', prefix: 'finished-', body: '',
    prompt: "the finished lightsaber working, and what it is made of" },
  { heading: 'The Process', title: true },
  { heading: 'Design', sub: true, layout: 'carousel', aspect: '4 / 3', prefix: 'design-', body: '',
    prompt: "sketches, references and the plan for the hilt and blade" },
  { heading: 'The Prototype', sub: true, layout: 'carousel', aspect: '4 / 3', prefix: 'prototype-', body: '',
    prompt: "the wooden prototype of the mechanism, and what it showed" },
  { heading: 'The Blade', sub: true, layout: 'carousel', aspect: '4 / 3', prefix: 'blade-', body: '',
    prompt: "the blade: how it extends, and how it lights" },
  { heading: 'The Hilt', sub: true, layout: 'carousel', aspect: '4 / 3', prefix: 'hilt-', body: '',
    prompt: "the hilt taking shape: modelling and printing it" },
  { heading: 'Electronics', sub: true, layout: 'carousel', aspect: '4 / 3', prefix: 'electronics-', body: '',
    prompt: "the lights, sound and the wiring inside" },
]

export default function Lightsaber() {
  return (
    <StoryPage slug="lightsaber" title="Lightsaber" sections={SECTIONS} />
  )
}
