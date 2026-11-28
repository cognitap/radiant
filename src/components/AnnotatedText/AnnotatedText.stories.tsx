import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, userEvent, within } from 'storybook/test'
import { AnnotatedText } from './AnnotatedText.js'

const meta = {
  title: 'Components/AnnotatedText',
  component: AnnotatedText,
  parameters: { layout: 'padded' },
  args: {
    'aria-label': 'Annotated sentence',
    style: { width: '100%', maxWidth: '48rem' },
    tokens: [
      { text: 'Maya', labels: ['proper noun', 'person'] },
      { text: 'sent', labels: ['verb'] },
      { text: 'the' },
      { text: 'revised', labels: ['adjective'] },
      { text: 'budget', labels: ['noun', 'object'] },
      { text: 'to' },
      { text: 'the' },
      { text: 'design' },
      { text: 'team', labels: ['noun', 'group'] },
      { text: 'on' },
      { text: 'Friday', labels: ['day'] }
    ],
    spans: [
      { start: 2, end: 4, label: 'Document', series: 1 },
      { start: 3, end: 4, label: 'Revision', series: 2 },
      { start: 4, end: 8, label: 'Delivery', series: 3 },
      { start: 6, end: 8, label: 'Recipient', series: 4 },
      { start: 9, end: 10, label: 'Date', series: 5 }
    ],
    arcs: [
      { from: 1, to: 0, label: 'sender', series: 2 },
      { from: 1, to: 8, label: 'recipient', series: 4 },
      { from: 1, to: 10, label: 'date', series: 5 }
    ]
  }
} satisfies Meta<typeof AnnotatedText>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await userEvent.tab()
    await userEvent.keyboard('{ArrowRight}')
    const token = canvas.getByRole('listitem', { name: 'sent' })
    await expect(token).toHaveFocus()
    await expect(token).toHaveAccessibleDescription(
      'verb. sent → Maya: sender. sent → team: recipient. sent → Friday: date'
    )
  }
}
