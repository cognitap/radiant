import { act, Fragment, StrictMode, type CSSProperties, type ReactNode } from 'react'
import { createRoot, hydrateRoot, type Root } from 'react-dom/client'
import { renderToString } from 'react-dom/server'
import { afterEach, expect, test, vi } from 'vitest'
import { commands, userEvent } from 'vitest/browser'
import {
  SelectionIndicator,
  ThemeScope,
  defineTheme,
  type SelectionIndicatorProps
} from '../../src/index.js'
import { MotionProvider } from '../../src/motion/react.js'
import type {} from './mediaCommands.js'
import '../../.storybook/styles.css'

vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
const mounted: { host: HTMLDivElement; root: Root }[] = []
async function mount(tree: ReactNode, hydrate = false) {
  const host = document.createElement('div')
  document.body.append(host)
  const errors: unknown[] = []
  if (hydrate) host.innerHTML = renderToString(<StrictMode>{tree}</StrictMode>)
  const before = host.querySelector('[data-slot~="selection-indicator"]')
  let root!: Root
  await act(async () => {
    root = hydrate
      ? hydrateRoot(host, <StrictMode>{tree}</StrictMode>, {
          onRecoverableError: error => errors.push(error)
        })
      : createRoot(host)
    if (!hydrate) root.render(<StrictMode>{tree}</StrictMode>)
  })
  mounted.push({ host, root })
  expect(errors).toEqual([])
  return {
    host,
    before,
    root,
    render: (next: ReactNode) => act(async () => root.render(<StrictMode>{next}</StrictMode>))
  }
}
afterEach(async () => {
  for (const { host, root } of mounted.splice(0)) {
    await act(async () => root.unmount())
    host.remove()
  }
  await commands.emulatePreferences({ reducedMotion: 'no-preference', forcedColors: 'none' })
  await userEvent.unhover(document.body)
})

const frame = () => new Promise<void>(resolve => requestAnimationFrame(() => resolve()))
const until = (check: () => boolean) => expect.poll(check, { timeout: 3000 }).toBe(true)
const mark = (host: HTMLElement) =>
  host.querySelector<HTMLElement>('[data-slot~="selection-indicator"]')!
const pressed = (host: HTMLElement) => host.querySelector<HTMLElement>('[aria-pressed="true"]')!
function aligns(host: HTMLElement, target = pressed(host)) {
  const a = mark(host).getBoundingClientRect(),
    b = target.getBoundingClientRect()
  return (
    !mark(host).hidden &&
    Math.abs(a.left - b.left) < 0.1 &&
    Math.abs(a.top - b.top) < 0.1 &&
    Math.abs(a.width - b.width) < 0.1 &&
    Math.abs(a.height - b.height) < 0.1
  )
}
/** The spring box last written: x, y, width and height in layout px. */
const lastBox = (node: HTMLElement) =>
  ['x', 'y', 'width', 'height'].map(axis =>
    parseFloat(node.style.getPropertyValue(`--_rad-indicator-${axis}`))
  )
/** Records each written spring box. */
function record(node: HTMLElement) {
  const boxes: number[][] = []
  const observer = new MutationObserver(() => {
    if (!node.hidden) boxes.push(lastBox(node))
  })
  observer.observe(node, { attributes: true, attributeFilter: ['style', 'hidden'] })
  return { boxes, stop: () => observer.disconnect() }
}
const target = (node: HTMLElement): number[] =>
  JSON.parse(node.getAttribute('data-rad-indicator-target')!)

const container: CSSProperties = { position: 'relative', isolation: 'isolate' }
const words = ['Every', 'word', 'here', 'can', 'be', 'chosen', 'even', 'after', 'wrapping']
function Sentence({ chosen }: { chosen: number | null }) {
  return (
    <p style={{ ...container, width: '180px', margin: 0, font: '16px/2 sans-serif' }}>
      <SelectionIndicator />
      {words.map((word, index) => (
        <Fragment key={word}>
          <button
            type="button"
            aria-pressed={chosen === index}
            style={{ display: 'inline-block', border: 0, padding: '0 3px', font: 'inherit' }}
          >
            {word}
          </button>{' '}
        </Fragment>
      ))}
    </p>
  )
}

test('follows a pressed inline-block among wrapped words onto another line', async () => {
  const { host, before, render } = await mount(<Sentence chosen={1} />, true)
  expect(before).toBe(mark(host))
  expect(mark(host)).toHaveAttribute('aria-hidden', 'true')
  await until(() => aligns(host))
  const top = mark(host).getBoundingClientRect().top
  await render(<Sentence chosen={words.length - 1} />)
  await until(() => aligns(host))
  expect(mark(host).getBoundingClientRect().top).toBeGreaterThan(top + 16)
})

function Row({
  first,
  chosen = 1,
  hide = false,
  ...props
}: SelectionIndicatorProps & { first: number; chosen?: number | null; hide?: boolean }) {
  return (
    <div
      style={{ ...container, display: 'flex', gap: '8px', padding: '10px', border: '3px solid' }}
    >
      <SelectionIndicator {...props} />
      {['Alpha', 'Beta', 'Gamma'].map((label, index) => (
        <button
          key={label}
          type="button"
          aria-pressed={chosen === index}
          hidden={hide && chosen === index}
          style={{
            width: index === 0 ? `${first}px` : '70px',
            transition: 'width 200ms linear 120ms'
          }}
        >
          {label}
        </button>
      ))}
    </div>
  )
}

test('follows the selection when a resizing sibling moves it without any DOM change', async () => {
  const { host, render } = await mount(<Row first={60} />)
  await until(() => aligns(host))
  const left = pressed(host).getBoundingClientRect().left
  // The width transition starts after a delay, so only the resize of an item can move the tile.
  await render(<Row first={200} />)
  await until(() => pressed(host).getBoundingClientRect().left > left + 139)
  await until(() => aligns(host))
})

test('measures layout px inside a scaled ancestor and through bordered offset parents', async () => {
  const { host } = await mount(
    <div style={{ scale: '0.5', transformOrigin: '0 0', padding: '20px' }}>
      <div style={{ ...container, padding: '12px', border: '4px solid' }}>
        <SelectionIndicator />
        <button type="button">Plain</button>
        <span
          style={{
            position: 'relative',
            display: 'inline-block',
            border: '7px solid',
            margin: '9px'
          }}
        >
          <button
            type="button"
            aria-pressed="true"
            style={{ marginLeft: '13px' }}
          >
            Nested
          </button>
        </span>
      </div>
    </div>
  )
  await until(() => aligns(host))
  // Unrounded: an offset width would round away the fraction the tile must cover.
  expect(target(mark(host))[2]).toBeCloseTo(pressed(host).getBoundingClientRect().width / 0.5, 3)
  expect(target(mark(host))[2] % 1).not.toBe(0)
})

test('measures from the content origin of a scrolled container', async () => {
  const List = ({ chosen }: { chosen: number }) => (
    <div style={{ ...container, overflow: 'auto', width: '200px', height: '100px', margin: 0 }}>
      <SelectionIndicator />
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 200px)' }}>
        {Array.from({ length: 30 }, (_, index) => (
          <button
            key={index}
            type="button"
            aria-pressed={chosen === index}
            style={{ height: '40px' }}
          >
            {index}
          </button>
        ))}
      </div>
    </div>
  )
  const { host, render } = await mount(<List chosen={0} />)
  await until(() => aligns(host))
  const scroller = host.firstElementChild as HTMLElement
  scroller.scrollTo(250, 280)
  await render(<List chosen={22} />)
  await until(() => aligns(host))
  scroller.scrollTo(0, 0)
  for (let i = 0; i < 3; i++) await frame()
  expect(aligns(host)).toBe(true)
})

test('hides when nothing is selected or the selection is hidden', async () => {
  const { host, render } = await mount(
    <Row
      first={60}
      chosen={null}
    />
  )
  for (let i = 0; i < 3; i++) await frame()
  expect(mark(host).hidden).toBe(true)
  expect(mark(host)).not.toHaveAttribute('data-rad-indicator-target')
  await render(
    <Row
      first={60}
      chosen={2}
    />
  )
  await until(() => aligns(host))
  await render(
    <Row
      first={60}
      chosen={2}
      hide
    />
  )
  await until(() => mark(host).hidden === true)
  expect(mark(host)).not.toHaveAttribute('data-rad-indicator-target')
})

function Letters({ chosen }: { chosen: number }) {
  return (
    <div style={{ ...container, display: 'flex', gap: '4px' }}>
      <SelectionIndicator
        selector="[data-chosen]"
        itemSelector="[data-letter]"
      />
      {['a', 'b', 'c', 'd'].map((letter, index) => (
        <span
          key={letter}
          data-letter=""
          data-chosen={chosen === index ? '' : undefined}
          aria-pressed={index === 0}
          style={{ width: `${20 + index * 10}px` }}
        >
          {letter}
        </span>
      ))}
    </div>
  )
}

test('a custom selector chooses which descendant it follows', async () => {
  const { host, render } = await mount(<Letters chosen={2} />),
    chosen = () => host.querySelector<HTMLElement>('[data-chosen]')!
  await until(() => aligns(host, chosen()))
  await render(<Letters chosen={3} />)
  await until(() => aligns(host, chosen()))
  expect(target(mark(host))[2]).toBe(50)
})

function Track(props: SelectionIndicatorProps & { chosen: number; mode?: 'system' | 'off' }) {
  const { chosen, mode, ...rest } = props
  return (
    <MotionProvider mode={mode}>
      <div
        style={{ ...container, display: 'flex', justifyContent: 'space-between', width: '900px' }}
      >
        <SelectionIndicator {...rest} />
        <button
          type="button"
          aria-pressed={chosen === 0}
          style={{ width: '40px' }}
        >
          A
        </button>
        <button
          type="button"
          aria-pressed={chosen === 1}
          style={{ width: '60px' }}
        >
          B
        </button>
      </div>
    </MotionProvider>
  )
}

test('motion: shows without animating, stretches a long move only with stretch, snaps when reduced, and cleans up', async () => {
  const first = await mount(<Track chosen={0} />)
  const tile = mark(first.host)
  const shown = record(tile)
  await until(() => aligns(first.host))
  for (let i = 0; i < 3; i++) await frame()
  shown.stop()
  // A busy page can show the tile before recording starts, so the last write counts too.
  for (const box of [...shown.boxes, lastBox(tile)]) expect(box).toEqual(target(tile))

  const move = async (props: SelectionIndicatorProps, chosen: number) => {
    const from = target(tile),
      flight = record(tile)
    await first.render(
      <Track
        {...props}
        chosen={chosen}
      />
    )
    await until(() => aligns(first.host))
    for (let i = 0; i < 3; i++) await frame()
    flight.stop()
    return { from, to: target(tile), boxes: flight.boxes }
  }

  const plain = await move({}, 1)
  expect(plain.boxes.length).toBeGreaterThan(10)
  for (const [, , width] of plain.boxes) {
    expect(width).toBeGreaterThan(40 - 0.5)
    expect(width).toBeLessThan(60 + 0.5)
  }

  await first.render(
    <Track
      stretch
      chosen={1}
    />
  )
  const stretched = await move({ stretch: true }, 0)
  const edges = ([x, , width]: number[]) => [x, x + width]
  const [startLeft, startRight] = edges(stretched.from),
    [endLeft, endRight] = edges(stretched.to)
  const widest = stretched.boxes.reduce((a, b) => (b[2] > a[2] ? b : a))
  expect(widest[2]).toBeGreaterThan(Math.max(40, 60) + 100)
  const [left, right] = edges(widest)
  // Travelling toward the start, the left edge leads.
  expect((left - startLeft) / (endLeft - startLeft)).toBeGreaterThan(
    (right - startRight) / (endRight - startRight)
  )

  await commands.emulatePreferences({ reducedMotion: 'reduce' })
  for (let i = 0; i < 3; i++) await frame()
  const reduced = await move({ stretch: true }, 1)
  for (const box of reduced.boxes)
    box.forEach((value, index) => expect(value).toBeCloseTo(reduced.to[index], 5))

  const written = record(tile)
  await act(async () => first.root.unmount())
  mounted.splice(0)
  first.host.remove()
  expect(tile.style.getPropertyValue('--_rad-indicator-x')).toBe('')
  for (let i = 0; i < 3; i++) await frame()
  written.stop()
  expect(written.boxes.every(box => box.every(Number.isNaN))).toBe(true)
})

const still = defineTheme({ id: 'still', name: 'Still', motion: { mode: 'off' } })
test('a theme with motion off snaps it unless MotionProvider turns motion back on', async () => {
  const { host, render } = await mount(
    <ThemeScope theme={still}>
      <Track chosen={0} />
    </ThemeScope>
  )
  const tile = mark(host)
  await until(() => aligns(host))
  const move = async (mode: 'system' | undefined, chosen: number) => {
    const flight = record(tile)
    await render(
      <ThemeScope theme={still}>
        <Track
          mode={mode}
          chosen={chosen}
        />
      </ThemeScope>
    )
    await until(() => aligns(host))
    for (let i = 0; i < 3; i++) await frame()
    flight.stop()
    return flight.boxes
  }
  for (const box of await move(undefined, 1)) expect(box).toEqual(target(tile))
  expect((await move('system', 0)).length).toBeGreaterThan(10)
})
