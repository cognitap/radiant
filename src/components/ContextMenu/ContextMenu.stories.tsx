import { useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import {
  Button,
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuPortal,
  ContextMenuTrigger
} from '../../index.js'

const fileCard =
  'border border-(--rad-color-border) bg-(--rad-color-surface) p-4 rounded-[var(--rad-menu-radius,var(--rad-surface-radius,0.75rem))] [corner-shape:var(--rad-popover-corner-shape,var(--rad-surface-corner-shape,round))]'

function FileActions({ dir = 'ltr' }: { dir?: 'ltr' | 'rtl' }) {
  const [name, setName] = useState('Project brief')
  const [message, setMessage] = useState('')

  function rename() {
    setName('Project brief revised')
    setMessage('File renamed.')
  }

  function duplicate() {
    setMessage(`Copy of ${name} created.`)
  }

  return (
    <div
      className="grid gap-2 w-[min(22rem,100%)]"
      dir={dir}
    >
      <p className="m-0 text-sm text-(--rad-color-muted-foreground)">
        Right-click, touch and hold, or press Shift+F10 on the file.
      </p>
      <ContextMenu>
        <ContextMenuTrigger
          aria-label="Project file"
          className={fileCard}
        >
          <strong>{name}</strong>
        </ContextMenuTrigger>
        <ContextMenuPortal>
          <ContextMenuContent>
            <ContextMenuItem onSelect={rename}>Rename</ContextMenuItem>
            <ContextMenuItem onSelect={duplicate}>Duplicate</ContextMenuItem>
          </ContextMenuContent>
        </ContextMenuPortal>
      </ContextMenu>
      <div className="flex flex-wrap gap-2">
        <Button
          variant="outline"
          tone="neutral"
          onClick={rename}
        >
          Rename file
        </Button>
        <Button
          variant="outline"
          tone="neutral"
          onClick={duplicate}
        >
          Duplicate file
        </Button>
      </div>
      <output>{message}</output>
    </div>
  )
}

const meta = {
  title: 'Components/ContextMenu',
  component: FileActions,
  args: { dir: 'ltr' },
  argTypes: { dir: { control: 'inline-radio', options: ['ltr', 'rtl'] } },
  parameters: { controls: { include: ['dir'] } }
} satisfies Meta<typeof FileActions>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

function ControlledCard() {
  const [open, setOpen] = useState(false)
  const [pinned, setPinned] = useState(false)
  const pinLabel = pinned ? 'Unpin card' : 'Pin card'

  return (
    <div className="grid justify-items-start gap-2">
      <ContextMenu
        open={open}
        onOpenChange={setOpen}
      >
        <ContextMenuTrigger
          aria-label="Roadmap card"
          className={fileCard}
        >
          <strong>{pinned ? 'Roadmap (pinned)' : 'Roadmap'}</strong>
        </ContextMenuTrigger>
        <ContextMenuContent>
          <ContextMenuItem onSelect={() => setPinned(!pinned)}>{pinLabel}</ContextMenuItem>
        </ContextMenuContent>
      </ContextMenu>
      <Button
        variant="outline"
        tone="neutral"
        onClick={() => setPinned(!pinned)}
      >
        {pinLabel}
      </Button>
    </div>
  )
}

export const Controlled: Story = {
  parameters: { controls: { disable: true } },
  render: () => <ControlledCard />
}
