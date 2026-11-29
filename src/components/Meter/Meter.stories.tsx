import { useId } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { Meter } from '../../index.js'

function StorageMeter({ value, label = 'Storage used' }: { value: number; label?: string }) {
  const id = useId()

  return (
    <div className="grid w-80 max-w-full gap-2">
      <div className="flex flex-wrap justify-between gap-x-3">
        <label htmlFor={id}>{label}</label>
        <span>{value} / 10 GB</span>
      </div>
      <Meter
        id={id}
        value={value}
        max={10}
        low={6}
        high={8.5}
        optimum={0}
        aria-valuetext={`${value} of 10 gigabytes used`}
      />
    </div>
  )
}

const meta = {
  title: 'Components/Meter',
  component: Meter,
  args: { value: 3 },
  argTypes: { value: { control: { type: 'range', min: 0, max: 10, step: 0.5 } } },
  parameters: { controls: { include: ['value'] } },
  render: ({ value }) => <StorageMeter value={value} />
} satisfies Meta<typeof Meter>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

export const Thresholds: Story = {
  parameters: { controls: { disable: true } },
  render: () => (
    <div className="grid w-80 max-w-full gap-4">
      <StorageMeter
        value={3}
        label="Space available"
      />
      <StorageMeter
        value={7}
        label="Getting full"
      />
      <StorageMeter
        value={9}
        label="Almost full"
      />
    </div>
  )
}
