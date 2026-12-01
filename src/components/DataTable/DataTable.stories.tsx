import { useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { DataTable, type DataTableColumn, type DataTableProps } from './DataTable.js'

type Invoice = { id: string; client: string; amount: number; paid: boolean }

const invoices: readonly Invoice[] = [
  { id: '1012', client: 'Northwind', amount: 840, paid: true },
  { id: '1046', client: 'Cedar Studio', amount: 320, paid: false },
  { id: '1064', client: 'Juniper Works', amount: 560, paid: false }
]
const money = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0
})
const columns: readonly DataTableColumn<Invoice>[] = [
  { id: 'client', header: 'Client', rowHeader: true, cell: row => row.client },
  {
    id: 'amount',
    header: 'Amount',
    width: 104,
    cell: row => money.format(row.amount),
    compare: (a, b) => a.amount - b.amount
  },
  { id: 'status', header: 'Status', width: 82, cell: row => (row.paid ? 'Paid' : 'Open') }
]
const getRowId = (row: Invoice) => row.id

const history = Array.from({ length: 500 }, (_, index): Invoice => ({
  ...invoices[index % invoices.length],
  id: String(2301 + index),
  amount: (index * 37) % 2700
}))

type InvoiceStoryArgs = DataTableProps<Invoice> & { rowSet: 'recent' | 'history' | 'empty' }

function InvoiceQueue({ rowSet, ...props }: InvoiceStoryArgs) {
  const [selected, setSelected] = useState<readonly string[]>([])

  return (
    <div
      className="grid min-w-0 gap-2"
      style={{ width: 'min(32rem, calc(100vw - 2rem))', maxWidth: '100%' }}
    >
      <DataTable
        {...props}
        rows={rowSet === 'history' ? history : rowSet === 'empty' ? [] : props.rows}
        virtual={rowSet === 'history' ? { height: 248, rowHeight: 40 } : undefined}
        emptyText="No invoices."
        parts={{ table: { style: { minWidth: '26rem', whiteSpace: 'nowrap' } } }}
        selection={{
          value: selected,
          onValueChange: setSelected,
          allLabel: 'Select all open invoices',
          labelForRow: row => 'Select invoice ' + row.id,
          isRowDisabled: row => row.paid
        }}
      />
      <output
        aria-label="Selected invoices"
        className="text-sm"
      >
        {selected.length} selected
      </output>
    </div>
  )
}

const controls = ['Rows']
const meta = {
  title: 'Components/DataTable',
  component: DataTable<Invoice>,
  args: { caption: 'Invoices', rows: invoices, columns, getRowId, rowSet: 'recent' },
  argTypes: {
    rowSet: {
      name: 'Rows',
      options: ['recent', 'history', 'empty'],
      control: {
        type: 'select',
        labels: { recent: 'Recent invoices', history: 'Invoice history', empty: 'Empty' }
      }
    }
  },
  parameters: { controls: { include: controls }, docs: { controls: { include: controls } } },
  render: (args: InvoiceStoryArgs) => (
    <InvoiceQueue
      key={args.rowSet}
      {...args}
    />
  )
} satisfies Meta<InvoiceStoryArgs>

export default meta
export const Default: StoryObj<typeof meta> = {}
