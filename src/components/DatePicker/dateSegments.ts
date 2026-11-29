import { localizedDigits } from '../../internal/localizedDigits.js'
import {
  calendarFormat,
  civilTime,
  dayMs,
  isoDate,
  shiftMonth,
  type CalendarSystem
} from '../../internal/calendar.js'

export type Segment = 'day' | 'month' | 'year'
export type Segments = Record<Segment, string>

const empty: Segments = { day: '', month: '', year: '' }

export function dateSegments(locale: string, calendar?: CalendarSystem) {
  const format = calendarFormat(
    locale,
    calendar
  )({ year: 'numeric', month: '2-digit', day: '2-digit' })
  const resolved = format.resolvedOptions()
  const { ascii, localize } = localizedDigits(resolved.locale, resolved.numberingSystem)
  const names = new Intl.DisplayNames(resolved.locale, { type: 'dateTimeField' })
  const order = format
    .formatToParts(Date.UTC(2000, 10, 22))
    .map(({ type }) => type)
    .filter((type): type is Segment => type === 'year' || type === 'month' || type === 'day')
  const yearOffset = resolved.calendar === 'buddhist' ? 543 : 0
  const ranges = {
    year: { min: 1 + yearOffset, max: 9999 + yearOffset },
    month: { min: 1, max: 12 },
    day: { min: 1, max: 31 }
  }

  function display(iso: string | null): Segments {
    if (!iso) return empty
    civilTime(iso)
    const [year, month, day] = iso.split('-')
    return { year: String(Number(year) + yearOffset).padStart(4, '0'), month, day }
  }

  function parse(parts: Segments): string | null | undefined {
    const { year, month, day } = parts
    if (!year && !month && !day) return null
    if (year.length < 4 || !month || !day) return undefined
    const isoYear = Number(year) - yearOffset
    if (isoYear < 1 || isoYear > 9999) return undefined
    const iso = [
      String(isoYear).padStart(4, '0'),
      month.padStart(2, '0'),
      day.padStart(2, '0')
    ].join('-')
    const time = Date.parse(iso + 'T00:00:00Z')
    return Number.isFinite(time) && isoDate(time) === iso ? iso : undefined
  }

  function step(draft: Segments, segment: Segment, direction: 1 | -1): Segments {
    const iso = parse(draft)
    if (iso) {
      const time = civilTime(iso)
      const next =
        segment === 'day'
          ? time + direction * dayMs
          : shiftMonth(time, direction * (segment === 'year' ? 12 : 1))
      const year = new Date(next).getUTCFullYear()
      return year >= 1 && year <= 9999 ? display(isoDate(next)) : draft
    }

    const { min, max } = ranges[segment]
    const number = Number(draft[segment])
    const unset = !draft[segment] || (segment === 'year' && draft.year.length < 4)
    const initial =
      segment === 'year' ? new Date().getUTCFullYear() + yearOffset : direction > 0 ? min : max
    const next = unset ? initial : Math.min(max, Math.max(min, number + direction))
    return { ...draft, [segment]: String(next).padStart(segment === 'year' ? 4 : 2, '0') }
  }

  return { order, names, ascii, localize, ranges, display, parse, step }
}
