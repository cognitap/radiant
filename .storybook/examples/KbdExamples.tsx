import { useRef, useState, type KeyboardEvent } from 'react'
import {
  Button,
  Field,
  Input,
  Textarea,
  Kbd,
  KbdGroup,
  Menu,
  MenuTrigger,
  MenuPortal,
  MenuContent,
  MenuItem,
  Tooltip,
  TooltipTrigger,
  TooltipPortal,
  TooltipContent
} from '../../src/index.js'
function matches(event: KeyboardEvent, letter: string) {
  return (
    event.ctrlKey &&
    !event.metaKey &&
    !event.altKey &&
    !event.shiftKey &&
    event.key.toLowerCase() === letter
  )
}
function Chord({ letter, hidden }: { letter: string; hidden?: boolean }) {
  return (
    <KbdGroup aria-hidden={hidden || undefined}>
      <Kbd>Control</Kbd>
      <span>+</span>
      <Kbd>{letter.toUpperCase()}</Kbd>
    </KbdGroup>
  )
}
export function FindProjectWithShortcut() {
  const ref = useRef<HTMLInputElement>(null),
    [query, setQuery] = useState('')
  const projects = ['Reader study', 'Component kit', 'Release checklist']
  const onShortcut = (event: KeyboardEvent) => {
    if (matches(event, 'k')) {
      event.preventDefault()
      ref.current?.focus()
    }
  }
  return (
    <section
      aria-label="Project finder"
      style={{ display: 'grid', gap: '1rem', width: 'min(32rem,100%)' }}
    >
      <Button
        onKeyDown={onShortcut}
        aria-keyshortcuts="Control+K"
        onClick={() => ref.current?.focus()}
      >
        <span style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          Find project
          <Chord
            letter="k"
            hidden
          />
        </span>
      </Button>
      <Field
        label="Project search"
        description="Focus this example, then use the displayed shortcut."
      >
        <Input
          onKeyDown={onShortcut}
          ref={ref}
          value={query}
          onChange={event => setQuery(event.target.value)}
        />
      </Field>
      <ul>
        {projects
          .filter(project => project.toLowerCase().includes(query.toLowerCase()))
          .map(project => (
            <li key={project}>{project}</li>
          ))}
      </ul>
    </section>
  )
}
export function DuplicateNoteWithShortcut() {
  const [count, setCount] = useState(1),
    [open, setOpen] = useState(false),
    [message, setMessage] = useState('One study note.')
  const duplicate = () => {
    setCount(current => current + 1)
    setMessage('A study note was duplicated.')
    setOpen(false)
  }
  const onShortcut = (event: KeyboardEvent) => {
    if (matches(event, 'd')) {
      event.preventDefault()
      duplicate()
    }
  }
  return (
    <section
      aria-label="Study notes"
      style={{ display: 'grid', gap: '1rem', width: 'min(32rem,100%)' }}
    >
      <Menu
        open={open}
        onOpenChange={setOpen}
      >
        <MenuTrigger onKeyDown={onShortcut}>Study note actions</MenuTrigger>
        <MenuPortal>
          <MenuContent style={{ minWidth: '18rem' }}>
            <MenuItem
              onKeyDown={onShortcut}
              aria-keyshortcuts="Control+D"
              onClick={duplicate}
            >
              <span style={{ display: 'flex', justifyContent: 'space-between', gap: '1rem' }}>
                Duplicate note
                <Chord
                  letter="d"
                  hidden
                />
              </span>
            </MenuItem>
          </MenuContent>
        </MenuPortal>
      </Menu>
      <ul>
        {Array.from({ length: count }, (_, index) => (
          <li key={index}>{index === 0 ? 'Original study note' : `Study note copy ${index}`}</li>
        ))}
      </ul>
      <output aria-live="polite">{message}</output>
    </section>
  )
}
export function SaveNoteWithShortcut() {
  const form = useRef<HTMLFormElement>(null),
    [message, setMessage] = useState('Edit the note, then save it.')
  const onShortcut = (event: KeyboardEvent) => {
    if (matches(event, 's')) {
      event.preventDefault()
      form.current?.requestSubmit()
    }
  }
  return (
    <form
      ref={form}
      style={{ display: 'grid', gap: '1rem', width: 'min(32rem,100%)' }}
      onSubmit={event => {
        event.preventDefault()
        setMessage(`Saved note: ${new FormData(event.currentTarget).get('note')}`)
      }}
      onReset={() => setMessage('Note restored.')}
    >
      <Field
        label="Study note"
        required
      >
        <Textarea
          onKeyDown={onShortcut}
          name="note"
          defaultValue="Check the interview summary."
        />
      </Field>
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
        <Button
          onKeyDown={onShortcut}
          type="submit"
          aria-keyshortcuts="Control+S"
        >
          Save note
        </Button>
        <Tooltip>
          <TooltipTrigger
            onKeyDown={onShortcut}
            aria-label="Saving shortcut"
            variant="outline"
          >
            ?
          </TooltipTrigger>
          <TooltipPortal>
            <TooltipContent>
              Save with <Chord letter="s" /> while focus is in this note.
            </TooltipContent>
          </TooltipPortal>
        </Tooltip>
        <Button
          onKeyDown={onShortcut}
          type="reset"
          variant="outline"
        >
          Restore note
        </Button>
      </div>
      <output aria-live="polite">{message}</output>
    </form>
  )
}
