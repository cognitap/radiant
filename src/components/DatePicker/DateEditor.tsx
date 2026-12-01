'use client'
import {
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
  type ComponentProps,
  type KeyboardEvent
} from 'react'
import { cn } from 'cn'
import { useField, useFieldControl, WithoutField } from '../Field/Field.js'
import { InputGroup, InputGroupInput } from '../InputGroup/InputGroup.js'
import { requireAccessibleName } from '../../internal/accessibleName.js'
import { civilTime } from '../../internal/calendar.js'
import { useComposedRefs } from '../../react/useComposedRefs.js'
import { useFormEdit } from '../../react/useFormEdit.js'
import { useFormReset } from '../../react/useFormReset.js'
import { useLocale } from '../../react/useLocale.js'
import { dateSegments, type Segment, type Segments } from './dateSegments.js'
import type { CalendarProps } from '../Calendar/Calendar.js'

export type DateEditorControlProps = Pick<
  ComponentProps<'input'>,
  | 'id'
  | 'ref'
  | 'name'
  | 'form'
  | 'disabled'
  | 'required'
  | 'readOnly'
  | 'aria-label'
  | 'aria-labelledby'
  | 'aria-describedby'
  | 'aria-invalid'
  | 'className'
> &
  Pick<CalendarProps, 'controlSize' | 'locale' | 'calendar' | 'min' | 'max' | 'isDateDisabled'>

type EditorProps = DateEditorControlProps & {
  componentName?: 'DatePicker' | 'DateField'
  value: string | null
  onValueChange: (date: string | null) => void
  onFormReset?: () => void
  revision: number
  slot: string
  children?: ReactNode
}
export function DateEditor({
  componentName = 'DatePicker',
  value,
  onValueChange,
  onFormReset,
  revision,
  slot,
  children,
  name,
  form,
  readOnly,
  className,
  controlSize = 'medium',
  locale,
  calendar,
  min,
  max,
  isDateDisabled,
  ref,
  ...props
}: EditorProps) {
  const field = useField()
  const control = useFieldControl(props)
  const labelledBy = props['aria-labelledby'] ?? field?.labelId
  const label = props['aria-label']
  requireAccessibleName(componentName, { 'aria-label': label, 'aria-labelledby': labelledBy })
  if (min !== undefined) civilTime(min)
  if (max !== undefined) civilTime(max)
  if (min && max && min > max)
    throw new RangeError(componentName + ' min must be on or before max.')

  const language = useLocale(locale)
  const format = useMemo(() => dateSegments(language, calendar), [language, calendar])
  const { order } = format
  const [draft, setDraft] = useState<{
    revision: number
    owner: string | null
    format: typeof format
    parts: Segments
  } | null>(null)
  if (draft && (draft.owner !== value || draft.format !== format || draft.revision !== revision))
    setDraft(null)
  const parts =
    draft && draft.owner === value && draft.format === format && draft.revision === revision
      ? draft.parts
      : format.display(value)
  const allowed = (date: string) =>
    !((min && date < min) || (max && date > max) || isDateDisabled?.(date))
  const parsed = format.parse(parts)
  const invalid = parsed === undefined || (parsed !== null && !allowed(parsed))
  // An edited constraint can make a previously rejected draft valid. Keep the
  // displayed and submitted dates together until the user makes another edit.
  if (draft && !invalid && parsed !== value) setDraft(null)
  const { carrier, markEdit } = useFormEdit(invalid ? null : (value ?? ''), revision)
  const firstInput = useRef<HTMLInputElement>(null)
  const steppedInput = useRef<HTMLInputElement>(null)
  const firstRef = useComposedRefs(firstInput, ref)

  useLayoutEffect(() => {
    const input = firstInput.current
    input?.setCustomValidity(invalid ? 'Enter a valid, available date.' : '')
    return () => input?.setCustomValidity('')
  }, [invalid, format])
  useLayoutEffect(() => {
    const input = steppedInput.current
    steppedInput.current = null
    if (input && input.ownerDocument.activeElement === input) input.select()
  })
  useFormReset(firstInput, () => {
    onFormReset?.()
    setDraft(null)
  })

  function edit(updated: Segments) {
    const next = format.parse(updated)
    const commit = next !== undefined && (next === null || allowed(next))
    setDraft({ revision, owner: commit ? next : value, format, parts: updated })
    if (commit) onValueChange(next)
  }

  function moveFocus(
    input: HTMLInputElement,
    segment: Segment,
    direction: 1 | -1,
    caret?: 'start' | 'end'
  ) {
    const next = order[order.indexOf(segment) + direction]
    if (!next) return
    const target = input.parentElement?.querySelector<HTMLInputElement>(
      '[data-segment="' + next + '"]'
    )
    if (!target) return
    target.focus()
    if (caret) {
      const offset = caret === 'start' ? 0 : target.value.length
      target.setSelectionRange(offset, offset)
    }
  }

  function editNumber(segment: Segment, input: HTMLInputElement) {
    const text = format.ascii(input.value)
    const limit = segment === 'year' ? String(format.ranges.year.max).length : 2
    if (!/^\d*$/.test(text) || text.length > limit) return
    edit({ ...parts, [segment]: text })
    if (text.length === limit && input.selectionEnd === input.value.length)
      moveFocus(input, segment, 1)
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>, segment: Segment) {
    if (
      event.defaultPrevented ||
      event.nativeEvent.isComposing ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey ||
      event.shiftKey
    )
      return
    const { key, currentTarget: input } = event
    if (key === 'ArrowLeft' || key === 'ArrowRight') {
      const rtl = input.ownerDocument.defaultView?.getComputedStyle(input).direction === 'rtl'
      const forward = (key === 'ArrowRight') !== rtl
      const edge = forward ? input.value.length : 0
      if (!readOnly && (input.selectionStart !== edge || input.selectionEnd !== edge)) return
      event.preventDefault()
      moveFocus(input, segment, forward ? 1 : -1, forward ? 'start' : 'end')
    } else if (!readOnly && (key === 'ArrowUp' || key === 'ArrowDown')) {
      event.preventDefault()
      const updated = format.step(parts, segment, key === 'ArrowUp' ? 1 : -1)
      if (updated === parts) return
      steppedInput.current = input
      edit(updated)
      markEdit()
    }
  }

  return (
    <InputGroup
      data-slot={slot}
      controlSize={controlSize}
      // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- InputGroup owns the shared control surface and groups its labelled segments.
      role="group"
      aria-label={label}
      aria-labelledby={labelledBy}
      className={cn(
        'min-h-(--_rad-date-height) w-fit max-w-full gap-1 px-[3px]',
        '[--_rad-date-height:var(--rad-input-height,var(--_rad-control-height))] [--_rad-date-inset:calc(var(--rad-input-group-border-width,var(--rad-control-border-width,1px))_+_3px)]',
        '[--_rad-date-segment-height:calc(var(--_rad-date-height)_-_var(--_rad-date-inset)_-_var(--_rad-date-inset))]',
        '[--_rad-date-segment-radius:max(0px,calc(min(var(--rad-input-group-radius,var(--_rad-input-group-default-radius)),calc(var(--_rad-date-height)/2))_-_var(--_rad-date-inset)))]',
        className
      )}
    >
      <WithoutField>
        {order.map(segment => {
          const first = segment === order[0]
          const year = segment === 'year'
          const { min, max } = format.ranges[segment]
          const number = Number(parts[segment])
          return (
            <InputGroupInput
              key={segment}
              ref={first ? firstRef : undefined}
              id={first ? control.id : undefined}
              data-segment={segment}
              data-form-name={name}
              // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- Localized digits need text entry with per-segment spinbutton semantics.
              role="spinbutton"
              aria-valuemin={min}
              aria-valuemax={max}
              aria-valuenow={number >= min && number <= max ? number : undefined}
              inputMode="numeric"
              autoComplete="off"
              aria-label={format.names.of(segment)}
              aria-describedby={control['aria-describedby']}
              aria-invalid={control['aria-invalid'] || invalid || undefined}
              disabled={control.disabled}
              readOnly={readOnly}
              required={control.required}
              form={form}
              placeholder={year ? 'yyyy' : segment === 'month' ? 'mm' : 'dd'}
              className={cn(
                'h-(--_rad-date-segment-height) flex-none rounded-(--_rad-date-segment-radius) text-center tabular-nums [corner-shape:inherit]',
                'bg-[color-mix(in_oklch,var(--rad-color-foreground,currentColor)_7%,transparent)] focus:bg-[color-mix(in_oklch,var(--rad-color-accent,currentColor)_22%,transparent)] disabled:[background:color-mix(in_oklch,var(--rad-color-foreground,currentColor)_5%,transparent)]',
                'forced-colors:[border-width:1px] forced-colors:border-[CanvasText] forced-colors:focus:border-[Highlight]',
                'selection:bg-transparent selection:text-[color:color-mix(in_oklab,var(--rad-input-color,var(--rad-color-foreground))_70%,var(--rad-color-accent)_30%)] forced-colors:selection:bg-[Highlight] forced-colors:selection:text-[HighlightText]',
                year
                  ? 'w-[max(var(--_rad-date-segment-height),6ch)]'
                  : 'w-[max(var(--_rad-date-segment-height),3.5ch)]'
              )}
              value={format.localize(parts[segment])}
              onFocus={event => event.currentTarget.select()}
              onChange={event => editNumber(segment, event.currentTarget)}
              onKeyDown={event => handleKeyDown(event, segment)}
            />
          )
        })}
        {children}
      </WithoutField>
      <input
        ref={carrier}
        type="hidden"
        name={name}
        form={form}
        disabled={control.disabled}
        value={invalid ? '' : (value ?? '')}
      />
    </InputGroup>
  )
}
