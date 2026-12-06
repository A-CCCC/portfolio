// src/pages/projects/CannonCart.jsx
//
// Outlined after the finished Clash Royale pages (Skeleton Barrel, Elixir
// Collector): the model assembling under its heading, the inspiration, then
// building the model beside its video, and the model to turn. Each slot waits
// for its words or frames below; on the dev server an empty one says what goes
// there, and on the built site it is left out (src/lib-outline.js).
import { TYPE } from '../../styles/type'
import useFadeInOnScroll from '../../hooks/useFadeInOnScroll'
import useScrollFrames from '../../hooks/useScrollFrames'
import PageIntro from '../../components/PageIntro'
import BuildVideo from '../../components/BuildVideo'
import ContextNote from '../../components/ContextNote'
import ModelStage from '../../components/ModelStage'
import ScrollHint from '../../components/ScrollHint'
import asset from '../../lib-asset'
import { modelFor } from '../../data/models'
import ScrubFrames from '../../components/ScrubFrames'
import { describe } from '../../data/site-copy'
import pagePhotos from '../../data/pagePhotos'
import { DRAFT, draft } from '../../lib-outline'

const DESCRIPTION = describe('cannon-cart')

// The scroll-scrubbed animation is written but switched off: set this to the
// number of frames in public/cannon-cart-anim/ and the section below appears. At zero
// the page skips it entirely rather than showing an empty band.
const FRAME_COUNT = 0
// The heading beside the animation, as the Skeleton Barrel's "Presenting the
// Skeleton Barrel, Featuring the Pattern Tool": the Fusion tool this one shows off
const PRESENTING = 'Presenting the Cannon Cart, Featuring the ___ Tool'

// The words, to be written; each slot is left out of the page until it has some.
// Why this model was made, and what it was worked from. Pictures of it go in
// public/photos/cannon-cart/, beside the note, as on the Skeleton Barrel page.
const INSPIRATION = ''
const PHOTOS = (pagePhotos['cannon-cart'] ?? []).map(asset)
// How it was built, beside the build video
const BUILDING = ''

export default function CannonCart() {
  const [sectionRef, frameRef, scrubProgress] = useScrollFrames(Math.max(FRAME_COUNT, 1), 1)
  const [buildRef, buildOpacity] = useFadeInOnScroll(0)

  return (
    <div className="home-backdrop wall-page" style={{ color: 'var(--text)', fontFamily: 'system-ui' }}>

      <PageIntro title="Cannon Cart" description={DESCRIPTION} />

      {/* ---- Scroll-scrubbed animation, once there are frames to scrub ---- */}
      {FRAME_COUNT > 0 && (
        <div ref={sectionRef} style={{ height: '400vh', position: 'relative' }}>
          <div data-ease-pin="" className="split" style={{
            position: 'sticky',
            top: 0,
            height: 'var(--screen)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 64,
            padding: '0 var(--gutter)',
            background: 'var(--bg)',
          }}>
            {/* Left: the heading, as the Skeleton Barrel page has it */}
            <div style={{ flex: '0 1 auto', maxWidth: 540 }}>
              <h2 className="glass-title" data-text={PRESENTING} style={{ fontSize: TYPE.section, fontWeight: '300', marginBottom: 24 }}>
                {PRESENTING}
              </h2>
            </div>

            {/* Right: the model, assembling as the page scrolls */}
            <div style={{
              flex: '1 1 0',
              minWidth: 320,
              alignSelf: 'stretch',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              overflow: 'hidden',
            }}>
              <ScrubFrames
                folder="cannon-cart-anim"
                count={Math.max(FRAME_COUNT, 1)}
                start={1}
                frameRef={frameRef}
                label="Cannon Cart model, assembling"
                style={{ height: '86%', maxWidth: '100%', objectFit: 'contain' }}
              />
            </div>

            <ScrollHint id="cannon-cart" progress={scrubProgress} />
          </div>
        </div>
      )}
      {/* (on the dev server, a stand-in for it until then) */}
      {FRAME_COUNT === 0 && DRAFT && (
        <div className="split" style={{ minHeight: '60vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '0 var(--gutter)', textAlign: 'center' }}>
          <div style={{ maxWidth: 640 }}>
            <h2 className="glass-title" data-text={PRESENTING} style={{ fontSize: TYPE.section, fontWeight: '300', marginBottom: 24 }}>
              {PRESENTING}
            </h2>
            <p style={{ fontSize: TYPE.body, lineHeight: 1.7, color: 'var(--text-body)' }}>
              {draft('the model assembling as the page scrolls: render the frames into public/cannon-cart-anim/ and set FRAME_COUNT')}
            </p>
          </div>
        </div>
      )}

      <ContextNote title="Inspiration" images={PHOTOS} alt="">
        {INSPIRATION || draft('why this model was made, and what it was worked from')}
      </ContextNote>

      {/* ---- Build video ---- */}
      <div className="split" style={{
        minHeight: 'var(--screen)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 64,
        padding: '80px var(--gutter)',
        background: 'var(--bg)',
      }}>

        <div style={{ flex: '1 1 0', maxWidth: 480 }}>
          <h2
            className="glass-title"
            data-text="Building the Model"
            ref={buildRef}
            style={{
              fontSize: TYPE.section,
              fontWeight: '300',
              marginBottom: 24,
              opacity: buildOpacity,
              transition: 'opacity 1.5s ease',
            }}
          >
            Building the Model
          </h2>
          {(BUILDING || DRAFT) && (
            <p
              className="glass glass-vivid nav-glass text-panel"
              style={{ fontSize: TYPE.body, lineHeight: 1.7, color: 'var(--text-body)' }}
            >
              {BUILDING || draft('how it was built in Fusion, step by step, as the Skeleton Barrel page tells it')}
            </p>
          )}
        </div>

        <BuildVideo src={asset("/videos/cannon-cart-build.mp4")} label="Cannon Cart build" />
      </div>

      {/* The model itself, where there is a file for it — see data/models.js */}
      <ModelStage model={modelFor('cannon-cart')} label="Cannon Cart model, to turn around" />

    </div>
  )
}
