import type { Meta, StoryObj } from '@storybook/react-vite'
import { Heart } from 'lucide-react'
import { Rating } from './Rating.js'

const meta = {
  title: 'Components/Rating',
  component: Rating,
  args: { label: 'Rate this delivery', defaultValue: 3 },
  argTypes: {
    controlSize: { control: 'inline-radio', options: ['small', 'medium', 'large'] },
    disabled: { control: 'boolean' }
  },
  parameters: { controls: { include: ['controlSize', 'disabled'] } }
} satisfies Meta<typeof Rating>
export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

export const ShowAStoreRating: Story = {
  name: 'Read-only',
  args: { label: 'Store rating', readOnly: true, defaultValue: 4 },
  parameters: { controls: { include: ['controlSize'] } }
}

export const Hearts: Story = {
  args: {
    label: 'How much did you like it?',
    icon: {
      filled: (
        <Heart
          fill="currentColor"
          strokeWidth={1.25}
        />
      ),
      empty: <Heart strokeWidth={1.25} />
    }
  }
}
