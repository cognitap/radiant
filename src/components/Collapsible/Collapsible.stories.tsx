import { useId, useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { Button } from '../Button/Button.js'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from './Collapsible.js'

function OrderNotes() {
  const id = useId()
  const [open, setOpen] = useState(false)

  return (
    <div style={{ display: 'grid', gap: 'var(--rad-spacing-normal)', justifyItems: 'start' }}>
      <Button
        aria-controls={id}
        aria-expanded={open}
        onClick={() => setOpen(value => !value)}
      >
        {open ? 'Hide order notes' : 'Show order notes'}
      </Button>
      <Collapsible
        id={id}
        open={open}
        onOpenChange={setOpen}
      >
        <CollapsibleTrigger>Order notes</CollapsibleTrigger>
        <CollapsibleContent>Leave the package at the side door.</CollapsibleContent>
      </Collapsible>
    </div>
  )
}

const meta = {
  title: 'Components/Collapsible',
  component: Collapsible,
  parameters: { controls: { disable: true } },
  decorators: [
    Story => (
      <div style={{ width: 'min(24rem, calc(100vw - 2rem))', maxWidth: '100%' }}>
        <Story />
      </div>
    )
  ]
} satisfies Meta<typeof Collapsible>

export default meta
type Story = StoryObj

export const Default: Story = {
  render: () => (
    <Collapsible>
      <CollapsibleTrigger>Shipping details</CollapsibleTrigger>
      <CollapsibleContent>Standard delivery in two days.</CollapsibleContent>
    </Collapsible>
  )
}

export const Controlled: Story = { render: () => <OrderNotes /> }
