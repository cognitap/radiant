import type { Meta, StoryObj } from '@storybook/react-vite'
import { SortableList, SortableListItem } from '../../index.js'
import { MotionProvider } from '../../motion/react.js'

const meta = {
  title: 'Components/SortableList',
  component: SortableList,
  args: {
    'aria-label': 'Weekly priorities',
    instructionsText:
      'Use Space or Enter to pick up or drop. Use arrow keys to move, or Escape to cancel.',
    pickUpText: (item, index, count) => `Picked up ${item}. Position ${index + 1} of ${count}.`,
    moveText: (item, index, count) => `${item}, position ${index + 1} of ${count}.`,
    dropText: (item, index, count) => `Dropped ${item} at position ${index + 1} of ${count}.`,
    cancelText: item => `Cancelled the move for ${item}.`,
    gap: 'tight',
    controlSize: 'medium',
    disabled: false
  },
  argTypes: {
    gap: { control: 'inline-radio', options: ['tight', 'normal', 'airy'] },
    controlSize: { control: 'inline-radio', options: ['small', 'medium', 'large'] }
  }
} satisfies Meta<typeof SortableList>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  render: args => (
    <MotionProvider>
      <SortableList
        {...args}
        style={{ width: 'min(24rem, calc(100vw - 2rem))', maxWidth: '100%' }}
      >
        <SortableListItem value="invoice">Send the invoice</SortableListItem>
        <SortableListItem value="review">Review the proposal</SortableListItem>
        <SortableListItem value="backup">Check the backup</SortableListItem>
      </SortableList>
    </MotionProvider>
  )
}
