import { useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { Button } from '../Button/Button.js'
import { NumberFormatter } from './NumberFormatter.js'

type InvoiceArgs = {
  value: number
  currency: string
}

const controls = ['Value', 'Currency']

const meta = {
  title: 'Components/NumberFormatter',
  component: NumberFormatter,
  args: { value: 1299.95, currency: 'EUR' },
  argTypes: {
    value: { name: 'Value', control: 'number' },
    currency: { name: 'Currency', control: 'select', options: ['EUR', 'USD', 'JPY'] }
  },
  parameters: { controls: { include: controls }, docs: { controls: { include: controls } } }
} satisfies Meta<InvoiceArgs>

export default meta

export const Default: StoryObj<InvoiceArgs> = {
  render: function InvoiceTotal({ value, currency = 'EUR' }) {
    const [german, setGerman] = useState(false)

    return (
      <div className="grid min-w-0 justify-items-start gap-3">
        <p className="m-0 min-w-0 break-words">
          Invoice total{' '}
          <output>
            <NumberFormatter
              value={value}
              locale={german ? 'de-DE' : 'en-US'}
              options={{ style: 'currency', currency }}
            />
          </output>
        </p>
        <Button
          variant="outline"
          onClick={() => setGerman(current => !current)}
        >
          {german ? 'Use US formatting' : 'Use German formatting'}
        </Button>
      </div>
    )
  }
}
