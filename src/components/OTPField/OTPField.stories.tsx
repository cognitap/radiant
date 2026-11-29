import type { Meta, StoryObj } from '@storybook/react-vite'
import { Field } from '../Field/Field.js'
import { OTPField } from './OTPField.js'

const meta = {
  title: 'Components/OTPField',
  component: OTPField,
  args: { length: 6, mode: 'numeric' },
  argTypes: {
    length: { control: { type: 'number', min: 1, max: 12, step: 1 } },
    mode: { control: 'inline-radio', options: ['numeric', 'alphanumeric'] },
    controlSize: { control: 'inline-radio', options: ['small', 'medium', 'large'] }
  },
  render: args => (
    <Field
      label="Verification code"
      className="max-w-[calc(100vw-2rem)] grid-cols-1"
    >
      <OTPField
        key={JSON.stringify([args.length, args.mode, args.defaultValue])}
        {...args}
      />
    </Field>
  )
} satisfies Meta<typeof OTPField>
export default meta

type Story = StoryObj<typeof meta>

export const Default: Story = {}

export const Alphanumeric: Story = {
  args: { length: 8, mode: 'alphanumeric' }
}
