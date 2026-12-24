'use client'

import {
  useEffect,
  useEffectEvent,
  useId,
  useRef,
  useState,
  type ComponentProps,
  type ReactNode
} from 'react'
import { cn } from 'cn'
import { joinIds } from '../../internal/ids.js'
import { useLocale } from '../../react/useLocale.js'
import { useNativeOwner, type StateOwner, type ValueOwner } from '../../react/useNativeOwner.js'
import type { ControlSize, PartStyle } from '../../presentation.js'
import type { ThemeStyle } from '../../themes/defineTheme.js'
import { Button } from '../Button/Button.js'
import { WithoutField } from '../Field/Field.js'
import { StandardIcon } from '../IconProvider/IconProvider.js'
import { Slider } from '../Slider/Slider.js'
import { formatClock, formatSpokenTime } from '../shared/clockTime.js'
import { controlMetrics } from '../shared/controlStyles.js'
import { PauseIcon, PlayIcon, playbackFrameClass, playbackTimeClass } from '../shared/playback.js'

/** `complete` is reached at `duration`; starting again then begins from zero. */
export type TimerState = 'paused' | 'running' | 'complete'

export type TimerProps = Omit<
  ComponentProps<'div'>,
  'children' | 'defaultValue' | 'style' | 'role' | 'aria-label' | 'aria-labelledby'
> &
  ValueOwner<number> &
  StateOwner<'running', boolean> & {
    /** What is being timed. */
    label: ReactNode
    /** Length in seconds. */
    duration: number
    /** Elapsed seconds, with fractions, on every frame while the timer runs and on every seek. */
    onValueChange?: (value: number) => void
    onRunningChange?: (running: boolean) => void
    /** Name of the toggle while the timer is stopped. The name switches, so the change is announced. */
    startLabel: string
    /** Name of the toggle while the timer runs. */
    pauseLabel: string
    /** Name of the scrubber, such as `Elapsed time`. */
    seekLabel: string
    disabled?: boolean
    /** Formats the time display; defaults to the closest `LocaleProvider`. */
    locale?: string
    controlSize?: ControlSize
    parts?: { label?: PartStyle; toggle?: PartStyle; scrubber?: PartStyle; time?: PartStyle }
    style?: ThemeStyle
    'data-slot'?: string
  }

/**
 * Counts seconds up to `duration`: a start/pause toggle, a scrubber built on `Slider`, and the
 * elapsed and total time in the locale's digits. It reads the clock rather than counting frames,
 * so a slow or hidden page catches up instead of losing time.
 *
 * While it runs, a scrubber focused by keyboard keeps its value until it seeks, pauses or ends,
 * so a screen reader is not interrupted by each second.
 */
export function Timer({
  label,
  duration,
  value,
  defaultValue,
  onValueChange,
  running,
  defaultRunning,
  onRunningChange,
  startLabel,
  pauseLabel,
  seekLabel,
  disabled = false,
  locale: localeProp,
  controlSize = 'medium',
  parts,
  className,
  ...props
}: TimerProps) {
  if (!startLabel?.trim() || !pauseLabel?.trim() || !seekLabel?.trim())
    throw new TypeError('Timer requires nonempty startLabel, pauseLabel and seekLabel.')
  if (!Number.isFinite(duration) || duration <= 0)
    throw new RangeError('Timer duration must be positive and finite.')
  const valueControlled = useNativeOwner('Timer value', value, defaultValue)
  const runningControlled = useNativeOwner('Timer running', running, defaultRunning)
  const [ownValue, setOwnValue] = useState(defaultValue ?? 0)
  const [ownRunning, setOwnRunning] = useState(defaultRunning ?? false)
  const [heldValue, setHeldValue] = useState<number | null>(null)
  const labelId = useId()
  const timeId = useId()
  const locale = useLocale(localeProp)

  const raw = valueControlled ? value! : ownValue
  const elapsed = Number.isFinite(raw) ? Math.min(duration, Math.max(0, raw)) : 0
  const complete = elapsed >= duration
  const started = runningControlled ? running! : ownRunning
  const active = started && !complete && !disabled
  const state: TimerState = active ? 'running' : complete ? 'complete' : 'paused'

  const changeValue = (next: number) => {
    if (!valueControlled) setOwnValue(next)
    onValueChange?.(next)
  }
  const changeRunning = (next: boolean) => {
    if (!runningControlled) setOwnRunning(next)
    onRunningChange?.(next)
  }

  // Moves a held value; a scrubber that is not focused holds none.
  const hold = (next: number) => setHeldValue(previous => (previous === null ? null : next))

  // The moment the count started from and its value then, so frames never add up rounding.
  const count = useRef({ from: 0, at: 0, last: 0, seen: 0 })
  const countFrom = (from: number, seen = from) => {
    count.current = { from, at: performance.now(), last: from, seen }
  }
  const tick = useEffectEvent(() => {
    // The owner may store whole seconds or render late, so only a step back, or a jump of a
    // second or more since the last frame, is a change of its own.
    const { last, seen } = count.current
    if (elapsed < seen || (elapsed !== seen && Math.abs(elapsed - last) >= 1)) countFrom(elapsed)
    const { from, at } = count.current
    const next = Math.min(duration, from + (performance.now() - at) / 1000)
    count.current.last = next
    count.current.seen = elapsed
    if (next !== elapsed) changeValue(next)
    if (next >= duration) {
      hold(next)
      changeRunning(false)
    }
  })
  const begin = useEffectEvent(() => countFrom(elapsed))
  useEffect(() => {
    if (!active) return
    begin()
    let frame = requestAnimationFrame(function next() {
      tick()
      frame = requestAnimationFrame(next)
    })
    return () => cancelAnimationFrame(frame)
  }, [active])

  // A seek to the end or a shorter duration also ends the count, so moving back does not resume it.
  const stop = useEffectEvent(() => changeRunning(false))
  // Set by a start at the end, until the owner has stored the value it went back to.
  const restarting = useRef(false)
  useEffect(() => {
    if (!complete) restarting.current = false
    if (!started || !complete) return
    if (!restarting.current) {
      // oxlint-disable-next-line react/set-state-in-effect -- The owner hears of the end once, however it was reached.
      stop()
      return
    }
    const late = setTimeout(() => {
      restarting.current = false
      stop()
    }, 1000)
    return () => clearTimeout(late)
  }, [started, complete])

  const shown = active ? (heldValue ?? elapsed) : elapsed
  const withHours = duration >= 3600

  return (
    <div
      {...props}
      // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- A fieldset would add form semantics; the group only names the timer.
      role="group"
      aria-labelledby={labelId}
      data-slot={joinIds('timer', props['data-slot'])}
      data-state={state}
      data-control-size={controlSize}
      className={cn(
        'grid w-full min-w-0 max-w-full gap-[var(--rad-timer-label-gap,0.375rem)]',
        controlMetrics({ controlSize }),
        className
      )}
    >
      <span
        id={labelId}
        data-slot="timer-label"
        className={cn('min-w-0 [overflow-wrap:anywhere]', parts?.label?.className)}
        style={parts?.label?.style}
      >
        {label}
      </span>
      <div
        data-slot="timer-bar"
        className={cn(
          'flex min-w-0 items-center gap-[var(--rad-audio-player-gap,0.5rem)]',
          playbackFrameClass
        )}
      >
        <Button
          variant="ghost"
          tone="neutral"
          iconOnly
          controlSize={controlSize}
          disabled={disabled}
          aria-label={active ? pauseLabel : startLabel}
          data-slot="timer-toggle"
          className={cn('[&>svg]:scale-75', parts?.toggle?.className)}
          style={parts?.toggle?.style}
          onClick={() => {
            restarting.current = complete
            if (complete) changeValue(0)
            hold(complete ? 0 : elapsed)
            changeRunning(!active)
          }}
        >
          <StandardIcon
            name={active ? 'pause' : 'play'}
            fallback={active ? <PauseIcon /> : <PlayIcon />}
          />
        </Button>
        <WithoutField>
          <Slider
            min={0}
            max={duration}
            step="any"
            value={shown}
            disabled={disabled}
            controlSize={controlSize}
            aria-label={seekLabel}
            aria-valuetext={formatSpokenTime(shown, locale)}
            aria-describedby={timeId}
            data-slot="timer-scrubber"
            className={cn('min-w-16 flex-1 basis-24', parts?.scrubber?.className)}
            style={parts?.scrubber?.style}
            onFocus={event => {
              if (event.currentTarget.matches(':focus-visible')) setHeldValue(elapsed)
            }}
            onBlur={() => setHeldValue(null)}
            onKeyDown={event => {
              // Keys step from the running time, not the held one.
              if (heldValue !== null) event.currentTarget.value = String(elapsed)
            }}
            onValueChange={next => {
              // The owner may round what it stores, which is no step back.
              countFrom(next, -Infinity)
              hold(next)
              changeValue(next)
            }}
          />
        </WithoutField>
        <span
          id={timeId}
          role="timer"
          aria-labelledby={labelId}
          data-slot="timer-time"
          className={cn(playbackTimeClass, parts?.time?.className)}
          style={parts?.time?.style}
        >
          <bdi>{formatClock(elapsed, locale, withHours)}</bdi> /{' '}
          <bdi>{formatClock(duration, locale, withHours)}</bdi>
        </span>
      </div>
    </div>
  )
}
