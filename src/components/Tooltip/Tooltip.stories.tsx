import { useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { Tooltip, TooltipContent, TooltipPortal, TooltipTrigger } from './Tooltip.js'

function SaveDraft({ initialOpen = false }: { initialOpen?: boolean }) {
  const [saved, setSaved] = useState(false)

  return (
    <div style={{ display: 'grid', justifyItems: 'center', gap: 'var(--rad-spacing-tight)' }}>
      <Tooltip defaultOpen={initialOpen}>
        <TooltipTrigger onClick={() => setSaved(true)}>Save draft</TooltipTrigger>
        <TooltipPortal>
          <TooltipContent>You can keep editing after saving.</TooltipContent>
        </TooltipPortal>
      </Tooltip>
      <output>{saved ? 'Draft saved locally.' : 'Unsaved draft.'}</output>
    </div>
  )
}

const meta = {
  title: 'Components/Tooltip',
  component: SaveDraft,
  parameters: { layout: 'centered', controls: { disable: true } },
  decorators: [
    Story => (
      <div style={{ display: 'grid', placeItems: 'center', minHeight: '10rem' }}>
        <Story />
      </div>
    )
  ]
} satisfies Meta<typeof SaveDraft>

export default meta
type Story = StoryObj<typeof SaveDraft>

export const Default: Story = {
  render: (_, { viewMode }) => <SaveDraft initialOpen={viewMode === 'story'} />
}

export const IconButton: Story = {
  render: () => (
    <Tooltip>
      <TooltipTrigger
        iconOnly
        variant="outline"
        tone="neutral"
        aria-label="Pin report"
        defaultPressed={false}
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          width="1em"
          height="1em"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M12 17v5M9 3h6l-1 7 4 4H6l4-4z" />
        </svg>
      </TooltipTrigger>
      <TooltipPortal>
        <TooltipContent>Pinned reports stay at the top of the list.</TooltipContent>
      </TooltipPortal>
    </Tooltip>
  )
}
