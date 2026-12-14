import { test } from 'node:test'
import assert from 'node:assert/strict'
import { introClock, introDuration } from '../src/intro.ts'

test('the homepage uses 3.5 seconds for a new visitor and 2 for a returning visitor', () => {
  assert.equal(introDuration('', false), 3500)
  assert.equal(introDuration('', true), 2000)
  for (const link of ['#solve', '#learn', '#compare', '#ce-practice']) {
    assert.equal(introDuration(link, false), 0)
    assert.equal(introDuration(link, true), 0)
  }
})

function setup(t, duration, still = false) {
  t.mock.timers.enable({ apis: ['Date', 'setTimeout'] })
  const events = []
  const clock = introClock(
    duration,
    () => events.push('exit'),
    () => events.push('finish'),
    still,
  )
  return { events, clock, tick: (ms) => t.mock.timers.tick(ms) }
}

test('static mode keeps the whole viewing interval and skips without waiting for animation', (t) => {
  const { clock, events, tick } = setup(t, 2000, true)
  clock.setRunning(true)
  tick(1800)
  assert.deepEqual(events, [])
  clock.skip()
  assert.deepEqual(events, ['finish'])
  tick(300)
  assert.deepEqual(events, ['finish'])
})

for (const duration of [3500, 2000]) {
  test('the handoff occupies the last 900 ms of ' + duration + ' visible milliseconds', (t) => {
    const { clock, events, tick } = setup(t, duration)
    clock.setRunning(true)
    tick(duration - 901)
    assert.deepEqual(events, [])
    tick(1)
    assert.deepEqual(events, ['exit'])
    tick(899)
    assert.deepEqual(events, ['exit'])
    tick(1)
    assert.deepEqual(events, ['exit', 'finish'])
  })
}

test('an unseen or paused scene keeps its remaining time, even during the handoff', (t) => {
  const { clock, events, tick } = setup(t, 3500)
  tick(7000)
  clock.setRunning(true)
  tick(1500)
  clock.setRunning(false)
  tick(12000)
  assert.deepEqual(events, [])
  clock.setRunning(true)
  tick(1100)
  assert.deepEqual(events, ['exit'])
  tick(400)
  clock.setRunning(false)
  tick(2000)
  assert.deepEqual(events, ['exit'])
  clock.setRunning(true)
  tick(500)
  assert.deepEqual(events, ['exit', 'finish'])
})

test('Open solver skips a paused intro and repeated activations do not restart it', (t) => {
  const { clock, events, tick } = setup(t, 3500)
  clock.setRunning(true)
  tick(210)
  clock.setRunning(false)
  clock.skip()
  tick(350)
  clock.skip()
  tick(550)
  assert.deepEqual(events, ['exit', 'finish'])
  clock.setRunning(true)
  clock.skip()
  tick(8000)
  assert.deepEqual(events, ['exit', 'finish'])
})

test('navigation cancels pending callbacks at any point', (t) => {
  const { clock, events, tick } = setup(t, 2000)
  clock.setRunning(true)
  tick(1500)
  clock.cancel()
  tick(2000)
  assert.deepEqual(events, ['exit'])
})
