'use client'

import type { ComponentProps, ReactElement } from 'react'
import { Children, Fragment, isValidElement, useLayoutEffect, useRef, type ReactNode } from 'react'
import { computeAccessibleName, isInaccessible } from 'dom-accessibility-api'
import { useComposedRefs } from '../../react/useComposedRefs.js'
import { callerOwnsPress, springPressClass, offPressClass } from '../../motion/pressPolicy.js'
import { usePressHost } from '../../motion/host.js'
import { actionSelectionInkClass, actionVariants } from '../shared/actionStyles.js'
import type { ButtonVariant, ControlSize, Tone } from '../../presentation.js'
import { Spinner } from '../Spinner/Spinner.js'
import { cn } from 'cn'
import { joinIds } from '../../internal/ids.js'
import { composeAction } from '../../internal/events.js'
import { useControllableState } from '../../react/useControllableState.js'
import type { StateOwner } from '../../react/useNativeOwner.js'
import type { ThemeStyle } from '../../themes/defineTheme.js'

export type { ButtonVariant } from '../../presentation.js'

export type ButtonRenderProps = Omit<ComponentProps<'button'>, 'style'> & {
  style?: ThemeStyle
  'data-slot': string
  'data-variant': ButtonVariant
  'data-tone': Tone
  'data-control-size': ControlSize
}

type PressedOwner =
  | (StateOwner<'pressed', boolean> & {
      onPressedChange?: (pressed: boolean) => void
      'aria-pressed'?: never
    })
  | {
      pressed?: undefined
      defaultPressed?: undefined
      onPressedChange?: undefined
      'aria-pressed'?: ComponentProps<'button'>['aria-pressed']
    }

export type ButtonProps = Omit<ComponentProps<'button'>, 'style' | 'aria-pressed'> &
  PressedOwner & {
    style?: ThemeStyle
    /** Additional composed identities; the button token is always retained. */
    'data-slot'?: string
    /** Forward resolved presentation, children, native attributes and ref to one button host. */
    render?: (props: ButtonRenderProps) => ReactElement
    /** Visual treatment; native submission behavior stays on type. */
    variant?: ButtonVariant
    /** Semantic action palette, independent of treatment. */
    tone?: Tone
    /** Shared action dimensions; defaults to medium. */
    controlSize?: ControlSize
    /** Square action; supply an accessible name for icon-only children. */
    iconOnly?: boolean
    fullWidth?: boolean
    /** Block activation and show progress while preserving focus and the label. */
    pending?: boolean
    /** Requires MotionProvider. Off also suppresses legacy spatial transitions. */
    motion?: 'inherit' | 'off'
  }

/**
 * Puts each run of text children in one span, so the text is an item that can shrink with the
 * button and wrap its words; an anonymous text item would keep its longest word as a minimum.
 */
function wrapText(children: ReactNode): ReactNode {
  const items = Children.toArray(children)
  if (!items.some(item => typeof item === 'string' || typeof item === 'number')) return children
  const out: ReactNode[] = []
  let run: (string | number)[] = []
  const flush = () => {
    if (run.length) out.push(<span key={`text-${out.length}`}>{run.join('')}</span>)
    run = []
  }
  for (const item of items) {
    if (typeof item === 'string' || typeof item === 'number') run.push(item)
    else {
      flush()
      out.push(item)
    }
  }
  flush()
  return out
}

function requireIconButtonName(button: HTMLButtonElement) {
  // A direct label is sufficient unless an ID reference takes precedence.
  if (button.getAttribute('aria-label')?.trim() && !button.getAttribute('aria-labelledby')?.trim())
    return
  if (
    button.isConnected &&
    button.ownerDocument.defaultView &&
    !computeAccessibleName(button, { computedStyleSupportsPseudoElements: true }).trim() &&
    !isInaccessible(button)
  )
    throw new TypeError(
      'An icon-only Button requires an accessible name. Supply aria-label or aria-labelledby.'
    )
}

export function Button({
  render,
  motion = 'inherit',
  ref,
  type = 'button',
  variant = 'solid',
  tone = 'accent',
  controlSize = 'medium',
  iconOnly,
  fullWidth,
  className,
  pending = false,
  pressed,
  defaultPressed,
  onPressedChange,
  onClick,
  children,
  ...props
}: ButtonProps) {
  const toggle =
    pressed !== undefined || defaultPressed !== undefined || onPressedChange !== undefined
  const { value: isPressed, request: requestPressed } = useControllableState({
    name: 'Button pressed',
    value: pressed,
    defaultValue: defaultPressed,
    initialValue: false,
    onChange: onPressedChange
  })
  if (typeof isPressed !== 'boolean') throw new TypeError('Button pressed state must be boolean.')
  const callerOwnsScale = callerOwnsPress(props.style, className)
  const press = usePressHost(ref, motion === 'off' || callerOwnsScale)
  const motionOff = motion === 'off' || press.off
  const spatial = (press.active || motionOff) && !callerOwnsScale
  const host = useRef<HTMLButtonElement>(null)
  const forwardedRef = press.active ? press.ref : ref
  const nameRef = useComposedRefs(host, forwardedRef)
  useLayoutEffect(() => {
    if (iconOnly && host.current) requireIconButtonName(host.current)
  })
  const buttonProps: ButtonRenderProps = {
    ...props,
    ref: iconOnly ? nameRef : forwardedRef,
    onFocus: iconOnly
      ? event => {
          requireIconButtonName(event.currentTarget)
          props.onFocus?.(event)
        }
      : props.onFocus,
    onPointerDown: event => {
      props.onPointerDown?.(event)
      if (!pending && !event.defaultPrevented) press.press(event.nativeEvent)
    },
    onPointerUp: event => {
      props.onPointerUp?.(event)
      press.release(event.nativeEvent)
    },
    onPointerCancel: event => {
      props.onPointerCancel?.(event)
      press.release(event.nativeEvent)
    },
    onPointerLeave: event => {
      props.onPointerLeave?.(event)
      press.release(event.nativeEvent)
    },
    onLostPointerCapture: event => {
      props.onLostPointerCapture?.(event)
      press.release(event.nativeEvent)
    },
    onBlur: event => {
      props.onBlur?.(event)
      press.release()
    },
    onKeyDown: event => {
      props.onKeyDown?.(event)
      if (!pending && !event.defaultPrevented) press.press(event.nativeEvent)
    },
    onKeyUp: event => {
      props.onKeyUp?.(event)
      press.release(event.nativeEvent)
    },
    type,
    'aria-busy': pending || props['aria-busy'],
    'aria-pressed': toggle ? isPressed : props['aria-pressed'],
    'data-slot': joinIds('button', props['data-slot']) ?? 'button',
    'data-variant': variant,
    'data-tone': tone,
    'data-control-size': controlSize,
    className: cn(
      actionVariants({ variant, tone, controlSize, iconOnly, fullWidth }),
      (toggle || props['aria-pressed'] !== undefined) && actionSelectionInkClass,
      'max-w-full',
      'aria-pressed:inset-ring-2 aria-pressed:inset-ring-[color:var(--_rad-action-selection-ink)] forced-colors:aria-pressed:underline forced-colors:aria-pressed:decoration-double',
      spatial && springPressClass,
      motionOff && !callerOwnsScale && offPressClass,
      className
    ),
    onClick: composeAction(
      onClick,
      toggle ? () => requestPressed(current => !current) : undefined,
      event => pending || event.currentTarget.matches(':disabled')
    ),
    children: (
      <>
        <span
          className={cn(
            'inline-flex min-w-0 items-center gap-[0.5em] break-words [&>*]:min-w-0 [&_svg]:shrink-0',
            pending && 'opacity-0 motion-reduce:opacity-100'
          )}
        >
          {wrapText(children)}
        </span>
        {pending ? <PendingMark motion={motionOff ? 'off' : 'inherit'} /> : null}
      </>
    )
  }
  if (!render) return <button {...buttonProps}>{buttonProps.children}</button>
  // oxlint-disable-next-line react/refs -- The render contract forwards refs; it does not read ref.current.
  const element = render(buttonProps)
  if (
    !isValidElement(element) ||
    element.type === Fragment ||
    (typeof element.type === 'string' && element.type !== 'button')
  ) {
    throw new Error(
      'Button render must return one button or a component that forwards props to a button.'
    )
  }
  return element
}

function PendingMark({ motion }: { motion: 'inherit' | 'off' }) {
  return (
    <span
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 flex items-center justify-center motion-reduce:hidden"
    >
      <Spinner
        motion={motion}
        className="size-[1.1em]"
      />
    </span>
  )
}
