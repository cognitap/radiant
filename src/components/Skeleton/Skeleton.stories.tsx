import type { Meta, StoryObj } from '@storybook/react-vite'
import { Skeleton } from '../../index.js'

const meta = {
  title: 'Components/Skeleton',
  component: Skeleton,
  args: { motion: 'inherit' },
  argTypes: { motion: { control: 'inline-radio', options: ['inherit', 'off'] } },
  parameters: { controls: { include: ['motion'] } },
  decorators: [
    Story => (
      <div style={{ width: 'min(20rem, calc(100vw - 2rem))', maxWidth: '100%' }}>
        <Story />
      </div>
    )
  ]
} satisfies Meta<typeof Skeleton>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

export const TextBlock: Story = {
  render: ({ motion }) => (
    <div className="grid gap-2">
      <Skeleton
        motion={motion}
        style={{ width: '40%', height: '1.5rem' }}
      />
      <Skeleton motion={motion} />
      <Skeleton
        motion={motion}
        style={{ width: '60%' }}
      />
    </div>
  )
}
