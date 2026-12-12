import type { CSSProperties } from 'react'

type Drawing = { value?: number }
const range = (n: number) => Array.from({ length: n }, (_, i) => i)

function Bridge({ value }: Drawing) {
  const position = 177 + (246 * (value ?? 90)) / 180
  return (
    <svg viewBox="0 0 600 126" className="draft bridge" aria-hidden="true">
      <g stroke="none">
        <circle cx="387" cy="48" r="27" fill="var(--sunset)" />
        <path d="M0 89Q42 49 84 71T167 67T269 70Q307 35 361 72T465 68T600 84V104H0Z" className="wash" />
        {[
          30, 44, 55, 70, 81, 99, 129, 148, 157, 175, 183, 220, 238, 255, 269, 286, 302, 324, 341, 364,
          378, 391, 403, 426, 445, 466, 489, 503, 521, 540, 551, 570,
        ].map((x, i) => {
          const h = 15 + ((i * 59) % 29)
          return (
            <g key={i} opacity={0.23 + (i % 3) * 0.09} fill="currentColor">
              <rect x={x} y={102 - h} width={(i % 4) * 3 + 7} height={h} />
              {i % 3 === 1 && <path d={'M' + (x + 2) + ' ' + (102 - h) + 'v-5h5v5'} />}
            </g>
          )
        })}
        <path d="M0 102H600L532 109H395L478 113H100L186 107H45Z" className="shade" opacity=".48" />
      </g>
      <g strokeWidth="1.35" opacity=".63">
        <path d="M41 106h179m159 0h190M288 110h121m-275 2h80m27 3h84m90-1h39M154 118h36m254 1h25" />
        <path
          className="bird"
          d="M248 26q6 0 9 5 3-6 11-7m9 12q4 0 6 3 3-4 7-4M86 43q4 0 7 4 3-6 10-6"
        />
        <g className="sky-cloud">
          <path d="M15 30h90m-75-1q6-11 18-8c3-14 26-15 30 0q11-3 16 8M59 37h20M457 32h81m-68-1q5-9 15-7c2-11 19-17 26-1q12-3 16 8m-40 6h17" />
        </g>
      </g>
      {[0, 1].map((side) => (
        <g key={side} transform={side ? 'translate(600) scale(-1 1)' : undefined}>
          <path d="M16 84H178V90H16M48 90v13h9V90M102 90v13h9V90" className="face" />
          <path d="M24 83Q128 78 177 18Q209 62 300 62" strokeWidth="2.6" />
          {range(14).map((i) => {
            const u = (i + 1) / 15
            return (
              <path
                key={i}
                strokeWidth="1"
                d={
                  'M' +
                  (24 + 208 * u - 55 * u * u) +
                  ' ' +
                  (83 - 10 * u - 55 * u * u) +
                  'V83M' +
                  (177 + 64 * u + 59 * u * u) +
                  ' ' +
                  (18 + 88 * u - 44 * u * u) +
                  'V83'
                }
              />
            )
          })}
          <path d="M168 98h18v6h-18Z" className="shade" />
          <path d="M170 98l3-85h8l3 85Z" className="face" />
          <path d="M178 14l2 83m-8-69h10m-11 49h12m-11 5h9" strokeWidth="2.1" />
          <path d="M172 13V9h10v4Z" className="accent" />
          <path d="M132 75h-11m-1-3h-11m30 21h-15" opacity=".7" />
        </g>
      ))}
      <path className="face" d="M10 83H590V89H10Z" />
      <path d="M10 89H590M166 90h22m224 0h22" strokeWidth="2.4" />
      <path d="M14 86H586" strokeDasharray="3 3" />
      <g transform={'translate(' + position + ' 82)'}>
        <g className={value === undefined ? 'truck' : ''}>
          <path d="M-16-14H4V-3H-16Zm20 3h7l5 6v3H4Z" className="accent" />
          <path d="M7-9h3l3 4H7Z" className="face" />
          <circle cx="-10" cy="-1.8" r="2.6" fill="currentColor" />
          <circle cx="10" cy="-1.8" r="2.6" fill="currentColor" />
        </g>
      </g>
      <path d="M42 80l5-7 12-1 6 7m453 1 7-7h11l4 7" className="shade" />
      {value !== undefined && (
        <g className="reactions">
          {[177, 423].map((x, i) => {
            const fraction = (i === 0 ? 180 - value : value) / 180
            return (
              fraction > 0 && (
                <path key={x} d={'M' + x + ' ' + (104 + fraction * 19) + 'V96m-5 6 5-6 5 6'} />
              )
            )
          })}
        </g>
      )}
    </svg>
  )
}

function Crane({ value }: Drawing) {
  const x = 54 + (value ?? 18) * 4
  return (
    <svg className="draft" viewBox="0 0 170 208" aria-hidden="true">
      <path d="M9 184h140m-118 8h50m-53-13v-6m60 1v5M12 38V17h34m107 20V15h-21" className="measure" />
      <path className="shade" d="M29 184v-6h7v-7h36v7h7v6Z" />
      <path d="M42 48h23l-3 123H45Z" className="face" />
      {range(7).map((i) => (
        <path key={i} d={'M45 ' + (52 + i * 17) + 'h17l-17 17h17Z'} strokeWidth="1.3" />
      ))}
      <path d="M45 42 53 9l8 33M12 44 53 10l100 34M53 10l64 33" />
      <path d="M6 43h145l13 10H6Z" className="face" />
      {range(12).map((i) => (
        <path key={i} d={'M' + (7 + i * 12) + ' 52l6-9 6 9'} strokeWidth="1.4" />
      ))}
      <path d="M6 54h21v14H6ZM39 55h32v6H39Z" className="shade" />
      <path className="accent" d="M65 55h14l4 20H65Z" />
      <path className="face" d="M69 59h7l2 8h-9Z" />
      <path d="M29 63h-6M50 8h6m-2-4v4" />
      <g transform={'translate(' + x + ' 54)'}>
        <g className={value === undefined ? 'cable' : ''}>
          <path d="M-3 0v54l3 6 3-6V0M0 60v5l-12 10m12-10 12 10" />
          <rect x="-7" width="14" height="6" className="shade" />
          <rect x="-14" y="75" width="28" height="15" rx="1" className="accent" />
          <path d="M-9 76v13M9 76v13" />
        </g>
      </g>
      <path className="measure" d="M34 78H19v90h15m-18-86 6-7m-6 96 6-7" />
      <path d="M100 168h32m-16-8v16m0-14v13" opacity=".5" />
    </svg>
  )
}

function Tower({ value = 16 }: Drawing) {
  const roof = 167 - value * 6.7
  return (
    <svg className="draft" viewBox="0 0 170 214" aria-hidden="true">
      <path d="M5 162l73 36 86-42-76-35Z" className="wash" />
      <path
        d="M10 153l74 36 74-36m-134 23 51 25 71-34M117 43l19-10v73m-3-76 7 6m-7 67 7 6"
        className="measure"
      />
      <g transform="translate(5 -2)">
        <path className="shade" d="M13 90l37 17v59l-37-17Z" />
        <path className="face" d="M13 90l28-14 37 17-28 14Z" />
        {range(7).map((i) => (
          <path key={i} d={'M14 ' + (96 + i * 7.6) + 'l28 13'} />
        ))}
      </g>
      <g transform={'translate(0 ' + roof + ')'}>
        <path className="face" d={'M40 0l38 18v' + (167 - roof) + 'l-38-18Z'} />
        <path className="shade" d={'M78 18l43-21v' + (167 - roof) + 'l-43 21Z'} />
        <path className="face" d="M40 0l43-21 38 18-43 21Z" />
        <path className="shade" d="M62 0l20-10 19 9-21 11Z" />
        <path d="M81-28V0m-4-21h8" />
        {range(value).map((i) => (
          <path key={i} d={'M40 ' + (4 + i * 6.7) + 'l38 18 43-21'} strokeWidth="1.25" />
        ))}
        {range(4).map((i) => (
          <path
            key={i}
            d={
              'M' +
              (48 + i * 7.5) +
              ' ' +
              (4 + i * 3.55) +
              'v' +
              (167 - roof) +
              'M' +
              (86 + i * 9) +
              ' ' +
              (14 - i * 4.4) +
              'v' +
              (167 - roof)
            }
            strokeWidth="1"
          />
        ))}
      </g>
      <path d="M111 126l25-12 20 10-24 12Z" className="accent" />
      <path d="M111 126v42l21 10v-42Zm21 10 24-12v42l-24 12Z" className="face" />
      {range(4).map((i) => (
        <path key={i} d={'M111 ' + (134 + i * 9) + 'l21 10 24-12'} />
      ))}
    </svg>
  )
}

function Beam({ value = 6 }: Drawing) {
  const length = 31 + value * 7.5
  const end = 'M13 81l53 25v9l-22-10v39l22 10v9l-53-25v-9l22 10v-39L13 90Z'
  const offset = 'l' + length + ' -' + length / 2
  return (
    <svg className="draft" viewBox="0 0 176 194" aria-hidden="true">
      <path
        className="measure"
        d="M6 74l55-28m-52 34v68l63 30 94-47M40 58l67-34 49 23M26 158l-14 7m34-4 33 16"
      />
      <g transform={'translate(' + (90 - length) * 0.38 + ' 0)'}>
        <path className="shade" d={end} transform={'translate(' + length + ' ' + -length / 2 + ')'} />
        <path className="shade" d={'M44 105' + offset + 'v39l-' + length + ' ' + length / 2 + 'Z'} />
        <path className="wash" d={'M44 144' + offset + 'l22 10-' + length + ' ' + length / 2 + 'Z'} />
        <path className="shade" d={'M66 154' + offset + 'v9l-' + length + ' ' + length / 2 + 'Z'} />
        <path className="face" d={'M13 81' + offset + 'l53 25-' + length + ' ' + length / 2 + 'Z'} />
        <path className="shade" d={'M66 106' + offset + 'v9l-' + length + ' ' + length / 2 + 'Z'} />
        <path className="face" d={end} />
        <path d={'M52 125' + ('l' + (length - 14) + ' -' + (length - 14) / 2)} strokeDasharray="4 4" />
        <path d="M13 81l53 25v9l-53-25Z" className="accent" />
      </g>
    </svg>
  )
}

function Pipe({ value = 1.5 }: Drawing) {
  return (
    <svg className="draft" viewBox="0 0 170 182" aria-hidden="true">
      <path d="M26 86V41l51-26 73 34v108m-32 11-93-44" className="measure" />
      <path d="M12 99 73 67c26-14 73-6 73 38v33c-1 21-54 21-55 0v-31L37 140Z" className="shade" />
      <path d="M13 99 74 67c28-14 71-4 72 38-4-29-35-38-59-25l-57 31Z" className="face" stroke="none" />
      <path d="M91 128c0 16 55 16 55 0M91 119c0 16 55 16 55 0M62 73c15-7 39 27 26 38m-33-34c15-7 39 27 26 38" />
      <path d="M87 131q30 25 63 0v11c-2 22-62 22-63 0Z" className="face" />
      <g transform="rotate(-25 30 121)">
        <ellipse cx="30" cy="121" rx="21" ry="32" className="face" />
        <ellipse cx="30" cy="121" rx="14" ry="23" className="shade" />
        {range(8).map((i) => (
          <circle
            key={i}
            cx={30 + Math.cos((i * Math.PI) / 4) * 17}
            cy={121 + Math.sin((i * Math.PI) / 4) * 27}
            r="1.6"
            fill="currentColor"
            stroke="none"
          />
        ))}
      </g>
      <path d="M97 143v5m13-1v5m15-5v5m13-8v5" />
      <path
        className="water-flow"
        d="M36 117 84 91q35-17 35 16v20"
        strokeDasharray="8 7"
        strokeWidth="4"
        style={{ '--flow-speed': 0.96 / value + 's' } as CSSProperties}
      />
      <path className="accent" d="M112 120h14l-7 10Z" />
    </svg>
  )
}

export const structures = [Bridge, Crane, Tower, Beam, Pipe]
