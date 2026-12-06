// src/pages/projects/misc/RCCarRepair.jsx
//
// Outlined, not yet written, after the solution pages (Backup Camera Wiper, Modular Car Container), there being no finished Misc page yet: a repair is a problem and its fix.
// Each section waits for its words in `body` and its photos in
// public/photos/rc-car-repair/, named by the start of the filename — problem-, fix-, measure-, design-, fit-
// — in filename order. On the dev server an empty section says what goes
// there; on the built site it is left out (src/lib-outline.js). The stages
// are a guess at the story: rename, add or drop them to fit it. The stage
// folders (public/photos/PAGE-PHOTOS.md) still show as the work in progress.
import StoryPage from '../../../components/StoryPage'

const SECTIONS = [
  { heading: 'The Problem', centered: true, prefix: 'problem-', body: '',
    prompt: "the RC car, what broke on it, and why a replacement part could not just be bought" },
  { heading: 'The Fix', layout: 'carousel', aspect: '4 / 3', prefix: 'fix-', body: '',
    prompt: "the parts that were made, how they fit, and the car running again" },
  { heading: 'The Process', title: true },
  { heading: 'Measuring the Old Parts', sub: true, layout: 'carousel', aspect: '4 / 3', prefix: 'measure-', body: '',
    prompt: "taking the broken parts\u2019 measurements, and working out what each one has to do" },
  { heading: 'Designing the Parts', sub: true, layout: 'carousel', aspect: '4 / 3', prefix: 'design-', body: '',
    prompt: "modelling the replacements in Fusion" },
  { heading: 'Printing and Fitting', sub: true, layout: 'carousel', aspect: '4 / 3', prefix: 'fit-', body: '',
    prompt: "printing them, what did not fit the first time, and what changed" },
]

export default function RCCarRepair() {
  return (
    <StoryPage slug="rc-car-repair" title="RC Car Repair" sections={SECTIONS} />
  )
}
