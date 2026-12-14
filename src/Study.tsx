import { useState, useMemo, useEffect, useRef, useLayoutEffect } from 'react'
import { roots, systems, example, solve, fmt, type Problem } from './solver.ts'
import { methods, cases } from './content.ts'
import { Icon, Formula, Tool } from './ui.tsx'
import { Guide } from './Results.tsx'
import { Graph, MatrixView } from './Graph.tsx'
import { CaseDiagram } from './CaseDiagram.tsx'
type Run = { run: (v: Problem) => void }
type Props = Run & { p: Problem; covered?: boolean }
function demo(p: Problem, name: string) {
  const different = roots.includes(p.method) !== roots.includes(name)
  const q = { ...(different ? example : p), method: name }
  const attempt = solve(q)
  if (attempt.ok) return { q, r: attempt, issue: '' }
  const sample = { ...example, method: name }
  return { q: sample, r: solve(sample), issue: attempt.message }
}
export function Learn({ p, run, covered }: Props) {
  const [name, change] = useState(p.method)
  const [index, seek] = useState(0),
    [full, expand] = useState(false)
  const { q, r, issue } = useMemo(() => demo(p, name), [p, name])
  const [playing, play] = useState(false)
  const last = r.steps.length - 1
  function jump(step: number) {
    play(false)
    seek(step)
  }
  useEffect(() => {
    if (!playing || covered) return
    const id = setTimeout(() => {
      if (index + 1 >= last) jump(last)
      else seek(index + 1)
    }, 1450)
    return () => clearTimeout(id)
  }, [playing, covered, index, last])
  return (
    <div className="study">
      <aside className="panel choices">
        {methods.map((m, i) => (
          <div key={m}>
            {[0, 5].includes(i) && <h3>{i === 0 ? 'Root-finding' : 'Linear systems'}</h3>}
            <button
              aria-pressed={m === name}
              onClick={() => {
                change(m)
                jump(0)
              }}
            >
              {m}
              <Icon name="right" size={16} />
            </button>
          </div>
        ))}
      </aside>
      <article className="panel" key={name}>
        <Guide name={name} />
        <div className="lessonbody">
          <div className="between">
            <h3>Worked example</h3>
            {roots.includes(name) && <Formula text={q.equation} />}
          </div>
          {issue && (
            <p className="error">
              Showing a sample because the current problem could not be solved. {issue}
            </p>
          )}
          <div
            className={'panel viz lessonviz' + (full ? ' full' : '')}
            onKeyDown={(e) => {
              if (e.key === 'Escape') expand(false)
            }}
          >
            {roots.includes(name) ? (
              <Graph
                key={name}
                p={q}
                result={r}
                index={index}
                full={full}
                toggle={() => expand(!full)}
              />
            ) : (
              <MatrixView step={r.steps[index]} full={full} toggle={() => expand(!full)} />
            )}
            <div className="playback">
              <div className="row">
                <Tool
                  icon="prev"
                  label="Earlier example step"
                  action={() => jump(index - 1)}
                  disabled={!index}
                />
                <button
                  className="play"
                  aria-label={playing ? 'Pause example' : 'Play example'}
                  disabled={!last}
                  onClick={() => {
                    if (index === last) seek(0)
                    play(!playing)
                  }}
                >
                  <Icon name={playing ? 'pause' : 'play'} size={16} />
                </button>
                <Tool
                  icon="next"
                  label="Later example step"
                  action={() => jump(index + 1)}
                  disabled={index === last}
                />
              </div>
              <span>
                Step {index + 1} of {r.steps.length}
              </span>
              <input
                aria-label="Example step"
                type="range"
                value={index + 1}
                min="1"
                disabled={!last}
                max={r.steps.length}
                onChange={(e) => jump(+e.target.value - 1)}
                style={{ backgroundSize: (index * 100) / (r.steps.length - 1 || 1) + '% 100%' }}
              />
            </div>
          </div>
          <button className="primary" onClick={() => run(q)}>
            Try in solver <Icon name="arrow" />
          </button>
        </div>
      </article>
    </div>
  )
}
const colors = ['var(--blue)', 'var(--orange)', 'var(--green)', '#b75489', '#349cba']
const patterns = ['', '9 4', '4 4', '11 3 2 3', '2 3']
export function Compare({ p, run, covered }: Props) {
  const single = roots.includes(p.method),
    names = single ? roots : systems
  const [chosen, choose] = useState(() =>
    [...new Set([p.method, ...(single ? roots : [systems[3], systems[4], ...systems])])].slice(0, 3),
  )
  const rows = useMemo(
    () => chosen.map((name) => ({ name, r: solve({ ...p, method: name }) })),
    [p, chosen],
  )
  const max = Math.max(1, ...rows.map((v) => v.r.steps.length))
  const [cursor, seek] = useState<number | null>(null)
  const [playing, play] = useState(false)
  const step = cursor ?? max
  function jump(next: number | null) {
    play(false)
    seek(next)
  }
  useEffect(() => {
    if (!playing || covered) return
    const id = setTimeout(
      () => {
        if (step + 1 >= max) jump(null)
        else seek(step + 1)
      },
      Math.max(70, Math.min(700, 12000 / max)),
    )
    return () => clearTimeout(id)
  }, [playing, covered, step, max])
  const plot = useRef<HTMLDivElement>(null)
  const [width, resize] = useState(800)
  useLayoutEffect(() => {
    const observer = new ResizeObserver(([entry]) => resize(Math.max(245, entry.contentRect.width)))
    observer.observe(plot.current!)
    return () => observer.disconnect()
  }, [])
  const log = (v: number) => Math.log10(Math.max(1e-15, v))
  const data = rows.flatMap((v) => v.r.steps.map((s) => log(s.residual)))
  const high = Math.ceil(Math.max(0, ...data)),
    low = Math.floor(Math.min(log(p.tol > 0 ? p.tol : 1e-6), ...data, -2))
  const y = (v: number) => 25 + (215 * (high - v)) / (high - low)
  const x = (i: number) => 52 + ((width - 74) * i) / (max - 1 || 1)
  const labels = Math.min(Math.floor(width / 60), max, 10)
  const tolerance = log(p.tol)
  const [preview, setPreview] = useState<number | null>(null)
  function stepAt(event: React.PointerEvent<SVGSVGElement>) {
    const px = event.clientX - event.currentTarget.getBoundingClientRect().left
    return 1 + Math.round(Math.min(1, Math.max(0, (px - 52) / (width - 74))) * (max - 1))
  }
  return (
    <div className="compare panel">
      <header className="between">
        <h2>
          {single ? (
            <Formula text={p.equation} />
          ) : (
            p.matrix.length + ' × ' + p.matrix.length + ' linear system'
          )}
        </h2>
        <button className="link" onClick={() => run(p)}>
          Open in solver <Icon name="arrow" />
        </button>
      </header>
      <p>
        Choose two to four methods.{' '}
        {single
          ? 'The graph tracks the absolute residual after each iteration. Starting guesses and bounds come from Solve.'
          : 'The graph tracks the largest absolute residual. Direct methods count row operations and substitutions, while iterative methods count sweeps.'}
      </p>
      <div className="chips">
        {names.map((m, i) => (
          <button
            key={m}
            aria-pressed={chosen.includes(m)}
            disabled={
              (!chosen.includes(m) && chosen.length === 4) || (chosen.includes(m) && chosen.length === 2)
            }
            onClick={() => {
              jump(null)
              choose(chosen.includes(m) ? chosen.filter((x) => x !== m) : [...chosen, m])
            }}
          >
            {chosen.includes(m) ? (
              <svg width="22" height="12" aria-hidden="true">
                <path d="M0 6H22" stroke={colors[i]} strokeDasharray={patterns[i]} strokeWidth="3" />
              </svg>
            ) : (
              <Icon name="plus" size={16} />
            )}
            {m}
          </button>
        ))}
      </div>
      <div ref={plot}>
        <svg
          viewBox={'0 0 ' + width + ' 280'}
          className="comparison"
          role="img"
          aria-label="Log residual by step"
          onPointerDown={(e) => {
            if (e.button !== 0) return
            e.currentTarget.setPointerCapture(e.pointerId)
            setPreview(null)
            jump(stepAt(e))
          }}
          onPointerMove={(e) => {
            if (e.currentTarget.hasPointerCapture(e.pointerId)) jump(stepAt(e))
            else if (e.pointerType === 'mouse') setPreview(stepAt(e))
          }}
          onPointerLeave={() => setPreview(null)}
        >
          {Array.from({ length: Math.min(5, high - low) + 1 }, (_, i) => {
            const a = Math.round(low + (i * (high - low)) / Math.min(5, high - low))
            return (
              <g key={i}>
                <path d={'M52 ' + y(a) + 'H' + (width - 22)} stroke="var(--line)" />
                <text textAnchor="end" x="42" y={y(a) + 4}>
                  1e{a}
                </text>
              </g>
            )
          })}
          {Number.isFinite(tolerance) && tolerance >= low && tolerance <= high && (
            <path
              d={'M52 ' + y(tolerance) + 'H' + (width - 22)}
              stroke="var(--muted)"
              strokeDasharray="4 5"
            />
          )}
          {step < max && <path d={'M' + x(step - 1) + ' 20V245'} stroke="var(--axis)" />}
          {preview !== null && (
            <g pointerEvents="none">
              <path d={'M' + x(preview - 1) + ' 20V245'} stroke="var(--blue)" strokeDasharray="4 3" />
              <text y="14" fill="var(--blue)" x={Math.min(width - 65, x(preview - 1))}>
                Step {preview}
              </text>
            </g>
          )}
          {Array.from({ length: labels }, (_, i) => Math.round((i * (max - 1)) / (labels - 1 || 1))).map(
            (i) => (
              <text key={i} y="261" x={x(i)} textAnchor="middle">
                {i + 1}
              </text>
            ),
          )}
          {rows.map(({ name, r }) => (
            <g key={name} fill={colors[names.indexOf(name)]}>
              <polyline
                fill="none"
                stroke={colors[names.indexOf(name)]}
                strokeWidth="2.6"
                strokeDasharray={patterns[names.indexOf(name)]}
                points={r.steps
                  .slice(0, step)
                  .map((s, i) => x(i) + ',' + y(log(s.residual)))
                  .join(' ')}
              />
              {r.steps.slice(0, step).map((s, i) => (
                <circle
                  key={i}
                  cx={x(i)}
                  cy={y(log(s.residual))}
                  r={i === Math.min(step, r.steps.length) - 1 ? 5 : r.steps.length > 70 ? 1.5 : 3}
                >
                  <title>{name + ' · Step ' + (i + 1) + ' · ' + fmt(s.residual, 8)}</title>
                </circle>
              ))}
            </g>
          ))}
        </svg>
      </div>
      {max > 1 && (
        <div className="playback">
          <div className="row">
            <Tool
              icon="prev"
              label="Previous step"
              disabled={step === 1}
              action={() => jump(step - 1)}
            />
            <button
              className="play"
              aria-label={playing ? 'Pause comparison' : 'Play comparison'}
              onClick={() => {
                if (step === max) seek(1)
                play(!playing)
              }}
            >
              <Icon name={playing ? 'pause' : 'play'} size={16} />
            </button>
            <Tool icon="next" label="Next step" disabled={step === max} action={() => jump(step + 1)} />
          </div>
          <input
            type="range"
            min={1}
            max={max}
            value={step}
            aria-label="Comparison step"
            onChange={(e) => jump(+e.target.value)}
            style={{ backgroundSize: ((step - 1) * 100) / (max - 1) + '% 100%' }}
          />
          <span>
            Step <b>{step}</b> of {max}
          </span>
          <button className="link" onClick={() => jump(null)} disabled={step === max}>
            Final results
          </button>
        </div>
      )}
      <p>
        Click or drag on the chart to select a step. Lower points mean smaller residuals. The dashed
        horizontal line marks the tolerance ({fmt(p.tol)}). Values below 10⁻¹⁵ share the bottom scale.
      </p>
      <div className="scroll">
        <table className="steps">
          <thead>
            <tr>
              <th>Method</th>
              <th>Steps</th>
              <th>Residual</th>
              <th>{step === max ? 'Solution or issue' : 'Current estimate or issue'}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ name, r }) => {
              const count = Math.min(r.steps.length, step)
              const current = r.steps[count - 1]
              const complete = count === r.steps.length
              return (
                <tr key={name}>
                  <td>
                    <button className="link" onClick={() => run({ ...p, method: name })}>
                      {name}
                      <Icon name="arrow" size={15} />
                    </button>
                  </td>
                  <td data-label="Steps">{count}</td>
                  <td data-label="Residual">{current ? fmt(current.residual, 9) : '—'}</td>
                  <td data-label={complete ? (r.ok ? 'Solution' : 'Issue') : 'Estimate'}>
                    {complete && !r.ok ? (
                      r.message
                    ) : (
                      <>
                        {complete && <Icon name="success" size={15} />}
                        {current.values.map((v) => fmt(v)).join(', ')}
                      </>
                    )}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}
type Progress = { index: number; choice: number; answers: number[] }
export function Practice({
  run,
  progress,
  update,
}: Run & {
  progress: Progress
  update: (next: Progress) => void
}) {
  const { index: i, choice } = progress
  const answers = progress.answers ?? cases.map(() => -1)
  const correct = cases.filter((c, j) => answers[j] === c.key).length
  const item = cases[i]
  return (
    <div className="study">
      <aside className="panel choices">
        <h3>Case studies</h3>
        <div className="case-progress">
          <span>
            {correct} of {cases.length} correct
          </span>
          <progress value={correct} max={cases.length} aria-label="Correct quick checks" />
        </div>
        {cases.map((c, j) => (
          <button
            key={j}
            aria-pressed={i === j}
            onClick={() => i !== j && update({ index: j, choice: answers[j], answers })}
          >
            {c.title}
            <Icon name={answers[j] === c.key ? 'success' : 'right'} size={16} />
          </button>
        ))}
      </aside>
      <article className="panel guide practice" key={i}>
        <div className="case-intro">
          <div>
            <small>{item.area}</small>
            <h3>{item.title}</h3>
            <p>{item.description}</p>
          </div>
          <CaseDiagram index={i} />
        </div>
        <div className="formula">
          {roots.includes(item.p.method) ? (
            <Formula text={item.p.equation + ' = 0'} />
          ) : (
            item.p.matrix.map((row, k) => (
              <div key={k}>
                {row
                  .slice(0, -1)
                  .map((v, j) => (j && v >= 0 ? '+ ' : '') + fmt(v, 5) + 'x' + '₁₂₃'[j] + ' ')}
                = {row.at(-1)}
              </div>
            ))
          )}
        </div>
        <button className="primary" onClick={() => run(item.p)}>
          Solve with {item.p.method}
          <Icon name="arrow" />
        </button>
        <h4>Quick check</h4>
        <p>{item.question}</p>
        {item.answers.map((a, j) => (
          <button
            key={j}
            className="choice"
            aria-pressed={choice === j}
            onClick={() =>
              update({
                index: i,
                choice: j,
                answers: answers.map((a, k) => (k === i ? j : a)),
              })
            }
          >
            <b>{'ABC'[j]}</b>
            {a}
          </button>
        ))}
        {choice !== -1 && (
          <p role="status" className={choice === item.key ? 'feedback good' : 'feedback'}>
            <Icon name={choice === item.key ? 'success' : 'info'} />
            {choice === item.key ? 'Correct. ' + item.why : 'Try again. ' + item.why}
          </p>
        )}
      </article>
    </div>
  )
}
