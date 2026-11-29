import type { Meta, StoryObj } from '@storybook/react-vite'
import { Spoiler } from './Spoiler.js'

const meta = {
  title: 'Components/Spoiler',
  component: Spoiler,
  args: { maxHeight: 56 },
  parameters: { controls: { disable: true } },
  decorators: [
    Story => (
      <div style={{ width: 'min(26rem, calc(100vw - 2rem))', maxWidth: '100%' }}>
        <Story />
      </div>
    )
  ]
} satisfies Meta<typeof Spoiler>

export default meta
type Story = StoryObj<typeof Spoiler>

export const Default: Story = {
  args: {
    children: (
      <div style={{ display: 'grid', gap: 'var(--rad-spacing-group-gap)' }}>
        <p style={{ margin: 0 }}>Updates ship on Fridays.</p>
        <p style={{ margin: 0 }}>The weekly report lists what shipped and what is due next.</p>
        <p style={{ margin: 0 }}>Add your project update before Thursday afternoon.</p>
      </div>
    )
  }
}

export const ShortContent: Story = {
  args: { children: 'Updates ship on Fridays.', maxHeight: 96 }
}
