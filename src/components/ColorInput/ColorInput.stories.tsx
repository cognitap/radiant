import type { Meta, StoryObj } from '@storybook/react-vite'
import { Field } from '../Field/Field.js'
import { ColorInput } from './ColorInput.js'

const meta = {
  title: 'Components/ColorInput',
  component: ColorInput,
  args: {
    defaultValue: '#405CE0',
    format: 'hex',
    disabled: false,
    readOnly: false,
    swatches: [
      { color: '#405CE0', label: 'Indigo' },
      { color: '#248C61', label: 'Fern' },
      { color: '#EC9CCA80', label: 'Translucent orchid' }
    ]
  },
  argTypes: {
    format: { control: 'inline-radio', options: ['hex', 'rgb', 'oklch'] }
  },
  render: args => (
    <Field
      label="Accent color"
      className="w-[min(20rem,calc(100vw-2rem))] max-w-full grid-cols-1"
    >
      <ColorInput {...args} />
    </Field>
  )
} satisfies Meta<typeof ColorInput>
export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
