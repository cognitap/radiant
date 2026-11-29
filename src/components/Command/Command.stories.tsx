import { useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import {
  Command,
  CommandClose,
  CommandContent,
  CommandInput,
  CommandList,
  CommandTitle,
  CommandTrigger
} from '../../index.js'

const meta = {
  title: 'Components/Command',
  component: Command
} satisfies Meta<typeof Command>

export default meta
type Story = StoryObj

const actions = [
  { value: 'duplicate', label: 'Duplicate project', group: 'Project' },
  { value: 'archive', label: 'Archive project', group: 'Project' },
  { value: 'publish', label: 'Publish project', group: 'Sharing', disabled: true }
]

function ProjectCommands({ defaultQuery }: { defaultQuery?: string }) {
  const [lastAction, setLastAction] = useState<string>()

  return (
    <div style={{ display: 'grid', justifyItems: 'start', gap: '0.75rem' }}>
      <Command
        items={actions}
        defaultQuery={defaultQuery}
        onAction={value => setLastAction(actions.find(action => action.value === value)?.label)}
      >
        <CommandTrigger
          variant="outline"
          tone="neutral"
        >
          Open commands
        </CommandTrigger>
        <CommandContent style={{ '--rad-dialog-width': '26rem' }}>
          <CommandTitle>Project commands</CommandTitle>
          <CommandInput
            aria-label="Search commands"
            placeholder="Search commands…"
          />
          <CommandList />
          <CommandClose
            variant="ghost"
            tone="neutral"
            controlSize="small"
            style={{ alignSelf: 'end' }}
          >
            Close
          </CommandClose>
        </CommandContent>
      </Command>
      <output>{lastAction ? `Ran: ${lastAction}` : ''}</output>
    </div>
  )
}

export const Default: Story = { render: () => <ProjectCommands /> }

export const PrefilledSearch: Story = {
  render: () => <ProjectCommands defaultQuery="archive" />
}
