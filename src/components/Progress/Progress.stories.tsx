import { useId } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { Progress, type ProgressProps } from '../../index.js'

function ExportProgress({ value }: Pick<ProgressProps, 'value'>) {
  const id = useId()

  return (
    <div className="grid w-80 max-w-full gap-2">
      <div className="flex flex-wrap justify-between gap-x-3">
        <label htmlFor={id}>Export progress</label>
        <span>{value == null ? 'Preparing…' : `${value}%`}</span>
      </div>
      <Progress
        id={id}
        value={value}
      />
    </div>
  )
}

const meta = {
  title: 'Components/Progress',
  component: Progress,
  args: { value: 40 },
  argTypes: { value: { control: { type: 'range', min: 0, max: 100, step: 1 } } },
  parameters: { controls: { include: ['value'] } },
  render: ({ value }) => <ExportProgress value={value} />
} satisfies Meta<typeof Progress>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

export const Indeterminate: Story = {
  args: { value: null },
  parameters: { controls: { disable: true } }
}

export const WithValueText: Story = {
  parameters: { controls: { disable: true } },
  render: () => (
    <div className="grid w-80 max-w-full gap-2">
      <p className="m-0">Import progress</p>
      <Progress
        value={2}
        max={4}
        aria-label="Import progress"
        aria-valuetext="Step 2 of 4: matching participants"
      />
      <p className="m-0">Step 2 of 4: matching participants.</p>
    </div>
  )
}
