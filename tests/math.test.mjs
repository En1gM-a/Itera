import test from 'node:test'
import assert from 'node:assert/strict'
import { parse } from '../src/expression.ts'
import { solve } from '../src/solver.ts'
const close = (a, b, t = 1e-6) => assert.ok(Math.abs(a - b) < t, a + ' != ' + b)
const root = {
  method: 'Newton-Raphson',
  equation: 'x^3 - 3x - 1',
  x: 2.5,
  a: 1,
  b: 3,
  g: '(3x + 1)^(1/3)',
  tol: 1e-7,
  limit: 100,
}
test('implicit products, equations, exponent precedence, radians and slopes', () => {
  close(parse('2x+1 = 5')(2).v, 0)
  close(parse('-x^2 + 2^3^2')(3).v, 503)
  close(parse('sin(pi/2)+ln(e)+log10(100)+sqrt(4)')(0).v, 6)
  close(parse('exp(2x)*cos(x)')(0).d, 2)
  close(parse('x³ - 3x - 1')(2.5).d, 15.75)
  close(parse('1e-3x + (x+1)(x-1)')(3).v, 8.003)
})
test('rejects unsupported and incomplete input', () => {
  for (const v of ['foo(x)', 'x;1', 'x=1=2', 'sin(', '', 'x+y', 'x/', 'x..2'])
    assert.throws(() => parse(v), v)
})
for (const method of [
  'Newton-Raphson',
  'Bisection',
  'False Position',
  'Secant',
  'Fixed-Point Iteration',
])
  test(method, () => {
    const r = solve({ ...root, method })
    assert.equal(r.ok, true, r.message)
    close(r.values[0], 1.87938524157)
    assert.ok(r.residual <= root.tol)
    assert.equal(r.steps.at(-1).values[0], r.values[0])
  })
test('Newton first tangent and intercept', () => {
  const s = solve(root).steps[0]
  close(s.x, 2.5)
  close(s.values[0], 2.047619047619)
})
test('endpoint and zero roots', () => {
  close(solve({ ...root, method: 'Bisection', equation: 'x-1' }).values[0], 1)
  close(solve({ ...root, equation: '2x=0' }).values[0], 0)
})
test('failure modes return clear diagnostics', () => {
  for (const p of [
    { method: 'Bisection', a: 2 },
    { equation: '1/x', method: 'Bisection', a: -1, b: 1 },
    { equation: 'x^2+1', x: 0 },
    { equation: 'sqrt(x)', x: -1 },
    { limit: 1 },
    { tol: 0 },
    { method: 'Fixed-Point Iteration', g: 'x' },
  ]) {
    const r = solve({ ...root, ...p })
    assert.ok(!r.ok && r.message, JSON.stringify(p))
  }
})
const system = {
  matrix: [
    [4, 1, 6],
    [1, 3, 7],
  ],
  tol: 1e-9,
  limit: 100,
}
for (const method of [
  'Gaussian Elimination',
  'Gauss-Jordan',
  'LU Decomposition',
  'Jacobi',
  'Gauss-Seidel',
])
  test(method, () => {
    const r = solve({ ...system, method })
    assert.equal(r.ok, true, r.message)
    close(r.values[0], 1)
    close(r.values[1], 2)
    assert.ok(r.residual <= system.tol)
    assert.ok(r.steps[0].matrix)
  })
test('pivoting, rank loss and invalid diagonals', () => {
  for (const method of ['Gaussian Elimination', 'Gauss-Jordan', 'LU Decomposition']) {
    const r = solve({
      ...system,
      method,
      matrix: [
        [0, 2, 4],
        [3, 2, 7],
      ],
    })
    close(r.values[0], 1)
    close(r.values[1], 2)
    assert.equal(
      solve({
        ...system,
        method,
        matrix: [
          [1, 2, 3],
          [2, 4, 6],
        ],
      }).ok,
      false,
    )
  }
  assert.equal(
    solve({
      ...system,
      method: 'Jacobi',
      matrix: [
        [0, 2, 4],
        [3, 2, 7],
      ],
    }).ok,
    false,
  )
})
test('small residuals at infinity do not certify a finite root', () => {
  for (const equation of ['1/x', 'exp(-x)', 'x^2 + 1e-8']) {
    const r = solve({ ...root, equation, x: equation.startsWith('x') ? 0 : 1 })
    assert.equal(r.ok, false, equation)
  }
})
test('rejects constant equations and identifies a non-unique linear equation', () => {
  assert.equal(solve({ ...root, equation: '1 = 1' }).ok, false)
  assert.match(solve({ ...root, equation: '2x-2x' }).message, /every|unique/i)
})
test('preserves small linear solutions even with a tiny slope', () => {
  const r = solve({ ...root, equation: '1e-10 x = 3e-10', x: 1 })
  close(r.values[0], 3)
})
test('all five practice cases recover reference values', async () => {
  const { cases } = await import('../src/content.ts')
  const expected = [0.95903154, 0.02217454, 2.51512664, 10, 22.5]
  cases.forEach(({ p }, i) => {
    const r = solve(p)
    assert.ok(r.ok, r.message)
    close(r.values[0], expected[i], 0.00001)
  })
})

test('flat near-misses, underflow and a scaled pole are not solutions', () => {
  for (const p of [
    { equation: 'x^2 + 1e-8', x: 1 },
    { equation: 'exp(-x)', x: 800 },
    { equation: '1e-12/(x-1)', method: 'Bisection', a: 0.99999, b: 1.00001 },
  ])
    assert.equal(solve({ ...root, tol: 1e-6, ...p }).ok, false, p.equation)
})
test('singular systems are flagged across methods, even with rounding noise', () => {
  for (const method of [
    'Gaussian Elimination',
    'Gauss-Jordan',
    'LU Decomposition',
    'Jacobi',
    'Gauss-Seidel',
  ]) {
    for (const matrix of [
      [
        [0.1, 0.3, 0.4],
        [0.3, 0.9, 1.2],
      ],
      [
        [1, 1, 2],
        [2, 2, 4],
      ],
    ]) {
      const r = solve({ ...system, method, matrix })
      assert.ok(!r.ok && /unique|singular/.test(r.message), method)
    }
  }
})
test('a direct solve ignores the iterative step cap', () => {
  assert.ok(solve({ ...system, method: 'Gaussian Elimination', limit: 0 }).ok)
})
test('bisection tracks the actual upper bound after the lower bound changes', () => {
  const s = solve({ ...root, method: 'Bisection', equation: 'x-2.5' }).steps[1]
  assert.equal(s.x, s.b)
  assert.equal(s.y, 0.5)
})
