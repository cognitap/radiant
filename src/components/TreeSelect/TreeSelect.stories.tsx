import type { Meta, StoryObj } from '@storybook/react-vite'
import { Field } from '../Field/Field.js'
import type { TreeItem } from '../Tree/Tree.js'
import { TreeSelect } from './TreeSelect.js'

const teams: readonly TreeItem[] = [
  {
    value: 'engineering',
    label: 'Engineering',
    children: [
      { value: 'platform', label: 'Platform' },
      { value: 'security', label: 'Security' }
    ]
  },
  {
    value: 'product',
    label: 'Product',
    children: [
      { value: 'design', label: 'Design' },
      { value: 'research', label: 'Research' }
    ]
  },
  { value: 'operations', label: 'Operations' }
]

const projects: readonly TreeItem[] = [
  {
    value: 'archive',
    label: 'Archived projects',
    loadChildren: signal =>
      new Promise(resolve => {
        const timer = setTimeout(
          () =>
            resolve(
              Array.from({ length: 48 }, (_, index) => ({
                value: `project-${index + 1}`,
                label: `Project ${index + 1}`
              }))
            ),
          400
        )
        signal.addEventListener('abort', () => clearTimeout(timer), { once: true })
      })
  }
]

const meta = {
  title: 'Components/TreeSelect',
  component: TreeSelect,
  args: {
    'aria-label': 'Department',
    placeholder: 'Choose a department',
    items: teams
  },
  argTypes: {
    controlSize: { control: 'inline-radio', options: ['small', 'medium', 'large'] }
  },
  render: ({ 'aria-label': label, ...args }) => (
    <Field
      label={label}
      style={{ width: 'min(20rem, calc(100vw - 2rem))', maxWidth: '100%' }}
    >
      <TreeSelect {...args} />
    </Field>
  )
} satisfies Meta<typeof TreeSelect>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  args: { defaultExpanded: ['engineering'] }
}

export const Controlled: Story = {
  name: 'Multiple selection',
  args: {
    'aria-label': 'Reviewing teams',
    placeholder: 'Choose reviewing teams',
    type: 'multiple',
    checkboxes: true,
    defaultExpanded: ['engineering', 'product'],
    defaultValue: ['platform', 'design']
  }
}

export const SearchAnArchive: Story = {
  name: 'Browse an archive',
  args: {
    'aria-label': 'Project archive',
    placeholder: 'Choose a project',
    items: projects,
    loadingText: 'Loading projects…',
    virtual: { height: 224, rowHeight: 36 }
  }
}
