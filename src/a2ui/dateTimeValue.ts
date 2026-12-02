/**
 * ISO 8601 handling for the A2UI `DateTimeInput`. A value with `Z` or an offset names an instant:
 * it shows in local wall time and edits write it back in UTC with `Z`, keeping its seconds.
 * A value without one is floating: it shows as written and edits write `YYYY-MM-DD`, `HH:mm`,
 * or `YYYY-MM-DDTHH:mm`.
 */
export type DateTimeInputType = 'date' | 'time' | 'datetime-local'

type ParsedDateTime = {
  /** `YYYY-MM-DD` in the wall time the input shows. */
  readonly date?: string
  /** `HH:mm` in the wall time the input shows. */
  readonly time?: string
  /** Original instant for zoned values, including dates outside the native date input range. */
  readonly instant?: Date
}

const ISO_PATTERN =
  /^(?:((?:\d{4}|[+-]\d{6})-\d{2}-\d{2}))?(?:(?:^|[T ])(\d{2}:\d{2})(?::(\d{2})(?:\.\d+)?)?)?(Z|[+-]\d{2}:?\d{2})?$/i

const pad = (n: number) => String(n).padStart(2, '0')
const localDate = (d: Date) =>
  d.getFullYear() < 1
    ? undefined
    : `${String(d.getFullYear()).padStart(4, '0')}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
const localTime = (d: Date) => `${pad(d.getHours())}:${pad(d.getMinutes())}`

/** Reads an ISO 8601 date, time, or date-time; a `T` or a space may separate date and time. */
export function parseDateTime(value: string): ParsedDateTime | undefined {
  const match = ISO_PATTERN.exec(value.trim())
  if (!match || (!match[1] && !match[2])) return undefined
  const [, date, time, seconds, zone] = match
  const secs = seconds ? Number(seconds) : 0
  if (!zone || !date || !time) return { date, time }
  const instant = new Date(`${date}T${time}:${pad(secs)}${zone.toUpperCase()}`)
  if (Number.isNaN(instant.getTime())) return undefined
  return {
    date: localDate(instant),
    time: localTime(instant),
    instant
  }
}

/** The value the native input of `type` shows for an ISO 8601 value, or `''`. */
export function toNativeDateTime(value: string, type: DateTimeInputType): string {
  const parsed = parseDateTime(value)
  if (!parsed) return ''
  if (type === 'date') return parsed.date ?? ''
  if (type === 'time') return parsed.time ?? ''
  return parsed.date && parsed.time ? `${parsed.date}T${parsed.time}` : ''
}

/**
 * The native `min` or `max` for an ISO 8601 bound. A date-only bound on a date-time input covers
 * the whole day; a bound with a date never limits a time-only input.
 */
export function toNativeBound(
  value: string,
  type: DateTimeInputType,
  edge: 'min' | 'max'
): string | undefined {
  const parsed = parseDateTime(value)
  if (!parsed) return undefined
  if (type === 'date') return parsed.date
  if (type === 'time') return parsed.date || parsed.instant ? undefined : parsed.time
  if (!parsed.date) return undefined
  return `${parsed.date}T${parsed.time ?? (edge === 'min' ? '00:00' : '23:59')}`
}

/** The ISO 8601 value to write after the native input of `type` changed to `next`. */
export function fromNativeDateTime(
  next: string,
  type: DateTimeInputType,
  previous: string
): string {
  if (!next) return ''
  const before = parseDateTime(previous)?.instant
  if (!before) return next
  const [date, time] = next.split('T')
  const [year, month, day] =
    type === 'time'
      ? [before.getFullYear(), before.getMonth() + 1, before.getDate()]
      : (date!.split('-').map(Number) as [number, number, number])
  const [hours, minutes] =
    type === 'date'
      ? [before.getHours(), before.getMinutes()]
      : ((type === 'time' ? next : time!).split(':').map(Number) as [number, number])
  // Set the complete date in one operation. Numeric construction maps 0–99
  // into the 1900s, which also changes which Februarys have a leap day.
  const instant = new Date(2000, 0, 1, hours, minutes, before.getSeconds())
  instant.setFullYear(year, month - 1, day)
  return instant.toISOString().replace('.000Z', 'Z')
}
