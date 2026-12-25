import { useState } from 'react'
import {
  Button,
  ScrollArea,
  CodeBlock,
  CodeBlockHeader,
  CodeBlockViewport,
  Resizable,
  ResizablePanel,
  ResizableHandle,
  useResizable,
  type ResizableProps,
  type ResizableItem
} from '../../src/index.js'

const shell = { display: 'grid', gap: '1rem', width: 'min(54rem,100%)', minWidth: 0 }
const pane = {
  display: 'grid',
  alignContent: 'start',
  gap: '0.75rem',
  padding: '1rem',
  minWidth: 0
}
const layout = {
  height: '26rem',
  width: '100%',
  minWidth: 0,
  border: '1px solid var(--rad-color-border)',
  borderRadius: '0.5rem',
  overflow: 'hidden'
}
function SizingActions({ panel, label }: { panel: string; label: string }) {
  const group = useResizable()
  if (!group) throw new Error('SizingActions requires Resizable.')
  const value = group.getPanel(panel)
  return (
    <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
      <Button
        controlSize="small"
        variant="outline"
        tone="neutral"
        disabled={group.disabled || value.size <= value.min}
        aria-controls={value.id}
        onClick={() => group.resizeBy(panel, -5)}
      >
        Narrow {label}
      </Button>
      <Button
        controlSize="small"
        variant="outline"
        tone="neutral"
        disabled={group.disabled || value.size >= value.max}
        aria-controls={value.id}
        onClick={() => group.resizeBy(panel, 5)}
      >
        Widen {label}
      </Button>
      <Button
        controlSize="small"
        variant="outline"
        tone="neutral"
        aria-controls={value.id}
        aria-expanded={!value.collapsed}
        disabled={group.disabled || !(value.collapsed ? value.canExpand : value.canCollapse)}
        onClick={() => group.toggle(panel)}
      >
        {value.collapsed ? 'Restore' : 'Collapse'} {label}
      </Button>
    </div>
  )
}
const splitItems: ResizableItem[] = [{ value: 'files', min: 20, max: 80 }, { value: 'preview' }]
const splitPanel = {
  display: 'grid',
  placeItems: 'center',
  padding: '0.5rem',
  overflowWrap: 'anywhere'
} as const
const splitFrame = {
  ...layout,
  height: '9rem',
  maxWidth: '36rem',
  borderRadius: 'var(--rad-dialog-radius, var(--rad-surface-radius))',
  cornerShape: 'var(--rad-dialog-corner-shape, var(--rad-surface-corner-shape, round))',
  background: 'var(--rad-color-surface)'
}

export function SplitPanels(options: Pick<ResizableProps, 'orientation' | 'disabled' | 'dir'>) {
  return (
    <Resizable
      {...options}
      items={splitItems}
      defaultValue={[50, 50]}
      style={splitFrame}
    >
      <ResizablePanel
        value="files"
        style={splitPanel}
      >
        Files
      </ResizablePanel>
      <ResizableHandle
        value="files"
        aria-label="Files"
      />
      <ResizablePanel
        value="preview"
        style={splitPanel}
      >
        Preview
      </ResizablePanel>
    </Resizable>
  )
}
const fileItems: ResizableItem[] = [
  { value: 'files', min: 20, max: 50, collapsible: true },
  { value: 'preview', min: 40, max: 100 }
]
const files = [
  {
    id: 'consent',
    name: 'consent.md',
    source:
      '# Participant consent\n\nExplain the study, expected duration and right to stop.\nRecord consent before starting the reading task.'
  },
  {
    id: 'session',
    name: 'session.json',
    source:
      '{\n  "task": "reading-comprehension",\n  "durationMinutes": 15,\n  "recordAudio": false\n}'
  },
  {
    id: 'questions',
    name: 'questions.txt',
    source:
      'Which passage was easier to follow?\nWhat made the second paragraph clearer?\nWould you change the text spacing?'
  }
]
export function ReviewProjectFiles() {
  const [selected, setSelected] = useState(files[0]!)
  return (
    <section
      aria-label="Project file workspace"
      style={shell}
    >
      <p style={{ margin: 0 }}>
        Choose a project document. Drag the divider or use the buttons to change the file pane.
      </p>
      <Resizable
        items={fileItems}
        defaultValue={[32, 68]}
        style={layout}
      >
        <ResizablePanel value="files">
          <ScrollArea
            aria-label="Project files"
            style={{ height: '100%' }}
          >
            <div style={{ ...pane, minWidth: '12rem' }}>
              <h3 style={{ margin: 0 }}>Project files</h3>
              {files.map(file => (
                <Button
                  key={file.id}
                  controlSize="small"
                  variant={file.id === selected.id ? 'soft' : 'ghost'}
                  tone="neutral"
                  onClick={() => setSelected(file)}
                >
                  {file.name}
                </Button>
              ))}
            </div>
          </ScrollArea>
        </ResizablePanel>
        <ResizableHandle
          value="files"
          aria-label="Project files"
        />
        <ResizablePanel value="preview">
          <ScrollArea
            aria-label="Document preview"
            style={{ height: '100%' }}
          >
            <div style={pane}>
              <SizingActions
                panel="files"
                label="files"
              />
              <h3 style={{ margin: 0 }}>{selected.name}</h3>
              <CodeBlock code={selected.source}>
                <CodeBlockHeader>Document source</CodeBlockHeader>
                <CodeBlockViewport aria-label="Selected document source" />
              </CodeBlock>
            </div>
          </ScrollArea>
        </ResizablePanel>
      </Resizable>
    </section>
  )
}
