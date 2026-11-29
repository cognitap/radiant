import type { Meta, StoryObj } from '@storybook/react-vite'
import { Button, Separator } from '../../index.js'

const meta = {
  title: 'Components/Separator',
  component: Separator,
  args: { orientation: 'horizontal', decorative: false },
  argTypes: {
    orientation: { control: 'inline-radio', options: ['horizontal', 'vertical'] }
  },
  parameters: { controls: { include: ['orientation', 'decorative'] } }
} satisfies Meta<typeof Separator>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  render: args => (
    <div
      className={`flex w-80 max-w-full gap-3 ${args.orientation === 'vertical' ? 'flex-row' : 'flex-col'}`}
    >
      <p className="m-0">Account settings</p>
      <Separator {...args} />
      <p className="m-0">Notifications</p>
    </div>
  )
}

export const Vertical: Story = {
  parameters: { controls: { disable: true } },
  render: () => (
    <div className="flex items-center gap-3">
      <Button variant="outline">Undo</Button>
      <Separator orientation="vertical" />
      <Button>Save</Button>
    </div>
  )
}

export const Decorative: Story = {
  parameters: { controls: { disable: true } },
  render: () => (
    <section className="grid w-80 max-w-full gap-2">
      <h3 className="m-0">Billing</h3>
      <Separator decorative />
      <p className="m-0">Your plan renews on the first of each month.</p>
    </section>
  )
}
