import { useEffect, useRef, useState, type MouseEvent, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import {
  AppShell,
  AppShellHeader,
  AppShellMain,
  AppShellSkipLink,
  Field,
  Input,
  NavLink,
  Sidebar,
  SidebarContent,
  SidebarLabel,
  SidebarTrigger,
  useAppShell,
  type AppShellProps
} from '../../src/index.js'

/** A complete application gets its own document and viewport rather than nesting main landmarks. */
function AppShellPreview({
  children,
  narrow,
  title
}: {
  children: ReactNode
  narrow: boolean
  title: string
}) {
  const frame = useRef<HTMLIFrameElement>(null),
    [doc, setDocument] = useState<Document | null>(null),
    [target, setTarget] = useState<HTMLElement | null>(null)
  useEffect(() => {
    const element = frame.current
    if (!element) return
    const load = () => {
      const preview = element.contentDocument
      if (preview?.doctype) setDocument(preview)
    }
    element.addEventListener('load', load)
    load()
    return () => element.removeEventListener('load', load)
  }, [])
  useEffect(() => {
    const element = frame.current
    if (!element || !doc) return
    const parent = element.ownerDocument,
      view = parent.defaultView!
    doc.body.style.margin = '0'
    doc.title = title
    doc.documentElement.lang = parent.documentElement.lang || 'en'
    const copies: HTMLElement[] = [],
      waits: Promise<void>[] = []
    // The preview document can resolve a fragment against the enclosing page.
    const skipToMain = (event: globalThis.MouseEvent) => {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.altKey ||
        event.shiftKey
      )
        return
      const view = doc.defaultView!
      if (!(event.target instanceof view.Element)) return
      const link = event.target.closest('[data-slot~="app-shell-skip-link"]')
      const id = link?.getAttribute('href')?.slice(1)
      const main = id && doc.getElementById(id)
      if (!main) return
      event.preventDefault()
      main.focus()
    }
    doc.addEventListener('click', skipToMain)
    for (const source of parent.querySelectorAll('style,link[rel="stylesheet"]')) {
      if (source instanceof view.HTMLLinkElement) {
        const link = doc.createElement('link')
        link.rel = 'stylesheet'
        link.href = source.href
        link.media = source.media
        // Wait for the app's styles. Fonts and other external sheets may finish later.
        if (new URL(link.href).origin === view.location.origin) {
          waits.push(
            new Promise(resolve => {
              link.onload = link.onerror = () => resolve()
            })
          )
        }
        doc.head.append(link)
        copies.push(link)
      } else {
        const style = doc.createElement('style')
        style.textContent = (source.textContent ?? '').replace(
          /url\(\s*(['"]?)([^'")]+)\1\s*\)/g,
          (whole, _quote, url: string) => {
            if (/^(data:|blob:|#)/.test(url)) return whole
            try {
              return `url(${JSON.stringify(new URL(url, parent.baseURI).href)})`
            } catch {
              return whole
            }
          }
        )
        doc.head.append(style)
        copies.push(style)
      }
    }
    const variables = new Set<string>()
    const sync = () => {
      const css = view.getComputedStyle(element)
      for (const name of variables) doc.documentElement.style.removeProperty(name)
      variables.clear()
      for (const name of Array.from(css))
        if (name.startsWith('--rad-') && css.getPropertyValue(name)) {
          variables.add(name)
          doc.documentElement.style.setProperty(name, css.getPropertyValue(name))
        }
      doc.documentElement.style.colorScheme = css.colorScheme
      doc.body.style.fontFamily = css.fontFamily
      doc.body.style.fontSize = css.fontSize
      doc.body.style.lineHeight = css.lineHeight
      doc.body.style.background = 'var(--rad-color-surface)'
      doc.body.style.color = 'var(--rad-color-foreground)'
    }
    sync()
    let stopped = false
    void Promise.all(waits).then(() => {
      if (!stopped) {
        sync()
        setTarget(doc.body)
      }
    })
    const changes = new view.MutationObserver(sync)
    for (let node: HTMLElement | null = element; node; node = node.parentElement)
      changes.observe(node, {
        attributes: true,
        attributeFilter: ['class', 'style', 'dir', 'data-rad-theme', 'data-rad-mode']
      })
    const mode = view.matchMedia('(prefers-color-scheme: dark)')
    mode.addEventListener('change', sync)
    return () => {
      stopped = true
      changes.disconnect()
      mode.removeEventListener('change', sync)
      doc.removeEventListener('click', skipToMain)
      copies.forEach(copy => copy.remove())
    }
  }, [doc, title])
  return (
    <>
      <iframe
        ref={frame}
        srcDoc="<!doctype html>"
        title={title}
        data-app-shell-preview=""
        style={{
          display: 'block',
          boxSizing: 'border-box',
          width: narrow ? 'min(24rem, 100%)' : '100%',
          height: '28rem',
          border: '1px solid var(--rad-color-border)',
          borderRadius: 'var(--rad-surface-radius,0.75rem)'
        }}
      />
      {target && createPortal(children, target)}
    </>
  )
}

function ProjectIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M3 6h7l2 3h9v11H3z" />
      <path d="M3 6V4h7l2 3h9v2" />
    </svg>
  )
}
function MenuIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M4 6h16M4 12h16M4 18h16" />
    </svg>
  )
}

const projects = [
  {
    id: 'atlas',
    name: 'Atlas onboarding',
    summary: 'Watch new participants set up their profiles.'
  },
  { id: 'harbor', name: 'Harbor reading', summary: 'Compare recall after a short reading passage.' }
] as const

type Project = (typeof projects)[number]

function ProjectLinks({
  selected,
  onNavigate
}: {
  selected: Project
  onNavigate: (event: MouseEvent<HTMLAnchorElement>, project: Project) => void
}) {
  const shell = useAppShell()
  if (!shell) throw new Error('Project links need an AppShell.')
  return (
    <div style={{ display: 'grid', gap: '0.375rem' }}>
      {projects.map(project => (
        <NavLink
          key={project.id}
          href={`#${shell.mainId}`}
          active={selected.id === project.id}
          icon={<ProjectIcon />}
          onClick={event => onNavigate(event, project)}
        >
          <SidebarLabel>{project.name}</SidebarLabel>
        </NavLink>
      ))}
    </div>
  )
}

export type AppShellWorkspaceProps = Pick<AppShellProps, 'defaultCollapsed' | 'dir' | 'motion'> & {
  narrow?: boolean
}

export function AppShellWorkspace({ narrow = false, ...props }: AppShellWorkspaceProps) {
  const [project, setProject] = useState<Project>(projects[0])
  const [open, setOpen] = useState(false)
  const main = useRef<HTMLElement>(null)
  const focusAfterClose = useRef(false)

  useEffect(() => {
    if (!open && focusAfterClose.current) {
      focusAfterClose.current = false
      main.current?.focus()
    }
  }, [open])

  function navigate(event: MouseEvent<HTMLAnchorElement>, next: Project) {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey)
      return
    event.preventDefault()
    setProject(next)
    if (open) {
      focusAfterClose.current = true
      setOpen(false)
    } else {
      main.current?.focus()
    }
  }

  return (
    <AppShellPreview
      narrow={narrow}
      title="Research workspace"
    >
      <AppShell
        {...props}
        open={open}
        onOpenChange={setOpen}
      >
        <AppShellSkipLink>Skip to research content</AppShellSkipLink>
        <AppShellHeader
          style={{
            display: 'grid',
            gridTemplateColumns:
              'max(0px, calc(var(--rad-sidebar-collapsed-width, 5rem) - 2 * var(--rad-app-shell-header-padding, var(--rad-spacing-normal, 1rem)))) minmax(0, 1fr)'
          }}
        >
          <SidebarTrigger
            aria-label="Toggle project navigation"
            style={{ justifySelf: 'center' }}
            iconOnly
          >
            <MenuIcon />
          </SidebarTrigger>
          <span style={{ fontWeight: 600 }}>Research workspace</span>
        </AppShellHeader>
        <Sidebar label="Project navigation">
          <ProjectLinks
            selected={project}
            onNavigate={navigate}
          />
          <SidebarContent expandedOnly>
            <Field label="Project note">
              <Input placeholder="Add a reminder" />
            </Field>
          </SidebarContent>
        </Sidebar>
        <AppShellMain
          ref={main}
          aria-label="Research content"
        >
          <h1 style={{ fontSize: '1.5rem', lineHeight: 1.25, margin: '0 0 0.5rem' }}>
            {project.name}
          </h1>
          <p style={{ margin: 0 }}>
            <bdi>{project.summary}</bdi>
          </p>
        </AppShellMain>
      </AppShell>
    </AppShellPreview>
  )
}
