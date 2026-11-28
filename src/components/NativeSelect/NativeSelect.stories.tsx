import type { Meta, StoryObj } from '@storybook/react-vite'
import { Field, NativeSelect } from '../../index.js'

const phases = (
  <>
    <option value="draft">Draft</option>
    <option value="recruiting">Recruiting</option>
    <option value="analysis">Analysis</option>
  </>
)

const controls = { include: ['controlSize', 'disabled', 'dir'] }
const meta = {
  title: 'Components/NativeSelect',
  component: NativeSelect,
  parameters: { controls, docs: { controls } },
  args: {
    'aria-label': 'Study phase',
    controlSize: 'medium',
    disabled: false,
    dir: 'ltr',
    defaultValue: 'draft',
    children: phases
  },
  argTypes: {
    controlSize: { control: 'inline-radio', options: ['small', 'medium', 'large'] },
    dir: { control: 'inline-radio', options: ['ltr', 'rtl'] }
  }
} satisfies Meta<typeof NativeSelect>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

export const WithField: Story = {
  args: { defaultValue: '', required: true, 'aria-invalid': false },
  argTypes: { 'aria-invalid': { control: 'boolean', name: 'Show error' } },
  parameters: { controls: { include: [...controls.include, 'required', 'aria-invalid'] } },
  render: ({
    disabled,
    required,
    'aria-invalid': invalid,
    'aria-label': label,
    children,
    ...args
  }) => (
    <Field
      label={label}
      description="Participants see this on their invitation."
      disabled={disabled}
      required={required}
      error={invalid ? 'Choose a study phase.' : undefined}
    >
      <NativeSelect
        {...args}
        name="phase"
      >
        <option
          value=""
          disabled
        >
          Choose a phase
        </option>
        {children}
      </NativeSelect>
    </Field>
  )
}

export const GroupedOptions: Story = {
  args: {
    'aria-label': 'Time zone',
    defaultValue: 'london',
    children: (
      <>
        <optgroup label="Europe">
          <option value="london">London</option>
          <option value="budapest">Budapest</option>
        </optgroup>
        <optgroup label="North America">
          <option value="new-york">New York</option>
          <option value="toronto">Toronto</option>
        </optgroup>
      </>
    )
  }
}

export const MultipleSelection: Story = {
  args: { 'aria-label': 'Study phases', defaultValue: ['draft'], multiple: true, size: 3 },
  render: ({ 'aria-label': label, disabled, ...args }) => (
    <Field
      label={label}
      disabled={disabled}
      className="w-64 max-w-full"
    >
      <NativeSelect {...args} />
    </Field>
  )
}
