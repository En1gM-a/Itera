import { test } from 'node:test'
import assert from 'node:assert/strict'
import { parse } from '../src/expression.ts'
import { example, solve } from '../src/solver.ts'
import { pressKey } from '../src/keypad.ts'

const enter = (text, keys, start = text.length, end = start) =>
  keys.reduce((draft, key) => pressKey(draft, key), { text, start, end })

test('the keypad can enter and solve an equality without a physical keyboard', () => {
  const { text } = enter('', ['x', 'x²', '+', '2', 'x', '=', '8'])
  const result = solve({ ...example, equation: text })
  assert.equal(result.ok, true)
  assert.ok(Math.abs(result.values[0] - 2) < 1e-6)
})

test('scientific keys place the cursor inside functions and skip closing parentheses', () => {
  const { text } = enter('', [
    'sin',
    'π',
    '÷',
    '2',
    ')',
    '+',
    '√',
    '9',
    ')',
    '+',
    'log₁₀',
    '1',
    '0',
    '0',
    ')',
  ])
  assert.equal(parse(text)(0).v, 6)
  assert.equal(enter('x + 1', ['∛'], 0, 5).text, 'cbrt(x + 1)')
  assert.equal(enter('x+2', ['x²'], 0, 3).text, '(x+2)^2')
})

test('fraction and power templates support navigation and grouped terms', () => {
  const fraction = enter('', ['a/b', 'x', '+', '1', '→', '2', ')'])
  assert.equal(parse(fraction.text)(5).v, 3)
  const exponent = enter('', ['x', 'xⁿ', '3', ')', '−', '8'])
  assert.equal(parse(exponent.text)(2).v, 0)
  assert.equal(enter('3+x', ['a/b', '2', ')'], 0, 3).text, '(3+x)/(2)')
})

test('adjacent keypad symbols stay separate from function names and exponential notation', () => {
  const { text } = enter('', ['2', 'e', '−', '1', '+', 'x', 'cos', 'π', ')'])
  assert.equal(parse(text)(3).v, 2 * Math.E - 4)
  assert.equal(parse(enter('', ['2', '×10ⁿ', '−', '3', ')']).text)(0).v, 0.002)
})

test('deletion removes an empty template or the selection and respects the caret', () => {
  assert.deepEqual(enter('3+', ['sin', '⌫']), { text: '3+', start: 2, end: 2 })
  assert.equal(enter('123', ['⌫'], 1, 2).text, '13')
  assert.equal(enter('x+1', ['←', '9']).text, 'x+91')
  assert.equal(enter('x+1', ['AC', 'x', 'x³']).text, 'x^3')
})

test('pasted calculator symbols work with the same grammar as keypad input', () => {
  assert.equal(parse('∛(8) + log₁₀(100) + √(4)')(0).v, 6)
  assert.equal(parse('sin⁻¹(1)')(0).v, Math.PI / 2)
})
test('equals finishes the stacked denominator and sign changes keep implicit products intact', () => {
  const equation = enter('', ['a/b', 'x', '+', '1', '→', '4', '=', '3'])
  assert.equal(parse(equation.text)(11).v, 0)
  assert.equal(parse(enter('2x', ['±']).text)(3).v, -6)
  assert.equal(parse(enter('2x', ['±', '±']).text)(3).v, 6)
  assert.equal(parse(enter('5+cos(0)', ['±']).text)(0).v, 4)
  assert.equal(enter('21', ['a/b', '⌫']).text, '21')
})
