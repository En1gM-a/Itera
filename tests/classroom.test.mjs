import { test, after } from 'node:test'
import assert from 'node:assert/strict'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createServer } from 'vite'
import { solve, example } from '../src/solver.ts'
import { cases } from '../src/content.ts'

const vite = await createServer({
  server: { middlewareMode: true, hmr: false, watch: null },
  optimizeDeps: { noDiscovery: true },
})
after(() => vite.close())
const { Graph } = await vite.ssrLoadModule('/src/Graph.tsx')
const { Formula } = await vite.ssrLoadModule('/src/ui.tsx')
const { Blueprint, ModelLab } = await vite.ssrLoadModule('/src/Blueprint.tsx')
const { Summary } = await vite.ssrLoadModule('/src/Results.tsx')
const { Setup } = await vite.ssrLoadModule('/src/Setup.tsx')
const { Compare, Practice, Learn } = await vite.ssrLoadModule('/src/Study.tsx')
const render = (component, props) => renderToStaticMarkup(createElement(component, props))
const visible = (html) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ')

test('the intro names Itera, offers immediate entry and pause, and layers the dawn scene', async () => {
  const { Intro } = await vite.ssrLoadModule('/src/Intro.tsx')
  const html = render(Intro, { duration: 4000, still: false, onFinish() {} })
  assert.match(html, /data-short="false"/)
  assert.match(visible(html), /CE351 Itera Numerical methods for civil engineering/)
  assert.match(visible(html), /Open solver/)
  assert.match(html, /aria-label="Pause intro"/)
  for (const part of ['bird', 'sun', 'cloud', 'tower', 'cable', 'truck', 'reflection']) {
    assert.ok(html.includes('dawn-' + part), part)
  }
})

test('the returning intro can display a static scene and a usable skip button', async () => {
  const { Intro } = await vite.ssrLoadModule('/src/Intro.tsx')
  const html = render(Intro, { duration: 2000, still: true, onFinish() {} })
  assert.match(html, /data-short="true"/)
  assert.match(html, /data-still="true"/)
  assert.match(visible(html), /Open solver/)
})

test('the skyline groups the five named model launchers with the bridge', () => {
  const html = render(Blueprint, { paused: true, open() {} })
  const launchers = html.match(/<button[^>]+>/g) ?? []
  assert.equal(launchers.length, 5)
  for (const model of ['bridge', 'crane', 'tower', 'beam', 'pipe']) {
    assert.ok(
      launchers.some((button) => button.includes(model) && button.includes('aria-haspopup="dialog"')),
    )
  }
})

test('all five models have illustrated controls and only one selection in the picker', () => {
  const html = render(ModelLab, { index: 3, open() {} })
  const picker = html.slice(0, html.indexOf('class="experiment"'))
  assert.equal((picker.match(/<svg/g) ?? []).length, 5)
  assert.equal((picker.match(/aria-pressed="true"/g) ?? []).length, 1)
  assert.match(visible(picker), /Bridge Crane Tower Beam Pipe/)
  assert.match(html, /Steel beam length/)
})

test('fraction layout groups the numerator and denominator and handles nested terms', () => {
  for (const text of ['1/2', '(x+1)/(x-1)', '2x÷3', 'sin(x)/sqrt(3)']) {
    const output = render(Formula, { text })
    assert.equal((output.match(/class="fraction"/g) ?? []).length, 1)
    assert.doesNotMatch(visible(output), /[÷/]/)
    assert.match(output, /class="numerator"/)
    assert.match(output, /class="denominator"/)
  }
  assert.equal((render(Formula, { text: '(1/2)/(x+1)' }).match(/class="fraction"/g) ?? []).length, 2)
})

test('the graph explains the selected tangent with that step’s actual values', () => {
  const result = solve(example)
  const text = visible(render(Graph, { p: example, result, index: 1 }))
  assert.match(text, /0\.72202/)
  assert.match(text, /8\.62443/)
  assert.doesNotMatch(text, /12\.87/)
})

test('an accepted starting value does not show a fictitious tangent or first update', () => {
  const p = { ...example, equation: 'x - 3', x: 3 }
  const text = visible(render(Graph, { p, result: solve(p), index: 0 }))
  assert.doesNotMatch(text, /Tangent|x₁/)
  assert.match(text, /x₀/)
  assert.match(visible(render(Summary, { p, r: solve(p) })), /Iterations 0 /)
})

test('the editor distinguishes linear and nonlinear inputs before submission', () => {
  for (const [equation, kind] of [
    ['3x + 4 = 10', 'Linear'],
    ['cos(x)-x', 'Nonlinear'],
  ]) {
    assert.ok(visible(render(Setup, { p: { ...example, equation } })).includes(kind))
  }
  assert.doesNotMatch(visible(render(Setup, { p: { ...example, equation: 'x^' } })), /Nonlinear/)
})

test('comparison timeline covers the slowest selected run and starts at the final results', () => {
  const html = render(Compare, { p: { ...example, equation: 'x^2-2', a: 1, b: 2, x: 1.5, limit: 8 } })
  const slider = html.match(/<input[^>]*type="range"[^>]*>/)?.[0] ?? ''
  assert.match(slider, /max="8"/)
  assert.match(slider, /value="8"/)
})

test('returning to practice shows the selected truss exercise and the answered check', () => {
  const text = visible(render(Practice, { progress: { index: 3, choice: 0 } }))
  assert.match(text, /20 kN/)
  assert.match(text, /Correct/)
})

test('every practice diagram identifies its engineering quantity to screen readers', () => {
  const quantities = [/depth/i, /friction/i, /deflection/i, /force/i, /head/i]
  quantities.forEach((quantity, index) => {
    const html = render(Practice, { progress: { index, choice: -1 } })
    const diagram = html.match(/<svg[^>]+role="img"[^>]*>/)?.[0] ?? ''
    assert.match(diagram, quantity)
  })
})

test('Learn explains when bad bounds prevent the current example from working', () => {
  const p = { ...example, equation: 'x^2-4', method: 'Bisection', a: 3, b: 5 }
  assert.match(visible(render(Learn, { p })), /opposite signs/)
  assert.doesNotMatch(visible(render(Learn, { p: { ...p, a: 0 } })), /opposite signs/)
})

test('units follow a practice problem across methods but never attach to an edited problem', () => {
  const summary = (p) => visible(render(Summary, { p, r: solve(p) }))
  const beam = cases[2].p
  assert.match(summary({ ...beam, method: 'Newton-Raphson' }), /2\.515127 m\b/)
  assert.doesNotMatch(summary({ ...beam, equation: 'x-2' }), /2 m\b/)
  assert.match(summary(cases[3].p), /10 kN/)
})

test('the solver can take a starting point from the graph only for one-guess methods', () => {
  for (const method of [
    'Newton-Raphson',
    'Fixed-Point Iteration',
    'Bisection',
    'False Position',
    'Secant',
  ]) {
    const p = { ...example, method }
    const html = render(Graph, { p, result: solve(p), index: 0, pickGuess() {} })
    assert.equal(
      html.includes('Pick starting point'),
      ['Newton-Raphson', 'Fixed-Point Iteration'].includes(method),
    )
  }
})

test('Learn exposes playback with a step slider that starts at step one', () => {
  const html = render(Learn, { p: example })
  assert.ok(html.includes('Play example'))
  assert.match(html.match(/<input[^>]*type="range"[^>]*>/)?.[0] || '', /value="1"/)
})

test('practice keeps the result of each self-check when changing cases', () => {
  const html = render(Practice, { progress: { index: 1, choice: -1, answers: [1, -1, 2] } })
  assert.match(visible(html), /2 of 5/)
})

test('the bridge model balances the truck across both supports', async () => {
  const { experiments } = await vite.ssrLoadModule('/src/experiments.ts')
  for (const [at, forces] of [
    [0, [120, 0]],
    [45, [90, 30]],
    [90, [60, 60]],
    [180, [0, 120]],
  ]) {
    assert.deepEqual(experiments[0].calculate(at), forces)
  }
})

test('engineering experiments return values in the displayed units', async () => {
  const { experiments } = await vite.ssrLoadModule('/src/experiments.ts')
  const [bridge, crane, tower, girder, pipe] = experiments
  assert.equal(crane.calculate(18)[0], 270)
  assert.equal(tower.calculate(15)[0], 48)
  assert.ok(Math.abs(girder.calculate(4)[0] - 273.18) < 1e-6)
  assert.ok(Math.abs(pipe.calculate(2)[0] - 141.372) < 0.001)
})

test('dragging the engineering drawings follows their geometry and slider limits', async () => {
  const { experiments, dragValue } = await vite.ssrLoadModule('/src/experiments.ts')
  const [bridge, crane, tower, beam, pipe] = experiments
  assert.equal(dragValue(bridge, 0, 123, 0), 90)
  assert.equal(dragValue(crane, 18, -16, 15), 14)
  assert.equal(dragValue(tower, 14, 20, -13.4), 16)
  assert.equal(dragValue(beam, 4, 0, 55), 4)
  assert.equal(dragValue(pipe, 1.5, 0, 0), 1.5)
  for (const model of experiments) {
    assert.equal(dragValue(model, model.initial, -999, 999), model.min)
    assert.equal(dragValue(model, model.initial, 999, -999), model.max)
  }
})
