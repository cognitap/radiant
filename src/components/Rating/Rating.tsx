'use client'

import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { cn } from 'cn'
import { joinIds } from '../../internal/ids.js'
import { capturePointer, type PointerSession } from '../../internal/sortable.js'
import type { PartStyle } from '../../presentation.js'
import { useComposedRefs } from '../../react/useComposedRefs.js'
import { useControllableState } from '../../react/useControllableState.js'
import { useFormReset } from '../../react/useFormReset.js'
import type { ValueOwner } from '../../react/useNativeOwner.js'
import { Field } from '../Field/Field.js'
import { Radio, RadioGroup, type RadioGroupProps } from '../RadioGroup/RadioGroup.js'
import { controlMetrics } from '../shared/controlStyles.js'
import { focusWithinRingClass } from '../shared/focusStyles.js'

export type RatingProps = Omit<
  RadioGroupProps,
  'children' | 'value' | 'defaultValue' | 'onValueChange' | 'onChange' | 'parts'
> &
  ValueOwner<number | null> & {
    max?: number
    readOnly?: boolean
    onValueChange?: (value: number) => void
    /** Rating marks are decorative. Supply both states for a custom mark. */
    icon?: { filled: ReactNode; empty: ReactNode }
    formatValue?: (value: number, max: number) => string
    parts?: RadioGroupProps['parts'] & { item?: PartStyle; icon?: PartStyle }
  }

const formatRating = (value: number, max: number) => `${value} out of ${max}`
const enabledOption = 'input[data-slot~="rating-option"]:enabled'
const markFade = 'transition-opacity duration-150 motion-reduce:transition-none'

function optionAt(group: HTMLFieldSetElement, target: Element | null) {
  const label = target?.closest('label')
  const option = label?.control ?? target
  if (option?.matches(enabledOption) && option.closest('[data-slot~="rating"]') === group) {
    return option as HTMLInputElement
  }
  return null
}

// WebKit and Chromium disagree about native horizontal radio keys in RTL.
function navigateRtl(event: KeyboardEvent<HTMLInputElement>) {
  if (
    event.defaultPrevented ||
    event.altKey ||
    event.ctrlKey ||
    event.metaKey ||
    (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight')
  )
    return
  const input = event.currentTarget
  if (input.ownerDocument.defaultView?.getComputedStyle(input).direction !== 'rtl') return
  const group = input.closest('[data-slot~="rating"]')
  const options = Array.from(group?.querySelectorAll<HTMLInputElement>(enabledOption) ?? [])
  const index = options.indexOf(input)
  if (index < 0) return
  event.preventDefault()
  const step = event.key === 'ArrowLeft' ? 1 : -1
  const next = options[(index + step + options.length) % options.length]
  next.focus()
  next.click()
}

function RatingStar({ filled }: { filled: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      stroke="currentColor"
      strokeWidth={1.25}
      strokeLinejoin="round"
      focusable="false"
    >
      <path
        className="transition-[fill-opacity] duration-150 motion-reduce:transition-none"
        fillOpacity={filled ? 1 : 0}
        d="M12 2.5 14.9 8.6 21.6 9.6 16.8 14.3 17.9 21 12 17.8 6.1 21 7.2 14.3 2.4 9.6 9.1 8.6Z"
      />
    </svg>
  )
}

function RatingMark({
  filled,
  icon,
  part
}: {
  filled: boolean
  icon: RatingProps['icon']
  part: PartStyle | undefined
}) {
  return (
    <span
      aria-hidden="true"
      data-slot="rating-icon"
      data-filled={filled ? '' : undefined}
      className={cn(
        'pointer-events-none grid size-[var(--_rad-control-height)] place-items-center text-[length:calc(var(--_rad-control-height)*0.69)] leading-none transition-colors duration-150 motion-reduce:transition-none [&_svg]:size-[65%]',
        filled
          ? '[color:var(--rad-rating-filled,var(--rad-color-accent))] forced-colors:text-[Highlight]'
          : '[color:var(--rad-rating-empty,var(--rad-color-muted-foreground))] forced-colors:text-[CanvasText]',
        part?.className
      )}
      style={part?.style}
    >
      {icon ? (
        <>
          <span
            className={cn(
              'col-start-1 row-start-1 grid size-full place-items-center',
              markFade,
              filled && 'opacity-0'
            )}
          >
            {icon.empty ?? <RatingStar filled={false} />}
          </span>
          <span
            className={cn(
              'col-start-1 row-start-1 grid size-full place-items-center',
              markFade,
              !filled && 'opacity-0'
            )}
          >
            {icon.filled ?? <RatingStar filled />}
          </span>
        </>
      ) : (
        <RatingStar filled={filled} />
      )}
    </span>
  )
}

export function Rating({
  max = 5,
  value,
  defaultValue,
  onValueChange,
  readOnly = false,
  icon,
  formatValue = formatRating,
  controlSize = 'medium',
  parts,
  ref,
  'data-slot': slot,
  onPointerDown,
  onPointerOver,
  onPointerLeave,
  onClickCapture,
  ...props
}: RatingProps) {
  const selection = useControllableState<number | null>({
    name: 'Rating value',
    value,
    defaultValue,
    initialValue: null,
    onChange: next => {
      if (next !== null) onValueChange?.(next)
    }
  })
  const host = useRef<HTMLFieldSetElement>(null)
  const hostRef = useComposedRefs(ref, host)
  const [preview, setPreview] = useState<number | null>(null)
  const gesture = useRef<PointerSession | null>(null)
  const suppressClick = useRef(false)
  useEffect(
    () => () => {
      gesture.current?.cleanup()
      gesture.current = null
    },
    [readOnly]
  )
  useFormReset(host, selection.reset)
  if (!Number.isInteger(max) || max < 1)
    throw new RangeError('Rating max must be a positive integer.')
  if (
    selection.value !== null &&
    (!Number.isInteger(selection.value) || selection.value < 1 || selection.value > max)
  ) {
    throw new RangeError('Rating value must be null or a whole number within the rating scale.')
  }
  const marks = Array.from({ length: max }, (_, index) => index + 1)
  const { options, item, icon: iconPart, ...fieldParts } = parts ?? {}
  const slotName = joinIds('rating', slot)

  if (readOnly) {
    return (
      <Field
        {...props}
        onPointerDown={onPointerDown}
        onPointerOver={onPointerOver}
        onPointerLeave={onPointerLeave}
        onClickCapture={onClickCapture}
        ref={hostRef}
        layout="group"
        data-slot={slotName}
        parts={fieldParts}
        data-readonly=""
      >
        <span
          className={cn(
            'flex flex-wrap items-center',
            controlMetrics({ controlSize }),
            options?.className
          )}
          style={options?.style}
          data-slot="rating-value"
        >
          <span className="sr-only">{formatValue(selection.value ?? 0, max)}</span>
          {marks.map(mark => (
            <RatingMark
              key={mark}
              filled={mark <= (selection.value ?? 0)}
              icon={icon}
              part={iconPart}
            />
          ))}
        </span>
      </Field>
    )
  }

  return (
    <RadioGroup
      {...props}
      ref={hostRef}
      data-slot={slotName}
      controlSize={controlSize}
      value={selection.value === null ? null : String(selection.value)}
      onValueChange={key => selection.request(Number(key))}
      onPointerOver={event => {
        onPointerOver?.(event)
        if (
          event.defaultPrevented ||
          gesture.current ||
          event.pointerType === 'touch' ||
          event.buttons
        )
          return
        const option = optionAt(event.currentTarget, event.target as Element)
        setPreview(option ? Number(option.value) : null)
      }}
      onPointerLeave={event => {
        onPointerLeave?.(event)
        if (!gesture.current) setPreview(null)
      }}
      onPointerDown={event => {
        onPointerDown?.(event)
        if (event.button !== 0 || !event.isPrimary || gesture.current) return
        suppressClick.current = false
        if (event.defaultPrevented) return
        const group = event.currentTarget
        const start = optionAt(group, event.target as Element)
        const label = start?.closest('label')
        if (!start || !label) return
        const doc = group.ownerDocument
        const touch = event.pointerType === 'touch'
        let target = start
        let over: HTMLInputElement | null = start
        let moved = false
        setPreview(Number(start.value))
        const finish = (commit: boolean) => {
          session.cleanup()
          gesture.current = null
          suppressClick.current = moved || !commit || over !== start
          setPreview(commit && !touch && over ? Number(over.value) : null)
          if (commit && moved && optionAt(group, target) === target) {
            target.focus({ preventScroll: true })
            target.click()
          }
        }
        const session = capturePointer(label, event.pointerId, {
          move(next) {
            over = optionAt(group, doc.elementFromPoint(next.clientX, next.clientY))
            if (over && over !== target) {
              moved = true
              target = over
              setPreview(Number(over.value))
            }
          },
          frame() {},
          release: finish,
          escape(next) {
            next.preventDefault()
            finish(false)
          }
        })
        gesture.current = session
      }}
      onClickCapture={event => {
        if (suppressClick.current && event.detail > 0) {
          event.preventDefault()
          event.stopPropagation()
          return
        }
        onClickCapture?.(event)
      }}
      parts={{
        ...fieldParts,
        options: {
          ...options,
          className: cn('flex flex-wrap items-center gap-0.5', options?.className)
        }
      }}
    >
      {marks.map(mark => (
        <Radio
          key={mark}
          data-slot="rating-option"
          value={String(mark)}
          aria-label={formatValue(mark, max)}
          onKeyDown={event => {
            setPreview(null)
            navigateRtl(event)
          }}
          className="sr-only"
          label={
            <RatingMark
              filled={mark <= (preview ?? selection.value ?? 0)}
              icon={icon}
              part={iconPart}
            />
          }
          parts={{
            wrapper: {
              ...item,
              className: cn(
                'relative touch-pan-y touch-pinch-zoom gap-0 rounded-[var(--rad-control-radius,0.5rem)] [corner-shape:var(--rad-control-corner-shape,round)]',
                'has-enabled:hover:bg-[color-mix(in_oklch,var(--rad-color-foreground)_6%,transparent)] has-enabled:active:bg-[color-mix(in_oklch,var(--rad-color-foreground)_10%,transparent)]',
                focusWithinRingClass,
                item?.className
              )
            },
            indicator: { className: '[&[aria-hidden]]:hidden' }
          }}
        />
      ))}
    </RadioGroup>
  )
}
