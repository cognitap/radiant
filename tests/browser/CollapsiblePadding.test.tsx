import { act, type ReactNode } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, expect, test, vi } from 'vitest'
import { userEvent } from 'vitest/browser'
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
  ThemeScope
} from '../../src/index.js'
import type { ThemeStyle } from '../../src/themes/defineTheme.js'
import '../../.storybook/styles.css'

vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
const mounted: Array<{ root: Root; host: HTMLDivElement }> = []

async function mount(tree: ReactNode) {
  const host = document.createElement('div')
  document.body.append(host)
  let root!: Root
  await act(async () => {
    root = createRoot(host)
    root.render(<ThemeScope>{tree}</ThemeScope>)
  })
  mounted.push({ root, host })
  return host
}

afterEach(async () => {
  for (const { root, host } of mounted.splice(0)) {
    await act(async () => root.unmount())
    host.remove()
  }
})

function collapsible(style: ThemeStyle) {
  return (
    <Collapsible
      defaultOpen
      style={style}
    >
      <CollapsibleTrigger>Shipping</CollapsibleTrigger>
      <CollapsibleContent>Ships in two days.</CollapsibleContent>
    </Collapsible>
  )
}

function accordion(style: ThemeStyle) {
  return (
    <Accordion
      type="single"
      defaultValue="shipping"
    >
      <AccordionItem
        value="shipping"
        style={style}
      >
        <AccordionTrigger>Shipping</AccordionTrigger>
        <AccordionContent>Ships in two days.</AccordionContent>
      </AccordionItem>
    </Accordion>
  )
}

function padding(host: HTMLElement) {
  const trigger = getComputedStyle(host.querySelector('summary')!)
  const content = getComputedStyle(host.querySelector('[data-slot~=collapsible-content]')!)
  return {
    trigger: trigger.padding,
    contentInline: content.paddingLeft,
    contentBottom: content.paddingBottom
  }
}

const families = [
  { name: 'Collapsible', render: collapsible },
  { name: 'Accordion', render: accordion }
]

for (const { name, render } of families) {
  test(`${name}: the shared padding token sets trigger and content`, async () => {
    const host = await mount(render({ '--rad-collapsible-padding': '18px' }))
    expect(padding(host)).toEqual({
      trigger: '18px',
      contentInline: '18px',
      contentBottom: '18px'
    })
  })

  test(`${name}: the trigger padding token moves only the trigger`, async () => {
    const base = padding(await mount(render({ '--rad-collapsible-padding': '18px' })))
    const host = await mount(
      render({ '--rad-collapsible-padding': '18px', '--rad-collapsible-trigger-padding': '30px' })
    )
    expect(padding(host)).toEqual({ ...base, trigger: '30px' })
  })

  test(`${name}: the content padding token moves only the content`, async () => {
    const base = padding(await mount(render({ '--rad-collapsible-padding': '18px' })))
    const host = await mount(
      render({ '--rad-collapsible-padding': '18px', '--rad-collapsible-content-padding': '6px' })
    )
    expect(padding(host)).toEqual({ ...base, contentInline: '6px', contentBottom: '6px' })
  })

  test(`${name}: without the shared token the surface padding applies to both`, async () => {
    const host = await mount(render({ '--rad-surface-padding': '22px' }))
    expect(padding(host)).toEqual({
      trigger: '22px',
      contentInline: '22px',
      contentBottom: '22px'
    })
  })
}

test('the closed border fits its trigger and the open panel includes the themed gap', async () => {
  const host = await mount(
    <Collapsible
      motion="off"
      style={{ '--rad-collapsible-gap': '18px' }}
    >
      <CollapsibleTrigger>Shipping</CollapsibleTrigger>
      <CollapsibleContent>Ships in two days.</CollapsibleContent>
    </Collapsible>
  )
  const root = host.querySelector('details')!
  const trigger = host.querySelector('summary')!
  const panel = host.querySelector('[data-slot~=collapsible-content]')!
  const border = parseFloat(getComputedStyle(root).borderBottomWidth)

  expect(root.getBoundingClientRect().bottom - trigger.getBoundingClientRect().bottom).toBeCloseTo(
    border
  )

  await act(async () => trigger.click())
  expect(root.open).toBe(true)
  expect(
    panel.getBoundingClientRect().top +
      parseFloat(getComputedStyle(panel).paddingTop) -
      trigger.getBoundingClientRect().bottom
  ).toBeCloseTo(18)
})

test('the trigger keeps its hover fill and rounded corners while opening and closing', async () => {
  const host = await mount(
    <Collapsible
      motion="off"
      style={{ '--rad-collapsible-radius': '20px', '--rad-motion-color-duration': '0ms' }}
    >
      <CollapsibleTrigger>Shipping</CollapsibleTrigger>
      <CollapsibleContent>Ships in two days.</CollapsibleContent>
    </Collapsible>
  )
  const surface = host.querySelector('details')!
  const trigger = host.querySelector('summary')!
  const idle = getComputedStyle(surface).backgroundColor

  await userEvent.hover(trigger)
  const hover = getComputedStyle(trigger).backgroundColor
  expect(hover).not.toBe('rgba(0, 0, 0, 0)')
  expect(getComputedStyle(surface).backgroundColor).toBe(idle)

  await act(async () => trigger.click())
  expect(getComputedStyle(surface).backgroundColor).toBe(idle)
  const style = getComputedStyle(trigger)
  expect(style.backgroundColor).toBe(hover)
  expect(style.borderBottomLeftRadius).toBe(style.borderTopLeftRadius)
  expect(style.borderBottomRightRadius).toBe(style.borderTopRightRadius)

  await act(async () => trigger.click())
  expect(getComputedStyle(surface).backgroundColor).toBe(idle)
  expect(getComputedStyle(trigger).backgroundColor).toBe(hover)
})
