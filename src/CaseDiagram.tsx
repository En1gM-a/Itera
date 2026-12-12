// The sketches share a drafting scale for labels. Deflection and roughness are exaggerated.
const captions = [
  'Channel cross-section with a 3 m bed and an unknown water depth x.',
  'Pipe flow from left to right with unknown Darcy friction factor x.',
  'Cantilever deflection reaches 5 mm at distance x from the fixed end.',
  'A downward force of 20 kN balances the two inclined member forces.',
  'Reservoir heads of 30, 20 and 10 m feed three connected junctions.',
]

function Channel() {
  return <>
    <path d="M30 34V119H252V34" strokeWidth="6" />
    <path d="M34 62H248V115H34Z" fill="var(--blue)" fillOpacity=".13" stroke="none" />
    <path className="water" d="M34 62H248M47 72h24m-14 7h28m119-4h24m-34 7h17" />
    <path className="dimension" d="M30 130v16m0-8h91m40 0h91m0-8v16m-221-8 6-3m-6 3 6 3m214-3-6-3m6 3-6 3" />
    <text x="141" y="143">3 m</text>
    <text x="141" y="49">Q = 6 m³/s</text>
    <path className="load" d="M262 62h19m-19 54h19m-10-54v54m-3-47 3-7 3 7m-6 40 3 7 3-7" />
    <text className="variable" x="289" y="94">x</text>
  </>
}

function Pipe() {
  return <>
    <path d="M26 44H270a18 37 0 0 1 0 74H26" fill="var(--light)" />
    <ellipse cx="26" cy="81" rx="14" ry="37" fill="var(--panel)" />
    <ellipse cx="270" cy="81" rx="17" ry="37" className="dimension" strokeDasharray="4 4" />
    <path className="water" d="M54 81H224m-12-6 12 6-12 6M83 65h80m-9-4 9 4-9 4M108 97h76m-9-4 9 4-9 4" />
    <path className="load" d="M45 48l7 5 7-5 7 5 7-5 7 5 7-5m-33 65 7-5 7 5 7-5 7 5 7-5 7 5" />
    <text x="154" y="29">Re = 100,000</text>
    <text x="154" y="143">ε / D = 0.001</text>
  </>
}

function Beam() {
  return <>
    <path className="dimension" d="M33 44L18 59m15-3L18 71m15-3L18 83m15-3L18 95m15-3-15 15M36 123v17m229-17v17M36 133h94m42 0h93" />
    <path d="M35 39V108M36 67H265" strokeWidth="4" />
    <path d="M36 67Q144 67 265 109" className="water" strokeDasharray="5 4" />
    <path className="load" d="M265 15v43m-5-9 5 9 5-9M180 67v17M40 40H92m34 0h54v19" />
    <circle cx="180" cy="84" r="4" fill="var(--orange)" stroke="none" />
    <text x="222" y="28">10 kN</text>
    <text x="150" y="138">4 m</text>
    <text x="178" y="107">5 mm</text>
    <text className="variable" x="108" y="45">x</text>
  </>
}

function Truss() {
  return <>
    <path d="M49 24L158 87L197 19" strokeWidth="6" />
    <path className="dimension" d="M49 87H261" strokeDasharray="4 5" />
    <path className="water" d="M112 87Q112 74 118 64M181 47Q204 60 204 87" />
    <path className="load" d="M158 87v56m-5-10 5 10 5-10" />
    {[[49,24],[158,87],[197,19]].map(([x,y]) => (
      <circle key={x} cx={x} cy={y} r="6" fill="var(--panel)" />
    ))}
    <text x="84" y="79">30°</text>
    <text x="226" y="77">60°</text>
    <text x="119" y="132">20 kN</text>
    <text className="variable" x="111" y="41">x₁</text>
    <text className="variable" x="205" y="48">x₂</text>
  </>
}

function Network() {
  return <>
    <path d="M150 54L77 113H223ZM150 54V23M77 113H27m196 0h50" className="water" />
    {[[150,54],[77,113],[223,113]].map(([x,y],i) => (
      <g key={i}>
        <circle cx={x} cy={y} r="15" fill="var(--panel)" />
        <text x={x} y={y+5} className="variable">x{'₁₂₃'[i]}</text>
      </g>
    ))}
    {[[150,23],[27,113],[273,113]].map(([x,y],i) => (
      <g key={i}>
        <path d={'M'+(x-14)+' '+(y-9)+'v15h28v-15'} fill="var(--light)" />
        <path d={'M'+(x-13)+' '+(y-4)+'h26'} className="water" />
        <text x={i ? x : 205} y={i ? y+30 : 27}>{30-i*10} m</text>
      </g>
    ))}
  </>
}

export function CaseDiagram({ index }: { index: number }) {
  const Drawing = [Channel, Pipe, Beam, Truss, Network][index]
  return (
    <svg viewBox="0 0 310 160" role="img" aria-label={captions[index]} className="case-diagram"
      stroke="var(--ink)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none">
      <Drawing />
    </svg>
  )
}
