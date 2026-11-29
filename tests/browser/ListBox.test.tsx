import { act } from 'react'
import { expect, test, vi } from 'vitest'
import {
  defineTheme,
  Field,
  Input,
  ListBox,
  LocaleProvider,
  ThemeScope,
  type ListBoxOption
} from '../../src/index.js'
import { click, key, mount, pause } from './familyHarness.js'

const items: ListBoxOption[] = [
  {
    value: 'launch',
    textValue: 'Product launch',
    label: (
      <>
        <strong>Product launch</strong>
        <div>Coordinate the rollout.</div>
      </>
    )
  },
  { value: 'archive', label: 'Archive', disabled: true },
  { value: 'research', label: 'Études' },
  { value: 'design', label: 'Design brief' }
]

test.each(['small', 'medium', 'large'] as const)(
  'the %s panel surrounds the selected row with aligned corners and a Font Awesome check',
  async controlSize => {
    const { host } = await mount(
      <ThemeScope
        theme={defineTheme({
          id: 'list-box-corners',
          name: 'ListBox corners',
          tokens: { control: { radius: '9999px', cornerShape: 'superellipse(1.5)' } }
        })}
      >
        <Input
          aria-label="Filter"
          controlSize={controlSize}
        />
        <ListBox
          aria-label="Templates"
          items={items}
          defaultValue="launch"
          controlSize={controlSize}
        />
      </ThemeScope>
    )
    const input = host.querySelector<HTMLInputElement>('input')!
    const list = host.querySelector('[role="listbox"]')!
    const selected = list.querySelector('[aria-selected="true"]')!
    const listStyle = getComputedStyle(list)
    const rowStyle = getComputedStyle(selected)
    const listBounds = list.getBoundingClientRect()
    const rowBounds = selected.getBoundingClientRect()
    const rowRadius = parseFloat(rowStyle.borderTopLeftRadius)
    const difference = parseFloat(listStyle.borderTopLeftRadius) - rowRadius
    const shape = getComputedStyle(input).getPropertyValue('corner-top-left-shape')
    expect(rowRadius).toBe(input.offsetHeight / 2)
    expect(difference).toBeCloseTo(rowBounds.left - listBounds.left)
    expect(difference).toBeCloseTo(rowBounds.top - listBounds.top)
    expect(listStyle.getPropertyValue('corner-top-left-shape')).toBe(shape)
    expect(rowStyle.getPropertyValue('corner-top-left-shape')).toBe(shape)
    expect(
      selected.querySelector('[aria-hidden="true"] svg[viewBox="0 32 448 448"]')
    ).not.toBeNull()
  }
)

test('rich options and localized typeahead keep keyboard focus independent of selection', async () => {
  const { host } = await mount(
    <form>
      <LocaleProvider locale="fr-FR">
        <Field
          label="Template"
          description="Choose a starting point"
          required
        >
          <ListBox
            name="template"
            items={items}
          />
        </Field>
      </LocaleProvider>
    </form>,
    true
  )
  const form = host.querySelector('form')!
  const box = host.querySelector<HTMLElement>('[role=listbox]')!
  const active = () => document.getElementById(box.getAttribute('aria-activedescendant')!)
  expect(box).toHaveAccessibleName('Template')
  expect(box).toHaveAccessibleDescription('Choose a starting point')
  await click(host.querySelector('label')!)
  expect(box).toHaveFocus()
  expect(box).not.toHaveAttribute('aria-invalid')
  await act(async () => expect(form.reportValidity()).toBe(false))
  expect(box).toHaveAttribute('aria-invalid', 'true')
  expect(box).toHaveAttribute('data-invalid')
  expect(active()).toHaveAccessibleName('Product launch Coordinate the rollout.')
  await key('{ArrowDown}')
  expect(active()).toHaveAccessibleName('Études')
  expect(active()).toHaveAttribute('aria-selected', 'false')
  await key('{End}')
  expect(active()).toHaveAccessibleName('Design brief')
  await act(async () =>
    box.dispatchEvent(new KeyboardEvent('keydown', { key: 'é', bubbles: true }))
  )
  expect(active()).toHaveAccessibleName('Études')
  await key('{Enter}')
  expect(new FormData(form).getAll('template')).toEqual(['research'])
  expect(form.checkValidity()).toBe(true)
  expect(box).not.toHaveAttribute('aria-invalid')
  await key('{Home}')
  expect(active()).toHaveAccessibleName('Product launch Coordinate the rollout.')
  expect(active()).toHaveAttribute('aria-selected', 'false')
  await act(async () => form.reset())
  await pause(15)
  expect(new FormData(form).get('template')).toBe('')
  expect(box).not.toHaveAttribute('aria-invalid')
})

test('multiple submits repeated values and reset restores uncontrolled defaults and controlled values', async () => {
  const change = vi.fn()
  const { host } = await mount(
    <>
      <form id="project-form" />
      <ListBox
        aria-label="Templates"
        type="multiple"
        items={items}
        name="templates"
        form="project-form"
        defaultValue={['launch']}
      />
      <ListBox
        aria-label="Pinned"
        type="multiple"
        items={items}
        name="pinned"
        form="project-form"
        value={['design']}
        onValueChange={change}
      />
    </>
  )
  const form = host.querySelector('form')!
  const [box, controlled] = host.querySelectorAll('[role=listbox]')
  const options = box.querySelectorAll('[role=option]')
  expect(options[1]).toHaveAttribute('aria-disabled', 'true')
  await act(async () => (options[1] as HTMLElement).click())
  expect(new FormData(form).getAll('templates')).toEqual(['launch'])
  await click(options[2] as HTMLElement)
  await key('{End} ')
  expect(new FormData(form).getAll('templates')).toEqual(['launch', 'research', 'design'])
  await click(controlled.querySelector<HTMLElement>('[role=option]')!)
  expect(change).toHaveBeenCalledWith(['design', 'launch'])
  expect(new FormData(form).getAll('pinned')).toEqual(['design'])
  await act(async () => form.reset())
  await pause(15)
  expect(new FormData(form).getAll('templates')).toEqual(['launch'])
  expect(new FormData(form).getAll('pinned')).toEqual(['design'])
  expect(change).toHaveBeenCalledTimes(1)
})
