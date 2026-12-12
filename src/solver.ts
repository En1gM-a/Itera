import { parse, degree } from './expression.ts'
export const roots = ['Newton-Raphson', 'Bisection', 'False Position', 'Secant', 'Fixed-Point Iteration']
export const systems = [
  'Gaussian Elimination',
  'Gauss-Jordan',
  'LU Decomposition',
  'Jacobi',
  'Gauss-Seidel',
]
export type Problem = {
  method: string
  equation: string
  x: number
  a: number
  b: number
  g: string
  tol: number
  limit: number
  matrix: number[][]
}
export type Step = {
  initialRoot?: boolean
  values: number[]
  residual: number
  action: string
  detail: string
  x?: number
  y?: number
  slope?: number
  a?: number
  b?: number
  matrix?: number[][]
  row?: number
  lower?: number[][]
}
export type Result = { steps: Step[]; values: number[]; residual: number; ok: boolean; message: string }
export const example: Problem = {
  method: roots[0],
  equation: 'x^3 - 3x - 1',
  x: 2.3,
  a: 1,
  b: 3,
  g: 'cbrt(3x + 1)',
  tol: 1e-6,
  limit: 50,
  matrix: [
    [4, 1, -1, 3],
    [2, 7, 1, 19],
    [1, -3, 12, 31],
  ],
}
export const fmt = (v: number, n = 6) =>
  !Number.isFinite(v)
    ? '—'
    : v !== 0 && (Math.abs(v) < 1e-4 || Math.abs(v) >= 1e7)
      ? v.toExponential(Math.min(5, n))
      : String(+v.toFixed(n))
const f = (v: number) => fmt(v, 8)
const copy = (m: number[][]) => m.map((r) => [...r])
function requireThat(ok: boolean, msg: string): asserts ok {
  if (!ok) throw Error(msg)
}
export function solve(p: Problem): Result {
  const steps: Step[] = []
  try {
    requireThat(p.tol >= 1e-12 && p.tol <= 1, 'Choose a tolerance between 1e-12 and 1.')
    if (!systems.slice(0, 3).includes(p.method))
      requireThat(Number.isInteger(p.limit) && p.limit > 0 && p.limit <= 500, 'Use 1 to 500 iterations.')
    if (roots.includes(p.method)) rootSteps(p, steps)
    else linearSteps(p, steps)
    const last = steps.at(-1)!
    const ok = last.residual <= p.tol
    return {
      ok,
      steps,
      values: last.values,
      residual: last.residual,
      message: ok
        ? 'Residual is within the requested tolerance.'
        : 'The residual is still above the tolerance. Check your inputs or raise the iteration limit.',
    }
  } catch (e) {
    return {
      ok: false,
      steps,
      values: steps.at(-1)?.values ?? [],
      residual: steps.at(-1)?.residual ?? NaN,
      message: (e as Error).message,
    }
  }
}
function rootSteps(p: Problem, steps: Step[]) {
  const fn = parse(p.equation),
    idx = roots.indexOf(p.method)
  const g = idx === 4 ? parse(p.g) : undefined
  const bracket = idx === 1 || idx === 2
  if (degree(fn) <= 1 && fn(0).d === 0) {
    throw Error(
      fn(0).v === 0
        ? 'Every x satisfies this equation. There is no unique root.'
        : 'The expression is constant. Enter an equation that depends on x.',
    )
  }
  // A vanishing residual alone can indicate a horizontal asymptote.
  function acceptable(t: number, y: number) {
    if (y === 0) return true
    if (Math.abs(y) > p.tol) return false
    const d = fn(t).d
    if (!Number.isFinite(d) || !(Math.abs(y / d) <= Math.sqrt(p.tol) * Math.max(1, Math.abs(t))))
      return false
    // Probe the neighborhood for a crossing or sustained contraction at a repeated root.
    let probe = t,
      value = y
    for (let k = 0; k < 32; k++) {
      const change = value / fn(probe).d
      if (!Number.isFinite(change)) return false
      const across = fn(probe - 2 * change).v
      const next = probe - change,
        z = fn(next).v
      if (next === probe) return Math.abs(change) <= Number.EPSILON * Math.max(1, Math.abs(probe))
      if (!Number.isFinite(z) || Math.abs(z) > 0.8 * Math.abs(value)) return false
      if (z === 0 || (Number.isFinite(across) && Math.sign(across) !== Math.sign(value))) return true
      probe = next
      value = z
    }
    return Math.abs(value) < 1e-12 * Math.abs(y)
  }
  let { a, b, x } = p
  function at(t: number) {
    requireThat(Number.isFinite(t), 'Enter finite starting values.')
    const y = fn(t).v
    requireThat(
      Number.isFinite(y),
      'The function is undefined at x = ' + f(t) + '. Check the domain or change the starting values.',
    )
    return y
  }
  if (bracket || idx === 3) {
    const fa = at(a),
      fb = at(b)
    requireThat(
      bracket ? a < b : a !== b,
      bracket
        ? 'The lower bound must be less than the upper bound.'
        : 'Use two distinct starting points.',
    )
    if (acceptable(a, fa) || acceptable(b, fb)) x = acceptable(a, fa) ? a : b
    else {
      requireThat(
        !bracket || Math.sign(fa) !== Math.sign(fb),
        'Choose bounds where f(a) and f(b) have opposite signs.',
      )
      x = b
    }
  }
  for (let i = 0; i < p.limit; i++) {
    const y = at(x)
    let next = x,
      action = 'Check the starting value',
      detail = '|f(' + f(x) + ')| = ' + f(Math.abs(y)),
      slope: number | undefined
    const initialRoot = acceptable(x, y)
    if (!initialRoot) {
      if (idx === 0) {
        slope = fn(x).d
        requireThat(
          Number.isFinite(slope) && slope !== 0,
          'The tangent is horizontal or undefined. Try a different initial guess.',
        )
        next = x - y / slope
        action = 'Follow the tangent to the x-axis'
        detail = f(x) + ' − (' + f(y) + ') / (' + f(slope) + ') = ' + f(next)
      } else if (idx === 4) {
        next = g!(x).v
        action = 'Feed the estimate back into g'
        detail = 'g(' + f(x) + ') = ' + f(next)
      } else if (idx === 1) {
        next = a + (b - a) / 2
        action = 'Bisect the interval'
        detail = '(' + f(a) + ' + ' + f(b) + ') / 2 = ' + f(next)
      } else {
        const fa = at(a),
          fb = at(b)
        slope = (fb - fa) / (b - a)
        requireThat(
          slope !== 0 && Number.isFinite(slope),
          'The secant has no usable slope. Try a different pair of values.',
        )
        next = b - fb / slope
        action = 'Intersect the secant with the x-axis'
        detail = f(b) + ' − (' + f(fb) + ') / (' + f(slope) + ') = ' + f(next)
      }
    }
    const z = at(next)
    steps.push({
      initialRoot,
      x: idx === 1 && !initialRoot ? b : x,
      y: idx === 1 && !initialRoot ? at(b) : y,
      slope,
      a: bracket || idx === 3 ? a : undefined,
      b: bracket || idx === 3 ? b : undefined,
      values: [next],
      residual: Math.abs(z),
      action,
      detail,
    })
    if (acceptable(next, z)) return
    requireThat(
      next !== x,
      'The estimate stopped changing before the residual reached tolerance. Check the function and starting values.',
    )
    if (bracket) {
      if (Math.sign(z) === Math.sign(at(a))) a = next
      else b = next
    } else if (idx === 3) {
      a = b
      b = next
    }
    x = next
  }
  throw Error('Iteration limit reached without a reliable root. Review the graph and starting values.')
}
function checkRank(matrix: number[][]) {
  // Normalize rows before pivoting so a small unit of measure alone cannot lower the rank.
  const n = matrix.length
  const a = matrix.map((r) => {
    const row = r.slice(0, n),
      scale = Math.max(...row.map(Math.abs))
    return row.map((x) => x / (scale || 1))
  })
  for (let j = 0; j < n; j++) {
    let best = j
    for (let i = j + 1; i < n; i++) if (Math.abs(a[i][j]) > Math.abs(a[best][j])) best = i
    ;[a[j], a[best]] = [a[best], a[j]]
    requireThat(
      Math.abs(a[j][j]) > Number.EPSILON * n * 8,
      'The coefficient matrix is singular or nearly singular. A unique answer cannot be established.',
    )
    for (let i = j + 1; i < n; i++) {
      const q = a[i][j] / a[j][j]
      for (let k = j + 1; k < n; k++) a[i][k] -= q * a[j][k]
    }
  }
}
function linearSteps(p: Problem, steps: Step[]) {
  const M = copy(p.matrix),
    n = M.length,
    idx = systems.indexOf(p.method)
  requireThat(
    idx >= 0 && n >= 2 && n <= 6 && M.every((r) => r.length === n + 1 && r.every(Number.isFinite)),
    'Fill every matrix entry with a finite number.',
  )
  checkRank(M)
  const values = Array(n).fill(0) as number[]
  const residual = () =>
    Math.max(...p.matrix.map((r) => Math.abs(values.reduce((s, x, j) => s + r[j] * x, 0) - r[n])))
  const L = M.map((_, i) => values.map((_, j) => Number(i === j)))
  function record(action: string, detail: string, row?: number) {
    const err = residual()
    requireThat(
      Number.isFinite(err) && M.every((r) => r.every(Number.isFinite)),
      'The computation overflowed. Check the scale or choose another method.',
    )
    steps.push({
      matrix: copy(M),
      values: [...values],
      residual: err,
      action,
      detail,
      row,
      lower: idx === 2 ? copy(L) : undefined,
    })
  }
  if (idx >= 3) {
    requireThat(
      M.every((r, i) => r[i] !== 0),
      'Reorder the rows to avoid a zero on the diagonal or choose a direct method.',
    )
    for (let k = 0; k < p.limit; k++) {
      const old = [...values]
      const formulas = M.map((r, i) => {
        const sum = values.reduce((s, v, j) => s + (i === j ? 0 : r[j] * (idx === 3 ? old[j] : v)), 0)
        values[i] = (r[n] - sum) / r[i]
        return (
          'x' + (i + 1) + ' = (' + f(r[n]) + ' − (' + f(sum) + ')) / ' + f(r[i]) + ' = ' + f(values[i])
        )
      })
      record(
        idx === 3 ? 'Use the previous vector for every row' : 'Use the newest available values',
        formulas.join('\n'),
      )
      if (residual() <= p.tol) break
    }
    return
  }
  // For LU the augmented column is transformed alongside U, giving L⁻¹Pb.
  for (let j = 0; j < n; j++) {
    let pivot = j
    for (let i = j + 1; i < n; i++) if (Math.abs(M[i][j]) > Math.abs(M[pivot][j])) pivot = i
    requireThat(
      M[pivot][j] !== 0,
      'A zero pivot remains after row selection. The system has no unique solution.',
    )
    if (pivot !== j) {
      ;[M[j], M[pivot]] = [M[pivot], M[j]]
      for (let k = 0; k < j; k++) [L[j][k], L[pivot][k]] = [L[pivot][k], L[j][k]]
      record('Choose the largest absolute pivot', 'Swap rows ' + (j + 1) + ' and ' + (pivot + 1), j)
    }
    if (idx === 1) {
      const v = M[j][j]
      M[j] = M[j].map((x) => x / v)
      record('Scale the pivot to one', 'R' + (j + 1) + ' ← R' + (j + 1) + ' / (' + f(v) + ')', j)
    }
    for (let i = idx === 1 ? 0 : j + 1; i < n; i++) {
      if (i === j || M[i][j] === 0) continue
      const q = M[i][j] / M[j][j]
      L[i][j] = q
      M[i] = M[i].map((v, k) => v - q * M[j][k])
      M[i][j] = 0
      record(
        idx === 2
          ? 'Store the multiplier in L and eliminate'
          : 'Eliminate the entry in column ' + (j + 1),
        'R' + (i + 1) + ' ← R' + (i + 1) + ' − (' + f(q) + ') R' + (j + 1),
        i,
      )
    }
  }
  for (let i = n - 1; i >= 0; i--) {
    const sum = values.reduce((s, v, j) => s + (j > i ? v * M[i][j] : 0), 0)
    values[i] = (M[i][n] - sum) / M[i][i]
    record(
      idx === 1 ? 'Read the solution column' : 'Back-substitute in row ' + (i + 1),
      'x' +
        (i + 1) +
        ' = (' +
        f(M[i][n]) +
        ' − (' +
        f(sum) +
        ')) / ' +
        f(M[i][i]) +
        ' = ' +
        f(values[i]),
      i,
    )
  }
}
