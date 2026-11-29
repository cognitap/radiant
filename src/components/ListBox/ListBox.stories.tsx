import type { Meta, StoryObj } from '@storybook/react-vite'
import { Field } from '../Field/Field.js'
import { ListBox, type ListBoxOption } from './ListBox.js'

const templates: ListBoxOption[] = [
  {
    value: 'research',
    textValue: 'Research notes',
    label: (
      <>
        <strong>Research notes</strong>
        <div>Collect findings and sources.</div>
      </>
    )
  },
  {
    value: 'launch',
    textValue: 'Product launch',
    label: (
      <>
        <strong>Product launch</strong>
        <div>Plan milestones and rollout.</div>
      </>
    )
  },
  { value: 'archive', label: 'Archive', disabled: true }
]

const meta = {
  title: 'Components/ListBox',
  component: ListBox,
  args: { 'aria-label': 'Project template', items: templates },
  argTypes: { type: { control: false } },
  render: ({ 'aria-label': label, ...args }) => (
    <Field
      label={label}
      style={{ width: 'min(20rem, calc(100vw - 2rem))', maxWidth: '100%' }}
    >
      <ListBox {...args} />
    </Field>
  )
} satisfies Meta<typeof ListBox>
export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

export const ChooseTemplates: Story = {
  name: 'Multiple choices',
  args: { 'aria-label': 'Project templates', type: 'multiple', defaultValue: ['research'] }
}
