import type { Meta, StoryObj } from '@storybook/react-vite'
import {
  TabsControlledExample,
  TabsExample,
  TabsOverflowExample
} from '../../../.storybook/examples/TabsExamples.js'

const meta = {
  title: 'Components/Tabs',
  component: TabsExample,
  args: {
    activationMode: 'automatic',
    orientation: 'horizontal',
    loop: true,
    disabled: false,
    controlSize: 'medium',
    dragToSelect: false
  },
  argTypes: {
    activationMode: { control: 'inline-radio', options: ['automatic', 'manual'] },
    orientation: { control: 'inline-radio', options: ['horizontal', 'vertical'] },
    controlSize: { control: 'inline-radio', options: ['small', 'medium', 'large'] },
    dir: { control: 'inline-radio', options: ['ltr', 'rtl'] }
  },
  parameters: {
    layout: 'padded',
    controls: {
      include: [
        'activationMode',
        'orientation',
        'loop',
        'disabled',
        'controlSize',
        'dir',
        'dragToSelect'
      ]
    }
  }
} satisfies Meta<typeof TabsExample>
export default meta
type Story = StoryObj<typeof meta>

const fixed = { parameters: { controls: { disable: true } } }

export const Default: Story = {}
export const Controlled: Story = { ...fixed, render: () => <TabsControlledExample /> }
export const ManualActivation: Story = { args: { activationMode: 'manual' } }
export const DragToSelect: Story = { args: { dragToSelect: true } }
export const Disabled: Story = { args: { disabledActivity: true } }
export const Overflow: Story = {
  parameters: { controls: { include: ['dir'] } },
  render: ({ dir }) => <TabsOverflowExample dir={dir} />
}
