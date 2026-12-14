import { useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import { animateMini, type AnimationPlaybackControls } from 'motion/react'
import { Brand, Icon } from './ui.tsx'
import { DawnBridge } from './DawnBridge.tsx'
import { handoff, introClock, returnDuration } from './intro.ts'
import './intro.css'

type IntroProps = {
  duration: number
  still: boolean
  onFinish: () => void
  destination?: string
}

// The two illustrations have different crops. Align the towers and road, not the SVG edges.
function landing(from: DOMRect, to: DOMRect, bridge = false) {
  const x = to.left + to.width / 2 - from.left - from.width / 2
  const y = to.top + to.height / 2 - from.top - from.height / 2
  const scale = to.width / from.width
  if (!bridge) return `translate3d(${x}px,${y}px,0) scale(${scale},${scale})`
  const sx = (scale * (246 / 600)) / (466 / 880)
  const sy = ((to.height / from.height) * (96 / 126)) / (285 / 465)
  const road = y + to.height * (86 / 126 - 0.5) - from.height * sy * (284 / 465 - 0.5)
  return `translate3d(${x}px,${road}px,0) scale(${sx},${sy})`
}

export function Intro({ duration, still, onFinish, destination = 'Solve' }: IntroProps) {
  const logo = useRef<HTMLHeadingElement>(null)
  const scene = useRef<HTMLDivElement>(null)
  const clock = useRef<ReturnType<typeof introClock> | null>(null)
  const flights = useRef<AnimationPlaybackControls[]>([])
  const [paused, setPaused] = useState(false)
  const [hidden, setHidden] = useState(false)
  const [leaving, setLeaving] = useState(false)

  useLayoutEffect(() => {
    const timer = introClock(duration, () => setLeaving(true), onFinish, still)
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
  }, [duration, onFinish, still])

  const stopped = hidden || (paused && !leaving)
  useLayoutEffect(() => {
    clock.current?.setRunning(!stopped)
  }, [stopped, duration, onFinish, still])

  useLayoutEffect(() => {
    if (!leaving || still) return
    const brand = document.querySelector('.navbar .brand')
    const bridge = document.querySelector('.skyline .bridge')
    if (!brand || !bridge) return

    // Read both destinations before starting any motion. Only transform and opacity change.
    const mark = logo.current!
    const art = scene.current!
    const markEnd = landing(mark.getBoundingClientRect(), brand.getBoundingClientRect())
    const artEnd = landing(art.getBoundingClientRect(), bridge.getBoundingClientRect(), true)
    const duration = handoff / 1000
    const glide = (el: HTMLElement, end: string, delay: number) =>
      animateMini(
        el,
        { transform: ['translate3d(0px,0px,0) scale(1,1)', end] },
        { duration: duration * 0.78, delay, ease: [0.45, 0, 0.17, 1] },
      )
    const controls = [glide(mark, markEnd, 0), glide(art, artEnd, duration * 0.04)]
    flights.current = controls
    return () => {
      for (const track of controls) track.cancel()
      flights.current = []
    }
  }, [leaving, still])

  useLayoutEffect(() => {
    for (const track of flights.current) {
      if (hidden) track.pause()
      else track.play()
    }
  }, [hidden, leaving])

  return (
    <section
      className="dawn-intro"
      aria-label="Welcome to Itera"
      data-short={duration === returnDuration}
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
