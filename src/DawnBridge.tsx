import { memo } from 'react'

const repeat = (n: number, draw: (i: number) => string) =>
  Array.from({ length: n }, (_, i) => draw(i)).join(' ')

// Deterministic scenery keeps every layer in place across pauses and resizes.
function ridge(base: number, height: number) {
  return (
    'M-2200 330 ' +
    repeat(249, (i) => {
      const wave =
        0.23 * Math.sin(i / 3) +
        0.15 * Math.cos(i / 8) +
        0.2 * Math.sin(i / 5) +
        0.17 * Math.cos(i / 11) +
        0.08 * Math.sin(i * 7.7)
      return 'L' + (i * 22 - 2200) + ' ' + Math.round(base - height * wave)
    }) +
    'V330Z'
  )
}

function buildings(depth: number) {
  return repeat(112, (i) => {
    const x = i * 32 - 1330 + depth * 15
    const height = Math.round(
      (12 + ((i * 37 + depth * 5) % 53) + 32 * Math.cos(x * 0.011 + 0.9) ** 4) * (1 - depth * 0.3),
    )
    const width = 14 + ((i * 23) % 18)
    const top = i % 6 === 1 ? 'v-8h6v-9h2v9h4v8' : 'h12'
    return 'M' + x + ' 330v-' + height + top + 'h' + (width - 12) + 'v' + height + 'Z'
  })
}

function ripples(row: number) {
  return repeat(112, (i) => {
    const x = ((i * 131 + row * 87) % 2100) - 610
    const y = 331 + ((i * 53 + row * 17) % 134)
    return 'M' + x + ' ' + y + 'h' + (8 + ((i * 23) % 97))
  })
}

const reflections = repeat(
  35,
  (i) => 'M' + (488 + ((i * 17) % 122)) + ' ' + (330 + i * 3) + 'h' + (15 + ((i * 41) % 77)),
)
const shade = repeat(
  29,
  (i) =>
    'M' + (-22 + Math.round(Math.sin(i * 3.4) * 9)) + ' ' + (336 + i * 4) + 'h' + (24 + (i % 6) * 4),
)
const hangers = repeat(15, (i) => {
  const t = (i + 1) / 16
  const inner = 74 + 296 * t - 148 * t * t
  const outer = 74 + 392 * t - 187 * t * t
  return 'M' + (207 + 233 * t) + ' ' + inner + 'V284M' + (207 - 420 * t) + ' ' + outer + 'V284'
})
const truss = repeat(285, (i) => 'M' + (i * 18 - 2100) + ' 292l9 9 9-9')
const piers = repeat(15, (i) => 'M' + (-122 - i * 138) + ' 290v39 M' + (1002 + i * 138) + ' 290v39')
const cars = repeat(18, (i) => 'M' + (i * 129 - 617) + ' 283l5-9h16l7 9Z')

function Tower() {
  return (
    <g transform="translate(207)">
      <g className="dawn-tower">
        <path fill="#325b9e" d="M-23 335v-13h46v13Z" />
        <path fill="#688cca" d="M-22 324h27v11h-27Z" />
        <path
          fill="url(#dawn-steel)"
          stroke="#1e4488"
          strokeWidth="1.6"
          d="M-16 322l6-252h19l7 252H8L4 79h-8l-4 243Z"
        />
        <path fill="#82b5f1" d="M-16 322l6-251h3l-4 251Z" />
        <path fill="#ffcf87" d="M8 71h2l6 251h-2Z" />
        <path
          d="M-10 109H8M-11 216H11M-11 231H11M-12 264H12M-9 76H9"
          fill="none"
          stroke="#375b96"
          strokeWidth="6"
        />
        <path
          d="M-10 106H9M-11 213H10M-11 228H11M-12 261H12M-9 73H9"
          fill="none"
          stroke="#a5ccf1"
          strokeWidth="1.5"
        />
        <path stroke="#294e85" strokeWidth="2" d="M-9 66V50M7 66V50M-10 61H8" />
        <path fill="#31568d" d="M-11 73v-9h22v9z" />
        <path d="M-11 64H11" stroke="#ffab4c" strokeWidth="3" />
        <circle className="dawn-beacon" cx="7" cy="49" r="2.8" fill="#ff833b" />
      </g>
    </g>
  )
}

function Span() {
  const cable = 'M-213 279Q-3 270 207 74Q323.5 222 440 222'
  return (
    <g fill="none">
      <path className="dawn-hangers" stroke="#395e98" strokeWidth="1.9" d={hangers} />
      <g className="dawn-cable">
        <path pathLength="1" d={cable} stroke="#204479" strokeWidth="6" />
        <path pathLength="1" d={cable} transform="translate(0 -2)" stroke="#9bc3ed" strokeWidth="2" />
      </g>
      <Tower />
    </g>
  )
}

function Bird() {
  return (
    <g className="dawn-bird" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round">
      <path d="M0 0Q-7-9-18-7" />
      <path d="M0 0Q6-10 18-8" />
    </g>
  )
}

export const DawnBridge = memo(function DawnBridge() {
  return (
    <svg className="dawn-landscape" viewBox="0 0 880 465" aria-hidden="true">
      <defs>
        <linearGradient id="dawn-sea" x2="0" y2="1">
          <stop stopColor="var(--sea-far)" />
          <stop offset=".34" stopColor="var(--sea-near)" />
          <stop offset="1" stopColor="var(--sea-near)" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="dawn-disk" x2="0" y2="1">
          <stop stopColor="#ffbc57" />
          <stop offset="1" stopColor="#fff1cb" />
        </linearGradient>
        <linearGradient id="dawn-steel" x2="1" y2="0">
          <stop stopColor="#84a7d5" />
          <stop offset=".5" stopColor="#2a5197" />
          <stop offset="1" stopColor="#162f67" />
        </linearGradient>
        <radialGradient id="dawn-halo">
          <stop stopColor="#ffca80" stopOpacity=".86" />
          <stop offset="1" stopColor="#ffeac9" stopOpacity="0" />
        </radialGradient>
      </defs>
      <g className="dawn-banks">
        <g className="dawn-sun">
          <ellipse cx="566" cy="171" rx="445" ry="210" fill="url(#dawn-halo)" />
          <circle cx="566" cy="170" r="76" fill="url(#dawn-disk)" />
        </g>
        <g
          className="dawn-clouds"
          stroke="currentColor"
          fill="none"
          strokeLinecap="round"
          strokeWidth="2"
        >
          <path d="M-142 152h296m-208 15h342m-212-14 19-8q16-20 41-8 13-50 58-13 20-10 43 17h67M-556 174h230m-115-9h225" />
          <path d="M552 123h133m-55 0q26-21 44-12 11-38 50-14 14-2 26 13h90m-167 28h206M968 144h174m-53 9h227" />
        </g>
        <g className="dawn-flock">
          <g transform="translate(295 83) rotate(-12)">
            <Bird />
          </g>
          <g transform="translate(332 56) scale(.72) rotate(6)">
            <Bird />
          </g>
          <g transform="translate(363 92) scale(.62) rotate(-6)">
            <Bird />
          </g>
        </g>
        <g className="dawn-mountains">
          <path d={ridge(213, 94)} fill="var(--ridge-far)" />
          <path d={ridge(252, 86)} fill="var(--ridge-mid)" />
          <path d={ridge(283, 68)} fill="var(--ridge-near)" />
        </g>
        <g className="dawn-city">
          <path d={buildings(0)} fill="var(--city-far)" />
          <path d={buildings(1)} fill="var(--city-near)" />
          <path fill="#517dac" d="M-2200 321H3256v12H-2200z" />
          <path fill="#89a4c7" d="M-2200 319H3256v6H-2200z" />
        </g>
        <path fill="url(#dawn-sea)" d="M-2200 327H3256v406H-2200Z" />
        <g fill="none" strokeLinecap="round" strokeWidth="3">
          <g className="dawn-water">
            <path d={ripples(0)} stroke="#fff" opacity=".42" />
            <path d={ripples(1)} stroke="#416e9a" opacity=".21" />
            <path d={ripples(2)} stroke="#fff" opacity=".26" />
          </g>
          <g className="dawn-reflection">
            <path d={reflections} stroke="#ffdb96" strokeDasharray="34 13" />
            <path d={reflections} stroke="#fff6d6" strokeDasharray="20 14" />
          </g>
          <g className="dawn-shadows" stroke="#295782" opacity=".38">
            <path d={shade} transform="translate(207)" />
            <path d={shade} transform="translate(673)" />
          </g>
          <path
            className="dawn-piers"
            stroke="#365384"
            strokeWidth="13"
            strokeLinecap="butt"
            d={piers}
          />
        </g>
      </g>
      <Span />
      <g transform="translate(880) scale(-1 1)">
        <Span />
      </g>
      <g className="dawn-deck">
        <path fill="#1f4478" d="M-2200 284H3256V293H-2200Z" />
        <path stroke="#1b3d70" strokeWidth="2" fill="none" d={'M-2200 301H3256 ' + truss} />
        <path stroke="#9cc0e5" strokeWidth="2" d="M-2200 287H3256" />
        <path stroke="#284f8a" strokeWidth="1.5" fill="none" d="M-2200 279H3256" />
        <path className="dawn-cars" strokeWidth="2" stroke="#365884" fill="#cddffe" d={cars} />
        <g transform="translate(406 0)">
          <g className="dawn-truck">
            <path
              d="M0 263h42v20H0zM42 267h11l8 11v5H42Z"
              fill="#ffa02c"
              stroke="#8d581c"
              strokeWidth="1.7"
            />
            <path d="M46 270h6l5 7H46Z" fill="#fffde9" />
            <circle cx="9" cy="282" r="4.2" fill="#173458" />
            <circle cx="50" cy="282" r="4.2" fill="#173458" />
          </g>
        </g>
      </g>
    </svg>
  )
})
