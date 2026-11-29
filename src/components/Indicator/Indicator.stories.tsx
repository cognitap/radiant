import type { Meta, StoryObj } from '@storybook/react-vite'
import { Avatar } from '../Avatar/Avatar.js'
import { Button } from '../Button/Button.js'
import { Indicator } from './Indicator.js'

const meta = {
  title: 'Components/Indicator',
  component: Indicator,
  args: {
    label: 'Inbox',
    statusText: '120 unread messages',
    count: 120,
    maxCount: 99,
    children: props => (
      <Button
        {...props}
        variant="outline"
      >
        Inbox
      </Button>
    )
  },
  parameters: { controls: { include: ['maxCount', 'position'] } }
} satisfies Meta<typeof Indicator>
export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

export const ShowTeammateAvailability: Story = {
  parameters: { controls: { include: ['position'] } },
  args: {
    label: 'Mina Chen',
    statusText: 'Online',
    count: undefined,
    position: 'bottom-end',
    offset: -3,
    children: props => (
      <Avatar
        alt={props['aria-label']}
        fallback="MC"
      />
    )
  }
}
