import { useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { Button } from '../Button/Button.js'
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from './Accordion.js'

const sections = (
  <>
    <AccordionItem value="shipping">
      <AccordionTrigger>Shipping</AccordionTrigger>
      <AccordionContent>Standard delivery in two days.</AccordionContent>
    </AccordionItem>
    <AccordionItem value="returns">
      <AccordionTrigger>Returns</AccordionTrigger>
      <AccordionContent>Return your order within 30 days.</AccordionContent>
    </AccordionItem>
  </>
)

function ControlledSections() {
  const [value, setValue] = useState<string | null>('shipping')
  return (
    <div style={{ display: 'grid', gap: 'var(--rad-spacing-normal)', justifyItems: 'start' }}>
      <Button
        variant="outline"
        tone="neutral"
        onClick={() => setValue(null)}
      >
        Close all
      </Button>
      <Accordion
        value={value}
        onValueChange={setValue}
      >
        {sections}
      </Accordion>
    </div>
  )
}

const meta = {
  title: 'Components/Accordion',
  component: Accordion,
  parameters: { controls: { disable: true } },
  decorators: [
    Story => (
      <div style={{ width: 'min(26rem, calc(100vw - 2rem))', maxWidth: '100%' }}>
        <Story />
      </div>
    )
  ]
} satisfies Meta<typeof Accordion>

export default meta
type Story = StoryObj

export const Default: Story = {
  render: () => <Accordion defaultValue="shipping">{sections}</Accordion>
}

export const Controlled: Story = { render: () => <ControlledSections /> }

export const Multiple: Story = {
  render: () => (
    <Accordion
      type="multiple"
      defaultValue={['shipping', 'returns']}
    >
      {sections}
    </Accordion>
  )
}
