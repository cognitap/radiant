import type { Meta, StoryObj } from '@storybook/react-vite'
import { ColorPicker } from './ColorPicker.js'

const meta = {
  title: 'Components/ColorPicker',
  component: ColorPicker,
  args: {
    label: 'Accent color',
    defaultValue: '#405CE0',
    format: 'hex',
    disabled: false,
    eyedropper: false,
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
    <div className="w-[min(20rem,calc(100vw-2rem))] max-w-full">
      <ColorPicker {...args} />
    </div>
  )
} satisfies Meta<typeof ColorPicker>
export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
