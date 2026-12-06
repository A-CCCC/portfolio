// src/components/StoryPage.jsx
//
// A write-up page as the finished solution pages tell theirs (Backup Camera
// Wiper, Modular Car Container): sections of a heading and words beside their
// photos, alternating sides down the page, then the work in progress
// (BuildLog) and any other photos in a gallery at the foot.
//
// A page gives its sections, each with a `prefix`: the photos in
// public/photos/<slug>/ whose names start with it are that section's, in
// filename order. Photos in the folder that match no section, and the stage
// subfolders, show below as before. Empty sections are an outline: on the dev
// server they say what goes there, and on the built site they are left out —
// see src/lib-outline.js.
//
// `children` go between the title and the sections: the place for a
// scroll-scrubbed piece, as the finished pages have.
import pagePhotos, { stages } from '../data/pagePhotos'
import useFadeInOnScroll from '../hooks/useFadeInOnScroll'
import PageIntro from './PageIntro'
import PhotoSection, { PhotoGroup } from './PhotoStory'
import BuildLog from './BuildLog'
import asset from '../lib-asset'
import { describe } from '../data/site-copy'
import { outline, alternate, written } from '../lib-outline'

export default function StoryPage({ slug, title, sections, buy, children }) {
  const [photosRef, photosOpacity] = useFadeInOnScroll(0)

  const files = pagePhotos[slug] ?? []
  const name = (f) => f.split('/').pop()
  const withPhotos = sections.map((s) => ({
    ...s,
    photos: s.prefix ? files.filter((f) => name(f).startsWith(s.prefix)).map(asset) : [],
  }))
  const prefixes = sections.map((s) => s.prefix).filter(Boolean)
  const loose = files.filter((f) => !prefixes.some((p) => name(f).startsWith(p))).map(asset)
  const log = stages[slug] ?? []
  const empty = !written(withPhotos) && loose.length === 0 && log.length === 0

  return (
    <div className="home-backdrop wall-page" style={{ color: 'var(--text)', fontFamily: 'system-ui' }}>
      <PageIntro
        title={title}
        description={describe(slug)}
        comingSoon={empty}
        full={empty || written(withPhotos)}
        buy={buy}
      />

      {children}

      {alternate(outline(withPhotos)).map((section) => <PhotoSection key={section.heading} {...section} />)}

      <BuildLog stages={log} heading={title} />

      {/* Renders nothing until there are photos in the folder, so the page reads
          as a stub rather than as a gallery with a hole in it. */}
      {loose.length > 0 && (
        <div
          ref={photosRef}
          style={{
            padding: '0 var(--gutter) 96px',
            maxWidth: 1100,
            margin: '0 auto',
            opacity: photosOpacity,
            transition: 'opacity 1.5s ease',
          }}
        >
          <PhotoGroup photos={loose} heading={title} />
        </div>
      )}
    </div>
  )
}
