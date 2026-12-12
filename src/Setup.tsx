import { useMemo, useRef, useState } from 'react'
import { roots, systems, type Problem } from './solver.ts'
import { degree, parse } from './expression.ts'
import { Tool, Icon, Formula } from './ui.tsx'
import { FractionKey, ScientificKeypad, readDraft } from './ScientificKeypad.tsx'
import { pressKey, type Draft } from './keypad.ts'
export function Setup({
  p,
  edit,
  run,
  pause,
  reset,
  examples,
  guide,
  error,
}: {
  p: Problem
  edit: (p: Problem) => void
  run: (p: Problem) => void
  pause: () => void
  reset: () => void
  examples: () => void
  guide: () => void
  error: string
}) {
  const input = useRef<HTMLInputElement>(null)
  const iteration = useRef<HTMLInputElement>(null)
  const [keypad, show] = useState<{ field: 'g' | 'equation'; initial: Draft } | null>(null)
  const idx = roots.indexOf(p.method),
    linear = idx < 0,
    n = p.matrix.length
  const direct = linear && systems.indexOf(p.method) < 3
  const kind = useMemo(() => {
    try {
      const order = degree(parse(p.equation))
      return order === 1 ? 'Linear' : order === 0 ? 'Constant' : 'Nonlinear'
    } catch {
      return ''
    }
  }, [p.equation])
  const update = (v: Partial<Problem>) => edit({ ...p, ...v })
  function open(field: 'equation' | 'g', fraction = false) {
    pause()
    const draft = readDraft((field === 'equation' ? input : iteration).current!)
    const initial = fraction ? pressKey(draft, 'a/b') : draft
    show({ field, initial: initial.text.length > 200 ? draft : initial })
  }
  function insert(key: string) {
    const el = input.current!
    const next = pressKey(readDraft(el), key)
    if (next.text.length > 200) return open('equation')
    update({ equation: next.text })
    requestAnimationFrame(() => {
      el.focus()
      el.setSelectionRange(next.start, next.end)
    })
  }
  function resize(d: number) {
    update({
      matrix: Array.from({ length: d }, (_, i) =>
        Array.from({ length: d + 1 }, (_, j) =>
          j === d ? (p.matrix[i]?.[n] ?? 0) : j >= n || i >= n ? +(i === j) : p.matrix[i][j],
        ),
      ),
    })
  }
  function num(key: 'a' | 'b' | 'x' | 'tol' | 'limit', label: string) {
    return (
      <label>
        {label}
        <input
          type="number"
          step={key === 'limit' ? 1 : 'any'}
          value={Number.isNaN(p[key]) ? '' : p[key]}
          onChange={(e) => update({ [key]: e.target.valueAsNumber })}
        />
      </label>
    )
  }
  return (
    <>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          run(p)
        }}
        className="panel setup"
      >
        <header>
          <h2>
            <Icon name="sliders" size={19} />
            Parameters
          </h2>
          <button type="button" className="quiet" onClick={reset}>
            <Icon name="reset" size={15} />
            Reset
          </button>
        </header>
        <div className="inputs">
          <div>
            <div className="between fieldtitle">
              <div className="row">
                <label htmlFor={linear ? 'size' : 'equation'}>
                  {linear ? 'System size' : 'Equation'}
                </label>
                {!linear && kind && <span className="equation-kind">{kind}</span>}
              </div>
              <button type="button" className="link" onClick={examples}>
                Examples <Icon name="down" size={15} />
              </button>
            </div>
            {linear ? (
              <>
                <div className="select">
                  <select id="size" value={n} onChange={(e) => resize(+e.target.value)}>
                    {[2, 3, 4, 5, 6].map((s) => (
                      <option key={s} value={s}>
                        {s} × {s}
                      </option>
                    ))}
                  </select>
                  <Icon name="down" />
                </div>
                <div
                  className="matrixedit"
                  style={{
                    gridTemplateColumns: 'repeat(' + n + ', minmax(28px, 1fr)) 8px minmax(28px,1fr)',
                  }}
                >
                  {p.matrix.map((row, i) =>
                    row.map((val, j) => (
                      <div key={i + '-' + j} style={{ display: 'contents' }}>
                        {j === n && <span>=</span>}
                        <input
                          type="number"
                          step="any"
                          aria-label={
                            'Row ' + (i + 1) + (j === n ? ' right side' : ' column ' + (j + 1))
                          }
                          value={isNaN(val) ? '' : val}
                          onChange={(e) =>
                            update({
                              matrix: p.matrix.map((r, k) =>
                                k === i ? r.map((v, l) => (j === l ? e.target.valueAsNumber : v)) : r,
                              ),
                            })
                          }
                        />
                      </div>
                    )),
                  )}
                </div>
              </>
            ) : (
              <>
                <div className="equation">
                  {!p.equation.includes('=') && (
                    <span className="math">
                      <i>f</i>(<i>x</i>) =
                    </span>
                  )}
                  <div className="overlay">
                    <input
                      id="equation"
                      maxLength={200}
                      ref={input}
                      autoComplete="off"
                      spellCheck={false}
                      placeholder="Enter a function"
                      value={p.equation}
                      onChange={(e) => update({ equation: e.target.value })}
                    />
                    {p.equation && <Formula text={p.equation} />}
                  </div>
                </div>
                <div className="keys shortcuts">
                  <button
                    type="button"
                    title="Insert fraction"
                    aria-label="Insert fraction"
                    aria-haspopup="dialog"
                    onClick={() => open('equation', true)}
                  >
                    <FractionKey />
                  </button>
                  {['x²', 'xⁿ', '√', 'π'].map((key) => (
                    <button
                      key={key}
                      type="button"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => insert(key)}
                    >
                      {key}
                    </button>
                  ))}
                  <button
                    className="open-keypad"
                    type="button"
                    aria-haspopup="dialog"
                    title="Scientific keypad"
                    onClick={() => open('equation')}
                  >
                    <Icon name="keyboard" size={17} />
                    Keypad
                  </button>
                </div>
              </>
            )}
          </div>
          <div>
            <div className="fieldtitle">
              <label htmlFor="method">Method</label>
              <Tool label="About this method" icon="info" sz={15} action={guide} />
            </div>
            <div className="select">
              <select id="method" value={p.method} onChange={(e) => update({ method: e.target.value })}>
                {(linear ? systems : roots).map((name) => (
                  <option key={name}>{name}</option>
                ))}
              </select>
              <Icon name="down" />
            </div>
          </div>
          {idx === 4 && (
            <div>
              <div className="between fieldtitle">
                <label htmlFor="iteration">Iteration function g(x)</label>
                <button
                  type="button"
                  className="link"
                  onClick={() => open('g')}
                  aria-haspopup="dialog"
                  aria-label="Keypad for g(x)"
                >
                  <Icon name="keyboard" size={17} /> Keypad
                </button>
              </div>
              <div className="equation">
                <div className="overlay">
                  <input
                    ref={iteration}
                    id="iteration"
                    maxLength={200}
                    spellCheck={false}
                    value={p.g}
                    placeholder="Enter g(x)"
                    onChange={(e) => update({ g: e.target.value })}
                  />
                  {p.g && <Formula text={p.g} />}
                </div>
              </div>
            </div>
          )}
          <div className="pairs">
            {linear ? null : idx === 0 || idx === 4 ? (
              num('x', 'Initial guess (x₀)')
            ) : (
              <>
                {num('a', idx === 3 ? 'First guess (x₀)' : 'Lower bound (a)')}
                {num('b', idx === 3 ? 'Second guess (x₁)' : 'Upper bound (b)')}
              </>
            )}
            {num('tol', 'Tolerance')}
            {!direct && idx !== 0 && idx !== 4 && num('limit', 'Max iterations')}
          </div>
          {(idx === 0 || idx === 4) && (
            <details className="more">
              <summary>
                Advanced settings <Icon name="down" size={16} />
              </summary>
              {num('limit', 'Max iterations')}
            </details>
          )}
          {error && (
            <div role="alert" className="error">
              {error}
            </div>
          )}
          <button className="primary run" type="submit">
            Solve {linear ? 'system' : 'equation'}
            <Icon name="arrow" size={19} />
          </button>
        </div>
      </form>
      {keypad && (
        <ScientificKeypad
          initial={keypad.initial}
          iteration={keypad.field === 'g'}
          close={() => show(null)}
          apply={(draft, solve) => {
            const next = { ...p, [keypad.field]: draft.text }
            show(null)
            if (solve) run(next)
            else {
              edit(next)
              const field = keypad.field === 'equation' ? input : iteration
              requestAnimationFrame(() => field.current?.setSelectionRange(draft.start, draft.end))
            }
          }}
        />
      )}
    </>
  )
}
