import { act } from 'react'
import { expect, test, vi } from 'vitest'
import { commands, userEvent } from 'vitest/browser'
import { LocaleProvider, Rating } from '../../src/index.js'
import { click, key, mount } from './familyHarness.js'

test('hover previews either direction and dragging commits only the final score', async () => {
  const change = vi.fn()
  const { host } = await mount(
    <form>
      <Rating
        label="Delivery"
        name="score"
        defaultValue={3}
        onValueChange={change}
      />
      <button type="button">Outside</button>
    </form>
  )
  const form = host.querySelector('form')!
  const [first, , third, , fifth] = form.querySelectorAll<HTMLLabelElement>(
    'label[data-slot="radio-wrapper"]'
  )
  const hover = (element: HTMLElement) => act(async () => userEvent.hover(element))
  const selected = () => new FormData(form).get('score')
  const filled = () => form.querySelectorAll('[data-filled]').length
  await hover(first)
  expect(filled()).toBe(1)
  await hover(fifth)
  expect(filled()).toBe(5)
  expect(selected()).toBe('3')
  expect(change).not.toHaveBeenCalled()
  await hover(form.querySelector('button')!)
  expect(filled()).toBe(3)

  third.id = 'third-rating-option'
  const offset = first.getBoundingClientRect().x - third.getBoundingClientRect().x
  await act(async () => commands.dragHandle('#third-rating-option', offset, true, false))
  expect(selected()).toBe('3')
  expect(change).not.toHaveBeenCalled()
  await act(async () => commands.dragHandle('#third-rating-option', offset, false, false))
  expect(selected()).toBe('1')
  expect(filled()).toBe(1)
  expect(change).toHaveBeenCalledExactlyOnceWith(1)
})

test('rating uses native radios and restores the initial form value on reset', async () => {
  // The pointer rests on the star the previous test dragged to; hovering previews its score.
  await userEvent.unhover(document.body)
  const { host } = await mount(
    <form>
      <Rating
        label="Delivery"
        name="score"
        defaultValue={2}
        required
      />
    </form>,
    true
  )
  const form = host.querySelector('form')!
  const options = Array.from(form.querySelectorAll('input'))
  const selected = () => form.querySelector('input:checked')
  expect(selected()).toBe(options[1])
  expect(options[1]).toHaveAccessibleName('2 out of 5')
  await act(async () => options[1].focus())
  await key('{ArrowRight}')
  expect(selected()).toBe(options[2])
  expect(form.querySelectorAll('[data-filled]')).toHaveLength(3)
  expect(new FormData(form).get('score')).toBe('3')
  await act(async () => form.reset())
  await expect.poll(selected).toBe(options[1])
})

test('RTL renders in inline direction and a read-only rating exposes only score text', async () => {
  const { host } = await mount(
    <LocaleProvider locale="he-IL">
      <Rating
        label="Service"
        defaultValue={2}
      />
      <Rating
        label="Store rating"
        defaultValue={4}
        readOnly
      />
    </LocaleProvider>
  )
  const groups = host.querySelectorAll('fieldset')
  const [first, second] = groups[0].querySelectorAll('[data-slot="rating-icon"]')
  expect(first.getBoundingClientRect().x).toBeGreaterThan(second.getBoundingClientRect().x)
  await click(second.closest('label')!)
  expect(groups[0].querySelector('input:checked')).toHaveAttribute('value', '2')
  await act(async () => groups[0].querySelector<HTMLInputElement>('input:checked')?.focus())
  await key('{ArrowLeft}')
  expect(groups[0].querySelector('input:checked')).toHaveAttribute('value', '3')
  expect(groups[1].querySelector('input')).toBeNull()
  expect(groups[1].querySelector('.sr-only')).toHaveTextContent('4 out of 5')
})

test('an invalid rating marks every radio and describes it with the error', async () => {
  const { host } = await mount(
    <Rating
      label="Delivery"
      max={3}
      error="Rate the delivery"
    />
  )
  const radios = [...host.querySelectorAll('input')]
  expect(host.querySelector('fieldset')!.hasAttribute('aria-invalid')).toBe(false)
  for (const radio of radios) {
    expect(radio).toHaveAttribute('aria-invalid', 'true')
    expect(radio).toHaveAccessibleDescription('Rate the delivery')
  }
})
