import { useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, userEvent, within } from 'storybook/test'
import { Timer } from './Timer.js'

const labels = { startLabel: 'Start', pauseLabel: 'Pause', seekLabel: 'Elapsed time' } as const

const meta = {
  title: 'Components/Timer',
  component: Timer,
  args: { ...labels, label: 'Steep the tea', duration: 240, controlSize: 'medium' },
  argTypes: {
    controlSize: { control: 'inline-radio', options: ['small', 'medium', 'large'] }
  },
  parameters: { layout: 'padded', controls: { include: ['duration', 'controlSize'] } },
  render: args => (
    <div style={{ width: '100%', maxWidth: '24rem' }}>
      <Timer {...args} />
    </div>
  )
} satisfies Meta<typeof Timer>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByRole('group', { name: 'Steep the tea' })).toBeVisible()
    await expect(canvas.getByRole('button', { name: 'Start' })).toBeEnabled()
  }
}

/** The owner keeps the elapsed seconds and shows what they mean. */
export const Controlled: Story = {
  render: function Render({ controlSize }) {
    const [elapsed, setElapsed] = useState(30)
    return (
      <div style={{ display: 'grid', gap: '0.75rem', width: '100%', maxWidth: '24rem' }}>
        <Timer
          {...labels}
          label="A round of breathing"
          duration={16}
          value={Math.min(16, elapsed)}
          onValueChange={setElapsed}
          controlSize={controlSize}
        />
        <p style={{ margin: 0 }}>{elapsed >= 16 ? 'Done' : elapsed % 8 < 4 ? 'In' : 'Out'}</p>
      </div>
    )
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByText('Done')).toBeVisible()
    await userEvent.click(canvas.getByRole('button', { name: 'Start' }))
    await expect(await canvas.findByText('In')).toBeVisible()
    await userEvent.click(canvas.getByRole('button', { name: 'Pause' }))
  }
}

export const Disabled: Story = {
  args: { disabled: true, defaultValue: 75 }
}
