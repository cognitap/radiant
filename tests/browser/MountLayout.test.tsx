import { act } from 'react'
import { flushSync } from 'react-dom'
import { createRoot, hydrateRoot, type Root } from 'react-dom/client'
import { renderToString } from 'react-dom/server'
import { afterEach, expect, test, vi } from 'vitest'
import { commands } from 'vitest/browser'
import {
  Menubar,
  MenubarContent,
  MenubarItem,
  MenubarMenu,
  MenubarPortal,
  MenubarTrigger,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  ToggleGroup,
  ToggleGroupItem
} from '../../src/index.js'
import type {} from './layoutCommands.js'
import '../../.storybook/styles.css'

vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)

const topics = [
  'Overview',
  'Pricing',
  'Reviews',
  'Specifications',
  'Shipping',
  'Returns',
  'Warranty',
  'Accessories'
]

function TabsCase(props: {
  name: string
  selected: string
  width?: number
  dir?: 'ltr' | 'rtl'
  orientation?: 'horizontal' | 'vertical'
  drag?: boolean
  hidden?: boolean
}) {
  return (
    <section
      data-case={props.name}
      dir={props.dir}
      hidden={props.hidden}
      style={{ width: props.width ?? 300, marginBlock: 8 }}
    >
      <Tabs
        defaultValue={props.selected}
        orientation={props.orientation}
      >
        <TabsList
          aria-label={props.name}
          dragToSelect={props.drag}
        >
          {topics.map(topic => (
            <TabsTrigger
              key={topic}
              value={topic}
              disabled={topic === 'Returns'}
            >
              {topic}
            </TabsTrigger>
          ))}
        </TabsList>
        <TabsContent value={props.selected}>{props.name}</TabsContent>
      </Tabs>
    </section>
  )
}

function ToggleCase(props: {
  name: string
  variant?: 'segmented' | 'buttons'
  orientation?: 'horizontal' | 'vertical'
  dir?: 'ltr' | 'rtl'
  drag?: boolean
}) {
  return (
    <section
      data-case={props.name}
      dir={props.dir}
      style={{ marginBlock: 8 }}
    >
      <ToggleGroup
        aria-label={props.name}
        variant={props.variant ?? 'segmented'}
        orientation={props.orientation}
        dragToSelect={props.drag}
        defaultValue="month"
      >
        {['day', 'week', 'month', 'year'].map(value => (
          <ToggleGroupItem
            key={value}
            value={value}
            disabled={value === 'week'}
          >
            {value}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
    </section>
  )
}

const page = (
  <>
    <TabsCase
      name="ltr"
      selected="Accessories"
    />
    <TabsCase
      name="rtl"
      selected="Warranty"
      dir="rtl"
    />
    <TabsCase
      name="drag"
      selected="Shipping"
      width={360}
      drag
    />
    <TabsCase
      name="vertical"
      selected="Reviews"
      width={600}
      orientation="vertical"
      drag
    />
    <TabsCase
      name="disabled"
      selected="Returns"
    />
    <TabsCase
      name="hidden"
      selected="Accessories"
      hidden
    />
    <ToggleCase name="segmented" />
    <ToggleCase
      name="segmented rtl"
      dir="rtl"
      drag
    />
    <ToggleCase
      name="vertical toggles"
      orientation="vertical"
    />
    <ToggleCase
      name="buttons"
      variant="buttons"
    />
  </>
)

// A frame's layout passes run before it paints, so the frame after the next shows what it painted.
const painted = () =>
  new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))

const mounted: { host: HTMLDivElement; root: Root }[] = []
afterEach(async () => {
  for (const { host, root } of mounted.splice(0)) {
    await act(async () => root.unmount())
    host.remove()
  }
})

/** Mounts the page and resolves with what its first painted frame shows. */
async function mount(hydrate: boolean) {
  const host = document.createElement('div')
  document.body.append(host)
  if (hydrate) {
    host.innerHTML = renderToString(page)
    await painted()
  }
  let root!: Root
  await act(async () => {
    if (hydrate) root = hydrateRoot(host, page)
    else flushSync(() => (root = createRoot(host)).render(page))
  })
  mounted.push({ host, root })
  await painted()
  return host
}

function box(element: Element) {
  const { left, top, width, height } = element.getBoundingClientRect()
  return [left, top, width, height]
}
// Layout offsets round to whole pixels, so a box drawn from them may sit a pixel off.
function covers(indicator: number[] | null, selected: number[]) {
  return !!indicator && indicator.every((value, index) => Math.abs(value - selected[index]!) <= 1)
}

function tabsCase(host: HTMLElement, name: string) {
  const list = host.querySelector<HTMLElement>(`[data-case="${name}"] [role=tablist]`)!
  const tabs = Array.from(list.querySelectorAll<HTMLButtonElement>('[role=tab]'))
  const selected = tabs.find(tab => tab.hasAttribute('data-selected'))!
  const track = list.parentElement!.getBoundingClientRect()
  const tab = selected.getBoundingClientRect()
  const mark = list.querySelector<HTMLElement>('[data-slot=tabs-indicator]')
  return {
    pending: list.hasAttribute('data-overflow-pending'),
    overflowing: list.hasAttribute('data-overflowing'),
    start: list.hasAttribute('data-overflow-start'),
    end: list.hasAttribute('data-overflow-end'),
    clipped: getComputedStyle(list).clipPath.startsWith('polygon('),
    // The selected tab sits wholly inside the track, clear of the scrolled edges.
    revealed: tab.left >= track.left - 1 && tab.right <= track.right + 1,
    stop: tabs.filter(item => item.tabIndex === 0).map(item => item.dataset.value),
    indicator: mark && !mark.hidden ? box(mark) : null,
    selected: box(selected)
  }
}

function toggleCase(host: HTMLElement, name: string) {
  const group = host.querySelector<HTMLElement>(`[data-case="${name}"] [role=group]`)!
  const items = Array.from(group.querySelectorAll<HTMLButtonElement>('button'))
  const mark = group.querySelector<HTMLElement>('[data-rad-indicator]')
  return {
    stop: items.filter(item => item.tabIndex === 0).map(item => item.value),
    indicator: mark && !mark.hidden ? box(mark) : null,
    selected: box(items.find(item => item.getAttribute('aria-pressed') === 'true')!)
  }
}

function everyCase(host: HTMLElement) {
  return Array.from(host.querySelectorAll('[data-case]'), section => {
    const name = section.getAttribute('data-case')!
    return section.querySelector('[role=tablist]') ? tabsCase(host, name) : toggleCase(host, name)
  })
}

for (const hydrate of [false, true]) {
  test(`${hydrate ? 'hydrated' : 'mounted'} lists and groups paint measured from their first frame`, async () => {
    const host = await mount(hydrate)
    const ltr = tabsCase(host, 'ltr')
    expect(ltr).toMatchObject({
      pending: false,
      overflowing: true,
      start: true,
      end: false,
      clipped: true,
      revealed: true,
      stop: ['Accessories'],
      indicator: null
    })
    expect(tabsCase(host, 'rtl')).toMatchObject({
      overflowing: true,
      start: true,
      clipped: true,
      revealed: true,
      stop: ['Warranty']
    })
    const drag = tabsCase(host, 'drag')
    expect(drag).toMatchObject({ overflowing: true, revealed: true, stop: ['Shipping'] })
    expect(covers(drag.indicator, drag.selected)).toBe(true)
    const vertical = tabsCase(host, 'vertical')
    expect(vertical).toMatchObject({ overflowing: false, stop: ['Reviews'] })
    expect(covers(vertical.indicator, vertical.selected)).toBe(true)
    // A disabled selection hands the tab stop to the first enabled tab.
    expect(tabsCase(host, 'disabled').stop).toEqual(['Overview'])
    expect(tabsCase(host, 'hidden').stop).toEqual(['Accessories'])
    for (const name of ['segmented', 'segmented rtl', 'vertical toggles']) {
      const group = toggleCase(host, name)
      expect(group.stop).toEqual(['month'])
      expect(covers(group.indicator, group.selected)).toBe(true)
    }
    expect(toggleCase(host, 'buttons')).toMatchObject({ stop: ['month'], indicator: null })

    // Later frames change nothing the first one painted.
    const shown = everyCase(host)
    await painted()
    await painted()
    expect(everyCase(host)).toEqual(shown)
  })
}

test('a list that mounts hidden measures and reveals its selected tab in the frame that shows it', async () => {
  const host = await mount(false)
  const section = host.querySelector<HTMLElement>('[data-case=hidden]')!
  section.hidden = false
  await painted()
  expect(tabsCase(host, 'hidden')).toMatchObject({
    pending: false,
    overflowing: true,
    start: true,
    end: false,
    clipped: true,
    revealed: true,
    stop: ['Accessories']
  })
})

test('a section the browser never lays out still gets its tab stops', async () => {
  const host = document.createElement('div')
  document.body.append(host)
  let root!: Root
  await act(async () => {
    root = createRoot(host)
    root.render(
      <>
        <div style={{ height: 4000 }} />
        <section style={{ contentVisibility: 'auto', containIntrinsicSize: 'auto 200px' }}>
          <Menubar aria-label="App">
            {['File', 'Edit'].map(name => (
              <MenubarMenu
                key={name}
                value={name}
              >
                <MenubarTrigger>{name}</MenubarTrigger>
                <MenubarPortal>
                  <MenubarContent>
                    <MenubarItem>Open</MenubarItem>
                  </MenubarContent>
                </MenubarPortal>
              </MenubarMenu>
            ))}
          </Menubar>
          <ToggleGroup
            aria-label="Range"
            defaultValue="month"
          >
            <ToggleGroupItem value="day">Day</ToggleGroupItem>
            <ToggleGroupItem value="month">Month</ToggleGroupItem>
          </ToggleGroup>
        </section>
      </>
    )
  })
  mounted.push({ host, root })
  await painted()
  const stops = (selector: string) =>
    Array.from(host.querySelectorAll<HTMLElement>(selector))
      .filter(item => item.tabIndex === 0)
      .map(item => item.textContent)
  expect(stops('[role=menubar] [role=menuitem]')).toEqual(['File'])
  expect(stops('[role=group] button')).toEqual(['Month'])
})

test('mounting lists and groups forces no style or layout', async () => {
  const host = document.createElement('div')
  document.body.append(host)
  await painted()
  await commands.startLayoutTrace()
  let root!: Root
  await act(async () => {
    root = createRoot(host)
    root.render(page)
  })
  mounted.push({ host, root })
  await painted()
  await painted()
  const forced = await commands.stopLayoutTrace()
  const radiant = (events: typeof forced) =>
    events.filter(event => event.stack.some(frame => frame.includes(' /src/')))
  expect(radiant(forced)).toEqual([])
  // The lists did measure, and the trace sees layout that Radiant code forces.
  expect(tabsCase(host, 'ltr')).toMatchObject({ overflowing: true, revealed: true })
  await commands.startLayoutTrace()
  host.style.paddingInlineStart = '1px'
  await act(async () =>
    host
      .querySelector('[data-case=ltr] [role=tab]')!
      .dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true }))
  )
  expect(radiant(await commands.stopLayoutTrace())).not.toEqual([])
})
