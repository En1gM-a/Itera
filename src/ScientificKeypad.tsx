import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { parse } from './expression.ts'
import { numberKeys, pressKey, scientificKeys, type Draft } from './keypad.ts'
import { Formula, Icon, Modal, Tool } from './ui.tsx'
import { FractionFormula } from './FractionFormula.tsx'

type KeypadProps = {
  initial: Draft
  iteration: boolean
  close: () => void
  apply: (draft: Draft, solve: boolean) => void
}
const hints: Record<string, string> = {
  'x²': 'Square',
  'x³': 'Cube',
  xⁿ: 'Raise to a power',
  '√': 'Square root',
  '∛': 'Cube root',
  'a/b': 'Fraction',
  'log₁₀': 'Base 10 logarithm',
  ln: 'Natural logarithm',
  eˣ: 'Exponential',
  '10ˣ': 'Power of ten',
  '1/x': 'Reciprocal',
  '|x|': 'Absolute value',
  'sin⁻¹': 'Inverse sine',
  'cos⁻¹': 'Inverse cosine',
  'tan⁻¹': 'Inverse tangent',
  π: 'Pi',
  e: 'Euler’s number',
  '±': 'Change sign',
  '×10ⁿ': 'Scientific notation',
  '⌫': 'Backspace',
  AC: 'Clear all',
  '÷': 'Divide',
  '×': 'Multiply',
  '−': 'Subtract',
  '+': 'Add',
  x: 'Variable x',
  '=': 'Insert equals sign',
  '(': 'Open parentheses',
  ')': 'Close parentheses',
}
export function readDraft(input: HTMLInputElement): Draft {
  const start = input.selectionStart ?? input.value.length
  return { text: input.value, start, end: input.selectionEnd ?? start }
}

export function FractionKey({ reciprocal = false }: { reciprocal?: boolean }) {
  return (
    <span className="fraction-key" aria-hidden="true">
      <i>{reciprocal ? '1' : 'a'}</i>
      <i>{reciprocal ? 'x' : 'b'}</i>
    </span>
  )
}
export function ScientificKeypad({ initial, iteration, close, apply }: KeypadProps) {
  const input = useRef<HTMLInputElement>(null)
  const preview = useRef<HTMLDivElement>(null)
  const [draft, setDraft] = useState(initial)
  const [source, setSource] = useState(false)
  const stacked = /[\/÷]/.test(draft.text)
  const undo = useRef<Draft[]>([])
  const redo = useRef<Draft[]>([])
  const [error, warn] = useState('')
  const focus = () => input.current?.focus({ preventScroll: true })
  useEffect(focus, [])
  useLayoutEffect(() => {
    const el = input.current!
    el.setSelectionRange(draft.start, draft.end)
    const line = preview.current!
    const target = line.querySelector('.math-caret, [data-active=true]')
    if (target) target.scrollIntoView({ block: 'nearest', inline: 'nearest' })
    else if (draft.end === draft.text.length || draft.end >= draft.text.length - 1)
      line.scrollLeft = line.scrollWidth
    else if (draft.start === 0) line.scrollLeft = 0
  }, [draft])

  function edit(next: Draft, current: Draft) {
    if (next.text.length > 200) return warn('Use up to 200 characters.')
    if (next.text !== current.text) {
      undo.current.push(current)
      redo.current = []
    }
    warn('')
    setDraft(next)
  }
  function restore(back: boolean) {
    const from = back ? undo : redo
    const to = back ? redo : undo
    const next = from.current.pop()
    if (!next) return
    to.current.push(readDraft(input.current!))
    warn('')
    setDraft(next)
  }
  function tap(key: string) {
    const current = readDraft(input.current!)
    edit(pressKey(current, key), current)
  }
  function select(start: number, end: number) {
    focus()
    setDraft({ ...draft, start, end })
  }
  function submit(solve: boolean) {
    const current = readDraft(input.current!)
    try {
      if (!current.text.trim()) throw Error('Enter a function or equation first.')
      if (iteration && current.text.replace(/^g\(x\)\s*=/i, '').includes('='))
        throw Error('Enter only the expression for g(x).')
      if (/\(\s*\)\s*[\/÷]|[\/÷]\s*(?:\(\s*\)|$)/.test(current.text))
        throw Error('Fill both parts of the fraction. Tap the empty box to enter a value.')
      if (/\(\s*\)/.test(current.text)) throw Error('Fill in the empty parentheses before continuing.')
      parse(current.text)
    } catch (e) {
      warn((e as Error).message)
      focus()
      return
    }
    apply(current, solve)
  }
  function renderKey(key: string) {
    const style =
      key === '0'
        ? 'zero'
        : key === 'x'
          ? 'variable'
          : key === 'AC' || key === '⌫'
            ? 'erase'
            : '+−×÷='.includes(key)
              ? 'operator'
              : ''
    return (
      <button
        type="button"
        className={style}
        key={key}
        title={hints[key]}
        aria-label={['⌫', 'a/b', '1/x'].includes(key) ? hints[key] : undefined}
        disabled={key === '=' && iteration}
        onClick={() => tap(key)}
      >
        {key === '⌫' ? (
          <Icon name="backspace" size={21} />
        ) : key === 'a/b' || key === '1/x' ? (
          <FractionKey reciprocal={key === '1/x'} />
        ) : (
          key
        )}
      </button>
    )
  }
  return (
    <Modal title="Scientific keypad" close={close}>
      <div
        className="calculator"
        onMouseDown={(e) => {
          if ((e.target as HTMLElement).closest('button')) e.preventDefault()
        }}
        onKeyDown={(e) => {
          if ((e.metaKey || e.ctrlKey) && ['z', 'y'].includes(e.key.toLowerCase())) {
            e.preventDefault()
            restore(!e.shiftKey && e.key.toLowerCase() === 'z')
          }
        }}
      >
        <div className={'calc-screen' + (stacked && !source ? ' visual' : '')}>
          <div
            className="calc-preview"
            ref={preview}
            aria-hidden="true"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => select(draft.text.length, draft.text.length)}
          >
            {!draft.text.includes('=') && <span className="math">{iteration ? 'g' : 'f'}(x) = </span>}
            {stacked ? (
              <FractionFormula
                text={draft.text}
                editor={{ start: draft.start, end: draft.end, select }}
              />
            ) : (
              <Formula text={draft.text.replaceAll('*', '×').replaceAll('()', '(□)') || '□'} />
            )}
          </div>
          <input
            aria-label={iteration ? 'Edit iteration function' : 'Edit equation'}
            value={draft.text}
            ref={input}
            spellCheck={false}
            autoComplete="off"
            autoCapitalize="off"
            maxLength={200}
            placeholder={iteration ? 'Enter g(x)' : 'Enter an equation'}
            inputMode="none"
            aria-invalid={!!error}
            aria-describedby={error ? 'keypad-error' : stacked ? 'fraction-tip' : undefined}
            onSelect={(e) => {
              const cur = readDraft(e.currentTarget)
              if (cur.text === draft.text && (cur.start !== draft.start || cur.end !== draft.end))
                setDraft(cur)
            }}
            onChange={(event) => edit(readDraft(event.target), draft)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.preventDefault()
                submit(false)
              }
              if (
                stacked &&
                !source &&
                ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key) &&
                !event.shiftKey
              ) {
                event.preventDefault()
                tap(event.key === 'ArrowLeft' || event.key === 'ArrowUp' ? '←' : '→')
              }
            }}
          />
        </div>
        {stacked && (
          <span className="fraction-tip" id="fraction-tip">
            Tap the numerator or denominator to replace it. Use the right arrow to move to the next box.
          </span>
        )}
        <div className="calc-toolbar">
          <span>Radians</span>
          {stacked && (
            <button
              className="source-switch"
              type="button"
              aria-pressed={source}
              title="Edit as text"
              onClick={() => {
                setSource(!source)
                focus()
              }}
            >
              Text
            </button>
          )}
          <Tool label="Undo" icon="undo" disabled={!undo.current.length} action={() => restore(true)} />
          <Tool label="Redo" icon="redo" disabled={!redo.current.length} action={() => restore(false)} />
          <Tool label="Move cursor left" icon="left" action={() => tap('←')} />
          <Tool label="Move cursor right" icon="right" action={() => tap('→')} />
        </div>
        <div className="calc-keys scientific" role="group" aria-label="Scientific functions">
          {scientificKeys.map(renderKey)}
        </div>
        <div className="calc-keys numeric" role="group" aria-label="Numbers and operators">
          {numberKeys.map(renderKey)}
        </div>
        {error && (
          <div role="alert" id="keypad-error" className="error">
            {error}
          </div>
        )}
        <div className="calc-buttons">
          <button type="button" onClick={() => submit(false)}>
            {iteration ? 'Use function' : 'Use equation'}
          </button>
          <button type="button" className="primary" onClick={() => submit(true)}>
            Solve <Icon name="arrow" />
          </button>
        </div>
      </div>
    </Modal>
  )
}
