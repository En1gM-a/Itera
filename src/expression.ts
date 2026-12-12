// A small expression grammar. Each operation carries its derivative alongside its value.
type Pair = { v: number; d: number }
export type Fn = (x: number) => Pair
const ops: Record<string, [(a: number) => number, (a: number) => number]> = {
  sin: [Math.sin, Math.cos],
  cos: [Math.cos, (a) => -Math.sin(a)],
  tan: [Math.tan, (a) => 1 / Math.cos(a) ** 2],
  asin: [Math.asin, (a) => 1 / Math.sqrt(1 - a * a)],
  acos: [Math.acos, (a) => -1 / Math.sqrt(1 - a * a)],
  atan: [Math.atan, (a) => 1 / (1 + a * a)],
  sqrt: [Math.sqrt, (a) => 0.5 / Math.sqrt(a)],
  cbrt: [Math.cbrt, (a) => 1 / (3 * Math.cbrt(a) ** 2)],
  exp: [Math.exp, Math.exp],
  ln: [Math.log, (a) => 1 / a],
  log: [Math.log, (a) => 1 / a],
  log10: [Math.log10, (a) => 1 / (a * Math.LN10)],
  abs: [Math.abs, (a) => (a === 0 ? NaN : Math.sign(a))],
}
const degrees = new WeakMap<Fn, number>()
export const degree = (fn: Fn) => degrees.get(fn) ?? Infinity
function mark(fn: Fn, n: number) {
  degrees.set(fn, n)
  return fn
}
function combine(left: Fn, op: string, right: Fn): Fn {
  const fn: Fn = (x) => {
    const { v: a, d: da } = left(x),
      { v: b, d: db } = right(x)
    if (!Number.isFinite(a) || !Number.isFinite(b)) return { v: NaN, d: NaN }
    switch (op) {
      case '+':
        return { v: a + b, d: da + db }
      case '-':
        return { v: a - b, d: da - db }
      case '*':
        return { v: a * b, d: da * b + db * a }
      case '/':
        return { v: a / b, d: (da * b - a * db) / (b * b) }
      default:
        return {
          v: a !== 0 && a ** b === 0 ? NaN : a ** b,
          d:
            db === 0
              ? b === 0
                ? 0
                : b * a ** (b - 1) * da
              : a ** b * (db * Math.log(a) + (da * b) / a),
        }
    }
  }
  const l = degree(left),
    r = degree(right)
  if (op === '*') return mark(fn, l + r)
  if (op === '/') return mark(fn, r === 0 ? l : Infinity)
  if (op === '^') return mark(fn, r === 0 && right(0).v === 1 ? l : l === 0 && r === 0 ? 0 : Infinity)
  return mark(fn, Math.max(l, r))
}
export function parse(input: string): Fn {
  const source = input
    .trim()
    .toLowerCase()
    .replaceAll('−', '-')
    .replace(/[×·]/g, '*')
    .replaceAll('÷', '/')
    .replaceAll('π', 'pi')
    .replaceAll('√', 'sqrt')
    .replaceAll('∛', 'cbrt')
    .replaceAll('log₁₀', 'log10')
    .replace(/(sin|cos|tan)⁻¹/g, 'a$1')
    .replaceAll('²', '^2')
    .replaceAll('³', '^3')
    .replace(/^[fg]\(x\)\s*=/, '')
  if (source.length > 200) throw Error('Use an expression of up to 200 characters.')
  const tokens = source.match(/(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?|log10|[a-z]+|[^\s]/g) ?? []
  const prec: Record<string, number> = { '+': 1, '-': 1, '*': 2, '/': 2, '^': 4 }
  let pos = 0
  const peek = () => tokens[pos] || ''
  function expr(min = 0): Fn {
    let left: Fn
    const t = tokens[pos++]
    if (!t) throw Error('Complete the expression using x and numbers.')
    if (t === '+' || t === '-') {
      const f = expr(3)
      left =
        t === '+'
          ? f
          : (x) => {
              const y = f(x)
              return { v: -y.v, d: -y.d }
            }
      mark(left, degree(f))
    } else if (t === '(' || Object.hasOwn(ops, t)) {
      if (t !== '(' && tokens[pos++] !== '(')
        throw Error('Put parentheses around the input to ' + t + '.')
      const inner = expr()
      if (tokens[pos++] !== ')') throw Error('Check for a missing closing parenthesis.')
      left =
        t === '('
          ? inner
          : (x) => {
              const y = inner(x),
                [value, slope] = ops[t]
              if (!Number.isFinite(y.v)) return { v: NaN, d: NaN }
              const v = value(y.v)
              return { v: t === 'exp' && v === 0 ? NaN : v, d: slope(y.v) * y.d }
            }
      if (degree(inner) === 0) mark(left, 0)
    } else if (t === 'x') left = mark((x) => ({ v: x, d: 1 }), 1)
    else {
      const n = t === 'pi' ? Math.PI : t === 'e' ? Math.E : Number(t)
      if (!Number.isFinite(n)) throw Error('Unexpected “' + t + '”. Use x as the variable.')
      left = mark(() => ({ v: n, d: 0 }), 0)
    }
    while (peek()) {
      const implicit = /^[a-z(]/.test(peek())
      const op = implicit ? '*' : peek()
      if (!Object.hasOwn(prec, op) || prec[op] < min) break
      if (!implicit) pos++
      left = combine(left, op, expr(prec[op] + (op === '^' ? 0 : 1)))
    }
    return left
  }
  let result = expr()
  if (peek() === '=') {
    pos++
    result = combine(result, '-', expr())
  }
  if (peek()) throw Error('Check the expression near “' + peek() + '”. Use one equation at a time.')
  return result
}
