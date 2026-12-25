import { act } from 'react'
import { expect, onTestFinished, vi } from 'vitest'

/** The next animation frame, outside act so that running springs can be sampled. */
export const frame = () => new Promise<void>(resolve => requestAnimationFrame(() => resolve()))

export async function until(check: () => boolean) {
  await expect.poll(check, { timeout: 4_000 }).toBe(true)
}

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

/** Hold animation frames until the test releases the next one; real timeouts keep running. */
export function holdFrames() {
  vi.useFakeTimers({ toFake: ['requestAnimationFrame', 'cancelAnimationFrame'] })
  onTestFinished(() => {
    vi.useRealTimers()
  })
  return () =>
    act(async () => {
      vi.advanceTimersToNextFrame()
    })
}
