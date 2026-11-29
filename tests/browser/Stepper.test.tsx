import { act } from 'react'
import { commands } from 'vitest/browser'
import { expect, test, vi } from 'vitest'
import { LocaleProvider, Stepper, type StepperStep } from '../../src/index.js'
import { click, key, mount } from './familyHarness.js'

const steps: readonly StepperStep[] = [
  { value: 'address', label: 'Address' },
  { value: 'pickup', label: 'Pickup', disabled: true },
  { value: 'delivery', label: 'Delivery' },
  { value: 'review', label: 'Review' }
]

function workflow(host: HTMLElement) {
  const list = host.querySelector('ol')!
  const item = (value: string) => list.querySelector<HTMLElement>(`[data-value="${value}"]`)!
  const button = (value: string) => item(value).querySelector('button')!
  const status = (value: string) =>
    item(value).querySelector<HTMLElement>('[data-slot="stepper-status"]')!
  const current = () => list.querySelector('[aria-current="step"]')
  return { list, item, button, status, current }
}

test('linear navigation skips disabled steps, permits one forward step and never submits a form', async () => {
  const change = vi.fn()
  const submit = vi.fn()
  const { host } = await mount(
    <form
      onSubmit={event => {
        event.preventDefault()
        submit()
      }}
    >
      <Stepper
        aria-label="Shipping setup"
        steps={steps}
        onValueChange={change}
      />
      <button type="submit">Submit order</button>
    </form>,
    true
  )
  const { list, item, button, status, current } = workflow(host)
  expect(host.querySelector('nav')).toHaveAccessibleName('Shipping setup')
  expect(list.querySelectorAll('li')).toHaveLength(4)
  expect(current()).toBe(button('address'))
  expect(button('address')).toHaveAccessibleName('Address 1')
  expect(status('address')).toHaveTextContent('Current')
  expect(status('address')).toHaveClass('sr-only')
  expect(button('pickup')).toBeDisabled()
  expect(button('delivery')).toBeEnabled()
  expect(button('review')).toBeDisabled()
  expect(status('review')).toHaveTextContent('Upcoming')

  await act(async () => button('address').focus())
  await key('{Tab}')
  expect(button('delivery')).toHaveFocus()
  await key('{Enter}')
  expect(current()).toBe(button('delivery'))
  expect(button('delivery')).toHaveFocus()
  expect(change).toHaveBeenCalledExactlyOnceWith('delivery')
  expect(status('address')).toHaveTextContent('Completed')
  expect(button('address')).toHaveAccessibleName('Address')
  expect(button('address')).toHaveAccessibleDescription('Completed')
  expect(status('pickup')).toHaveTextContent('Upcoming')
  expect(button('review')).toBeEnabled()
  await key('{Tab}{Space}')
  expect(current()).toBe(button('review'))
  expect(change).toHaveBeenLastCalledWith('review')
  await click(item('address').querySelector('label')!)
  expect(current()).toBe(button('address'))
  expect(button('review')).toBeDisabled()
  expect(submit).not.toHaveBeenCalled()
  expect(list.querySelectorAll('[aria-current]')).toHaveLength(1)
})

test('free navigation honors a controlled owner and exposes hidden status and visible errors in forced colors', async () => {
  const choose = vi.fn()
  const review: readonly StepperStep[] = [
    { value: 'profile', label: 'Profile', completed: true },
    { value: 'references', label: 'References', error: 'Add a second reference.' },
    { value: 'documents', label: 'Documents' },
    { value: 'submit', label: 'Submit', completed: true }
  ]
  const renderSteps = (value: string) => (
    <Stepper
      aria-label="Application review"
      steps={review}
      value={value}
      navigation="free"
      onValueChange={choose}
      statusLabels={{ error: 'Action required', completed: 'Done' }}
    />
  )
  const { host, render } = await mount(renderSteps('references'))
  const { button, status, current } = workflow(host)
  await commands.emulatePreferences({ forcedColors: 'active', reducedMotion: 'no-preference' })
  expect(current()).toBe(button('references'))
  expect(status('references')).toHaveClass('sr-only')
  expect(status('references')).toHaveTextContent('Action required')
  expect(host.querySelector('[data-slot="stepper-error"]')).toBeVisible()
  expect(button('references')).toHaveAccessibleName('References')
  expect(button('references')).toHaveAccessibleDescription(
    'Action required Add a second reference.'
  )
  expect(status('profile')).toHaveTextContent('Done')

  await click(button('submit'))
  expect(choose).toHaveBeenCalledExactlyOnceWith('submit')
  expect(current()).toBe(button('references'))
  await render(renderSteps('submit'))
  expect(current()).toBe(button('submit'))
  expect(button('submit')).toHaveAccessibleDescription('Done')
  expect(status('submit')).toHaveTextContent('Done')
  expect(status('documents')).toHaveTextContent('Upcoming')
  expect(status('references')).toHaveTextContent('Action required')
})

test('RTL follows logical inline order and vertical connectors align with the indicators', async () => {
  const renderSteps = (orientation: 'horizontal' | 'vertical') => (
    <LocaleProvider locale="he-IL">
      <Stepper
        aria-label="Steps"
        steps={steps}
        defaultValue="delivery"
        orientation={orientation}
        className="w-[30rem]"
      />
    </LocaleProvider>
  )
  const { host, render } = await mount(renderSteps('horizontal'))
  const { item, current, button } = workflow(host)
  const marker = (value: string) => button(value).getBoundingClientRect()
  const connector = () =>
    item('address').querySelector('[data-slot="stepper-connector"]')!.getBoundingClientRect()
  expect(host.querySelector('nav')).toHaveStyle({ direction: 'rtl' })
  expect(marker('address').left).toBeGreaterThan(marker('pickup').right)
  expect(connector().left).toBeCloseTo(marker('pickup').left + marker('pickup').width / 2, 1)
  expect(connector().right).toBeCloseTo(marker('address').left + marker('address').width / 2, 1)
  expect(connector().width).toBeGreaterThan(10)
  const targetAtMarker = (value: string) => {
    const bounds = marker(value)
    return document
      .elementFromPoint(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2)
      ?.closest('button')
  }
  expect(targetAtMarker('address')).toBe(button('address'))

  await render(renderSteps('vertical'))
  expect(marker('address').bottom).toBeLessThan(marker('pickup').top)
  expect(marker('address').left).toBe(marker('pickup').left)
  const center = marker('address').x + marker('address').width / 2
  expect(Math.abs(connector().x + connector().width / 2 - center)).toBeLessThanOrEqual(1)
  expect(connector().top).toBeCloseTo(marker('address').top + marker('address').height / 2, 1)
  expect(connector().bottom).toBeCloseTo(marker('pickup').top + marker('pickup').height / 2, 1)
  expect(connector().height).toBeGreaterThan(0)
  expect(current()).toBe(button('delivery'))
  expect(targetAtMarker('address')).toBe(button('address'))
})
