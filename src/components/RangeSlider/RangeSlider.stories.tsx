import { useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { Field } from '../Field/Field.js'
import { NumberFormatter } from '../NumberFormatter/NumberFormatter.js'
import { RangeSlider, type RangeSliderProps, type RangeSliderValue } from './RangeSlider.js'

const currency = { style: 'currency', currency: 'USD', maximumFractionDigits: 0 } as const

function NightlyRate(args: Pick<RangeSliderProps, 'controlSize' | 'disabled'>) {
  const [value, setValue] = useState<RangeSliderValue>([60, 180])
  return (
    <Field
      style={{ width: '100%', maxWidth: '24rem' }}
      label={
        <span className="flex justify-between gap-2">
          Nightly rate
          <span
            aria-hidden="true"
            className="tabular-nums"
          >
            <NumberFormatter
              value={value[0]}
              options={currency}
            />
            –
            <NumberFormatter
              value={value[1]}
              options={currency}
            />
          </span>
        </span>
      }
    >
      <RangeSlider
        {...args}
        lowerLabel="Minimum nightly rate"
        upperLabel="Maximum nightly rate"
        min={20}
        max={300}
        step={5}
        value={value}
        onValueChange={setValue}
      />
    </Field>
  )
}

const meta = {
  title: 'Components/RangeSlider',
  component: NightlyRate,
  args: { controlSize: 'medium', disabled: false },
  argTypes: {
    controlSize: { control: 'inline-radio', options: ['small', 'medium', 'large'] }
  },
  parameters: { layout: 'padded' }
} satisfies Meta<typeof NightlyRate>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
