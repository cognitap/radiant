import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import {
  Command,
  CommandTrigger,
  CommandContent,
  CommandTitle,
  CommandDescription,
  CommandInput,
  CommandList,
  CommandClose,
  Button,
  Kbd,
  KbdGroup,
  type CommandOption
} from '../../src/index.js'
const projectActions: CommandOption[] = [
  { value: 'create', label: 'Create study project', group: 'Projects', shortcut: ['Ctrl/⌘', 'N'] },
  { value: 'duplicate', label: 'Duplicate current project', group: 'Projects' },
  { value: 'archive', label: 'Archive current project', group: 'Projects' },
  { value: 'publish', label: 'Publish project', group: 'Sharing', disabled: true }
]
function Shortcut({
  onOpen,
  onNew,
  applicationLabel,
  children
}: {
  onOpen: () => void
  applicationLabel: string
  onNew?: () => void
  children: ReactNode
}) {
  const shortcut = (event: KeyboardEvent) => {
    if (
      !event.defaultPrevented &&
      !event.nativeEvent.isComposing &&
      !event.repeat &&
      (event.ctrlKey || event.metaKey) &&
      !event.altKey &&
      !event.shiftKey &&
      (event.key.toLowerCase() === 'k' || (event.key.toLowerCase() === 'n' && onNew))
    ) {
      // This application explicitly accepts the shortcut from its own controls, including search.
      event.preventDefault()
      event.stopPropagation()
      if (event.key.toLowerCase() === 'n') onNew?.()
      else onOpen()
    }
  }
  return (
    <section
      aria-label={applicationLabel}
      onKeyDownCapture={shortcut}
      style={{ display: 'grid', gap: '1rem', width: '100%', maxWidth: '32rem', minWidth: 0 }}
    >
      {children}
    </section>
  )
}
function CommandSurface({ title, description }: { title: string; description: string }) {
  return (
    <CommandContent>
      <CommandTitle>{title}</CommandTitle>
      <CommandDescription>{description}</CommandDescription>
      <CommandInput
        aria-label="Search commands"
        placeholder="Search commands…"
      />
      <CommandList />
      <CommandClose
        variant="ghost"
        tone="neutral"
      >
        Close commands
      </CommandClose>
    </CommandContent>
  )
}
function PaletteTrigger({ children }: { children: ReactNode }) {
  return (
    <CommandTrigger>
      <span style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
        {children}
        <KbdGroup aria-hidden="true">
          <Kbd>Ctrl/⌘</Kbd>
          <Kbd>K</Kbd>
        </KbdGroup>
      </span>
    </CommandTrigger>
  )
}
export function ManageStudyProjects() {
  const [open, setOpen] = useState(false),
    [projects, setProjects] = useState([{ id: 1, name: 'Reader study', archived: false }]),
    [current, setCurrent] = useState(1),
    [message, setMessage] = useState('Reader study is active.')
  const active = projects.find(project => project.id === current)!
  const items = projectActions.map(item => ({
    ...item,
    disabled: item.disabled || (item.value === 'archive' && active.archived)
  }))
  const action = (value: string) => {
    if (value === 'create' || value === 'duplicate') {
      const id = Math.max(...projects.map(project => project.id)) + 1
      const name = value === 'create' ? 'Study project ' + id : active.name + ' copy'
      setProjects(previous => [...previous, { id, name, archived: false }])
      setCurrent(id)
      setMessage(name + ' created.')
    } else if (value === 'archive') {
      setProjects(previous =>
        previous.map(project => (project.id === current ? { ...project, archived: true } : project))
      )
      setMessage(active.name + ' archived.')
    }
  }
  return (
    <Shortcut
      applicationLabel="Project command application"
      onNew={() => {
        action('create')
        setOpen(false)
      }}
      onOpen={() => setOpen(true)}
    >
      <p>Focus this application, then press Ctrl or ⌘ with K to find an action.</p>
      <Command
        items={items}
        open={open}
        onOpenChange={setOpen}
        onAction={action}
      >
        <PaletteTrigger>Project commands</PaletteTrigger>
        <CommandSurface
          title="Project commands"
          description="Create, duplicate or archive a local study project."
        />
      </Command>
      <ul>
        {projects.map(project => (
          <li key={project.id}>
            {project.name}
            {project.archived ? ' — archived' : project.id === current ? ' — active' : ''}
          </li>
        ))}
      </ul>
      <output aria-live="polite">{message}</output>
    </Shortcut>
  )
}
const pages: CommandOption[] = [
  { value: 'overview', label: 'Open project overview', group: 'Navigate' },
  { value: 'settings', label: 'Open workspace settings', group: 'Navigate' },
  { value: 'billing', label: 'Open billing details', group: 'Navigate', disabled: true }
]
export function NavigateWorkspace() {
  const [open, setOpen] = useState(false),
    [page, setPage] = useState('overview'),
    heading = useRef<HTMLHeadingElement>(null),
    pendingFocus = useRef(false)
  useEffect(() => {
    if (!open && pendingFocus.current) {
      pendingFocus.current = false
      heading.current?.focus()
    }
  }, [open, page])
  return (
    <Shortcut
      applicationLabel="Workspace navigation application"
      onOpen={() => setOpen(true)}
    >
      <Command
        items={pages}
        open={open}
        onOpenChange={setOpen}
        onAction={value => {
          setPage(value)
          pendingFocus.current = true
        }}
      >
        <PaletteTrigger>Navigate workspace</PaletteTrigger>
        <CommandSurface
          title="Navigate workspace"
          description="Open a workspace page. Billing requires an administrator."
        />
      </Command>
      <section aria-label="Workspace page">
        <h3
          ref={heading}
          tabIndex={-1}
        >
          {page === 'settings' ? 'Workspace settings' : 'Project overview'}
        </h3>
        {page === 'settings' ? (
          <>
            <p>Research workspace · 3 members</p>
            <Button
              onClick={() => {
                setPage('overview')
                heading.current?.focus()
              }}
            >
              Back to overview
            </Button>
          </>
        ) : (
          <>
            <p>Reader study · 24 participants</p>
            <p>Next milestone: review reading sessions.</p>
          </>
        )}
      </section>
    </Shortcut>
  )
}
