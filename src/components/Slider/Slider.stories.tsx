import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'
import { Field, Slider, type SliderProps } from '../../index.js'

type SliderExampleProps = Pick<
  SliderProps,
  'orientation' | 'controlSize' | 'step' | 'snapOnRelease'
>

function SliderExample(args: SliderExampleProps) {
  const [volume, setVolume] = useState(40)
  const displayed = Math.round(volume * 10) / 10
  return (
    <Field
      style={{ width: '100%', maxWidth: '24rem' }}
      label={
        <span style={{ display: 'flex', justifyContent: 'space-between', gap: '0.5rem' }}>
          {args.orientation === 'vertical' ? 'Microphone gain' : 'Volume'}
          <span
            aria-hidden="true"
            style={{ fontVariantNumeric: 'tabular-nums' }}
          >
            {displayed}%
          </span>
        </span>
      }
    >
      <Slider
        {...args}
        min={0}
        max={100}
        value={volume}
        onValueChange={setVolume}
        aria-valuetext={`${displayed} percent`}
      />
    </Field>
  )
}

const years = [1838, 1840, 1844, 1853, 1855, 1856, 1859, 1860, 1862, 1867, 1896, 1904]

function StopsExample(args: SliderExampleProps) {
  const [year, setYear] = useState(1867)
  return (
    <Field
      style={{ width: '100%', maxWidth: '24rem' }}
      label={
        <span style={{ display: 'flex', justifyContent: 'space-between', gap: '0.5rem' }}>
          Year
          <span
            aria-hidden="true"
            style={{ fontVariantNumeric: 'tabular-nums' }}
          >
            {year}
          </span>
        </span>
      }
    >
      <Slider
        orientation={args.orientation}
        controlSize={args.controlSize}
        snapOnRelease={args.snapOnRelease}
        stops={years}
        value={year}
        onValueChange={setYear}
      />
    </Field>
  )
}

const meta = {
  title: 'Components/Slider',
  component: SliderExample,
  args: { controlSize: 'medium', step: 5, snapOnRelease: true },
  argTypes: {
    controlSize: { control: 'inline-radio', options: ['small', 'medium', 'large'] },
    step: { control: 'inline-radio', options: [5, 'any'] }
  },
  parameters: { layout: 'padded' }
} satisfies Meta<typeof SliderExample>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
export const Vertical: Story = { args: { orientation: 'vertical' } }
export const Continuous: Story = { args: { step: 'any' } }
export const Stops: Story = { args: { snapOnRelease: false }, render: StopsExample }
