import { act, createRef, StrictMode } from 'react'
import { expect, test, vi } from 'vitest'
import { cdp, commands, userEvent } from 'vitest/browser'
import {
  Carousel,
  CarouselViewport,
  CarouselPrevious,
  CarouselNext,
  CarouselIndicators,
  CarouselAutoPlay,
  Input,
  useCarousel,
  type CarouselProps
} from '../../src/index.js'
import type { DistributiveOmit } from '../../src/internal/types.js'
import { mount, click, key, pause } from './familyHarness.js'
const items = [
  {
    value: 'atlas',
    label: 'Atlas',
    children: (
      <div className="relative h-32 p-4">
        <p>Atlas research</p>
        <span
          aria-hidden="true"
          data-test="drag-target"
          style={{ position: 'absolute', right: 16, top: 16, width: 16, height: 16 }}
        />
        <Input
          aria-label="Atlas notes"
          defaultValue="Retain this draft"
        />
      </div>
    )
  },
  { value: 'harbor', label: 'Harbor', children: <div className="h-32 p-4">Harbor research</div> },
  { value: 'orchard', label: 'Orchard', children: <div className="h-32 p-4">Orchard research</div> }
]
function Sample(
  props: DistributiveOmit<CarouselProps, 'aria-label' | 'items'> &
    Partial<Pick<CarouselProps, 'items'>>
) {
  return (
    <Carousel
      aria-label="Research"
      items={items}
      style={{ width: 320 }}
      {...props}
    >
      <CarouselViewport data-test="viewport" />
      <CarouselPrevious>Previous</CarouselPrevious>
      <CarouselNext>Next</CarouselNext>
      <CarouselIndicators />
      <CarouselAutoPlay />
    </Carousel>
  )
}
const viewport = (host: ParentNode) =>
  host.querySelector<HTMLDivElement>('[data-slot~="carousel-viewport"]')!
const next = (host: ParentNode) =>
  host.querySelector<HTMLButtonElement>('[data-slot~="carousel-next"]')!
const selected = (host: ParentNode) =>
  host.querySelector<HTMLElement>('[data-slot~="carousel-slide"][data-selected]')?.dataset
    .radCarouselValue
async function aligned(host: ParentNode, value: string) {
  await vi.waitFor(() => {
    expect(selected(host)).toBe(value)
    const root = viewport(host).getBoundingClientRect(),
      slide = host
        .querySelector<HTMLElement>(`[data-rad-carousel-value="${value}"]`)!
        .getBoundingClientRect()
    expect(Math.abs(slide.left - root.left)).toBeLessThan(1)
  })
}
test('SSR hydration retains native hosts, refs, n of m labels and actual scroll-snap CSS', async () => {
  const ref = createRef<HTMLElement>(),
    scrollRef = createRef<HTMLDivElement>()
  const { host } = await mount(
    <StrictMode>
      <Carousel
        aria-label="Gallery"
        items={items}
        ref={ref}
        style={{ width: 320, '--rad-carousel-gap': '20px' }}
      >
        <CarouselViewport
          ref={scrollRef}
          aria-label="Study slides"
        />
        <CarouselNext>Next</CarouselNext>
      </Carousel>
    </StrictMode>,
    true
  )
  expect(ref.current?.tagName).toBe('SECTION')
  expect(scrollRef.current).toBe(viewport(host))
  expect(scrollRef.current).toHaveAccessibleName('Study slides')
  expect(getComputedStyle(viewport(host)).scrollSnapType).toBe('x mandatory')
  expect(getComputedStyle(ref.current!).gap).toBe('20px')
  expect(host.querySelector('[data-rad-carousel-value="atlas"]')?.getAttribute('aria-label')).toBe(
    'Atlas, 1 of 3'
  )
  expect(host.querySelector('[data-rad-carousel-value="harbor"]')?.hasAttribute('inert')).toBe(true)
})
test('next, previous and indicators select without moving action focus; drafts survive navigation', async () => {
  const { host } = await mount(<Sample />),
    input = host.querySelector<HTMLInputElement>('input')!
  await act(async () => userEvent.fill(input, 'Saved draft'))
  await click(next(host))
  await aligned(host, 'harbor')
  expect(document.activeElement).toBe(next(host))
  await click(host.querySelector<HTMLButtonElement>('[data-slot~="carousel-previous"]')!)
  await aligned(host, 'atlas')
  expect(input.value).toBe('Saved draft')
  const dot = host.querySelector<HTMLButtonElement>('[aria-label="Show slide 3 of 3"]')!
  await click(dot)
  await aligned(host, 'orchard')
  expect(dot.getAttribute('aria-current')).toBe('true')
  expect(dot.getAttribute('data-selected')).toBe('')
  expect(host.querySelectorAll('[aria-current="true"]')).toHaveLength(1)
  expect(host.querySelectorAll('[aria-current][data-selected]')).toHaveLength(1)
  const first = host.querySelector<HTMLButtonElement>('[aria-label="Show slide 1 of 3"]')!
  await expect
    .poll(() => getComputedStyle(dot).backgroundColor)
    .not.toBe(getComputedStyle(first).backgroundColor)
  expect(next(host).disabled).toBe(true)
})
test('viewport arrows, Home and End obey RTL and leave nested control keys native', async () => {
  const { host } = await mount(<Sample dir="rtl" />),
    scroll = viewport(host)
  await act(async () => scroll.focus())
  await key('{ArrowLeft}')
  await aligned(host, 'harbor')
  await key('{End}')
  await aligned(host, 'orchard')
  await key('{Home}')
  await aligned(host, 'atlas')
  const input = host.querySelector<HTMLInputElement>('input')!
  await act(async () => input.focus())
  await key('{ArrowLeft}')
  expect(selected(host)).toBe('atlas')
})
test('real mouse drag and touch swipe use the native scroll viewport', async () => {
  const changes = vi.fn(),
    { host } = await mount(<Sample onValueChange={changes} />)
  viewport(host).id = 'carousel-native-proof'
  viewport(host).style.setProperty('scroll-snap-type', 'x proximity', 'important')
  const authoredSnap = viewport(host).style.getPropertyValue('scroll-snap-type')
  await act(async () =>
    commands.dragHandle('#carousel-native-proof [data-test=drag-target]', -230, false, false)
  )
  await aligned(host, 'harbor')
  expect(changes).toHaveBeenCalledWith('harbor')
  expect(viewport(host).style.getPropertyValue('scroll-snap-type')).toBe(authoredSnap)
  expect(viewport(host).style.getPropertyPriority('scroll-snap-type')).toBe('important')
  await act(async () => commands.scrollViewport('#carousel-native-proof', 230, 0, true))
  await aligned(host, 'orchard')
})
async function mountOpenable() {
  const opened = vi.fn()
  const { host } = await mount(
    <Sample
      items={[
        {
          value: 'atlas',
          label: 'Atlas',
          children: (
            <div className="relative h-32 p-4">
              <button
                type="button"
                data-test="open"
                onClick={opened}
              >
                Open Atlas
              </button>
              <span
                data-test="drag-target"
                style={{ position: 'absolute', right: 16, top: 16, width: 16, height: 16 }}
              />
            </div>
          )
        },
        ...items.slice(1)
      ]}
    />
  )
  const scroll = viewport(host)
  return {
    host,
    scroll,
    opened,
    open: host.querySelector<HTMLButtonElement>('[data-test=open]')!,
    drag: (x: number, y = 0, cancel = false) =>
      act(async () => commands.dragHandle('[data-test=drag-target]', x, cancel, false, y)),
    atRest: () => {
      expect(scroll.scrollLeft).toBe(0)
      expect(scroll.hasAttribute('data-dragging')).toBe(false)
      expect(scroll.style.scrollSnapType).toBe('')
    }
  }
}
test('a press released outside the viewport ends there, and the next press starts anew', async () => {
  const { host, scroll, opened, open, drag, atRest } = await mountOpenable()
  await drag(0, 300)
  for (const x of [200, 100])
    await act(async () => userEvent.hover(scroll, { position: { x, y: 100 }, force: true }))
  atRest()
  await click(open)
  expect(opened).toHaveBeenCalledTimes(1)
  await drag(0, 300)
  // The page can move a button under a still pointer, so a press arrives without a move before it.
  const { x, y } = await commands.contextTouchPoint('[data-test=open]')
  const mouse = { button: 'left', buttons: 1, clickCount: 1 } as const
  await act(async () => {
    await cdp().send('Input.dispatchMouseEvent', { ...mouse, type: 'mousePressed', x, y })
    await cdp().send('Input.dispatchMouseEvent', { ...mouse, type: 'mouseMoved', x: x + 20, y })
  })
  atRest()
  await act(async () => {
    await cdp().send('Input.dispatchMouseEvent', { ...mouse, type: 'mouseReleased', x, y })
  })
  expect(opened).toHaveBeenCalledTimes(2)
  // The drags down selected text, which a press would pick up as the browser's own drag on Linux.
  getSelection()?.removeAllRanges()
  await drag(-230)
  await aligned(host, 'harbor')
  expect(scroll.style.scrollSnapType).toBe('')
})
test('a cancelled drag settles and leaves the next activation of a slide control alone', async () => {
  const { host, opened, open, drag, atRest } = await mountOpenable()
  window.addEventListener('pointercancel', () => open.click(), { once: true })
  await drag(-60, 0, true)
  expect(opened).toHaveBeenCalledTimes(1)
  await aligned(host, 'atlas')
  atRest()
})
test('a drag goes on and swallows its click when a finger lands or the capture is taken', async () => {
  const { scroll, opened, open } = await mountOpenable()
  const { x, y } = await commands.contextTouchPoint('[data-test=drag-target]')
  const mouse = (type: 'mousePressed' | 'mouseMoved' | 'mouseReleased', at: number) =>
    act(async () => {
      const buttons = type === 'mouseReleased' ? 0 : 1
      await cdp().send('Input.dispatchMouseEvent', {
        type,
        x: at,
        y,
        button: 'left',
        buttons,
        clickCount: 1
      })
    })
  await mouse('mousePressed', x)
  await mouse('mouseMoved', x - 50)
  expect(scroll.scrollLeft).toBe(50)
  await act(async () => {
    scroll.dispatchEvent(
      new PointerEvent('pointerdown', {
        bubbles: true,
        pointerId: 99,
        pointerType: 'touch',
        buttons: 1
      })
    )
  })
  await mouse('mouseMoved', x - 100)
  expect(scroll.scrollLeft).toBe(100)
  // Another owner takes the pointer, and the release then lands on a control in the slide.
  await act(async () => {
    window.addEventListener(
      'pointermove',
      event => document.body.setPointerCapture(event.pointerId),
      { once: true }
    )
  })
  await mouse('mouseMoved', x - 90)
  await mouse('mouseMoved', x - 80)
  await mouse('mouseReleased', x - 80)
  await act(async () => open.click())
  expect(opened).not.toHaveBeenCalled()
})
test('controlled requests may be refused and native scroll restores the owned selection', async () => {
  const changes = vi.fn(),
    { host, render } = await mount(
      <Sample
        value="atlas"
        onValueChange={changes}
      />
    )
  await click(next(host))
  expect(changes).toHaveBeenCalledWith('harbor')
  expect(selected(host)).toBe('atlas')
  changes.mockClear()
  await act(async () => viewport(host).scrollTo({ left: 320, behavior: 'instant' }))
  await vi.waitFor(() => expect(changes).toHaveBeenCalledTimes(1))
  await aligned(host, 'atlas')
  await render(
    <Sample
      value="orchard"
      onValueChange={changes}
    />
  )
  await aligned(host, 'orchard')
  expect(changes).toHaveBeenCalledTimes(1)
})
test('autoplay is off by default and pauses for hover, focus and reduced motion', async () => {
  const changes = vi.fn(),
    { host, render } = await mount(
      <Sample
        interval={1000}
        onValueChange={changes}
      />
    )
  await pause(1100)
  expect(changes).not.toHaveBeenCalled()
  await render(
    <Sample
      interval={1000}
      autoPlay
      onValueChange={changes}
    />
  )
  await act(async () => userEvent.hover(viewport(host)))
  await pause(1100)
  expect(changes).not.toHaveBeenCalled()
  await act(async () => userEvent.unhover(viewport(host)))
  await act(async () => viewport(host).focus())
  await pause(1100)
  expect(changes).not.toHaveBeenCalled()
  await act(async () => viewport(host).blur())
  await commands.emulatePreferences({ reducedMotion: 'reduce' })
  await pause(1100)
  expect(changes).not.toHaveBeenCalled()
  await commands.emulatePreferences({ reducedMotion: 'no-preference' })
  await vi.waitFor(() => expect(changes).toHaveBeenCalledWith('harbor'), { timeout: 2000 })
})
test('explicit navigation stops playback and reduced motion snaps without smooth scrolling', async () => {
  await commands.emulatePreferences({ reducedMotion: 'reduce', forcedColors: 'active' })
  const { host } = await mount(
    <Sample
      autoPlay
      interval={1000}
      dir="rtl"
    />
  )
  await click(next(host))
  await aligned(host, 'harbor')
  expect(host.querySelector('[data-slot~="carousel-auto-play"]')?.textContent).toBe('Play slides')
  expect(host.querySelector('section')?.hasAttribute('data-playing')).toBe(false)
})
test('caller cancellation wins; hooks are absent outside and empty collections stay safe', async () => {
  function Outside() {
    expect(useCarousel()).toBeNull()
    return null
  }
  await mount(<Outside />)
  const { host } = await mount(
    <Carousel
      aria-label="Empty"
      items={[]}
    >
      <CarouselViewport />
      <CarouselPrevious>Previous</CarouselPrevious>
      <CarouselNext>Next</CarouselNext>
      <CarouselIndicators />
    </Carousel>
  )
  expect(next(host).disabled).toBe(true)
  expect(host.querySelectorAll('[data-slot~="carousel-slide"]').length).toBe(0)
  const cancelled = await mount(
    <Carousel
      aria-label="Research"
      items={items}
    >
      <CarouselViewport />
      <CarouselNext onClick={event => event.preventDefault()}>Next</CarouselNext>
    </Carousel>
  )
  await click(next(cancelled.host))
  expect(selected(cancelled.host)).toBe('atlas')
})
test('the autoplay action names its next action and the hook exposes selection only', async () => {
  function Counter() {
    const state = useCarousel()
    return (
      <button
        type="button"
        data-test="counter"
        data-keys={Object.keys(state ?? {})
          .sort()
          .join(' ')}
        onClick={() => state?.setValue('orchard')}
      >
        {state ? `${state.index + 1} / ${state.count}` : ''}
      </button>
    )
  }
  const { host } = await mount(
    <Carousel
      aria-label="Highlights"
      items={items}
      autoPlay
      interval={60000}
      style={{ width: 320 }}
    >
      <CarouselViewport />
      <Counter />
      <CarouselIndicators controlSize="small" />
      <CarouselAutoPlay
        playLabel="Resume highlights"
        pauseLabel="Stop highlights"
      />
    </Carousel>
  )
  const action = host.querySelector<HTMLButtonElement>('[data-slot~="carousel-auto-play"]')!,
    counter = host.querySelector<HTMLButtonElement>('[data-test="counter"]')!
  // The pointer can rest where an earlier test clicked; hovering pauses rotation.
  await act(async () => userEvent.unhover(host.querySelector('section')!))
  expect(action).toHaveAccessibleName('Stop highlights')
  expect(action.hasAttribute('aria-pressed')).toBe(false)
  await vi.waitFor(() =>
    expect(host.querySelector('section')?.hasAttribute('data-playing')).toBe(true)
  )
  await click(action)
  expect(action).toHaveAccessibleName('Resume highlights')
  expect(host.querySelector('section')?.hasAttribute('data-playing')).toBe(false)
  expect(counter.dataset.keys).toBe('count index setValue value')
  await click(counter)
  await aligned(host, 'orchard')
  expect(counter.textContent).toBe('3 / 3')
  const dots = host.querySelectorAll('[data-slot~="carousel-indicators"] button')
  expect([...dots].every(dot => dot.getAttribute('data-control-size') === 'small')).toBe(true)
})

test('uncontrolled selection follows the available slides without requesting a user edit', async () => {
  const change = vi.fn()
  const carousel = (slides: typeof items) => (
    <Carousel
      aria-label="Research"
      items={slides}
      onValueChange={change}
      style={{ width: 320 }}
    >
      <CarouselViewport />
      <CarouselNext>Next</CarouselNext>
      <CarouselIndicators />
    </Carousel>
  )
  const { host, render } = await mount(carousel([]))
  await render(carousel(items))
  await aligned(host, 'atlas')
  await click(next(host))
  await aligned(host, 'harbor')
  await render(carousel([items[2]!, items[0]!, items[1]!]))
  await aligned(host, 'harbor')
  await render(carousel([items[2]!, items[0]!]))
  await aligned(host, 'orchard')
  await render(carousel([]))
  expect(selected(host)).toBeUndefined()
  expect(next(host)).toBeDisabled()
  await render(carousel(items))
  await aligned(host, 'atlas')
  expect(change.mock.calls).toEqual([['harbor']])
})

test('explicit null selection survives a reorder for both ownership modes', async () => {
  for (const owner of [{ value: null }, { defaultValue: null }]) {
    const change = vi.fn()
    const view = (slides: typeof items) => (
      <Carousel
        aria-label="Gallery"
        items={slides}
        onValueChange={change}
        {...owner}
      >
        <CarouselViewport />
      </Carousel>
    )
    const { host, render } = await mount(view(items))
    expect(selected(host)).toBeUndefined()
    await render(view([...items].reverse()))
    await pause(250)
    expect(change).not.toHaveBeenCalled()
    expect(selected(host)).toBeUndefined()
  }
})

test('a selection callback retained by a consumer uses the current collection', async () => {
  const change = vi.fn()
  const retained = createRef<((value: string) => void) | null>()
  function Remember() {
    const carousel = useCarousel()!
    return (
      <button
        type="button"
        onClick={() => {
          retained.current = carousel.setValue
        }}
      >
        Remember
      </button>
    )
  }
  const view = (slides: typeof items) => (
    <Carousel
      aria-label="Gallery"
      items={slides}
      onValueChange={change}
    >
      <CarouselViewport />
      <Remember />
    </Carousel>
  )
  const { host, render } = await mount(view([]))
  await click(host.querySelector('button')!)
  await render(view(items))
  await act(async () => retained.current!('orchard'))
  expect(selected(host)).toBe('orchard')
  expect(change.mock.calls).toEqual([['orchard']])
})
