import { act } from 'react'
import { expect, test, vi } from 'vitest'
import { userEvent } from 'vitest/browser'
import { Dropzone, Field } from '../../src/index.js'
import { mount } from './familyHarness.js'

test('mixed drops retain accepted files for native submission and reset the status', async () => {
  const selected = vi.fn()
  const { host } = await mount(
    <form>
      <Field label="Attachments">
        <Dropzone
          name="files"
          accept=".txt"
          multiple
          maxFiles={1}
          maxSize={4}
          style={{ '--rad-control-radius': '9999px' }}
          onFilesChange={selected}
        />
      </Field>
    </form>,
    true
  )
  const form = host.querySelector('form')!
  const input = host.querySelector('input')!
  const target = host.querySelector('[data-slot="dropzone"]')!
  const radius = getComputedStyle(target).borderTopLeftRadius
  expect(radius).toBe('20px')
  expect(input).toHaveAccessibleName('Attachments')
  const transfer = new DataTransfer()
  transfer.items.add(new File(['ok'], 'notes.TXT'))
  transfer.items.add(new File(['ok'], 'next.txt'))
  transfer.items.add(new File(['too long'], 'large.txt'))
  transfer.items.add(new File(['no'], 'image.jpg'))
  await act(async () => {
    target.dispatchEvent(
      new DragEvent('dragenter', { dataTransfer: transfer, bubbles: true, cancelable: true })
    )
  })
  expect(target).toHaveAttribute('data-state', 'drag-over')
  await act(async () => {
    target.dispatchEvent(
      new DragEvent('drop', { dataTransfer: transfer, bubbles: true, cancelable: true })
    )
  })
  expect(target).toHaveAttribute('data-state', 'rejected')
  input.focus()
  const focus = getComputedStyle(target)
  expect(focus.outlineStyle).toBe('solid')
  expect(focus.borderTopLeftRadius).toBe(radius)
  expect(focus.getPropertyValue('--_rad-focus-edge-color').trim()).toBe(
    focus.getPropertyValue('--rad-color-invalid').trim()
  )
  expect(
    selected.mock.calls[0][0].rejected.map((entry: { reason: string }) => entry.reason)
  ).toEqual(['count', 'size', 'type'])
  expect(new FormData(form).getAll('files').map(entry => (entry as File).name)).toEqual([
    'notes.TXT'
  ])
  await act(async () => form.reset())
  await expect.poll(() => target.getAttribute('data-state')).toBe('idle')
  expect(host.querySelector('[role="status"]')).toBeEmptyDOMElement()
})

test('the native chooser accepts files and uses the visible prompt as its name', async () => {
  const { host } = await mount(
    <Dropzone
      chooseLabel="Attach a report"
      accept="text/*"
    />
  )
  const input = host.querySelector('input')!
  expect(input).toHaveAccessibleName('Attach a report')
  const file = new File(['Report'], 'report.txt', { type: 'text/plain' })
  await act(async () => userEvent.upload(input, [file]))
  expect(host.querySelector('[data-slot="dropzone"]')).toHaveAttribute('data-state', 'accepted')
  expect(host.querySelector('[role="status"]')).toHaveTextContent('report.txt')
})

test('the focus outline uses the Field error color before any selection', async () => {
  const { host } = await mount(
    <Field
      label="Attachments"
      error="Choose at least one file."
      required
    >
      <Dropzone />
    </Field>
  )
  const input = host.querySelector('input')!
  const target = host.querySelector('[data-slot="dropzone"]')!
  input.focus()
  expect(input).toHaveAttribute('aria-invalid', 'true')
  expect(target).toHaveAttribute('data-state', 'idle')
  const focus = getComputedStyle(target)
  expect(focus.getPropertyValue('--_rad-focus-edge-color').trim()).toBe(
    focus.getPropertyValue('--rad-color-invalid').trim()
  )
})
