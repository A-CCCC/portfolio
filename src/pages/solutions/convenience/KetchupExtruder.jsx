// src/pages/solutions/convenience/KetchupExtruder.jsx
//
// Outlined, not yet written, after the other convenience pages (Backup Camera Wiper, Modular Car Container).
// Each section waits for its words in `body` and its photos in
// public/photos/ketchup-extruder/, named by the start of the filename — problem-, solution-, start-, design-, challenge-, final-
// — in filename order. On the dev server an empty section says what goes
// there; on the built site it is left out (src/lib-outline.js). The stages
// are a guess at the story: rename, add or drop them to fit it. The stage
// folders (public/photos/PAGE-PHOTOS.md) still show as the work in progress.
import StoryPage from '../../../components/StoryPage'

const SECTIONS = [
  { heading: 'The Problem', centered: true, prefix: 'problem-', body: '',
    prompt: "what is left in a ketchup packet when it is squeezed by hand, and why that is annoying" },
  { heading: 'The Solution', layout: 'carousel', aspect: '4 / 3', prefix: 'solution-', body: '',
    prompt: "what the finished extruder is, how a packet goes through it, and what it is printed in" },
  { heading: 'The Process', title: true },
  { heading: 'Starting the Project', sub: true, layout: 'carousel', aspect: '4 / 3', prefix: 'start-', body: '',
    prompt: "where the idea came from and the first sketches" },
  { heading: 'Designing It', sub: true, layout: 'carousel', aspect: '4 / 3', prefix: 'design-', body: '',
    prompt: "how the mechanism was worked out in Fusion: the gap the packet goes through, and the grip" },
  { heading: 'Challenges', sub: true, layout: 'carousel', aspect: '4 / 3', prefix: 'challenge-', body: '',
    prompt: "what jammed, tore the packet or broke, and what changed from one print to the next" },
  { heading: 'Final Product', sub: true, layout: 'carousel', aspect: '4 / 3', prefix: 'final-', body: '',
    prompt: "the extruder in use, and how much more ketchup it gets out" },
]

export default function KetchupExtruder() {
  return (
    <StoryPage slug="ketchup-extruder" title="Ketchup Extruder" sections={SECTIONS}>
      {/* TODO: a scroll-scrubbed piece like the other convenience pages' (the
          wiper's footage, the container put together), once there is footage
          or a set of photos from a fixed camera to make frames from. */}
    </StoryPage>
  )
}
