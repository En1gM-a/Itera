import { useEffect, useRef, type ReactNode } from 'react'
import { FractionFormula } from './FractionFormula.tsx'

const paths = {
  undo: 'M9 5 3 11l6 6M3 11h11a6 6 0 0 1 6 6v2',
  redo: 'm15 5 6 6-6 6m6-6H10a6 6 0 0 0-6 6v2',
  left: 'm15 6-6 6 6 6',
  backspace: 'M9 5h11a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H9l-7-7Zm3 4 6 6m0-6-6 6',
  drag: 'M2 12h20M7 7l-5 5 5 5M17 7l5 5-5 5',
  compass: 'M12 2v2m-3 3a3 3 0 1 0 6 0 3 3 0 0 0-6 0Zm1.5 2.6L5 22m8.5-12.4L19 22M3 13a12 12 0 0 0 18 0',
  breeze: 'M2 8h10a3 3 0 1 0-3-3M2 12h17a3 3 0 1 0-3-3M4 16h9a3 3 0 1 1-3 3',
  still: 'M3 8h6m-6 4h9m-7 4h4m7-10v12m5-12v12',
  pick: 'M4 3l16 9-7 1-2 7Z M14 14l6 6',
  solve:
    'M3 18V6a3 3 0 013-3h12a3 3 0 013 3v12a3 3 0 01-3 3H6a3 3 0 01-3-3ZM8 8h4m-2-2v4m4-2h3M7.5 14l3 3m-3 0 3-3m3.5 0h3m-3 3h3',
  book: 'M12 6C8 3 5 4 2 4v15c4-1 7-1 10 1 3-2 6-2 10-1V4c-3 0-6-1-10 2v14',
  compare: 'M4 18v-6m5 6V5m6 13V9m5 9V3M2 21h20',
  hat: 'M3 16a9 9 0 016-9m6 0a9 9 0 016 9M9 12V6a1 1 0 011-1h4a1 1 0 011 1v6M2 16h20v3H2z',
  moon: 'M20.9 14.5A9.2 9.2 0 019.5 3.1a9.1 9.1 0 1011.4 11.4Z',
  sun: 'M12 7a5 5 0 110 10 5 5 0 010-10ZM12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.4 1.4m11.2 11.2L19 19M5 19l1.4-1.4M17.6 6.4 19 5',
  history: 'M3 4v6h6M3.5 10A9 9 0 1112 21a9 9 0 01-8-5M12 7v5l3 2',
  help: 'M12 2a10 10 0 110 20 10 10 0 010-20ZM9 9a3 3 0 016 0c0 2-3 2.5-3 5m0 3h.01',
  info: 'M12 2a10 10 0 110 20 10 10 0 010-20ZM12 11v5m0-9h.01',
  reset: 'M3 4v6h6m-5.5-.5A9 9 0 112.99 15',
  sliders: 'M3 6h3m4 0h11M3 12h11m4 0h3M3 18h5m4 0h9M6 4h4v4H6zM14 10h4v4h-4zM8 16h4v4H8z',
  down: 'm6 9 6 6 6-6',
  right: 'm9 6 6 6-6 6',
  arrow: 'M4 12h16m-6-6 6 6-6 6',
  matrix: 'M7 3H3v18h4m10 0h4V3h-4M9 8h.1M15 8h.1M9 16h.1M15 16h.1',
  graph: 'M3 3v18h18M6 15c5 0 4-9 8-6s5 4 7-4',
  expand: 'M8 4H4v4m12-4h4v4M4 16v4h4m8 0h4v-4',
  shrink: 'M4 8h4V4m12 4h-4V4M4 16h4v4m12-4h-4v4',
  plus: 'M5 12h14m-7-7v14',
  minus: 'M5 12h14',
  fit: 'M12 4a8 8 0 110 16 8 8 0 010-16ZM12 2v4m0 12v4M2 12h4m12 0h4M12 12h.01',
  next: 'm5 5 10 7-10 7zM19 5v14',
  prev: 'm19 5-10 7 10 7zM5 5v14',
  play: 'M6 4.8A1 1 0 017.6 4L20 12 7.6 20A1 1 0 016 19.2Z',
  pause: 'M6 5h4v14H6zM14 5h4v14h-4z',
  copy: 'M9 9h11v12H9zM5 16H4V3h11v2',
  check: 'm5 12 4 4 10-10',
  success: 'M12 2a10 10 0 110 20 10 10 0 010-20Zm-4 10 3 3 5-6',
  download: 'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',
  table: 'M3 4h18v16H3zM3 10h18M3 15h18M10 10v10',
  list: 'M9 6h12M9 12h12M9 18h12M3 6h1M3 12h1M3 18h1',
  close: 'm6 6 12 12M6 18 18 6',
  keyboard: 'M2 5h20v14H2ZM6 9h.1m3.9 0h.1m3.9 0h.1m3.9 0h.1M6 12h.1m3.9 0h.1m3.9 0h.1m3.9 0h.1M8 15h8',
  layers: 'm2 8 10-5 10 5-10 5zm0 4 10 5 10-5M2 16l10 5 10-5',
  target: 'M12 2a10 10 0 110 20 10 10 0 010-20ZM12 7a5 5 0 110 10 5 5 0 010-10ZM12 12h.01',
  eye: 'M2 12q10-16 20 0-10 16-20 0ZM12 9a3 3 0 110 6 3 3 0 010-6Z',
}
export type IconName = keyof typeof paths
export function Icon({ name, size = 18 }: { name: IconName; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={['play', 'pause', 'next', 'prev'].includes(name) ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={paths[name]} />
    </svg>
  )
}
export function Tool({
  icon,
  label,
  action,
  expanded,
  disabled = false,
  sz = 18,
}: {
  icon: IconName
  label: string
  action: () => void
  expanded?: boolean
  disabled?: boolean
  sz?: number
}) {
  return (
    <button
      type="button"
      className="tool"
      aria-label={label}
      aria-expanded={expanded}
      title={label}
      disabled={disabled}
      onClick={action}
    >
      <Icon name={icon} size={sz} />
    </button>
  )
}
export function Modal({
  title,
  close,
  children,
}: {
  title: string
  close: () => void
  children: ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const el = ref.current!
    el.showModal()
    return () => el.close()
  }, [])
  return (
    <dialog
      ref={ref}
      onCancel={close}
      aria-label={title}
      onClick={(e) => {
        if (e.target === ref.current) close()
      }}
    >
      <section>
        <header>
          <h2>{title}</h2>
          <Tool icon="close" label="Close" action={close} />
        </header>
        {children}
      </section>
    </dialog>
  )
}
export function Formula({ text }: { text: string }) {
  if (/[\/÷]/.test(text)) return <FractionFormula text={text} />
  return (
    <span className="math">
      {text
        .replaceAll('*', '·')
        .replaceAll('-', '−')
        .replace(/pi/gi, 'π')
        .replace(/sqrt/gi, '√')
        .replace(/cbrt/gi, '∛')
        .replace(/log10/gi, 'log₁₀')
        .split(/(\^(?:\([^()]+\)|[+−]?(?:\d*\.?\d+|x))|exp|x)/gi)
        .map((t, i) =>
          i % 2 && t.startsWith('^') ? (
            <sup key={i}>{t.slice(1).replace(/^\((.+)\)$/, '$1')}</sup>
          ) : t.toLowerCase() === 'x' ? (
            <i key={i}>x</i>
          ) : (
            t
          ),
        )}
    </span>
  )
}
export function Brand() {
  return (
    <span className="brand">
      <svg viewBox="0 0 40 40" width="38" height="38" aria-hidden="true">
        <path d="M3 26 15 5h10L13 26z" fill="#2454ed" />
        <path d="M12 35 29 5h10L22 35z" fill="#285bfa" />
        <path d="M3 26h10l9 9H12z" fill="#1535a9" />
        <path d="M15 5h10l-5 9z" fill="#7297ff" />
      </svg>
      Itera
    </span>
  )
}
