import type { Meta, StoryObj } from '@storybook/react-vite'
import { Timeline, TimelineItem } from './Timeline.js'

const meta = {
  title: 'Components/Timeline',
  component: Timeline,
  args: { dir: 'ltr' },
  argTypes: {
    dir: { control: 'inline-radio', options: ['ltr', 'rtl'] }
  },
  parameters: { controls: { include: ['dir'] } }
} satisfies Meta<typeof Timeline>

export default meta

export const Default: StoryObj<typeof meta> = {
  render: ({ dir }) => (
    <Timeline
      aria-label="Shipment activity"
      dir={dir}
      className="w-full max-w-md"
    >
      <TimelineItem
        label="Order packed"
        dateTime="2026-05-12T09:15:00"
        time="9:15 AM"
      >
        Ready for collection.
      </TimelineItem>
      <TimelineItem
        label="Parcel collected"
        dateTime="2026-05-12T10:40:00"
        time="10:40 AM"
      >
        Picked up by the carrier.
      </TimelineItem>
      <TimelineItem
        label="Out for delivery"
        dateTime="2026-05-12T12:10:00"
        time="12:10 PM"
        tone="accent"
        active
      >
        Expected by 5 PM.
      </TimelineItem>
    </Timeline>
  )
}
