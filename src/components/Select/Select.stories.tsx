import type { Meta, StoryObj } from '@storybook/react-vite'
import {
  Field,
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectPortal,
  SelectTrigger,
  SelectViewport,
  type SelectProps
} from '../../index.js'
import { workspaceOptions } from '../../../.storybook/examples/SelectExamples.js'

type SelectStoryArgs = Pick<SelectProps, 'controlSize' | 'disabled' | 'readOnly' | 'required'>

const fieldStyle = { width: 'min(20rem, calc(100vw - 2rem))', maxWidth: '100%' }
const cityGroups = [
  {
    label: 'Europe',
    cities: ['Amsterdam', 'Berlin', 'Budapest', 'Dublin', 'Lisbon', 'Oslo', 'Rome', 'Vienna']
  },
  {
    label: 'Asia',
    cities: ['Bangkok', 'Hanoi', 'Kyoto', 'Manila', 'Seoul', 'Singapore', 'Taipei', 'Tokyo']
  }
]
const cityOptions = cityGroups.flatMap(group =>
  group.cities.map(city => ({ value: city, label: city }))
)

const meta = {
  title: 'Components/Select',
  args: { controlSize: 'medium', disabled: false, readOnly: false, required: false },
  argTypes: {
    controlSize: { control: 'inline-radio', options: ['small', 'medium', 'large'] }
  },
  render: args => (
    <Field
      label="Workspace"
      style={fieldStyle}
    >
      <Select
        {...args}
        items={workspaceOptions}
        defaultValue="studio"
      />
    </Field>
  )
} satisfies Meta<SelectStoryArgs>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

export const ScrollAndGroups: Story = {
  name: 'Grouped options',
  render: args => (
    <Field
      label="City"
      style={fieldStyle}
    >
      <Select
        {...args}
        items={cityOptions}
        defaultValue="Amsterdam"
      >
        <SelectTrigger />
        <SelectPortal>
          <SelectContent position="popper">
            <SelectViewport>
              {cityGroups.map(group => (
                <SelectGroup
                  key={group.label}
                  label={group.label}
                >
                  {group.cities.map(city => (
                    <SelectItem
                      key={city}
                      value={city}
                    />
                  ))}
                </SelectGroup>
              ))}
            </SelectViewport>
          </SelectContent>
        </SelectPortal>
      </Select>
    </Field>
  )
}
