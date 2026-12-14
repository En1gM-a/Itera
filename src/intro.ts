export const handoff = 900
export const returnDuration = 2000

export function introDuration(hash: string, seen: boolean) {
  if (hash) return 0
  return seen ? returnDuration : 4000
}

// Schedule only the next boundary. Motion and CSS handle the frames in between.
export function introClock(duration: number, onExit: () => void, onFinish: () => void, still = false) {
  let phase: 'scene' | 'exit' | 'done' = 'scene'
  let remaining = still ? duration : duration - handoff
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
    if (phase === 'scene' && !still) {
      phase = 'exit'
      remaining = handoff
      onExit()
      setRunning(true)
    } else if (phase !== 'done') {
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
