'use client'

import {
  createContext,
  useCallback,
  useContext,
  useId,
  useLayoutEffect,
  useRef,
  type ComponentProps
} from 'react'
import { Button, type ButtonProps, type ButtonRenderProps } from '../Button/Button.js'
import { cn } from 'cn'
import { actionSelectionInkClass } from '../shared/actionStyles.js'
import { controlMetrics } from '../shared/controlStyles.js'
import { scrollbarClass } from '../shared/scrollbarStyles.js'
import { composeAction } from '../../internal/events.js'
import { joinIds } from '../../internal/ids.js'
import { useTransitionHost } from '../../motion/host.js'
import { useComposedRefs } from '../../react/useComposedRefs.js'
import { useControllableState } from '../../react/useControllableState.js'
import type { ControlSize, Orientation } from '../../presentation.js'
import type { ValueOwner } from '../../react/useNativeOwner.js'
import type { ThemeStyle } from '../../themes/defineTheme.js'
import { focusRingClass } from '../shared/focusStyles.js'
import { nearestSegment } from '../shared/dragSelection.js'
import { positionTabIndicator } from './tabsIndicator.js'

const rootClass =
  'grid min-w-0 gap-[var(--rad-tabs-gap,var(--rad-spacing-group-gap,0.75rem))] data-[orientation=vertical]:grid-cols-[max-content_minmax(0,1fr)] data-[orientation=vertical]:items-start'
// Cap pill-shaped theme defaults at the track's nominal radius so taller panels keep the same curve.
const listRadiusClass =
  '[--_rad-tabs-list-radius:var(--rad-tabs-list-radius,min(var(--rad-control-radius,0.5rem),calc(var(--rad-tabs-trigger-height,var(--_rad-control-height,2.5rem))_/_2_+_var(--rad-tabs-list-padding,0.25rem)_+_var(--rad-control-track-border-width,0px))))]'
const cornerShapeClass =
  '[corner-shape:var(--rad-tabs-corner-shape,var(--rad-control-corner-shape,round))]'
// The wrapper draws the track. Triggers sit inside the list's padding and track border, so their
// corners are concentric with it.
const trackClass = [
  '[--_rad-tabs-list-room:0.75rem] forced-colors:[--_rad-tabs-list-room:0px]',
  listRadiusClass,
  cornerShapeClass,
  '[--_rad-tabs-trigger-radius:max(0px,calc(var(--_rad-tabs-list-radius)-var(--rad-tabs-list-padding,0.25rem)-var(--rad-control-track-border-width,0px)))] inline-grid min-w-0 max-w-full grid-cols-[minmax(0,1fr)] rounded-[var(--_rad-tabs-list-radius)] bg-[var(--rad-tabs-list-background,var(--rad-control-track-background,var(--rad-color-neutral,oklch(0.955_0.004_286))))] [border:var(--rad-control-track-border-width,0px)_var(--rad-control-border-style,solid)_var(--rad-color-border,oklch(0.885_0.005_286))] [box-shadow:var(--rad-control-track-shadow,none)]'
].join(' ')
// The scroller reaches a fixed room past the track on every side, so a trigger can paint outside
// itself (a focus ring, a motion layer's stretch) before the scroll container clips it. The room
// ignores the pointer, so it never covers neighbouring controls. A horizontal list clips the block
// axis without scrolling it, so a trackpad never moves the row up or down when something inside
// briefly reaches past the room.
const listClass = [
  'not-forced-colors:not-data-dragging:pointer-events-none not-forced-colors:[&>:not([data-slot~=tabs-indicator])]:pointer-events-auto',
  'inline-flex min-w-0 gap-[var(--rad-tabs-list-gap,0.25rem)] m-[calc(-1*(var(--_rad-tabs-list-room)))] p-[calc(var(--rad-tabs-list-padding,0.25rem)+(var(--_rad-tabs-list-room)))] data-[orientation=horizontal]:flex-row data-[orientation=horizontal]:overflow-x-auto data-[orientation=horizontal]:overflow-y-hidden data-[orientation=vertical]:flex-col data-[orientation=vertical]:items-stretch',
  '[--_rad-tabs-indicator-background:initial] [--_rad-tabs-indicator-border:initial] [--_rad-tabs-indicator-shadow:initial]',
  'not-forced-colors:data-[selection-indicator]:[--_rad-tabs-indicator-background:transparent] not-forced-colors:data-[selection-indicator]:[--_rad-tabs-indicator-border:transparent] not-forced-colors:data-[selection-indicator]:[--_rad-tabs-indicator-shadow:none]'
].join(' ')
// Tabs scrolled past an end stop at the track's inner edge and corners, as the scroll container's
// own clip did before the room existed. Only an overflowing side is masked; the block room stays.
// Until the list is measured, both inline sides are masked, so server-rendered HTML never paints
// tabs past the track. The corners are circles until syncMaskCorners gives them the track's shape.
const overflowMaskClass = [
  '[--_rad-tabs-mask-radius:max(0px,calc(var(--_rad-tabs-list-radius)-var(--rad-control-track-border-width,0px)))]',
  '[--_rad-tabs-mask-start:0px] [--_rad-tabs-mask-end:0px] [--_rad-tabs-mask-start-radius:0px] [--_rad-tabs-mask-end-radius:0px]',
  '[&:is([data-overflow-start],[data-overflow-pending])]:[--_rad-tabs-mask-start:var(--_rad-tabs-list-room)] [&:is([data-overflow-start],[data-overflow-pending])]:[--_rad-tabs-mask-start-radius:var(--_rad-tabs-mask-radius)] [&:is([data-overflow-end],[data-overflow-pending])]:[--_rad-tabs-mask-end:var(--_rad-tabs-list-room)] [&:is([data-overflow-end],[data-overflow-pending])]:[--_rad-tabs-mask-end-radius:var(--_rad-tabs-mask-radius)]',
  '[--_rad-tabs-mask-left:var(--_rad-tabs-mask-start)] [--_rad-tabs-mask-left-radius:var(--_rad-tabs-mask-start-radius)] [--_rad-tabs-mask-right:var(--_rad-tabs-mask-end)] [--_rad-tabs-mask-right-radius:var(--_rad-tabs-mask-end-radius)]',
  'rtl:[--_rad-tabs-mask-left:var(--_rad-tabs-mask-end)] rtl:[--_rad-tabs-mask-left-radius:var(--_rad-tabs-mask-end-radius)] rtl:[--_rad-tabs-mask-right:var(--_rad-tabs-mask-start)] rtl:[--_rad-tabs-mask-right-radius:var(--_rad-tabs-mask-start-radius)]',
  // Layers: the band between the corner columns, each corner column's straight edge and block room,
  // and its two curved corners.
  '[&:is([data-overflowing],[data-overflow-pending])]:[mask-image:linear-gradient(#000,#000),linear-gradient(#000_var(--_rad-tabs-list-room),transparent_var(--_rad-tabs-list-room),transparent_calc(var(--_rad-tabs-list-room)+(var(--_rad-tabs-mask-left-radius))),#000_calc(var(--_rad-tabs-list-room)+(var(--_rad-tabs-mask-left-radius))),#000_calc(100%-(var(--_rad-tabs-list-room))-(var(--_rad-tabs-mask-left-radius))),transparent_calc(100%-(var(--_rad-tabs-list-room))-(var(--_rad-tabs-mask-left-radius))),transparent_calc(100%-(var(--_rad-tabs-list-room))),#000_calc(100%-(var(--_rad-tabs-list-room)))),var(--_rad-tabs-mask-top-left,radial-gradient(circle_at_100%_100%,#000_70.71%,transparent_70.71%)),var(--_rad-tabs-mask-bottom-left,radial-gradient(circle_at_100%_0%,#000_70.71%,transparent_70.71%)),linear-gradient(#000_var(--_rad-tabs-list-room),transparent_var(--_rad-tabs-list-room),transparent_calc(var(--_rad-tabs-list-room)+(var(--_rad-tabs-mask-right-radius))),#000_calc(var(--_rad-tabs-list-room)+(var(--_rad-tabs-mask-right-radius))),#000_calc(100%-(var(--_rad-tabs-list-room))-(var(--_rad-tabs-mask-right-radius))),transparent_calc(100%-(var(--_rad-tabs-list-room))-(var(--_rad-tabs-mask-right-radius))),transparent_calc(100%-(var(--_rad-tabs-list-room))),#000_calc(100%-(var(--_rad-tabs-list-room)))),var(--_rad-tabs-mask-top-right,radial-gradient(circle_at_0%_100%,#000_70.71%,transparent_70.71%)),var(--_rad-tabs-mask-bottom-right,radial-gradient(circle_at_0%_0%,#000_70.71%,transparent_70.71%))]',
  '[&:is([data-overflowing],[data-overflow-pending])]:[mask-size:calc(100%-(var(--_rad-tabs-mask-left))-(var(--_rad-tabs-mask-left-radius))-(var(--_rad-tabs-mask-right))-(var(--_rad-tabs-mask-right-radius)))_100%,var(--_rad-tabs-mask-left-radius)_100%,var(--_rad-tabs-mask-left-radius)_var(--_rad-tabs-mask-left-radius),var(--_rad-tabs-mask-left-radius)_var(--_rad-tabs-mask-left-radius),var(--_rad-tabs-mask-right-radius)_100%,var(--_rad-tabs-mask-right-radius)_var(--_rad-tabs-mask-right-radius),var(--_rad-tabs-mask-right-radius)_var(--_rad-tabs-mask-right-radius)]',
  '[&:is([data-overflowing],[data-overflow-pending])]:[mask-position:left_calc(var(--_rad-tabs-mask-left)+(var(--_rad-tabs-mask-left-radius)))_top_0,left_var(--_rad-tabs-mask-left)_top_0,left_var(--_rad-tabs-mask-left)_top_var(--_rad-tabs-list-room),left_var(--_rad-tabs-mask-left)_bottom_var(--_rad-tabs-list-room),right_var(--_rad-tabs-mask-right)_top_0,right_var(--_rad-tabs-mask-right)_top_var(--_rad-tabs-list-room),right_var(--_rad-tabs-mask-right)_bottom_var(--_rad-tabs-list-room)]',
  '[&:is([data-overflowing],[data-overflow-pending])]:[mask-repeat:no-repeat]'
].join(' ')
const overflowClass =
  'data-[orientation=horizontal]:[scroll-padding-inline:calc(var(--rad-tabs-list-padding,0.25rem)+(var(--_rad-tabs-list-room)))] not-forced-colors:[&:is([data-overflowing],[data-overflow-pending])]:[scrollbar-width:none] not-forced-colors:[&:is([data-overflowing],[data-overflow-pending])]:[&::-webkit-scrollbar]:hidden data-overflowing:not-data-dragging:cursor-grab data-dragging:cursor-grabbing data-dragging:[&_[role=tab]:enabled]:cursor-grabbing data-dragging:select-none'
const indicatorClass = [
  'pointer-events-none absolute top-0 left-0 z-0 box-border forced-colors:hidden',
  '[translate:var(--_rad-indicator-x,var(--_rad-indicator-target-x,0px))_var(--_rad-indicator-y,var(--_rad-indicator-target-y,0px))] [width:var(--_rad-indicator-width,var(--_rad-indicator-target-width,0px))] [height:var(--_rad-indicator-height,var(--_rad-indicator-target-height,0px))]',
  'rounded-[var(--rad-tabs-trigger-radius,var(--_rad-tabs-trigger-radius,0.25rem))]',
  cornerShapeClass,
  actionSelectionInkClass,
  '[border:var(--rad-tabs-trigger-border-width,var(--rad-control-border-width,1px))_var(--rad-control-border-style,solid)_var(--rad-tabs-trigger-active-border,var(--_rad-action-selection-ink))]',
  'bg-[var(--rad-tabs-trigger-active-background,var(--rad-control-selected-background,color-mix(in_oklab,var(--rad-color-accent,currentColor)_8%,var(--rad-color-surface,white))))] [box-shadow:var(--rad-control-selected-shadow,none)]'
].join(' ')
const triggerClass = [
  'box-border inline-flex min-w-0 shrink-0 cursor-pointer select-none items-center justify-center [border-style:var(--rad-control-border-style,solid)] text-center',
  'min-h-[var(--rad-tabs-trigger-height,var(--_rad-control-height))]',
  'px-[var(--rad-tabs-trigger-padding,var(--_rad-control-padding))]',
  'rounded-[var(--rad-tabs-trigger-radius,var(--_rad-tabs-trigger-radius,0.25rem))]',
  cornerShapeClass,
  '[border-width:var(--rad-tabs-trigger-border-width,var(--rad-control-border-width,1px))]',
  '[border-color:transparent]',
  'font-[family-name:var(--rad-tabs-font-family,var(--rad-control-action-font-family,var(--rad-typography-roles-ui-label-family,system-ui,sans-serif)))]',
  'font-[number:var(--rad-tabs-font-weight,400)]',
  'text-[length:var(--rad-tabs-font-size,var(--_rad-control-font-size))]',
  'tracking-[var(--rad-control-action-letter-spacing,var(--rad-typography-roles-ui-label-letter-spacing,-0.011em))] [text-transform:var(--rad-control-action-text-transform,none)] leading-[var(--rad-typography-roles-ui-label-line-height,1.4)]',
  '[color:var(--rad-tabs-trigger-color,var(--rad-color-muted-foreground,oklch(0.45_0.01_286)))]',
  'bg-[var(--rad-tabs-trigger-background,transparent)]',
  'hover:bg-[var(--rad-tabs-trigger-hover-background,var(--rad-color-surface,oklch(1_0_0)))]',
  'data-selected:bg-[var(--_rad-tabs-indicator-background,var(--rad-tabs-trigger-active-background,var(--rad-control-selected-background,color-mix(in_oklab,var(--rad-color-accent,currentColor)_8%,var(--rad-color-surface,white)))))]',
  'data-selected:[color:var(--rad-tabs-trigger-active-color,var(--rad-control-selected-foreground,var(--rad-color-foreground,oklch(0.21_0.006_286))))]',
  actionSelectionInkClass,
  'data-selected:not-focus-visible:[border-color:var(--_rad-tabs-indicator-border,var(--rad-tabs-trigger-active-border,var(--_rad-action-selection-ink)))] data-selected:[box-shadow:var(--_rad-tabs-indicator-shadow,var(--rad-control-selected-shadow,none))]',
  focusRingClass,
  'focus-visible:[--_rad-focus-color:var(--rad-tabs-focus-color)] focus-visible:[--_rad-focus-width:var(--rad-tabs-focus-width)] focus-visible:[--_rad-focus-offset:var(--rad-tabs-focus-offset)] focus-visible:[--_rad-focus-style:var(--rad-tabs-focus-style)]',
  'disabled:cursor-not-allowed disabled:opacity-[var(--rad-tabs-disabled-opacity,var(--rad-state-disabled-opacity,0.5))]',
  'disabled:bg-[var(--rad-tabs-trigger-background,transparent)]',
  'forced-colors:border-[ButtonText] forced-colors:text-[ButtonText]',
  'forced-colors:data-selected:border-[Highlight] forced-colors:data-selected:text-[Highlight]',
  'forced-colors:disabled:text-[GrayText] forced-colors:disabled:border-[GrayText] forced-colors:disabled:opacity-100'
].join(' ')
const contentClass = [
  listRadiusClass,
  cornerShapeClass,
  'min-w-0 rounded-[var(--rad-tabs-content-radius,var(--_rad-tabs-list-radius))] p-[var(--rad-tabs-content-padding,1rem)] [color:var(--rad-tabs-content-color,var(--rad-color-foreground,oklch(0.21_0.006_286)))] bg-[var(--rad-tabs-content-background,var(--rad-color-surface,oklch(1_0_0)))] font-[family-name:var(--rad-typography-roles-ui-body-family,system-ui,sans-serif)] text-[length:var(--rad-typography-roles-ui-body-size,0.875rem)] leading-[var(--rad-typography-roles-ui-body-line-height,1.5)]',
  focusRingClass,
  'focus-visible:[--_rad-focus-color:var(--rad-tabs-focus-color)] focus-visible:[--_rad-focus-width:var(--rad-tabs-focus-width)] focus-visible:[--_rad-focus-offset:var(--rad-tabs-focus-offset)] focus-visible:[--_rad-focus-style:var(--rad-tabs-focus-style)]'
].join(' ')

type SelectionOwner = ValueOwner<string> & ({ value: string } | { defaultValue: string })

export type TabsProps = Omit<ComponentProps<'div'>, 'defaultValue' | 'onChange' | 'style'> &
  SelectionOwner & {
    onValueChange?: (value: string) => void
    orientation?: Orientation
    activationMode?: 'automatic' | 'manual'
    loop?: boolean
    disabled?: boolean
    controlSize?: ControlSize
    style?: ThemeStyle
    'data-slot'?: string
  }
export type TabsListProps = Omit<
  ComponentProps<'div'>,
  'role' | 'aria-orientation' | 'tabIndex' | 'className' | 'style'
> & {
  /** Drag the selected tab along the list to choose another tab. */
  dragToSelect?: boolean
  /** Styles and sizes the track that wraps the `role="tablist"` element. */
  className?: string
  /** Styles the track; theme variables set here reach the triggers. */
  style?: ThemeStyle
  'data-slot'?: string
}
export type TabsTriggerProps = Omit<
  ButtonProps,
  | 'value'
  | 'type'
  | 'role'
  | 'id'
  | 'tabIndex'
  | 'aria-selected'
  | 'aria-controls'
  | 'aria-disabled'
  | 'variant'
  | 'tone'
  | 'iconOnly'
  | 'fullWidth'
  | 'pending'
  | 'motion'
  | 'pressed'
  | 'defaultPressed'
  | 'onPressedChange'
> & { value: string }
export type TabsRenderProps = ButtonRenderProps
export type TabsContentProps = Omit<
  ComponentProps<'div'>,
  'id' | 'role' | 'aria-labelledby' | 'aria-hidden' | 'hidden' | 'inert' | 'style'
> & {
  value: string
  /** Preserve inactive children and their local state; the panel stays hidden. */
  keepMounted?: boolean
  style?: ThemeStyle
  'data-slot'?: string
}
export type TabsState = {
  value: string
  setValue: (value: string) => void
  controlled: boolean
  orientation: Orientation
  activationMode: 'automatic' | 'manual'
  loop: boolean
  disabled: boolean
  controlSize: ControlSize
}

const TabsContext = createContext<{ state: TabsState; id: string } | null>(null)
const TabsListContext = createContext<boolean | null>(null)

export function useTabs(): TabsState | null {
  return useContext(TabsContext)?.state ?? null
}
function useTabsContext() {
  const tabs = useContext(TabsContext)
  if (!tabs) throw new Error('Tabs parts must render inside Tabs.')
  return tabs
}
function checkValue(value: unknown) {
  if (typeof value !== 'string') throw new TypeError('Tabs values must be strings.')
}
function tabId(id: string, value: string) {
  return `${id}-tab-${encodeURIComponent(value)}`
}
function panelId(id: string, value: string) {
  return `${id}-panel-${encodeURIComponent(value)}`
}

export function Tabs({
  value,
  defaultValue,
  onValueChange,
  orientation = 'horizontal',
  activationMode = 'automatic',
  loop = true,
  disabled = false,
  controlSize = 'medium',
  className,
  children,
  id,
  ...props
}: TabsProps) {
  const generatedId = useId()
  const {
    value: selected,
    request,
    controlled
  } = useControllableState({
    name: 'Tabs',
    value,
    defaultValue,
    initialValue: '',
    onChange: onValueChange
  })
  if (value === undefined && defaultValue === undefined)
    throw new TypeError('Tabs requires value or defaultValue to select an initial tab.')
  checkValue(selected)
  const state: TabsState = {
    value: selected,
    controlled,
    orientation,
    activationMode,
    loop,
    disabled,
    controlSize,
    setValue(next) {
      if (!disabled) {
        checkValue(next)
        request(next)
      }
    }
  }
  return (
    <TabsContext.Provider value={{ state, id: id ?? generatedId }}>
      <TabsListContext.Provider value={null}>
        <div
          {...props}
          id={id ?? generatedId}
          className={cn(rootClass, controlMetrics({ controlSize }), className)}
          data-slot={joinIds('tabs', props['data-slot'])}
          data-control-size={controlSize}
          data-orientation={orientation}
          data-disabled={disabled ? '' : undefined}
        >
          {children}
        </div>
      </TabsListContext.Provider>
    </TabsContext.Provider>
  )
}

function triggers(list: HTMLDivElement) {
  return Array.from(list.querySelectorAll<HTMLButtonElement>('[role=tab]')).filter(
    tab => tab.closest('[role=tablist]') === list
  )
}
function enabledTriggers(list: HTMLDivElement, tabs = triggers(list)) {
  const visible = list.getClientRects().length > 0
  return tabs.filter(
    tab =>
      !tab.matches(':disabled') &&
      tab.getAttribute('aria-disabled') !== 'true' &&
      (!visible || tab.getClientRects().length > 0)
  )
}
function syncTabStops(list: HTMLDivElement, value: string, preferFocus = true) {
  const all = triggers(list)
  const enabled = enabledTriggers(list)
  const entry =
    (preferFocus && enabled.find(tab => tab === list.ownerDocument.activeElement)) ||
    enabled.find(tab => tab.dataset.value === value) ||
    enabled[0] ||
    all.find(tab => tab.dataset.value === value && !tab.disabled)
  for (const tab of all) {
    const index = tab === entry ? 0 : -1
    if (tab.tabIndex !== index) tab.tabIndex = index
  }
}

function reducedMotion(node: Element) {
  return node.ownerDocument.defaultView?.matchMedia('(prefers-reduced-motion: reduce)').matches
}
// Every corner-shape value computes to superellipse(K): the corner follows |x|^e + |y|^e = 1 with
// e = 2^|K|, convex for K >= 0 and concave (centred on the box corner) below. CSS cannot read that
// value, so the mask's corner layers draw the same curve, keeping a trigger cut at an overflowing
// end flush with the track's corner.
const maskCorners = [
  ['top-left', false, false],
  ['top-right', true, false],
  ['bottom-left', false, true],
  ['bottom-right', true, true]
] as const
const maskCornerKeys = new WeakMap<HTMLElement, string>()
function maskCorner(shape: string, flipX: boolean, flipY: boolean) {
  const raw = /^superellipse\((.+)\)$/.exec(shape.trim())?.[1]
  const k = raw === 'infinity' ? 10 : raw === '-infinity' ? -10 : raw ? parseFloat(raw) : 1
  // An unknown value keeps the default circle, whose hard gradient edge is close enough.
  if (Number.isNaN(k)) return ''
  // Past 2^10 the curve is within a thousandth of the radius of a square or a notch.
  const e = 2 ** Math.min(10, Math.abs(k))
  const points: string[] = []
  for (let i = 0; i <= 48; i++) {
    const t = (i / 48) * (Math.PI / 2)
    const u = Math.cos(t) ** (2 / e)
    const v = Math.sin(t) ** (2 / e)
    const x = k >= 0 ? 1 - u : u
    const y = k >= 0 ? 1 - v : v
    points.push(`${+(flipX ? 1 - x : x).toFixed(4)} ${+(flipY ? 1 - y : y).toFixed(4)}`)
  }
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1 1' preserveAspectRatio='none'><path d='M${points.join('L')}L${flipX ? 0 : 1} ${flipY ? 0 : 1}Z'/></svg>`
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`
}
function syncMaskCorners(list: HTMLDivElement) {
  const track = list.parentElement
  const style = track && list.ownerDocument.defaultView?.getComputedStyle(track)
  if (!track || !style) return
  const shapes = maskCorners.map(([corner]) => style.getPropertyValue(`corner-${corner}-shape`))
  const key = shapes.join()
  if (maskCornerKeys.get(track) === key) return
  maskCornerKeys.set(track, key)
  maskCorners.forEach(([corner, flipX, flipY], index) => {
    const image = maskCorner(shapes[index]!, flipX, flipY)
    if (image) track.style.setProperty(`--_rad-tabs-mask-${corner}`, image)
    else track.style.removeProperty(`--_rad-tabs-mask-${corner}`)
  })
}
function markOverflow(list: HTMLDivElement, horizontal: boolean) {
  const hidden = horizontal ? list.scrollWidth - list.clientWidth : 0
  const offset = Math.abs(list.scrollLeft)
  if (hidden > 1) syncMaskCorners(list)
  list.removeAttribute('data-overflow-pending')
  list.toggleAttribute('data-overflowing', hidden > 1)
  list.toggleAttribute('data-overflow-start', hidden > 1 && offset > 1)
  list.toggleAttribute('data-overflow-end', hidden > 1 && offset < hidden - 1)
}
// Lists whose arrow-key handler reveals the tab it focuses.
const keyboardMoves = new WeakSet<HTMLElement>()
const dragFocusTargets = new WeakSet<HTMLButtonElement>()
// Scrolls only the list, so a selected tab off the list's edge never moves the page.
function revealTab(list: HTMLDivElement, tab: HTMLElement, smooth: boolean) {
  const style = list.ownerDocument.defaultView?.getComputedStyle(list)
  const box = list.getBoundingClientRect()
  const rect = tab.getBoundingClientRect()
  const before =
    rect.left - (box.left + list.clientLeft + (parseFloat(style?.scrollPaddingLeft ?? '') || 0))
  const after =
    rect.right -
    (box.left +
      list.clientLeft +
      list.clientWidth -
      (parseFloat(style?.scrollPaddingRight ?? '') || 0))
  const left = before < 0 ? before : after > 0 ? Math.min(after, before) : 0
  // A target offset, not a delta, lets a keyboard reveal and the selection reveal that follows agree.
  if (left)
    list.scrollTo({
      left: list.scrollLeft + left,
      behavior: smooth && !reducedMotion(list) ? 'smooth' : 'instant'
    })
}

type Gesture = { id: number; x: number; y: number; moved: boolean } & (
  | { kind: 'scroll'; left: number }
  | { kind: 'selection'; tab: HTMLButtonElement; delta: number }
)

export function TabsList({
  ref,
  className,
  style,
  children,
  dragToSelect: drag = false,
  onFocus,
  onBlur,
  onKeyDown,
  onPointerDown,
  onPointerMove,
  onPointerUp,
  onPointerCancel,
  onPointerLeave,
  onLostPointerCapture,
  onClickCapture,
  ...props
}: TabsListProps) {
  const { state: tabs } = useTabsContext()
  const dragToSelect = drag && props.dangerouslySetInnerHTML == null
  const listRef = useRef<HTMLDivElement>(null)
  const hostRef = useComposedRefs(listRef, ref)
  const indicator = useRef<HTMLSpanElement>(null)
  const { ref: indicatorRef } = useTransitionHost('indicator', indicator, !dragToSelect)
  const horizontal = tabs.orientation === 'horizontal'
  const gesture = useRef<Gesture | null>(null)
  const suppressClick = useRef(false)
  const syncIndicator = useCallback(() => {
    const list = listRef.current
    const mark = indicator.current
    if (!list || !mark) return
    const items = triggers(list)
    const selected = items.find(
      tab => tab.hasAttribute('data-selected') && tab.getClientRects().length > 0
    )
    const active = gesture.current
    const preview =
      active?.kind === 'selection' && active.moved && active.tab === selected
        ? { delta: active.delta, tabs: enabledTriggers(list, items) }
        : undefined
    positionTabIndicator(list, mark, selected, horizontal, preview)
  }, [horizontal])
  const finishDrag = useCallback(
    (list: HTMLDivElement, pointerId?: number) => {
      const active = gesture.current
      if (!active || (pointerId !== undefined && active.id !== pointerId)) return
      gesture.current = null
      if (active.moved) {
        list.removeAttribute('data-dragging')
        if (list.hasPointerCapture(active.id)) list.releasePointerCapture(active.id)
        if (active.kind === 'selection') syncIndicator()
      }
    },
    [syncIndicator]
  )
  useLayoutEffect(() => {
    const list = listRef.current
    if (!list) return
    const sync = () => syncTabStops(list, tabs.value)
    sync()
    const Observer = list.ownerDocument.defaultView?.MutationObserver
    const observer = Observer
      ? new Observer(records => {
          if (records.some(record => record.target !== indicator.current)) sync()
        })
      : undefined
    observer?.observe(list, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: [
        'disabled',
        'aria-disabled',
        'hidden',
        'class',
        'style',
        'tabindex',
        'data-value'
      ]
    })
    return () => observer?.disconnect()
  }, [tabs.value, tabs.disabled])
  useLayoutEffect(() => {
    const list = listRef.current
    if (!list) return
    const mark = () => markOverflow(list, horizontal)
    mark()
    const view = list.ownerDocument.defaultView
    const measure = () => {
      mark()
      syncIndicator()
    }
    const resize = view?.ResizeObserver ? new view.ResizeObserver(measure) : undefined
    const watch = () => {
      resize?.disconnect()
      resize?.observe(list)
      for (const tab of triggers(list)) resize?.observe(tab)
      measure()
    }
    watch()
    const mutation = view?.MutationObserver
      ? new view.MutationObserver(records => {
          if (records.some(record => record.type === 'childList')) watch()
          else if (records.some(record => record.target !== indicator.current)) syncIndicator()
        })
      : undefined
    mutation?.observe(list, {
      childList: true,
      subtree: true,
      ...(dragToSelect && {
        attributeFilter: ['class', 'style', 'hidden', 'dir', 'disabled', 'aria-disabled']
      })
    })
    list.addEventListener('scroll', mark, { passive: true })
    // The list ignores the pointer between triggers, so a sideways wheel there lands on the track.
    // Hand it to the list as if it had landed on the list itself.
    const track = list.parentElement
    const wheel = (event: WheelEvent) => {
      if (!horizontal || event.target !== track || event.ctrlKey) return
      if (Math.abs(event.deltaX) <= Math.abs(event.deltaY)) return
      const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? list.clientWidth : 1
      const before = list.scrollLeft
      list.scrollLeft += event.deltaX * unit
      if (list.scrollLeft !== before) event.preventDefault()
    }
    track?.addEventListener('wheel', wheel, { passive: false })
    // A theme can change without resizing the list; catch it before a hovered trigger shows a cut.
    const enter = () => {
      if (list.hasAttribute('data-overflowing')) syncMaskCorners(list)
    }
    track?.addEventListener('pointerenter', enter)
    return () => {
      resize?.disconnect()
      mutation?.disconnect()
      list.removeEventListener('scroll', mark)
      track?.removeEventListener('wheel', wheel)
      track?.removeEventListener('pointerenter', enter)
      finishDrag(list)
      list.removeAttribute('data-overflowing')
      list.removeAttribute('data-overflow-start')
      list.removeAttribute('data-overflow-end')
      list.removeAttribute('data-selection-indicator')
    }
  }, [horizontal, dragToSelect, finishDrag, syncIndicator])
  const revealed = useRef(false)
  useLayoutEffect(() => {
    const list = listRef.current
    const tab = list && triggers(list).find(item => item.dataset.value === tabs.value)
    if (list && tab && horizontal) {
      revealTab(list, tab, revealed.current)
      markOverflow(list, horizontal)
    }
    if (list && gesture.current?.kind === 'selection') finishDrag(list)
    syncIndicator()
    revealed.current = true
  }, [tabs.value, tabs.disabled, horizontal, finishDrag, syncIndicator])
  return (
    <TabsListContext.Provider value={dragToSelect}>
      <div
        className={cn(trackClass, className)}
        style={style}
        hidden={props.hidden}
        data-slot="tabs-list-track"
        data-orientation={tabs.orientation}
        onPointerDown={event => {
          if (!event.isPrimary || event.button !== 0 || gesture.current) return
          suppressClick.current = false
          const list = listRef.current
          const target = event.target as Element
          if (
            !list ||
            event.defaultPrevented ||
            (target !== event.currentTarget && target.closest('[role=tablist]') !== list)
          )
            return
          const start = {
            id: event.pointerId,
            x: event.clientX,
            y: event.clientY,
            moved: false
          }
          const tab = target.closest<HTMLButtonElement>('button[role=tab][data-selected]:enabled')
          if (
            dragToSelect &&
            !tabs.disabled &&
            tab &&
            tab.getAttribute('aria-disabled') !== 'true'
          ) {
            gesture.current = { ...start, kind: 'selection', tab, delta: 0 }
          } else if (event.pointerType === 'mouse' && list.hasAttribute('data-overflowing')) {
            gesture.current = { ...start, kind: 'scroll', left: list.scrollLeft }
          }
        }}
        onPointerMove={event => {
          const active = gesture.current
          if (!active || active.id !== event.pointerId || event.defaultPrevented) return
          const dx = event.clientX - active.x
          const dy = event.clientY - active.y
          const delta = horizontal ? dx : dy
          const list = listRef.current
          if (!list) return
          if (!active.moved) {
            const cross = horizontal ? dy : dx
            if (
              active.kind === 'selection' &&
              Math.abs(cross) >= 5 &&
              Math.abs(cross) > Math.abs(delta)
            ) {
              finishDrag(list, event.pointerId)
              return
            }
            if (Math.abs(delta) < 5) return
            // The list takes the pointer back while dragging, so it can hold the capture.
            list.setAttribute('data-dragging', '')
            list.setPointerCapture(event.pointerId)
            active.moved = true
            suppressClick.current = true
          }
          event.preventDefault()
          if (active.kind === 'scroll') list.scrollLeft = active.left - delta
          else {
            active.delta = delta
            syncIndicator()
          }
        }}
        onPointerUp={event => {
          const list = listRef.current
          const active = gesture.current
          if (!list) return
          try {
            if (
              event.defaultPrevented ||
              active?.id !== event.pointerId ||
              !active.moved ||
              active.kind !== 'selection'
            )
              return
            const candidates = enabledTriggers(list)
            if (!active.tab.hasAttribute('data-selected') || !candidates.includes(active.tab))
              return
            const delta = horizontal ? event.clientX - active.x : event.clientY - active.y
            const target = nearestSegment(candidates, active.tab, delta, horizontal)
            if (target !== active.tab && target.dataset.value !== undefined) {
              dragFocusTargets.add(target)
              try {
                target.focus({ preventScroll: true })
              } finally {
                dragFocusTargets.delete(target)
              }
              tabs.setValue(target.dataset.value)
            }
          } finally {
            finishDrag(list, event.pointerId)
          }
        }}
        onPointerCancel={event => {
          if (listRef.current) finishDrag(listRef.current, event.pointerId)
        }}
        onPointerLeave={event => {
          if (listRef.current && !gesture.current?.moved)
            finishDrag(listRef.current, event.pointerId)
        }}
        onLostPointerCapture={event => {
          if (listRef.current && event.target === listRef.current)
            finishDrag(listRef.current, event.pointerId)
        }}
        onClickCapture={event => {
          if (suppressClick.current && event.detail > 0) {
            suppressClick.current = false
            event.preventDefault()
            event.stopPropagation()
          }
        }}
      >
        <div
          {...props}
          ref={hostRef}
          role="tablist"
          tabIndex={undefined}
          aria-orientation={tabs.orientation}
          className={cn(
            listClass,
            overflowClass,
            overflowMaskClass,
            scrollbarClass,
            dragToSelect && 'relative isolate'
          )}
          data-slot={joinIds('tabs-list', props['data-slot'])}
          data-orientation={tabs.orientation}
          // Masks both inline ends until markOverflow measures the list and removes it.
          data-overflow-pending={horizontal ? '' : undefined}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerCancel}
          onPointerLeave={onPointerLeave}
          onLostPointerCapture={onLostPointerCapture}
          onClickCapture={onClickCapture}
          onFocus={event => {
            onFocus?.(event)
            const list = event.currentTarget
            syncTabStops(list, tabs.value)
            const tab = (event.target as Element).closest<HTMLElement>('[role=tab]')
            if (
              horizontal &&
              !gesture.current &&
              !keyboardMoves.has(list) &&
              tab?.closest('[role=tablist]') === list
            )
              revealTab(list, tab, false)
          }}
          onBlur={event => {
            onBlur?.(event)
            if (!event.currentTarget.contains(event.relatedTarget))
              syncTabStops(event.currentTarget, tabs.value, false)
          }}
          onKeyDown={composeAction(
            onKeyDown,
            event => {
              if (event.altKey || event.ctrlKey || event.metaKey) return
              const list = event.currentTarget
              const current = (event.target as Element).closest('[role=tab]')
              const items = enabledTriggers(list)
              const index = items.findIndex(tab => tab === current)
              if (index < 0) return
              const rtl = list.ownerDocument.defaultView?.getComputedStyle(list).direction === 'rtl'
              let next: number
              if (event.key === 'Home') next = 0
              else if (event.key === 'End') next = items.length - 1
              else {
                const forward =
                  tabs.orientation === 'vertical' ? 'ArrowDown' : rtl ? 'ArrowLeft' : 'ArrowRight'
                const backward =
                  tabs.orientation === 'vertical' ? 'ArrowUp' : rtl ? 'ArrowRight' : 'ArrowLeft'
                if (event.key !== forward && event.key !== backward) return
                next = index + (event.key === forward ? 1 : -1)
                next = tabs.loop
                  ? (next + items.length) % items.length
                  : Math.max(0, Math.min(items.length - 1, next))
              }
              event.preventDefault()
              const target = items[next]
              if (!target) return
              if (!horizontal) {
                target.focus()
                return
              }
              keyboardMoves.add(list)
              try {
                target.focus({ preventScroll: true })
              } finally {
                keyboardMoves.delete(list)
              }
              revealTab(list, target, true)
            },
            () => tabs.disabled
          )}
        >
          {props.dangerouslySetInnerHTML == null ? (
            <>
              {dragToSelect && (
                <span
                  ref={indicatorRef}
                  aria-hidden="true"
                  data-slot="tabs-indicator"
                  hidden
                  className={indicatorClass}
                />
              )}
              {children}
            </>
          ) : (
            children
          )}
        </div>
      </div>
    </TabsListContext.Provider>
  )
}

export function TabsTrigger({
  value,
  disabled = false,
  controlSize,
  className,
  onClick,
  onFocus,
  onBlur,
  onPointerDown,
  onPointerUp,
  onPointerCancel,
  onPointerLeave,
  render,
  ...props
}: TabsTriggerProps) {
  const { state: tabs, id } = useTabsContext()
  const dragToSelect = useContext(TabsListContext)
  const pointerFocus = useRef(false)
  if (dragToSelect === null) throw new Error('TabsTrigger must render inside TabsList.')
  checkValue(value)
  const selected = tabs.value === value
  const unavailable = disabled || tabs.disabled
  return (
    <Button
      {...props}
      disabled={unavailable}
      type="button"
      role="tab"
      id={tabId(id, value)}
      aria-selected={selected}
      aria-controls={panelId(id, value)}
      aria-disabled={unavailable || undefined}
      tabIndex={selected && !unavailable ? 0 : -1}
      data-value={value}
      data-selected={selected ? '' : undefined}
      data-disabled={unavailable ? '' : undefined}
      data-slot={joinIds('tabs-trigger', props['data-slot'])}
      data-orientation={tabs.orientation}
      motion="off"
      pending={false}
      pressed={undefined}
      defaultPressed={undefined}
      onPressedChange={undefined}
      variant="ghost"
      tone="neutral"
      controlSize={controlSize ?? tabs.controlSize}
      onPointerDown={event => {
        onPointerDown?.(event)
        pointerFocus.current = !event.defaultPrevented
      }}
      onPointerUp={event => {
        pointerFocus.current = false
        onPointerUp?.(event)
      }}
      onPointerCancel={event => {
        pointerFocus.current = false
        onPointerCancel?.(event)
      }}
      onPointerLeave={event => {
        pointerFocus.current = false
        onPointerLeave?.(event)
      }}
      onBlur={event => {
        pointerFocus.current = false
        onBlur?.(event)
      }}
      onClick={event => {
        pointerFocus.current = false
        if (unavailable) {
          event.preventDefault()
          return
        }
        onClick?.(event)
        if (!event.defaultPrevented) tabs.setValue(value)
      }}
      onFocus={event => {
        const pointer = pointerFocus.current || dragFocusTargets.has(event.currentTarget)
        pointerFocus.current = false
        if (unavailable) return
        onFocus?.(event)
        if (!event.defaultPrevented && !pointer && tabs.activationMode === 'automatic')
          tabs.setValue(value)
      }}
      render={resolved => {
        const tabProps = {
          ...resolved,
          className: cn(
            triggerClass,
            controlMetrics({ controlSize: controlSize ?? tabs.controlSize }),
            dragToSelect && [
              'relative z-10 data-selected:enabled:cursor-grab',
              tabs.orientation === 'horizontal'
                ? 'data-selected:enabled:[touch-action:pan-y_pinch-zoom]'
                : 'data-selected:enabled:[touch-action:pan-x_pinch-zoom]'
            ],
            className
          )
        }
        return render ? render(tabProps) : <button {...tabProps}>{tabProps.children}</button>
      }}
    />
  )
}

export function TabsContent({
  value,
  keepMounted = false,
  className,
  children,
  style,
  tabIndex = 0,
  ...props
}: TabsContentProps) {
  const { state: tabs, id } = useTabsContext()
  checkValue(value)
  const selected = tabs.value === value
  return (
    <div
      {...props}
      role="tabpanel"
      id={panelId(id, value)}
      aria-labelledby={tabId(id, value)}
      hidden={!selected}
      inert={!selected || undefined}
      aria-hidden={!selected || undefined}
      tabIndex={selected ? tabIndex : -1}
      className={cn(contentClass, className)}
      style={{ ...style, display: selected ? style?.display : 'none' }}
      data-slot={joinIds('tabs-content', props['data-slot'])}
      data-value={value}
      data-orientation={tabs.orientation}
    >
      {selected || keepMounted ? children : null}
    </div>
  )
}
