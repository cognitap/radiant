import type { Meta, StoryObj } from '@storybook/react-vite'
import { Button } from '../Button/Button.js'
import { Tour, TourTrigger, type TourStep } from './Tour.js'

const steps: TourStep[] = [
  {
    target: '[data-tour-point="projects"]',
    title: 'Find a project',
    description: 'Search by project name or owner.'
  },
  {
    target: '[data-tour-point="invite"]',
    title: 'Invite your team',
    description: 'Send an invitation to this workspace.'
  }
]

const meta = {
  title: 'Components/Tour',
  component: Tour,
  args: { steps },
  render: args => (
    <Tour
      {...args}
      className="grid justify-items-start gap-4"
    >
      <TourTrigger>Start tour</TourTrigger>
      <div className="flex flex-wrap gap-2">
        <Button
          data-tour-point="projects"
          variant="outline"
        >
          Projects
        </Button>
        <Button
          data-tour-point="invite"
          variant="outline"
        >
          Invite
        </Button>
      </div>
    </Tour>
  )
} satisfies Meta<typeof Tour>
export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
