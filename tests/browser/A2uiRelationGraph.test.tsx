import { act } from 'react'
import { expect, test } from 'vitest'
import { page } from 'vitest/browser'
import {
  A2UI_PROTOCOL_VERSION,
  A2uiSurface,
  RADIANT_A2UI_EXTENSION_CATALOG_ID,
  validateA2uiAccessibility,
  type A2uiMessage,
  type A2uiSurfaceLabels,
  type CatalogDiagnostic
} from '../../src/a2ui/index.js'
import {
  RELATION_GRAPH_SURFACE_ID,
  relationGraphFixtureMessages
} from '../../src/a2ui/relationGraphFixtures.js'
import { mount } from './familyHarness.js'
import { RELATION_GRAPH_LIMITS } from '../../src/a2ui/catalogGenerator.js'

const graph = (props: Record<string, unknown>): A2uiMessage[] => [
  {
    version: A2UI_PROTOCOL_VERSION,
    createSurface: {
      surfaceId: RELATION_GRAPH_SURFACE_ID,
      catalogId: RADIANT_A2UI_EXTENSION_CATALOG_ID,
      components: [{ id: 'root', component: 'RelationGraph', ...props }]
    }
  }
]

async function render(messages: readonly A2uiMessage[], labels?: A2uiSurfaceLabels) {
  const diagnostics: CatalogDiagnostic[] = []
  const view = await mount(
    <A2uiSurface
      surfaceId={RELATION_GRAPH_SURFACE_ID}
      messages={messages}
      labels={labels}
      onDiagnostic={d => diagnostics.push(d)}
    />
  )
  return { ...view, diagnostics }
}

test('the fixture announces connections in the host labels', async () => {
  const { diagnostics } = await render(relationGraphFixtureMessages, {
    relationOutgoing: 'to {node}',
    relationIncoming: (node, label) => `from ${node}${label ? ` via ${label}` : ''}`
  })
  await expect.element(page.getByRole('group', { name: 'Release pipeline' })).toBeInTheDocument()
  await expect
    .element(page.getByRole('listitem', { name: 'Test' }))
    .toHaveAccessibleDescription('from Build via artifacts. to Deploy: passed. to Build: retry')
  await expect
    .element(page.getByRole('listitem', { name: 'Review' }))
    .toHaveAccessibleDescription('from Build. to Deploy. Optional')
  expect(diagnostics.filter(d => d.component === 'RelationGraph')).toEqual([])
})

test('without host labels connections use arrow symbols and report defaulted', async () => {
  const { diagnostics } = await render(relationGraphFixtureMessages)
  await expect
    .element(page.getByRole('listitem', { name: 'Deploy' }))
    .toHaveAccessibleDescription('← Test: passed. ← Review')
  expect(
    diagnostics.filter(d => d.component === 'RelationGraph').map(({ kind, prop }) => [kind, prop])
  ).toEqual([['defaulted', 'edges']])
})

test('invalid nodes and edges are dropped with one coerced report per prop', async () => {
  const { host, diagnostics } = await render(
    graph({
      label: 'Graph',
      layout: 'spiral',
      nodes: [
        { id: 'a', label: 'A', series: 12, emphasis: 'loud' },
        { id: 'a', label: 'Again' },
        { id: ' ', label: 'Blank' },
        { id: 'b', label: 'B' }
      ],
      edges: [
        { from: 'a', to: 'b', label: ' ' },
        { from: 'a', to: 'missing' }
      ]
    }),
    { relationOutgoing: 'to {node}', relationIncoming: 'from {node}' }
  )
  const nodes = Array.from(host.querySelectorAll<HTMLElement>('[data-slot~="relation-graph-node"]'))
  expect(nodes.map(node => node.getAttribute('aria-label'))).toEqual(['A', 'B'])
  // The catalog coerces enums and series before the adapter drops nodes and edges.
  expect(nodes[0]!.dataset.series).toBe('8')
  expect(host.querySelector('[data-slot~="relation-graph"]')!.getAttribute('data-layout')).toBe(
    'tree'
  )
  expect(
    diagnostics
      .filter(d => d.component === 'RelationGraph' && (d.prop === 'nodes' || d.prop === 'edges'))
      .map(({ kind, prop, received, used }) => ({ kind, prop, received, used }))
  ).toEqual([
    { kind: 'coerced', prop: 'nodes', received: 4, used: 2 },
    { kind: 'coerced', prop: 'edges', received: 2, used: 1 }
  ])
})

test('without nodes it reports a fallback and renders nothing', async () => {
  const { host, diagnostics } = await render(
    graph({ label: 'Graph', layout: 'tree', nodes: [{ id: 'a', label: ' ' }] })
  )
  expect(host.querySelector('[data-slot~="relation-graph"]')).toBeNull()
  expect(
    diagnostics.some(
      d => d.component === 'RelationGraph' && d.kind === 'fallback' && d.prop === 'nodes'
    )
  ).toBe(true)
})

test.each([
  ['just below both limits', 63, 127, false],
  ['at both limits', 64, 128, false],
  ['over the node limit', 65, 128, true],
  ['over the edge limit', 64, 129, true]
] as const)('uses the diagram or summary %s', async (_case, nodeCount, edgeCount, summary) => {
  const nodes = Array.from({ length: nodeCount }, (_, i) => ({
    id: String(i),
    label: `Task ${i + 1}`
  }))
  const edges = Array.from({ length: edgeCount }, (_, i) => ({
    from: String(i % nodeCount),
    to: String((i + 1 + Math.floor(i / nodeCount)) % nodeCount)
  }))
  const { host, diagnostics } = await render(
    graph({ label: 'Tasks', layout: 'layered', nodes, edges }),
    {
      relationGraphSummary: (n, e) => `Diagram omitted: ${n} tasks, ${e} links.`,
      relationOutgoing: 'to {node}',
      relationIncoming: 'from {node}'
    }
  )
  expect(host.querySelectorAll('[data-slot~="relation-graph-node"]')).toHaveLength(
    summary ? 0 : nodeCount
  )
  if (summary) {
    await expect.element(page.getByRole('figure', { name: 'Tasks' })).toBeVisible()
    expect(host.querySelector('figure p')?.textContent).toBe(
      `Diagram omitted: ${nodeCount} tasks, ${edgeCount} links.`
    )
    expect(Array.from(host.querySelectorAll('figure li'), li => li.textContent)).toEqual(
      nodes.slice(0, 5).map(node => node.label)
    )
    expect(diagnostics.filter(d => d.component === 'RelationGraph')).toMatchObject([
      {
        kind: 'fallback',
        prop: nodeCount > RELATION_GRAPH_LIMITS.nodes ? 'nodes' : 'edges',
        received: { nodes: nodeCount, edges: edgeCount }
      }
    ])
  } else {
    expect(host.querySelector('figure')).toBeNull()
    expect(diagnostics.filter(d => d.component === 'RelationGraph')).toEqual([])
  }
})

test('a summary abbreviates generated names and derives a caption when the label is blank', async () => {
  const fullName = '🌱'.repeat(90)
  const nodes = Array.from({ length: 65 }, (_, i) => ({
    id: String(i),
    label: i ? 'Seed' : fullName
  }))
  const view = await render(graph({ label: ' ', nodes, layout: 'tree' }))
  const abbreviated = '🌱'.repeat(80) + '…'
  await expect
    .element(page.getByRole('figure', { name: abbreviated + ', Seed, Seed' }))
    .toBeVisible()
  expect(view.host.querySelector('li')?.textContent).toBe(abbreviated)
  await view.render(
    <A2uiSurface
      surfaceId={RELATION_GRAPH_SURFACE_ID}
      messages={graph({ label: fullName, nodes, layout: 'tree' })}
    />
  )
  await expect.element(page.getByRole('figure', { name: abbreviated })).toBeVisible()
})

test('focus follows a graph moved after a streamed summary becomes a diagram', async () => {
  const surfaceId = RELATION_GRAPH_SURFACE_ID
  const chart = (length: number) => ({
    id: 'chart',
    component: 'RelationGraph',
    label: 'Queue',
    layout: 'tree',
    nodes: Array.from({ length }, (_, i) => ({ id: String(i), label: `Build ${i + 1}` }))
  })
  const messages: A2uiMessage[] = [
    {
      version: A2UI_PROTOCOL_VERSION,
      createSurface: {
        surfaceId,
        catalogId: RADIANT_A2UI_EXTENSION_CATALOG_ID,
        components: [
          { id: 'root', component: 'Column', children: ['left', 'right', 'other'] },
          { id: 'left', component: 'Column', children: ['chart'] },
          { id: 'right', component: 'Column', children: [] },
          { id: 'other', component: 'TextField', label: 'Notes', value: '' },
          chart(65)
        ]
      }
    }
  ]
  const surface = () => (
    <A2uiSurface
      surfaceId={surfaceId}
      messages={[...messages]}
    />
  )
  const view = await mount(surface())
  await expect.element(page.getByRole('figure', { name: 'Queue' })).toBeVisible()
  const update = async (components: Record<string, unknown>[]) => {
    messages.push({ version: A2UI_PROTOCOL_VERSION, updateComponents: { surfaceId, components } })
    await view.render(surface())
  }
  await update([chart(2)])
  const second = () => view.host.querySelector<HTMLElement>('[aria-label="Build 2"]')!
  const original = second()
  await act(async () => original.focus())
  expect(document.activeElement).toBe(original)
  await update([
    { id: 'left', component: 'Column', children: [] },
    { id: 'right', component: 'Column', children: ['chart'] }
  ])
  expect(second()).not.toBe(original)
  expect(document.activeElement).toBe(second())
})

test('the RelationGraph label rule accepts a bound label and flags a missing one', () => {
  const rules = (label: unknown) =>
    validateA2uiAccessibility(
      graph({ label, layout: 'tree', nodes: [{ id: 'a', label: 'A' }] })
    ).errors.map(error => error.rule)
  expect(rules({ path: '/title' })).not.toContain('relation-graph-label')
  expect(rules('Graph')).not.toContain('relation-graph-label')
  expect(rules(' ')).toContain('relation-graph-label')
})
