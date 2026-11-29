import type { Meta, StoryObj } from '@storybook/react-vite'
import {
  Autocomplete,
  Field,
  type AutocompleteOption,
  type AutocompleteProps
} from '../../index.js'

type AutocompleteStoryArgs = Pick<
  AutocompleteProps,
  'controlSize' | 'disabled' | 'readOnly' | 'required'
>

const topics: AutocompleteOption[] = [
  { value: 'Reading speed', label: 'Reading speed' },
  { value: 'Screen reader navigation', label: 'Screen reader navigation' },
  { value: 'Keyboard workflows', label: 'Keyboard workflows' },
  { value: 'Archived survey', label: 'Archived survey', disabled: true }
]
const contacts: AutocompleteOption[] = [
  { value: 'maya@example.com', label: 'Maya Chen' },
  { value: 'ivo@example.com', label: 'Ivo Novak' },
  { value: 'kai@example.com', label: 'Kai Reed' }
]
const fieldWidth = 'w-[min(20rem,calc(100vw-2rem))] max-w-full'

const meta = {
  title: 'Components/Autocomplete',
  parameters: { layout: 'padded' },
  args: { controlSize: 'medium', disabled: false, readOnly: false, required: false },
  argTypes: {
    controlSize: { control: 'inline-radio', options: ['small', 'medium', 'large'] }
  },
  render: args => (
    <Field
      label="Topic"
      className={fieldWidth}
    >
      <Autocomplete
        {...args}
        items={topics}
      />
    </Field>
  )
} satisfies Meta<AutocompleteStoryArgs>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

export const SuggestionLabels: Story = {
  render: args => (
    <Field
      label="Email address"
      className={fieldWidth}
    >
      <Autocomplete
        {...args}
        items={contacts}
      />
    </Field>
  )
}
