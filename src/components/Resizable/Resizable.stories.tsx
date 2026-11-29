import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, within } from 'storybook/test'
import { SplitPanels } from '../../../.storybook/examples/ResizableExamples.js'

const meta = {
  title: 'Components/Resizable',
  component: SplitPanels,
  parameters: {
    layout: 'padded',
    controls: { include: ['orientation', 'dir', 'disabled'] }
  },
  args: { orientation: 'horizontal', dir: 'ltr', disabled: false },
  argTypes: {
    orientation: { control: 'inline-radio', options: ['horizontal', 'vertical'] },
    dir: { control: 'inline-radio', options: ['ltr', 'rtl'] }
  }
} satisfies Meta<typeof SplitPanels>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const handle = within(canvasElement).getByRole('separator', { name: 'Files' })
    await expect(handle).toHaveAttribute('aria-valuenow', '50')
  }
}
