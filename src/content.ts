import { example, roots, systems, type Problem } from './solver.ts'
export const lessons = [
  [
    'Open method',
    'Use the slope at your guess to draw a tangent. Its crossing with the x-axis becomes your next guess.',
    'xₙ₊₁ = xₙ − f(xₙ) / f′(xₙ)',
    'Near a simple root the number of correct digits can roughly double each step.',
    'A flat tangent can send the next guess far away. Change the initial guess or use a bracket.',
  ],
  [
    'Bracketing',
    'Start on opposite sides of zero. Halve the interval and keep the half that still changes sign.',
    'm = (a + b) / 2',
    'For a continuous function with a sign change, each step halves the uncertainty in x.',
    'A jump across zero may hide a discontinuity. Check the graph and the residual.',
  ],
  [
    'Bracketing',
    'Draw a straight line between the two endpoints. Test its crossing and keep the sign change.',
    'c = b − f(b)(b − a) / (f(b) − f(a))',
    'Useful when the function is continuous and close to linear on the bracket.',
    'One endpoint can remain fixed for many steps. Try bisection if progress slows.',
  ],
  [
    'Open method',
    'Estimate the slope from the two latest points, then replace the older one with the new crossing.',
    'x₂ = x₁ − f(x₁)(x₁ − x₀) / (f(x₁) − f(x₀))',
    'Use two nearby guesses when a derivative is hard to obtain.',
    'Equal function values give a horizontal line. Two guesses do not guarantee a bracket.',
  ],
  [
    'Open method',
    'Rearrange the equation into x = g(x). Use each output as the next input. Itera checks the original equation too.',
    'xₙ₊₁ = g(xₙ)',
    'Choose a rearrangement with |g′(x)| below one near the solution.',
    'A poor rearrangement can amplify errors. Verify that x = g(x) solves f(x) = 0.',
  ],
  [
    'Direct method',
    'Use row operations to clear each column below its pivot. Solve the last equation first, then substitute upward.',
    'Rᵢ ← Rᵢ − (aᵢⱼ / aⱼⱼ) Rⱼ',
    'Partial pivoting puts the largest available magnitude in the pivot position.',
    'A missing pivot signals a system without a unique solution. Check dependent equations.',
  ],
  [
    'Direct method',
    'Divide each pivot row by its pivot, then eliminate that column above and below. The last column gives the answers.',
    '[A | b] → [I | x]',
    'Useful for seeing how an entire system reduces to one variable per row.',
    'More row operations can accumulate rounding error. A missing pivot prevents reduction to the identity.',
  ],
  [
    'Direct method',
    'Split the row-permuted matrix into lower and upper triangular factors. Update the right side while eliminating, then solve upward.',
    'PA = LU   ·   Ly = Pb   ·   Ux = y',
    'The factors can be reused for different loads on the same structure.',
    'Track every row swap in the permutation. A zero pivot after pivoting prevents a unique solution.',
  ],
  [
    'Iterative method',
    'Start with zeros. Isolate each variable in its own equation. Calculate the next vector using only the previous vector.',
    'xᵢ new = (bᵢ − Σⱼ≠ᵢ aᵢⱼ xⱼ old) / aᵢᵢ',
    'Strict diagonal dominance is a sufficient condition for convergence.',
    'A zero diagonal prevents an update. Weak diagonals can cause oscillations or divergence.',
  ],
  [
    'Iterative method',
    'Sweep through the rows from top to bottom. Reuse each value immediately in later equations of the same sweep.',
    'xᵢ ← (bᵢ − Σⱼ≠ᵢ aᵢⱼ xⱼ) / aᵢᵢ',
    'Often faster than Jacobi for strictly diagonally dominant systems.',
    'Variable order matters. Check the residual after each sweep and switch methods if it grows.',
  ],
]
export const methods = [...roots, ...systems]
export const lesson = (name: string) => lessons[methods.indexOf(name)]
export const presets: { title: string; p: Problem }[] = [
  { title: 'Cubic polynomial', p: example },
  {
    title: 'Square root of two',
    p: { ...example, equation: 'x^2 - 2', x: 1.5, a: 1, b: 2, g: '(x + 2/x)/2' },
  },
  {
    title: 'Cosine intersection',
    p: { ...example, equation: 'cos(x) - x', a: 0, b: 1, x: 0.5, g: 'cos(x)' },
  },
  {
    title: 'Exponential decay',
    p: { ...example, equation: 'e^(-x) - x', a: 0, b: 1, x: 1, g: 'exp(-x)' },
  },
  { title: 'Linear equation', p: { ...example, equation: '2x + 4 = 10', x: 1, a: 0, b: 5, g: '3' } },
  {
    title: 'Two unknowns',
    p: {
      ...example,
      method: systems[0],
      matrix: [
        [4, 1, 6],
        [1, 3, 7],
      ],
    },
  },
  { title: 'Three unknowns', p: { ...example, method: systems[0] } },
  {
    title: 'Four unknowns',
    p: {
      ...example,
      method: systems[0],
      matrix: [
        [10, -1, 2, 0, 6],
        [-1, 11, -1, 3, 25],
        [2, -1, 10, -1, -11],
        [0, 3, -1, 8, 15],
      ],
    },
  },
]
export const cases = [
  {
    title: 'Open-channel flow',
    quantity: 'Normal depth',
    unit: 'm',
    area: 'Hydraulics',
    description:
      'A 3 m wide rectangular channel carries 6 m³/s. Use Manning’s equation with slope 0.002 and roughness 0.015 to find the normal depth x in metres.',
    p: {
      ...example,
      method: roots[1],
      equation: '(3x/0.015)*(3x/(3+2x))^(2/3)*sqrt(0.002)-6',
      a: 0.1,
      b: 3,
      x: 1,
      g: '',
    },
    question: 'Which quantity changes as depth increases?',
    answers: ['Channel slope', 'Wetted perimeter', 'Roughness coefficient'],
    key: 1,
    why: 'The bed and both wetted walls contribute to the perimeter, so P = 3 + 2x.',
  },
  {
    title: 'Pipe friction',
    quantity: 'Darcy friction factor',
    unit: '',
    area: 'Hydraulics',
    description:
      'For turbulent flow with Reynolds number 100,000 and relative roughness 0.001, solve the Colebrook equation for the dimensionless Darcy friction factor x.',
    p: {
      ...example,
      equation: '1/sqrt(x)+2log10(0.001/3.7+2.51/(100000sqrt(x)))',
      x: 0.02,
      a: 0.01,
      b: 0.06,
      g: '',
    },
    question: 'What must be true of the starting guess?',
    answers: ['It must be positive', 'It must be zero', 'It must exceed 1'],
    key: 0,
    why: 'The reciprocal square root requires a strictly positive friction factor.',
  },
  {
    title: 'Beam deflection',
    quantity: 'Distance from support',
    unit: 'm',
    area: 'Structures',
    description:
      'A 4 m cantilever carries a 10 kN tip load. Its flexural rigidity is 20,000 kN·m². Find the distance x from the support where downward deflection reaches 0.005 m.',
    p: {
      ...example,
      method: roots[2],
      equation: '10x^2*(12-x)/(6*20000)-0.005',
      tol: 1e-10,
      x: 2,
      a: 0,
      b: 4,
      g: 'sqrt(60/(12-x))',
    },
    question: 'Which interval covers the physical beam?',
    answers: ['−4 to 4 m', '0 to 12 m', '0 to 4 m'],
    key: 2,
    why: 'The coordinate begins at the fixed support and ends at the 4 m free tip.',
  },
  {
    title: 'Truss joint forces',
    quantity: 'Member tensions',
    unit: 'kN',
    area: 'Statics',
    description:
      'Two members rise left and right at 30° and 60° to the horizontal. Balance a 20 kN downward load. Solve for the left and right member tensions in kN.',
    p: {
      ...example,
      method: systems[0],
      matrix: [
        [-Math.sqrt(3) / 2, 0.5, 0],
        [0.5, Math.sqrt(3) / 2, 20],
      ],
    },
    question: 'Why is the first right-hand value zero?',
    answers: ['No external horizontal load', 'No vertical force', 'Both members are horizontal'],
    key: 0,
    why: 'The horizontal components of the two member forces cancel.',
  },
  {
    title: 'Flow at three junctions',
    quantity: 'Junction heads',
    unit: 'm',
    area: 'Water networks',
    description:
      'Model three junction heads in metres with equal unit conductances. Each junction connects to the other two and one reservoir. The reservoir heads are 30, 20 and 10 m, with no withdrawals.',
    p: {
      ...example,
      method: systems[4],
      matrix: [
        [3, -1, -1, 30],
        [-1, 3, -1, 20],
        [-1, -1, 3, 10],
      ],
    },
    question: 'What makes this matrix strictly diagonally dominant?',
    answers: ['The matrix is symmetric', 'Each diagonal 3 exceeds 1 + 1', 'All entries are positive'],
    key: 1,
    why: 'The magnitude of the diagonal exceeds the sum of the other magnitudes in every row.',
  },
]

// Only carry units while the equation or coefficient matrix still matches the case.
export function caseStudy(p: Problem) {
  const single = roots.includes(p.method)
  return cases.find(({ p: original }) =>
    roots.includes(original.method) === single &&
    (single
      ? original.equation === p.equation
      : JSON.stringify(original.matrix) === JSON.stringify(p.matrix)),
  )
}
