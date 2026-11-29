import { useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { Avatar, Button, type AvatarProps } from '../../index.js'

const image =
  'data:image/svg+xml,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80" viewBox="0 0 80 80"><rect width="80" height="80" fill="#d9e9df"/><circle cx="40" cy="29" r="15" fill="#346353"/><path d="M12 80v-8a28 28 0 0 1 56 0v8" fill="#346353"/></svg>'
  )
const meta = {
  title: 'Components/Avatar',
  component: Avatar,
  args: { alt: 'Jordan Rivera', fallback: 'JR', controlSize: 'medium' },
  parameters: { controls: { include: ['alt', 'fallback', 'controlSize'] } }
} satisfies Meta<typeof Avatar>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = { args: { src: image } }

function SourceExample(args: AvatarProps) {
  const [available, setAvailable] = useState(true)

  return (
    <div style={{ display: 'grid', justifyItems: 'start', gap: '.75rem' }}>
      <Avatar
        {...args}
        src={available ? image : 'data:image/png;base64,broken'}
      />
      <Button
        variant="outline"
        onClick={() => setAvailable(value => !value)}
      >
        {available ? 'Use broken photo' : 'Restore photo'}
      </Button>
    </div>
  )
}

export const ImageFailure: Story = { render: args => <SourceExample {...args} /> }
