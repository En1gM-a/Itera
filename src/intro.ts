export const handoff = 500

export function introDuration(hash: string, seen: boolean) {
  if (hash) return 0
  return seen ? 2000 : 5000
}

// Schedule only the next boundary. CSS handles all the frames in between.
export function introClock(duration: number, onExit: () => void, onFinish: () => void) {
  let phase: 'scene' | 'exit' | 'done' = 'scene'
  let remaining = duration - handoff
  let started = 0
  let timer: ReturnType<typeof setTimeout> | undefined

  function setRunning(run: boolean) {
    if (phase === 'done' || run === (timer !== undefined)) return
    if (run) {
      started = Date.now()
      timer = setTimeout(advance, remaining)
    } else {
      clearTimeout(timer)
      timer = undefined
      remaining = Math.max(0, remaining - (Date.now() - started))
    }
  }

  function advance() {
    timer = undefined
    if (phase === 'scene') {
      phase = 'exit'
      remaining = handoff
      onExit()
      setRunning(true)
    } else if (phase === 'exit') {
      phase = 'done'
      onFinish()
    }
  }

  return {
    setRunning,
    skip() {
      if (phase !== 'scene') return
      clearTimeout(timer)
      advance()
    },
    cancel() {
      clearTimeout(timer)
      phase = 'done'
    },
  }
}
