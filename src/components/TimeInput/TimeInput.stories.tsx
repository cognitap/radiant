import type { Meta, StoryObj } from '@storybook/react-vite'
import { TimeInput } from './TimeInput.js'
import { Field } from '../Field/Field.js'
import { LocaleProvider } from '../LocaleProvider/LocaleProvider.js'

const meta = {
  title: 'Components/TimeInput',
  component: TimeInput,
  args: { hourCycle: 'h12' },
  argTypes: {
    hourCycle: { control: 'select', options: ['h11', 'h12', 'h23', 'h24'] },
    controlSize: { control: 'inline-radio', options: ['small', 'medium', 'large'] },
    step: { control: { type: 'number', min: 1, step: 1 } }
  },
  render: args => (
    <Field label="Start time">
      <TimeInput {...args} />
    </Field>
  )
} satisfies Meta<typeof TimeInput>
export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

export const WithSeconds: Story = {
  args: { defaultValue: '23:59:45', hourCycle: 'h23', showSeconds: true, step: 15 }
}

export const LocalizedTime: Story = {
  args: { defaultValue: '14:30' },
  render: args => (
    <LocaleProvider locale="ar-EG">
      <Field label="وقت الوصول">
        <TimeInput {...args} />
      </Field>
    </LocaleProvider>
  )
}
