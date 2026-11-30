import type { Meta, StoryObj } from '@storybook/react-vite'
import { Card, CardDescription, CardTitle } from '../Card/Card.js'
import { Split, SplitMain, SplitSecondary, type SplitProps } from './Split.js'

type SplitStoryArgs = Pick<SplitProps, 'ratio' | 'gap'> & { secondaryFirst?: boolean }

const panelStyle = {
  height: '100%',
  borderRadius:
    'var(--rad-card-radius, max(var(--rad-surface-radius), min(var(--rad-control-radius), calc(var(--rad-control-medium-height) / 2))))'
}

const meta = {
  title: 'Components/Split',
  component: Split,
  args: { ratio: 'main', gap: 'normal', secondaryFirst: false },
  argTypes: {
    ratio: { control: 'inline-radio', options: ['balanced', 'main'] },
    gap: { control: 'inline-radio', options: ['tight', 'normal', 'airy'] },
    secondaryFirst: { name: 'Secondary first', control: 'boolean' }
  },
  parameters: { controls: { include: ['ratio', 'gap', 'secondaryFirst'] } }
} satisfies Meta<SplitStoryArgs>

export default meta
type Story = StoryObj<SplitStoryArgs>

const main = (
  <SplitMain key="itinerary">
    <Card
      padding="tight"
      style={panelStyle}
    >
      <CardTitle>Itinerary</CardTitle>
      <CardDescription>Ride from the station to the lake.</CardDescription>
    </Card>
  </SplitMain>
)
const secondary = (
  <SplitSecondary key="summary">
    <Card
      padding="tight"
      style={panelStyle}
    >
      <CardTitle>Summary</CardTitle>
      <CardDescription>Three days, 140 km.</CardDescription>
    </Card>
  </SplitSecondary>
)

export const Default: Story = {
  render: ({ ratio, gap, secondaryFirst }) => (
    <Split
      ratio={ratio}
      gap={gap}
      style={{ width: 'min(45rem, calc(100vw - 2rem))', maxWidth: '100%' }}
    >
      {secondaryFirst ? [secondary, main] : [main, secondary]}
    </Split>
  )
}
