import type { Meta, StoryObj } from '@storybook/react-vite'
import { Stepper } from './Stepper.js'

const meta = {
  title: 'Components/Stepper',
  component: Stepper,
  args: {
    'aria-label': 'Shipping steps',
    steps: [
      { value: 'address', label: 'Address' },
      { value: 'delivery', label: 'Delivery' },
      { value: 'review', label: 'Review' }
    ],
    className: 'w-full max-w-lg'
  }
} satisfies Meta<typeof Stepper>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

export const Vertical: Story = {
  args: {
    'aria-label': 'Application review',
    orientation: 'vertical',
    navigation: 'free',
    defaultValue: 'references',
    steps: [
      { value: 'profile', label: 'Profile', completed: true },
      { value: 'references', label: 'References', error: 'Add a second reference.' },
      { value: 'documents', label: 'Documents' },
      { value: 'submit', label: 'Submit', disabled: true }
    ]
  }
}
