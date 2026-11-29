import type { Meta, StoryObj } from '@storybook/react-vite'
import {
  DeliveryTimePopover,
  PinnablePopover,
  PopoverExample
} from '../../../.storybook/examples/PopoverExamples.js'
import {
  Popover,
  PopoverClose,
  PopoverContent,
  PopoverPortal,
  PopoverTrigger
} from '../../index.js'

const meta = {
  title: 'Components/Popover',
  component: PopoverExample,
  args: { side: 'bottom', align: 'start', dir: 'ltr' },
  argTypes: {
    side: { control: 'inline-radio', options: ['top', 'right', 'bottom', 'left'] },
    align: { control: 'inline-radio', options: ['start', 'center', 'end'] },
    dir: { control: 'inline-radio', options: ['ltr', 'rtl'] }
  },
  parameters: { controls: { include: ['side', 'align', 'dir'] } }
} satisfies Meta<typeof PopoverExample>
export default meta
type Story = StoryObj<typeof meta>

const fixed = { parameters: { controls: { disable: true } } }

export const Default: Story = {}
export const Controlled: Story = { ...fixed, render: () => <PinnablePopover /> }
export const EditingAValue: Story = { ...fixed, render: () => <DeliveryTimePopover /> }
export const Nested: Story = {
  ...fixed,
  render: () => (
    <Popover>
      <PopoverTrigger>Shipping information</PopoverTrigger>
      <PopoverPortal>
        <PopoverContent>
          <Popover>
            <PopoverTrigger variant="outline">Returns policy</PopoverTrigger>
            <PopoverPortal>
              <PopoverContent>
                <p className="m-0">You can return an order within 30 days.</p>
                <PopoverClose variant="ghost">Close returns</PopoverClose>
              </PopoverContent>
            </PopoverPortal>
          </Popover>
          <PopoverClose variant="ghost">Close shipping</PopoverClose>
        </PopoverContent>
      </PopoverPortal>
    </Popover>
  )
}
