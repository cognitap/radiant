import type { Meta, StoryObj } from '@storybook/react-vite'
import { useId, useState } from 'react'
import {
  RegionStage,
  RegionStageControls,
  RegionStagePin,
  RegionStageRegion,
  RegionStageViewport
} from './RegionStage.js'

const meta = {
  title: 'Components/RegionStage',
  component: RegionStage,
  parameters: { controls: { disable: true } }
} satisfies Meta<typeof RegionStage>

export default meta

const rooms = [
  { value: 'lobby', label: 'Lobby', rect: { x: 12, y: 12, width: 174, height: 82 }, x: 99, y: 53 },
  {
    value: 'kitchen',
    label: 'Kitchen',
    rect: { x: 12, y: 106, width: 174, height: 82 },
    x: 99,
    y: 147
  },
  {
    value: 'studio',
    label: 'Studio',
    rect: { x: 198, y: 12, width: 150, height: 176 },
    x: 273,
    y: 85
  }
]

function PickRoom({ label }: { label: string }) {
  const [room, setRoom] = useState<string | null>('kitchen')
  const keys = useId()
  return (
    <div style={{ width: 'min(30rem, calc(100vw - 2rem))', maxWidth: '100%', minWidth: 0 }}>
      <RegionStage
        aria-label={label}
        aria-describedby={keys}
        value={room}
        onValueChange={setRoom}
      >
        <RegionStageControls
          zoomInLabel="Zoom in"
          zoomOutLabel="Zoom out"
          zoomResetLabel="Reset view"
        />
        <RegionStageViewport
          viewBox="0 0 360 200"
          overlay={
            <>
              {rooms.map(item => (
                <text
                  key={item.value}
                  aria-hidden
                  textAnchor="middle"
                  dominantBaseline="central"
                  fontSize={18}
                  x={item.x}
                  y={item.y}
                  fill={room === item.value ? 'var(--rad-color-accent-foreground)' : 'currentColor'}
                >
                  {item.label}
                </text>
              ))}
              <RegionStagePin
                x={322}
                y={150}
                aria-label="Fire exit"
              >
                <p style={{ margin: 0 }}>Exit to the north stairwell.</p>
              </RegionStagePin>
            </>
          }
        >
          {rooms.map(item => (
            <RegionStageRegion
              key={item.value}
              value={item.value}
              aria-label={item.label}
              rect={item.rect}
            />
          ))}
        </RegionStageViewport>
      </RegionStage>
      <p
        id={keys}
        style={{ margin: '0.5rem 0 0', fontSize: '0.8125rem' }}
      >
        Arrow keys move between rooms and pins. Enter selects. Use + or − to zoom, 0 to reset, and
        Shift with an arrow key to pan.
      </p>
    </div>
  )
}

export const Default: StoryObj<typeof meta> = {
  args: { 'aria-label': 'Office floor plan' },
  render: args => <PickRoom label={args['aria-label'] ?? 'Office floor plan'} />
}
