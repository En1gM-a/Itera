import { useRef, useState, useLayoutEffect, useMemo, type PointerEvent } from 'react'
import { parse, type Fn } from './expression.ts'
import { fmt, roots, type Result, type Problem, type Step } from './solver.ts'
import { Icon, Tool } from './ui.tsx'
type Box = { l: number; r: number; b: number; t: number }
function frame(p: Problem, r: Result, fn: Fn): Box {
  const s = r.steps[0],
    a = s.a ?? s.x!,
    b = s.b ?? s.x!,
    end = r.values[0]
  const points = [a, b, s.values[0], end]
  const hi = Math.max(...points),
    lo = Math.min(...points),
    span = hi - lo
  const magnitude = Math.max(Math.abs(hi), Math.abs(lo))
  const width = Math.max(
    magnitude > 0 && magnitude < 1 ? magnitude * 2.65 : 4,
    span * 1.65,
    Math.min(magnitude * 2.65, Math.max(7, span * 3)),
  )
  const mid = (lo + hi) / 2
  const c =
    Math.abs(mid) < width * 0.45
      ? Math.sign(mid) * Math.max(width * 0.05, Math.abs(mid) - width * 0.32)
      : mid
  const ys = [0, fn(a).v, fn(b).v, fn(s.values[0]).v, fn(end).v].filter(Number.isFinite)
  if (p.method === roots[4]) ys.push(a, end)
  let max = Math.max(...ys),
    min = Math.min(...ys)
  const range = Math.max(1e-8, max - min)
  const cap = Math.max(
    ...Array.from({ length: 60 }, (_, i) => Math.abs(fn(c + width * (i / 60 - 0.5)).v))
      .filter(Number.isFinite)
      .sort((a, b) => a - b)
      .slice(0, 30),
    0,
  )
  const height = Math.max(range * 1.6, cap * 2, range === 1e-8 ? 4 : 0)
  const center = (max + min) * 0.23
  return { l: c - width / 2, r: c + width / 2, t: center + height * 0.87, b: center - height * 0.87 }
}
function focusBox(step: Step, fn: Fn): Box | null {
  const xs = [step.a ?? step.x!, step.b ?? step.x!, step.values[0]]
  const left = Math.min(...xs),
    right = Math.max(...xs)
  const ys = [0, ...xs.map((x) => fn(x).v)]
  const top = Math.max(...ys),
    bottom = Math.min(...ys)
  const padX = Math.max((right - left) * 0.72, Math.abs(left) * 1e-8, 1e-10)
  const padY = (top - bottom) * 0.45
  if (!padY || right === left || !Number.isFinite(padX + padY)) return null
  return { l: left - padX, r: right + padX, b: bottom - padY, t: top + padY }
}
function xsub(n: number) {
  return (
    'x' +
    String(n)
      .split('')
      .map((i) => '₀₁₂₃₄₅₆₇₈₉'[+i])
      .join('')
  )
}
function Calculation({ step, symbol, kind }: { step: Step; symbol: string; kind: number }) {
  const value = (n: number) => fmt(n, 7).replace('-', '−')
  const signed = (n: number) => (n < 0 ? '(' + value(n) + ')' : value(n))
  const start = value(step.x!)
  const first = step.initialRoot
  return (
    <div className="calculation" aria-live="polite" aria-atomic="true">
      <span className="operation">
        <Icon name={first ? 'success' : 'graph'} size={18} />
        {step.action}
      </span>
      <span className="substitution">
        {first ? (
          <>
            |f({start})| = {value(step.residual)}
          </>
        ) : (
          <>
            <i>{symbol}</i> ={' '}
            {kind === 1 ? (
              <>
                ({value(step.a!)} + {signed(step.b!)}) / 2
              </>
            ) : kind === 4 ? (
              <>g({start})</>
            ) : (
              <>
                {start} − {signed(step.y!)} / {signed(step.slope!)}
              </>
            )}
            <b> ≈ {value(step.values[0])}</b>
          </>
        )}
      </span>
    </div>
  )
}
function ticks(lo: number, hi: number, count: number) {
  const diff = (hi - lo) / count,
    unit = 10 ** Math.floor(Math.log10(diff))
  const step = ([1, 2, 2.5, 5, 10].find((v) => v * unit >= diff) ?? 10) * unit
  const vals: number[] = []
  for (let i = Math.ceil(lo / step); i <= Math.floor(hi / step) && vals.length < 100; i++)
    vals.push(i * step)
  return { vals, step }
}
const clamp = (x: number, l: number, h: number) => Math.max(l, Math.min(h, x))
export function Graph({
  p,
  result,
  index,
  full,
  toggle,
  pickGuess,
}: {
  p: Problem
  result: Result
  index: number
  full: boolean
  toggle: () => void
  pickGuess?: (x: number) => void
}) {
  const el = useRef<HTMLDivElement>(null)
  const [{ w, h }, size] = useState({ w: 760, h: 392 })
  const [view, setView] = useState<Box | null>(null)
  const [follow, setFollow] = useState(false)
  const [picking, setPicking] = useState(false)
  const step = result.steps[index]
  const [hover, setHover] = useState<number | null>(null)
  const drag = useRef<{ x: number; y: number; box: Box } | null>(null)
  const fn = useMemo(() => parse(p.equation), [p]),
    base = useMemo(() => frame(p, result, fn), [p, result, fn])
  const focused = useMemo(() => focusBox(step, fn), [step, fn])
  useLayoutEffect(() => {
    const ro = new ResizeObserver(([{ contentRect: r }]) =>
      size({ w: Math.max(240, r.width), h: Math.max(80, r.height) }),
    )
    ro.observe(el.current!)
    return () => ro.disconnect()
  }, [])
  const box = view ?? (follow && focused ? focused : base),
    { l, r, b, t } = box,
    dx = r - l,
    dy = t - b
  const X = (v: number) => ((v - l) * w) / dx,
    Y = (v: number) => ((t - v) * h) / dy
  const xt = ticks(l, r, w / (dx < 0.02 ? 114 : 68)),
    yt = ticks(b, t, h / 40)
  const tickText = (v: number, spacing: number) =>
    Number(v.toPrecision(14))
      .toFixed(clamp(1 - Math.floor(Math.log10(spacing)), 0, 12))
      .replace(/(\.\d*?)0+$/, '$1')
      .replace(/\.$/, '')
  const path = useMemo(() => {
    let d = '',
      prev = NaN
    for (let i = 0; i <= w; i++) {
      const y = ((t - fn(l + (i * dx) / w).v) * h) / dy
      if (Number.isFinite(y) && Math.abs(y) < h * 6)
        d += (Math.abs(prev - y) < h * 1.2 ? 'L' : 'M') + i + ' ' + y.toFixed(2)
      prev = y
    }
    return d
  }, [w, h, t, l, dx, dy, fn])
  function scale(factor: number) {
    if (dx * factor < (base.r - base.l) * 1e-8 || dx * factor > (base.r - base.l) * 1e5) return
    const mx = (l + r) / 2,
      my = (t + b) / 2
    setFollow(false)
    setView({
      l: mx - (dx * factor) / 2,
      r: mx + (dx * factor) / 2,
      t: my + (dy * factor) / 2,
      b: my - (dy * factor) / 2,
    })
  }
  function move(e: PointerEvent) {
    if (drag.current) {
      const { x, y, box: k } = drag.current,
        ox = ((x - e.clientX) * dx) / w,
        oy = ((e.clientY - y) * dy) / h
      setFollow(false)
      setView({ l: k.l + ox, r: k.r + ox, t: k.t + oy, b: k.b + oy })
    } else if (e.pointerType === 'mouse')
      setHover(l + ((e.clientX - e.currentTarget.getBoundingClientRect().left) * dx) / w)
  }
  const kind = roots.indexOf(p.method)
  const canPick = !!pickGuess && (kind === 0 || kind === 4)
  const aiming = canPick && picking
  function pick(v: number) {
    if (!aiming || !Number.isFinite(fn(v).v)) return
    setPicking(false)
    setHover(null)
    pickGuess?.(+v.toPrecision(7))
  }
  const { x: guess, y, slope, a, b: other } = step,
    next = step.values[0]
  const x = guess!,
    px = X(x),
    py = Y(y!),
    nx = X(next),
    ax = Y(0),
    ay = X(0)
  const fixed = kind === 4 && !step.initialRoot,
    bisect = kind === 1 && !step.initialRoot
  const helper = ['Tangent', 'Bracket', 'Secant line', 'Secant line', 'Update'][kind]
  const hy = hover === null ? NaN : fn(hover).v
  const symbol = step.initialRoot
    ? xsub(x === other ? 1 : 0)
    : bisect
      ? 'm'
      : kind === 2
        ? 'c'
        : xsub(index + (kind === 3 ? 2 : 1))
  const estimate = symbol + ' ≈ ' + fmt(next)
  const tagWidth = estimate.length * 7.8 + 18
  const tagLeft = nx > tagWidth + 25 ? nx - tagWidth - 17 : nx + 17
  const xText = clamp(ax + 21, 18, h - 8),
    yText = clamp(ay - 12, dy < 0.1 ? 85 : 38, w - 10)
  const lines = (vals: number[], vertical: boolean) =>
    vals.map((v) =>
      vertical ? (
        <line key={v} x1={X(v)} x2={X(v)} y2={h} />
      ) : (
        <line key={v} y1={Y(v)} y2={Y(v)} x2={w} />
      ),
    )
  return (
    <>
      <header className="graphhead">
        <div className="legend">
          <span>
            <b />
            <i>f(x)</i>
          </span>
          {!step.initialRoot && (
            <span>
              <b />
              {helper}
            </span>
          )}
          <span className="point-key">
            <b />
            Estimate
          </span>
        </div>
        <div className="row graph-tools">
          {canPick && (
            <button
              className="focus-step pick-start"
              aria-pressed={aiming}
              aria-label="Pick starting point"
              title="Pick starting point"
              onClick={() => {
                setPicking(!aiming)
                setHover(null)
                if (!aiming) el.current?.querySelector('svg')?.focus({ preventScroll: true })
              }}
            >
              <Icon name="pick" size={16} />
              <span>Pick guess</span>
            </button>
          )}
          {focused && (
            <button
              type="button"
              className="focus-step"
              title="Follow the current step"
              aria-pressed={follow}
              aria-label="Focus step"
              onClick={() => {
                setView(null)
                setFollow(!follow)
                setHover(null)
              }}
            >
              <Icon name="target" size={17} />
              <span>Focus step</span>
            </button>
          )}
          <Tool
            icon={full ? 'shrink' : 'expand'}
            label={full ? 'Exit full screen' : 'Expand graph'}
            action={toggle}
          />
        </div>
      </header>
      <div ref={el} className={aiming ? 'plot picking' : 'plot'}>
        {aiming && (
          <div className="hint" role="status">
            Tap a new x₀ or use ← → and Enter
          </div>
        )}
        <svg
          width="100%"
          height="100%"
          viewBox={'0 0 ' + w + ' ' + h}
          role="img"
          tabIndex={0}
          onKeyDown={(e) => {
            const mx = Number(e.key === 'ArrowRight') - Number(e.key === 'ArrowLeft')
            const my = Number(e.key === 'ArrowUp') - Number(e.key === 'ArrowDown')
            if (aiming) {
              if (e.key === 'Escape') {
                e.stopPropagation()
                setPicking(false)
                setHover(null)
              }
              if (e.key === 'Enter') pick(hover ?? x)
              if (mx) {
                e.preventDefault()
                setHover(clamp((hover ?? x) + (mx * xt.step) / (e.shiftKey ? 1 : 10), l, r))
              }
              return
            }
            if (!mx && !my) return
            e.preventDefault()
            setHover(null)
            setFollow(false)
            setView({
              l: l + (mx * dx) / 8,
              r: r + (mx * dx) / 8,
              b: b + (my * dy) / 8,
              t: t + (my * dy) / 8,
            })
          }}
          aria-label={'Graph of ' + p.equation + '. ' + step.action + '. New estimate ' + fmt(next)}
          onPointerDown={(e) => {
            if (aiming) return
            e.currentTarget.setPointerCapture(e.pointerId)
            drag.current = { x: e.clientX, y: e.clientY, box }
            setHover(null)
          }}
          onPointerMove={move}
          onPointerUp={(e) => {
            drag.current = null
            if (aiming && e.button === 0)
              pick(l + ((e.clientX - e.currentTarget.getBoundingClientRect().left) * dx) / w)
          }}
          onPointerCancel={() => (drag.current = null)}
          onPointerLeave={() => setHover(null)}
        >
          <defs>
            <pattern
              id="minor"
              width={(xt.step * w) / (dx * 4)}
              height={(yt.step * h) / (dy * 4)}
              x={ay}
              y={ax}
              patternUnits="userSpaceOnUse"
            >
              <path d={'M0 ' + h + 'V0H' + w} stroke="var(--grid)" strokeWidth="1.1" fill="none" />
            </pattern>
          </defs>
          <rect width={w} height={h} fill="url(#minor)" />
          <g stroke="var(--line)">
            {lines(xt.vals, true)}
            {lines(yt.vals, false)}
          </g>
          <g stroke="var(--axis)" strokeWidth="1.35">
            <path
              d={'M0 ' + ax + 'H' + (w - 6) + 'l-6 -4m6 4 -6 4M' + ay + ' ' + h + 'V6l-4 6m4 -6 4 6'}
              fill="none"
            />
          </g>
          <g className="ticks" textAnchor="middle">
            {xt.vals.map((n) =>
              n !== 0 && X(n) > (dx < 0.02 ? 52 : 16) && X(n) < w - (dx < 0.02 ? 52 : 28) ? (
                <text key={n} x={X(n)} y={xText}>
                  {tickText(n, xt.step)}
                </text>
              ) : null,
            )}
            {yt.vals.map((n) =>
              Y(n) > 17 && Y(n) < h - 8 && (n !== 0 || (ay > 0 && ay < w)) ? (
                <text textAnchor="end" key={n} x={yText} y={Y(n) + (n === 0 ? 20 : 4)}>
                  {tickText(n, yt.step)}
                </text>
              ) : null,
            )}
            {ay > 0 && ay < w && (
              <text className="axisletter" x={ay + 15} y={19}>
                y
              </text>
            )}
            {ax > 0 && ax < h && (
              <text className="axisletter" x={w - 17} y={ax - 11}>
                x
              </text>
            )}
          </g>
          {bisect && a != null && other != null && (
            <rect x={X(a)} width={X(other) - X(a)} height={h} fill="var(--orange)" opacity=".09" />
          )}
          <path
            d={path}
            stroke="var(--blue)"
            strokeWidth="3.3"
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <g stroke="var(--orange)" strokeWidth="2.2" strokeDasharray="7 5" fill="none">
            {slope != null && (
              <path d={'M0 ' + Y(y! + slope * (l - x)) + 'L' + w + ' ' + Y(y! + slope * (r - x))} />
            )}
            {bisect && [a, other, next].map((v, k) => <path key={k} d={'M' + X(v!) + ' 0V' + h} />)}
            {fixed && <path d={'M' + px + ' ' + py + 'H' + nx + 'V' + ax} />}
          </g>
          {a != null && (
            <circle
              cx={X(a)}
              cy={Y(fn(a).v)}
              r="5"
              fill="var(--orange)"
              stroke="var(--panel)"
              strokeWidth="2"
            />
          )}
          <path
            d={'M' + px + ' ' + py + 'V' + ax}
            stroke="var(--blue)"
            strokeWidth="1.7"
            strokeDasharray="4 4"
            opacity=".65"
          />
          <circle cx={px} cy={py} r="6.3" fill="var(--blue)" stroke="var(--panel)" strokeWidth="2.2" />
          <circle
            key={index}
            className="estimate-ring"
            cx={nx}
            cy={ax}
            r="11"
            fill="var(--green)"
            opacity=".14"
          />
          <circle cx={nx} cy={ax} r="6" fill="var(--green)" stroke="var(--panel)" strokeWidth="2.1" />
          <g className="labels">
            {(Math.abs(px - nx) > 28 || Math.abs(py - ax) > 40) && (
              <text textAnchor="end" x={px - 13} y={py - 5} fill="var(--blue)">
                {bisect || kind === 2 ? 'b' : xsub(index + (kind === 3 ? 1 : 0))}
              </text>
            )}
          </g>
          {nx >= 0 && nx <= w && ax > 0 && ax < h && (
            <g
              transform={
                'translate(' +
                clamp(tagLeft, 4, w - tagWidth - 4) +
                ',' +
                clamp(ax - 48, 4, h - 32) +
                ')'
              }
            >
              <rect
                width={tagWidth}
                height="28"
                rx="6"
                fill="var(--tint)"
                stroke="var(--green)"
                strokeOpacity=".4"
              />
              <text
                x={tagWidth / 2}
                y="18.5"
                textAnchor="middle"
                fontFamily="Jet, monospace"
                fontSize="12"
                fontWeight="600"
                fill="var(--success)"
              >
                {estimate}
              </text>
            </g>
          )}
          {hover !== null && ((Number.isFinite(hy) && Y(hy) > 0 && Y(hy) < h) || aiming) && (
            <g>
              <line x1={X(hover)} x2={X(hover)} y2={h} stroke="var(--dim)" strokeDasharray="3 4" />
              {Number.isFinite(hy) && (
                <circle cx={X(hover)} cy={Y(hy)} r={aiming ? 7 : 4} fill="var(--blue)" />
              )}
              <g
                transform={
                  'translate(' +
                  clamp(X(hover) - 76, 4, w - 156) +
                  ',' +
                  clamp(Number.isFinite(hy) ? Y(hy) - 42 : h / 2, aiming ? 46 : 6, h - 36) +
                  ')'
                }
              >
                <rect width="152" height="30" rx="6" fill="var(--ink)" />
                <text x="76" y="20" fill="var(--panel)" textAnchor="middle" fontSize="12">
                  {aiming
                    ? Number.isFinite(hy)
                      ? 'x₀ = ' + fmt(hover, 6)
                      : 'Outside domain'
                    : fmt(hover, 4) + ', ' + fmt(hy, 4)}
                </text>
              </g>
            </g>
          )}
        </svg>
        <div className="zoombar">
          <Tool label="Zoom in" icon="plus" action={() => scale(0.72)} />
          <Tool label="Zoom out" icon="minus" action={() => scale(1 / 0.72)} />
          <Tool
            label="Reset view"
            icon="fit"
            action={() => {
              setFollow(false)
              setView(null)
            }}
          />
        </div>
      </div>
      <Calculation key={index} step={step} symbol={symbol} kind={kind} />
    </>
  )
}
export function MatrixView({ step, full, toggle }: { step: Step; full: boolean; toggle: () => void }) {
  function draw(rows: number[][], split = false) {
    return (
      <table className="matrix">
        <tbody>
          {rows.map((r, i) => (
            <tr key={i} className={i === step.row ? 'selected' : ''}>
              {r.map((v, j) => (
                <td key={j} className={split && j === r.length - 1 ? 'rhs' : ''}>
                  {fmt(v, 5)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    )
  }
  return (
    <>
      <header className="graphhead">
        <h2>Matrix steps</h2>
        <Tool
          label={full ? 'Exit full screen' : 'Expand matrix'}
          icon={full ? 'shrink' : 'expand'}
          action={toggle}
        />
      </header>
      <div className="matrixview">
        <div>
          {step.lower && (
            <>
              <p>Lower factor L</p>
              {draw(step.lower)}
            </>
          )}
          <p>{step.lower ? 'Upper factor and transformed column' : 'Augmented matrix'}</p>
          {draw(step.matrix!, true)}
          <h3>{step.action}</h3>
          <code>{step.detail}</code>
        </div>
      </div>
    </>
  )
}
