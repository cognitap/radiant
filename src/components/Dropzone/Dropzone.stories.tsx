import type { Meta, StoryObj } from '@storybook/react-vite'
import { Field } from '../Field/Field.js'
import { Dropzone } from './Dropzone.js'

const meta = {
  title: 'Components/Dropzone',
  component: Dropzone,
  args: {
    accept: '.pdf,.txt',
    maxSize: 5_000_000,
    description: 'PDF or text, up to 5 MB.'
  },
  render: args => (
    <div className="w-[min(24rem,calc(100vw-2rem))] max-w-full">
      <Dropzone {...args} />
    </div>
  )
} satisfies Meta<typeof Dropzone>
export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

export const WithField: Story = {
  args: {
    name: 'attachments',
    multiple: true,
    maxFiles: 3,
    description: 'Up to 3 PDF or text files, 5 MB each.'
  },
  render: args => (
    <Field
      className="w-[min(24rem,calc(100vw-2rem))] max-w-full grid-cols-1"
      label="Attachments"
      required
    >
      <Dropzone {...args} />
    </Field>
  )
}
