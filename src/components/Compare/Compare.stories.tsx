import { useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { Button } from '../Button/Button.js'
import { CardTitle } from '../Card/Card.js'
import {
  Compare,
  CompareItem,
  CompareItemBody,
  CompareItemFooter,
  CompareItemHeader,
  type CompareProps
} from './Compare.js'

type CompareStoryArgs = Pick<CompareProps, 'gap'> & { planCount: 2 | 3 | 4 }

const controls = ['Plans', 'Gap']
const meta = {
  title: 'Components/Compare',
  component: Compare,
  args: { planCount: 3, gap: 'normal' },
  argTypes: {
    planCount: { name: 'Plans', control: 'inline-radio', options: [2, 3, 4] },
    gap: { name: 'Gap', control: 'inline-radio', options: ['tight', 'normal', 'airy'] }
  },
  parameters: { controls: { include: controls }, docs: { controls: { include: controls } } }
} satisfies Meta<CompareStoryArgs>

export default meta
type Story = StoryObj<CompareStoryArgs>

const plans = [
  { name: 'Basic', price: 'Free', detail: 'One learner.' },
  { name: 'Plus', price: '€8 a month', detail: 'Offline lessons and weekly progress reports.' },
  { name: 'Team', price: '€40 a month', detail: 'Up to ten learners.' },
  { name: 'School', price: 'Ask us', detail: 'Manage multiple classes.' }
]
const panelStyle = {
  background: 'var(--rad-card-background, var(--rad-color-surface))',
  border:
    'var(--rad-surface-border-width, 1px) var(--rad-surface-border-style, solid) var(--rad-card-border-color, var(--rad-color-border))',
  borderRadius: 'var(--rad-card-radius, var(--rad-surface-radius, 0.75rem))',
  cornerShape: 'var(--rad-card-corner-shape, var(--rad-surface-corner-shape, round))',
  padding: 'var(--rad-spacing-normal, 1rem)'
}

export const Default: Story = {
  render: function ComparePlans({ gap, planCount }) {
    const [selected, setSelected] = useState<string>()
    const visiblePlans = plans.slice(0, planCount)
    const selection = visiblePlans.find(plan => plan.name === selected)
    return (
      <div
        style={{
          display: 'grid',
          gap: 'var(--rad-spacing-tight, 0.5rem)',
          width: 'min(54rem, calc(100vw - 2rem))',
          maxWidth: '100%'
        }}
      >
        <Compare
          aria-label="Learning plans"
          gap={gap}
        >
          {visiblePlans.map(plan => (
            <CompareItem
              key={plan.name}
              style={panelStyle}
            >
              <CompareItemHeader>
                <CardTitle>{plan.name}</CardTitle>
                <div>{plan.price}</div>
              </CompareItemHeader>
              <CompareItemBody>{plan.detail}</CompareItemBody>
              <CompareItemFooter>
                <Button
                  variant="outline"
                  tone="neutral"
                  controlSize="small"
                  onClick={() => setSelected(plan.name)}
                >
                  Choose {plan.name}
                </Button>
              </CompareItemFooter>
            </CompareItem>
          ))}
        </Compare>
        <output style={{ minHeight: '1.5em' }}>{selection && `${selection.name} selected.`}</output>
      </div>
    )
  }
}
