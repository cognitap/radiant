import { useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { Field, MultiSelect, type MultiSelectOption, type MultiSelectProps } from '../../index.js'

type MultiSelectStoryArgs = Pick<
  MultiSelectProps,
  'controlSize' | 'disabled' | 'readOnly' | 'required'
>

const reviewers: MultiSelectOption[] = [
  { value: 'ana', label: 'Ana Petrescu' },
  { value: 'sam', label: 'Sam Novak' },
  { value: 'lee', label: 'Lee Park' },
  { value: 'morgan', label: 'Morgan Rivera' },
  { value: 'jules', label: 'Jules Okafor' },
  { value: 'casey', label: 'Casey Moore', disabled: true }
]
const fieldWidth = 'w-[min(20rem,calc(100vw-2rem))] max-w-full'

const meta = {
  title: 'Components/MultiSelect',
  args: { controlSize: 'medium', disabled: false, readOnly: false, required: false },
  argTypes: {
    controlSize: { control: 'inline-radio', options: ['small', 'medium', 'large'] }
  },
  render: args => (
    <Field
      label="Reviewers"
      className={fieldWidth}
    >
      <MultiSelect
        {...args}
        items={reviewers}
        defaultValue={['ana']}
      />
    </Field>
  )
} satisfies Meta<MultiSelectStoryArgs>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

function LimitedSelection(args: MultiSelectStoryArgs) {
  const [value, setValue] = useState(['ana'])
  const [limitReached, setLimitReached] = useState(false)
  return (
    <Field
      label="Reviewers"
      description="Choose up to two reviewers."
      error={limitReached ? 'Remove a reviewer before adding another.' : undefined}
      className={fieldWidth}
    >
      <MultiSelect
        {...args}
        items={reviewers}
        value={value}
        onValueChange={next => {
          setLimitReached(next.length > 2)
          if (next.length <= 2) setValue(next)
        }}
      />
    </Field>
  )
}

export const Controlled: Story = {
  render: args => <LimitedSelection {...args} />
}
