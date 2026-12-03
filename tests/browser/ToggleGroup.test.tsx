import { act, createRef, StrictMode, useRef, useState, type ReactNode } from 'react'
import { createRoot, hydrateRoot, type Root } from 'react-dom/client'
import { renderToString } from 'react-dom/server'
import { afterEach, expect, test, vi } from 'vitest'
import { commands, userEvent } from 'vitest/browser'
import { Button, ToggleGroup, ToggleGroupItem, ThemeScope, defineTheme } from '../../src/index.js'
import { MotionProvider } from '../../src/motion/react.js'
import { CompositeFocusContext, useRovingFocus } from '../../src/react/useRovingFocus.js'
import type {} from './mediaCommands.js'
import type {} from './touchCommands.js'
import '../../.storybook/styles.css'
vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
const roots: Root[] = [],
  hosts: HTMLElement[] = []
const strict = (children: ReactNode) => <StrictMode>{children}</StrictMode>
const frame = () => new Promise<void>(resolve => requestAnimationFrame(() => resolve()))
const until = (check: () => boolean) => expect.poll(check, { timeout: 3000 }).toBe(true)
async function mount(children: ReactNode, hydrate = false) {
  const host = document.createElement('div')
  document.body.append(host)
  hosts.push(host)
  if (hydrate) host.innerHTML = renderToString(strict(children))
  const original = host.querySelector('[data-slot~="toggle-group"]'),
    errors: unknown[] = []
  let root: Root
  await act(async () => {
    root = hydrate
      ? hydrateRoot(host, strict(children), { onRecoverableError: error => errors.push(error) })
      : createRoot(host)
    if (!hydrate) root.render(strict(children))
    roots.push(root)
  })
  return { host, root: root!, original, errors }
}
afterEach(async () => {
  for (const root of roots.splice(0)) await act(async () => root.unmount())
  hosts.splice(0).forEach(host => host.remove())
  await commands.emulatePreferences({ reducedMotion: 'no-preference', forcedColors: 'none' })
})
const group = (host: HTMLElement) =>
  host.querySelector<HTMLDivElement>('[data-slot~="toggle-group"]')!
const choices = (host: HTMLElement) =>
  Array.from(group(host).querySelectorAll<HTMLButtonElement>('button'))
const stops = (host: HTMLElement) => choices(host).filter(button => button.tabIndex === 0)
const mark = (host: HTMLElement) =>
  host.querySelector<HTMLElement>('[data-slot="toggle-group-indicator"]')!.parentElement!
function aligns(host: HTMLElement) {
  const panel = group(host),
    selected = panel.querySelector<HTMLButtonElement>('[aria-pressed="true"]')!,
    a = mark(host).getBoundingClientRect(),
    b = selected.getBoundingClientRect()
  const aligned =
    Math.abs(a.left - b.left) < 1 &&
    Math.abs(a.top - b.top) < 1 &&
    Math.abs(a.width - b.width) < 1 &&
    Math.abs(a.height - b.height) < 1
  return aligned
}

test('single toggles hydrate native Buttons, rove without selecting, activate with Space and retain logical state on form reset', async () => {
  const changes: (string | null)[] = [],
    ref = createRef<HTMLDivElement>(),
    itemRef = createRef<HTMLButtonElement>()
  const { host, original, errors } = await mount(
    <form>
      <input
        name="note"
        defaultValue="Original"
      />
      <ToggleGroup
        ref={ref}
        aria-label="Alignment"
        defaultValue="b"
        onValueChange={next => changes.push(next)}
      >
        <ToggleGroupItem
          value="a"
          ref={itemRef}
          name="format"
        >
          Alpha
        </ToggleGroupItem>
        <ToggleGroupItem value="b">Beta</ToggleGroupItem>
        <ToggleGroupItem
          value="c"
          disabled
        >
          Unavailable
        </ToggleGroupItem>
        <ToggleGroupItem value="d">Delta</ToggleGroupItem>
      </ToggleGroup>
      <button>After</button>
    </form>,
    true
  )
  const [a, b, c, d] = choices(host),
    input = host.querySelector('input')!,
    after = host.querySelector<HTMLButtonElement>('form > button')!
  expect(group(host)).toBe(original)
  expect(ref.current).toBe(original)
  expect(itemRef.current).toBe(a)
  expect(errors).toEqual([])
  expect(changes).toEqual([])
  expect(stops(host)).toEqual([b])
  expect(c).toBeDisabled()
  expect(a.type).toBe('button')
  await act(async () => input.focus())
  await act(async () => userEvent.keyboard('{Tab}'))
  expect(b).toHaveFocus()
  await act(async () => userEvent.keyboard('{ArrowRight}'))
  expect(d).toHaveFocus()
  await act(async () => userEvent.keyboard('{ArrowRight}'))
  expect(a).toHaveFocus()
  expect(changes).toEqual([])
  expect(b).toHaveAttribute('aria-pressed', 'true')
  await act(async () => userEvent.keyboard(' '))
  expect(changes).toEqual(['a'])
  expect(a).toHaveAttribute('aria-pressed', 'true')
  expect(b).toHaveAttribute('aria-pressed', 'false')
  input.value = 'Edited'
  await act(async () => host.querySelector('form')!.reset())
  expect(input.value).toBe('Original')
  expect(a).toHaveAttribute('aria-pressed', 'true')
  expect(new FormData(host.querySelector('form')!).get('format')).toBe(null)
  await act(async () => userEvent.keyboard(' '))
  expect(changes).toEqual(['a', null])
  expect(choices(host).every(button => button.getAttribute('aria-pressed') === 'false')).toBe(true)
  await act(async () => userEvent.keyboard('{Tab}'))
  expect(after).toHaveFocus()
  await act(async () => userEvent.keyboard('{Shift>}{Tab}{/Shift}'))
  expect(a).toHaveFocus()
  expect(stops(host)).toHaveLength(1)
})

test('variant chooses the segmented treatment and its indicator', async () => {
  const { host } = await mount(
    <>
      <ToggleGroup
        aria-label="View"
        variant="segmented"
        defaultValue="b"
        motion="off"
      >
        <ToggleGroupItem value="a">Alpha</ToggleGroupItem>
        <ToggleGroupItem value="b">Beta</ToggleGroupItem>
      </ToggleGroup>
      <ToggleGroup
        aria-label="Formatting"
        defaultValue="bold"
      >
        <ToggleGroupItem value="bold">Bold</ToggleGroupItem>
      </ToggleGroup>
    </>
  )
  const [segmented, buttons] = Array.from(
    host.querySelectorAll<HTMLDivElement>('[data-slot~="toggle-group"]')
  )
  expect(segmented).toHaveAttribute('data-variant', 'segmented')
  expect(segmented).not.toHaveAttribute('variant')
  expect(buttons).toHaveAttribute('data-variant', 'buttons')
  expect(buttons.querySelector('[data-slot="toggle-group-indicator"]')).toBeNull()
  await until(() => aligns(host))
  await act(async () => userEvent.click(segmented.querySelector('button')!))
  await until(() => aligns(host))
})

test('data-selected marks pressed items beside aria-pressed in single and multiple groups', async () => {
  const { host } = await mount(
    <>
      <ToggleGroup
        aria-label="Alignment"
        defaultValue="b"
      >
        <ToggleGroupItem value="a">Alpha</ToggleGroupItem>
        <ToggleGroupItem value="b">Beta</ToggleGroupItem>
      </ToggleGroup>
      <ToggleGroup
        aria-label="Formatting"
        type="multiple"
        defaultValue={['bold']}
      >
        <ToggleGroupItem value="bold">Bold</ToggleGroupItem>
        <ToggleGroupItem value="italic">Italic</ToggleGroupItem>
      </ToggleGroup>
    </>
  )
  const [alpha, beta, bold, italic] = Array.from(host.querySelectorAll('button'))
  for (const item of [alpha, beta, bold, italic]) expect(item).not.toHaveAttribute('data-state')
  expect(beta).toHaveAttribute('data-selected', '')
  expect(beta).toHaveAttribute('aria-pressed', 'true')
  expect(alpha).not.toHaveAttribute('data-selected')
  expect(alpha).toHaveAttribute('aria-pressed', 'false')
  await act(async () => userEvent.click(alpha))
  expect(alpha).toHaveAttribute('data-selected', '')
  expect(beta).not.toHaveAttribute('data-selected')
  await act(async () => userEvent.click(italic))
  expect(bold).toHaveAttribute('data-selected', '')
  expect(italic).toHaveAttribute('data-selected', '')
  expect(italic).toHaveAttribute('aria-pressed', 'true')
  await act(async () => userEvent.click(bold))
  expect(bold).not.toHaveAttribute('data-selected')
  expect(bold).toHaveAttribute('aria-pressed', 'false')
})

test('multiple selection, controlled refusal, consumer cancellation and disabled requests have one owner', async () => {
  const changes = vi.fn(),
    clicks = vi.fn()
  const parts = (
    <>
      <ToggleGroupItem value="a">Alpha</ToggleGroupItem>
      <ToggleGroupItem value="b">Beta</ToggleGroupItem>
      <ToggleGroupItem
        value="c"
        onClick={event => {
          clicks()
          event.preventDefault()
        }}
      >
        Cancelled
      </ToggleGroupItem>
    </>
  )
  const { host, root } = await mount(
    <ToggleGroup
      key="local"
      aria-label="Formatting"
      type="multiple"
      defaultValue={['a']}
      onValueChange={changes}
    >
      {parts}
    </ToggleGroup>
  )
  await act(async () => userEvent.click(choices(host)[1]))
  expect(changes.mock.calls).toEqual([[['a', 'b']]])
  expect(choices(host)[0]).toHaveAttribute('aria-pressed', 'true')
  expect(choices(host)[1]).toHaveAttribute('aria-pressed', 'true')
  await act(async () => userEvent.click(choices(host)[2]))
  expect(clicks).toHaveBeenCalledOnce()
  expect(changes).toHaveBeenCalledOnce()
  const controlled = (value: string[], disabled = false) => (
    <ToggleGroup
      key="owned"
      aria-label="Formatting"
      type="multiple"
      value={value}
      disabled={disabled}
      onValueChange={changes}
    >
      {parts}
    </ToggleGroup>
  )
  await act(async () => root.render(strict(controlled(['a']))))
  changes.mockClear()
  await act(async () => userEvent.click(choices(host)[1]))
  expect(changes.mock.calls).toEqual([[['a', 'b']]])
  expect(choices(host)[1]).toHaveAttribute('aria-pressed', 'false')
  await act(async () => root.render(strict(controlled(['b']))))
  expect(changes).toHaveBeenCalledOnce()
  expect(choices(host)[1]).toHaveAttribute('aria-pressed', 'true')
  await act(async () => root.render(strict(controlled(['b'], true))))
  await act(async () =>
    choices(host)[0].dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }))
  )
  expect(changes).toHaveBeenCalledOnce()
  await expect.poll(() => stops(host)).toHaveLength(0)
})

test('orientation, native RTL, non-looping edges, dynamic fieldsets and consumer keyboard cancellation preserve one tab stop', async () => {
  const view = (
    orientation: 'horizontal' | 'vertical' = 'horizontal',
    dir: 'ltr' | 'rtl' = 'rtl',
    cancel = false
  ) => (
    <fieldset>
      <legend>Editor</legend>
      <ToggleGroup
        aria-label="View"
        orientation={orientation}
        dir={dir}
        loop={false}
        defaultValue="a"
        onKeyDown={event => {
          if (cancel) event.preventDefault()
        }}
      >
        <ToggleGroupItem value="a">Alpha</ToggleGroupItem>
        <ToggleGroupItem value="b">Beta</ToggleGroupItem>
        <ToggleGroupItem value="c">Gamma</ToggleGroupItem>
      </ToggleGroup>
    </fieldset>
  )
  const { host, root } = await mount(view()),
    [a, b, c] = choices(host)
  await act(async () => a.focus())
  await act(async () => userEvent.keyboard('{ArrowLeft}'))
  expect(b).toHaveFocus()
  await act(async () => userEvent.keyboard('{End}'))
  expect(c).toHaveFocus()
  await act(async () => userEvent.keyboard('{ArrowLeft}'))
  expect(c).toHaveFocus()
  await act(async () => userEvent.keyboard('{Home}'))
  expect(a).toHaveFocus()
  await act(async () => userEvent.keyboard('{ArrowRight}'))
  expect(a).toHaveFocus()
  await act(async () => root.render(strict(view('vertical'))))
  await act(async () => userEvent.keyboard('{ArrowDown}'))
  expect(b).toHaveFocus()
  await act(async () => root.render(strict(view('vertical', 'ltr', true))))
  await act(async () => userEvent.keyboard('{ArrowDown}'))
  expect(b).toHaveFocus()
  const fieldset = host.querySelector('fieldset')!
  await act(async () => {
    fieldset.disabled = true
  })
  await until(() => stops(host).length === 0)
  await act(async () => {
    fieldset.disabled = false
  })
  await until(() => stops(host).length === 1)
  await act(async () => {
    a.disabled = true
  })
  await until(() => stops(host)[0] !== a)
  expect(stops(host)).toHaveLength(1)
  await act(async () => {
    a.disabled = false
  })
  await until(() => stops(host).length === 1)
})

function Composite({ children }: { children: ReactNode }) {
  const host = useRef<HTMLDivElement>(null),
    roving = useRovingFocus({
      host,
      selector: 'button',
      scope: '[data-composite-proof]',
      orientation: 'horizontal',
      loop: true
    })
  return (
    <CompositeFocusContext.Provider value="[data-composite-proof]">
      <div
        ref={host}
        role="toolbar"
        tabIndex={-1}
        aria-label="Editor"
        data-composite-proof=""
        onFocus={roving.onFocus}
        onBlur={roving.onBlur}
        onKeyDown={roving.onKeyDown}
      >
        <Button>Before</Button>
        {children}
        <Button>After</Button>
      </div>
    </CompositeFocusContext.Provider>
  )
}
test('a surrounding composite owns nested ToggleGroup tab stops without changing pressed semantics', async () => {
  const { host } = await mount(
      <>
        <Composite>
          <ToggleGroup
            aria-label="Formatting"
            defaultValue="b"
          >
            <ToggleGroupItem value="a">Alpha</ToggleGroupItem>
            <ToggleGroupItem value="b">Beta</ToggleGroupItem>
          </ToggleGroup>
        </Composite>
        <button>Done</button>
      </>
    ),
    toolbar = host.querySelector('[role="toolbar"]')!,
    buttons = Array.from(toolbar.querySelectorAll<HTMLButtonElement>('button'))
  await expect.poll(() => buttons.filter(button => button.tabIndex === 0)).toEqual([buttons[0]])
  await act(async () => buttons[0].focus())
  await act(async () => userEvent.keyboard('{ArrowRight}'))
  expect(buttons[1]).toHaveFocus()
  await act(async () => userEvent.keyboard(' '))
  expect(buttons[1]).toHaveAttribute('aria-pressed', 'true')
  expect(buttons[2]).toHaveAttribute('aria-pressed', 'false')
  await act(async () => userEvent.keyboard('{ArrowRight}'))
  expect(buttons[2]).toHaveFocus()
  expect(buttons.filter(button => button.tabIndex === 0)).toEqual([buttons[2]])
  await act(async () => userEvent.keyboard('{Tab}'))
  expect(host.querySelector(':scope > button')).toHaveFocus()
})

function Yielding({ active }: { active: boolean }) {
  const host = useRef<HTMLDivElement>(null),
    roving = useRovingFocus({
      host,
      selector: 'button',
      scope: '[data-yield]',
      orientation: 'horizontal',
      loop: false,
      active
    })
  return (
    <div
      ref={host}
      role="toolbar"
      aria-label="Choices"
      tabIndex={-1}
      data-yield=""
      onFocus={roving.onFocus}
      onBlur={roving.onBlur}
      onKeyDown={roving.onKeyDown}
    >
      <button type="button">One</button>
      <button type="button">Two</button>
    </div>
  )
}
test('leaving roving ownership restores the browser tab order', async () => {
  const { host, root } = await mount(<Yielding active />)
  const buttons = () => Array.from(host.querySelectorAll('button'))
  await expect.poll(() => buttons().map(button => button.tabIndex)).toEqual([0, -1])
  await act(async () => root.render(strict(<Yielding active={false} />)))
  await expect.poll(() => buttons().map(button => button.tabIndex)).toEqual([0, 0])
})

test('the segmented indicator follows actual layout through borders, RTL, label resize and caller styling without a motion provider', async () => {
  const cleanup = vi.fn(),
    ref = vi.fn((node: HTMLDivElement | null) => (node ? cleanup : undefined))
  const view = (long = false, dir: 'ltr' | 'rtl' = 'ltr') => (
    <ToggleGroup
      ref={ref}
      aria-label="View"
      variant="segmented"
      defaultValue="b"
      dir={dir}
      motion="off"
      className="gap-7"
      style={{ border: '3px solid black', padding: '9px' }}
      parts={{ indicator: { className: 'rounded-none', style: { opacity: 0.7 } } }}
    >
      <ToggleGroupItem value="a">Alpha</ToggleGroupItem>
      <ToggleGroupItem value="b">{long ? 'A much longer Beta label' : 'Beta'}</ToggleGroupItem>
    </ToggleGroup>
  )
  const { host, root, original, errors } = await mount(view(), true)
  expect(errors).toEqual([])
  expect(group(host)).toBe(original)
  await until(() => aligns(host))
  expect(getComputedStyle(group(host)).gap).toBe('28px')
  expect(getComputedStyle(mark(host).firstElementChild!).borderRadius).toBe('0px')
  await act(async () => root.render(strict(view(true, 'rtl'))))
  await until(() => aligns(host))
  expect(mark(host).firstElementChild).toHaveStyle({ opacity: '0.7' })
  await commands.emulatePreferences({ forcedColors: 'active', reducedMotion: 'reduce' })
  expect(getComputedStyle(mark(host).firstElementChild!).outlineStyle).toBe('solid')
  expect(choices(host)[1]).toHaveAttribute('aria-pressed', 'true')
  await act(async () => userEvent.click(choices(host)[0]))
  await until(() => aligns(host))
  await act(async () => userEvent.click(choices(host)[0]))
  expect(mark(host).hidden).toBe(true)
  const cleaned = cleanup.mock.calls.length
  await act(async () => root.render(null))
  expect(cleanup).toHaveBeenCalledTimes(cleaned + 1)
})

test('indicator springs use the follow profile, react to reduced motion and theme off, and keep caller visual styles', async () => {
  const slow = defineTheme({
      id: 'slow-indicator',
      name: 'Slow indicator',
      motion: { interactions: { follow: { stiffness: 70, damping: 13 } } }
    }),
    fast = defineTheme({
      id: 'fast-indicator',
      name: 'Fast indicator',
      motion: { interactions: { follow: { stiffness: 700, damping: 40 } } }
    }),
    off = defineTheme({ id: 'off-indicator', name: 'Off indicator', motion: { mode: 'off' } })
  const content = (theme = slow, motion: 'inherit' | 'off' = 'inherit') => (
    <ThemeScope theme={theme}>
      <MotionProvider>
        <ToggleGroup
          aria-label="View"
          variant="segmented"
          defaultValue="a"
          motion={motion}
          parts={{ indicator: { style: { transform: 'rotate(1deg)' } } }}
        >
          <ToggleGroupItem value="a">Alpha</ToggleGroupItem>
          <ToggleGroupItem value="b">Beta</ToggleGroupItem>
        </ToggleGroup>
      </MotionProvider>
    </ThemeScope>
  )
  const first = await mount(content()),
    second = await mount(content(fast))
  await until(() => aligns(first.host) && aligns(second.host))
  const a = mark(first.host).getBoundingClientRect().left,
    b = mark(second.host).getBoundingClientRect().left
  await act(async () => {
    choices(first.host)[1].click()
    choices(second.host)[1].click()
  })
  for (let i = 0; i < 4; i++) await frame()
  const progress = (host: HTMLElement, start: number) =>
    (mark(host).getBoundingClientRect().left - start) /
    (choices(host)[1].getBoundingClientRect().left - start)
  expect(progress(second.host, b)).toBeGreaterThan(progress(first.host, a) + 0.1)
  await commands.emulatePreferences({ reducedMotion: 'reduce' })
  await until(() => aligns(first.host))
  await act(async () => choices(first.host)[0].click())
  for (let i = 0; i < 4; i++) {
    await frame()
    expect(aligns(first.host)).toBe(true)
  }
  await commands.emulatePreferences({ reducedMotion: 'no-preference' })
  await act(async () => first.root.render(strict(content(off))))
  await act(async () => choices(first.host)[1].click())
  await frame()
  expect(aligns(first.host)).toBe(true)
  await act(async () => first.root.render(strict(content(slow, 'off'))))
  await act(async () => choices(first.host)[0].click())
  await frame()
  expect(aligns(first.host)).toBe(true)
  expect((mark(first.host).firstElementChild as HTMLElement).style.transform).toBe('rotate(1deg)')
})

function DragFixture({
  id,
  orientation,
  dir,
  dragToSelect = true,
  onValueChange
}: {
  id: string
  orientation?: 'horizontal' | 'vertical'
  dir?: 'ltr' | 'rtl'
  dragToSelect?: boolean
  onValueChange?: (value: string | null) => void
}) {
  const [value, setValue] = useState<string | null>('a')
  return (
    <div id={id}>
      <ToggleGroup
        aria-label="Plan"
        variant="segmented"
        dragToSelect={dragToSelect}
        orientation={orientation}
        dir={dir}
        value={value}
        onValueChange={next => {
          onValueChange?.(next)
          setValue(next)
        }}
      >
        <ToggleGroupItem value="a">A</ToggleGroupItem>
        <ToggleGroupItem
          value="b"
          disabled
        >
          Bravo
        </ToggleGroupItem>
        <ToggleGroupItem value="c">Charlie and more</ToggleGroupItem>
        <ToggleGroupItem value="d">Delta</ToggleGroupItem>
      </ToggleGroup>
    </div>
  )
}
function dragDistance(source: Element, target: Element, vertical = false) {
  const from = source.getBoundingClientRect(),
    to = target.getBoundingClientRect()
  return vertical
    ? to.top + to.height / 2 - from.top - from.height / 2
    : to.left + to.width / 2 - from.left - from.width / 2
}

test('dragging the selected segment springs the indicator across enabled segments and selects on release', async () => {
  const onValueChange = vi.fn()
  const { host } = await mount(
    <MotionProvider>
      <DragFixture
        id="drag-segment"
        onValueChange={onValueChange}
      />
    </MotionProvider>
  )
  const root = group(host),
    [source, , target] = choices(host),
    indicator = mark(host)
  await until(() => aligns(host))
  const start = indicator.getBoundingClientRect(),
    targetWidth = target!.getBoundingClientRect().width,
    delta = dragDistance(source!, target!)
  let travel = 0,
    width = start.width,
    pressedWhileDragging: string | null = null
  const frames = new MutationObserver(() => {
    if (!root.hasAttribute('data-dragging')) return
    const rect = indicator.getBoundingClientRect()
    travel = Math.max(travel, rect.left - start.left)
    width = Math.max(width, rect.width)
    pressedWhileDragging =
      root.querySelector('[aria-pressed=true]')?.getAttribute('data-value') ?? null
  })
  frames.observe(indicator, { attributeFilter: ['style'] })
  try {
    await act(async () =>
      commands.dragHandle('#drag-segment [data-value=a]', delta, false, false, 0, 350)
    )
  } finally {
    frames.disconnect()
  }
  expect(travel).toBeGreaterThan(delta / 2)
  expect(width).toBeGreaterThan((start.width + targetWidth) / 2)
  expect(pressedWhileDragging).toBe('a')
  expect(target).toHaveAttribute('aria-pressed', 'true')
  expect(target).toHaveFocus()
  expect(root).not.toHaveAttribute('data-dragging')
  expect(onValueChange).toHaveBeenCalledExactlyOnceWith('c')
  await until(() => aligns(host))
})

test('drag selection skips disabled segments, restores the indicator on cancel and leaves plain clicks alone', async () => {
  const onValueChange = vi.fn()
  const { host, root } = await mount(
    <DragFixture
      id="drag-cancel"
      onValueChange={onValueChange}
    />
  )
  const [a, b, c, d] = choices(host),
    selector = '#drag-cancel [data-value=a]'
  await until(() => aligns(host))
  await act(async () => commands.dragHandle(selector, dragDistance(a!, d!), true, false))
  expect(a).toHaveAttribute('aria-pressed', 'true')
  expect(group(host)).not.toHaveAttribute('data-dragging')
  await until(() => aligns(host))
  expect(onValueChange).not.toHaveBeenCalled()
  // Releasing over the disabled segment chooses the nearest enabled one instead.
  await act(async () => commands.dragHandle(selector, dragDistance(a!, b!) + 1, false, false))
  expect(b).toHaveAttribute('aria-pressed', 'false')
  expect(onValueChange).not.toHaveBeenCalledWith('b')
  onValueChange.mockClear()
  const pressed = () => group(host).querySelector('[aria-pressed=true]')!
  await act(async () => userEvent.click(d!))
  expect(d).toHaveAttribute('aria-pressed', 'true')
  expect(onValueChange).toHaveBeenCalledExactlyOnceWith('d')
  await act(async () => userEvent.click(d!))
  expect(group(host).querySelector('[aria-pressed=true]')).toBeNull()
  await act(async () => userEvent.click(c!))
  expect(pressed()).toBe(c)
  await act(async () =>
    root.render(
      strict(
        <DragFixture
          id="drag-cancel"
          dragToSelect={false}
        />
      )
    )
  )
  await act(async () =>
    commands.dragHandle('#drag-cancel [data-value=c]', dragDistance(c!, d!), false, false)
  )
  expect(pressed()).toBe(c)
})

for (const orientation of ['horizontal', 'vertical'] as const) {
  test(`touch drags select segments in a ${orientation} RTL group with reduced motion`, async () => {
    await commands.emulatePreferences({ reducedMotion: 'reduce' })
    const { host } = await mount(
      <MotionProvider>
        <DragFixture
          id="drag-touch"
          orientation={orientation}
          dir="rtl"
        />
      </MotionProvider>
    )
    const vertical = orientation === 'vertical',
      [a, , c] = choices(host),
      delta = dragDistance(a!, c!, vertical)
    await until(() => aligns(host))
    await act(async () =>
      commands.dragHandle(
        '#drag-touch [data-value=a]',
        vertical ? 0 : delta,
        false,
        true,
        vertical ? delta : 0
      )
    )
    expect(c).toHaveAttribute('aria-pressed', 'true')
    await until(() => aligns(host))
  })
}

test('drag selection lands under the pointer in a scaled group and never on a fieldset-disabled segment', async () => {
  const { host } = await mount(
    <div style={{ scale: '0.5', transformOrigin: '0 0' }}>
      <DragFixture id="drag-scaled" />
    </div>
  )
  const [a, , , d] = choices(host)
  await act(async () =>
    commands.dragHandle('#drag-scaled [data-value=a]', dragDistance(a!, d!), false, false)
  )
  expect(d).toHaveAttribute('aria-pressed', 'true')
  const fenced = await mount(
    <ToggleGroup
      id="drag-fieldset"
      aria-label="Plan"
      variant="segmented"
      dragToSelect
      defaultValue="a"
    >
      <ToggleGroupItem value="a">Alpha</ToggleGroupItem>
      <fieldset
        disabled
        style={{ display: 'contents' }}
      >
        <ToggleGroupItem value="b">Bravo</ToggleGroupItem>
      </fieldset>
      <ToggleGroupItem value="c">Charlie</ToggleGroupItem>
    </ToggleGroup>
  )
  const [alpha, bravo] = choices(fenced.host)
  expect(bravo).toBeDisabled()
  await act(async () =>
    commands.dragHandle('#drag-fieldset [data-value=a]', dragDistance(alpha!, bravo!), false, false)
  )
  expect(bravo).toHaveAttribute('aria-pressed', 'false')
})

test('drag selection leaves keyboard focus and selection unchanged', async () => {
  const run = async (dragToSelect: boolean) => {
    const onValueChange = vi.fn()
    const { host } = await mount(
      <>
        <button>Before</button>
        <DragFixture
          id={`drag-keys-${dragToSelect}`}
          dragToSelect={dragToSelect}
          onValueChange={onValueChange}
        />
      </>
    )
    const before = host.querySelector<HTMLButtonElement>(':scope > button')!,
      root = group(host),
      steps: string[] = []
    const record = () => {
      expect(root).not.toHaveAttribute('data-dragging')
      expect(stops(host)).toHaveLength(1)
      steps.push(
        `${document.activeElement?.getAttribute('data-value')}:${root.querySelector('[aria-pressed=true]')?.getAttribute('data-value') ?? '-'}`
      )
    }
    await act(async () => before.focus())
    for (const key of ['{Tab}', '{ArrowRight}', '{End}', ' ', '{Home}', '{ArrowLeft}', '{Enter}']) {
      await act(async () => userEvent.keyboard(key))
      record()
    }
    return { steps, changes: onValueChange.mock.calls.map(([value]) => value) }
  }
  const plain = await run(false)
  expect(plain).toEqual({
    steps: ['a:a', 'c:a', 'd:a', 'd:d', 'a:d', 'd:d', 'd:-'],
    changes: ['d', null]
  })
  expect(await run(true)).toEqual(plain)
})

test('drag selection requires a segmented single-selection group', () => {
  expect(() =>
    renderToString(
      <ToggleGroup
        aria-label="Plan"
        dragToSelect
      >
        <ToggleGroupItem value="a">A</ToggleGroupItem>
      </ToggleGroup>
    )
  ).toThrow('Drag selection requires a segmented single-selection ToggleGroup.')
  const multiple = { type: 'multiple', dragToSelect: true } as unknown as { type: 'multiple' }
  expect(() =>
    renderToString(
      <ToggleGroup
        aria-label="Formatting"
        {...multiple}
      >
        <ToggleGroupItem value="a">A</ToggleGroupItem>
      </ToggleGroup>
    )
  ).toThrow('Drag selection requires a segmented single-selection ToggleGroup.')
})
