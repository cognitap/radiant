import { useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { Button } from '../Button/Button.js'
import { Alert, AlertDescription, AlertTitle } from './Alert.js'

const meta = {
  title: 'Components/Alert',
  component: Alert,
  args: { tone: 'neutral' },
  argTypes: {
    tone: { control: 'inline-radio', options: ['neutral', 'accent', 'warning', 'danger'] }
  },
  parameters: { layout: 'padded', controls: { include: ['tone'] } },
  decorators: [
    Story => (
      <div style={{ width: '100%', maxWidth: '28rem', marginInline: 'auto' }}>
        <Story />
      </div>
    )
  ]
} satisfies Meta<typeof Alert>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  render: ({ tone }) => (
    <Alert tone={tone}>
      <AlertTitle>Scheduled maintenance</AlertTitle>
      <AlertDescription>Publishing pauses during maintenance.</AlertDescription>
    </Alert>
  )
}

function DraftFeedback() {
  const [result, setResult] = useState<'saved' | 'offline' | null>(null)

  return (
    <div
      className="grid"
      style={{ gap: 'var(--rad-spacing-group-gap)' }}
    >
      {result === null && (
        <Alert>
          <AlertTitle>Unsaved draft</AlertTitle>
          <AlertDescription>Your changes are on this device.</AlertDescription>
        </Alert>
      )}
      <Alert
        announce="polite"
        tone="accent"
        aria-label="Save result"
        className={result === 'saved' ? undefined : 'sr-only'}
      >
        {result === 'saved' && (
          <>
            <AlertTitle>Draft saved</AlertTitle>
            <AlertDescription>You can keep editing.</AlertDescription>
          </>
        )}
      </Alert>
      <Alert
        announce="assertive"
        tone="danger"
        aria-label="Publish result"
        className={result === 'offline' ? undefined : 'sr-only'}
      >
        {result === 'offline' && (
          <>
            <AlertTitle>Publishing failed</AlertTitle>
            <AlertDescription>Reconnect to publish your draft.</AlertDescription>
          </>
        )}
      </Alert>
      <div
        className="flex flex-wrap"
        style={{ gap: 'var(--rad-spacing-tight)' }}
      >
        <Button onClick={() => setResult('saved')}>Save draft</Button>
        <Button
          variant="outline"
          onClick={() => setResult('offline')}
        >
          Publish offline
        </Button>
      </div>
    </div>
  )
}

export const Announcements: Story = {
  parameters: { controls: { include: [] } },
  render: () => <DraftFeedback />
}
