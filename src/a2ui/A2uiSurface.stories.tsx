import { useCallback, useEffect, useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fireEvent, userEvent, within } from 'storybook/test'
import type { CatalogActionEvent, CatalogDiagnostic } from '../catalog/index.js'
import { Button } from '../components/Button/Button.js'
import { A2UI_PROTOCOL_VERSION, RADIANT_A2UI_EXTENSION_CATALOG_ID } from './catalogGenerator.js'
import { A2uiSurface, type A2uiActionPayload } from './A2uiSurface.js'
import type { A2uiMessage } from './sanitize.js'
import {
  interactivePreferencesFixtureMessages,
  malformedProfileFixtureMessages,
  PREFERENCES_SURFACE_ID,
  PROFILE_SURFACE_ID,
  profileFixtureMessages,
  STREAMED_SURFACE_ID,
  streamedFixtureMessages
} from './fixtures.js'
import {
  TRIP_SURFACE_ID,
  tripRequestFixtureMessages,
  tripRequestRejectionMessages
} from './inputFixtures.js'

function ProfileSurfaceDemo() {
  const [lastAction, setLastAction] = useState<A2uiActionPayload | null>(null)

  return (
    <div className="grid max-w-md gap-4">
      <A2uiSurface
        surfaceId={PROFILE_SURFACE_ID}
        messages={profileFixtureMessages}
        onAction={setLastAction}
      />
      {lastAction ? (
        <output
          data-testid="a2ui-last-action"
          className="text-sm"
        >
          {`${lastAction.name}: ${JSON.stringify(lastAction.context)}`}
        </output>
      ) : null}
    </div>
  )
}

function CoercedSurfaceDemo() {
  const [diagnostics, setDiagnostics] = useState<readonly CatalogDiagnostic[]>([])
  const handleDiagnostic = useCallback((diagnostic: CatalogDiagnostic) => {
    setDiagnostics(previous => [...previous, diagnostic])
  }, [])

  return (
    <div className="grid max-w-md gap-4">
      <A2uiSurface
        surfaceId={PROFILE_SURFACE_ID}
        messages={malformedProfileFixtureMessages}
        onDiagnostic={handleDiagnostic}
      />
      <output
        data-testid="a2ui-diagnostic-summary"
        className="text-sm"
      >
        {`Diagnostics: ${diagnostics.length}`}
      </output>
    </div>
  )
}

function LocalStateActionDemo() {
  const [actions, setActions] = useState<readonly CatalogActionEvent[]>([])
  const handleAction = useCallback((event: CatalogActionEvent) => {
    setActions(previous => [...previous, event])
  }, [])
  const lastAction = actions.at(-1) ?? null

  return (
    <div className="grid max-w-md gap-4">
      <A2uiSurface
        surfaceId={PREFERENCES_SURFACE_ID}
        messages={interactivePreferencesFixtureMessages}
        onAction={handleAction}
      />
      <output
        data-testid="a2ui-action-count"
        className="text-sm"
      >
        {`Host actions: ${actions.length}`}
      </output>
      {lastAction ? (
        <output
          data-testid="a2ui-action-event"
          className="text-sm"
        >
          {JSON.stringify({
            action: lastAction.action,
            surfaceId: lastAction.surfaceId,
            nodeId: lastAction.nodeId,
            state: lastAction.state
          })}
        </output>
      ) : null}
    </div>
  )
}

function LiveAgentPatchDemo() {
  const [patched, setPatched] = useState(false)
  const messages: readonly A2uiMessage[] = patched
    ? [
        ...profileFixtureMessages,
        {
          version: A2UI_PROTOCOL_VERSION,
          updateComponents: {
            surfaceId: PROFILE_SURFACE_ID,
            components: [
              {
                id: 'root',
                component: 'Column',
                children: ['intro_text', 'agent_note', 'caption_text', 'name_field', 'save_button']
              },
              {
                id: 'agent_note',
                component: 'Text',
                text: 'Live agent update applied without interrupting your edit.',
                variant: 'caption'
              }
            ]
          }
        }
      ]
    : profileFixtureMessages

  return (
    <div className="grid max-w-md gap-4">
      <A2uiSurface
        surfaceId={PROFILE_SURFACE_ID}
        messages={messages}
      />
      <div>
        <Button
          variant="outline"
          disabled={patched}
          onMouseDown={event => {
            event.preventDefault()
          }}
          onClick={() => setPatched(true)}
        >
          Apply agent patch
        </Button>
      </div>
    </div>
  )
}

const STREAM_STEP_MS = 250

function StreamedSurfaceDemo({
  surfaceId,
  messages
}: {
  readonly surfaceId: string
  readonly messages: readonly A2uiMessage[]
}) {
  const [run, setRun] = useState(0)
  const [count, setCount] = useState(1)
  const done = count >= messages.length

  useEffect(() => {
    if (done) return
    const timer = setTimeout(() => setCount(next => next + 1), STREAM_STEP_MS)
    return () => clearTimeout(timer)
  }, [count, done])

  return (
    <div className="grid max-w-md gap-4">
      <A2uiSurface
        key={run}
        surfaceId={surfaceId}
        messages={messages.slice(0, count)}
      />
      <div className="flex items-center gap-3">
        <Button
          variant="outline"
          disabled={!done}
          onClick={() => {
            setRun(next => next + 1)
            setCount(1)
          }}
        >
          Replay stream
        </Button>
        <output
          data-testid="a2ui-stream-progress"
          className="text-sm"
        >
          {`Messages: ${count} of ${messages.length}`}
        </output>
      </div>
    </div>
  )
}

function InputsAndChecksDemo({
  surfaceId,
  messages: initialMessages
}: {
  surfaceId: string
  messages: readonly A2uiMessage[]
}) {
  const [messages, setMessages] = useState<readonly A2uiMessage[]>(initialMessages)
  const [context, setContext] = useState<string | null>(null)
  // Stands in for the agent: it reads the action context and replies with failed checks.
  const handleAction = useCallback((event: A2uiActionPayload) => {
    setContext(JSON.stringify(event.context))
    setMessages(previous => [...previous, ...tripRequestRejectionMessages])
  }, [])

  return (
    <div className="grid max-w-md gap-4">
      <A2uiSurface
        surfaceId={surfaceId}
        messages={messages}
        onAction={handleAction}
      />
      {context ? (
        <output
          data-testid="a2ui-action-context"
          className="text-sm break-all"
        >
          {context}
        </output>
      ) : null}
    </div>
  )
}

const meta = {
  title: 'A2UI/Surface',
  component: A2uiSurface
} satisfies Meta<typeof A2uiSurface>

export default meta

type Story = StoryObj<typeof meta>

export const Default: Story = {
  args: {
    surfaceId: PROFILE_SURFACE_ID,
    messages: profileFixtureMessages
  },
  render: () => <ProfileSurfaceDemo />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const input = canvas.getByRole('textbox', { name: 'Display name' })
    await expect(input).toHaveValue('Ada Lovelace')
    await userEvent.clear(input)
    await userEvent.type(input, 'Grace Hopper')
    await userEvent.click(canvas.getByRole('button', { name: 'Save profile' }))
    await expect(canvas.getByTestId('a2ui-last-action')).toHaveTextContent(
      'save_profile: {"displayName":"Grace Hopper"}'
    )
  }
}

export const CoercedInvalidProps: Story = {
  args: {
    surfaceId: PROFILE_SURFACE_ID,
    messages: malformedProfileFixtureMessages
  },
  render: () => <CoercedSurfaceDemo />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(canvas.getByText('42')).toBeVisible()
    await expect(canvas.getByText('Workspace settings remain available.')).toBeVisible()
    const input = canvas.getByRole('textbox', { name: 'Name field' })
    await expect(input).toHaveValue('Ada Lovelace')
    await expect(canvas.getByTestId('a2ui-diagnostic-summary')).toHaveTextContent(
      /Diagnostics: [1-9]\d*/
    )
  }
}

export const LocalStateThenAction: Story = {
  args: {
    surfaceId: PREFERENCES_SURFACE_ID,
    messages: interactivePreferencesFixtureMessages
  },
  render: () => <LocalStateActionDemo />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const note = canvas.getByRole('textbox', { name: 'Summary note' })
    const weekly = canvas.getByRole('radio', { name: 'Weekly' })
    const inApp = canvas.getByRole('checkbox', { name: 'In-app' })
    const volume = canvas.getByRole('slider', { name: 'Alert volume' })
    const quietHours = canvas.getByRole('checkbox', { name: 'Enable quiet hours' })

    // Local interactions update client state without contacting the host
    await userEvent.type(note, 'Keep evenings quiet')
    await userEvent.click(weekly)
    await userEvent.click(inApp)
    fireEvent.change(volume, { target: { value: '60' } })
    await userEvent.click(quietHours)

    await expect(canvas.getByTestId('a2ui-action-count')).toHaveTextContent('Host actions: 0')

    // One named action reaches the host after all local edits
    await userEvent.click(canvas.getByRole('button', { name: 'Apply preferences' }))
    await expect(canvas.getByTestId('a2ui-action-count')).toHaveTextContent('Host actions: 1')
    await expect(canvas.getByTestId('a2ui-action-event')).toHaveTextContent(
      '"action":"apply_preferences"'
    )
  }
}

export const LiveAgentPatch: Story = {
  args: {
    surfaceId: PROFILE_SURFACE_ID,
    messages: profileFixtureMessages
  },
  render: () => <LiveAgentPatchDemo />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const input = canvas.getByRole('textbox', { name: 'Display name' })
    await userEvent.clear(input)
    await userEvent.type(input, 'Margaret Hamilton')
    await expect(input).toHaveFocus()

    await userEvent.click(canvas.getByRole('button', { name: 'Apply agent patch' }))

    await expect(
      canvas.getByText('Live agent update applied without interrupting your edit.')
    ).toBeVisible()
    await expect(input).toHaveFocus()
    await expect(input).toHaveValue('Margaret Hamilton')
  }
}

export const StreamedSurface: Story = {
  args: {
    surfaceId: STREAMED_SURFACE_ID,
    messages: streamedFixtureMessages
  },
  render: args => (
    <StreamedSurfaceDemo
      surfaceId={args.surfaceId}
      messages={args.messages}
    />
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const surface = canvasElement.querySelector('[data-slot="a2ui-surface"]')!
    await expect(surface).toHaveAttribute('aria-busy', 'true')
    await expect(
      await canvas.findByRole('button', { name: 'Send check-in' }, { timeout: 5000 })
    ).toBeVisible()
    await expect(canvas.getByRole('textbox', { name: 'Your name' })).toHaveValue('Ada')
    await expect(canvas.getByText('Welcome back, Ada.')).toBeVisible()
    await expect(surface).not.toHaveAttribute('aria-busy')
  }
}

export const InputsAndChecks: Story = {
  args: {
    surfaceId: TRIP_SURFACE_ID,
    messages: tripRequestFixtureMessages
  },
  render: args => (
    <InputsAndChecksDemo
      surfaceId={args.surfaceId}
      messages={args.messages}
    />
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const date = canvas.getByLabelText('Departure date')
    await expect(date).toHaveAttribute('type', 'date')
    await expect(canvas.getByLabelText('Earliest departure time')).toHaveAttribute('type', 'time')
    await expect(canvas.getByLabelText('Return flight')).toHaveAttribute('type', 'datetime-local')

    await userEvent.type(canvas.getByRole('textbox', { name: 'Traveler name' }), 'Ada')
    fireEvent.change(date, { target: { value: '2026-03-14' } })
    await userEvent.click(canvas.getByRole('checkbox', { name: 'Wi-Fi' }))
    await userEvent.click(canvas.getByRole('button', { name: 'Request trip' }))

    const context = canvas.getByTestId('a2ui-action-context')
    await expect(context).toHaveTextContent('"traveler":"Ada"')
    await expect(context).toHaveTextContent('"departureDate":"2026-03-14"')
    await expect(canvas.getByText('Only March 20 has seats left.')).toBeVisible()
    await expect(date).toHaveAttribute('aria-invalid', 'true')
    await expect(date).toHaveAccessibleDescription('Only March 20 has seats left.')
  }
}

const proseText = (id: string, text: string, variant?: string) => ({
  id,
  component: 'Text',
  text,
  ...(variant ? { variant } : {})
})
const proseMessages: readonly A2uiMessage[] = [
  {
    version: A2UI_PROTOCOL_VERSION,
    createSurface: {
      surfaceId: 'lesson',
      catalogId: RADIANT_A2UI_EXTENSION_CATALOG_ID,
      components: [
        {
          id: 'root',
          component: 'Column',
          children: ['intro', 'detail', 'stage', 'steps', 'note']
        },
        proseText('intro', 'Fractions name parts of a whole. Read the example, then try one.'),
        proseText(
          'detail',
          'The bottom number counts the parts; the top number counts the ones you take.'
        ),
        { id: 'stage', component: 'Stage', title: 'Try one', child: 'task' },
        proseText('task', 'Shade three of the eight slices.'),
        { id: 'steps', component: 'List', children: ['step_one', 'step_two'] },
        proseText('step_one', 'Count the slices.'),
        proseText('step_two', 'Shade three of them.'),
        proseText(
          'note',
          'Spacing between text and components comes from the rhythm tokens.',
          'caption'
        )
      ]
    }
  }
]

/** A prose surface at a narrow and a wide width; its top heading sits at level 3. */
export const ProseSurface: Story = {
  args: { surfaceId: 'lesson', messages: proseMessages, prose: true, headingLevel: 3 },
  render: args => (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '2rem', alignItems: 'start' }}>
      {[360, 720].map(width => (
        <div
          key={width}
          style={{ inlineSize: `${width}px`, maxInlineSize: '100%' }}
        >
          <A2uiSurface {...args} />
        </div>
      ))}
    </div>
  ),
  play: async ({ canvasElement }) => {
    const headings = within(canvasElement).getAllByRole('heading', { level: 3, name: 'Try one' })
    await expect(headings).toHaveLength(2)
  }
}
