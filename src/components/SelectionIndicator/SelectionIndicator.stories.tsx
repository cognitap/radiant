import { useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { SelectionIndicator, type SelectionIndicatorProps } from '../../index.js'
import { MotionProvider } from '../../motion/react.js'

const meta = {
  title: 'Components/SelectionIndicator',
  component: SelectionIndicator,
  args: { stretch: false, motion: 'inherit' },
  argTypes: { motion: { control: 'inline-radio', options: ['inherit', 'off'] } },
  parameters: { controls: { include: ['stretch', 'motion'] } }
} satisfies Meta<typeof SelectionIndicator>

export default meta
type Story = StoryObj<typeof meta>

const choice =
  'cursor-pointer rounded-[var(--rad-control-radius,0.5rem)] border-0 bg-transparent px-3 py-1.5 text-inherit focus-visible:outline-2 focus-visible:outline-offset-2'

function Range(props: SelectionIndicatorProps) {
  const [value, setValue] = useState('Week')
  return (
    <div className="relative isolate flex flex-wrap gap-1">
      <SelectionIndicator {...props} />
      {['Day', 'Week', 'Month', 'Year'].map(item => (
        <button
          key={item}
          type="button"
          aria-pressed={value === item}
          onClick={() => setValue(item)}
          className={choice}
        >
          {item}
        </button>
      ))}
    </div>
  )
}

export const Default: Story = {
  render: args => (
    <MotionProvider>
      <Range {...args} />
    </MotionProvider>
  )
}

const words =
  'Pick any word in this sentence and watch a tile follow it across each line break'.split(' ')

function Sentence(props: SelectionIndicatorProps) {
  const [chosen, setChosen] = useState(2)
  return (
    <p className="relative isolate m-0 max-w-64 leading-loose">
      <SelectionIndicator
        {...props}
        style={{
          '--rad-selection-indicator-outset-inline': '0.125rem',
          '--rad-selection-indicator-radius': '0.375rem'
        }}
      />
      {words.map((word, index) => (
        <span key={word}>
          <button
            type="button"
            aria-pressed={chosen === index}
            onClick={() => setChosen(index)}
            className="inline-block cursor-pointer rounded-[0.375rem] border-0 bg-transparent p-0 text-inherit [font:inherit] focus-visible:outline-2"
          >
            {word}
          </button>{' '}
        </span>
      ))}
    </p>
  )
}

export const RunningText: Story = {
  args: { stretch: true },
  render: args => (
    <MotionProvider>
      <Sentence {...args} />
    </MotionProvider>
  )
}
