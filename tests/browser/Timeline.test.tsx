import { expect, test } from 'vitest'
import { LocaleProvider, Timeline, TimelineItem } from '../../src/index.js'
import { mount } from './familyHarness.js'

test('a hydrated RTL timeline preserves event semantics and aligns markers and timestamps', async () => {
  const { host } = await mount(
    <LocaleProvider locale="he-IL">
      <Timeline
        aria-label="Shipment"
        className="w-72"
      >
        <TimelineItem
          label="Packed"
          dateTime="2026-05-12"
          time="May 12"
        />
        <TimelineItem
          label="Delivered"
          dateTime="2026-05-13"
          time="May 13, 9:15 AM"
          tone="accent"
          icon="✓"
          active
        />
      </Timeline>
    </LocaleProvider>,
    true
  )
  const list = host.querySelector('ol')!
  expect(list).toHaveAccessibleName('Shipment')
  expect(Array.from(list.children, item => item.tagName)).toEqual(['LI', 'LI'])
  const active = list.querySelector('[aria-current="true"]')!
  expect(active).toBe(list.lastElementChild)
  expect(active.querySelector('time')).toHaveAttribute('datetime', '2026-05-13')
  const marker = active.querySelector('[data-slot="timeline-indicator"]')!
  const label = active.querySelector('[data-slot="timeline-label"]')!
  const firstMarker = list.firstElementChild!.querySelector('[data-slot="timeline-indicator"]')!
  const firstConnector = list.firstElementChild!.querySelector('[data-slot="timeline-connector"]')!
  const firstMarkerBox = firstMarker.getBoundingClientRect()
  const markerBox = marker.getBoundingClientRect()
  const connectorBox = firstConnector.getBoundingClientRect()
  expect(marker).toHaveAttribute('aria-hidden', 'true')
  expect(markerBox.left).toBeGreaterThan(label.getBoundingClientRect().right)
  expect(connectorBox.left + connectorBox.width / 2).toBeCloseTo(
    markerBox.left + markerBox.width / 2
  )
  expect(connectorBox.top).toBeCloseTo(firstMarkerBox.top + firstMarkerBox.height / 2)
  expect(connectorBox.bottom).toBeCloseTo(markerBox.top + markerBox.height / 2)
  expect(Number(getComputedStyle(marker).zIndex)).toBeGreaterThan(0)
  expect(active.querySelector('[data-slot="timeline-connector"]')).not.toBeVisible()
  const [firstTime, activeTime] = Array.from(list.querySelectorAll('time'))
  expect(firstTime!.getBoundingClientRect().right).toBeCloseTo(
    activeTime!.getBoundingClientRect().right
  )
  expect(getComputedStyle(label).textDecorationLine).toBe('none')
})
