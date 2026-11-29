import { act } from 'react'
import { expect, test, vi } from 'vitest'
import { Calendar, defineTheme, LocaleProvider, ThemeScope } from '../../src/index.js'
import { mount, click, key } from './familyHarness.js'

const day = (host: ParentNode, date: string) =>
  host.querySelector<HTMLButtonElement>('[data-date="' + date + '"]')!
const focused = () => document.activeElement?.getAttribute('data-date')

test('the panel follows the navigation corners and a range connects within each week', async () => {
  const { host } = await mount(
    <ThemeScope
      theme={defineTheme({
        id: 'calendar-corners',
        name: 'Calendar corners',
        tokens: { control: { radius: '9999px', cornerShape: 'superellipse(1.5)' } }
      })}
    >
      <Calendar
        aria-label="Study dates"
        locale="en-US"
        type="range"
        today="2028-03-06"
        defaultValue={{ start: '2028-03-08', end: '2028-03-13' }}
      />
    </ThemeScope>
  )
  const panel = host.querySelector('[data-slot~="calendar"]')!
  const previous = panel.querySelector<HTMLButtonElement>('[data-slot~="calendar-previous"]')!
  const panelStyle = getComputedStyle(panel)
  const inset = previous.getBoundingClientRect().left - panel.getBoundingClientRect().left
  expect(parseFloat(panelStyle.borderTopLeftRadius)).toBeCloseTo(previous.offsetHeight / 2 + inset)
  expect(panelStyle.getPropertyValue('corner-top-left-shape')).toBe('superellipse(1.5)')
  expect(previous.querySelector('svg[aria-hidden="true"][viewBox="-32 0 320 512"]')).not.toBeNull()
  expect(
    panel.querySelector(
      '[data-slot~="calendar-next"] svg[aria-hidden="true"][viewBox="32 0 320 512"]'
    )
  ).not.toBeNull()

  const fill = (date: string) =>
    day(host, date).parentElement!.querySelector('[aria-hidden="true"]')!
  expect(fill('2028-03-09').getBoundingClientRect().right).toBeCloseTo(
    fill('2028-03-10').getBoundingClientRect().left
  )
  expect(getComputedStyle(fill('2028-03-11')).borderTopRightRadius).toBe('20px')
  expect(getComputedStyle(fill('2028-03-12')).borderTopLeftRadius).toBe('20px')
})

test('keyboard focus follows weeks, leap months and year boundaries without changing selection', async () => {
  const { host } = await mount(
    <Calendar
      aria-label="Day"
      locale="en-GB"
      defaultValue="2024-01-31"
    />,
    true
  )
  day(host, '2024-01-31').focus()
  await key('{PageDown}')
  expect(focused()).toBe('2024-02-29')
  await key('{Home}')
  expect(focused()).toBe('2024-02-26')
  await key('{End}')
  expect(focused()).toBe('2024-03-03')
  await key('{ArrowDown}{ArrowLeft}{ArrowUp}{ArrowRight}')
  expect(focused()).toBe('2024-03-03')
  await key('{PageUp}{Enter}')
  expect(focused()).toBe('2024-02-03')
  expect(day(host, '2024-02-03').parentElement?.getAttribute('aria-selected')).toBe('true')
  expect(host.querySelectorAll('tbody [tabindex="0"]')).toHaveLength(1)
})

test('range selection can run backwards and starts again beyond a disabled day', async () => {
  const { host } = await mount(
    <Calendar
      aria-label="Stay"
      type="range"
      today="2026-11-10"
      min="2026-11-03"
      max="2026-11-28"
      isDateDisabled={date => date === '2026-11-15'}
    />
  )
  const selected = () =>
    [...host.querySelectorAll('[aria-selected="true"] button')].map(el =>
      el.getAttribute('data-date')
    )
  await click(day(host, '2026-11-12'))
  await click(day(host, '2026-11-10'))
  expect(selected()).toEqual(['2026-11-10', '2026-11-11', '2026-11-12'])
  await click(day(host, '2026-11-13'))
  await click(day(host, '2026-11-17'))
  expect(selected()).toEqual(['2026-11-17'])
  await key('{ArrowLeft}{ArrowLeft}{Enter}')
  expect(focused()).toBe('2026-11-15')
  expect(day(host, '2026-11-29').disabled).toBe(true)
  expect(selected()).toEqual(['2026-11-17'])
  expect(
    host.querySelectorAll(
      '[data-slot~="calendar-previous"]:disabled, [data-slot~="calendar-next"]:disabled'
    )
  ).toHaveLength(2)
})

test('controlled selections remain owned by the caller and RTL arrows use the host direction', async () => {
  const request = vi.fn()
  const { host } = await mount(
    <LocaleProvider locale="ar-EG">
      <Calendar
        aria-label="Day"
        locale="en-GB"
        value="2026-11-18"
        onValueChange={request}
      />
    </LocaleProvider>,
    true
  )
  expect(host.querySelector('th')?.abbr).toBe('Monday')
  day(host, '2026-11-18').focus()
  await key('{ArrowLeft}{Enter}')
  expect(focused()).toBe('2026-11-19')
  expect(request).toHaveBeenCalledWith('2026-11-19')
  expect(day(host, '2026-11-18').parentElement?.getAttribute('aria-selected')).toBe('true')
})

test('the initial focus date opens a month without selecting or moving focus and respects booking bounds', async () => {
  const change = vi.fn()
  const tree = (date: string) => (
    <Calendar
      aria-label="Appointment"
      today="2026-11-18"
      min="2026-12-02"
      max="2027-01-15"
      defaultFocusedDate={date}
      onValueChange={change}
    />
  )
  const { host, render } = await mount(tree('2027-02-01'), true)
  const target = day(host, '2027-01-15')
  expect(target.tabIndex).toBe(0)
  expect(document.activeElement).not.toBe(target)
  expect(host.querySelector('[aria-selected="true"], [aria-current="date"]')).toBeNull()
  expect(change).not.toHaveBeenCalled()
  await render(tree('2026-12-02'))
  expect(target.isConnected).toBe(true)
  await act(() => target.focus())
  await key('{ArrowLeft}{Enter}')
  expect(change).toHaveBeenCalledWith('2027-01-14')
})
