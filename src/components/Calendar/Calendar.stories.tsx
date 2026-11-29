import type { Meta, StoryObj } from '@storybook/react-vite'
import { LocaleProvider } from '../LocaleProvider/LocaleProvider.js'
import { Calendar } from './Calendar.js'

const meta = {
  title: 'Components/Calendar',
  component: Calendar,
  args: { 'aria-label': 'Review date', today: '2028-03-06' },
  argTypes: {
    type: { control: false },
    controlSize: { control: 'inline-radio', options: ['small', 'medium', 'large'] }
  }
} satisfies Meta<typeof Calendar>
export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  args: { defaultValue: '2028-03-09' }
}

export const ChooseARange: Story = {
  name: 'Date range',
  args: {
    'aria-label': 'Study period',
    type: 'range',
    defaultValue: { start: '2028-03-08', end: '2028-03-12' }
  }
}

export const RightToLeft: Story = {
  name: 'Right to left',
  decorators: [
    Story => (
      <LocaleProvider locale="ar-EG">
        <Story />
      </LocaleProvider>
    )
  ],
  args: { 'aria-label': 'اختر التاريخ', defaultValue: '2028-03-09' }
}
