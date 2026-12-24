import { createRef } from 'react'
import { Timer, type TimerProps, type TimerState } from '@cognitap/radiant'
const props: TimerProps = {
  label: <strong>Steep the tea</strong>,
  duration: 240,
  startLabel: 'Start',
  pauseLabel: 'Pause',
  seekLabel: 'Elapsed time',
  value: 12.5,
  onValueChange: (value: number) => void value,
  running: true,
  onRunningChange: (running: boolean) => void running,
  parts: { time: { className: 'font-bold' } },
  ref: createRef<HTMLDivElement>(),
  style: { '--rad-audio-player-gap': '1rem' }
}
const state: TimerState = 'complete'
void state
;<Timer {...props} />
// @ts-expect-error The scrubber needs a name.
;<Timer
  label="Tea"
  duration={240}
  startLabel="Start"
  pauseLabel="Pause"
/>
// @ts-expect-error A value has one owner.
const both: TimerProps = { ...props, value: 1, defaultValue: 2 }
void both
