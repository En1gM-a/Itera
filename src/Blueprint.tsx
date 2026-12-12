import { memo, useEffect, useRef, useState } from 'react'
import { motion, useSpring, useTransform, type MotionValue } from 'motion/react'
import { dragValue, experiments } from './experiments.ts'
import { structures } from './Structures.tsx'
import { Icon } from './ui.tsx'

type Launch = { open: (i: number) => void }
type FloatProps = Launch & { index: number; x: MotionValue<number>; y: MotionValue<number> }

function FloatingModel({ index, open, x, y }: FloatProps) {
  const Model = structures[index]
  const direction = index % 2 ? 1 : -1
  const dx = useTransform(x, [-1, 1], [-4 * direction, 4 * direction])
  const dy = useTransform(y, [-1, 1], [-2 * index, 2 * index])
  const label = experiments[index].name
  return (
    <motion.div className={'floating model-' + index} style={{ x: dx, y: dy }}>
      <button
        className="model-button"
        aria-haspopup="dialog"
        onClick={() => open(index)}
        aria-label={'Explore ' + label.toLowerCase()}
      >
        <Model />
        <span className="model-tag">
          {label} <Icon name="arrow" size={13} />
        </span>
      </button>
    </motion.div>
  )
}

function Contours() {
  return (
    <svg className="contours" aria-hidden="true" viewBox="0 0 480 940" preserveAspectRatio="none">
      {Array.from({ length: 18 }, (_, i) => (
        <path
          key={i}
          strokeWidth={i % 5 === 0 ? 1.35 : 0.85}
          d={
            'M' +
            (120 + i * 15) +
            ' -5C' +
            (90 + i * 13) +
            ' 115 ' +
            (-170 + i * 14) +
            ' 235 ' +
            (-37 + i * 13) +
            ' 390S' +
            (166 + i * 19) +
            ' 557 ' +
            (108 + i * 15) +
            ' 676S' +
            (2 + i * 18) +
            ' 750 ' +
            (-95 + i * 21) +
            ' 963'
          }
        />
      ))}
      <path strokeDasharray="5 8" d="M5 12L145 204 59 417 212 604 90 809 2 850" />
      {[
        [145, 204],
        [59, 417],
        [212, 604],
        [90, 809],
      ].map(([x, y]) => (
        <g key={x} transform={'translate(' + x + ' ' + y + ')'}>
          <circle r="7" strokeWidth="2" />
          <path d="M0-15V15M-15 0H15" />
        </g>
      ))}
    </svg>
  )
}

export const Blueprint = memo(function Blueprint({ open, paused }: Launch & { paused: boolean }) {
  const x = useSpring(0, { stiffness: 65, damping: 18 })
  const y = useSpring(0, { stiffness: 65, damping: 18 })
  useEffect(() => {
    if (paused) {
      x.stop()
      y.stop()
      return
    }
    const desktop = window.matchMedia('(min-width: 901px) and (any-hover: hover)')
    const point = (e: PointerEvent) => {
      if (!desktop.matches || e.pointerType === 'touch' || e.buttons) return
      if (e.target instanceof Element && e.target.closest('dialog, .model-button')) return
      x.set((e.clientX * 2) / innerWidth - 1)
      y.set((e.clientY * 2) / innerHeight - 1)
    }
    const reset = () => {
      x.set(0)
      y.set(0)
    }
    desktop.addEventListener('change', reset)
    if (!desktop.matches) reset()
    window.addEventListener('pointermove', point, { passive: true })
    document.documentElement.addEventListener('pointerleave', reset)
    return () => {
      desktop.removeEventListener('change', reset)
      window.removeEventListener('pointermove', point)
      document.documentElement.removeEventListener('pointerleave', reset)
    }
  }, [paused, x, y])
  return (
    <div className="blueprint" role="group" aria-label="Interactive engineering models">
      <div className="survey-lines" aria-hidden="true">
        <Contours />
        <Contours />
      </div>
      <FloatingModel index={1} x={x} y={y} open={open} />
      <Skyline open={open} />
      <FloatingModel index={2} x={x} y={y} open={open} />
      <FloatingModel index={3} x={x} y={y} open={open} />
      <FloatingModel index={4} x={x} y={y} open={open} />
    </div>
  )
})

function Skyline({ open }: Launch) {
  const Bridge = structures[0]
  return (
    <button
      className="skyline"
      onClick={() => open(0)}
      aria-haspopup="dialog"
      aria-label="Explore the bridge and engineering models"
    >
      <Bridge />
      <span className="model-hotspot">
        <Icon name="plus" size={15} />
      </span>
      <span className="model-tag">
        Explore models <Icon name="arrow" size={13} />
      </span>
    </button>
  )
}

function Experiment({ index }: { index: number }) {
  const item = experiments[index]
  const [value, change] = useState(item.initial)
  const results = item.calculate(value)
  const Model = structures[index]
  const start = useRef<{ x: number; y: number; value: number; scale: number } | null>(null)
  function grab(event: React.PointerEvent<HTMLDivElement>) {
    if (event.button !== 0 || !event.isPrimary) return
    const stage = event.currentTarget
    const scale = stage.querySelector<SVGSVGElement>('svg.draft')?.getScreenCTM()?.a
    if (!scale) return
    start.current = { x: event.clientX, y: event.clientY, value, scale }
    stage.setPointerCapture(event.pointerId)
  }
  function drag(event: React.PointerEvent<HTMLDivElement>) {
    if (!start.current || !event.currentTarget.hasPointerCapture(event.pointerId)) return
    const { x, y, value, scale } = start.current
    change(dragValue(item, value, (event.clientX - x) / scale, (event.clientY - y) / scale))
  }
  return (
    <div className="experiment">
      <div
        className="model-stage"
        data-axis={item.dragAxis}
        aria-hidden="true"
        onPointerDown={grab}
        onPointerMove={drag}
        onPointerUp={drag}
        onLostPointerCapture={() => {
          start.current = null
        }}
      >
        <Model value={value} />
        <span className="drag-hint">
          <Icon name="drag" size={16} />
          Drag
        </span>
      </div>
      <p>{item.question}</p>
      <div className="between">
        <label htmlFor="parameter">{item.label}</label>
        <strong>
          {value} {item.unit}
        </strong>
      </div>
      <input
        type="range"
        id="parameter"
        value={value}
        min={item.min}
        max={item.max}
        step={item.step}
        aria-valuetext={value + ' ' + item.unit}
        onChange={(e) => change(e.target.valueAsNumber)}
        style={{ backgroundSize: (100 * (value - item.min)) / (item.max - item.min) + '% 100%' }}
      />
      <div className="model-output" aria-live="polite" aria-atomic="true">
        {results.map((v, i) => (
          <div key={i}>
            <small>{item.outputs[i]}</small>
            <strong>{Number(v.toFixed(2))}</strong>
          </div>
        ))}
      </div>
      <div className="between model-caption">
        <small>{item.equation}</small>
        <button className="link" onClick={() => change(item.initial)}>
          <Icon name="reset" size={14} />
          Reset
        </button>
      </div>
    </div>
  )
}

export function ModelLab({ index, open }: Launch & { index: number }) {
  return (
    <div className="model-lab">
      <div className="model-picker" role="group" aria-label="Choose a model">
        {experiments.map(({ name, initial }, i) => {
          const Drawing = structures[i]
          return (
            <button key={name} aria-pressed={i === index} onClick={() => open(i)}>
              <span className="model-thumbnail">
                <Drawing value={initial} />
              </span>
              {name}
            </button>
          )
        })}
      </div>
      <Experiment index={index} key={index} />
    </div>
  )
}
