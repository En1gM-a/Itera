import type { ReactNode } from 'react'

type Part = { start: number; end: number; content: ReactNode; inner?: Part }
type Editor = { start: number; end: number; select: (start: number, end: number) => void }
const symbols: Record<string, string> = {
  pi: 'π',
  sqrt: '√',
  cbrt: '∛',
  log10: 'log₁₀',
  asin: 'sin⁻¹',
  acos: 'cos⁻¹',
  atan: 'tan⁻¹',
  '*': '·',
  '-': '−',
}
const priority: Record<string, number> = {
  '=': 1,
  '+': 2,
  '-': 2,
  '−': 2,
  '*': 3,
  '×': 3,
  '·': 3,
  '/': 3,
  '÷': 3,
  '^': 5,
}

// Keep character offsets in the original input, including incomplete groups. Only
// the solver's parser validates or evaluates the expression.
export function FractionFormula({ text, editor }: { text: string; editor?: Editor }) {
  const tokens = Array.from(
    text.matchAll(/(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?|log10|[a-z]+|[^\s]/gi),
    (m) => ({ start: m.index, end: m.index + m[0].length, s: m[0] }),
  )
  let next = 0
  const peek = () => tokens[next]?.s ?? ''
  const cursor = editor && editor.start === editor.end ? editor.start : -1
  const caret = <span className="math-caret" aria-hidden="true" />
  function token(t: (typeof tokens)[number]) {
    const value = symbols[t.s.toLowerCase()] ?? t.s
    const at = cursor - t.start
    const i = Math.round((at * value.length) / t.s.length)
    const item =
      at > 0 && at <= t.s.length ? (
        <>
          {value.slice(0, i)}
          {caret}
          {value.slice(i)}
        </>
      ) : (
        value
      )
    return t.s.toLowerCase() === 'x' ? <i>{item}</i> : item
  }
  function slot(part: Part, type: 'numerator' | 'denominator') {
    const value = part.inner ?? part
    const { start, end } = value
    const active = editor && editor.start >= start && editor.end <= end
    const body = (
      <>
        {cursor === start && start > 0 && (part.inner || type === 'denominator') && caret}
        {value.content}
      </>
    )
    if (!editor) return <span className={type}>{body}</span>
    return (
      <span
        className={type}
        data-active={active || undefined}
        onClick={(e) => {
          e.stopPropagation()
          editor.select(start, end)
        }}
      >
        {body}
      </span>
    )
  }
  const blank = (pos: number): Part => ({
    start: pos,
    end: pos,
    content: <span className="math-blank">□</span>,
  })
  function primary(): Part {
    const t = tokens[next]
    if (!t || t.s === ')') return blank(t?.start ?? text.length)
    next++
    if (t.s === '(') {
      const inner = expression(0)
      const close = peek() === ')' ? tokens[next++] : null
      return {
        start: t.start,
        end: close?.end ?? inner.end,
        inner: close ? inner : undefined,
        content: (
          <>
            {token(t)}
            {inner.content}
            {close && token(close)}
          </>
        ),
      }
    }
    if (['-', '−', '+'].includes(t.s)) {
      const value = expression(4)
      return {
        start: t.start,
        end: value.end,
        content: (
          <>
            {token(t)}
            {value.content}
          </>
        ),
      }
    }
    if (/^(?:[a-z]+|log10|√|∛)$/i.test(t.s) && !/^(x|pi|e)$/i.test(t.s) && peek() === '(') {
      const arg = primary()
      return {
        start: t.start,
        end: arg.end,
        content: (
          <>
            {token(t)}
            {arg.content}
          </>
        ),
      }
    }
    return { start: t.start, end: t.end, content: token(t) }
  }
  function expression(min: number): Part {
    let left = primary()
    while (next < tokens.length && peek() !== ')') {
      const op = tokens[next]
      const implicit = /^[a-z(π√∛]/i.test(op.s)
      const rank = implicit ? 3 : (priority[op.s] ?? 2)
      if (rank < min) break
      if (!implicit) next++
      const right = expression(rank + (op.s === '^' ? 0 : 1))
      let content: ReactNode
      if (op.s === '/' || op.s === '÷') {
        content = (
          <>
            <span className="fraction">
              {slot(left, 'numerator')}
              {slot(right, 'denominator')}
            </span>
            {cursor === right.end && right.inner && caret}
          </>
        )
      } else if (op.s === '^') {
        content = (
          <>
            {left.content}
            <sup>{(right.inner ?? right).content}</sup>
          </>
        )
      } else {
        content = (
          <>
            {left.content}
            {!implicit && <span className="math-operator">{token(op)}</span>}
            {right.content}
          </>
        )
      }
      left = { start: left.start, end: right.end, content }
    }
    return left
  }
  const parts: ReactNode[] = []
  while (next < tokens.length) {
    const part = peek() === ')' ? token(tokens[next++]) : expression(0).content
    parts.push(<span key={next}>{part}</span>)
  }
  return (
    <span className="math stacked">
      {cursor === 0 && caret}
      {parts}
    </span>
  )
}
