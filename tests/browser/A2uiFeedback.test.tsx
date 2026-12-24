import { act } from 'react'
import { expect, test, vi } from 'vitest'
import { userEvent } from 'vitest/browser'
import {
  A2UI_PROTOCOL_VERSION,
  A2uiSurface,
  radiantA2uiExtensionRegistry,
  validateA2uiAccessibility,
  type A2uiActionPayload,
  type A2uiMessage,
  type A2uiSurfaceLabels,
  type CatalogDiagnostic
} from '../../src/a2ui/index.js'
import {
  accordionFixtureMessages,
  alertFixtureMessages,
  badgeFixtureMessages,
  FEEDBACK_SURFACE_ID,
  progressFixtureMessages,
  tableFixtureMessages,
  timerFixtureMessages,
  TOAST_SURFACE_ID,
  toastFixtureMessages,
  toastRaisedFixtureMessages
} from '../../src/a2ui/feedbackFixtures.js'
import { ToastProvider, ToastViewport } from '../../src/components/Toast/Toast.js'
import { mount } from './familyHarness.js'

const LABELS: A2uiSurfaceLabels = { notifications: 'Notifications', toastClose: 'Dismiss' }

async function render(
  messages: readonly A2uiMessage[],
  surfaceId = FEEDBACK_SURFACE_ID,
  labels: A2uiSurfaceLabels = LABELS
) {
  const diagnostics: CatalogDiagnostic[] = []
  const onAction = vi.fn<(event: A2uiActionPayload) => void>()
  const surface = (next: readonly A2uiMessage[], nextLabels: A2uiSurfaceLabels) => (
    <A2uiSurface
      surfaceId={surfaceId}
      messages={next}
      labels={nextLabels}
      onAction={onAction}
      onDiagnostic={d => diagnostics.push(d)}
    />
  )
  const view = await mount(surface(messages, labels))
  return {
    ...view,
    diagnostics,
    onAction,
    rerender: (next: readonly A2uiMessage[], nextLabels: A2uiSurfaceLabels = labels) =>
      view.render(surface(next, nextLabels))
  }
}

function withRoot(messages: readonly A2uiMessage[], patch: Record<string, unknown>) {
  const copy = structuredClone(messages) as A2uiMessage[]
  const { components } = (copy[0] as { createSurface: { components: Record<string, unknown>[] } })
    .createSurface
  Object.assign(
    components.find(c => c.id === 'root')!,
    patch
  )
  return copy
}

const click = (target: Element) =>
  act(async () => {
    await userEvent.click(target)
  })

test('Alert keeps its tone, live-region role and follow-up actions', async () => {
  const { host, diagnostics, onAction } = await render(alertFixtureMessages)
  const alert = host.querySelector<HTMLElement>('[data-slot~="alert"]')!
  expect(alert.getAttribute('role')).toBe('status')
  expect(alert.dataset.tone).toBe('warning')
  expect(alert.textContent).toContain('Payment is late')
  expect(alert.textContent).toContain('We will retry the card tomorrow.')
  await click(alert.querySelector('button')!)
  expect(onAction).toHaveBeenCalledWith(expect.objectContaining({ action: 'retry_payment' }))
  expect(diagnostics.filter(d => d.kind !== 'defaulted')).toEqual([])
})

test('Alert announce assertive renders role alert', async () => {
  const { host } = await render(withRoot(alertFixtureMessages, { announce: 'assertive' }))
  expect(host.querySelector('[data-slot~="alert"]')!.getAttribute('role')).toBe('alert')
})

test('Badge reads bound text and keeps its curated tone', async () => {
  const { host } = await render(badgeFixtureMessages)
  const badges = Array.from(host.querySelectorAll<HTMLElement>('[data-slot~="badge"]'))
  expect(badges.map(b => b.textContent)).toEqual(['Shipped', '3 items'])
  expect(badges[0]!.dataset.tone).toBe('accent')
})

test('Progress is a labelled native progress bound to the data model', async () => {
  const { host, rerender } = await render(progressFixtureMessages)
  const bar = host.querySelector<HTMLProgressElement>('progress')!
  expect(bar.value).toBe(40)
  expect(bar.max).toBe(100)
  expect(bar.labels?.[0]?.textContent).toBe('Uploading invoice')
  await rerender([
    ...progressFixtureMessages,
    {
      version: A2UI_PROTOCOL_VERSION,
      updateDataModel: { surfaceId: FEEDBACK_SURFACE_ID, path: '/upload/done', value: null }
    }
  ])
  expect(host.querySelector('progress')!.hasAttribute('value')).toBe(false)
})

const TIMER_LABELS: A2uiSurfaceLabels = {
  timerStart: 'Start',
  timerPause: 'Pause',
  timerSeek: 'Elapsed time'
}

test('a sentence follows the Timer, and a Button writes its value back', async () => {
  const { host, onAction, diagnostics } = await render(
    timerFixtureMessages,
    FEEDBACK_SURFACE_ID,
    TIMER_LABELS
  )
  expect(host.textContent).toContain('Pour the water, 1:30 left')
  const scrubber = host.querySelector<HTMLInputElement>('[data-slot~="timer-scrubber"]')!
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(scrubber, '45')
    scrubber.dispatchEvent(new Event('input', { bubbles: true }))
  })
  expect(host.textContent).toContain('Let it steep, 0:45 left')
  await click(host.querySelector('[data-slot~="timer-toggle"]')!)
  await expect.poll(() => host.textContent).toContain('0:44 left')
  await click(host.querySelector('[data-slot~="timer-toggle"]')!)
  await click([...host.querySelectorAll('button')].find(b => b.textContent === 'Start over')!)
  expect(host.textContent).toContain('Pour the water, 1:30 left')
  expect(scrubber.value).toBe('0')
  expect(onAction).not.toHaveBeenCalled()
  expect(diagnostics).toEqual([])
})

test('a Timer whose value is not bound counts on its own', async () => {
  const messages = structuredClone(timerFixtureMessages) as unknown as {
    createSurface: { components: { component: string; value?: unknown }[] }
  }[]
  for (const { createSurface } of messages)
    for (const part of createSurface.components) if (part.component === 'Timer') part.value = 3
  const { host } = await render(
    messages as unknown as typeof timerFixtureMessages,
    FEEDBACK_SURFACE_ID,
    TIMER_LABELS
  )
  const time = host.querySelector('[data-slot~="timer-time"]')!
  expect(time.textContent).toBe('0:03 / 1:30')
  await click(host.querySelector('[data-slot~="timer-toggle"]')!)
  await expect.poll(() => time.textContent, { timeout: 4000 }).toBe('0:04 / 1:30')
})

test('Timer without host labels names its length and reports it', async () => {
  const { host, diagnostics } = await render(timerFixtureMessages)
  expect(host.querySelector('[data-slot~="a2ui-timer"]')!.textContent).toBe('Steep the tea 1:30')
  expect(diagnostics).toContainEqual(
    expect.objectContaining({ kind: 'defaulted', component: 'Timer', prop: 'value' })
  )
})

test('a broken formula shows nothing and reports why, and setValue waits for a press', async () => {
  const broken = await render(
    withRoot(progressFixtureMessages, {
      label: { '@call': 'calculate', args: { formula: 'uploads +' } }
    })
  )
  expect(broken.diagnostics).toContainEqual(
    expect.objectContaining({ reason: expect.stringContaining('stops too early') })
  )
  const passive = await render(
    withRoot(progressFixtureMessages, {
      label: { '@call': 'setValue', args: { path: '/upload/done', value: 90 } }
    })
  )
  expect(passive.host.querySelector('progress')!.value).toBe(40)
  expect(passive.diagnostics).not.toEqual([])
})

test('Progress clamps an out-of-range value with a diagnostic', async () => {
  const { host, diagnostics } = await render(withRoot(progressFixtureMessages, { value: 140 }))
  expect(host.querySelector<HTMLProgressElement>('progress')!.value).toBe(100)
  await vi.waitFor(() =>
    expect(diagnostics).toContainEqual(
      expect.objectContaining({ component: 'Progress', prop: 'value', used: 100 })
    )
  )
})

test('Accordion opens bound sections and writes the open list back', async () => {
  const { host } = await render(accordionFixtureMessages)
  const items = Array.from(host.querySelectorAll<HTMLDetailsElement>('details'))
  expect(items.map(item => item.open)).toEqual([true, false])
  expect(items[0]!.textContent).toContain('Ships within two days.')
  await click(items[1]!.querySelector('summary')!)
  await vi.waitFor(() => expect(items[1]!.open).toBe(true))
  expect(items[0]!.open).toBe(true)
})

test('Table renders templated rows whose cells resolve item-relative paths', async () => {
  const { host, diagnostics } = await render(tableFixtureMessages)
  const table = host.querySelector('table')!
  expect(table.querySelector('caption')!.textContent).toBe('Invoices')
  expect(Array.from(table.querySelectorAll('th')).map(th => th.textContent)).toEqual([
    'Number',
    'Customer',
    'Amount',
    'Status'
  ])
  const rows = Array.from(table.querySelectorAll('tbody tr')).map(tr =>
    Array.from(tr.querySelectorAll('td')).map(td => td.textContent)
  )
  expect(rows).toEqual([
    ['INV-1', 'Ada Lovelace', '€120.00', 'Paid'],
    ['INV-2', 'Alan Turing', '€80.50', 'Due']
  ])
  expect(table.querySelector('tbody td:nth-child(3)')!.className).toContain('text-end')
  expect(diagnostics.filter(d => d.kind === 'fallback' || d.kind === 'error')).toEqual([])
})

test('Table rows follow data-model updates', async () => {
  const { host, rerender } = await render(tableFixtureMessages)
  await rerender([
    ...tableFixtureMessages,
    {
      version: A2UI_PROTOCOL_VERSION,
      updateDataModel: {
        surfaceId: FEEDBACK_SURFACE_ID,
        path: '/invoices',
        value: [{ number: 'INV-3', customer: 'Grace Hopper', amount: '€5.00', status: 'Due' }]
      }
    }
  ])
  const rows = host.querySelectorAll('tbody tr')
  expect(rows).toHaveLength(1)
  expect(rows[0]!.textContent).toContain('Grace Hopper')
})

test('Table reports rows that are not a Row with one child per column', async () => {
  const messages = structuredClone(tableFixtureMessages) as A2uiMessage[]
  const { components } = (
    messages[0] as { createSurface: { components: Record<string, unknown>[] } }
  ).createSurface
  components.find(c => c.id === 'invoice_row')!.children = ['invoice_number']
  const { host, diagnostics } = await render(messages)
  expect(host.querySelectorAll('tbody tr:first-child td')).toHaveLength(4)
  await vi.waitFor(() =>
    expect(diagnostics).toContainEqual(
      expect.objectContaining({ kind: 'fallback', component: 'Table', prop: 'rows' })
    )
  )
  const { errors } = validateA2uiAccessibility(messages, { registry: radiantA2uiExtensionRegistry })
  expect(errors.map(e => e.rule)).toContain('table-cells')
})

test('Toast opens when the host sets its bound open and writes false when dismissed', async () => {
  const { host, onAction, rerender } = await render(toastFixtureMessages, TOAST_SURFACE_ID)
  const viewport = host.querySelector<HTMLElement>('[data-slot~="toast-viewport"]')!
  expect(viewport.getAttribute('aria-label')).toBe('Notifications')
  const toast = () => viewport.querySelector<HTMLElement>('[data-slot~="toast"]')
  expect(toast()?.dataset.state ?? 'closed').toBe('closed')

  await click(
    Array.from(host.querySelectorAll('button')).find(b => b.textContent === 'Save draft')!
  )
  expect(onAction).toHaveBeenCalledWith(expect.objectContaining({ action: 'save_draft' }))
  expect(toast()?.dataset.state ?? 'closed').toBe('closed')

  await rerender([...toastFixtureMessages, ...toastRaisedFixtureMessages])
  await vi.waitFor(() => expect(toast()!.dataset.state).toBe('open'))
  expect(toast()!.textContent).toContain('Draft saved')
  expect(toast()!.dataset.tone).toBe('accent')
  await vi.waitFor(() =>
    expect(host.querySelector('[data-slot="toast-announcer"]')!.textContent).toContain(
      'Draft saved'
    )
  )

  await click(Array.from(toast()!.querySelectorAll('button')).find(b => b.textContent === 'Undo')!)
  expect(onAction).toHaveBeenLastCalledWith(expect.objectContaining({ action: 'undo_save' }))
  expect(toast()!.dataset.state).toBe('closed')
  // Dismissal wrote false back, so the next action reports the toast closed.
  await click(
    Array.from(host.querySelectorAll('button')).find(b => b.textContent === 'Save draft')!
  )
  expect(onAction).toHaveBeenLastCalledWith(
    expect.objectContaining({ state: { toasts: { saved: false } } })
  )
})

test('Toast close label dismisses it', async () => {
  const { host } = await render(
    [...toastFixtureMessages, ...toastRaisedFixtureMessages],
    TOAST_SURFACE_ID
  )
  const toast = () => host.querySelector<HTMLElement>('[data-slot~="toast"]')!
  await vi.waitFor(() => expect(toast().dataset.state).toBe('open'))
  await click(
    Array.from(toast().querySelectorAll('button')).find(b => b.textContent === 'Dismiss')!
  )
  expect(toast().dataset.state).toBe('closed')
})

test('without labels.notifications a Toast renders nothing and reports why', async () => {
  const { host, diagnostics } = await render(
    [...toastFixtureMessages, ...toastRaisedFixtureMessages],
    TOAST_SURFACE_ID,
    {}
  )
  expect(host.querySelector('[data-slot~="toast-viewport"]')).toBeNull()
  expect(host.querySelector('[data-slot~="toast"]')).toBeNull()
  await vi.waitFor(() =>
    expect(diagnostics).toContainEqual(
      expect.objectContaining({ kind: 'fallback', component: 'Toast', prop: 'open' })
    )
  )
})

test('invalid curated tone and variant values coerce with diagnostics instead of throwing', async () => {
  const { host, diagnostics } = await render(
    withRoot(alertFixtureMessages, { tone: 'success', announce: 'loud' })
  )
  const alert = host.querySelector<HTMLElement>('[data-slot~="alert"]')!
  expect(alert.dataset.tone).toBe('neutral')
  expect(alert.getAttribute('role')).toBeNull()
  expect(diagnostics.map(d => d.prop)).toEqual(expect.arrayContaining(['tone', 'announce']))

  const table = await render(withRoot(tableFixtureMessages, { density: 'cramped' }))
  expect(table.host.querySelector('table')).not.toBeNull()
  expect(table.diagnostics.map(d => d.prop)).toContain('density')
})

test.each([
  ['alertFixtureMessages', alertFixtureMessages],
  ['badgeFixtureMessages', badgeFixtureMessages],
  ['progressFixtureMessages', progressFixtureMessages],
  ['accordionFixtureMessages', accordionFixtureMessages],
  ['tableFixtureMessages', tableFixtureMessages],
  ['toastFixtureMessages', toastFixtureMessages]
])('%s passes the accessibility validator', (_name, messages) => {
  expect(
    validateA2uiAccessibility(messages, { registry: radiantA2uiExtensionRegistry }).errors
  ).toEqual([])
})

test('feedback components declare validator rules for their names', () => {
  const missing = (component: string, extra: Record<string, unknown>) =>
    validateA2uiAccessibility(
      [
        {
          version: A2UI_PROTOCOL_VERSION,
          createSurface: {
            surfaceId: 'empty',
            catalogId: radiantA2uiExtensionRegistry.catalogId,
            components: [{ id: 'root', component, ...extra }]
          }
        }
      ],
      { registry: radiantA2uiExtensionRegistry }
    ).errors.map(e => e.rule)
  expect(missing('Alert', { title: ' ' })).toContain('alert-title')
  expect(missing('Progress', { label: '' })).toContain('progress-label')
  expect(missing('Timer', { label: '' })).toContain('control-label')
  expect(missing('Badge', { text: '' })).toContain('badge-text')
  expect(missing('Toast', { title: '', open: { '@path': '/t' } })).toContain('toast-title')
  expect(missing('Toast', { title: 'Saved', open: true })).toContain('toast-open-bound')
  expect(missing('Toast', { title: 'Saved', open: { '@path': '/t' } })).toEqual([])
  expect(missing('Table', { caption: '', columns: [{ label: 'A' }], rows: [] })).toContain(
    'table-caption'
  )
  expect(
    missing('Accordion', {
      items: [
        { value: 'a', title: 'A', panel: 'p' },
        { value: 'a', title: 'B', panel: 'q' }
      ]
    })
  ).toContain('accordion-items')
  expect(missing('Accordion', { items: [{ value: 'a', title: '', panel: 'p' }] })).toContain(
    'accordion-items'
  )
  expect(missing('Accordion', { items: { '@path': '/sections' } })).toEqual([])
})

const toastMessages = (patch: Record<string, unknown>, data: Record<string, unknown> = {}) => {
  const copy = structuredClone(toastFixtureMessages) as A2uiMessage[]
  const create = (
    copy[0] as {
      createSurface: { components: Record<string, unknown>[]; dataModel: Record<string, unknown> }
    }
  ).createSurface
  Object.assign(
    create.components.find(c => c.id === 'saved_toast')!,
    patch
  )
  Object.assign(create.dataModel, data)
  return copy
}
const raise = (path: string, value: unknown): A2uiMessage => ({
  version: A2UI_PROTOCOL_VERSION,
  updateDataModel: { surfaceId: TOAST_SURFACE_ID, path, value }
})

test('a literal open keeps the Toast closed and reports a fallback', async () => {
  const { host, diagnostics } = await render(toastMessages({ open: true }), TOAST_SURFACE_ID)
  expect(host.ownerDocument.querySelector('[data-slot~="toast"][data-state="open"]')).toBeNull()
  await vi.waitFor(() =>
    expect(diagnostics).toContainEqual(
      expect.objectContaining({ kind: 'fallback', component: 'Toast', prop: 'open' })
    )
  )
})

test('a Toast whose bound title is empty stays closed until the title arrives', async () => {
  const messages = toastMessages(
    { title: { '@path': '/toasts/title' } },
    { toasts: { saved: true, title: '' } }
  )
  const { host, diagnostics, rerender } = await render(messages, TOAST_SURFACE_ID)
  const toast = () => host.ownerDocument.querySelector<HTMLElement>('[data-slot~="toast"]')
  expect(toast()?.dataset.state ?? 'closed').toBe('closed')
  await vi.waitFor(() =>
    expect(diagnostics).toContainEqual(
      expect.objectContaining({ kind: 'fallback', component: 'Toast', prop: 'title' })
    )
  )
  await rerender([...messages, raise('/toasts/title', 'Draft saved')])
  await vi.waitFor(() => expect(toast()!.dataset.state).toBe('open'))
})

test('the toast queue mounts unconditionally, so a notifications label arriving keeps the tree', async () => {
  const { host, rerender } = await render(toastFixtureMessages, TOAST_SURFACE_ID, {})
  expect(host.querySelector('[data-slot="toast-announcer"]')).toBeNull()
  expect(host.querySelector('[role="status"], [role="alert"], output')).toBeNull()
  const button = Array.from(host.querySelectorAll('button')).find(
    b => b.textContent === 'Save draft'
  )!
  button.focus()
  await rerender([...toastFixtureMessages, ...toastRaisedFixtureMessages], LABELS)
  expect(button.isConnected).toBe(true)
  expect(host.ownerDocument.activeElement).toBe(button)
  await vi.waitFor(() =>
    expect(host.querySelector<HTMLElement>('[data-slot~="toast"]')!.dataset.state).toBe('open')
  )
})

test('the toast viewport and announcers sit outside the busy surface element', async () => {
  const { host } = await render(toastFixtureMessages, TOAST_SURFACE_ID)
  const surface = host.querySelector('[data-slot="a2ui-surface"]')!
  expect(host.querySelector('[data-slot~="toast-viewport"]')).not.toBeNull()
  expect(surface.querySelector('[data-slot~="toast-viewport"]')).toBeNull()
  expect(host.querySelectorAll('[data-slot="toast-announcer"]')).toHaveLength(2)
  expect(surface.querySelector('[data-slot="toast-announcer"]')).toBeNull()
})

test('surfaces inside a host ToastProvider share its queue and viewport', async () => {
  const messages = [...toastFixtureMessages, ...toastRaisedFixtureMessages]
  const second = JSON.parse(JSON.stringify(messages).replaceAll(TOAST_SURFACE_ID, 'second'))
  const { host } = await mount(
    <ToastProvider>
      <A2uiSurface
        surfaceId={TOAST_SURFACE_ID}
        messages={messages}
      />
      <A2uiSurface
        surfaceId="second"
        messages={second}
      />
      <ToastViewport
        aria-label="Host notifications"
        data-slot="host-viewport"
      />
    </ToastProvider>
  )
  const viewports = host.querySelectorAll('[data-slot~="toast-viewport"]')
  expect(viewports).toHaveLength(1)
  await vi.waitFor(() =>
    expect(viewports[0]!.querySelectorAll('[data-slot~="toast"]')).toHaveLength(2)
  )
  // One visible toast at a time; the second waits in the host queue.
  expect(viewports[0]!.querySelectorAll('[data-slot~="toast"][data-state="open"]')).toHaveLength(1)
})

test('Accordion panels stay with their items when items reorder', async () => {
  const { host, rerender } = await render(accordionFixtureMessages)
  const reordered: A2uiMessage = {
    version: A2UI_PROTOCOL_VERSION,
    updateComponents: {
      surfaceId: FEEDBACK_SURFACE_ID,
      components: [
        {
          id: 'root',
          component: 'Accordion',
          selection: 'multiple',
          items: [
            { value: 'returns', title: 'Returns', panel: 'returns_text' },
            { value: 'shipping', title: 'Shipping', panel: 'shipping_text' }
          ],
          value: { '@path': '/open' }
        }
      ]
    }
  }
  await rerender([...accordionFixtureMessages, reordered])
  const items = Array.from(host.querySelectorAll<HTMLDetailsElement>('details'))
  expect(items.map(item => item.querySelector('summary')!.textContent)).toEqual([
    'Returns',
    'Shipping'
  ])
  expect(items[0]!.textContent).toContain('Return within 30 days.')
  expect(items.map(item => item.open)).toEqual([false, true])
})

test('Table keeps its rows when a caption arrives and renders no empty caption', async () => {
  const messages = withRoot(tableFixtureMessages, { caption: { '@path': '/caption' } })
  const { host, rerender } = await render(messages)
  const container = host.querySelector('[data-slot~="table-container"]')!
  expect(host.querySelector('caption')).toBeNull()
  expect(container.getAttribute('aria-labelledby')!.split(' ')).toHaveLength(4)
  const firstRow = host.querySelector('tbody tr')!
  await rerender([
    ...messages,
    {
      version: A2UI_PROTOCOL_VERSION,
      updateDataModel: { surfaceId: FEEDBACK_SURFACE_ID, path: '/caption', value: 'Invoices' }
    }
  ])
  const caption = host.querySelector('caption')!
  expect(caption.textContent).toBe('Invoices')
  expect(container.getAttribute('aria-labelledby')).toBe(caption.id)
  expect(host.querySelector('tbody tr')).toBe(firstRow)
})

test('Progress reports a bound value that is not a number', async () => {
  const { host, diagnostics } = await render(
    withRoot(progressFixtureMessages, { value: { '@path': '/upload/name' } }),
    FEEDBACK_SURFACE_ID
  )
  expect(host.querySelector('progress')!.hasAttribute('value')).toBe(false)
  expect(diagnostics.filter(d => d.component === 'Progress' && d.prop === 'value')).toEqual([])
  const named = await render(
    withRoot(
      [...progressFixtureMessages].map(m => m),
      { value: { '@path': '/upload/label' } }
    ).map((m, i) =>
      i === 0
        ? (() => {
            const c = structuredClone(m) as {
              createSurface: { dataModel: Record<string, unknown> }
            }
            c.createSurface.dataModel.upload = { label: 'half' }
            return c as A2uiMessage
          })()
        : m
    )
  )
  await vi.waitFor(() =>
    expect(named.diagnostics).toContainEqual(
      expect.objectContaining({
        component: 'Progress',
        prop: 'value',
        received: 'half',
        used: null
      })
    )
  )
})
