import type { Meta, StoryObj } from '@storybook/react-vite'
import { RelationGraph, type RelationGraphProps } from './RelationGraph.js'

const releaseCycle = {
  'aria-label': 'Release cycle',
  layout: 'circular',
  type: 'single',
  defaultValue: 'plan',
  nodes: [
    { id: 'plan', label: 'Plan' },
    { id: 'design', label: 'Design' },
    { id: 'build', label: 'Build' },
    { id: 'test', label: 'Test' },
    { id: 'ship', label: 'Ship' },
    { id: 'measure', label: 'Measure' }
  ],
  edges: [
    { from: 'plan', to: 'design' },
    { from: 'design', to: 'build' },
    { from: 'build', to: 'test' },
    { from: 'test', to: 'ship', label: 'approval' },
    { from: 'ship', to: 'measure' },
    { from: 'measure', to: 'plan', label: 'feedback' }
  ]
} satisfies RelationGraphProps

const meta = {
  title: 'Components/RelationGraph',
  component: RelationGraph,
  args: releaseCycle,
  argTypes: {
    layout: { control: 'select', options: ['tree', 'layered', 'circular'] }
  },
  parameters: { controls: { include: ['layout'] } }
} satisfies Meta<typeof RelationGraph>

export default meta

export const Default: StoryObj<typeof meta> = {
  render: ({ layout }) => (
    <div style={{ width: 'min(36rem, calc(100vw - 2rem))', maxWidth: '100%', minWidth: 0 }}>
      <RelationGraph
        {...releaseCycle}
        layout={layout}
      />
    </div>
  )
}
