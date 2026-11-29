import { useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import {
  Button,
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
  Field,
  Input,
  Kbd
} from '../../index.js'

const meta = {
  title: 'Components/Dialog',
  component: Dialog
} satisfies Meta<typeof Dialog>

export default meta
type Story = StoryObj<typeof meta>

const shortcuts = [
  ['Ctrl + K', 'Search the workspace'],
  ['Ctrl + Enter', 'Send the draft']
]

export const Default: Story = {
  render: () => (
    <Dialog>
      <DialogTrigger
        variant="outline"
        tone="neutral"
      >
        Keyboard shortcuts
      </DialogTrigger>
      <DialogContent style={{ '--rad-dialog-width': '24rem' }}>
        <DialogTitle>Keyboard shortcuts</DialogTitle>
        <dl
          style={{
            display: 'grid',
            gridTemplateColumns: 'auto 1fr',
            gap: '0.5rem 1rem',
            margin: 0
          }}
        >
          {shortcuts.map(([keys, action]) => (
            <div
              key={keys}
              style={{ display: 'contents' }}
            >
              <dt>
                <Kbd>{keys}</Kbd>
              </dt>
              <dd style={{ margin: 0 }}>{action}</dd>
            </div>
          ))}
        </dl>
        <DialogClose style={{ justifySelf: 'end' }}>Done</DialogClose>
      </DialogContent>
    </Dialog>
  )
}

function RenameWorkspace() {
  const [open, setOpen] = useState(false)
  const [name, setName] = useState('Studio')
  const [draft, setDraft] = useState(name)

  return (
    <div style={{ display: 'grid', justifyItems: 'start', gap: '0.75rem' }}>
      <output>{name}</output>
      <Dialog
        open={open}
        onOpenChange={next => {
          if (next) setDraft(name)
          setOpen(next)
        }}
      >
        <DialogTrigger
          variant="outline"
          tone="neutral"
        >
          Rename workspace
        </DialogTrigger>
        <DialogContent>
          <DialogTitle>Rename workspace</DialogTitle>
          <form
            style={{ display: 'grid', gap: '1rem' }}
            onSubmit={event => {
              event.preventDefault()
              const nextName = draft.trim()
              if (!nextName) return
              setName(nextName)
              setOpen(false)
            }}
          >
            <Field label="Workspace name">
              <Input
                // oxlint-disable-next-line jsx-a11y/no-autofocus -- Move focus to the form field when the dialog opens.
                autoFocus
                required
                value={draft}
                onChange={event => setDraft(event.currentTarget.value)}
              />
            </Field>
            <div style={{ display: 'flex', justifyContent: 'end', gap: '0.5rem' }}>
              <DialogClose
                variant="ghost"
                tone="neutral"
              >
                Cancel
              </DialogClose>
              <Button type="submit">Save</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}

export const Controlled: Story = {
  render: () => <RenameWorkspace />
}

export const NonModal: Story = {
  render: () => (
    <div style={{ width: '21rem', maxWidth: 'calc(100vw - 2rem)' }}>
      <Dialog modal={false}>
        <DialogTrigger
          variant="outline"
          tone="neutral"
        >
          Show tip
        </DialogTrigger>
        <DialogContent
          style={{
            position: 'static',
            width: '100%',
            margin: 'var(--rad-spacing-tight) 0 0',
            gridTemplateColumns: 'minmax(0, 1fr) auto',
            alignItems: 'start'
          }}
        >
          <div style={{ display: 'grid', gap: 'var(--rad-spacing-tight)' }}>
            <DialogTitle>Sharing a draft</DialogTitle>
            <DialogDescription>Invite a teammate to leave comments.</DialogDescription>
          </div>
          <DialogClose
            aria-label="Dismiss tip"
            variant="ghost"
            tone="neutral"
            controlSize="small"
          />
        </DialogContent>
      </Dialog>
    </div>
  )
}

export const Nested: Story = {
  render: () => (
    <Dialog>
      <DialogTrigger
        variant="outline"
        tone="neutral"
      >
        Manage access
      </DialogTrigger>
      <DialogContent style={{ '--rad-dialog-width': '24rem' }}>
        <DialogTitle>Manage access</DialogTitle>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'end', gap: '0.5rem' }}>
          <Dialog>
            <DialogTrigger
              variant="ghost"
              tone="neutral"
            >
              View roles
            </DialogTrigger>
            <DialogContent style={{ '--rad-dialog-width': '24rem' }}>
              <DialogTitle>Workspace roles</DialogTitle>
              <DialogDescription>
                Owners manage access. Editors can update drafts.
              </DialogDescription>
              <DialogClose style={{ justifySelf: 'end' }}>Done</DialogClose>
            </DialogContent>
          </Dialog>
          <DialogClose>Close</DialogClose>
        </div>
      </DialogContent>
    </Dialog>
  )
}
