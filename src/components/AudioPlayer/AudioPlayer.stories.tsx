import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, waitFor, within } from 'storybook/test'
import { toneDataUrl } from '../../a2ui/mediaFixtures.js'
import { AudioPlayer, AudioPlayerGroup, Stack } from '../../index.js'

const clip = toneDataUrl(12)
const shortClip = toneDataUrl(8)
const labels = { playLabel: 'Play', pauseLabel: 'Pause', seekLabel: 'Seek' } as const

const meta = {
  title: 'Components/AudioPlayer',
  component: AudioPlayer,
  args: { ...labels, src: clip, 'aria-label': 'Sample clip', controlSize: 'medium' },
  argTypes: {
    controlSize: { control: 'inline-radio', options: ['small', 'medium', 'large'] }
  },
  parameters: { layout: 'padded', controls: { include: ['controlSize'] } },
  render: args => (
    <div style={{ width: '100%', maxWidth: '24rem' }}>
      <AudioPlayer {...args} />
    </div>
  )
} satisfies Meta<typeof AudioPlayer>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await waitFor(() => expect(canvas.getByRole('slider', { name: 'Seek' })).toBeEnabled())
    await expect(canvas.getByRole('button', { name: 'Play' })).toBeEnabled()
  }
}

export const Compact: Story = {
  render: ({ controlSize }) => (
    <AudioPlayerGroup>
      <Stack gap="normal">
        <div className="flex items-center gap-2">
          <AudioPlayer
            compact
            playLabel="Play first clip"
            pauseLabel="Pause first clip"
            src={clip}
            aria-label="First clip"
            controlSize={controlSize}
          />
          <span>First clip</span>
        </div>
        <div className="flex items-center gap-2">
          <AudioPlayer
            compact
            playLabel="Play second clip"
            pauseLabel="Pause second clip"
            src={shortClip}
            aria-label="Second clip"
            controlSize={controlSize}
          />
          <span>Second clip</span>
        </div>
      </Stack>
    </AudioPlayerGroup>
  )
}

export const LoadError: Story = {
  args: { src: 'data:audio/wav;base64,AAAA', errorText: 'This clip cannot be played.' },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await waitFor(() => expect(canvas.getByText('This clip cannot be played.')).toBeVisible())
  }
}
