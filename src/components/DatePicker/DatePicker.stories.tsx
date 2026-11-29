import type { Meta, StoryObj } from '@storybook/react-vite'
import { DatePicker } from './DatePicker.js'
import { Field } from '../Field/Field.js'
import { LocaleProvider } from '../LocaleProvider/LocaleProvider.js'

const meta = {
  title: 'Components/DatePicker',
  component: DatePicker,
  args: { today: '2028-03-06' },
  render: args => (
    <Field label="Appointment date">
      <DatePicker {...args} />
    </Field>
  )
} satisfies Meta<typeof DatePicker>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

export const BookAnAvailableDate: Story = {
  name: 'Available dates',
  args: {
    defaultFocusedDate: '2028-03-09',
    min: '2028-03-06',
    max: '2028-03-31',
    isDateDisabled: date => [0, 6].includes(new Date(date).getUTCDay())
  },
  render: args => (
    <Field
      label="Inspection date"
      description="Choose a weekday in March."
    >
      <DatePicker {...args} />
    </Field>
  )
}

export const LocalizedEntry: Story = {
  name: 'Hungarian date',
  args: {
    defaultValue: '2028-03-09',
    calendarLabel: 'Dátum kiválasztása'
  },
  render: args => (
    <LocaleProvider locale="hu-HU">
      <Field label="Időpont">
        <DatePicker {...args} />
      </Field>
    </LocaleProvider>
  )
}
