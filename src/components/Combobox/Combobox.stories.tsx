import type { Meta, StoryObj } from '@storybook/react-vite'
import { Combobox, Field } from '../../index.js'
import {
  ComboboxAsyncExample,
  cityOptions,
  type ComboboxExampleOptions
} from '../../../.storybook/examples/ComboboxExamples.js'

const width = { width: 'min(24rem,100%)' }

const meta = {
  title: 'Components/Combobox',
  args: { controlSize: 'medium', disabled: false, readOnly: false, required: false },
  argTypes: {
    controlSize: { control: 'inline-radio', options: ['small', 'medium', 'large'] }
  },
  render: args => (
    <div style={width}>
      <Field label="Destination">
        <Combobox
          {...args}
          items={cityOptions}
          defaultValue="budapest"
        />
      </Field>
    </div>
  )
} satisfies Meta<ComboboxExampleOptions>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

export const ChoosingSeveralCities: Story = {
  name: 'Multiple',
  render: args => (
    <div style={width}>
      <Field label="Cities">
        <Combobox
          {...args}
          type="multiple"
          items={cityOptions}
          defaultValue={['oslo', 'rome']}
        />
      </Field>
    </div>
  )
}

export const AsyncResults: Story = { render: args => <ComboboxAsyncExample {...args} /> }
