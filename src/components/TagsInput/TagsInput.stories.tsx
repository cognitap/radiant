import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'
import { Field, TagsInput, type TagsInputProps } from '../../index.js'

type Options = Pick<TagsInputProps, 'controlSize' | 'disabled' | 'readOnly' | 'dir' | 'maxCount'>
const width = { width: 'min(24rem,100%)' }

function ProtectedLabels(options: Options) {
  const [labels, setLabels] = useState(['release', 'docs'])
  const [message, setMessage] = useState('')

  return (
    <div style={width}>
      <Field label="Release labels">
        <TagsInput
          {...options}
          value={labels}
          onValueChange={next => {
            if (next.includes('release')) {
              setLabels(next)
              setMessage('')
            } else {
              setMessage('Keep the release label until review is complete.')
            }
          }}
        />
      </Field>
      <output>{message}</output>
    </div>
  )
}

const meta = {
  title: 'Components/TagsInput',
  args: { controlSize: 'medium', disabled: false, readOnly: false, dir: 'ltr', maxCount: 4 },
  argTypes: {
    controlSize: { control: 'inline-radio', options: ['small', 'medium', 'large'] },
    dir: { control: 'inline-radio', options: ['ltr', 'rtl'] }
  },
  render: args => (
    <div style={width}>
      <Field
        label="Topics"
        description="Press Enter or type a comma to add a tag."
      >
        <TagsInput
          {...args}
          defaultValue={['research']}
        />
      </Field>
    </div>
  )
} satisfies Meta<Options>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
export const Controlled: Story = { render: args => <ProtectedLabels {...args} /> }
