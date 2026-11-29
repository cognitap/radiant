import type { Meta, StoryObj } from '@storybook/react-vite'
import { DateRangePicker } from './DateRangePicker.js'
import { LocaleProvider } from '../LocaleProvider/LocaleProvider.js'

const meta = {
  title: 'Components/DateRangePicker',
  component: DateRangePicker,
  args: {
    startLabel: 'Start date',
    endLabel: 'End date',
    today: '2028-03-06',
    defaultFocusedDate: '2028-03-09'
  }
} satisfies Meta<typeof DateRangePicker>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

export const PresetRanges: Story = {
  name: 'Presets',
  args: {
    min: '2028-03-01',
    max: '2028-03-31',
    isDateDisabled: date => date === '2028-03-08',
    presets: [
      { label: 'Opening', start: '2028-03-03', end: '2028-03-05' },
      { label: 'Full festival', start: '2028-03-03', end: '2028-03-12' },
      { label: 'Closing', start: '2028-03-10', end: '2028-03-12' }
    ]
  }
}

export const LocalizedDates: Story = {
  name: 'Hungarian dates',
  args: {
    startLabel: 'Érkezés',
    endLabel: 'Távozás',
    calendarLabel: 'Dátumtartomány kiválasztása',
    defaultValue: { start: '2028-03-09', end: '2028-03-12' }
  },
  render: args => (
    <LocaleProvider locale="hu-HU">
      <DateRangePicker {...args} />
    </LocaleProvider>
  )
}
