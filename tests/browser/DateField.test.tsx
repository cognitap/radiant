import { act, createRef } from 'react'
import { expect, test, vi } from 'vitest'
import { userEvent } from 'vitest/browser'
import { DateField, Field, LocaleProvider } from '../../src/index.js'
import { click, key, mount, pause } from './familyHarness.js'

test('date segments have matching rounded boxes with no visible punctuation', async () => {
  const { host } = await mount(
    <DateField
      aria-label="Invoice date"
      locale="fr-FR"
      defaultValue="2028-02-29"
    />
  )
  const group = host.querySelector('[data-slot~="date-field"]')!
  const segments = Array.from(group.querySelectorAll<HTMLInputElement>('[data-segment]'))
  expect(group.textContent).toBe('')
  expect(segments.map(input => input.dataset.segment)).toEqual(['day', 'month', 'year'])

  const inactive = getComputedStyle(segments[0]).backgroundColor
  const radius = getComputedStyle(segments[0]).borderTopLeftRadius
  expect(inactive).not.toBe('rgba(0, 0, 0, 0)')
  expect(parseFloat(radius)).toBeGreaterThan(0)
  for (const segment of segments) {
    const style = getComputedStyle(segment)
    expect(style.backgroundColor).toBe(inactive)
    expect(style.borderRadius).toBe(radius)
  }

  await click(segments[1])
  expect(document.activeElement).toBe(segments[1])
  expect(getComputedStyle(segments[1]).backgroundColor).not.toBe(inactive)
})

test('Hungarian segments use visual arrow navigation and step the active date unit', async () => {
  const { host } = await mount(
    <form>
      <LocaleProvider locale="hu-HU">
        <Field label="Számla dátuma">
          <DateField
            name="invoiceDate"
            defaultValue="2028-01-31"
          />
        </Field>
      </LocaleProvider>
    </form>
  )
  const form = host.querySelector('form')!
  const [year, month, day] = form.querySelectorAll<HTMLInputElement>('[data-segment]')
  expect([year.dataset.segment, month.dataset.segment, day.dataset.segment]).toEqual([
    'year',
    'month',
    'day'
  ])

  await click(host.querySelector('label')!)
  expect(document.activeElement).toBe(year)
  await key('{End}{ArrowRight}{ArrowUp}')
  expect(document.activeElement).toBe(month)
  expect(new FormData(form).get('invoiceDate')).toBe('2028-02-29')
  expect([month.selectionStart, month.selectionEnd]).toEqual([0, 2])
  await key('{End}{ArrowRight}{ArrowUp}')
  expect(document.activeElement).toBe(day)
  expect(new FormData(form).get('invoiceDate')).toBe('2028-03-01')
  await key('{ArrowDown}{Home}{ArrowLeft}{Home}{ArrowLeft}{ArrowDown}')
  expect(document.activeElement).toBe(year)
  expect(new FormData(form).get('invoiceDate')).toBe('2027-02-28')
})

test('arrows edit a mistyped digit and cross segments from the adjoining caret edge', async () => {
  const { host } = await mount(
    <form>
      <DateField
        aria-label="Invoice date"
        name="date"
        locale="en-US"
      />
    </form>
  )
  const form = host.querySelector('form')!
  const [month, day, year] = form.querySelectorAll<HTMLInputElement>('[data-segment]')
  await click(month)
  await key('{ArrowRight}')
  expect(document.activeElement).toBe(day)
  await key('{ArrowLeft}02282016')
  expect(document.activeElement).toBe(year)
  await key('{ArrowLeft}{ArrowLeft}')
  expect(document.activeElement).toBe(year)
  expect(year.selectionStart).toBe(2)
  await key('{Delete}2')
  expect(year).toHaveValue('2026')
  expect(new FormData(form).get('date')).toBe('2026-02-28')
  await key('{Home}{ArrowLeft}')
  expect(document.activeElement).toBe(day)
  expect(day.selectionStart).toBe(2)
  await key('{ArrowRight}')
  expect(document.activeElement).toBe(year)
  expect([year.selectionStart, year.selectionEnd]).toEqual([0, 0])
  await key('{ArrowRight}')
  expect(year.selectionStart).toBe(1)
})

test('arrow edits can start an incomplete date and never submit an unavailable date', async () => {
  const { host } = await mount(
    <form>
      <DateField
        aria-label="Invoice date"
        name="date"
        locale="en-US"
        isDateDisabled={date => date === '2028-01-02'}
      />
    </form>
  )
  const form = host.querySelector('form')!
  const [month, day, year] = form.querySelectorAll<HTMLInputElement>('[data-segment]')
  await click(month)
  await key('{ArrowUp}')
  expect(month).toHaveValue('01')
  expect(day).toHaveValue('')
  expect(form.checkValidity()).toBe(false)
  await key('{End}{ArrowRight}01')
  expect(document.activeElement).toBe(year)
  await key('2028{Home}{ArrowLeft}{ArrowUp}')
  expect(day).toHaveValue('02')
  expect(form.checkValidity()).toBe(false)
  expect(new FormData(form).get('date')).toBe('')
  await key('{ArrowUp}')
  expect(new FormData(form).get('date')).toBe('2028-01-03')
})

test('localized keyboard entry uses Field relationships, date constraints and native form reset', async () => {
  const first = createRef<HTMLInputElement>()
  const change = vi.fn()
  const { host } = await mount(
    <>
      <form id="invoice-form" />
      <LocaleProvider locale="fr-FR">
        <Field
          label="Facturation"
          description="Jour, mois et année"
          required
        >
          <DateField
            ref={first}
            form="invoice-form"
            name="invoiceDate"
            min="2028-02-01"
            onValueChange={change}
          />
        </Field>
      </LocaleProvider>
    </>,
    true
  )
  const form = host.querySelector('form')!
  const day = first.current!
  expect(day.dataset.segment).toBe('day')
  expect(host.querySelector('label')?.control).toBe(day)
  expect(day).toHaveAccessibleDescription('Jour, mois et année')
  expect(form.checkValidity()).toBe(false)
  await click(day)
  await key('29022028')
  expect(document.activeElement).toHaveAttribute('data-segment', 'year')
  expect(change).toHaveBeenLastCalledWith('2028-02-29')
  expect(new FormData(form).getAll('invoiceDate')).toEqual(['2028-02-29'])
  await act(async () => userEvent.fill(document.activeElement as HTMLElement, '2027'))
  expect(form.checkValidity()).toBe(false)
  expect(new FormData(form).get('invoiceDate')).toBe('')
  await act(async () => form.reset())
  await pause(15)
  expect(day.value).toBe('')
  expect(change).toHaveBeenCalledTimes(1)
})

test('RTL respects the locale and submits a controlled ISO civil date', async () => {
  const tree = (readOnly: boolean) => (
    <form dir="rtl">
      <LocaleProvider locale="ar-EG">
        <DateField
          aria-label="تاريخ الفاتورة"
          name="date"
          value="2028-02-29"
          readOnly={readOnly}
        />
      </LocaleProvider>
    </form>
  )
  const { host, render } = await mount(tree(false))
  const group = host.querySelector<HTMLElement>('[data-slot~=date-field]')!
  expect(group).toHaveAccessibleName('تاريخ الفاتورة')
  expect(getComputedStyle(group).direction).toBe('rtl')
  expect(group.querySelector('[data-segment=year]')).toHaveValue('٢٠٢٨')
  const day = group.querySelector<HTMLInputElement>('[data-segment=day]')!
  await click(day)
  await key('{End}{ArrowLeft}')
  expect(document.activeElement).toHaveAttribute('data-segment', 'month')
  expect(document.activeElement).toHaveValue('٠٢')
  const month = document.activeElement as HTMLInputElement
  expect(month.selectionStart).toBe(0)
  await key('{ArrowLeft}')
  expect(document.activeElement).toBe(month)
  expect(month.selectionStart).toBe(1)
  await render(tree(true))
  await key('{ArrowLeft}{ArrowUp}')
  expect(document.activeElement).toHaveAttribute('data-segment', 'year')
  expect(document.activeElement).toHaveValue('٢٠٢٨')
  expect(new FormData(host.querySelector('form')!).get('date')).toBe('2028-02-29')
})
