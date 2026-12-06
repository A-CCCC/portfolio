// src/pages/projects/halloween/Minecraft.jsx
//
// Outlined, not yet written, after the solution pages (Backup Camera Wiper, Modular Car Container), there being no finished Halloween page yet, with headings for a costume rather than a problem and its solution.
// Each section waits for its words in `body` and its photos in
// public/photos/minecraft/, named by the start of the filename — idea-, finished-, reference-, design-, build-, finish-
// — in filename order. On the dev server an empty section says what goes
// there; on the built site it is left out (src/lib-outline.js). The stages
// are a guess at the story: rename, add or drop them to fit it. The stage
// folders (public/photos/PAGE-PHOTOS.md) still show as the work in progress.
import StoryPage from '../../../components/StoryPage'

const SECTIONS = [
  { heading: 'The Idea', centered: true, prefix: 'idea-', body: '',
    prompt: "which Halloween it was for, why this one, and what it had to do (be worn? light up?)" },
  { heading: 'The Finished Costume', layout: 'carousel', aspect: '4 / 3', prefix: 'finished-', body: '',
    prompt: "the finished costume, worn, and what it is made of" },
  { heading: 'The Process', title: true },
  { heading: 'Reference', sub: true, layout: 'carousel', aspect: '4 / 3', prefix: 'reference-', body: '',
    prompt: "what it was based on in the game, and the measurements" },
  { heading: 'Design', sub: true, layout: 'carousel', aspect: '4 / 3', prefix: 'design-', body: '',
    prompt: "how it was planned: the blocks, the sizes and the pixel pattern" },
  { heading: 'Building It', sub: true, layout: 'carousel', aspect: '4 / 3', prefix: 'build-', body: '',
    prompt: "it coming together" },
  { heading: 'Finishing', sub: true, layout: 'carousel', aspect: '4 / 3', prefix: 'finish-', body: '',
    prompt: "paint, the pixel details and the last touches" },
]

export default function Minecraft() {
  return (
    <StoryPage slug="minecraft" title="Minecraft" sections={SECTIONS} />
  )
}
