// src/pages/solutions/convenience/SunglassesHolder.jsx
//
// Outlined, not yet written, after the other convenience pages (Backup Camera Wiper, Modular Car Container).
// Each section waits for its words in `body` and its photos in
// public/photos/sunglasses-holder/, named by the start of the filename — problem-, solution-, start-, design-, challenge-, final-
// — in filename order. On the dev server an empty section says what goes
// there; on the built site it is left out (src/lib-outline.js). The stages
// are a guess at the story: rename, add or drop them to fit it. The stage
// folders (public/photos/PAGE-PHOTOS.md) still show as the work in progress.
import StoryPage from '../../../components/StoryPage'
import { buy } from '../../../data/shop'

const SECTIONS = [
  { heading: 'The Problem', centered: true, prefix: 'problem-', body: '',
    prompt: "where sunglasses ended up in the car before this, and why that was a problem" },
  { heading: 'The Solution', layout: 'carousel', aspect: '4 / 3', prefix: 'solution-', body: '',
    prompt: "what the finished holder is, how it snaps on and fits the car, and what it is printed in" },
  { heading: 'The Process', title: true },
  { heading: 'Starting the Project', sub: true, layout: 'carousel', aspect: '4 / 3', prefix: 'start-', body: '',
    prompt: "where the idea came from (it began as part of the Modular Car Container?) and the first measurements" },
  { heading: 'Designing It', sub: true, layout: 'carousel', aspect: '4 / 3', prefix: 'design-', body: '',
    prompt: "how the shape was worked out in Fusion: fitting the sunglasses and the mount, and the tolerances" },
  { heading: 'Challenges', sub: true, layout: 'carousel', aspect: '4 / 3', prefix: 'challenge-', body: '',
    prompt: "what did not fit or broke, and what changed from one print to the next" },
  { heading: 'Final Product', sub: true, layout: 'carousel', aspect: '4 / 3', prefix: 'final-', body: '',
    prompt: "the holder in use, and getting it ready to sell on Etsy" },
]

export default function SunglassesHolder() {
  return (
    <StoryPage slug="sunglasses-holder" title="Sunglasses Holder" sections={SECTIONS} buy={buy('sunglasses-holder')}>
      {/* TODO: a scroll-scrubbed piece like the other convenience pages' (the
          wiper's footage, the container put together), once there is footage
          or a set of photos from a fixed camera to make frames from. */}
    </StoryPage>
  )
}
