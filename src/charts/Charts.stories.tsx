import type { Meta, StoryObj } from '@storybook/react-vite'
import { AreaChart, BarChart, LineChart, PieChart, type ChartProps } from './index.js'

const data = [
  { key: 'jan', label: 'Jan', values: { completed: 12, scheduled: 20 } },
  { key: 'feb', label: 'Feb', values: { completed: 18, scheduled: 24 } },
  { key: 'mar', label: 'Mar', values: { completed: 24, scheduled: 32 } },
  { key: 'apr', label: 'Apr', values: { completed: 32, scheduled: 40 } }
]
const completed = { key: 'completed', label: 'Completed' }
const series = [completed, { key: 'scheduled', label: 'Scheduled' }]
const chart = { label: 'Research sessions', data, series, categoryLabel: 'Month' }
type Args = Pick<ChartProps, 'dir'>

const meta = {
  title: 'Components/Charts',
  args: { dir: 'ltr' },
  argTypes: { dir: { control: 'inline-radio', options: ['ltr', 'rtl'] } },
  decorators: [
    Story => (
      <div style={{ width: 'min(38rem, calc(100vw - 2rem))', maxWidth: '100%', minWidth: 0 }}>
        <Story />
      </div>
    )
  ]
} satisfies Meta<Args>

export default meta
type Story = StoryObj<Args>

export const Default: Story = {
  name: 'Line',
  render: ({ dir }) => (
    <LineChart
      {...chart}
      dir={dir}
    />
  )
}
export const Bar: Story = {
  render: ({ dir }) => (
    <BarChart
      {...chart}
      dir={dir}
    />
  )
}
export const Area: Story = {
  render: ({ dir }) => (
    <AreaChart
      {...chart}
      dir={dir}
    />
  )
}
export const Pie: Story = {
  render: ({ dir }) => (
    <PieChart
      {...chart}
      label="Completed sessions"
      series={[completed]}
      dir={dir}
    />
  )
}
