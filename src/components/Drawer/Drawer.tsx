'use client'

import { createContext, useContext, useId } from 'react'
import { Button, type ButtonProps } from '../Button/Button.js'
import {
  DialogRoot,
  DialogTrigger,
  DialogContent,
  DialogTitle,
  DialogDescription,
  DialogClose,
  useDialog,
  useDialogFamily,
  type DialogProps,
  type DialogState,
  type DialogTriggerProps,
  type DialogRenderProps,
  type DialogContentProps,
  type DialogTitleProps,
  type DialogDescriptionProps
} from '../Dialog/Dialog.js'
import { cn } from 'cn'
import { composeAction } from '../../internal/events.js'
import { requireAccessibleName, type AccessibleName } from '../../internal/accessibleName.js'
import { joinIds } from '../../internal/ids.js'
import { drawerPoints, type DrawerSide } from '../../internal/drawer.js'
import { useControllableState } from '../../react/useControllableState.js'
import { useDrawerHost } from '../../motion/host.js'
import type { PartStyle } from '../../presentation.js'
import type { StateOwner } from '../../react/useNativeOwner.js'
import { scrollbarClass } from '../shared/scrollbarStyles.js'

export type { DrawerSide } from '../../internal/drawer.js'
export type DrawerProps = DialogProps &
  StateOwner<'snapPoint', number> & {
    /** Distinct visible fractions of Content's maximum size, in (0, 1]. Zero is dismissal. */
    snapPoints?: readonly number[]
    onSnapPointChange?: (snapPoint: number) => void
  }
export type DrawerState = DialogState & {
  snapPoint: number
  snapPoints: readonly number[]
  setSnapPoint(snapPoint: number): void
  snapControlled: boolean
}
export type DrawerTriggerProps = DialogTriggerProps
export type DrawerRenderProps = DialogRenderProps
export type DrawerCloseProps = DialogTriggerProps
export type DrawerTitleProps = DialogTitleProps
export type DrawerDescriptionProps = DialogDescriptionProps
export type DrawerContentProps = DialogContentProps & {
  side?: DrawerSide
  /** Adds space at both ends of the attached edge. */
  inset?: boolean
  /** The native scrolling area inside the actual dialog. */
  parts?: { viewport?: PartStyle }
}
export type DrawerHandleProps = Omit<
  ButtonProps,
  | 'children'
  | 'pressed'
  | 'defaultPressed'
  | 'onPressedChange'
  | 'aria-label'
  | 'aria-labelledby'
  | 'aria-pressed'
  | 'type'
  | 'motion'
> &
  AccessibleName
type SnapState = Pick<DrawerState, 'snapPoint' | 'snapPoints' | 'setSnapPoint' | 'snapControlled'>
const SnapContext = createContext<SnapState | null>(null)
const defaults = [0.5, 1] as const

export function useDrawer(): DrawerState | null {
  const dialog = useDialog(),
    snap = useContext(SnapContext),
    family = useDialogFamily()
  return family === 'drawer' && dialog && snap ? { ...dialog, ...snap } : null
}
function useDrawerContext() {
  const state = useDrawer()
  if (!state) throw new Error('Drawer parts must render inside Drawer.')
  return state
}
export function Drawer({
  snapPoints = defaults,
  snapPoint,
  defaultSnapPoint,
  onSnapPointChange,
  ...props
}: DrawerProps) {
  const points = drawerPoints(snapPoints)
  const owner = useControllableState({
    name: 'Drawer snapPoint',
    value: snapPoint,
    defaultValue: defaultSnapPoint,
    initialValue: points.at(-1)!,
    onChange: onSnapPointChange
  })
  if (!points.includes(owner.value))
    throw new TypeError('Drawer snapPoint must be one of its snapPoints.')
  const setSnapPoint = (point: number) => {
    if (!points.includes(point))
      throw new TypeError('Drawer snapPoint must be one of its snapPoints.')
    owner.request(point)
  }
  return (
    <SnapContext.Provider
      value={{
        snapPoint: owner.value,
        snapPoints: points,
        setSnapPoint,
        snapControlled: owner.controlled
      }}
    >
      <DialogRoot
        {...props}
        family="drawer"
      />
    </SnapContext.Provider>
  )
}
export function DrawerTrigger(props: DrawerTriggerProps) {
  useDrawerContext()
  return <DialogTrigger {...props} />
}
export function DrawerClose(props: DrawerCloseProps) {
  useDrawerContext()
  return <DialogClose {...props} />
}
export function DrawerTitle(props: DrawerTitleProps) {
  useDrawerContext()
  return <DialogTitle {...props} />
}
export function DrawerDescription(props: DrawerDescriptionProps) {
  useDrawerContext()
  return <DialogDescription {...props} />
}

const surface = [
  'open:fixed open:m-0 open:block open:overflow-hidden open:p-0 open:gap-0 open:max-h-none open:max-w-none',
  // Keep the attached edge square and the border on the exposed edges.
  'data-[physical-side=top]:border-t-0 data-[physical-side=right]:border-r-0 data-[physical-side=bottom]:border-b-0 data-[physical-side=left]:border-l-0',
  '[--_rad-drawer-radius:var(--rad-dialog-radius,var(--rad-surface-radius,0.75rem))] rounded-none rounded-tl-(--_rad-drawer-radius) rounded-bl-(--_rad-drawer-radius)',
  'data-[physical-side=left]:rounded-tl-none data-[physical-side=left]:rounded-bl-none data-[physical-side=left]:rounded-tr-(--_rad-drawer-radius) data-[physical-side=left]:rounded-br-(--_rad-drawer-radius)',
  'data-[physical-side=top]:rounded-tl-none data-[physical-side=top]:rounded-bl-(--_rad-drawer-radius) data-[physical-side=top]:rounded-br-(--_rad-drawer-radius)',
  'data-[physical-side=bottom]:rounded-bl-none data-[physical-side=bottom]:rounded-tr-(--_rad-drawer-radius)',
  'open:inset-auto open:top-(--_rad-drawer-inset) open:right-0 open:h-[calc(100dvh_-_2_*_var(--_rad-drawer-inset))] open:w-[min(var(--rad-drawer-size,24rem),100dvw)]',
  'data-[physical-side=left]:open:left-0 data-[physical-side=left]:open:right-auto',
  'data-[physical-side=top]:open:top-0 data-[physical-side=top]:open:left-(--_rad-drawer-inset) data-[physical-side=top]:open:right-auto data-[physical-side=top]:open:w-[calc(100dvw_-_2_*_var(--_rad-drawer-inset))] data-[physical-side=top]:open:h-[min(var(--rad-drawer-size,24rem),100dvh)]',
  'data-[physical-side=bottom]:open:left-(--_rad-drawer-inset) data-[physical-side=bottom]:open:top-auto data-[physical-side=bottom]:open:bottom-0 data-[physical-side=bottom]:open:w-[calc(100dvw_-_2_*_var(--_rad-drawer-inset))] data-[physical-side=bottom]:open:h-[min(var(--rad-drawer-size,24rem),100dvh)]',
  '[translate:var(--_rad-drawer-shift,0%)_0]',
  'data-[physical-side=top]:[translate:0_var(--_rad-drawer-shift,0%)] data-[physical-side=bottom]:[translate:0_var(--_rad-drawer-shift,0%)]'
]
const viewport = [
  'absolute inset-y-0 left-0 grid content-start box-border min-w-0 min-h-0 overflow-auto overscroll-contain max-w-full max-h-full',
  scrollbarClass,
  'w-[var(--_rad-drawer-visible,100%)]',
  '[[data-physical-side=left]>&]:left-auto [[data-physical-side=left]>&]:right-0',
  '[[data-physical-side=top]>&]:inset-x-0 [[data-physical-side=top]>&]:top-auto [[data-physical-side=top]>&]:bottom-0 [[data-physical-side=top]>&]:w-full [[data-physical-side=top]>&]:h-[var(--_rad-drawer-visible,100%)]',
  '[[data-physical-side=bottom]>&]:inset-x-0 [[data-physical-side=bottom]>&]:bottom-auto [[data-physical-side=bottom]>&]:top-0 [[data-physical-side=bottom]>&]:w-full [[data-physical-side=bottom]>&]:h-[var(--_rad-drawer-visible,100%)]',
  'gap-[var(--rad-dialog-gap,var(--rad-surface-gap,1rem))] p-[var(--rad-dialog-padding,var(--rad-surface-padding,1.5rem))]'
]
export function DrawerContent({
  side = 'end',
  inset = false,
  motion = 'inherit',
  parts,
  ref,
  className,
  children,
  ...props
}: DrawerContentProps) {
  const state = useDrawerContext()
  const host = useDrawerHost(ref, {
    side,
    snapPoint: state.snapPoint,
    snapPoints: state.snapPoints,
    motion,
    request: state.setSnapPoint,
    dismiss: () => state.setOpen(false)
  })
  return (
    <DialogContent
      {...props}
      ref={host}
      motion="off"
      className={cn(
        surface,
        inset
          ? '[--_rad-drawer-inset:var(--rad-drawer-inset,var(--rad-spacing-group-gap,0.75rem))]'
          : '[--_rad-drawer-inset:0px]',
        className
      )}
      data-side={side}
      data-physical-side={undefined}
      data-dragging={undefined}
    >
      <div
        data-slot="drawer-viewport"
        className={cn(viewport, parts?.viewport?.className)}
        style={parts?.viewport?.style}
      >
        {children}
      </div>
    </DialogContent>
  )
}
/** A real Button: Enter/Space cycles sizes; arrows, Home and End choose a size. */
export function DrawerHandle({ className, onClick, onKeyDown, ...props }: DrawerHandleProps) {
  const state = useDrawerContext(),
    descriptionId = useId()
  const points = state.snapPoints
  requireAccessibleName('DrawerHandle', props)
  const choose = (direction: -1 | 1 | 'first' | 'last') => {
    const target =
      direction === 'first'
        ? points[0]
        : direction === 'last'
          ? points.at(-1)!
          : direction === 1
            ? (points.find(point => point > state.snapPoint) ?? points.at(-1)!)
            : ([...points].reverse().find(point => point < state.snapPoint) ?? 0)
    if (target === 0) state.setOpen(false)
    else state.setSnapPoint(target)
  }
  return (
    <>
      <Button
        {...props}
        type="button"
        motion="off"
        pressed={undefined}
        defaultPressed={undefined}
        onPressedChange={undefined}
        aria-pressed={undefined}
        variant={props.variant ?? 'ghost'}
        tone={props.tone ?? 'neutral'}
        className={cn(
          'touch-none select-none justify-self-center cursor-grab active:cursor-grabbing',
          className
        )}
        data-slot={joinIds('drawer-handle', props['data-slot'])}
        aria-describedby={joinIds(descriptionId, props['aria-describedby'])}
        onClick={composeAction(onClick, () =>
          state.setSnapPoint(points.find(point => point > state.snapPoint) ?? points[0])
        )}
        onKeyDown={composeAction(onKeyDown, event => {
          if (
            props.disabled ||
            props.pending ||
            event.altKey ||
            event.ctrlKey ||
            event.metaKey ||
            event.shiftKey
          )
            return
          const side = event.currentTarget.closest('dialog')?.getAttribute('data-physical-side')
          const increase =
            side === 'top'
              ? 'ArrowDown'
              : side === 'bottom'
                ? 'ArrowUp'
                : side === 'left'
                  ? 'ArrowRight'
                  : 'ArrowLeft'
          const decrease =
            side === 'top'
              ? 'ArrowUp'
              : side === 'bottom'
                ? 'ArrowDown'
                : side === 'left'
                  ? 'ArrowLeft'
                  : 'ArrowRight'
          if (!['Home', 'End', increase, decrease].includes(event.key)) return
          event.preventDefault()
          choose(
            event.key === 'Home'
              ? 'first'
              : event.key === 'End'
                ? 'last'
                : event.key === increase
                  ? 1
                  : -1
          )
        })}
      >
        <span aria-hidden="true">⠿</span>
      </Button>
      <span
        id={descriptionId}
        className="sr-only"
        aria-live="polite"
        aria-atomic="true"
      >
        {`${Math.round(state.snapPoint * 100)}%`}
      </span>
    </>
  )
}
