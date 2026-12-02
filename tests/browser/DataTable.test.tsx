import { act } from 'react'
import { expect, test, vi } from 'vitest'
import { DataTable, type DataTableColumn, type DataTableSort } from '../../src/index.js'
import { click, mount } from './familyHarness.js'

type Row = { id: string; amount: number }
const columns: readonly DataTableColumn<Row>[] = [
  { id: 'id', header: 'Invoice', rowHeader: true, cell: row => row.id },
  {
    id: 'amount',
    header: 'Amount',
    cell: row => row.amount,
    compare: (a, b) => a.amount - b.amount
  }
]
const rows = [
  { id: 'a', amount: 300 },
  { id: 'b', amount: 100 },
  { id: 'c', amount: 200 }
]
const getRowId = (row: Row) => row.id

test('hydrates a native table, cycles sort directions and updates the mixed select-all checkbox', async () => {
  const { host } = await mount(
    <DataTable
      caption="Invoices"
      columns={columns}
      rows={rows}
      getRowId={getRowId}
      selection={{
        allLabel: 'Select all invoices',
        labelForRow: row => 'Select ' + row.id,
        isRowDisabled: row => row.id === 'c'
      }}
    />,
    true
  )
  const table = host.querySelector('table')!
  const keys = () =>
    Array.from(table.querySelectorAll<HTMLElement>('[data-row-key]'), row => row.dataset.rowKey)
  const inputs = () => Array.from(table.querySelectorAll('input'))
  const sort = table.querySelector('button')!
  expect(table).toHaveAccessibleName('Invoices')
  expect(table.querySelector('tbody th')).toHaveAttribute('scope', 'row')
  expect(sort).toHaveAccessibleName('Amount')
  const plainHeader = table.querySelectorAll('thead th')[1]
  const sortHeader = sort.closest('th')!
  const labelRect = (label: Node) => {
    const range = document.createRange()
    range.selectNodeContents(label)
    return range.getBoundingClientRect()
  }
  const plainLabel = labelRect(plainHeader)
  const sortLabel = labelRect(sort.querySelector('span span')!)
  expect(sortLabel.top).toBeCloseTo(plainLabel.top, 0)
  expect(sortLabel.left - sortHeader.getBoundingClientRect().left).toBeCloseTo(
    plainLabel.left - plainHeader.getBoundingClientRect().left,
    0
  )
  const icon = sort.querySelector('svg')!
  expect(icon).toHaveAttribute('aria-hidden', 'true')
  const iconPath = () => sort.querySelector('svg path')?.getAttribute('d')
  const unsortedIcon = iconPath()
  await click(sort)
  expect(keys()).toEqual(['b', 'c', 'a'])
  expect(sortHeader).toHaveAttribute('aria-sort', 'ascending')
  const ascendingIcon = iconPath()
  await click(sort)
  expect(keys()).toEqual(['a', 'c', 'b'])
  expect(sortHeader).toHaveAttribute('aria-sort', 'descending')
  expect(new Set([unsortedIcon, ascendingIcon, iconPath()]).size).toBe(3)
  await click(inputs()[1])
  expect(inputs()[0].indeterminate).toBe(true)
  await click(inputs()[0])
  expect(inputs().map(input => input.checked)).toEqual([true, true, false, true])
  expect(inputs()[2]).toBeDisabled()
  await click(inputs()[0])
  expect(inputs().every(input => !input.checked)).toBe(true)
})

test('virtual window has native indexed rows, a sticky header, and retains the focused row', async () => {
  const entries = Array.from({ length: 800 }, (_, index) => ({
    id: 'invoice-' + index,
    amount: index
  }))
  const { host } = await mount(
    <DataTable
      caption="Invoice history"
      columns={columns}
      rows={entries}
      getRowId={getRowId}
      virtual={{ height: 240, rowHeight: 36 }}
      selection={{ allLabel: 'Select all', labelForRow: row => 'Select ' + row.id }}
    />
  )
  const viewport = host.querySelector('section')!
  const table = viewport.querySelector('table')!
  const visible = () => table.querySelectorAll<HTMLTableRowElement>('tr[data-row-key]')
  const focused = visible()[0].querySelector('input')!
  expect(table).toHaveAttribute('aria-rowcount', '801')
  expect(table.querySelector('thead tr')).toHaveAttribute('aria-rowindex', '1')
  expect(visible()[0]).toHaveAttribute('aria-rowindex', '2')
  expect(visible().length).toBeLessThan(20)
  expect(visible()[0].getBoundingClientRect().height).toBe(36)
  await act(async () => focused.focus())
  await act(async () => {
    viewport.scrollTop = 20_000
  })
  await expect.poll(() => Number(visible()[1]?.getAttribute('aria-rowindex'))).toBeGreaterThan(450)
  expect(focused).toHaveFocus()
  expect(visible().length).toBeLessThan(20)
  expect(table.querySelector('thead th')!.getBoundingClientRect().top).toBeCloseTo(
    viewport.getBoundingClientRect().top + viewport.clientTop,
    0
  )
  await act(async () => {
    viewport.scrollTop = viewport.scrollHeight
  })
  await expect.poll(() => Array.from(visible()).at(-1)?.getAttribute('aria-rowindex')).toBe('801')
  const lastRows = Array.from(visible()).slice(-2)
  const bottomBorders = (row: HTMLTableRowElement) =>
    Array.from(
      row.querySelectorAll(':scope > :is(td, th) > div'),
      cell => getComputedStyle(cell).borderBottomWidth
    )
  expect(bottomBorders(lastRows[0])).toEqual(['1px', '1px', '1px'])
  expect(bottomBorders(lastRows[1])).toEqual(['0px', '0px', '0px'])
  expect(getComputedStyle(viewport).borderBottomWidth).toBe('1px')
})

test('virtual scrolling reuses eligible rows and tracks the focused key across sorting', async () => {
  const entries = Array.from({ length: 5_000 }, (_, amount) => ({ id: String(amount), amount }))
  const evenDisabled = vi.fn((row: Row) => row.amount % 2 === 0)
  const allOdd = entries.filter(row => row.amount % 2 === 1).map(getRowId)
  const table = (
    value: readonly string[],
    sort: DataTableSort | null,
    isRowDisabled = evenDisabled,
    data = entries
  ) => (
    <DataTable
      caption="Ledger"
      rows={data}
      columns={columns}
      getRowId={getRowId}
      sort={sort}
      virtual={{ height: 240, rowHeight: 36 }}
      selection={{ value, isRowDisabled, allLabel: 'Select all', labelForRow: getRowId }}
    />
  )

  const view = await mount(table(allOdd, null))
  const viewport = view.host.querySelector('section')!
  const selectAll = view.host.querySelector('thead input') as HTMLInputElement
  const focused = view.host.querySelector<HTMLInputElement>('[data-row-key="1"] input')!
  expect(selectAll).toBeChecked()
  await act(async () => focused.focus())
  evenDisabled.mockClear()
  await act(async () => {
    const scrolled = new Promise<void>(resolve =>
      viewport.addEventListener('scroll', () => resolve(), { once: true })
    )
    viewport.scrollTop = 90_000
    await scrolled
  })
  await expect.poll(() => view.host.querySelector('[data-row-key="2500"]')).toBeTruthy()
  expect(evenDisabled.mock.calls.length).toBeLessThan(30)
  expect(focused).toHaveFocus()

  const descending = { column: 'amount', direction: 'descending' } as const
  await view.render(table(['1'], descending))
  expect(selectAll.indeterminate).toBe(true)
  expect(focused).toHaveFocus()
  expect(focused.closest('tr')).toHaveAttribute('aria-rowindex', '5000')

  const onlyOneEnabled = vi.fn((row: Row) => row.id !== '1')
  await view.render(table(['1'], descending, onlyOneEnabled))
  expect(selectAll).toBeChecked()
  await view.render(table(['1'], descending, onlyOneEnabled, entries.slice(2)))
  expect(selectAll).toBeDisabled()
  expect(selectAll).not.toBeChecked()
})

test('eligibility methods read the current selection configuration', async () => {
  class Selection {
    allLabel = 'Select all'
    labelForRow = getRowId
    readonly blocked: string
    constructor(blocked: string) {
      this.blocked = blocked
    }
    isRowDisabled(row: Row) {
      return row.id === this.blocked
    }
  }
  const table = (blocked: string) => (
    <DataTable
      caption="Invoices"
      columns={columns}
      rows={rows}
      getRowId={getRowId}
      selection={new Selection(blocked)}
    />
  )
  const view = await mount(table('a'))
  const checkbox = (key: string) => view.host.querySelector(`[data-row-key="${key}"] input`)
  expect(checkbox('a')).toBeDisabled()
  expect(checkbox('b')).toBeEnabled()
  await view.render(table('b'))
  expect(checkbox('a')).toBeEnabled()
  expect(checkbox('b')).toBeDisabled()
})
