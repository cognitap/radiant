import { useId } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { MotionProvider } from '../../motion/react.js'
import { RingProgress } from './RingProgress.js'

const meta = {
  title: 'Components/RingProgress',
  component: RingProgress,
  args: { 'aria-label': 'Export progress', value: 62 },
  argTypes: { value: { control: { type: 'range', min: 0, max: 100, step: 1 } } },
  parameters: { controls: { include: ['value'] } },
  render: args => (
    <MotionProvider>
      <RingProgress
        {...args}
        label={args.value == null ? 'Preparing' : `${args.value}%`}
      />
    </MotionProvider>
  )
} satisfies Meta<typeof RingProgress>
export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

export const Indeterminate: Story = {
  parameters: { controls: { disable: true } },
  render: () => (
    <RingProgress
      aria-label="Export progress"
      label="Preparing"
    />
  )
}

function StorageUsage() {
  const description = useId()

  return (
    <div className="grid justify-items-center gap-3">
      <RingProgress
        kind="meter"
        aria-label="Storage used"
        aria-describedby={description}
        aria-valuetext="64 of 100 gigabytes used"
        segments={[{ value: 40 }, { value: 24, tone: 'warning' }]}
        label="64 GB"
      />
      <p
        id={description}
        className="m-0 text-sm"
      >
        40 GB documents, 24 GB media
      </p>
    </div>
  )
}

export const SegmentedMeter: Story = {
  parameters: { controls: { disable: true } },
  render: () => <StorageUsage />
}
