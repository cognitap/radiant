import { act } from 'react'
import { onTestFinished, vi } from 'vitest'

/** Let real input events run while the test owns elapsed time and pending timeouts. */
export function controlTimeouts() {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance'] })
  onTestFinished(() => {
    vi.useRealTimers()
  })
  return (milliseconds: number) =>
    act(async () => {
      await vi.advanceTimersByTimeAsync(milliseconds)
    })
}
