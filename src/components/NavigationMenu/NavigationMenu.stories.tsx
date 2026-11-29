import type { Meta, StoryObj } from '@storybook/react-vite'
import { SiteSections } from '../../../.storybook/examples/NavigationMenuExamples.js'

const meta = {
  title: 'Components/NavigationMenu',
  component: SiteSections,
  args: { controlSize: 'medium', dir: 'ltr' },
  argTypes: {
    controlSize: { control: 'inline-radio', options: ['small', 'medium', 'large'] },
    dir: { control: 'inline-radio', options: ['ltr', 'rtl'] }
  },
  parameters: { controls: { include: ['controlSize', 'dir'] } }
} satisfies Meta<typeof SiteSections>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
