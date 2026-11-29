import type { Meta, StoryObj } from '@storybook/react-vite'
import { Reveal } from './Reveal.js'

const steps = [
  { value: 'mix', children: 'Mix flour, water and salt.' },
  { value: 'rest', children: 'Rest the dough for an hour.' },
  { value: 'bake', children: 'Bake for 40 minutes.' }
]

const meta = {
  title: 'Components/Reveal',
  component: Reveal,
  args: {
    items: steps,
    previousLabel: 'Back',
    nextLabel: 'Next',
    positionLabel: (index: number, count: number) => `${index + 1} / ${count}`,
    playback: true,
    playLabel: 'Play',
    pauseLabel: 'Pause',
    interval: 3000,
    controlSize: 'small'
  },
  parameters: { controls: { disable: true } }
} satisfies Meta<typeof Reveal>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  render: args => (
    <div style={{ width: 'min(24rem, calc(100vw - 2rem))', maxWidth: '100%' }}>
      <Reveal {...args} />
    </div>
  )
}
