import { act, useState } from 'react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { LocaleProvider, Timer } from '../../src/index.js'
import { click, key, mount } from './familyHarness.js'

const labels = { startLabel: 'Start', pauseLabel: 'Pause', seekLabel: 'Elapsed time' } as const

let now = 0
let frames = new Map<number, FrameRequestCallback>()

beforeEach(() => {
  now = 1000
  frames = new Map()
  let id = 0
  vi.spyOn(performance, 'now').mockImplementation(() => now)
  vi.spyOn(window, 'requestAnimationFrame').mockImplementation(callback => {
    frames.set(++id, callback)
    return id
  })
  vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(handle => {
    frames.delete(handle)
  })
})
afterEach(() => {
  vi.restoreAllMocks()
})

/** Moves the clock on and draws one frame. */
const pass = (seconds: number) =>
  act(async () => {
    now += seconds * 1000
    const due = [...frames.values()]
    frames.clear()
    for (const callback of due) callback(now)
  })

const part = (host: ParentNode, slot: string) =>
  host.querySelector<HTMLElement>(`[data-slot~="timer-${slot}"]`)!
const toggle = (host: ParentNode) => part(host, 'toggle') as HTMLButtonElement
const scrubber = (host: ParentNode) => part(host, 'scrubber') as HTMLInputElement
const time = (host: ParentNode) => part(host, 'time').textContent
const stateOf = (host: ParentNode) =>
  host.querySelector<HTMLElement>('[data-slot~="timer"]')!.dataset.state

test('counts, pauses, completes and starts again from zero', async () => {
  const onRunningChange = vi.fn()
  const { host } = await mount(
    <Timer
      {...labels}
      label="Tea"
      duration={90}
      onRunningChange={onRunningChange}
    />
  )
  expect([time(host), stateOf(host), toggle(host).ariaLabel]).toEqual([
    '0:00 / 1:30',
    'paused',
    'Start'
  ])
  await click(toggle(host))
  await pass(5)
  expect([time(host), stateOf(host), toggle(host).ariaLabel]).toEqual([
    '0:05 / 1:30',
    'running',
    'Pause'
  ])
  await click(toggle(host))
  await pass(20)
  expect(time(host)).toBe('0:05 / 1:30')
  await click(toggle(host))
  // One late frame, as after a hidden tab, still ends on the clock's time.
  await pass(60)
  expect(time(host)).toBe('1:05 / 1:30')
  await pass(60)
  expect([time(host), stateOf(host), toggle(host).ariaLabel]).toEqual([
    '1:30 / 1:30',
    'complete',
    'Start'
  ])
  expect(onRunningChange.mock.calls).toEqual([[true], [false], [true], [false]])
  await click(toggle(host))
  await pass(1)
  expect(time(host)).toBe('0:01 / 1:30')
})

test('an owner can round, reset or seek the value without losing time', async () => {
  let write!: (value: number) => void
  function Owner() {
    const [value, setValue] = useState(0)
    // oxlint-disable-next-line react/globals -- The test writes as an owner outside the timer would.
    write = setValue
    return (
      <Timer
        {...labels}
        label="Tea"
        duration={90}
        value={value}
        onValueChange={next => setValue(Math.floor(next))}
        defaultRunning
      />
    )
  }
  const { host } = await mount(<Owner />)
  for (let step = 0; step < 25; step++) await pass(0.4)
  expect(time(host)).toBe('0:10 / 1:30')
  // The next frame starts the count from the new value.
  await act(async () => write(0))
  await pass(0.016)
  await pass(3)
  expect(time(host)).toBe('0:03 / 1:30')
  await act(async () => write(60))
  await pass(0.016)
  await pass(3)
  expect(time(host)).toBe('1:03 / 1:30')
})

test('reaching the end by a seek or a shorter duration stops the count', async () => {
  const onRunningChange = vi.fn()
  const tree = (duration: number) => (
    <Timer
      {...labels}
      label="Tea"
      duration={duration}
      onRunningChange={onRunningChange}
    />
  )
  const { host, render } = await mount(tree(90))
  const seek = (value: string) =>
    act(async () => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(
        scrubber(host),
        value
      )
      scrubber(host).dispatchEvent(new Event('input', { bubbles: true }))
    })
  await click(toggle(host))
  await seek('90')
  expect(stateOf(host)).toBe('complete')
  await seek('10')
  await pass(5)
  expect([time(host), stateOf(host)]).toEqual(['0:10 / 1:30', 'paused'])
  await click(toggle(host))
  await render(tree(8))
  await render(tree(90))
  await pass(5)
  expect([time(host), stateOf(host)]).toEqual(['0:10 / 1:30', 'paused'])
  expect(onRunningChange.mock.calls).toEqual([[true], [false], [true], [false]])
})

test('an owner can reset the value within the first second', async () => {
  let write!: (value: number) => void
  function Owner() {
    const [value, setValue] = useState(0)
    // oxlint-disable-next-line react/globals -- The test writes as an owner outside the timer would.
    write = setValue
    return (
      <Timer
        {...labels}
        label="Tea"
        duration={90}
        value={value}
        onValueChange={setValue}
        defaultRunning
      />
    )
  }
  const { host } = await mount(<Owner />)
  await pass(0.9)
  await pass(0.016)
  await act(async () => write(0))
  await pass(0.016)
  await pass(1.5)
  expect(time(host)).toBe('0:01 / 1:30')
})

test('an owner that stores the value late still restarts the timer', async () => {
  const running: boolean[] = []
  function Owner() {
    const [value, setValue] = useState(10)
    return (
      <Timer
        {...labels}
        label="Tea"
        duration={10}
        value={value}
        onValueChange={next => void setTimeout(() => setValue(next), 0)}
        onRunningChange={next => running.push(next)}
      />
    )
  }
  const { host } = await mount(<Owner />)
  await click(toggle(host))
  await act(async () => void (await new Promise(resolve => setTimeout(resolve, 20))))
  expect([time(host), stateOf(host), running]).toEqual(['0:00 / 0:10', 'running', [true]])
})

test('a controlled `running` waits for its owner', async () => {
  const onRunningChange = vi.fn()
  const tree = (running: boolean) => (
    <Timer
      {...labels}
      label="Tea"
      duration={90}
      running={running}
      onRunningChange={onRunningChange}
    />
  )
  const { host, render } = await mount(tree(false))
  await click(toggle(host))
  await pass(5)
  expect(onRunningChange).toHaveBeenCalledWith(true)
  expect(time(host)).toBe('0:00 / 1:30')
  await render(tree(true))
  await pass(5)
  expect(time(host)).toBe('0:05 / 1:30')
})

test('a scrubber focused by keyboard keeps its value while the timer runs', async () => {
  const { host } = await mount(
    <Timer
      {...labels}
      label="Tea"
      duration={100}
      defaultRunning
    />
  )
  await pass(10)
  toggle(host).focus()
  await key('{Tab}')
  expect(document.activeElement).toBe(scrubber(host))
  await pass(10)
  expect(scrubber(host).ariaValueText).toBe('10 seconds')
  expect(time(host)).toBe('0:20 / 1:40')
  await key('{ArrowRight}')
  expect(Number(scrubber(host).value)).toBeGreaterThan(20)
  const sought = Number(scrubber(host).value)
  await pass(10)
  expect(time(host)).toBe(`0:${Math.floor(sought + 10)} / 1:40`)
  await act(async () => scrubber(host).blur())
  expect(Number(scrubber(host).value)).toBeCloseTo(sought + 10)
})

test('hydrates, reads the locale and stops while disabled', async () => {
  const { host } = await mount(
    <LocaleProvider locale="ar-EG">
      <Timer
        {...labels}
        label="شاي"
        duration={90}
        defaultValue={75}
        defaultRunning
        disabled
      />
    </LocaleProvider>,
    true
  )
  await pass(5)
  expect(time(host)).toBe('١:١٥ / ١:٣٠')
  expect(toggle(host).disabled && scrubber(host).disabled).toBe(true)
})
