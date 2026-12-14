import { useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import { Brand, Icon } from './ui.tsx'
import { DawnBridge } from './DawnBridge.tsx'
import { handoff, introClock } from './intro.ts'
import './intro.css'

type IntroProps = {
  duration: number
  still: boolean
  onFinish: () => void
  destination?: string
}

// Measure once, when leaving, so a phone can rotate during the sunrise.
function align(source: HTMLElement, target: string, widthRatio = 1) {
  const from = source.getBoundingClientRect()
  const to = document.querySelector(target)?.getBoundingClientRect()
  if (!to?.width || !from.width) return
  const x = to.left + to.width / 2 - from.left - from.width / 2
  const y = to.top + to.height / 2 - from.top - from.height / 2
  const scale = (to.width / from.width) * widthRatio
  source.style.setProperty('--landing', `translate(${x}px, ${y}px) scale(${scale})`)
}

export function Intro({ duration, still, onFinish, destination = 'Solve' }: IntroProps) {
  const logo = useRef<HTMLHeadingElement>(null)
  const scene = useRef<HTMLDivElement>(null)
  const clock = useRef<ReturnType<typeof introClock> | null>(null)
  const [paused, setPaused] = useState(false)
  const [hidden, setHidden] = useState(false)
  const [leaving, setLeaving] = useState(false)

  useLayoutEffect(() => {
    const timer = introClock(duration, () => setLeaving(true), onFinish)
    clock.current = timer
    const visibility = () => setHidden(document.hidden)
    const escape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') timer.skip()
    }
    visibility()
    document.addEventListener('visibilitychange', visibility)
    document.addEventListener('keydown', escape)
    return () => {
      timer.cancel()
      document.removeEventListener('visibilitychange', visibility)
      document.removeEventListener('keydown', escape)
    }
  }, [duration, onFinish])

  const stopped = hidden || (paused && !leaving)
  useLayoutEffect(() => {
    clock.current?.setRunning(!stopped)
  }, [stopped, duration, onFinish])

  useLayoutEffect(() => {
    if (!leaving || still) return
    align(logo.current!, '.navbar .brand')
    // Match the spacing of the two towers in the smaller header illustration.
    align(scene.current!, '.skyline .bridge', 0.78)
  }, [leaving, still])

  return (
    <section
      className="dawn-intro"
      aria-label="Welcome to Itera"
      data-short={duration < 5000}
      data-still={still}
      data-paused={stopped}
      data-leaving={leaving}
      style={{ '--view-time': duration - handoff + 'ms', '--handoff': handoff + 'ms' } as CSSProperties}
    >
      <div className="dawn-copy">
        <div className="dawn-course">CE351</div>
        <h1 ref={logo}>
          <Brand />
        </h1>
        <p>Numerical methods for civil engineering</p>
        <button className="primary" onClick={() => clock.current?.skip()}>
          {destination === 'Solve' ? 'Open solver' : 'Back to ' + destination}
          <Icon name="arrow" size={20} />
        </button>
      </div>
      <div className="dawn-art" ref={scene} aria-hidden="true">
        <DawnBridge />
      </div>
      <button
        className="dawn-pause"
        aria-label={paused ? 'Resume intro' : 'Pause intro'}
        title={paused ? 'Resume intro' : 'Pause intro'}
        disabled={leaving}
        onClick={() => setPaused(!paused)}
      >
        <svg className="dawn-ring" viewBox="0 0 44 44" aria-hidden="true">
          <circle cx="22" cy="22" r="20" />
          <circle cx="22" cy="22" r="20" pathLength="1" />
        </svg>
        <Icon name={paused ? 'play' : 'pause'} size={16} />
      </button>
    </section>
  )
}
