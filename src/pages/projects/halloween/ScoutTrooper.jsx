// src/pages/projects/halloween/ScoutTrooper.jsx
//
// Outlined, not yet written, after the solution pages (Backup Camera Wiper, Modular Car Container), there being no finished Halloween page yet, with headings for a costume rather than a problem and its solution.
// Each section waits for its words in `body` and its photos in
// public/photos/scout-trooper/, named by the start of the filename — idea-, finished-, reference-, template-, build-, details-, paint-
// — in filename order. On the dev server an empty section says what goes
// there; on the built site it is left out (src/lib-outline.js). The stages
// are a guess at the story: rename, add or drop them to fit it. The stage
// folders (public/photos/PAGE-PHOTOS.md) still show as the work in progress.
import StoryPage from '../../../components/StoryPage'

const SECTIONS = [
  { heading: 'The Idea', centered: true, prefix: 'idea-', body: '',
    prompt: "which Halloween it was for, why this one, and what it had to do (be worn? light up?)" },
  { heading: 'The Finished Helmet', layout: 'carousel', aspect: '4 / 3', prefix: 'finished-', body: '',
    prompt: "the finished helmet, worn, and what it is made of" },
  { heading: 'The Process', title: true },
  { heading: 'Reference', sub: true, layout: 'carousel', aspect: '4 / 3', prefix: 'reference-', body: '',
    prompt: "the reference pictures and measurements it was worked from" },
  { heading: 'The Template', sub: true, layout: 'carousel', aspect: '4 / 3', prefix: 'template-', body: '',
    prompt: "the template or model the helmet was built from, and how it was scaled to fit" },
  { heading: 'Building the Shell', sub: true, layout: 'carousel', aspect: '4 / 3', prefix: 'build-', body: '',
    prompt: "the shell coming together: cutting, folding and gluing" },
  { heading: 'The Details', sub: true, layout: 'carousel', aspect: '4 / 3', prefix: 'details-', body: '',
    prompt: "the visor, the small parts and the details that make it read as the real thing" },
  { heading: 'Paint', sub: true, layout: 'carousel', aspect: '4 / 3', prefix: 'paint-', body: '',
    prompt: "painting and weathering it" },
]

export default function ScoutTrooper() {
  return (
    <StoryPage slug="scout-trooper" title="Scout Trooper" sections={SECTIONS} />
  )
}
