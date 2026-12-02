import { act } from 'react'
import { expect, test, vi } from 'vitest'
import { LocaleProvider, Tree, type TreeItem } from '../../src/index.js'
import { click, key, mount } from './familyHarness.js'

const records: readonly TreeItem[] = [
  {
    value: 'reports',
    label: 'Reports',
    children: [
      { value: 'alpha', label: 'Alpha' },
      { value: 'blocked', label: 'Blocked', disabled: true },
      { value: 'budget', label: 'Budget' }
    ]
  },
  { value: 'billing', label: 'Billing' },
  { value: 'summary', label: 'Summary' }
]

function widget(host: HTMLElement) {
  const tree = host.querySelector<HTMLElement>('[role="tree"]')!
  const item = (value: string) => tree.querySelector<HTMLElement>(`[data-value="${value}"]`)!
  const active = () =>
    tree.ownerDocument.getElementById(tree.getAttribute('aria-activedescendant')!)?.dataset.value
  const focus = () => act(async () => tree.focus())
  return { tree, item, active, focus }
}

test('hydrated focus, expansion and type-ahead follow visible enabled items in RTL', async () => {
  const request = vi.fn()
  const { host } = await mount(
    <LocaleProvider locale="he-IL">
      <Tree
        aria-label="Files"
        items={records}
        value="reports"
        onValueChange={request}
      />
    </LocaleProvider>,
    true
  )
  const { tree, item, active, focus } = widget(host)
  await focus()
  expect(tree).toHaveFocus()
  expect(active()).toBe('reports')
  expect(item('reports')).toHaveAttribute('aria-expanded', 'false')
  await key('{ArrowLeft}{ArrowLeft}')
  expect(active()).toBe('alpha')
  expect(item('alpha')).toHaveAttribute('aria-level', '2')
  expect(item('alpha').closest('[role=group]')?.id).toBe(item('reports').getAttribute('aria-owns'))
  expect(item('budget')).toHaveAttribute('aria-posinset', '3')
  await key('{ArrowDown}{Enter}')
  expect(active()).toBe('budget')
  expect(request).toHaveBeenCalledExactlyOnceWith('budget')
  expect(item('reports')).toHaveAttribute('aria-selected', 'true')
  await key('bil')
  expect(active()).toBe('billing')
  await key('{End}')
  expect(active()).toBe('summary')
  await key('{Home}{ArrowRight}')
  expect(item('reports')).toHaveAttribute('aria-expanded', 'false')
  expect(item('budget')).toBeNull()
  expect(tree).toHaveFocus()
})

test('Enter expands and collapses branches while Space selects the active row', async () => {
  const change = vi.fn()
  const { host } = await mount(
    <Tree
      aria-label="Files"
      items={records}
      type="multiple"
      onValueChange={change}
    />
  )
  const { item, focus } = widget(host)
  await focus()
  await key(' ')
  expect(change).toHaveBeenLastCalledWith(['reports'])
  expect(item('reports')).toHaveAttribute('aria-expanded', 'false')
  await key('{Enter}')
  expect(item('reports')).toHaveAttribute('aria-expanded', 'true')
  await key(' ')
  expect(change).toHaveBeenLastCalledWith([])
  expect(item('reports')).toHaveAttribute('aria-expanded', 'true')
  await key('{Enter}')
  expect(item('reports')).toHaveAttribute('aria-expanded', 'false')
  expect(change).toHaveBeenCalledTimes(2)
  await key('{Enter}{ArrowDown}{Enter}')
  expect(change).toHaveBeenLastCalledWith(['alpha'])
  await key(' ')
  expect(change).toHaveBeenLastCalledWith([])
})

function pressEnterTwice(tree: HTMLElement) {
  return act(async () => {
    for (let press = 0; press < 2; press++)
      tree.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })
      )
  })
}

test('two Enter presses before a render toggle the branch twice', async () => {
  const change = vi.fn()
  const { host } = await mount(
    <Tree
      aria-label="Files"
      items={records}
      onExpandedChange={change}
    />
  )
  const { tree, item, focus } = widget(host)
  await focus()
  await pressEnterTwice(tree)
  expect(change.mock.calls).toEqual([[['reports']], [[]]])
  expect(item('reports')).toHaveAttribute('aria-expanded', 'false')
})

test('multiple checkbox selection cascades to enabled loaded leaves and derives mixed state', async () => {
  const changes = vi.fn()
  const { host } = await mount(
    <Tree
      aria-label="Export files"
      items={records}
      type="multiple"
      checkboxes
      defaultExpanded={['reports']}
      defaultValue={['alpha']}
      onValueChange={changes}
    />
  )
  const { tree, item, active } = widget(host)
  const row = (value: string) => item(value).querySelector<HTMLElement>('[data-slot="tree-row"]')!
  const checkbox = (value: string) =>
    item(value).querySelector<HTMLInputElement>('[data-slot~="checkbox"]')!
  expect(tree).toHaveAttribute('aria-multiselectable', 'true')
  expect(item('reports')).toHaveAttribute('aria-checked', 'mixed')
  expect(checkbox('reports').indeterminate).toBe(true)
  expect(checkbox('alpha').checked).toBe(true)
  expect(checkbox('budget').checked).toBe(false)
  expect(checkbox('reports').closest('[inert]')).not.toBeNull()
  expect(item('blocked')).toHaveAttribute('aria-disabled', 'true')
  expect(getComputedStyle(row('blocked')).opacity).toBe('1')
  expect(getComputedStyle(row('blocked').querySelector('[data-tree-guide]')!).opacity).toBe('1')
  expect(Number(getComputedStyle(row('blocked').querySelector('[id]')!).opacity)).toBeLessThan(1)
  await click(item('reports').querySelector<HTMLElement>('[data-slot="tree-checkbox"]')!)
  expect(active()).toBe('reports')
  expect(changes).toHaveBeenLastCalledWith(['alpha', 'budget'])
  expect(item('reports')).toHaveAttribute('aria-checked', 'true')
  expect(checkbox('reports').indeterminate).toBe(false)
  expect(checkbox('budget').checked).toBe(true)
  expect(tree).toHaveFocus()
  const selection = tree.querySelector<HTMLElement>('[data-slot="tree-selection"]')!
  expect(item('reports').dataset.treeSelection).toBe(selection.id)
  expect(item('alpha').dataset.treeSelection).toBe(selection.id)
  expect(item('budget').dataset.treeSelection).toBeUndefined()
  expect(selection.getBoundingClientRect().top).toBe(row('reports').getBoundingClientRect().top)
  expect(selection.getBoundingClientRect().bottom).toBe(row('alpha').getBoundingClientRect().bottom)
  expect(getComputedStyle(row('reports'), '::before').display).toBe('none')
  await key(' ')
  expect(changes).toHaveBeenLastCalledWith([])
  expect(tree.querySelector('[data-slot="tree-selection"]')).toBeNull()
  expect(item('alpha')).toHaveAttribute('aria-checked', 'false')
  await click(item('reports').querySelector<HTMLElement>('[data-slot="tree-disclosure"]')!)
  expect(item('alpha')).toBeNull()
  expect(changes).toHaveBeenCalledTimes(2)
})

test('async expansion announces loading, retries a failure, and reuses accepted children', async () => {
  const change = vi.fn()
  let reject!: (reason?: unknown) => void
  const loader = vi
    .fn()
    .mockImplementationOnce(
      () =>
        new Promise<readonly TreeItem[]>((_resolve, fail) => {
          reject = fail
        })
    )
    .mockResolvedValueOnce([{ value: 'monthly', label: 'Monthly' }])
  const items = [{ value: 'archive', label: 'Archive', loadChildren: loader }]
  const { host } = await mount(
    <Tree
      aria-label="Archive"
      onValueChange={change}
      items={items}
    />
  )
  const { tree, item, active, focus } = widget(host)
  await focus()
  await key('{ArrowRight}{ArrowRight}')
  expect(item('archive')).toHaveAttribute('aria-busy', 'true')
  expect(item('archive').textContent).toContain('Loading')
  expect(loader).toHaveBeenCalledOnce()
  await act(async () => reject(new Error('Offline')))
  expect(item('archive')).not.toHaveAttribute('aria-busy')
  expect(item('archive').textContent).toContain('Press Enter to retry')
  await key(' ')
  expect(change).toHaveBeenCalledExactlyOnceWith('archive')
  expect(loader).toHaveBeenCalledOnce()
  await key('{ArrowLeft}')
  expect(item('archive')).toHaveAttribute('aria-expanded', 'false')
  await pressEnterTwice(tree)
  await expect.poll(() => item('monthly')?.textContent).toContain('Monthly')
  await key('{ArrowRight}')
  expect(active()).toBe('monthly')
  await key('{ArrowLeft}{ArrowLeft}{ArrowRight}')
  expect(item('monthly')).toBeTruthy()
  expect(loader).toHaveBeenCalledTimes(2)
})

test('removing a loading node aborts its request and stale children cannot overwrite the replacement', async () => {
  let deliver!: (items: readonly TreeItem[]) => void
  const loader = vi.fn(
    (_signal: AbortSignal) =>
      new Promise<readonly TreeItem[]>(resolve => {
        deliver = resolve
      })
  )
  const oldItems = [{ value: 'archive', label: 'Archive', loadChildren: loader }]
  const view = await mount(
    <Tree
      aria-label="Archive"
      items={oldItems}
      defaultExpanded={['archive']}
    />
  )
  const { item, active } = widget(view.host)
  await expect.poll(() => loader.mock.calls.length).toBe(1)
  await view.render(
    <Tree
      aria-label="Archive"
      items={[{ value: 'replacement', label: 'Replacement' }]}
      defaultExpanded={['archive']}
    />
  )
  expect(loader.mock.calls[0][0].aborted).toBe(true)
  await act(async () => deliver([{ value: 'stale', label: 'Stale' }]))
  expect(active()).toBe('replacement')
  expect(item('stale')).toBeNull()
})

test('a virtual tree leaves its first row visible under a pill-shaped control theme', async () => {
  const { host } = await mount(
    <Tree
      aria-label="Audit log"
      items={records}
      defaultExpanded={['reports']}
      virtual={{ height: 160, rowHeight: 32 }}
      style={{ '--rad-control-radius': '9999px' }}
    />
  )
  const { item } = widget(host)
  const row = item('reports').querySelector<HTMLElement>('[data-slot="tree-row"]')!
  const { left, top } = row.getBoundingClientRect()
  expect(document.elementFromPoint(left + 8, top + 10)?.closest('[role="treeitem"]')).toBe(
    item('reports')
  )
  expect(getComputedStyle(row).userSelect).toBe('none')
})

test('a virtual selection paints only the rows around the visible window', async () => {
  const items = Array.from({ length: 500 }, (_, index) => ({
    value: String(index),
    label: `Record ${index + 1}`
  }))
  const { host } = await mount(
    <Tree
      aria-label="Records"
      items={items}
      type="multiple"
      defaultValue={items.map(item => item.value)}
      virtual={{ height: 160, rowHeight: 32 }}
    />
  )
  const { tree, item, focus } = widget(host)
  const shape = tree.querySelector<HTMLElement>('[data-slot="tree-selection"]')!
  expect(shape.offsetHeight).toBeLessThan(400)
  await focus()
  await key('{End}')
  expect(item('499').dataset.treeSelection).toBe(shape.id)
  const last = item('499').getBoundingClientRect()
  expect(shape.getBoundingClientRect().bottom).toBe(last.bottom)
  expect(shape.offsetHeight).toBeLessThan(400)
})

test('virtual rows retain active descendant and sibling metadata when navigation crosses the window', async () => {
  const items = Array.from({ length: 1000 }, (_, index) => ({
    value: String(index),
    label: `Record ${index + 1}`
  }))
  const { host } = await mount(
    <Tree
      aria-label="Records"
      items={items}
      virtual={{ height: 160, rowHeight: 32 }}
    />,
    true
  )
  const { tree, item, active, focus } = widget(host)
  const mounted = () => tree.querySelectorAll('[role="treeitem"]').length
  expect(mounted()).toBeLessThan(20)
  await act(async () => {
    tree.scrollTop = 16000
    tree.dispatchEvent(new Event('scroll'))
  })
  await click(item('501'))
  expect(active()).toBe('501')
  await focus()
  await key('{End}')
  expect(active()).toBe('999')
  expect(item('999')).toHaveAttribute('aria-setsize', '1000')
  expect(item('999')).toHaveAttribute('aria-posinset', '1000')
  expect(tree.scrollTop).toBeGreaterThan(30000)
  await act(async () => {
    tree.scrollTop = 0
    tree.dispatchEvent(new Event('scroll'))
  })
  expect(item('999')).toBeTruthy()
  expect(item('0')).toBeTruthy()
  expect(mounted()).toBeLessThan(20)
  await key('{Home}')
  expect(active()).toBe('0')
  expect(tree.scrollTop).toBe(0)
})

test('replacing a loader aborts pending children and preserves results from the current source', async () => {
  let finish!: (children: readonly TreeItem[]) => void
  const previous = vi.fn(
    (_signal: AbortSignal) =>
      new Promise<readonly TreeItem[]>(resolve => {
        finish = resolve
      })
  )
  const current = vi.fn().mockResolvedValue([{ value: 'current', label: 'Current file' }])
  const tree = (loadChildren: NonNullable<TreeItem['loadChildren']>) => (
    <Tree
      aria-label="Files"
      items={[{ value: 'folder', label: 'Folder', loadChildren }]}
      defaultExpanded={['folder']}
    />
  )
  const view = await mount(tree(previous))
  const { item } = widget(view.host)
  expect(previous).toHaveBeenCalledOnce()
  await view.render(tree(current))
  await expect.poll(() => item('current')).not.toBeNull()
  expect(previous.mock.calls[0]![0].aborted).toBe(true)
  await act(async () => finish([{ value: 'old', label: 'Earlier file' }]))
  await view.render(tree(current))
  expect(current).toHaveBeenCalledOnce()
  expect(item('current')).not.toBeNull()
  expect(item('old')).toBeNull()
})
