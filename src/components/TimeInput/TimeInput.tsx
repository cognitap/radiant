'use client'

import {
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ComponentProps,
  type KeyboardEvent
} from 'react'
import { cn } from 'cn'
import { useField, useFieldControl, WithoutField } from '../Field/Field.js'
import { InputGroup, InputGroupInput } from '../InputGroup/InputGroup.js'
import { inlineActionClass } from '../shared/actionStyles.js'
import { Button } from '../Button/Button.js'
import { StandardIcon } from '../IconProvider/IconProvider.js'
import { requireAccessibleName } from '../../internal/accessibleName.js'
import { useFormEdit } from '../../react/useFormEdit.js'
import { useFormReset } from '../../react/useFormReset.js'
import { useLocale } from '../../react/useLocale.js'
import { useControllableState } from '../../react/useControllableState.js'
import { useComposedRefs } from '../../react/useComposedRefs.js'
import type { ValueOwner } from '../../react/useNativeOwner.js'
import type { ControlSize } from '../../presentation.js'
import type { ThemeStyle } from '../../themes/defineTheme.js'
import {
  isoTime,
  secondsOf,
  timeRange,
  timeSegments,
  type ClockPart,
  type HourCycle,
  type TimeParts
} from './timeSegments.js'

export type TimeInputProps = ValueOwner<string | null> &
  Pick<
    ComponentProps<'input'>,
    | 'ref'
    | 'id'
    | 'name'
    | 'form'
    | 'className'
    | 'readOnly'
    | 'disabled'
    | 'required'
    | 'aria-label'
    | 'aria-labelledby'
    | 'aria-describedby'
    | 'aria-invalid'
  > & {
    onValueChange?: (time: string | null) => void
    locale?: string
    hourCycle?: HourCycle
    /** Show seconds. Second-precision values, bounds and steps also enable this segment. */
    showSeconds?: boolean
    min?: string
    max?: string
    /** Whole seconds, counted from min or midnight. Defaults to one minute, or one second with seconds shown. */
    step?: number
    controlSize?: ControlSize
    /** Styles and theme variables for the shared field wrapper. */
    style?: ThemeStyle
  }

const units = { hour: 3600, minute: 60, second: 1 }
const segmentClass = cn(
  'h-(--_rad-clock-segment-height) rounded-(--_rad-clock-segment-radius) [corner-shape:inherit]',
  'bg-[color-mix(in_oklch,var(--rad-color-foreground,currentColor)_7%,transparent)] focus:bg-[color-mix(in_oklch,var(--rad-color-accent,currentColor)_22%,transparent)] disabled:[background:color-mix(in_oklch,var(--rad-color-foreground,currentColor)_5%,transparent)]',
  'forced-colors:[border-width:1px] forced-colors:border-[CanvasText] forced-colors:focus:border-[Highlight]'
)

const colonClass = 'block h-[0.625em] w-[0.45em] shrink-0'
const colonFallback = (
  // Two dots from Font Awesome Free 6.7.2's ellipsis-vertical by Fonticons, Inc.
  // https://fontawesome.com · CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/).
  <svg
    viewBox="0 24 128 304"
    className={colonClass}
    fill="currentColor"
  >
    <path d="M64 200a56 56 0 1 0 0 112 56 56 0 1 0 0-112zM120 96A56 56 0 1 0 8 96a56 56 0 1 0 112 0z" />
  </svg>
)

export function TimeInput({
  value,
  defaultValue,
  onValueChange,
  locale,
  hourCycle,
  showSeconds = false,
  min,
  max,
  step,
  controlSize = 'medium',
  ref,
  name,
  form,
  className,
  style,
  readOnly,
  ...props
}: TimeInputProps) {
  const field = useField()
  const control = useFieldControl(props)
  const labelledBy = props['aria-labelledby'] ?? field?.labelId
  const label = props['aria-label']
  requireAccessibleName('TimeInput', { 'aria-label': label, 'aria-labelledby': labelledBy })
  const owner = useControllableState({
    name: 'TimeInput value',
    value,
    defaultValue,
    initialValue: null,
    onChange: onValueChange
  })
  const seconds = owner.value === null ? null : secondsOf(owner.value)
  const withSeconds =
    showSeconds ||
    [owner.value, defaultValue, min, max].some(t => t?.length === 8) ||
    (step !== undefined && step % 60 !== 0)
  const range = timeRange(min, max, step ?? (withSeconds ? 1 : 60))
  const language = useLocale(locale)
  const format = useMemo(
    () => timeSegments(language, hourCycle, withSeconds),
    [language, hourCycle, withSeconds]
  )
  const [draft, setDraft] = useState<{
    owner: string | null
    format: typeof format
    parts: TimeParts
  } | null>(null)
  const editing = draft?.format === format && draft.owner === owner.value
  if (draft && !editing) setDraft(null)
  const parts = editing ? draft.parts : format.display(seconds)
  const parsed = format.parse(parts)
  const invalid = parsed === undefined || (parsed !== null && !range.allows(parsed))
  if (editing && !invalid && parsed !== seconds) setDraft(null)

  const submitted = seconds === null ? '' : isoTime(seconds, withSeconds)
  const { carrier, markEdit } = useFormEdit(invalid ? null : submitted)
  const first = useRef<HTMLInputElement>(null)
  const editorRef = useComposedRefs(first, ref)
  useLayoutEffect(() => {
    const input = first.current
    input?.setCustomValidity(invalid ? 'Enter a valid time within the allowed range and step.' : '')
    return () => input?.setCustomValidity('')
  }, [format, invalid])
  useFormReset(first, () => {
    owner.reset()
    setDraft(null)
  })

  function edit(updated: TimeParts) {
    const next = format.parse(updated)
    if (next === undefined || (next !== null && !range.allows(next))) {
      setDraft({ owner: owner.value, format, parts: updated })
      return
    }
    const iso = next === null ? null : isoTime(next, withSeconds)
    setDraft({ owner: iso, format, parts: updated })
    owner.request(iso)
  }
  function togglePeriod() {
    edit({ ...parts, dayPeriod: parts.dayPeriod === 'am' ? 'pm' : 'am' })
    markEdit()
  }
  function moveFocus(input: HTMLInputElement, direction: 1 | -1, caret?: 'start' | 'end') {
    const container = caret ? input.parentElement : input.closest('[data-slot~="time-input"]')
    const segments = Array.from(container?.querySelectorAll<HTMLElement>('[data-segment]') ?? [])
    const next = segments[segments.indexOf(input) + direction]
    next?.focus()
    const view = input.ownerDocument.defaultView
    if (caret && view && next instanceof view.HTMLInputElement) {
      const offset = caret === 'start' ? 0 : next.value.length
      next.setSelectionRange(offset, offset)
    }
  }
  function editNumber(part: ClockPart, input: HTMLInputElement) {
    const text = format.ascii(input.value)
    if (!/^\d{0,2}$/.test(text)) return
    edit({ ...parts, [part]: text })
    if (text.length === 2 && input.selectionEnd === input.value.length) moveFocus(input, 1)
  }
  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>, part: ClockPart) {
    if (
      event.defaultPrevented ||
      event.nativeEvent.isComposing ||
      event.altKey ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey
    )
      return
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      const input = event.currentTarget
      const forward = event.key === 'ArrowRight'
      const edge = forward ? input.value.length : 0
      if (input.selectionStart !== edge || input.selectionEnd !== edge) return
      event.preventDefault()
      moveFocus(input, forward ? 1 : -1, forward ? 'start' : 'end')
      return
    }
    if (readOnly || control.disabled) return
    if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return
    event.preventDefault()
    const direction = event.key === 'ArrowUp' ? 1 : -1
    let from = parsed
    if (from === undefined) {
      const seed = format.display(min === undefined ? 0 : secondsOf(min))
      from =
        format.parse({
          hour: parts.hour || seed.hour,
          minute: parts.minute || seed.minute,
          second: parts.second || seed.second,
          dayPeriod: parts.dayPeriod
        }) ?? seconds
    }
    const next = range.move(from, direction * units[part])
    setDraft(null)
    owner.request(isoTime(next, withSeconds))
    markEdit()
  }

  const isClock = (type: string) => type === 'hour' || type === 'minute' || type === 'second'
  const firstClock = format.parts.findIndex(({ type }) => isClock(type))
  const lastClock = format.parts.reduce(
    (last, part, index) => (isClock(part.type) ? index : last),
    -1
  )
  const renderPart = ({ type: part, value: literal }: Intl.DateTimeFormatPart, index: number) => {
    if (part === 'dayPeriod')
      return (
        <Button
          key={part}
          type="button"
          variant="ghost"
          tone="neutral"
          motion="off"
          data-slot="time-input-period"
          data-segment={part}
          aria-label={[format.names.of(part), format[parts.dayPeriod]].filter(Boolean).join(' ')}
          aria-describedby={control['aria-describedby']}
          controlSize={controlSize}
          disabled={control.disabled || readOnly}
          onClick={togglePeriod}
          onKeyDown={event => {
            if (event.altKey || event.metaKey || event.ctrlKey || event.defaultPrevented) return
            if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
              event.preventDefault()
              togglePeriod()
            }
          }}
          className={cn(
            inlineActionClass,
            segmentClass,
            'min-h-0 min-w-(--_rad-clock-segment-height) [--rad-button-border-width:0px] [--rad-button-radius-pressed:var(--_rad-clock-segment-radius)] px-1 leading-none focus-visible:[outline-width:0]',
            'text-[color:var(--rad-time-input-period-color,var(--rad-color-foreground))]'
          )}
        >
          {format[parts.dayPeriod]}
        </Button>
      )
    if (part !== 'hour' && part !== 'minute' && part !== 'second')
      return (
        <span
          key={index}
          aria-hidden="true"
          className="pointer-events-none"
        >
          {literal === ':' ? (
            <StandardIcon
              name="colon"
              className={colonClass}
              fallback={colonFallback}
            />
          ) : (
            literal
          )}
        </span>
      )
    const minValue = part === 'hour' ? format.hourMin : 0
    const maxValue = part === 'hour' ? format.hourMax : 59
    const number = parts[part] === '' ? null : Number(parts[part])
    return (
      <InputGroupInput
        key={part}
        data-segment={part}
        data-form-name={name}
        // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- Localized digits need text entry with per-segment spinbutton semantics.
        role="spinbutton"
        aria-valuemin={minValue}
        aria-valuemax={maxValue}
        aria-valuenow={
          number !== null && number >= minValue && number <= maxValue ? number : undefined
        }
        ref={part === 'hour' ? editorRef : undefined}
        id={part === 'hour' ? control.id : undefined}
        form={form}
        disabled={control.disabled}
        readOnly={readOnly}
        required={control.required}
        aria-label={format.names.of(part)}
        aria-describedby={control['aria-describedby']}
        aria-invalid={invalid || control['aria-invalid'] || undefined}
        placeholder="––"
        autoComplete="off"
        inputMode="numeric"
        dir="ltr"
        className={cn(
          segmentClass,
          'w-[max(var(--_rad-clock-segment-height),3ch)] flex-none text-center tabular-nums',
          'selection:bg-transparent selection:text-[color:color-mix(in_oklab,var(--rad-input-color,var(--rad-color-foreground))_70%,var(--rad-color-accent)_30%)] forced-colors:selection:bg-[Highlight] forced-colors:selection:text-[HighlightText]'
        )}
        value={format.localize(parts[part])}
        onFocus={event => event.currentTarget.select()}
        onChange={event => editNumber(part, event.currentTarget)}
        onKeyDown={event => handleKeyDown(event, part)}
      />
    )
  }

  return (
    <InputGroup
      data-slot="time-input"
      controlSize={controlSize}
      // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- The grouped native controls share one time label.
      role="group"
      aria-labelledby={labelledBy}
      aria-label={label}
      className={cn(
        'min-h-(--_rad-clock-height) w-fit max-w-full gap-0.5 px-[3px]',
        '[--_rad-clock-height:var(--rad-input-height,var(--_rad-control-height))] [--_rad-clock-inset:calc(var(--rad-input-group-border-width,var(--rad-control-border-width,1px))_+_3px)]',
        '[--_rad-clock-segment-height:calc(var(--_rad-clock-height)_-_var(--_rad-clock-inset)_-_var(--_rad-clock-inset))] [--_rad-clock-segment-radius:max(0px,calc(min(var(--rad-input-group-radius,var(--_rad-input-group-default-radius)),calc(var(--_rad-clock-height)/2))_-_var(--_rad-clock-inset)))]',
        className
      )}
      style={style}
      onPointerDown={event => {
        const input = first.current
        if (!event.isPrimary || event.button !== 0 || !input || input.disabled) return
        if (event.target === event.currentTarget || event.target === input.parentElement) {
          event.preventDefault()
          input.focus()
        }
      }}
    >
      <WithoutField>
        {firstClock >= 0 ? (
          <>
            {format.parts.slice(0, firstClock).map((part, index) => renderPart(part, index))}
            <span
              dir="ltr"
              data-slot="time-input-clock"
              className="inline-flex items-center gap-0.5 [corner-shape:inherit]"
            >
              {format.parts
                .slice(firstClock, lastClock + 1)
                .map((part, offset) => renderPart(part, firstClock + offset))}
            </span>
            {format.parts
              .slice(lastClock + 1)
              .map((part, offset) => renderPart(part, lastClock + 1 + offset))}
          </>
        ) : (
          format.parts.map(renderPart)
        )}
      </WithoutField>
      <input
        ref={carrier}
        type="hidden"
        name={name}
        form={form}
        disabled={control.disabled}
        value={invalid ? '' : submitted}
      />
    </InputGroup>
  )
}
