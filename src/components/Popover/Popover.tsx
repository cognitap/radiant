'use client'

import {
  createContext,
  useContext,
  useId,
  useRef,
  useState,
  type ComponentProps,
  type ReactNode,
  type RefObject
} from 'react'
import { createPortal } from 'react-dom'
import { Button, type ButtonProps, type ButtonRenderProps } from '../Button/Button.js'
import { cn } from 'cn'
import { composeAction } from '../../internal/events.js'
import { joinIds } from '../../internal/ids.js'
import {
  anchorElement,
  htmlParent,
  type PopoverSide,
  type PopoverAlign,
  type PopoverAnchor
} from '../../internal/popover.js'
import type { WithoutToggle } from '../../internal/types.js'
import { useControllableState } from '../../react/useControllableState.js'
import { useComposedRefs } from '../../react/useComposedRefs.js'
import type { StateOwner } from '../../react/useNativeOwner.js'
import { usePopoverSurface } from '../../react/usePopoverSurface.js'
import { usePortalMarker } from '../../react/usePortalMarker.js'
import { useTransitionHost } from '../../motion/host.js'
import type { ThemeStyle } from '../../themes/defineTheme.js'
import { scrollbarClass } from '../shared/scrollbarStyles.js'

export type {
  PopoverSide,
  PopoverAlign,
  PopoverAnchor,
  PopoverAnchorRect
} from '../../internal/popover.js'
import { focusRingClass } from '../shared/focusStyles.js'
export type PopoverProps = StateOwner<'open', boolean> & {
  onOpenChange?: (open: boolean) => void
  /** Positions against this element or rect instead of the trigger. */
  anchor?: PopoverAnchor | null
  children?: ReactNode
}
export type PopoverState = { open: boolean; setOpen: (open: boolean) => void; contentId: string }
type Context = PopoverState & {
  anchorPoint?: { x: number; y: number }
  anchor?: PopoverAnchor | null
  trigger: HTMLElement | null
  setTrigger: (node: HTMLElement | null) => void
  content: RefObject<HTMLDivElement | null>
  restoreFocus: RefObject<boolean>
  close: (restore: boolean) => void
}
const PopoverContext = createContext<Context | null>(null)
export function usePopover(): PopoverState | null {
  return useContext(PopoverContext)
}
/** Private native-anchor seam for composed surface families; absent from package exports. */
export function usePopoverContext() {
  const value = useContext(PopoverContext)
  if (!value) throw new Error('Popover parts must render inside Popover.')
  return value
}
export function Popover(props: PopoverProps) {
  return (
    <PopoverRoot
      {...props}
      anchorPoint={undefined}
    />
  )
}
/** Private pointer anchor for composed context menus; the real source retains focus ownership. */
export function PopoverRoot({
  open,
  defaultOpen,
  onOpenChange,
  children,
  anchor,
  anchorPoint
}: PopoverProps & { anchorPoint?: { x: number; y: number } }) {
  const state = useControllableState({
    name: 'Popover',
    value: open,
    defaultValue: defaultOpen,
    initialValue: false,
    onChange: onOpenChange
  })
  const contentId = useId()
  const [trigger, setTrigger] = useState<HTMLElement | null>(null)
  const content = useRef<HTMLDivElement>(null)
  const restoreFocus = useRef(true)
  const setOpen = (next: boolean) => {
    restoreFocus.current = true
    state.request(next)
  }
  const close = (restore: boolean) => {
    restoreFocus.current = restore
    state.request(false)
  }
  return (
    <PopoverContext.Provider
      value={{
        open: state.value,
        setOpen,
        contentId,
        anchorPoint,
        anchor,
        trigger,
        setTrigger,
        content,
        restoreFocus,
        close
      }}
    >
      {children}
    </PopoverContext.Provider>
  )
}

export type PopoverTriggerProps = WithoutToggle<ButtonProps>
export type PopoverCloseProps = WithoutToggle<ButtonProps>
export type PopoverRenderProps = ButtonRenderProps
export type PopoverPortalProps = { children?: ReactNode }
export type PopoverContentProps = Omit<ComponentProps<'div'>, 'style' | 'popover' | 'id'> & {
  style?: ThemeStyle
  'data-slot'?: string
  side?: PopoverSide
  align?: PopoverAlign
  sideOffset?: number
  collisionPadding?: number
  /** Keep focus on the opener by default; optionally focus a descendant on each open. */
  initialFocusRef?: RefObject<HTMLElement | null>
  /** Where focus lands on close; defaults to the trigger, a focusable anchor, then the prior focus. */
  returnFocusRef?: RefObject<HTMLElement | SVGElement | null>
  motion?: 'inherit' | 'off'
}

export function PopoverTrigger({ ref, onClick, ...props }: PopoverTriggerProps) {
  const popover = usePopoverContext()
  const hostRef = useComposedRefs<HTMLButtonElement>(popover.setTrigger, ref)
  return (
    <Button
      {...props}
      ref={hostRef}
      pressed={undefined}
      defaultPressed={undefined}
      onPressedChange={undefined}
      aria-pressed={undefined}
      popoverTarget={undefined}
      popoverTargetAction={undefined}
      aria-controls={popover.contentId}
      aria-expanded={popover.open}
      data-state={popover.open ? 'open' : 'closed'}
      data-slot={joinIds('popover-trigger', props['data-slot'])}
      onClick={composeAction(onClick, () => popover.setOpen(!popover.open))}
    />
  )
}
export function PopoverClose(props: PopoverCloseProps) {
  return (
    <PopoverCloseRoot
      {...props}
      requestClose={undefined}
      closeOnClick={undefined}
    />
  )
}
/** Private close-action policy for composed menus; keeps the real Button and identities. */
export function PopoverCloseRoot({
  onClick,
  requestClose,
  closeOnClick = true,
  ...props
}: PopoverCloseProps & { requestClose?: () => void; closeOnClick?: boolean }) {
  const popover = usePopoverContext()
  return (
    <Button
      {...props}
      pressed={undefined}
      defaultPressed={undefined}
      onPressedChange={undefined}
      aria-pressed={undefined}
      popoverTarget={undefined}
      popoverTargetAction={undefined}
      data-slot={joinIds('popover-close', props['data-slot'])}
      onClick={composeAction(onClick, () => {
        if (closeOnClick) (requestClose ?? (() => popover.close(true)))()
      })}
    />
  )
}
/** The local portal preserves theme, native form ownership and modal ancestry. */
export function PopoverPortal({ children }: PopoverPortalProps) {
  const popover = usePopoverContext()
  const element = anchorElement(popover.anchor)
  const { host, marker } = usePortalMarker(!!popover.anchor && !element)
  // Rich surfaces cannot be inserted into a link's phrasing-only parent (p, span, label).
  const container = (
    popover.trigger?.parentElement ??
    htmlParent(element) ??
    host
  )?.closest<HTMLElement>(
    'div, section, article, aside, main, nav, form, dialog, [popover], li, dd, td, th, fieldset, figure, body'
  )
  return (
    <>
      {marker}
      {container && createPortal(children, container)}
    </>
  )
}

const surfaceClass = [
  'fixed right-auto bottom-auto m-0 box-border min-w-0 overflow-auto overscroll-contain text-start antialiased',
  scrollbarClass,
  '[&:not(:popover-open)]:hidden!',
  'left-[var(--_rad-popover-left,0px)] top-[var(--_rad-popover-top,0px)] w-[var(--rad-popover-width,20rem)] max-w-[var(--_rad-popover-max-width,calc(100vw-1rem))] max-h-[var(--_rad-popover-max-height,calc(100dvh-1rem))]',
  'grid grid-cols-[minmax(0,1fr)] gap-[var(--rad-popover-gap,var(--rad-surface-gap,1rem))] p-[var(--rad-popover-padding,var(--rad-surface-padding,1.5rem))]',
  'rounded-[var(--rad-popover-radius,var(--rad-surface-radius,0.75rem))] [corner-shape:var(--rad-popover-corner-shape,var(--rad-surface-corner-shape,round))]',
  '[border-width:var(--rad-popover-border-width,var(--rad-surface-border-width,1px))] [border-style:var(--rad-popover-border-style,var(--rad-surface-border-style,solid))] [border-color:var(--rad-popover-border-color,var(--rad-color-border))]',
  'bg-[var(--rad-popover-background,var(--rad-surface-overlay-background,var(--rad-color-surface,white)))] [color:var(--rad-popover-color,var(--rad-color-foreground))] [box-shadow:var(--rad-popover-shadow,var(--rad-surface-overlay-shadow,0_24px_64px_-16px_rgb(0_0_0/0.3)))] [backdrop-filter:var(--rad-popover-backdrop-filter,var(--rad-surface-backdrop-filter,none))]',
  'font-[family-name:var(--rad-typography-roles-ui-body-family,system-ui,sans-serif)] text-[length:var(--rad-typography-roles-ui-body-size,0.875rem)] font-[number:var(--rad-typography-roles-ui-body-weight,400)] leading-[var(--rad-typography-roles-ui-body-line-height,1.5)] tracking-[var(--rad-typography-roles-ui-body-letter-spacing,-0.011em)]',
  focusRingClass,
  'focus-visible:[--_rad-focus-color:var(--rad-popover-focus-color)] focus-visible:[--_rad-focus-width:var(--rad-popover-focus-width)] focus-visible:[--_rad-focus-offset:var(--rad-popover-focus-offset)] focus-visible:[--_rad-focus-style:var(--rad-popover-focus-style)]',
  'transition-colors duration-[var(--rad-motion-color-duration,150ms)] motion-reduce:transition-none',
  'forced-colors:border-[CanvasText] forced-colors:bg-[Canvas] forced-colors:text-[CanvasText]'
].join(' ')

export function PopoverContent(props: PopoverContentProps) {
  return (
    <PopoverContentRoot
      {...props}
      onFocusOutside={undefined}
    />
  )
}
/** Private focus-leave timing seam; native pointer/Escape dismissal stays shared. */
export function PopoverContentRoot({
  onFocusOutside,
  returnFocusRef,
  ref,
  className,
  side = 'bottom',
  align = 'start',
  sideOffset = 8,
  collisionPadding = 8,
  initialFocusRef,
  motion = 'inherit',
  ...props
}: PopoverContentProps & { onFocusOutside?: () => void }) {
  const popover = usePopoverContext()
  if (![sideOffset, collisionPadding].every(value => Number.isFinite(value) && value >= 0))
    throw new TypeError('Popover offsets and padding must be finite, nonnegative numbers.')
  const hostRef = useComposedRefs(popover.content, ref)
  const {
    ref: transitionRef,
    active: motionActive,
    off: motionOff
  } = useTransitionHost('popup', hostRef, motion === 'off')
  usePopoverSurface(
    popover.content,
    popover.trigger,
    popover.open,
    popover.close,
    popover.restoreFocus,
    {
      side,
      align,
      sideOffset,
      collisionPadding,
      initialFocusRef,
      returnFocusRef,
      onFocusOutside,
      lang: props.lang,
      dir: props.dir,
      anchorPoint: popover.anchorPoint,
      anchor: popover.anchor
    }
  )
  return (
    <div
      {...props}
      ref={transitionRef}
      id={popover.contentId}
      popover="manual"
      data-slot={joinIds('popover-content', props['data-slot'])}
      data-state={popover.open ? 'open' : 'closed'}
      data-side={side}
      data-align={align}
      data-motion={motion}
      className={cn(
        surfaceClass,
        motionActive &&
          !motionOff &&
          'opacity-[var(--_rad-popup-enter,0)] motion-reduce:opacity-100',
        className
      )}
    />
  )
}
