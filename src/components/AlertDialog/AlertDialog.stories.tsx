import { useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { AsyncActionExample } from '../../../.storybook/examples/AlertDialogExamples.js'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
  AlertDialogTrigger
} from '../../index.js'

const meta = {
  title: 'Components/AlertDialog',
  component: AlertDialog
} satisfies Meta<typeof AlertDialog>

export default meta
type Story = StoryObj<typeof meta>

function DiscardDraft() {
  const [discarded, setDiscarded] = useState(false)

  return (
    <div className="grid justify-items-start gap-3">
      <AlertDialog>
        <AlertDialogTrigger
          variant="outline"
          tone="neutral"
          onClick={() => setDiscarded(false)}
        >
          Discard draft
        </AlertDialogTrigger>
        <AlertDialogContent style={{ '--rad-dialog-width': '24rem' }}>
          <AlertDialogTitle>Discard this draft?</AlertDialogTitle>
          <AlertDialogDescription>Your unsaved changes will be lost.</AlertDialogDescription>
          <div className="flex flex-wrap justify-end gap-2">
            <AlertDialogCancel
              variant="outline"
              tone="neutral"
            >
              Keep editing
            </AlertDialogCancel>
            <AlertDialogAction
              tone="danger"
              onClick={() => setDiscarded(true)}
            >
              Discard draft
            </AlertDialogAction>
          </div>
        </AlertDialogContent>
      </AlertDialog>
      <output>{discarded ? 'Draft discarded.' : ''}</output>
    </div>
  )
}

export const Default: Story = { render: () => <DiscardDraft /> }

export const AsyncAction: Story = { render: () => <AsyncActionExample /> }
