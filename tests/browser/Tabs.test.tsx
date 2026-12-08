import { act, createRef, StrictMode, useState, type ReactNode } from 'react'
import { createRoot, hydrateRoot, type Root } from 'react-dom/client'
import { renderToString } from 'react-dom/server'
import { afterEach, expect, test, vi } from 'vitest'
import { commands, page, userEvent } from 'vitest/browser'
import {
  Button,
  Input,
  Switch,
  Tabs,
  TabsList,
  TabsTrigger,
  TabsContent,
  ThemeScope,
  defineTheme,
  useTabs
} from '../../src/index.js'
import { TabsOverflowExample } from '../../.storybook/examples/TabsExamples.js'
import { MotionProvider } from '../../src/motion/react.js'
import type {} from './touchCommands.js'
import type {} from './scrollCommands.js'
import '../../.storybook/styles.css'

vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
// Lists measure after layout and before paint, so the frame after the next shows the painted state.
const painted = () =>
  new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
const mounted: { host: HTMLDivElement; root: Root }[] = []
async function mount(tree: ReactNode, hydrate = false, parent = document.body) {
  const host = document.createElement('div')
  parent.append(host)
  if (hydrate) host.innerHTML = renderToString(tree)
  const errors: unknown[] = []
  let root!: Root
  await act(async () => {
    root = hydrate
      ? hydrateRoot(host, tree, { onRecoverableError: error => errors.push(error) })
      : createRoot(host)
    if (!hydrate) root.render(tree)
  })
  mounted.push({ host, root })
  expect(errors).toEqual([])
  await painted()
  return { host, render: (tree: ReactNode) => act(async () => root.render(tree)) }
}
afterEach(async () => {
  for (const { host, root } of mounted.splice(0)) {
    await act(async () => root.unmount())
    host.remove()
  }
  await commands.emulatePreferences({ forcedColors: 'none', reducedMotion: 'no-preference' })
})

type FixtureProps = {
  mode?: 'automatic' | 'manual'
  dir?: 'ltr' | 'rtl'
  orientation?: 'horizontal' | 'vertical'
  loop?: boolean
  disabled?: boolean
  dragToSelect?: boolean
  value?: string
  onValueChange?: (value: string) => void
}
function Fixture({ mode = 'automatic', dragToSelect, value, ...props }: FixtureProps) {
  const selection = value === undefined ? { defaultValue: 'one' } : { value }
  return (
    <Tabs
      {...selection}
      activationMode={mode}
      {...props}
    >
      <TabsList
        aria-label="Sections"
        dragToSelect={dragToSelect}
      >
        <TabsTrigger value="one">One</TabsTrigger>
        <TabsTrigger
          value="two"
          disabled
        >
          Two
        </TabsTrigger>
        <TabsTrigger value="three">Three</TabsTrigger>
        <TabsTrigger value="four">Four</TabsTrigger>
      </TabsList>
      <TabsContent value="one">First panel</TabsContent>
      <TabsContent value="two">Unavailable panel</TabsContent>
      <TabsContent value="three">Third panel</TabsContent>
      <TabsContent value="four">Fourth panel</TabsContent>
    </Tabs>
  )
}
function parts(host: HTMLElement) {
  return {
    tabs: Array.from(host.querySelectorAll<HTMLButtonElement>('[role=tab]')),
    panels: Array.from(host.querySelectorAll<HTMLDivElement>('[role=tabpanel]')),
    list: host.querySelector<HTMLDivElement>('[role=tablist]')!
  }
}

function dragDistance(source: HTMLElement, target: HTMLElement, vertical = false) {
  const from = source.getBoundingClientRect()
  const to = target.getBoundingClientRect()
  return vertical
    ? to.top + to.height / 2 - from.top - from.height / 2
    : to.left + to.width / 2 - from.left - from.width / 2
}

test('the spring indicator moves and resizes while held, then selects on release', async () => {
  const onValueChange = vi.fn()
  function Controlled() {
    const [value, setValue] = useState('one')
    return (
      <div id="drag-selection">
        <MotionProvider>
          <Fixture
            dragToSelect
            value={value}
            onValueChange={next => {
              onValueChange(next)
              setValue(next)
            }}
          />
        </MotionProvider>
      </div>
    )
  }
  const { host } = await mount(<Controlled />)
  const { list, tabs, panels } = parts(host)
  const indicator = list.querySelector<HTMLElement>('[data-slot=tabs-indicator]')!
  const source = tabs[0]!
  const target = tabs[2]!
  const start = indicator.getBoundingClientRect()
  const targetWidth = target.getBoundingClientRect().width
  const delta = dragDistance(source, target)
  let travel = 0
  let widthWhileDragging = start.width
  let selectionWhileDragging: string | null = null
  const frames = new MutationObserver(() => {
    if (!list.hasAttribute('data-dragging')) return
    const rect = indicator.getBoundingClientRect()
    travel = Math.max(travel, rect.left - start.left)
    widthWhileDragging = Math.max(widthWhileDragging, rect.width)
    selectionWhileDragging =
      list.querySelector('[aria-selected=true]')?.getAttribute('data-value') ?? null
  })
  frames.observe(indicator, { attributeFilter: ['style'] })
  try {
    await act(async () =>
      commands.dragHandle('#drag-selection [data-value=one][role=tab]', delta, false, false, 0, 350)
    )
  } finally {
    frames.disconnect()
  }
  expect(travel).toBeGreaterThan(delta / 2)
  expect(widthWhileDragging).toBeGreaterThan((start.width + targetWidth) / 2)
  expect(selectionWhileDragging).toBe('one')
  expect(target).toHaveAttribute('aria-selected', 'true')
  expect(target).toHaveFocus()
  expect(panels[2]!.hidden).toBe(false)
  expect(onValueChange).toHaveBeenCalledExactlyOnceWith('three')
  await expect.poll(() => dragDistance(indicator, target)).toBeCloseTo(0, 0)
})

test('a cancelled drag restores the indicator and an opt-out restores ordinary clicks', async () => {
  const { host, render } = await mount(
    <div id="cancel-selection">
      <Fixture dragToSelect />
    </div>
  )
  const { tabs, list } = parts(host)
  const source = tabs[0]!
  const target = tabs[2]!
  const indicator = list.querySelector<HTMLElement>('[data-slot=tabs-indicator]')!
  const selector = '#cancel-selection [data-value=one][role=tab]'
  await act(async () => commands.dragHandle(selector, dragDistance(source, target), true, false))
  expect(source).toHaveAttribute('aria-selected', 'true')
  expect(dragDistance(indicator, source)).toBeCloseTo(0, 0)
  expect(list).not.toHaveAttribute('data-dragging')
  await render(
    <div id="cancel-selection">
      <Fixture />
    </div>
  )
  expect(list.querySelector('[data-slot=tabs-indicator]')).toBeNull()
  await act(async () => commands.dragHandle(selector, dragDistance(source, target), false, false))
  expect(source).toHaveAttribute('aria-selected', 'true')
  await act(async () => userEvent.click(target))
  expect(target).toHaveAttribute('aria-selected', 'true')
})

for (const orientation of ['horizontal', 'vertical'] as const) {
  test(`touch drags select enabled tabs in a ${orientation} RTL list with reduced motion`, async () => {
    await commands.emulatePreferences({ forcedColors: 'none', reducedMotion: 'reduce' })
    const { host } = await mount(
      <div id="touch-selection">
        <MotionProvider>
          <Fixture
            dragToSelect
            orientation={orientation}
            dir="rtl"
            mode="manual"
          />
        </MotionProvider>
      </div>
    )
    const { list, tabs } = parts(host)
    const vertical = orientation === 'vertical'
    const delta = dragDistance(tabs[0]!, tabs[2]!, vertical)
    await act(async () =>
      commands.dragHandle(
        '#touch-selection [data-value=one][role=tab]',
        vertical ? 0 : delta,
        false,
        true,
        vertical ? delta : 0
      )
    )
    expect(tabs[2]).toHaveAttribute('aria-selected', 'true')
    const indicator = list.querySelector<HTMLElement>('[data-slot=tabs-indicator]')!
    expect(dragDistance(indicator, tabs[2]!, vertical)).toBeCloseTo(0, 0)
  })
}

test('StrictMode hydration preserves named tab/panel IDs, initial selection and one Tab entry per owner', async () => {
  const { host } = await mount(
    <StrictMode>
      <Fixture />
      <Fixture />
    </StrictMode>,
    true
  )
  const lists = host.querySelectorAll('[role=tablist]')
  expect(lists).toHaveLength(2)
  const ids = Array.from(host.querySelectorAll('[id]'), element => element.id)
  expect(new Set(ids).size).toBe(ids.length)
  for (const list of lists) {
    const tabs = Array.from(list.querySelectorAll<HTMLButtonElement>('[role=tab]'))
    expect(tabs.filter(tab => tab.tabIndex === 0)).toEqual([tabs[0]])
    for (const [index, tab] of tabs.entries()) {
      const panel = host.ownerDocument.getElementById(tab.getAttribute('aria-controls')!)!
      expect(tab.type).toBe('button')
      expect(tab.dataset.slot).toBe('button tabs-trigger')
      expect(tab.getAttribute('aria-selected')).toBe(String(index === 0))
      expect(panel.getAttribute('aria-labelledby')).toBe(tab.id)
      expect(panel.hidden).toBe(index !== 0)
      if (index !== 0) expect(panel.textContent).toBe('')
    }
  }
})

test('the selected trigger carries a boolean data-selected that drives its styling; panels expose hidden', async () => {
  const { host } = await mount(<Fixture />)
  const { tabs, panels } = parts(host)
  const idle = getComputedStyle(tabs[2]).borderTopColor
  expect(tabs.map(tab => tab.getAttribute('data-selected'))).toEqual(['', null, null, null])
  expect([...tabs, ...panels].some(part => part.hasAttribute('data-state'))).toBe(false)
  expect(panels.some(panel => panel.hasAttribute('data-selected'))).toBe(false)
  await act(async () => {
    await userEvent.click(tabs[2])
  })
  expect(tabs[2].getAttribute('data-selected')).toBe('')
  expect(tabs[0].hasAttribute('data-selected')).toBe(false)
  expect(getComputedStyle(tabs[2]).borderTopColor).not.toBe(idle)
  expect(getComputedStyle(tabs[0]).borderTopColor).toBe(idle)
  expect(panels.map(panel => panel.hidden)).toEqual([true, true, false, true])
})

test('selected tabs share pressed button ink and get a separate keyboard focus outline', async () => {
  const theme = defineTheme({
    id: 'tabs-selection',
    name: 'Tabs selection',
    tokens: { color: { accent: 'blue', focus: 'deepskyblue' } }
  })
  const { host } = await mount(
    <ThemeScope theme={theme}>
      <button type="button">Outside</button>
      <Fixture />
      <Button defaultPressed>Pressed</Button>
    </ThemeScope>
  )
  const { tabs } = parts(host)
  const tab = tabs[2]!
  const outside = host.querySelector('button')!
  const pressed = host.querySelector('[aria-pressed=true]')!
  const idleFill = getComputedStyle(tab).backgroundColor
  await act(async () => {
    await userEvent.click(tab)
    await userEvent.click(outside)
  })
  const style = getComputedStyle(tab)
  const selectedEdge = style.borderTopColor
  expect(tab.getAttribute('aria-selected')).toBe('true')
  expect(style.fontWeight).toBe('400')
  expect(style.backgroundColor).not.toBe(idleFill)
  expect(style.outlineStyle).toBe('none')
  expect(style.getPropertyValue('--_rad-action-selection-ink').trim()).toBe(
    getComputedStyle(pressed).getPropertyValue('--tw-inset-ring-color').trim()
  )

  await act(async () => {
    await userEvent.keyboard('{Tab}')
  })
  expect(tab).toHaveFocus()
  expect(style.outlineStyle).toBe('solid')
  expect(style.borderTopColor).toBe('rgb(0, 0, 255)')

  await act(async () => {
    await userEvent.click(outside)
  })
  expect(style.outlineStyle).toBe('none')
  expect(style.borderTopColor).toBe(selectedEdge)
})

for (const dir of ['ltr', 'rtl'] as const) {
  test(`${dir}: automatic focus skips disabled tabs, wraps, and supports Home/End without duplicate callbacks`, async () => {
    const change = vi.fn()
    const { host } = await mount(
      <Fixture
        dir={dir}
        onValueChange={change}
      />
    )
    const { tabs, list } = parts(host)
    const forward = dir === 'ltr' ? '{ArrowRight}' : '{ArrowLeft}'
    await act(async () => {
      tabs[0].focus()
      await userEvent.keyboard(forward)
    })
    expect(document.activeElement).toBe(tabs[2])
    expect(tabs[2].getAttribute('aria-selected')).toBe('true')
    expect(change).toHaveBeenLastCalledWith('three')
    await act(async () => {
      await userEvent.keyboard('{End}' + forward)
    })
    expect(document.activeElement).toBe(tabs[0])
    expect(change).toHaveBeenCalledTimes(3)
    await act(async () => {
      await userEvent.keyboard('{End}{Home}{Enter}')
    })
    expect(change).toHaveBeenCalledTimes(5)
    expect(tabs.filter(tab => tab.tabIndex === 0)).toEqual([tabs[0]])
    const up = new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true, cancelable: true })
    await act(async () => tabs[0].dispatchEvent(up))
    expect(up.defaultPrevented).toBe(false)
    expect(list.getAttribute('aria-orientation')).toBe('horizontal')
  })
}

test('manual arrows move only focus; Enter/Space activate; Tab leaves the list and returns to the selected tab', async () => {
  const change = vi.fn()
  const { host } = await mount(
    <>
      <Fixture
        mode="manual"
        onValueChange={change}
      />
      <button>After</button>
    </>
  )
  const { tabs, panels } = parts(host)
  await act(async () => {
    tabs[0].focus()
    await userEvent.keyboard('{ArrowRight}')
  })
  expect(document.activeElement).toBe(tabs[2])
  expect(tabs[0].getAttribute('aria-selected')).toBe('true')
  expect(change).not.toHaveBeenCalled()
  expect(tabs.filter(tab => tab.tabIndex === 0)).toEqual([tabs[2]])
  await act(async () => {
    await userEvent.tab()
  })
  expect(document.activeElement).toBe(panels[0])
  expect(tabs[0].tabIndex).toBe(0)
  await act(async () => {
    await userEvent.tab({ shift: true })
    await userEvent.keyboard('{End}{Enter}')
  })
  expect(tabs[3].getAttribute('aria-selected')).toBe('true')
  expect(change).toHaveBeenCalledTimes(1)
  await act(async () => {
    await userEvent.keyboard('{Home} ')
  })
  expect(tabs[0].getAttribute('aria-selected')).toBe('true')
  expect(change).toHaveBeenCalledTimes(2)
})

test('vertical navigation uses Up/Down and non-looping lists stop at the ends', async () => {
  const { host } = await mount(
    <Fixture
      orientation="vertical"
      loop={false}
    />
  )
  const { tabs, list } = parts(host)
  await act(async () => {
    tabs[0].focus()
    await userEvent.keyboard('{ArrowUp}')
  })
  expect(document.activeElement).toBe(tabs[0])
  await act(async () => {
    await userEvent.keyboard('{ArrowDown}{End}{ArrowDown}')
  })
  expect(document.activeElement).toBe(tabs[3])
  expect(list.getAttribute('aria-orientation')).toBe('vertical')
  const right = new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true })
  await act(async () => tabs[3].dispatchEvent(right))
  expect(right.defaultPrevented).toBe(false)
})

test('controlled requests can be refused; prop sync does not request changes or steal panel focus', async () => {
  const change = vi.fn()
  function Controlled({ value }: { value: string }) {
    return (
      <Tabs
        value={value}
        onValueChange={change}
      >
        <TabsList aria-label="Settings">
          <TabsTrigger value="one">One</TabsTrigger>
          <TabsTrigger value="two">Two</TabsTrigger>
        </TabsList>
        <TabsContent value="one">
          <input aria-label="Draft" />
        </TabsContent>
        <TabsContent value="two">Second panel</TabsContent>
      </Tabs>
    )
  }
  const view = await mount(<Controlled value="one" />)
  const { tabs, panels } = parts(view.host)
  await act(async () => {
    await userEvent.click(tabs[1])
  })
  expect(change).toHaveBeenCalledExactlyOnceWith('two')
  expect(tabs[0].getAttribute('aria-selected')).toBe('true')
  expect(panels[0].hidden).toBe(false)
  await act(async () => tabs[0].focus())
  await view.render(<Controlled value="two" />)
  expect(document.activeElement).toBe(tabs[0])
  expect(tabs[1].getAttribute('aria-selected')).toBe('true')
  expect(change).toHaveBeenCalledTimes(1)
})

test('consumer click, focus and keyboard cancellation prevent the corresponding selection request', async () => {
  const change = vi.fn(),
    click = vi.fn()
  const { host } = await mount(
    <Tabs
      defaultValue="one"
      onValueChange={change}
    >
      <TabsList
        aria-label="Settings"
        onKeyDown={e => e.preventDefault()}
      >
        <TabsTrigger value="one">One</TabsTrigger>
        <TabsTrigger
          value="two"
          onClick={e => {
            click()
            e.preventDefault()
          }}
          onFocus={e => e.preventDefault()}
        >
          Two
        </TabsTrigger>
      </TabsList>
      <TabsContent value="one">First</TabsContent>
      <TabsContent value="two">Second</TabsContent>
    </Tabs>
  )
  const { tabs } = parts(host)
  await act(async () => {
    await userEvent.click(tabs[1])
  })
  expect(click).toHaveBeenCalledOnce()
  expect(change).not.toHaveBeenCalled()
  await act(async () => {
    tabs[0].focus()
    await userEvent.keyboard('{ArrowRight}')
  })
  expect(document.activeElement).toBe(tabs[0])
  expect(change).not.toHaveBeenCalled()
})

test('automatic pointer activation waits for click so its consumer can cancel independently of focus', async () => {
  const change = vi.fn()
  const { host } = await mount(
    <Tabs
      defaultValue="one"
      onValueChange={change}
    >
      <TabsList aria-label="Settings">
        <TabsTrigger value="one">One</TabsTrigger>
        <TabsTrigger
          value="two"
          onClick={e => e.preventDefault()}
        >
          Two
        </TabsTrigger>
      </TabsList>
      <TabsContent value="one">First</TabsContent>
      <TabsContent value="two">Second</TabsContent>
    </Tabs>
  )
  await act(async () => {
    await userEvent.click(parts(host).tabs[1])
  })
  expect(change).not.toHaveBeenCalled()
  expect(parts(host).tabs[0].getAttribute('aria-selected')).toBe('true')
})

test('disabled owners guard trigger and useTabs requests; native fieldset disabling restores its entry on re-enable', async () => {
  const change = vi.fn()
  function Request() {
    const tabs = useTabs()
    return <button onClick={() => tabs?.setValue('two')}>Request</button>
  }
  const view = await mount(
    <fieldset disabled>
      <Tabs
        defaultValue="one"
        onValueChange={change}
      >
        <TabsList aria-label="Settings">
          <TabsTrigger value="one">One</TabsTrigger>
          <TabsTrigger value="two">Two</TabsTrigger>
        </TabsList>
        <TabsContent value="one">First</TabsContent>
        <TabsContent value="two">Second</TabsContent>
      </Tabs>
    </fieldset>
  )
  const { tabs } = parts(view.host)
  expect(tabs[0].matches(':disabled')).toBe(true)
  await act(async () => {
    view.host.querySelector('fieldset')!.disabled = false
    await userEvent.tab()
  })
  expect(document.activeElement).toBe(tabs[0])
  await view.render(
    <Tabs
      defaultValue="one"
      disabled
      onValueChange={change}
    >
      <TabsList aria-label="Settings">
        <TabsTrigger value="one">One</TabsTrigger>
        <TabsTrigger value="two">Two</TabsTrigger>
      </TabsList>
      <TabsContent value="one">First</TabsContent>
      <TabsContent value="two">Second</TabsContent>
      <Request />
    </Tabs>
  )
  await act(async () => {
    parts(view.host).tabs[1].click()
    await userEvent.click(view.host.querySelector('button:not([role])')!)
  })
  expect(change).not.toHaveBeenCalled()
  expect(parts(view.host).tabs.every(tab => tab.disabled && tab.tabIndex === -1)).toBe(true)
})

for (const keepMounted of [false, true]) {
  test(`${keepMounted ? 'kept' : 'unmounted'} inactive panel children obey lifecycle and stay hidden/inert`, async () => {
    function Counter() {
      const [count, setCount] = useState(0)
      return <button onClick={() => setCount(count + 1)}>Count {count}</button>
    }
    const { host } = await mount(
      <Tabs defaultValue="one">
        <TabsList aria-label="Settings">
          <TabsTrigger value="one">One</TabsTrigger>
          <TabsTrigger value="two">Two</TabsTrigger>
        </TabsList>
        <TabsContent
          value="one"
          keepMounted={keepMounted}
          style={{ display: 'flex' }}
        >
          <Counter />
        </TabsContent>
        <TabsContent value="two">Second</TabsContent>
      </Tabs>
    )
    const { tabs, panels } = parts(host)
    await act(async () => {
      await userEvent.click(panels[0].querySelector('button')!)
      await userEvent.click(tabs[1])
    })
    expect(panels[0].hidden).toBe(true)
    expect(panels[0].inert).toBe(true)
    expect(getComputedStyle(panels[0]).display).toBe('none')
    expect(panels[0].querySelector('button') !== null).toBe(keepMounted)
    await act(async () => {
      await userEvent.click(tabs[0])
    })
    expect(panels[0].querySelector('button')!.textContent).toBe(`Count ${keepMounted ? 1 : 0}`)
    expect(getComputedStyle(panels[0]).display).toBe('flex')
  })
}

test('nested tabs keep focus and requests inside the nearest list', async () => {
  const outer = vi.fn(),
    inner = vi.fn()
  const { host } = await mount(
    <Tabs
      defaultValue="one"
      onValueChange={outer}
    >
      <TabsList aria-label="Outer">
        <TabsTrigger value="one">Outer one</TabsTrigger>
        <TabsTrigger value="two">Outer two</TabsTrigger>
      </TabsList>
      <TabsContent value="one">
        <Fixture onValueChange={inner} />
      </TabsContent>
      <TabsContent value="two">Other</TabsContent>
    </Tabs>
  )
  const lists = host.querySelectorAll('[role=tablist]')
  const inside = lists[1].querySelectorAll<HTMLButtonElement>('[role=tab]')
  await act(async () => {
    inside[0].focus()
    await userEvent.keyboard('{ArrowRight}')
  })
  expect(inner).toHaveBeenCalledExactlyOnceWith('three')
  expect(outer).not.toHaveBeenCalled()
  expect(document.activeElement).toBe(inside[2])
})

test('navigation reads live DOM order and disabled/hidden tabs without leaving the widget unreachable', async () => {
  function Ordered({ values }: { values: string[] }) {
    return (
      <Tabs defaultValue="a">
        <TabsList aria-label="Ordered">
          {values.map(value => (
            <TabsTrigger
              key={value}
              value={value}
              style={value === 'hidden' ? { display: 'none' } : undefined}
            >
              {value}
            </TabsTrigger>
          ))}
        </TabsList>
        {values.map(value => (
          <TabsContent
            key={value}
            value={value}
          >
            {value}
          </TabsContent>
        ))}
      </Tabs>
    )
  }
  const view = await mount(<Ordered values={['a', 'b', 'c', 'hidden']} />)
  await view.render(<Ordered values={['c', 'a', 'hidden', 'b']} />)
  const { tabs } = parts(view.host)
  await act(async () => {
    tabs[1].focus()
    await userEvent.keyboard('{ArrowRight}')
  })
  expect(document.activeElement).toBe(tabs[3])
  await act(async () => {
    tabs[3].disabled = true
  })
  await expect
    .poll(() => parts(view.host).tabs.filter(tab => tab.tabIndex === 0 && !tab.disabled).length)
    .toBe(1)
})

test('ref/render/native events reach the button; Tabs styling is independent of Button overrides', async () => {
  const trigger = createRef<HTMLButtonElement>(),
    list = createRef<HTMLDivElement>(),
    panel = createRef<HTMLDivElement>(),
    root = createRef<HTMLDivElement>(),
    click = vi.fn()
  const theme = defineTheme({
    id: 'tabs-only',
    name: 'Tabs',
    components: {
      button: { height: '90px', fontFamily: 'monospace', fontSize: '32px', shadow: '0 0 20px red' },
      tabs: { triggerHeight: '44px', fontSize: '16px', contentPadding: '20px' }
    }
  })
  const { host } = await mount(
    <ThemeScope theme={theme}>
      <Tabs
        defaultValue="one"
        ref={root}
      >
        <TabsList
          ref={list}
          aria-label="Sections"
        >
          <TabsTrigger
            value="one"
            ref={trigger}
            onClick={click}
            render={resolved => (
              <button
                {...resolved}
                data-custom="yes"
              />
            )}
          >
            One
          </TabsTrigger>
        </TabsList>
        <TabsContent
          value="one"
          ref={panel}
        >
          Panel
        </TabsContent>
      </Tabs>
    </ThemeScope>
  )
  expect(root.current).toBe(host.querySelector('[data-slot~=tabs]'))
  expect(list.current).toBe(parts(host).list)
  expect(panel.current).toBe(parts(host).panels[0])
  expect(trigger.current?.tagName).toBe('BUTTON')
  expect(trigger.current?.dataset.custom).toBe('yes')
  expect(getComputedStyle(trigger.current!).minHeight).toBe('44px')
  expect(getComputedStyle(trigger.current!).fontSize).toBe('16px')
  expect(getComputedStyle(trigger.current!).boxShadow).toBe('none')
  await act(async () => {
    await userEvent.click(trigger.current!)
  })
  expect(click).toHaveBeenCalledOnce()
})

test('forced colors and reduced motion preserve selected/focus cues and keyboard operation', async () => {
  const { host } = await mount(<Fixture />)
  const { tabs } = parts(host)
  await commands.emulatePreferences({ forcedColors: 'active', reducedMotion: 'reduce' })
  await act(async () => {
    tabs[0].focus()
    await userEvent.keyboard('{ArrowRight}')
  })
  expect(tabs[2].getAttribute('aria-selected')).toBe('true')
  expect(getComputedStyle(tabs[2]).outlineStyle).not.toBe('none')
  expect(getComputedStyle(tabs[2]).borderTopColor).not.toBe('rgba(0, 0, 0, 0)')
})

test('panels match the list corners and accept a radius override', async () => {
  const theme = defineTheme({
    id: 'tabs-corners',
    name: 'Tabs corners',
    tokens: {
      control: { radius: '9999px', cornerShape: 'superellipse(1.5)', medium: { height: '32px' } },
      surface: { radius: '6px', cornerShape: 'round' }
    },
    components: { tabs: { listPadding: '4px' } }
  })
  const { host } = await mount(
    <ThemeScope theme={theme}>
      <Tabs defaultValue="overview">
        <TabsList aria-label="Project sections">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="files">Files</TabsTrigger>
        </TabsList>
        <TabsContent
          value="overview"
          style={{ minHeight: '120px' }}
        >
          Project details
        </TabsContent>
        <TabsContent
          value="files"
          style={{ '--rad-tabs-content-radius': '10px' }}
        >
          Project files
        </TabsContent>
      </Tabs>
    </ThemeScope>
  )
  const { list, panels, tabs } = parts(host)
  const listStyle = getComputedStyle(list.parentElement!)
  const triggerStyle = getComputedStyle(tabs[0]!)
  const panelStyle = getComputedStyle(panels[0]!)
  expect(listStyle.borderTopLeftRadius).toBe('20px')
  expect(panelStyle.borderTopLeftRadius).toBe(listStyle.borderTopLeftRadius)
  expect(listStyle.getPropertyValue('corner-shape')).toBe('superellipse(1.5)')
  expect(panelStyle.getPropertyValue('corner-shape')).toBe(
    listStyle.getPropertyValue('corner-shape')
  )
  expect(triggerStyle.getPropertyValue('corner-shape')).toBe(
    panelStyle.getPropertyValue('corner-shape')
  )
  expect(parseFloat(triggerStyle.borderTopLeftRadius)).toBe(
    20 - 4 - parseFloat(listStyle.borderTopWidth)
  )

  await act(async () => {
    await userEvent.click(tabs[1]!)
  })
  expect(getComputedStyle(panels[1]!).borderTopLeftRadius).toBe('10px')
})

test('triggers paint past their edges without the scroller clipping them', async () => {
  const list = createRef<HTMLDivElement>()
  const { host } = await mount(
    <div style={{ width: 360 }}>
      <Tabs defaultValue="one">
        <TabsList
          ref={list}
          aria-label="Sections"
          className="custom-track"
          style={{ width: 'fit-content', '--rad-tabs-list-padding': '6px' }}
        >
          <TabsTrigger
            value="one"
            style={{ position: 'relative' }}
          >
            One
            <span
              data-stretch
              style={{ position: 'absolute', inset: -10 }}
            />
          </TabsTrigger>
          <TabsTrigger value="two">Two</TabsTrigger>
        </TabsList>
      </Tabs>
    </div>
  )
  const { tabs } = parts(host)
  const scroller = list.current!
  const track = scroller.parentElement!
  expect(scroller.getAttribute('role')).toBe('tablist')
  expect(scroller.getAttribute('aria-label')).toBe('Sections')
  expect(track.dataset.slot).toBe('tabs-list-track')
  expect(track.classList.contains('custom-track')).toBe(true)
  expect(getComputedStyle(scroller).backgroundColor).toBe('rgba(0, 0, 0, 0)')

  // The track keeps its size and the triggers their inset, so the list looks as it did.
  const box = track.getBoundingClientRect()
  const first = tabs[0]!.getBoundingClientRect()
  expect(box.width).toBeLessThan(360)
  expect(first.left - box.left - track.clientLeft).toBeCloseTo(6, 1)
  expect(first.top - box.top - track.clientTop).toBeCloseTo(6, 1)

  // A face painted 10px outside the trigger leaves the track but stays inside the scroll
  // container's padding box, where the scroller would clip it.
  const stretch = host.querySelector('[data-stretch]')!.getBoundingClientRect()
  const clip = scroller.getBoundingClientRect()
  expect(stretch.left).toBeLessThan(box.left)
  expect(stretch.top).toBeLessThan(box.top)
  expect(stretch.left).toBeGreaterThanOrEqual(clip.left)
  expect(stretch.top).toBeGreaterThanOrEqual(clip.top)
  expect(stretch.bottom).toBeLessThanOrEqual(clip.bottom)
  expect(getComputedStyle(scroller).clipPath).toBe('none')
})

test('a control beside the track takes the pointer where the paint room overlaps it', async () => {
  const { host } = await mount(
    <div style={{ width: 360, padding: 40 }}>
      <button
        type="button"
        data-neighbour
        style={{ display: 'block', width: 200, height: 32, marginBottom: 4 }}
      >
        Neighbour
      </button>
      <TabsOverflowExample />
    </div>
  )
  const { list } = parts(host)
  const neighbour = host.querySelector<HTMLElement>('[data-neighbour]')!
  const room = list.getBoundingClientRect()
  const button = neighbour.getBoundingClientRect()
  expect(room.top).toBeLessThan(button.bottom - 4)
  expect(document.elementFromPoint(button.left + 60, button.bottom - 2)).toBe(neighbour)
})

test('mounted panels retain form fields and reset leaves the selected tab unchanged', async () => {
  const submit = vi.fn()
  const { host } = await mount(
    <form
      onSubmit={event => {
        event.preventDefault()
        submit(Object.fromEntries(new FormData(event.currentTarget)))
      }}
    >
      <Tabs defaultValue="general">
        <TabsList aria-label="Settings">
          <TabsTrigger value="general">General</TabsTrigger>
          <TabsTrigger value="notifications">Notifications</TabsTrigger>
        </TabsList>
        <TabsContent
          value="general"
          keepMounted
        >
          <Input
            aria-label="Workspace"
            name="workspace"
            defaultValue="Studio"
          />
        </TabsContent>
        <TabsContent
          value="notifications"
          keepMounted
        >
          <Switch
            aria-label="Desktop notifications"
            name="desktop"
            value="enabled"
            defaultChecked
          />
        </TabsContent>
      </Tabs>
      <button type="submit">Save</button>
      <button type="reset">Reset</button>
    </form>
  )
  const { tabs } = parts(host)
  const name = host.querySelector<HTMLInputElement>('input[name=workspace]')!
  await act(async () => {
    await userEvent.fill(name, 'Atelier')
    await userEvent.click(tabs[1])
  })
  expect(submit).not.toHaveBeenCalled()
  await act(async () => {
    await userEvent.click(host.querySelector('input[name=desktop]')!)
    await userEvent.click(host.querySelector('button[type=submit]')!)
  })
  expect(submit).toHaveBeenCalledExactlyOnceWith({ workspace: 'Atelier' })
  await act(async () => {
    await userEvent.click(host.querySelector('button[type=reset]')!)
  })
  expect(tabs[1].getAttribute('aria-selected')).toBe('true')
  expect(name.value).toBe('Studio')
  expect(host.querySelector<HTMLInputElement>('input[name=desktop]')!.checked).toBe(true)
})

for (const controlSize of ['small', 'medium', 'large'] as const) {
  test(`${controlSize}: shared dimensions and a narrow list keep the active tab reachable`, async () => {
    const { host } = await mount(
      <div style={{ width: 180 }}>
        <Tabs
          defaultValue="one"
          controlSize={controlSize}
        >
          <TabsList aria-label="Narrow">
            <TabsTrigger value="one">Overview</TabsTrigger>
            <TabsTrigger value="two">Notifications</TabsTrigger>
            <TabsTrigger value="three">Members</TabsTrigger>
          </TabsList>
          <TabsContent value="one">One</TabsContent>
          <TabsContent value="two">Two</TabsContent>
          <TabsContent value="three">Three</TabsContent>
        </Tabs>
      </div>
    )
    const { tabs, list } = parts(host)
    expect(list.parentElement!.getBoundingClientRect().width).toBeLessThanOrEqual(180)
    expect(tabs[0].dataset.controlSize).toBe(controlSize)
    await act(async () => {
      tabs[0].focus()
      await userEvent.keyboard('{End}')
    })
    expect(document.activeElement).toBe(tabs[2])
    expect(tabs[2].getAttribute('aria-selected')).toBe('true')
  })
}

function overflow(list: HTMLElement) {
  return {
    start: list.hasAttribute('data-overflow-start'),
    end: list.hasAttribute('data-overflow-end'),
    overflowing: list.hasAttribute('data-overflowing')
  }
}
// A tab is in view when it sits inside the track the list draws, not the scroller's paint room,
// and clear of the 2.75rem fade at each end that still hides more tabs.
function insideList(list: HTMLElement, tab: HTMLElement) {
  const track = list.parentElement!
  const box = track.getBoundingClientRect()
  const rect = tab.getBoundingClientRect()
  const rtl = getComputedStyle(list).direction === 'rtl'
  const fade = (side: 'start' | 'end') => (list.hasAttribute(`data-overflow-${side}`) ? 44 : 0)
  const left = box.left + track.clientLeft + fade(rtl ? 'end' : 'start')
  const right = box.left + track.clientLeft + track.clientWidth - fade(rtl ? 'start' : 'end')
  return rect.left >= left - 1 && rect.right <= right + 1
}

test('a crowded list keeps tabs clickable and hides the scrollbar outside forced colors', async () => {
  const { host, render } = await mount(
    <div style={{ width: 360 }}>
      <TabsOverflowExample />
    </div>
  )
  const { list, tabs } = parts(host)
  expect(tabs).toHaveLength(6)
  expect(list.parentElement!.getBoundingClientRect().width).toBeLessThanOrEqual(360)
  expect(list.scrollWidth).toBeGreaterThan(list.clientWidth)
  expect(insideList(list, tabs[5])).toBe(false)
  expect(overflow(list)).toEqual({ start: false, end: true, overflowing: true })
  expect(getComputedStyle(list).clipPath).not.toBe('none')
  expect(getComputedStyle(list).maskImage).toMatch(/^linear-gradient\(/)
  expect(getComputedStyle(list).scrollbarWidth).toBe('none')
  // Something reaching past the block room is clipped, never scrolled into by a trackpad.
  const tall = document.createElement('span')
  tall.style.cssText = 'position:relative;top:300px;width:1px;height:1px;flex:none'
  list.append(tall)
  expect(list.scrollHeight).toBeGreaterThan(list.clientHeight)
  await commands.scrollViewport(`[role=tab][data-value="${tabs[0]!.dataset.value}"]`, 0, 200)
  await new Promise(resolve => setTimeout(resolve, 100))
  expect(list.scrollTop).toBe(0)
  tall.remove()
  expect(getComputedStyle(list).cursor).toBe('grab')
  expect(getComputedStyle(tabs[0]!).cursor).toBe('pointer')

  list.scrollLeft = list.scrollWidth
  await expect.poll(() => overflow(list)).toMatchObject({ start: true, end: false })
  list.scrollLeft = list.scrollWidth / 2 - list.clientWidth / 2
  await expect.poll(() => overflow(list)).toMatchObject({ start: true, end: true })

  // A sideways wheel over the gap between triggers lands on the track and still scrolls the list.
  const track = list.parentElement!
  const wheel = (deltaX: number, deltaY = 0) => {
    const event = new WheelEvent('wheel', { deltaX, deltaY, bubbles: true, cancelable: true })
    track.dispatchEvent(event)
    return event.defaultPrevented
  }
  const left = list.scrollLeft
  expect(wheel(40)).toBe(true)
  expect(list.scrollLeft).toBeCloseTo(left + 40, 0)
  expect(wheel(5, 40)).toBe(false)
  expect(list.scrollLeft).toBeCloseTo(left + 40, 0)
  list.scrollLeft = list.scrollWidth
  expect(wheel(40)).toBe(false)

  await commands.emulatePreferences({ forcedColors: 'active', reducedMotion: 'no-preference' })
  expect(getComputedStyle(list).scrollbarWidth).toBe('auto')
  expect(getComputedStyle(list).maskImage).toBe('none')

  await render(
    <div style={{ width: 360 }}>
      <TabsOverflowExample months={['January', 'February']} />
    </div>
  )
  await expect.poll(() => overflow(list)).toEqual({ start: false, end: false, overflowing: false })
  expect(getComputedStyle(list).clipPath).toBe('none')
  expect(getComputedStyle(list).cursor).not.toBe('grab')
  expect(getComputedStyle(tabs[0]!).cursor).toBe('pointer')
})

// Blue triggers fill a red track edge to edge; anything else on the page stays white. Without
// `edge`, the edge fade and blur are off, so tabs cut sharply along the clip.
function Painted({
  shape,
  dir,
  radius = '32px',
  months = overflowMonths,
  edge
}: {
  shape: string
  dir?: 'ltr' | 'rtl'
  radius?: string
  months?: string[]
  edge?: { '--rad-tabs-edge-fade'?: string; '--rad-tabs-edge-blur'?: string }
}) {
  return (
    <div
      data-painted
      style={{ position: 'fixed', left: 0, top: 0, width: 400, padding: 24, background: 'white' }}
    >
      <Tabs
        defaultValue={months[0]!}
        dir={dir}
      >
        <TabsList
          aria-label="Painted"
          style={{
            maxWidth: 352,
            '--rad-tabs-corner-shape': shape,
            '--rad-tabs-list-radius': radius,
            '--rad-tabs-list-padding': '0px',
            '--rad-tabs-list-gap': '0px',
            '--rad-control-track-border-width': '0px',
            '--rad-control-track-shadow': 'none',
            '--rad-tabs-list-background': 'rgb(255 0 0)',
            '--rad-tabs-trigger-height': '72px',
            '--rad-tabs-trigger-radius': '0px',
            '--rad-tabs-trigger-background': 'rgb(0 0 255)',
            '--rad-tabs-trigger-hover-background': 'rgb(0 0 255)',
            '--rad-tabs-trigger-active-background': 'rgb(0 0 255)',
            '--rad-tabs-trigger-active-border': 'rgb(0 0 255)',
            '--rad-tabs-trigger-color': 'rgb(0 0 255)',
            '--rad-tabs-trigger-active-color': 'rgb(0 0 255)',
            ...(edge ?? { '--rad-tabs-edge-fade': '0', '--rad-tabs-edge-blur': '0' })
          }}
        >
          {months.map(month => (
            <TabsTrigger
              key={month}
              value={month}
            >
              {month}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>
    </div>
  )
}
const overflowMonths = ['January', 'February', 'March', 'April', 'May', 'June']
// Reads the page's pixels: screenshots go through the compositor, so they include masks.
async function capture(element: HTMLElement) {
  const shot = (await page.screenshot({ element, base64: true, save: false })) as unknown
  const base64 = typeof shot === 'string' ? shot : (shot as { base64: string }).base64
  const image = await createImageBitmap(
    await (await fetch(`data:image/png;base64,${base64}`)).blob()
  )
  const canvas = new OffscreenCanvas(image.width, image.height)
  const context = canvas.getContext('2d')!
  context.drawImage(image, 0, 0)
  const scale = image.width / element.getBoundingClientRect().width
  const origin = element.getBoundingClientRect()
  return (x: number, y: number) => {
    const [r = 0, g = 0, b = 0] = context.getImageData(
      Math.floor((x - origin.left) * scale),
      Math.floor((y - origin.top) * scale),
      1,
      1
    ).data
    return { r, g, b, ink: 1 - Math.min(r, g, b) / 255 }
  }
}
// Pixels in a box: how many show the track between a trigger and the track's edge, and how many
// differ in ink from the track painted alone, i.e. where a trigger leaves or overshoots its shape.
async function compareWithTrack(host: HTMLElement, box: { x: number[]; y: number[] }) {
  const wrapper = host.querySelector<HTMLElement>('[data-painted]')!
  const track = host.querySelector<HTMLElement>('[data-slot~=tabs-list-track]')!
  const triggers = await capture(wrapper)
  const originalStyle = track.getAttribute('style')!
  track.style.setProperty('--rad-tabs-trigger-background', 'transparent')
  track.style.setProperty('--rad-tabs-trigger-active-background', 'transparent')
  track.style.setProperty('--rad-tabs-trigger-active-border', 'transparent')
  track.style.setProperty('--rad-tabs-trigger-color', 'transparent')
  track.style.setProperty('--rad-tabs-trigger-active-color', 'transparent')
  const alone = await capture(wrapper)
  track.setAttribute('style', originalStyle)
  let showing = 0
  let differing = 0
  for (let y = box.y[0]!; y < box.y[1]!; y += 0.5) {
    for (let x = box.x[0]!; x < box.x[1]!; x += 0.5) {
      const pixel = triggers(x, y)
      if (pixel.r > 150 && pixel.r - pixel.b > 100) showing++
      if (Math.abs(pixel.ink - alone(x, y).ink) > 0.5) differing++
    }
  }
  return { showing, differing }
}

for (const dir of ['ltr', 'rtl'] as const) {
  for (const shape of [
    'superellipse(1.5)',
    'round',
    'squircle',
    'square',
    'superellipse(8)',
    'bevel',
    'scoop',
    'notch'
  ]) {
    test(`${dir}, ${shape}: a tab cut at an overflowing end follows the track's corner`, async () => {
      const { host } = await mount(
        <Painted
          shape={shape}
          dir={dir}
        />
      )
      const { list } = parts(host)
      await expect.poll(() => overflow(list)).toMatchObject({ start: false, end: true })
      const box = list.parentElement!.getBoundingClientRect()
      // The overflowing end, its corners and the room past it, where nothing but the track paints.
      const x = dir === 'ltr' ? [box.right - 40, box.right + 12] : [box.left - 12, box.left + 40]
      const result = await compareWithTrack(host, { x, y: [box.top - 12, box.bottom + 12] })
      expect(result).toEqual({ showing: 0, differing: 0 })
    })
  }
}

for (const dir of ['ltr', 'rtl'] as const) {
  test(`${dir}: an oversized radius is reduced to fit the track`, async () => {
    const { host } = await mount(
      <Painted
        shape="superellipse(1.5)"
        dir={dir}
        radius="100px"
      />
    )
    const { list } = parts(host)
    await expect.poll(() => overflow(list)).toMatchObject({ start: false, end: true })
    const box = list.parentElement!.getBoundingClientRect()
    const x = dir === 'ltr' ? [box.right - 100, box.right + 12] : [box.left - 12, box.left + 100]
    expect(await compareWithTrack(host, { x, y: [box.top - 12, box.bottom + 12] })).toEqual({
      showing: 0,
      differing: 0
    })
  })
}

for (const radius of ['50%', 'calc(30% + 2px)', '100px / 24px']) {
  test(`a rectangular track resolves ${radius} separately on each axis`, async () => {
    const { host } = await mount(
      <Painted
        shape="superellipse(1.5)"
        radius={radius}
      />
    )
    const { list } = parts(host)
    await expect.poll(() => overflow(list)).toMatchObject({ start: false, end: true })
    const box = list.parentElement!.getBoundingClientRect()
    expect(
      await compareWithTrack(host, {
        x: [box.right - box.width / 2, box.right + 12],
        y: [box.top - 12, box.bottom + 12]
      })
    ).toEqual({ showing: 0, differing: 0 })
  })
}

// How much of a blue tab covers the red track at an inset from one inline end of the track.
async function tabShare(host: HTMLElement, end: 'left' | 'right', inset: number) {
  const track = host.querySelector<HTMLElement>('[data-slot~=tabs-list-track]')!
  const box = track.getBoundingClientRect()
  const pixel = (await capture(host.querySelector<HTMLElement>('[data-painted]')!))(
    end === 'left' ? box.left + inset : box.right - inset,
    box.top + box.height / 2
  )
  return Math.round((pixel.b / 255) * 20) / 20
}

for (const [dir, page] of [['ltr'], ['rtl'], ['ltr', 'rtl']] as const) {
  test(`${page ? `${dir} inside ${page}` : dir}: a scrolling list fades only the ends that hide more tabs, from the track's edge`, async () => {
    const { host } = await mount(
      <div dir={page}>
        <Painted
          shape="round"
          dir={dir}
          edge={{ '--rad-tabs-edge-blur': '0px' }}
        />
      </div>
    )
    const { list } = parts(host)
    const [start, end] = dir === 'ltr' ? (['left', 'right'] as const) : (['right', 'left'] as const)
    // Each screenshot is slow, and the fade eases in, so each reading waits for it to settle.
    const settled = { timeout: 4_000 }
    await expect.poll(() => overflow(list)).toMatchObject({ start: false, end: true })
    await expect.poll(() => tabShare(host, end, 1), settled).toBeLessThan(0.1)
    await expect.poll(() => tabShare(host, end, 22), settled).toBeGreaterThan(0.3)
    await expect.poll(() => tabShare(host, end, 22), settled).toBeLessThan(0.7)
    await expect.poll(() => tabShare(host, end, 48), settled).toBe(1)
    await expect.poll(() => tabShare(host, start, 1), settled).toBe(1)

    list.scrollLeft = (dir === 'ltr' ? 1 : -1) * list.scrollWidth
    await expect.poll(() => overflow(list)).toMatchObject({ start: true, end: false })
    await expect.poll(() => tabShare(host, end, 1), settled).toBe(1)
    await expect.poll(() => tabShare(host, start, 1), settled).toBeLessThan(0.1)
    await expect.poll(() => tabShare(host, start, 48), settled).toBe(1)
  })
}

test('a zero fade and blur cut tabs sharply at the track edge and keep the usual scroll padding', async () => {
  const { host } = await mount(<Painted shape="round" />)
  const { list, tabs } = parts(host)
  await expect.poll(() => overflow(list)).toMatchObject({ start: false, end: true })
  await expect.poll(() => tabShare(host, 'right', 1), { timeout: 4_000 }).toBe(1)
  expect(getComputedStyle(list).scrollPaddingRight).toBe('12px')
  expect(tabs.map(tab => getComputedStyle(tab).filter)).not.toContainEqual(
    expect.stringMatching(/^blur\((?!0px)/)
  )
})

test('a tab blurs while the track edge cuts it, unless it is selected or wholly out of view', async () => {
  const { host, render } = await mount(
    <div style={{ width: 360 }}>
      <TabsOverflowExample />
    </div>
  )
  const { list, tabs } = parts(host)
  const track = list.parentElement!
  const cutUnselected = () =>
    tabs.some(tab => placement(tab) === 'cut' && !tab.hasAttribute('data-selected'))
  const blur = (tab: HTMLElement) => {
    const filter = getComputedStyle(tab).filter
    return filter === 'none' ? 0 : Number(/^blur\(([\d.]+)px\)$/.exec(filter)?.[1])
  }
  const placement = (tab: HTMLElement) => {
    const box = track.getBoundingClientRect()
    const left = box.left + track.clientLeft
    const right = left + track.clientWidth
    const rect = tab.getBoundingClientRect()
    if (rect.right <= left || rect.left >= right) return 'out'
    return rect.left >= left && rect.right <= right ? 'in' : 'cut'
  }
  // Every cut tab blurs by less than the full 4px; every other tab keeps no filter at all.
  const blurred = () =>
    tabs.map(tab => {
      const amount = blur(tab)
      const where = placement(tab)
      const cut = where === 'cut' && !tab.hasAttribute('data-selected')
      return { where, ok: cut ? amount > 0 && amount < 4 : amount === 0 }
    })
  const cutAtEnd = (tab: HTMLElement) => {
    const box = track.getBoundingClientRect()
    const rect = tab.getBoundingClientRect()
    list.scrollLeft +=
      rect.left + rect.width / 2 - (box.left + track.clientLeft + track.clientWidth)
  }

  const may = tabs[4]!
  cutAtEnd(may)
  await expect.poll(() => placement(may)).toBe('cut')
  await expect.poll(() => blurred().every(tab => tab.ok)).toBe(true)
  expect(blur(may)).toBeGreaterThan(0)
  expect(placement(tabs[5]!)).toBe('out')

  await act(async () => may.click())
  await expect.poll(() => placement(may)).toBe('in')
  cutAtEnd(may)
  await expect.poll(() => placement(may)).toBe('cut')
  await expect.poll(() => blurred().every(tab => tab.ok)).toBe(true)
  expect(blur(may)).toBe(0)

  await commands.emulatePreferences({ forcedColors: 'active', reducedMotion: 'no-preference' })
  expect(getComputedStyle(list).maskImage).toBe('none')
  expect(tabs.map(blur)).toEqual(tabs.map(() => 0))

  // The nearest direction decides, so a left-to-right list on a right-to-left page still blurs.
  await commands.emulatePreferences({ forcedColors: 'none', reducedMotion: 'no-preference' })
  await render(
    <div
      dir="rtl"
      style={{ width: 360 }}
    >
      <TabsOverflowExample dir="ltr" />
    </div>
  )
  const june = tabs[5]!
  cutAtEnd(june)
  await expect.poll(() => placement(june)).toBe('cut')
  await expect.poll(() => blurred().every(tab => tab.ok)).toBe(true)
  expect(blur(june)).toBeGreaterThan(0)

  // Chromium mirrors a right-to-left scroller's view timeline, so a cut tab there only fades.
  await render(
    <div
      dir="ltr"
      style={{ width: 360 }}
    >
      <TabsOverflowExample dir="rtl" />
    </div>
  )
  list.scrollLeft = -list.scrollWidth / 3
  await expect.poll(cutUnselected).toBe(true)
  await expect.poll(() => getComputedStyle(list).maskImage).toMatch(/^linear-gradient\(/)
  expect(tabs.map(blur)).toEqual(tabs.map(() => 0))
})

test('a change to the inherited track shape updates the clipped start without another gesture', async () => {
  const { host } = await mount(<Painted shape="var(--example-shape, round)" />)
  const { list } = parts(host)
  list.scrollLeft = list.scrollWidth
  await expect.poll(() => overflow(list)).toMatchObject({ start: true, end: false })
  const before = getComputedStyle(list).clipPath
  host.style.setProperty('--example-shape', 'superellipse(1.5)')
  await expect.poll(() => getComputedStyle(list).clipPath).not.toBe(before)
  const box = list.parentElement!.getBoundingClientRect()
  expect(
    await compareWithTrack(host, {
      x: [box.left - 12, box.left + 40],
      y: [box.top - 12, box.bottom + 12]
    })
  ).toEqual({ showing: 0, differing: 0 })
})

test('a shadow host can change the shape inherited by its scrolling list', async () => {
  const owner = document.createElement('div')
  const container = document.createElement('div')
  owner.attachShadow({ mode: 'open' }).append(container)
  document.body.append(owner)
  try {
    // The test document's utility stylesheet does not cross the shadow boundary.
    const hostStyles = document.querySelectorAll('style, link[rel="stylesheet"]')
    for (const style of hostStyles) owner.shadowRoot!.prepend(style.cloneNode(true))
    const { host } = await mount(<Painted shape="var(--example-shape, round)" />, false, container)
    const { list } = parts(host)
    await expect.poll(() => getComputedStyle(list).clipPath).toMatch(/^polygon\(/)
    const before = getComputedStyle(list).clipPath
    owner.style.setProperty('--example-shape', 'bevel')
    await expect.poll(() => getComputedStyle(list).clipPath).not.toBe(before)
  } finally {
    owner.remove()
  }
})

test('an image policy limited to same-origin URLs permits the scrolling clip', async () => {
  const frame = document.createElement('iframe')
  frame.srcdoc = `<meta http-equiv="Content-Security-Policy" content="img-src 'self'"><body></body>`
  const ready = new Promise<void>(resolve =>
    frame.addEventListener('load', () => resolve(), { once: true })
  )
  document.body.append(frame)
  await ready
  const doc = frame.contentDocument!
  const blocked: string[] = []
  doc.addEventListener('securitypolicyviolation', event => blocked.push(event.blockedURI))
  for (const style of document.querySelectorAll('style, link[rel="stylesheet"]'))
    doc.head.append(doc.importNode(style, true))
  const root = createRoot(doc.body)
  try {
    await act(async () => root.render(<Painted shape="superellipse(1.5)" />))
    const list = doc.querySelector<HTMLElement>('[role=tablist]')!
    await expect
      .poll(() => frame.contentWindow!.getComputedStyle(list).clipPath)
      .toMatch(/^polygon\(/)
    await new Promise<void>(resolve =>
      frame.contentWindow!.requestAnimationFrame(() =>
        frame.contentWindow!.requestAnimationFrame(() => resolve())
      )
    )
    expect(blocked).toEqual([])
  } finally {
    await act(async () => root.unmount())
    frame.remove()
  }
})

test('server-rendered lists cut both inline ends until measured, then only an overflowing end', async () => {
  const crowded = <Painted shape="superellipse(1.5)" />
  const roomy = (
    <Painted
      shape="superellipse(1.5)"
      months={['May', 'June']}
    />
  )
  for (const [tree, overflowing] of [
    [crowded, true],
    [roomy, false]
  ] as const) {
    const host = document.createElement('div')
    document.body.append(host)
    host.innerHTML = renderToString(tree)
    const { list } = parts(host)
    const track = list.parentElement!
    expect(list.hasAttribute('data-overflow-pending')).toBe(true)
    expect(getComputedStyle(track).overflowX).toBe('clip')
    // Before any script runs, a tab never paints into the room past either inline edge.
    const box = track.getBoundingClientRect()
    const rows = { y: [box.top + 36, box.top + 40] }
    const pixels = await capture(host.querySelector<HTMLElement>('[data-painted]')!)
    for (const x of [box.left - 6, box.right + 6]) {
      for (const y of rows.y) expect(pixels(x, y).ink).toBeLessThan(0.1)
    }
    expect(pixels(box.left + 40, box.top + 36).b).toBeGreaterThan(200)

    if (overflowing) {
      expect(
        await compareWithTrack(host, {
          x: [box.right - 40, box.right + 12],
          y: [box.top - 12, box.bottom + 12]
        })
      ).toEqual({ showing: 0, differing: 0 })
    }
    const errors: unknown[] = []
    let root!: Root
    await act(async () => {
      root = hydrateRoot(host, tree, { onRecoverableError: error => errors.push(error) })
    })
    mounted.push({ host, root })
    expect(errors).toEqual([])
    await painted()
    expect(list.hasAttribute('data-overflow-pending')).toBe(false)
    expect(overflow(list).overflowing).toBe(overflowing)
    expect(getComputedStyle(list).clipPath === 'none').toBe(!overflowing)
  }
})

for (const dir of ['ltr', 'rtl'] as const) {
  test(`${dir}: dragging across a tab scrolls without selecting it, and the next click selects`, async () => {
    const { host } = await mount(
      <div
        id="overflow-drag-example"
        style={{ width: 360 }}
      >
        <TabsOverflowExample dir={dir} />
      </div>
    )
    const { list, tabs, panels } = parts(host)
    await act(async () => {
      await commands.dragHandle(
        '#overflow-drag-example [role=tab][data-value=March]',
        dir === 'ltr' ? -150 : 150,
        false,
        false
      )
    })
    expect(list.scrollLeft * (dir === 'ltr' ? 1 : -1)).toBeGreaterThan(100)
    expect(list.hasAttribute('data-dragging')).toBe(false)
    expect(getComputedStyle(tabs[5]!).cursor).toBe('pointer')
    expect(tabs[0]).toHaveAttribute('aria-selected', 'true')
    expect(panels[0]!.hidden).toBe(false)
    await act(async () => userEvent.click(tabs[5]!))
    expect(tabs[5]).toHaveAttribute('aria-selected', 'true')
    expect(panels[5]!.hidden).toBe(false)
  })
}

for (const reducedMotion of ['reduce', 'no-preference'] as const) {
  for (const dir of ['ltr', 'rtl'] as const) {
    test(`${dir}, ${reducedMotion} motion: arrows and End reach the last tab and scroll it into view`, async () => {
      await commands.emulatePreferences({ forcedColors: 'none', reducedMotion })
      const { host } = await mount(
        <div style={{ width: 360 }}>
          <TabsOverflowExample dir={dir} />
        </div>
      )
      const { list, tabs } = parts(host)
      const forward = dir === 'rtl' ? '{ArrowLeft}' : '{ArrowRight}'
      await act(async () => tabs[0].focus())
      for (const tab of tabs.slice(1)) {
        await act(async () => userEvent.keyboard(forward))
        expect(document.activeElement).toBe(tab)
        await expect.poll(() => insideList(list, tab)).toBe(true)
      }
      expect(tabs[5].getAttribute('aria-selected')).toBe('true')
      await expect.poll(() => overflow(list)).toMatchObject({ start: true, end: false })
      await act(async () => userEvent.keyboard('{Home}'))
      expect(document.activeElement).toBe(tabs[0])
      await expect.poll(() => insideList(list, tabs[0])).toBe(true)
      await act(async () => userEvent.keyboard('{End}'))
      expect(document.activeElement).toBe(tabs[5])
      await expect.poll(() => insideList(list, tabs[5])).toBe(true)
    })
  }
}

function Row({
  value,
  motion = false,
  count = 12,
  onValueChange
}: {
  value: string
  motion?: boolean
  count?: number
  onValueChange?: (value: string) => void
}) {
  const many = Array.from({ length: count }, (_, index) => `tab-${index}`)
  const tabs = (
    <Tabs
      value={value}
      onValueChange={onValueChange}
    >
      <TabsList
        aria-label="Many"
        dragToSelect
        reveal="center"
      >
        {many.map(name => (
          <TabsTrigger
            key={name}
            value={name}
            style={{ width: 80 }}
          >
            {name}
          </TabsTrigger>
        ))}
      </TabsList>
    </Tabs>
  )
  return <div style={{ width: 360 }}>{motion ? <MotionProvider>{tabs}</MotionProvider> : tabs}</div>
}
const centre = (element: Element) => {
  const box = element.getBoundingClientRect()
  return box.left + box.width / 2
}
async function frames(count: number, read: () => number) {
  const seen: number[] = []
  for (let i = 0; i < count; i++) {
    await new Promise(resolve => requestAnimationFrame(resolve))
    seen.push(read())
  }
  return seen
}

test('reveal="center" centres the selected tab, short of the list ends', async () => {
  const { host, render } = await mount(<Row value="tab-0" />)
  const { list, tabs } = parts(host)
  await render(<Row value="tab-6" />)
  await expect.poll(() => Math.abs(centre(tabs[6]!) - centre(list))).toBeLessThan(1)
  await render(<Row value="tab-11" />)
  await expect.poll(() => list.scrollLeft).toBeCloseTo(list.scrollWidth - list.clientWidth, 0)
})

test('under motion the list scrolls on the indicator spring, so a centred indicator holds still', async () => {
  const { host, render } = await mount(
    <Row
      value="tab-5"
      motion
    />
  )
  const { list } = parts(host)
  const indicator = list.querySelector<HTMLElement>('[data-slot=tabs-indicator]')!
  await expect.poll(() => Math.abs(centre(indicator) - centre(list))).toBeLessThan(1)
  const before = list.scrollLeft
  await render(
    <Row
      value="tab-7"
      motion
    />
  )
  const held = await frames(20, () => centre(indicator) - centre(list))
  expect(list.scrollLeft - before).toBeGreaterThan(150)
  for (const offset of held) expect(Math.abs(offset)).toBeLessThan(1.5)

  // At the end the list cannot scroll, so the indicator travels instead.
  await render(
    <Row
      value="tab-10"
      motion
    />
  )
  await expect.poll(() => list.scrollLeft).toBeCloseTo(list.scrollWidth - list.clientWidth, 0)
  const end = list.scrollLeft
  await render(
    <Row
      value="tab-11"
      motion
    />
  )
  const travel = await frames(20, () => centre(indicator))
  expect(new Set(travel.map(Math.round)).size).toBeGreaterThan(5)
  expect(list.scrollLeft).toBeCloseTo(end, 0)
})

test('in a list that scrolls, a finger on the selected tab scrolls the list; the mouse still drags', async () => {
  const onValueChange = vi.fn()
  const { host } = await mount(
    <div id="touch-pan">
      <Row
        value="tab-5"
        onValueChange={onValueChange}
      />
    </div>
  )
  const { list } = parts(host)
  await expect.poll(() => overflow(list)).toMatchObject({ start: true, end: true })
  const selected = '#touch-pan [data-value=tab-5][role=tab]'
  const tab = list.querySelector<HTMLElement>('[data-value=tab-5]')!
  const indicator = list.querySelector<HTMLElement>('[data-slot=tabs-indicator]')!
  const before = list.scrollLeft
  const drift: number[] = []
  let recording = true
  const record = () => {
    drift.push(Math.abs(centre(indicator) - centre(tab)))
    if (recording) requestAnimationFrame(record)
  }
  requestAnimationFrame(record)
  await act(async () => commands.scrollViewport(selected, 120, 0, true))
  await expect.poll(() => list.scrollLeft - before).toBeGreaterThan(60)
  recording = false
  expect(Math.max(...drift)).toBeLessThan(1)
  expect(onValueChange).not.toHaveBeenCalled()
  expect(list).not.toHaveAttribute('data-dragging')
  await act(async () => commands.dragHandle(selected, 160, false, false))
  expect(onValueChange).toHaveBeenCalledExactlyOnceWith('tab-7')
})

test('tapping the next tab scrolls the list on the indicator spring, not in one jump', async () => {
  function Live() {
    const [value, setValue] = useState('tab-5')
    return (
      <div id="touch-tap">
        <Row
          value={value}
          onValueChange={setValue}
          motion
        />
      </div>
    )
  }
  const { host } = await mount(<Live />)
  const { list, tabs } = parts(host)
  const indicator = list.querySelector<HTMLElement>('[data-slot=tabs-indicator]')!
  await expect.poll(() => Math.abs(centre(indicator) - centre(list))).toBeLessThan(1)
  const before = list.scrollLeft
  const steps: number[] = []
  const offsets: number[] = []
  let last = list.scrollLeft
  let recording = true
  const record = () => {
    steps.push(Math.abs(list.scrollLeft - last))
    offsets.push(Math.abs(centre(indicator) - centre(list)))
    last = list.scrollLeft
    if (recording) requestAnimationFrame(record)
  }
  requestAnimationFrame(record)
  await act(async () => commands.touchButton('#touch-tap [data-value=tab-6][role=tab]', false))
  await frames(40, () => 0)
  recording = false
  expect(tabs[6]).toHaveAttribute('aria-selected', 'true')
  const travel = list.scrollLeft - before
  expect(travel).toBeGreaterThan(60)
  expect(Math.max(...steps)).toBeLessThan(travel / 2)
  expect(Math.max(...offsets)).toBeLessThan(1.5)
})

test('a mouse drag after keyboard focus scrolls the list on the indicator spring', async () => {
  function Live() {
    const [value, setValue] = useState('tab-5')
    return (
      <div id="focus-drag">
        <button type="button">Before</button>
        <Row
          value={value}
          onValueChange={setValue}
          motion
        />
      </div>
    )
  }
  const { host } = await mount(<Live />)
  const { list, tabs } = parts(host)
  await act(async () => host.querySelector('button')!.focus())
  await act(async () => userEvent.tab())
  expect(document.activeElement).toBe(tabs[5])
  const before = list.scrollLeft
  const steps: number[] = []
  let last = list.scrollLeft
  let recording = true
  const record = () => {
    steps.push(Math.abs(list.scrollLeft - last))
    last = list.scrollLeft
    if (recording) requestAnimationFrame(record)
  }
  requestAnimationFrame(record)
  await act(async () =>
    commands.dragHandle('#focus-drag [data-value=tab-5][role=tab]', 160, false, false)
  )
  await frames(40, () => 0)
  recording = false
  expect(tabs[7]).toHaveAttribute('aria-selected', 'true')
  const travel = list.scrollLeft - before
  expect(travel).toBeGreaterThan(60)
  expect(Math.max(...steps)).toBeLessThan(travel / 2)
})

test('a long scroll to the end leaves the indicator only the bounce of its travel on screen', async () => {
  const { host, render } = await mount(
    <Row
      value="tab-0"
      count={30}
      motion
    />
  )
  const { list } = parts(host)
  const indicator = list.querySelector<HTMLElement>('[data-slot=tabs-indicator]')!
  const from = centre(indicator)
  await render(
    <Row
      value="tab-29"
      count={30}
      motion
    />
  )
  const path = await frames(60, () => centre(indicator))
  const to = path.at(-1)!
  expect(list.scrollLeft).toBeGreaterThan(1500)
  // The list scrolls over 2000px, yet the indicator crosses under 300px of the screen, and its
  // overshoot is a spring's on that distance.
  expect(to - from).toBeLessThan(300)
  expect(Math.max(...path) - to).toBeLessThan(4)
})

test('tabbing to a clipped tab scrolls it into view', async () => {
  const { host } = await mount(
    <div style={{ width: 360 }}>
      <button type="button">Before</button>
      <TabsOverflowExample />
    </div>
  )
  const { list, tabs } = parts(host)
  list.scrollLeft = 12
  await expect.poll(() => overflow(list)).toMatchObject({ start: true, end: true })
  expect(insideList(list, tabs[0])).toBe(false)
  await act(async () => host.querySelector('button')!.focus())
  await act(async () => userEvent.tab())
  expect(document.activeElement).toBe(tabs[0])
  await expect.poll(() => insideList(list, tabs[0])).toBe(true)
})

test('revealing a selected tab never scrolls the page or a scrollable ancestor', async () => {
  function Fixture({ value }: { value: string }) {
    return (
      <div
        data-ancestor
        style={{ width: 360, overflowX: 'auto' }}
      >
        <div style={{ height: 2000 }} />
        <div style={{ width: 360 }}>
          <Tabs value={value}>
            <TabsList aria-label="Months">
              {['one', 'two', 'three', 'four', 'five', 'six'].map(item => (
                <TabsTrigger
                  key={item}
                  value={item}
                >
                  Month {item}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
        </div>
        <div style={{ width: 1200, height: 1 }} />
      </div>
    )
  }
  const { host, render } = await mount(<Fixture value="six" />)
  const ancestor = host.querySelector<HTMLElement>('[data-ancestor]')!
  const { list, tabs } = parts(host)
  expect(ancestor.scrollWidth).toBeGreaterThan(ancestor.clientWidth)
  expect(insideList(list, tabs[5])).toBe(true)
  expect(overflow(list)).toMatchObject({ start: true, end: false })
  expect([window.scrollX, window.scrollY, ancestor.scrollLeft]).toEqual([0, 0, 0])
  await render(<Fixture value="one" />)
  await expect.poll(() => insideList(list, tabs[0])).toBe(true)
  expect([window.scrollX, window.scrollY, ancestor.scrollLeft]).toEqual([0, 0, 0])
  await act(async () => {
    tabs[0].focus({ preventScroll: true })
    await userEvent.keyboard('{End}')
  })
  await expect.poll(() => insideList(list, tabs[5])).toBe(true)
  expect([window.scrollX, window.scrollY, ancestor.scrollLeft]).toEqual([0, 0, 0])
})
