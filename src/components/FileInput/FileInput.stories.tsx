import type { Meta, StoryObj } from '@storybook/react-vite'
import { Field } from '../Field/Field.js'
import { FileInput } from './FileInput.js'

const meta = {
  title: 'Components/FileInput',
  component: FileInput,
  args: { accept: '.pdf,.txt' },
  argTypes: {
    controlSize: { control: 'inline-radio', options: ['small', 'medium', 'large'] },
    'aria-invalid': { control: 'boolean' }
  },
  render: args => (
    <Field
      label="Attachments"
      className="w-[min(24rem,calc(100vw-2rem))] grid-cols-1"
    >
      <FileInput {...args} />
    </Field>
  )
} satisfies Meta<typeof FileInput>
export default meta

type Story = StoryObj<typeof meta>

export const Default: Story = {}

export const Multiple: Story = {
  args: { multiple: true }
}
