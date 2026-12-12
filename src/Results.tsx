import { useState, useLayoutEffect, useRef } from 'react'
import { fmt, roots, systems, type Result, type Problem } from './solver.ts'
import { parse, degree } from './expression.ts'
import { caseStudy, lesson } from './content.ts'
import { Icon, Tool, type IconName } from './ui.tsx'
export function Guide({ name }: { name: string }) {
  const [group, description, formula, works, warning] = lesson(name)
  return (
    <div className="guide">
      <small>{group}</small>
      <h3>{name}</h3>
      <p>{description}</p>
      <div className="formula">{formula}</div>
      <h4>When to use it</h4>
      <p>{works}</p>
      <h4>What to watch for</h4>
      <p>{warning}</p>
    </div>
  )
}
export function Summary({ p, r }: { p: Problem; r: Result }) {
  const [copied, setCopied] = useState('')
  const study = caseStudy(p)
  const units = study?.unit ? ' ' + study.unit : ''
  const single = roots.includes(p.method),
    direct = systems.slice(0, 3).includes(p.method)
  const data = r.steps.map((s) => Math.log10(Math.max(s.residual, 1e-15))),
    max = Math.max(...data),
    min = Math.min(...data)
  const points = data
    .map(
      (v, i) => (i * 88) / (data.length - 1 || 1) + 3 + ',' + (4 + (25 * (max - v)) / (max - min || 1)),
    )
    .join(' ')
  async function copy() {
    try {
      await navigator.clipboard.writeText(r.values.join(', '))
      setCopied('Copied')
    } catch {
      setCopied('Select the number to copy')
    }
    setTimeout(() => setCopied(''), 1700)
  }
  return (
    <section className="panel summary" aria-live="polite">
      <div>
        <span>{!r.ok ? 'Last estimate' : study?.quantity ?? (single ? 'Approximate root' : 'Solution vector')}</span>
        <strong className="answer">
          {single ? (
            <>
              <i>x</i> ≈ {fmt(r.values[0])}{units}
            </>
          ) : (
            r.values.map((v, j) => (
              <span key={j}>
                x{'₁₂₃₄₅₆'[j]} ≈ {fmt(v)}{units}
              </span>
            ))
          )}
          <Tool icon={copied ? 'check' : 'copy'} label="Copy result" action={copy} sz={16} />
          {copied && <small>{copied}</small>}
        </strong>
      </div>
      <div>
        <span>{direct ? 'Steps' : 'Iterations'}</span>
        <strong>{r.steps[0]?.initialRoot ? 0 : r.steps.length}</strong>
      </div>
      <div>
        <span>{single ? 'Residual |f(x)|' : 'Max residual'}</span>
        <strong>{fmt(r.residual, 9)}</strong>
      </div>
      <div>
        <span>Status</span>
        <strong className={r.ok ? 'status' : 'status warning'}>
          <Icon name={r.ok ? 'success' : 'info'} size={16} />
          {r.ok ? (single || !direct ? 'Converged' : 'Solved') : 'Stopped'}
        </strong>
      </div>
      {data.length > 1 && (
        <svg viewBox="0 0 94 35" width="98" aria-label="Log residual by step" style={{ color: r.ok ? 'var(--green)' : 'var(--orange)' }}>
          <defs>
            <linearGradient id="area" x1="0" y1="0" x2="0" y2="1">
              <stop stopColor="currentColor" stopOpacity=".18" />
              <stop offset="1" stopColor="currentColor" stopOpacity="0" />
            </linearGradient>
          </defs>
          <path d={'M3 35 L' + points + ' V35Z'} fill="url(#area)" />
          <polyline
            points={points}
            stroke="currentColor"
            strokeWidth="2"
            fill="none"
            strokeLinejoin="round"
          />
          {data.length < 10 &&
            points
              .split(' ')
              .map((v, i) => (
                <circle key={i} cx={v.split(',')[0]} cy={v.split(',')[1]} r="2.5" fill="currentColor" />
              ))}
        </svg>
      )}
    </section>
  )
}
export function Details({
  p,
  r,
  index,
  jump,
}: {
  p: Problem
  r: Result
  index: number
  jump: (i: number) => void
}) {
  const [tab, setTab] = useState(0)
  const table = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const box = table.current
    const row = box?.querySelector('tr.selected')
    if (!box || !row) return
    const { top, bottom } = box.getBoundingClientRect()
    const bounds = row.getBoundingClientRect()
    const start = top + (box.querySelector('thead')?.clientHeight ?? 0)
    // Scroll the table only. Playback should never move the graph out of view.
    if (bounds.bottom > bottom) box.scrollTop += bounds.bottom - bottom
    else if (bounds.top < start) box.scrollTop -= start - bounds.top
  }, [index, tab, r])
  const single = roots.includes(p.method),
    idx = roots.indexOf(p.method),
    bracket = [1, 2, 3].includes(idx)
  const [a, b] = idx === 3 ? ['xₙ₋₁', 'xₙ'] : ['a', 'b']
  const headers = single
    ? [
        'Step',
        ...(bracket ? [a, b] : ['xₙ']),
        ...(bracket ? [] : ['f(xₙ)']),
        ...(idx === 0 ? ['f′(xₙ)'] : []),
        'New estimate',
        '|f(estimate)|',
      ]
    : ['Step', ...p.matrix.map((_, j) => 'x' + '₁₂₃₄₅₆'[j]), 'Max residual']
  const values = r.steps.map((s, i) =>
    single
      ? [
          i + 1,
          ...(bracket ? [s.a, s.b] : [s.x, s.y]),
          ...(idx === 0 ? [s.slope] : []),
          ...s.values,
          s.residual,
        ]
      : [i + 1, ...s.values, s.residual],
  )
  const s = r.steps[index]
  function download() {
    const csv = [headers, ...values].map((row) => row.join(',')).join('\n')
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }))
    a.download = 'Itera-' + p.method + '.csv'
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 1000)
  }
  return (
    <section className="panel detail">
      <div className="between detailnav">
        <div>
          {['Iteration table', 'Step by step', 'Method guide'].map((title, i) => (
            <button key={title} aria-pressed={tab === i} onClick={() => setTab(i)}>
              <Icon name={(['table', 'list', 'book'] as IconName[])[i]} size={17} />
              {title}
            </button>
          ))}
        </div>
        <button onClick={download} className="quiet" title="Export CSV" aria-label="Export CSV">
          <Icon name="download" size={16} />
          <span>Export CSV</span>
        </button>
      </div>
      {tab === 0 ? (
        <div className="scroll" ref={table}>
          <table className="steps">
            <thead>
              <tr>
                {headers.map((name) => (
                  <th key={name}>{name}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {values.map((row, i) => (
                <tr key={i} onClick={() => jump(i)} className={index === i ? 'selected' : ''}>
                  {row.map((v, j) => (
                    <td key={j}>
                      {j === 0 ? (
                        <button aria-current={index === i ? 'step' : undefined} aria-label={'Show step ' + (i + 1)}>{v}</button>
                      ) : (
                        fmt(v ?? NaN, 8)
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : tab === 1 ? (
        <div className="guide">
          <div className="between">
            <small>
              Step {index + 1} of {r.steps.length}
            </small>
            <div className="row">
              <Tool icon="prev" label="Earlier step" disabled={!index} action={() => jump(index - 1)} />
              <Tool
                icon="next"
                label="Later step"
                disabled={index === r.steps.length - 1}
                action={() => jump(index + 1)}
              />
            </div>
          </div>
          <h3>{s.action}</h3>
          {single && (
            <p>
              {degree(parse(p.equation)) === 1 ? 'Linear' : 'Nonlinear'} equation · {p.method}
            </p>
          )}
          <p>{lesson(p.method)[1]}</p>
          <div className="formula">{lesson(p.method)[2]}</div>
          <code>{s.detail}</code>
          <p>
            The {single ? 'absolute function value' : 'largest absolute equation imbalance'} is{' '}
            <b>{fmt(s.residual, 10)}</b>.{' '}
            {index === r.steps.length - 1 ? r.message : 'Continue to the next step.'}
          </p>
        </div>
      ) : (
        <Guide name={p.method} />
      )}
    </section>
  )
}
