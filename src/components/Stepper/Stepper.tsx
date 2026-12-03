'use client'

import { useId, type ComponentProps, type ReactNode } from 'react'
import { cn } from 'cn'
import { requireAccessibleName, type AccessibleName } from '../../internal/accessibleName.js'
import { joinIds } from '../../internal/ids.js'
import type { ControlSize, PartStyle } from '../../presentation.js'
import { useControllableState } from '../../react/useControllableState.js'
import type { ValueOwner } from '../../react/useNativeOwner.js'
import type { ThemeStyle } from '../../themes/defineTheme.js'
import { Button } from '../Button/Button.js'
import { FontAwesomeCheck, StandardIcon } from '../IconProvider/IconProvider.js'
import { controlBorderClass, controlMetrics } from '../shared/controlStyles.js'
import { scrollbarClass } from '../shared/scrollbarStyles.js'

export type StepperStep = {
  /** Stable, unique identifier. */
  value: string
  label: ReactNode
  description?: ReactNode
  disabled?: boolean
  /** Overrides completion inferred from order in linear mode. */
  completed?: boolean
  /** Visible details when this step needs attention. */
  error?: ReactNode
}

const statusText = {
  current: 'Current',
  completed: 'Completed',
  upcoming: 'Upcoming',
  error: 'Needs attention'
} as const

type StepStatus = keyof typeof statusText

export type StepperProps = Omit<
  ComponentProps<'nav'>,
  'children' | 'role' | 'style' | 'aria-current' | 'dangerouslySetInnerHTML'
> &
  AccessibleName &
  ValueOwner<string | null> & {
    steps: readonly StepperStep[]
    onValueChange?: (value: string) => void
    /** Linear mode permits prior steps and the next enabled step. */
    navigation?: 'linear' | 'free'
    orientation?: 'horizontal' | 'vertical'
    controlSize?: ControlSize
    statusLabels?: Partial<Record<StepStatus, string>>
    style?: ThemeStyle
    parts?: {
      list?: PartStyle
      step?: PartStyle
      indicator?: PartStyle
      label?: PartStyle
      description?: PartStyle
      status?: PartStyle
      error?: PartStyle
      connector?: PartStyle
    }
    'data-slot'?: string
  }

const markerClass =
  'z-10 size-[var(--_rad-control-height)] min-h-0 p-0 [--_btn-bg:var(--rad-control-field-background,var(--rad-color-surface))] [--_btn-edge:var(--_rad-control-border)] [--_btn-fg:var(--rad-color-foreground)] font-semibold tabular-nums disabled:cursor-default disabled:opacity-100 forced-colors:[--_btn-bg:Canvas] forced-colors:[--_btn-edge:CanvasText] forced-colors:[--_btn-fg:CanvasText]'

function hasText(content: ReactNode) {
  return content != null && typeof content !== 'boolean' && content !== ''
}

/** A named, ordered navigation list whose selected step is owned by the flow. */
export function Stepper({
  steps,
  value,
  defaultValue,
  onValueChange,
  navigation = 'linear',
  orientation = 'horizontal',
  controlSize = 'medium',
  statusLabels,
  parts,
  className,
  ...props
}: StepperProps) {
  requireAccessibleName('Stepper', props)
  const stepValues = new Set(steps.map(step => step.value))
  if (
    stepValues.size !== steps.length ||
    steps.some(step => typeof step.value !== 'string' || !step.value.trim())
  ) {
    throw new TypeError('Stepper steps must have unique, nonempty values.')
  }
  const firstEnabled = steps.find(step => !step.disabled)?.value
  const selection = useControllableState<string | null>({
    name: 'Stepper value',
    value,
    defaultValue,
    initialValue: firstEnabled ?? null,
    onChange: next => {
      if (next !== null) onValueChange?.(next)
    }
  })
  const id = useId()
  const linear = navigation === 'linear'
  const horizontal = orientation === 'horizontal'
  const currentIndex = steps.findIndex(step => step.value === selection.value)
  const nextIndex = steps.findIndex((step, index) => index > currentIndex && !step.disabled)
  const nativeProps = {
    ...props,
    role: undefined,
    'aria-current': undefined,
    dangerouslySetInnerHTML: undefined
  }

  return (
    <nav
      {...nativeProps}
      data-slot={joinIds('stepper', props['data-slot'])}
      data-orientation={orientation}
      data-navigation={navigation}
      className={cn(
        'min-w-0 max-w-full [color:var(--rad-color-foreground)] font-[family-name:var(--rad-typography-roles-ui-body-family,system-ui,sans-serif)] text-[length:var(--_rad-control-font-size)] leading-[var(--rad-typography-roles-ui-body-line-height,1.5)]',
        controlMetrics({ controlSize }),
        controlBorderClass,
        className
      )}
    >
      <ol
        data-slot="stepper-list"
        className={cn(
          'm-0 min-w-0 list-none p-0',
          horizontal ? 'flex items-stretch overflow-x-auto px-1 py-2' : 'grid px-1',
          horizontal &&
            `${scrollbarClass} rad-scroll-edge [--_rad-scroll-edge-fade:var(--rad-stepper-edge-fade,2rem)]`,
          parts?.list?.className
        )}
        style={parts?.list?.style}
      >
        {steps.map((step, index) => {
          const current = index === currentIndex
          const error = hasText(step.error)
          const completed =
            !error && (step.completed ?? (linear && index < currentIndex && !step.disabled))
          const blocked = step.disabled || (linear && index > currentIndex && index !== nextIndex)
          const status: StepStatus = error
            ? 'error'
            : completed
              ? 'completed'
              : current
                ? 'current'
                : 'upcoming'
          const buttonId = id + '-step-' + index
          const labelId = id + '-label-' + index
          const numberId = !completed && !error ? buttonId + '-number' : undefined
          const statusId = id + '-status-' + index
          const descriptionId = hasText(step.description) ? id + '-description-' + index : undefined
          const errorId = error ? id + '-error-' + index : undefined
          return (
            <li
              key={step.value}
              data-slot="stepper-item"
              data-value={step.value}
              data-state={status}
              data-current={current ? '' : undefined}
              data-completed={completed ? '' : undefined}
              className={cn(
                'relative grid min-w-0 content-start gap-y-1',
                horizontal
                  ? 'min-w-22 flex-1 justify-items-center'
                  : 'grid-cols-[var(--_rad-control-height)_minmax(0,1fr)] gap-x-3 pb-4'
              )}
            >
              {index < steps.length - 1 && (
                <span
                  aria-hidden="true"
                  data-slot="stepper-connector"
                  className={cn(
                    'pointer-events-none absolute [background:var(--rad-color-border)] forced-colors:[background:CanvasText]',
                    // Join the centers so the markers cover the ends throughout a press.
                    horizontal
                      ? 'start-1/2 top-[calc(var(--_rad-control-height)/2_-_0.5px)] h-px w-full'
                      : 'start-[calc(var(--_rad-control-height)/2_-_0.5px)] top-[calc(var(--_rad-control-height)/2)] bottom-[calc(var(--_rad-control-height)/-2)] w-px',
                    completed &&
                      '[background:var(--rad-control-selected-border-color,var(--rad-color-accent))]',
                    parts?.connector?.className
                  )}
                  style={parts?.connector?.style}
                />
              )}
              <Button
                id={buttonId}
                type="button"
                variant="ghost"
                tone="neutral"
                controlSize={controlSize}
                disabled={blocked}
                motion="off"
                aria-current={current ? 'step' : undefined}
                aria-labelledby={joinIds(labelId, numberId)}
                aria-describedby={joinIds(
                  status === 'current' ? undefined : statusId,
                  descriptionId,
                  errorId
                )}
                data-slot="stepper-step stepper-indicator"
                data-state={status}
                data-current={current ? '' : undefined}
                data-completed={completed ? '' : undefined}
                className={cn(
                  markerClass,
                  completed &&
                    '[--_btn-bg:var(--rad-control-selected-background,var(--rad-color-neutral))] [--_btn-edge:var(--rad-control-selected-border-color,var(--rad-color-accent))] [--_btn-fg:var(--rad-control-selected-foreground,var(--rad-color-foreground))]',
                  current &&
                    '[--_btn-bg:var(--rad-color-accent)] [--_btn-edge:var(--rad-color-accent)] [--_btn-fg:var(--rad-color-accent-foreground)] forced-colors:[forced-color-adjust:none] forced-colors:[--_btn-bg:Highlight] forced-colors:[--_btn-edge:Highlight] forced-colors:[--_btn-fg:HighlightText]',
                  error &&
                    (current
                      ? '[--_btn-bg:var(--rad-color-danger)] [--_btn-edge:var(--rad-color-danger)] [--_btn-fg:var(--rad-color-danger-foreground)]'
                      : '[--_btn-edge:var(--rad-color-invalid)] [--_btn-fg:var(--rad-color-invalid)]'),
                  blocked &&
                    !current &&
                    !completed &&
                    !error &&
                    '[--_btn-edge:var(--rad-color-border)] [--_btn-fg:var(--rad-color-muted-foreground)]',
                  parts?.indicator?.className,
                  parts?.step?.className
                )}
                style={{ ...parts?.indicator?.style, ...parts?.step?.style }}
                onClick={() => selection.request(step.value)}
              >
                <span
                  id={numberId}
                  aria-hidden={numberId ? undefined : true}
                >
                  {error ? (
                    '!'
                  ) : completed ? (
                    <StandardIcon
                      name="check"
                      fallback={<FontAwesomeCheck className="size-[1em]" />}
                    />
                  ) : (
                    index + 1
                  )}
                </span>
              </Button>
              <div
                className={cn(
                  'grid min-w-0 gap-0.5 [overflow-wrap:anywhere]',
                  horizontal ? 'px-1 text-center' : 'pt-0.5'
                )}
              >
                <label
                  id={labelId}
                  htmlFor={buttonId}
                  data-slot="stepper-label"
                  className={cn(
                    'min-w-0 font-semibold',
                    blocked
                      ? !current && '[color:var(--rad-color-muted-foreground)]'
                      : 'cursor-pointer',
                    parts?.label?.className
                  )}
                  style={parts?.label?.style}
                >
                  {step.label}
                </label>
                <span
                  id={statusId}
                  data-slot="stepper-status"
                  className={cn('sr-only', parts?.status?.className)}
                  style={parts?.status?.style}
                >
                  {statusLabels?.[status] || statusText[status]}
                </span>
                {descriptionId && (
                  <span
                    id={descriptionId}
                    data-slot="stepper-description"
                    className={cn(
                      'text-xs [color:var(--rad-color-muted-foreground)]',
                      parts?.description?.className
                    )}
                    style={parts?.description?.style}
                  >
                    {step.description}
                  </span>
                )}
                {errorId && (
                  <span
                    id={errorId}
                    data-slot="stepper-error"
                    className={cn(
                      'text-xs [color:var(--rad-color-invalid)]',
                      parts?.error?.className
                    )}
                    style={parts?.error?.style}
                  >
                    {step.error}
                  </span>
                )}
              </div>
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
