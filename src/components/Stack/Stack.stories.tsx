import type { Meta, StoryObj } from '@storybook/react-vite'
import { Button } from '../Button/Button.js'
import { Stack } from './Stack.js'

const meta = {
  title: 'Components/Stack',
  component: Stack,
  args: { orientation: 'horizontal', gap: 'normal', wrap: true },
  argTypes: {
    orientation: {
      options: ['horizontal', 'vertical'],
      control: { type: 'inline-radio', labels: { horizontal: 'Row', vertical: 'Column' } }
    },
    gap: { control: 'inline-radio', options: ['tight', 'normal', 'airy'] },
    wrap: { control: 'boolean' }
  },
  parameters: { controls: { include: ['orientation', 'gap', 'wrap'] } }
} satisfies Meta<typeof Stack>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  render: ({ orientation, gap, wrap }) => (
    <Stack
      orientation={orientation}
      gap={gap}
      wrap={wrap}
      style={{ width: 'min(24rem, calc(100vw - 2rem))', maxWidth: '100%' }}
    >
      <Button variant="outline">Draft</Button>
      <Button variant="outline">Review</Button>
      <Button>Publish</Button>
    </Stack>
  )
}
