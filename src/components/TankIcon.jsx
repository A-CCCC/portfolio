// src/components/TankIcon.jsx
//
// Your tank from the tank game (TanksGame.jsx), seen side on and facing
// right: the game draws it from above, its treads, its hull on them, a round
// turret on top with the white dot that marks it as yours, and the barrel. In
// your colour, with the shine the game gives it. On the tank game's bubble,
// and large in the egg it hatches from (EggCrack.jsx), where its treads run
// as it drives off.
import { useId } from 'react'

// (in another colour for the shop's other tanks, TanksGame.jsx; `guns` 3
// for the minigun's cluster of barrels, `matte` for its finish, without the
// others' shine; `lob` for the artillery's long barrel tipped up)
export default function TankIcon({ size = 24, className, style, hue = 'var(--hue-1)', guns = 1, matte = false, lob = false }) {
  const id = useId()
  const HUE = hue
  const shade = (pct) => `color-mix(in srgb, ${HUE} ${pct}%, #0a1222)`
  const light = (pct) => `color-mix(in srgb, ${HUE} ${matte ? 100 - (100 - pct) / 4 : pct}%, white)`
  const shine = matte ? 0.2 : 1
  return (
    <svg className={className} style={style} width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <defs>
        <linearGradient id={`${id}-hull`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" style={{ stopColor: light(72) }} />
          <stop offset="1" style={{ stopColor: shade(80) }} />
        </linearGradient>
        <radialGradient id={`${id}-dome`} cx="0.36" cy="0.3" r="0.8">
          <stop offset="0" style={{ stopColor: light(55) }} />
          <stop offset="1" style={{ stopColor: HUE }} />
        </radialGradient>
      </defs>
      <g transform="translate(0 -1.4)">
        {/* the barrel, under the turret's edge, and its muzzle */}
        {lob ? (
          <g transform="rotate(-32 12.5 9.4)">
            <rect x="12" y="8.6" width="10.4" height="1.7" rx="0.6" style={{ fill: shade(60) }} />
            <rect x="20.6" y="8.05" width="2.1" height="2.8" rx="0.4" style={{ fill: shade(45) }} />
          </g>
        ) : guns === 3 ? (
          <>
            {[7.9, 9, 10.1].map((y) => <rect key={y} x="13" y={y} width="8.4" height="0.85" rx="0.42" style={{ fill: shade(60) }} />)}
            <rect x="16.6" y="7.6" width="0.9" height="3.6" rx="0.3" style={{ fill: shade(45) }} />
            <rect x="20.2" y="7.6" width="0.9" height="3.6" rx="0.3" style={{ fill: shade(45) }} />
          </>
        ) : (
          <>
            <rect x="13" y="8.7" width="8.2" height="1.5" rx="0.5" style={{ fill: shade(60) }} />
            <rect x="20.5" y="8.25" width="1.7" height="2.4" rx="0.4" style={{ fill: shade(45) }} />
          </>
        )}
        {/* the turret: a dome, the white dot on top, its shine */}
        <path d="M6.6 11.2 C 6.6 6.9, 14.4 6.9, 14.4 11.2 Z" fill={`url(#${id}-dome)`} />
        <path d="M6.9 10.9 C 7.2 7.8, 13.8 7.8, 14.1 10.9" fill="none" stroke="white" strokeOpacity={0.55 * shine} strokeWidth="0.35" />
        <circle cx="10.5" cy="8.7" r="0.75" fill="white" />
        {/* the hull, its front sloped, its top edge caught by the light */}
        <path d="M2.4 14.4 L 4.2 11 H 16.6 L 19.6 14.4 Z" fill={`url(#${id}-hull)`} />
        <path d="M4.5 11.45 H 16.35" stroke="white" strokeOpacity={0.6 * shine} strokeWidth="0.4" strokeLinecap="round" />
        {/* the treads: the track, its links (run by the stylesheet as it
            drives), and the wheels inside */}
        <rect x="2" y="14.2" width="18" height="5.8" rx="2.9" style={{ fill: shade(42) }} />
        <rect className="tank-links" x="2.45" y="14.65" width="17.1" height="4.9" rx="2.45"
          fill="none" stroke="white" strokeOpacity="0.3" strokeWidth="0.5" strokeDasharray="0.7 0.8" />
        {[4.9, 8.3, 11.7, 15.1].map((x) => (
          <g key={x}>
            <circle cx={x} cy="17.1" r="1.55" style={{ fill: shade(70) }} />
            <circle cx={x} cy="17.1" r="0.5" fill="white" fillOpacity="0.45" />
          </g>
        ))}
        <circle cx="18" cy="16.6" r="0.9" style={{ fill: shade(70) }} />
      </g>
    </svg>
  )
}
