'use client'

import {
  useLayoutEffect,
  useRef,
  type ComponentProps,
  type KeyboardEvent,
  type PointerEvent
} from 'react'
import { cn } from 'cn'
import { joinIds } from '../../internal/ids.js'
import { composeAction } from '../../internal/events.js'
import { addDecimal } from '../../internal/decimal.js'
import { useFieldControl } from '../Field/Field.js'
import { controlBorderClass, controlMetrics } from '../shared/controlStyles.js'
import { useNativeOwner, type ValueOwner } from '../../react/useNativeOwner.js'
import type { ThemeStyle } from '../../themes/defineTheme.js'
import type { ControlSize, Orientation } from '../../presentation.js'
import { focusRingClass } from '../shared/focusStyles.js'

export const sliderTrackVariables = [
  '[--_rad-slider-track-size:var(--rad-slider-track-size,0.25rem)]',
  '[--_rad-slider-track:var(--rad-slider-track-color,var(--rad-control-track-background,color-mix(in_oklab,var(--rad-color-muted-foreground)_60%,var(--rad-color-border))))]',
  '[--_rad-slider-track-radius:min(var(--rad-slider-track-radius,var(--rad-control-radius,0.5rem)),calc(var(--_rad-slider-track-size)/2))]',
  '[--_rad-slider-corner-shape:var(--rad-slider-corner-shape,var(--rad-control-corner-shape,round))]'
].join(' ')

const sliderClass = [
  controlBorderClass,
  sliderTrackVariables,
  '[--_rad-slider-thumb-motion:1]',
  '[--_rad-slider-thumb-width:var(--rad-slider-thumb-width,var(--rad-slider-thumb-size,var(--_rad-control-indicator-size)))]',
  '[--_rad-slider-thumb-height:var(--rad-slider-thumb-height,var(--rad-slider-thumb-size,var(--_rad-control-indicator-size)))]',
  '[--_rad-slider-thumb-border-style:var(--rad-slider-thumb-border-style,var(--rad-control-border-style,solid))]',
  '[--_rad-slider-track-border:var(--rad-control-track-border-width,0px)]',
  '[--_rad-slider-thumb:var(--rad-slider-thumb-color,var(--rad-color-accent,oklch(0.21_0.006_286)))]',
  'm-0 block min-w-0 appearance-none cursor-default bg-transparent p-0',
  'focus-visible:[--_rad-focus-color:var(--rad-slider-focus-color)] focus-visible:[--_rad-focus-width:var(--rad-slider-focus-width)] focus-visible:[--_rad-focus-offset:var(--rad-slider-focus-offset)] focus-visible:[--_rad-focus-style:var(--rad-slider-focus-style)]',
  'data-invalid:[--_rad-slider-track:var(--rad-slider-invalid-track,var(--rad-color-invalid,oklch(0.56_0.19_25)))]',
  'disabled:cursor-not-allowed',
  'disabled:[--_rad-slider-track:var(--rad-slider-disabled-track,var(--rad-color-disabled-border,oklch(0.88_0.005_286)))]',
  'disabled:[--_rad-slider-thumb:var(--rad-slider-disabled-thumb,var(--rad-color-muted-foreground,oklch(0.45_0.01_286)))]',
  '[&::-webkit-slider-runnable-track]:[block-size:var(--_rad-slider-track-size)]',
  '[&::-webkit-slider-runnable-track]:[inline-size:100%]',
  '[&::-webkit-slider-runnable-track]:box-border',
  '[&::-webkit-slider-runnable-track]:rounded-[var(--_rad-slider-track-radius)]',
  '[&::-webkit-slider-runnable-track]:[corner-shape:var(--_rad-slider-corner-shape)]',
  '[&::-webkit-slider-thumb]:appearance-none',
  '[&::-webkit-slider-thumb]:box-border',
  '[&::-webkit-slider-thumb]:[inline-size:var(--_rad-slider-thumb-width)]',
  '[&::-webkit-slider-thumb]:[block-size:var(--_rad-slider-thumb-height)]',
  '[&::-webkit-slider-thumb]:[margin-block-start:calc((var(--_rad-slider-track-size)_-_var(--_rad-slider-thumb-height))/2_-_var(--_rad-slider-track-border))]',
  '[&::-webkit-slider-thumb]:rounded-[var(--rad-slider-thumb-radius,var(--rad-control-radius,0.5rem))]',
  '[&::-webkit-slider-thumb]:[corner-shape:var(--_rad-slider-corner-shape)]',
  '[&::-webkit-slider-thumb]:[border-width:var(--rad-slider-thumb-border-width,0px)]',
  '[&::-webkit-slider-thumb]:[border-style:var(--_rad-slider-thumb-border-style)]',
  '[&::-webkit-slider-thumb]:[border-color:var(--rad-slider-thumb-border-color,var(--_rad-slider-thumb))]',
  '[&::-webkit-slider-thumb]:bg-[var(--_rad-slider-thumb)]',
  '[&::-webkit-slider-thumb]:[clip-path:var(--_physis-slider-thumb-clip,none)]',
  '[&::-webkit-slider-thumb]:[box-shadow:var(--_physis-slider-thumb-shadow,var(--rad-slider-thumb-shadow,var(--rad-control-indicator-thumb-shadow,none)))]',
  '[&::-moz-range-track]:[block-size:var(--_rad-slider-track-size)]',
  '[&::-moz-range-track]:[inline-size:100%]',
  '[&::-moz-range-track]:box-border',
  '[&::-moz-range-track]:rounded-[var(--_rad-slider-track-radius)]',
  '[&::-moz-range-track]:[corner-shape:var(--_rad-slider-corner-shape)]',
  '[&::-moz-range-thumb]:box-border',
  '[&::-moz-range-thumb]:[inline-size:var(--_rad-slider-thumb-width)]',
  '[&::-moz-range-thumb]:[block-size:var(--_rad-slider-thumb-height)]',
  '[&::-moz-range-thumb]:rounded-[var(--rad-slider-thumb-radius,var(--rad-control-radius,0.5rem))]',
  '[&::-moz-range-thumb]:[corner-shape:var(--_rad-slider-corner-shape)]',
  '[&::-moz-range-thumb]:[border-width:var(--rad-slider-thumb-border-width,0px)]',
  '[&::-moz-range-thumb]:[border-style:var(--_rad-slider-thumb-border-style)]',
  '[&::-moz-range-thumb]:[border-color:var(--rad-slider-thumb-border-color,var(--_rad-slider-thumb))]',
  '[&::-moz-range-thumb]:bg-[var(--_rad-slider-thumb)]',
  '[&::-moz-range-thumb]:[clip-path:var(--_physis-slider-thumb-clip,none)]',
  '[&::-moz-range-thumb]:[box-shadow:var(--_physis-slider-thumb-shadow,var(--rad-slider-thumb-shadow,var(--rad-control-indicator-thumb-shadow,none)))]'
].join(' ')

const nativeTrackClass = [
  focusRingClass,
  'rounded-[var(--rad-control-radius,0.5rem)] [corner-shape:var(--rad-control-corner-shape,round)]',
  '[&::-webkit-slider-runnable-track]:bg-[var(--_rad-slider-track)]',
  '[&::-webkit-slider-runnable-track]:[border:var(--_rad-slider-track-border)_var(--rad-control-border-style,solid)_var(--rad-color-border,oklch(0.885_0.005_286))]',
  '[&::-webkit-slider-runnable-track]:[box-shadow:var(--rad-control-track-shadow,none)]',
  '[&::-moz-range-track]:bg-[var(--_rad-slider-track)]',
  '[&::-moz-range-track]:[border:var(--_rad-slider-track-border)_var(--rad-control-border-style,solid)_var(--rad-color-border,oklch(0.885_0.005_286))]',
  '[&::-moz-range-track]:[box-shadow:var(--rad-control-track-shadow,none)]',
  'forced-colors:appearance-auto',
  'forced-colors:[&::-webkit-slider-runnable-track]:[all:revert]',
  'forced-colors:[&::-webkit-slider-thumb]:[all:revert]',
  'forced-colors:[&::-moz-range-track]:[all:revert]',
  'forced-colors:[&::-moz-range-thumb]:[all:revert]'
].join(' ')

export type SliderProps = Omit<
  ComponentProps<'input'>,
  | 'type'
  | 'role'
  | 'value'
  | 'defaultValue'
  | 'checked'
  | 'defaultChecked'
  | 'required'
  | 'readOnly'
  | 'aria-required'
  | 'aria-orientation'
  | 'aria-valuenow'
  | 'aria-valuemin'
  | 'aria-valuemax'
  | 'size'
  | 'children'
  | 'style'
> &
  ValueOwner<number> &
  (
    | { stops?: undefined }
    | {
        /**
         * The only values the slider takes, placed along the min to max track by value. A drag
         * snaps to the nearest stop. Arrow keys move to the adjacent stop, Page keys to the stop
         * nearest a tenth of the track away (at least one stop), and Home and End to the first
         * and last stop. min and max default to the first and last stop, and a stop outside
         * them throws. A defaultValue between stops starts at the nearest one; a controlled
         * value shows as given. onChange and onValueChange fire only when the value moves to
         * another stop, and the input already holds that stop. With snapOnRelease, a drag
         * reports values between stops, then the nearest stop on release.
         */
        stops?: readonly number[]
        step?: undefined
      }
  ) & {
    /** Receives the new number on each change. Native onChange still fires first. */
    onValueChange?: (value: number) => void
    /** Drag continuously and apply the configured step or stops when the pointer is released. */
    snapOnRelease?: boolean
    orientation?: Orientation
    controlSize?: ControlSize
    /** Native input styles, including slider track/thumb theme variables. */
    style?: ThemeStyle
    /** Additional composed identities; the slider token is always retained. */
    'data-slot'?: string
  }

function rangeBound(attribute: string, fallback: number) {
  const value = Number(attribute)
  return /^-?(?:[0-9]+(?:\.[0-9]+)?|\.[0-9]+)(?:[eE][+-]?[0-9]+)?$/.test(attribute) &&
    Number.isFinite(value)
    ? value
    : fallback
}

function writeRangeAttribute(
  input: HTMLInputElement,
  name: 'step' | 'value',
  value: string | null
) {
  if (value === null) input.removeAttribute(name)
  else input.setAttribute(name, value)
}

/** Sorted stops and the track they sit on, with min and max parsed as the input parses them. */
function stopTrack(stops: readonly number[], min: SliderProps['min'], max: SliderProps['max']) {
  const sorted = [...new Set(stops)].sort((a, b) => a - b)
  const low = rangeBound(String(min ?? sorted[0]), 0)
  const high = Math.max(low, rangeBound(String(max ?? sorted.at(-1)), 100))
  if (!sorted.length || sorted.some(stop => !Number.isFinite(stop) || stop < low || stop > high))
    throw new RangeError('Slider stops must be one or more finite numbers within min and max.')
  return { stops: sorted, min: low, max: high }
}

/** The stop closest to a point; the lower stop wins a tie. */
function nearestStop(stops: readonly number[], point: number) {
  return stops.reduce((best, stop) =>
    Math.abs(stop - point) < Math.abs(best - point) ? stop : best
  )
}

function adjacentStop(stops: readonly number[], current: number, direction: 1 | -1) {
  return (
    (direction > 0
      ? stops.find(stop => stop > current)
      : stops.filter(stop => stop < current).at(-1)) ?? current
  )
}

/** Like a native Page key, move a tenth of the track, but always at least one stop. */
function pageStop(stops: readonly number[], current: number, direction: 1 | -1, span: number) {
  const adjacent = adjacentStop(stops, current, direction)
  const far = nearestStop(stops, current + (direction * span) / 10)
  return direction * (far - adjacent) > 0 ? far : adjacent
}

type StopKey = (stops: readonly number[], current: number, span: number) => number
const stopKeys = new Map<string, StopKey>([
  ['ArrowUp', (stops, current) => adjacentStop(stops, current, 1)],
  ['ArrowRight', (stops, current) => adjacentStop(stops, current, 1)],
  ['ArrowDown', (stops, current) => adjacentStop(stops, current, -1)],
  ['ArrowLeft', (stops, current) => adjacentStop(stops, current, -1)],
  ['PageUp', (stops, current, span) => pageStop(stops, current, 1, span)],
  ['PageDown', (stops, current, span) => pageStop(stops, current, -1, span)],
  ['Home', stops => stops[0]!],
  ['End', stops => stops.at(-1)!]
])
const mirroredKeys: Record<string, string> = { ArrowLeft: 'ArrowRight', ArrowRight: 'ArrowLeft' }

function useSliderDrag(
  snap: boolean,
  step: SliderProps['step'],
  controlled: boolean,
  disabled?: boolean,
  stops?: readonly number[]
) {
  const drag = useRef<{
    step: string | null
    finish: (step: string | null) => void
    cancel: () => void
  } | null>(null)
  const stepAttribute = step == null ? null : String(step)

  useLayoutEffect(() => {
    const active = drag.current
    if (active && (!snap || disabled || stepAttribute !== active.step)) active.finish(stepAttribute)
  }, [snap, stepAttribute, disabled])
  useLayoutEffect(() => () => drag.current?.cancel(), [])

  const start = (event: PointerEvent<HTMLInputElement>) => {
    const input = event.currentTarget
    if (
      !snap ||
      drag.current ||
      !event.isPrimary ||
      event.button !== 0 ||
      input.matches(':disabled') ||
      (!stops && input.step.toLowerCase() === 'any')
    )
      return
    const view = input.ownerDocument.defaultView!
    const controller = new view.AbortController()
    const startStep = input.getAttribute('step')
    const stepBase = input.getAttribute('value')
    const pointerId = event.pointerId
    const dispose = () => {
      controller.abort()
      drag.current = null
    }
    const finish = (nextStep: string | null) => {
      dispose()
      const draft = input.valueAsNumber
      // If min is absent, the native step grid is based on the value attribute.
      // A controlled owner may have updated that attribute during the drag.
      const restoreStepBase =
        controlled &&
        nextStep?.toLowerCase() !== 'any' &&
        !Number.isFinite(rangeBound(input.min, NaN))
      if (restoreStepBase) writeRangeAttribute(input, 'value', stepBase)
      writeRangeAttribute(input, 'step', nextStep)
      input.valueAsNumber = stops ? nearestStop(stops, draft) : draft
      if (input.valueAsNumber === draft) {
        if (restoreStepBase) writeRangeAttribute(input, 'value', input.value)
        return
      }
      input.dispatchEvent(new view.Event('input', { bubbles: true, composed: true }))
      input.dispatchEvent(new view.Event('change', { bubbles: true }))
    }
    const end = (event: globalThis.PointerEvent) => {
      if (event.pointerId === pointerId) finish(startStep)
    }
    const options = { capture: true, signal: controller.signal }
    drag.current = {
      step: startStep,
      finish,
      cancel: () => {
        dispose()
        writeRangeAttribute(input, 'step', startStep)
      }
    }
    input.step = 'any'
    view.addEventListener('pointerup', end, options)
    view.addEventListener('pointercancel', end, options)
    view.addEventListener('blur', () => finish(startStep), { signal: controller.signal })
  }
  return [start, drag] as const
}

/** Horizontal RTL keys move the thumb in the pressed direction across browsers. */
function stepRtl(event: KeyboardEvent<HTMLInputElement>) {
  const input = event.currentTarget
  if (
    (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') ||
    event.altKey ||
    event.ctrlKey ||
    event.metaKey ||
    event.nativeEvent.isComposing ||
    input.matches(':disabled')
  )
    return
  const view = input.ownerDocument.defaultView!
  if (view.getComputedStyle(input).direction !== 'rtl') return

  event.preventDefault()
  const previous = input.value
  const direction = event.key === 'ArrowLeft' ? 1 : -1
  if (input.step.toLowerCase() === 'any') {
    // Continuous ranges have no step for stepUp. Move one percent of the interval.
    const min = rangeBound(input.min, 0)
    const max = Math.max(min, rangeBound(input.max, 100))
    const span = max - min
    const step = Number.isFinite(span) ? span / 100 : max / 100 - min / 100
    input.valueAsNumber = Math.max(
      min,
      Math.min(max, addDecimal(input.valueAsNumber, step * direction))
    )
  } else {
    input.stepUp(direction)
  }
  if (input.value !== previous) {
    input.dispatchEvent(new view.Event('input', { bubbles: true, composed: true }))
    input.dispatchEvent(new view.Event('change', { bubbles: true }))
  }
}

/** Keys move between stops. Horizontal RTL arrows follow the thumb, as in stepRtl. */
function stepStops(
  stops: readonly number[],
  vertical: boolean,
  event: KeyboardEvent<HTMLInputElement>
) {
  const input = event.currentTarget
  if (
    event.altKey ||
    event.ctrlKey ||
    event.metaKey ||
    event.nativeEvent.isComposing ||
    input.matches(':disabled')
  )
    return
  const view = input.ownerDocument.defaultView!
  const rtl = !vertical && view.getComputedStyle(input).direction === 'rtl'
  const move = stopKeys.get(rtl ? (mirroredKeys[event.key] ?? event.key) : event.key)
  if (!move) return
  event.preventDefault()
  const min = rangeBound(input.min, 0)
  const current = input.valueAsNumber
  const next = move(stops, current, Math.max(min, rangeBound(input.max, 100)) - min)
  if (next === current) return
  input.valueAsNumber = next
  input.dispatchEvent(new view.Event('input', { bubbles: true, composed: true }))
  input.dispatchEvent(new view.Event('change', { bubbles: true }))
}

/** One native range input owns numeric selection, pointer input and forms. */
export function Slider(props: SliderProps) {
  return (
    <SliderControl
      {...props}
      effectiveBounds={undefined}
      showTrack
    />
  )
}

/** Private host shared with RangeSlider, which has dependent accessible bounds. */
export function SliderControl({
  className,
  controlSize = 'medium',
  orientation = 'horizontal',
  onChange,
  onKeyDown,
  onPointerDown,
  onValueChange,
  snapOnRelease = false,
  stops,
  step = stops || snapOnRelease ? 'any' : undefined,
  id,
  disabled,
  'aria-describedby': ariaDescribedBy,
  'aria-invalid': ariaInvalid,
  'data-slot': slot,
  effectiveBounds,
  showTrack,
  ...props
}: SliderProps & { effectiveBounds?: readonly [number, number]; showTrack: boolean }) {
  const controlled = useNativeOwner('Slider', props.value, props.defaultValue)
  for (const value of [props.value, props.defaultValue]) {
    if (value !== undefined && !Number.isFinite(value))
      throw new TypeError('Slider values must be finite numbers.')
  }
  const { role: _role, ...nativeProps }: ComponentProps<'input'> = props
  // Range always has a numeric value; required/readOnly do not apply to it.
  const {
    required: _required,
    'aria-required': _ariaRequired,
    ...control
  } = useFieldControl({
    id,
    disabled,
    'aria-describedby': ariaDescribedBy,
    'aria-invalid': ariaInvalid
  })
  const track = stops && stopTrack(stops, props.min, props.max)
  // The stop the input showed before a drag, so a drag reports each stop it reaches once.
  const shown = useRef(NaN)
  // While a pointer is down, a change lands on the stop nearest the pointer.
  const pressed = useRef<AbortController | null>(null)
  useLayoutEffect(() => () => pressed.current?.abort(), [])
  const [startDrag, drag] = useSliderDrag(
    showTrack && snapOnRelease,
    step,
    controlled,
    control.disabled,
    track?.stops
  )
  const pointerDown =
    showTrack && snapOnRelease ? composeAction(onPointerDown, startDrag) : onPointerDown
  const keyDown = track
    ? (event: KeyboardEvent<HTMLInputElement>) =>
        stepStops(track.stops, orientation === 'vertical', event)
    : orientation === 'horizontal'
      ? stepRtl
      : undefined
  return (
    <input
      {...nativeProps}
      {...control}
      {...(track && {
        min: track.min,
        max: track.max,
        defaultValue: controlled
          ? undefined
          : nearestStop(track.stops, props.defaultValue ?? (track.min + track.max) / 2)
      })}
      step={step}
      onKeyDown={composeAction(onKeyDown, keyDown)}
      onPointerDown={event => {
        const input = event.currentTarget
        shown.current = input.valueAsNumber
        if (track && !pressed.current) {
          const view = input.ownerDocument.defaultView!
          const release = new view.AbortController()
          const end = (up: globalThis.PointerEvent) => {
            if (up.pointerId !== event.pointerId) return
            release.abort()
            pressed.current = null
          }
          for (const type of ['pointerup', 'pointercancel'] as const)
            view.addEventListener(type, end, { capture: true, signal: release.signal })
          pressed.current = release
        }
        pointerDown?.(event)
      }}
      onChange={event => {
        const input = event.currentTarget
        if (track && !drag.current) {
          const raw = input.valueAsNumber
          const previous = controlled
            ? props.value!
            : Number.isFinite(shown.current)
              ? shown.current
              : Number(input.defaultValue)
          // An assistive technology steps by a small amount and would round back to the stop it
          // left, so without a pointer the value moves on to the next stop that way.
          const stop = track.stops.includes(raw)
            ? raw
            : pressed.current
              ? nearestStop(track.stops, raw)
              : adjacentStop(track.stops, previous, raw > previous ? 1 : -1)
          // A key already lands on a new stop; a snapped drag can round back to the stop it
          // left. The value setter keeps React's change tracking on the stop, so a native event
          // at the same raw position still arrives here.
          if (stop !== raw) {
            input.value = String(stop)
            if (stop === previous || stop === shown.current) return
          }
        }
        shown.current = input.valueAsNumber
        onChange?.(event)
        onValueChange?.(input.valueAsNumber)
      }}
      className={cn(
        sliderClass,
        showTrack ? nativeTrackClass : '[--_rad-slider-track-border:0px]',
        controlMetrics({ controlSize }),
        orientation === 'vertical'
          ? 'h-[var(--rad-slider-length,12rem)] w-[var(--rad-slider-height,var(--_rad-control-height))] [writing-mode:vertical-lr] [direction:rtl]'
          : 'h-[var(--rad-slider-height,var(--_rad-control-height))] w-[var(--rad-slider-length,100%)]',
        className
      )}
      data-slot={joinIds('slider', slot)}
      data-control-size={controlSize}
      data-orientation={orientation}
      type="range"
      required={undefined}
      readOnly={undefined}
      aria-required={undefined}
      aria-orientation={orientation}
      aria-valuenow={undefined}
      aria-valuemin={effectiveBounds?.[0]}
      aria-valuemax={effectiveBounds?.[1]}
    />
  )
}
