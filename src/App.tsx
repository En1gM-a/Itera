import { useCallback, useEffect, useRef, useState, useMemo } from 'react'
import { motion, MotionConfig, useReducedMotion } from 'motion/react'
import { Blueprint, ModelLab } from './Blueprint.tsx'
import { Intro } from './Intro.tsx'
import { introDuration } from './intro.ts'
import { example, roots, systems, solve, fmt, type Problem } from './solver.ts'
import { cases, caseStudy, presets } from './content.ts'
import { Icon, Tool, Brand, Modal, Formula, type IconName } from './ui.tsx'
import { Graph, MatrixView } from './Graph.tsx'
import { Setup } from './Setup.tsx'
import { Guide, Summary, Details } from './Results.tsx'
import { Learn, Compare, Practice } from './Study.tsx'
const pages = ['Solve', 'Learn', 'Compare', 'CE Practice']
const navIcons: IconName[] = ['solve', 'book', 'compare', 'hat']
function stored<T>(key: string, fallback: T): T {
  try {
    return JSON.parse(localStorage.getItem('itera-' + key) ?? 'null') ?? fallback
  } catch {
    return fallback
  }
}
function save(key: string, value: unknown) {
  try {
    localStorage.setItem('itera-' + key, JSON.stringify(value))
  } catch {
    /* Storage is optional. */
  }
}
const route = () =>
  Math.max(
    0,
    pages.findIndex((s) => s.toLowerCase().replace(' ', '-') === location.hash.slice(1)),
  )
export default function App() {
  const [page, setPage] = useState(route)
  const [intro, setIntro] = useState(() => introDuration(location.hash, stored('seenDawn', false)))
  const finishIntro = useCallback(() => {
    save('seenDawn', true)
    setIntro(0)
    requestAnimationFrame(() => document.querySelector('main')?.focus({ preventScroll: true }))
  }, [])
  const [modal, setModal] = useState('')
  const covered = intro > 0 || !!modal
  const [dark, setDark] = useState(() => stored('dark', false))
  const reduce = useReducedMotion()
  const [still, setStill] = useState(() => stored('still', false))
  const paused = Boolean(reduce || still)
  const [model, setModel] = useState(0)
  const explore = useCallback((i: number) => {
    setModel(i)
    setModal('Engineering models')
    setPlaying(false)
  }, [])
  const [past, setPast] = useState<Problem[]>(() => stored('history', []))
  const [p, edit] = useState(example)
  const [submitted, setSubmitted] = useState(example)
  const [runId, setRunId] = useState(0)
  const [practice, setPractice] = useState({ index: 0, choice: -1, answers: cases.map(() => -1) })
  const [other, setOther] = useState({ ...example, method: systems[0] })
  const [index, seek] = useState(0),
    [playing, setPlaying] = useState(false),
    [speed, setSpeed] = useState(1)
  const [full, setFull] = useState(false)
  const panel = useRef<HTMLDivElement>(null)
  const r = useMemo(() => solve(submitted), [submitted])
  const n = r.steps.length
  const single = roots.includes(p.method)
  const study = caseStudy(p)
  const dirty = JSON.stringify(p) !== JSON.stringify(submitted)
  function go(i: number) {
    location.hash = pages[i].toLowerCase().replace(' ', '-')
    setPage(i)
    setModal('')
    setPlaying(false)
    window.scrollTo(0, 0)
  }
  useEffect(() => {
    const change = () => {
      setIntro(0)
      setPage(route())
      setPlaying(false)
      setModal('')
      setFull(false)
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', change)
    return () => window.removeEventListener('hashchange', change)
  }, [])
  useEffect(() => {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light'
    save('dark', dark)
  }, [dark])
  useEffect(() => {
    if (!playing || covered) return
    const timer = setTimeout(() => {
      if (index < n - 1) seek(index + 1)
      else setPlaying(false)
    }, 1250 / speed)
    return () => clearTimeout(timer)
  }, [playing, covered, index, n, speed])
  useEffect(() => {
    if (!full) return
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setFull(false)
    }
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', key)
    return () => {
      document.body.style.overflow = ''
      window.removeEventListener('keydown', key)
    }
  }, [full])
  function jump(i: number) {
    seek(i)
    setPlaying(false)
  }
  function run(v: Problem, record = true) {
    if (roots.includes(v.method) !== single) setOther(p)
    edit(v)
    setSubmitted(v)
    setRunId((k) => k + 1)
    jump(0)
    setModal('')
    if (page !== 0) go(0)
    const result = record && solve(v)
    if (full && (!result || !result.steps.length)) setFull(false)
    if (result && result.ok) {
      const list = [v, ...past.filter((h) => JSON.stringify(h) !== JSON.stringify(v))].slice(0, 12)
      save('history', list)
      setPast(list)
    }
    if (result && matchMedia('(max-width: 780px)').matches && result.steps.length)
      requestAnimationFrame(() => panel.current?.scrollIntoView({ block: 'start' }))
  }
  function switchType() {
    run(other, false)
  }
  const mode = (
    <div className="switch">
      <button aria-pressed={single} onClick={() => !single && switchType()}>
        <i className="math" aria-hidden="true">
          ƒ(x)
        </i>
        Single equation
      </button>
      <button aria-pressed={!single} onClick={() => single && switchType()}>
        <Icon name="matrix" size={17} />
        Linear system
      </button>
    </div>
  )
  const title = ['Solver workspace', 'Learn the methods', 'Compare methods', 'CE practice'][page]
  return (
    <MotionConfig reducedMotion={paused ? 'always' : 'user'}>
      {intro > 0 && (
        <Intro duration={intro} still={paused} onFinish={finishIntro} destination={pages[page]} />
      )}
      <div className="app" data-motion={paused ? 'still' : 'active'} inert={intro > 0}>
        <button className="skip" onClick={() => document.querySelector('main')?.focus()}>
          Skip to workspace
        </button>
        <div className="top">
          <div className="wrap navbar">
            <button aria-label="Itera home" onClick={() => go(0)}>
              <Brand />
              <span className="course">CE351</span>
            </button>
            <nav>
              {pages.map((name, i) => (
                <a
                  href={'#' + name.toLowerCase().replace(' ', '-')}
                  key={name}
                  aria-current={page === i ? 'page' : undefined}
                >
                  <Icon name={navIcons[i]} size={18} />
                  {name}
                  {page === i &&
                    (paused ? (
                      <span className="nav-mark" />
                    ) : (
                      <motion.span
                        className="nav-mark"
                        layoutId="page"
                        transition={{ type: 'spring', stiffness: 400, damping: 35 }}
                      />
                    ))}
                </a>
              ))}
            </nav>
            <div className="actions">
              <button aria-label="History" className="quiet" onClick={() => setModal('History')}>
                <Icon name="history" size={19} />
                <span>History</span>
              </button>
              <span />
              {!reduce && (
                <Tool
                  label={paused ? 'Resume motion' : 'Pause motion'}
                  icon={paused ? 'still' : 'breeze'}
                  action={() => {
                    setStill(!still)
                    save('still', !still)
                  }}
                  sz={20}
                />
              )}
              <Tool
                label={dark ? 'Light mode' : 'Dark mode'}
                icon={dark ? 'sun' : 'moon'}
                action={() => setDark(!dark)}
                sz={20}
              />
              <Tool icon="help" label="Help" action={() => setModal('Using Itera')} sz={20} />
            </div>
          </div>
        </div>
        <main className="wrap" tabIndex={-1}>
          <div className="pagetitle">
            <div className="title-copy">
              {page === 0 && study && (
                <button
                  className="link case-link"
                  onClick={() => {
                    const index = cases.indexOf(study)
                    if (practice.index !== index)
                      setPractice({ ...practice, index, choice: practice.answers[index] })
                    go(3)
                  }}
                >
                  <Icon name="hat" size={16} /> {study.title} <Icon name="right" size={14} />
                </button>
              )}
              <h1 key={title}>{title}</h1>
            </div>
            <button className="browse-models" aria-haspopup="dialog" onClick={() => explore(model)}>
              <Icon name="layers" size={17} /> Models
            </button>
            <Blueprint open={explore} paused={paused || covered || full} />
            {page === 0 && mode}
          </div>
          {page === 0 ? (
            <div className="lab">
              <div className="workspace">
                <Setup
                  p={p}
                  edit={(v) => {
                    edit(v)
                    setPlaying(false)
                  }}
                  run={run}
                  pause={() => setPlaying(false)}
                  examples={() => setModal('Examples')}
                  reset={() => run(single ? example : presets[6].p, false)}
                  guide={() => setModal('Method guide')}
                  error={!dirty && !r.ok ? r.message : ''}
                />
                <div ref={panel} className={'panel viz' + (full ? ' full' : '')} key={runId}>
                  {n > 0 ? (
                    <>
                      {single ? (
                        <Graph
                          p={submitted}
                          result={r}
                          index={index}
                          full={full}
                          toggle={() => setFull(!full)}
                          pickGuess={!dirty ? (x) => run({ ...p, x }) : undefined}
                        />
                      ) : (
                        <MatrixView step={r.steps[index]} full={full} toggle={() => setFull(!full)} />
                      )}
                      <div className="playback">
                        <div className="row">
                          <Tool
                            icon="prev"
                            label="Previous step"
                            disabled={index === 0}
                            action={() => jump(index - 1)}
                          />
                          <button
                            className="play"
                            disabled={n === 1}
                            aria-label={playing ? 'Pause' : 'Play steps'}
                            onClick={() => {
                              if (index === n - 1) seek(0)
                              setPlaying(!playing)
                            }}
                          >
                            <Icon name={playing ? 'pause' : 'play'} size={17} />
                          </button>
                          <Tool
                            icon="next"
                            label="Next step"
                            disabled={index === n - 1}
                            action={() => jump(index + 1)}
                          />
                        </div>
                        <input
                          type="range"
                          aria-label="Solution step"
                          min={1}
                          max={n}
                          disabled={n === 1}
                          value={index + 1}
                          onChange={(e) => jump(+e.target.value - 1)}
                          style={{
                            backgroundSize: (n === 1 ? 100 : (index * 100) / (n - 1)) + '% 100%',
                          }}
                        />
                        <span>
                          Step <b>{index + 1}</b> of {n}
                        </span>
                        <select
                          aria-label="Playback speed"
                          value={speed}
                          onChange={(e) => setSpeed(+e.target.value)}
                        >
                          {[0.5, 1, 1.5, 2].map((v) => (
                            <option key={v} value={v}>
                              {v}×
                            </option>
                          ))}
                        </select>
                      </div>
                    </>
                  ) : (
                    <div className="empty">
                      <Icon name="graph" size={48} />
                      <h2>Check the inputs</h2>
                      <p>{r.message}</p>
                    </div>
                  )}
                  {dirty && (
                    <div className="pending">
                      <Icon name="info" size={17} />
                      Inputs changed. Solve to update the results.
                    </div>
                  )}
                </div>
              </div>
              {!dirty && n > 0 && (
                <>
                  <Summary p={submitted} r={r} />
                  <Details p={submitted} r={r} index={index} jump={jump} />
                </>
              )}
            </div>
          ) : page === 1 ? (
            <Learn p={p} run={run} covered={covered} />
          ) : page === 2 ? (
            <Compare p={p} run={run} covered={covered} />
          ) : (
            <Practice run={run} progress={practice} update={setPractice} />
          )}
        </main>
        <footer className="wrap">
          <div className="course-title">
            <span>Itera &nbsp; / &nbsp; CE351</span>
            Numerical Solutions for Civil Engineering
          </div>
          <div className="credit">
            <Icon name="compass" size={19} />
            Created by <strong>Louis Miguel Falcon</strong>
          </div>
        </footer>
        {modal && (
          <Modal title={modal} close={() => setModal('')}>
            {modal === 'Engineering models' ? (
              <ModelLab index={model} open={explore} />
            ) : modal === 'Method guide' ? (
              <Guide name={p.method} />
            ) : modal === 'Using Itera' ? (
              <div className="guide">
                <h3>Explore the drawings</h3>
                <p>
                  Tap any structure around the page title to open the five models. Drag a drawing or move
                  its slider to see the calculation change. Use the wind icon to pause background motion.
                </p>
                <button className="link" onClick={() => explore(0)}>
                  Open engineering models <Icon name="arrow" />
                </button>
                <button
                  className="link"
                  onClick={() => {
                    setModal('')
                    window.scrollTo(0, 0)
                    setIntro(introDuration('', false))
                  }}
                >
                  Replay intro <Icon name="reset" size={16} />
                </button>
                <h3>Enter an equation</h3>
                <p>
                  Open <strong>Keypad</strong> and press AC to start fresh. Choose the fraction key,
                  enter the numerator, then tap below the bar or press → to enter the denominator. Press
                  → again to leave the fraction. Select Text to edit the underlying expression.
                </p>
                <p>
                  Use = to separate the two sides of an equation. Choose <strong>Use equation</strong> to
                  return to Parameters or <strong>Solve</strong> to run with the current settings.
                </p>
                <p>
                  Use x, powers (^), pi, e, sin, cos, tan, asin, acos, atan, abs, sqrt, cbrt, exp, ln,
                  log or log10. Angles use radians. Both log and ln use base e. Try{' '}
                  <code>2x + 1 = 5</code> or <code>x^2 - 4</code>.
                </p>
                <h3>Find a solution</h3>
                <p>
                  Choose a method and a starting point or interval. Each run finds one root. Change the
                  starting values to look for others. Tolerance limits the absolute residual. For nonzero
                  residuals Itera also checks the size of the local Newton correction. A small residual
                  alone does not guarantee an accurate x.
                </p>
                <h3>Read the graph</h3>
                <p>
                  The blue curve is the function. The orange guide shows the operation and the green
                  point marks the next estimate. Drag or focus the graph and use the arrow keys to pan.
                  Turn on Focus step to follow smaller changes as the estimates get closer. For
                  Newton-Raphson or fixed-point iteration, select Pick guess and tap the graph to run
                  from a new starting point. Use the slider or select a table row. The result below shows
                  the end of the run.
                </p>
                <h3>Enter a system</h3>
                <p>
                  Put one equation per row. Enter coefficients in variable order and constants after the
                  equals sign. Iterative methods start from zeros. Direct methods check the final
                  residual against your tolerance.
                </p>
              </div>
            ) : (
              <div className="options">
                {modal === 'History' ? (
                  <>
                    {!past.length ? (
                      <p>Run a successful calculation to save it here on this device.</p>
                    ) : (
                      past.map((v, i) => (
                        <button key={i} onClick={() => run(v)}>
                          <span>
                            {roots.includes(v.method) ? (
                              <Formula text={v.equation} />
                            ) : (
                              v.matrix.length + ' × ' + v.matrix.length + ' system'
                            )}
                            <small>
                              {v.method} ·{' '}
                              {solve(v)
                                .values.map((x) => fmt(x, 5))
                                .join(', ')}
                            </small>
                          </span>
                          <Icon name="right" />
                        </button>
                      ))
                    )}
                    {!!past.length && (
                      <button
                        className="link"
                        onClick={() => {
                          save('history', [])
                          setPast([])
                        }}
                      >
                        Clear history
                      </button>
                    )}
                  </>
                ) : (
                  presets
                    .filter(({ p: v }) => roots.includes(v.method) === single)
                    .map(({ title, p: v }) => (
                      <button key={title} onClick={() => run({ ...v, method: p.method }, false)}>
                        <span>
                          {title}
                          {single && (
                            <small>
                              <Formula text={v.equation} />
                            </small>
                          )}
                        </span>
                        <Icon name="right" />
                      </button>
                    ))
                )}
              </div>
            )}
          </Modal>
        )}
      </div>
    </MotionConfig>
  )
}
