import { useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { Button } from '../Button/Button.js'
import { Field } from '../Field/Field.js'
import { Input } from '../Input/Input.js'
import { Fieldset, type FieldsetProps } from './Fieldset.js'

type FieldsetStoryArgs = Pick<FieldsetProps, 'legend' | 'description' | 'disabled'>
const controls = ['Legend', 'Help text', 'Disabled']

const meta = {
  title: 'Components/Fieldset',
  component: Fieldset,
  args: {
    legend: 'Contact details',
    description: 'Enter an email address or a phone number.',
    disabled: false
  },
  argTypes: {
    legend: { name: 'Legend', control: 'text' },
    description: { name: 'Help text', control: 'text' },
    disabled: { name: 'Disabled', control: 'boolean' }
  },
  parameters: { controls: { include: controls }, docs: { controls: { include: controls } } }
} satisfies Meta<FieldsetStoryArgs>

export default meta
type Story = StoryObj<FieldsetStoryArgs>

export const Default: Story = {
  render: function ContactDetails({ legend, description, disabled }) {
    const [valid, setValid] = useState<boolean>()
    return (
      <form
        style={{
          display: 'grid',
          gap: '1rem',
          width: 'min(24rem, calc(100vw - 2rem))',
          maxWidth: '100%'
        }}
        onSubmit={event => {
          event.preventDefault()
          const details = new FormData(event.currentTarget)
          setValid(['email', 'phone'].some(name => String(details.get(name) ?? '').trim()))
        }}
      >
        <Fieldset
          legend={legend}
          description={description}
          disabled={disabled}
          error={valid === false ? 'Enter at least one contact method.' : undefined}
          onChange={() => setValid(undefined)}
        >
          <Field label="Email">
            <Input
              type="email"
              name="email"
              autoComplete="email"
            />
          </Field>
          <Field label="Phone">
            <Input
              type="tel"
              name="phone"
              autoComplete="tel"
            />
          </Field>
          <Button
            type="submit"
            variant="outline"
          >
            Check details
          </Button>
        </Fieldset>
        <output aria-label="Contact result">{valid && 'Contact details accepted.'}</output>
      </form>
    )
  }
}
