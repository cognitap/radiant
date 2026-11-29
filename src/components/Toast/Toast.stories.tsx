import { useRef, useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { Button } from '../Button/Button.js'
import {
  ToastProvider,
  ToastViewport,
  Toast,
  ToastTitle,
  ToastDescription,
  ToastAction,
  ToastClose
} from './Toast.js'

const inline = {
  position: 'relative',
  inset: 'auto',
  width: '100%',
  marginBlockStart: 'var(--rad-spacing-group-gap)'
} as const
const actions = { display: 'flex', flexWrap: 'wrap', gap: 'var(--rad-spacing-tight)' } as const

const meta = {
  title: 'Components/Toast',
  component: Toast,
  parameters: { layout: 'padded', controls: { disable: true } },
  decorators: [
    Story => (
      <div style={{ width: '100%', maxWidth: '28rem', marginInline: 'auto' }}>
        <Story />
      </div>
    )
  ]
} satisfies Meta<typeof Toast>

export default meta
type Story = StoryObj<typeof Toast>

function SaveDraft({ initialOpen }: { initialOpen: boolean }) {
  const [open, setOpen] = useState(initialOpen)

  return (
    <ToastProvider>
      <Button onClick={() => setOpen(true)}>Save draft</Button>
      <ToastViewport
        aria-label="Draft notifications"
        style={inline}
      >
        <Toast
          open={open}
          onOpenChange={setOpen}
          tone="accent"
        >
          <ToastTitle>Draft saved</ToastTitle>
          <ToastDescription>Your latest edits are stored.</ToastDescription>
          <div style={{ ...actions, marginBlockStart: 'var(--rad-spacing-tight)' }}>
            <ToastClose
              variant="ghost"
              tone="neutral"
            >
              Dismiss
            </ToastClose>
          </div>
        </Toast>
      </ToastViewport>
    </ToastProvider>
  )
}

export const Default: Story = {
  render: (_, { viewMode }) => <SaveDraft initialOpen={viewMode === 'story'} />
}

type Notice = { id: number; kind: 'save' | 'archive' }

function DraftNotifications() {
  const [archived, setArchived] = useState(false)
  const [notices, setNotices] = useState<Notice[]>([])
  const next = useRef(0)

  function notify(kind: Notice['kind']) {
    const notice = { id: ++next.current, kind }
    setNotices(values => [...values, notice])
  }

  return (
    <ToastProvider>
      <div style={actions}>
        <Button onClick={() => notify('save')}>Save draft</Button>
        <Button
          variant="outline"
          aria-disabled={archived || undefined}
          onClick={() => {
            if (archived) return
            setArchived(true)
            notify('archive')
          }}
        >
          Archive draft
        </Button>
      </div>
      <p style={{ marginBlock: 'var(--rad-spacing-tight) 0' }}>
        {archived ? 'Draft is archived.' : 'Draft is active.'}
      </p>
      <ToastViewport
        aria-label="Draft notifications"
        style={inline}
      >
        {notices.map(({ id, kind }) => (
          <Toast
            key={id}
            defaultOpen
            tone={kind === 'save' ? 'accent' : 'neutral'}
            onOpenChange={open => {
              if (!open) setNotices(values => values.filter(notice => notice.id !== id))
            }}
          >
            <ToastTitle>{kind === 'save' ? 'Draft saved' : 'Draft archived'}</ToastTitle>
            <div style={{ ...actions, marginBlockStart: 'var(--rad-spacing-tight)' }}>
              {kind === 'archive' && (
                <ToastAction
                  altText="Undo archive is available in Draft notifications. Press F8 to reach it."
                  variant="outline"
                  onClick={() => setArchived(false)}
                >
                  Undo archive
                </ToastAction>
              )}
              <ToastClose
                variant="ghost"
                tone="neutral"
              >
                Dismiss
              </ToastClose>
            </div>
          </Toast>
        ))}
      </ToastViewport>
    </ToastProvider>
  )
}

export const Queue: Story = { render: () => <DraftNotifications /> }
