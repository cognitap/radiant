import type { Meta, StoryObj } from '@storybook/react-vite'
import { Loader } from 'lucide-react'
import { Button, IconProvider, Spinner } from '../../index.js'

const meta = {
  title: 'Components/Spinner',
  component: Spinner,
  args: { controlSize: 'medium', motion: 'inherit' },
  argTypes: {
    controlSize: { control: 'inline-radio', options: ['small', 'medium', 'large'] },
    motion: { control: 'inline-radio', options: ['inherit', 'off'] }
  },
  parameters: { controls: { include: ['controlSize', 'motion'] } }
} satisfies Meta<typeof Spinner>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  render: args => (
    <div className="flex items-center gap-3">
      <Spinner {...args} />
      <span>Loading account…</span>
    </div>
  )
}

export const Standalone: Story = { args: { label: 'Loading account' } }

export const SharedControlSizes: Story = {
  parameters: { controls: { disable: true } },
  render: () => (
    <div className="flex items-center gap-6">
      {(['small', 'medium', 'large'] as const).map(controlSize => (
        <Spinner
          key={controlSize}
          controlSize={controlSize}
          label={`Loading, ${controlSize}`}
        />
      ))}
    </div>
  )
}

export const PendingAction: Story = {
  parameters: { controls: { disable: true } },
  render: () => <Button pending>Save settings</Button>
}

export const MotionOff: Story = { args: { label: 'Loading account', motion: 'off' } }

export const CustomIcon: Story = {
  args: { label: 'Loading files' },
  decorators: [
    Story => (
      <IconProvider icons={{ spinner: Loader }}>
        <Story />
      </IconProvider>
    )
  ]
}
