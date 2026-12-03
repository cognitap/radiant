'use client'
/* oxlint-disable jsx-a11y/prefer-tag-over-role -- Pressed action groups are not form fieldsets. */

import {
  createContext,
  useCallback,
  useContext,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentProps,
  type RefObject
} from 'react'
import { Button, type ButtonProps, type ButtonRenderProps } from '../Button/Button.js'
import { requireAccessibleName, type AccessibleName } from '../../internal/accessibleName.js'
import { cn } from 'cn'
import { joinIds } from '../../internal/ids.js'
import {
  isItemOpen,
  nextSelection,
  sameSelection,
  type Selection
} from '../../internal/selection.js'
import { useComposedRefs } from '../../react/useComposedRefs.js'
import { useControllableState } from '../../react/useControllableState.js'
import type { ValueOwner } from '../../react/useNativeOwner.js'
import { CompositeFocusContext, useRovingFocus } from '../../react/useRovingFocus.js'
import { useTransitionHost } from '../../motion/host.js'
import { watchLayout, type LayoutWatch } from '../../internal/layoutPass.js'
import type { ControlSize, Orientation, PartStyle } from '../../presentation.js'
import type { ThemeStyle } from '../../themes/defineTheme.js'
import { dragSegmentBox, nearestSegment, type SegmentBox } from '../shared/dragSelection.js'

export type ToggleGroupVariant = 'buttons' | 'segmented'
export type ToggleGroupValue = Selection
type Base = Omit<
  ComponentProps<'div'>,
  'style' | 'role' | 'defaultValue' | 'contentEditable' | 'dangerouslySetInnerHTML' | 'tabIndex'
> &
  AccessibleName & {
    style?: ThemeStyle
    orientation?: Orientation
    loop?: boolean
    disabled?: boolean
    controlSize?: ControlSize
    motion?: 'inherit' | 'off'
    parts?: { indicator?: PartStyle }
    'data-slot'?: string
  }
export type ToggleGroupProps = Base &
  (
    | (ValueOwner<string | null> & {
        type?: 'single'
        variant?: ToggleGroupVariant
        onValueChange?: (value: string | null) => void
        /** Drag the selected segment along a segmented group to choose another one. */
        dragToSelect?: boolean
      })
    | (ValueOwner<string[]> & {
        type: 'multiple'
        variant?: 'buttons'
        onValueChange?: (value: string[]) => void
        dragToSelect?: never
      })
  )
export type ToggleGroupItemProps = Omit<
  ButtonProps,
  | 'pressed'
  | 'defaultPressed'
  | 'onPressedChange'
  | 'aria-pressed'
  | 'value'
  | 'type'
  | 'role'
  | 'tabIndex'
> & { value: string }
export type ToggleGroupRenderProps = ButtonRenderProps
export type ToggleGroupState = {
  type: 'single' | 'multiple'
  value: ToggleGroupValue
  controlled: boolean
  disabled: boolean
  orientation: Orientation
  loop: boolean
  controlSize: ControlSize
  variant: ToggleGroupVariant
  motion: 'inherit' | 'off'
  setItemPressed: (value: string, pressed: boolean) => void
}
const Context = createContext<ToggleGroupState | null>(null)
const DragContext = createContext(false)
export function useToggleGroup(): ToggleGroupState | null {
  return useContext(Context)
}
function useOwner() {
  const state = useToggleGroup()
  if (!state) throw new Error('ToggleGroupItem must render inside ToggleGroup.')
  return state
}
const rootClass =
  'relative isolate inline-flex w-fit max-w-full flex-wrap gap-[var(--rad-toggle-group-gap,0.25rem)]'
const draggingClass =
  'data-dragging:cursor-grabbing data-dragging:select-none data-dragging:[&_button:enabled]:cursor-grabbing'
const itemSelector = 'button[data-slot~="toggle-group-item"]'

type Gesture = {
  id: number
  x: number
  y: number
  moved: boolean
  item: HTMLButtonElement
  delta: number
  /** Screen pixels per layout pixel along the drag axis, for groups under a scaled ancestor. */
  scale: number
}

function groupItems(root: HTMLElement) {
  return Array.from(root.querySelectorAll<HTMLButtonElement>(itemSelector)).filter(
    item => item.closest('[data-slot~="toggle-group"]') === root
  )
}
function enabledItems(root: HTMLElement) {
  return groupItems(root).filter(
    item =>
      !item.matches(':disabled') &&
      item.getAttribute('aria-disabled') !== 'true' &&
      item.getClientRects().length > 0
  )
}
// Layout offsets ignore the press animation, so the indicator and drop target stay aligned.
function offsetBox(item: HTMLElement): SegmentBox {
  return {
    left: item.offsetLeft,
    top: item.offsetTop,
    width: item.offsetWidth,
    height: item.offsetHeight
  }
}
// Segments and the indicator sit inside the track, so their corners are concentric with it.
const segmentedClass =
  '[--_rad-segment-radius:max(0px,calc(var(--rad-toggle-group-radius,var(--rad-control-radius,0.5rem))-var(--rad-toggle-group-padding,0.25rem)))] [--rad-button-radius:var(--_rad-segment-radius)] [--rad-button-radius-pressed:var(--_rad-segment-radius)] rounded-[var(--rad-toggle-group-radius,var(--rad-control-radius,0.5rem))] [corner-shape:var(--rad-control-corner-shape,round)] bg-[var(--rad-toggle-group-background,var(--rad-control-track-background,var(--rad-color-neutral,oklch(0.955_0.004_286))))] [border:var(--rad-control-track-border-width,0px)_var(--rad-control-border-style,solid)_var(--rad-color-border,oklch(0.885_0.005_286))] [box-shadow:var(--rad-control-track-shadow,none)] p-[var(--rad-toggle-group-padding,0.25rem)]'

export function ToggleGroup(allProps: ToggleGroupProps) {
  const {
    ref,
    type = 'single',
    value,
    defaultValue,
    onValueChange: _onValueChange,
    variant = 'buttons',
    orientation = 'horizontal',
    loop = true,
    disabled = false,
    controlSize = 'medium',
    motion = 'inherit',
    parts,
    className,
    children,
    dragToSelect = false,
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
  } = allProps
  const [initialType] = useState(type)
  if (type !== initialType)
    throw new TypeError('ToggleGroup cannot change type during a mount. Remount with a new key.')
  requireAccessibleName('ToggleGroup', props)
  if (type === 'multiple' && variant === 'segmented')
    throw new TypeError('The segmented indicator requires single selection.')
  if (dragToSelect && variant !== 'segmented')
    throw new TypeError('Drag selection requires a segmented single-selection ToggleGroup.')
  const {
    value: current,
    request,
    controlled
  } = useControllableState<Selection>({
    name: 'ToggleGroup',
    value,
    defaultValue,
    initialValue: type === 'multiple' ? [] : null,
    equal: sameSelection,
    onChange: next => {
      if (allProps.type === 'multiple' && Array.isArray(next)) allProps.onValueChange?.(next)
      else if (allProps.type !== 'multiple' && !Array.isArray(next)) allProps.onValueChange?.(next)
    }
  })
  if (
    type === 'multiple'
      ? !Array.isArray(current) ||
        current.some(item => typeof item !== 'string') ||
        new Set(current).size !== current.length
      : current !== null && typeof current !== 'string'
  )
    throw new TypeError(
      'ToggleGroup values must match its single or multiple type and contain distinct strings.'
    )
  const host = useRef<HTMLDivElement>(null),
    hostRef = useComposedRefs(host, ref),
    parentScope = useContext(CompositeFocusContext)
  const roving = useRovingFocus({
    host,
    selector: 'button[data-slot~="toggle-group-item"]',
    scope: '[data-slot~="toggle-group"]',
    preferred: Array.isArray(current) ? current[0] : current,
    orientation,
    loop,
    deferTo: parentScope ?? undefined
  })
  const horizontal = orientation === 'horizontal'
  const gesture = useRef<Gesture | null>(null)
  const suppressClick = useRef(false)
  const indicatorLayout = useRef<LayoutWatch | null>(null)
  const registerIndicator = useCallback((layout: LayoutWatch | null) => {
    indicatorLayout.current = layout
  }, [])
  const finishDrag = useCallback((pointerId?: number) => {
    const active = gesture.current
    if (!active || (pointerId !== undefined && active.id !== pointerId)) return
    gesture.current = null
    if (!active.moved) return
    const node = host.current
    node?.removeAttribute('data-dragging')
    if (node?.hasPointerCapture(active.id)) node.releasePointerCapture(active.id)
    indicatorLayout.current?.measure()
  }, [])
  useLayoutEffect(() => {
    if (gesture.current) finishDrag()
  }, [current, dragToSelect, disabled, horizontal, finishDrag])
  useLayoutEffect(() => () => finishDrag(), [finishDrag])
  const state: ToggleGroupState = {
    type,
    value: current,
    controlled,
    disabled,
    orientation,
    loop,
    controlSize,
    variant,
    motion,
    setItemPressed(item, pressed) {
      if (!disabled) request(current => nextSelection(current, item, pressed))
    }
  }
  return (
    <Context.Provider value={state}>
      <DragContext.Provider value={dragToSelect}>
        {/* oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- The group delegates roving keyboard navigation from its native button children. */}
        <div
          {...props}
          ref={hostRef}
          role="group"
          tabIndex={undefined}
          contentEditable={undefined}
          dangerouslySetInnerHTML={undefined}
          className={cn(
            rootClass,
            orientation === 'vertical' ? 'flex-col items-stretch' : 'items-center',
            variant === 'segmented' && segmentedClass,
            dragToSelect && draggingClass,
            className
          )}
          data-slot={joinIds('toggle-group', props['data-slot'])}
          data-type={type}
          data-variant={variant}
          data-orientation={orientation}
          data-control-size={controlSize}
          data-disabled={disabled ? '' : undefined}
          onFocus={event => {
            onFocus?.(event)
            roving.onFocus(event)
          }}
          onBlur={event => {
            onBlur?.(event)
            roving.onBlur(event)
          }}
          onKeyDown={event => {
            onKeyDown?.(event)
            roving.onKeyDown(event)
          }}
          onPointerDown={event => {
            onPointerDown?.(event)
            if (!dragToSelect || !event.isPrimary || event.button !== 0 || gesture.current) return
            suppressClick.current = false
            const item = (event.target as Element).closest<HTMLButtonElement>(
              `${itemSelector}[aria-pressed="true"]:enabled`
            )
            if (
              event.defaultPrevented ||
              disabled ||
              !item ||
              item.closest('[data-slot~="toggle-group"]') !== event.currentTarget ||
              item.getAttribute('aria-disabled') === 'true'
            )
              return
            const root = event.currentTarget,
              rect = root.getBoundingClientRect(),
              scale = horizontal ? rect.width / root.offsetWidth : rect.height / root.offsetHeight
            gesture.current = {
              id: event.pointerId,
              x: event.clientX,
              y: event.clientY,
              moved: false,
              item,
              delta: 0,
              scale: Number.isFinite(scale) && scale > 0 ? scale : 1
            }
          }}
          onPointerMove={event => {
            onPointerMove?.(event)
            const active = gesture.current
            if (!active || active.id !== event.pointerId || event.defaultPrevented) return
            const dx = event.clientX - active.x
            const dy = event.clientY - active.y
            const delta = horizontal ? dx : dy
            const node = event.currentTarget
            if (!active.moved) {
              const cross = horizontal ? dy : dx
              if (Math.abs(cross) >= 5 && Math.abs(cross) > Math.abs(delta)) {
                finishDrag(event.pointerId)
                return
              }
              if (Math.abs(delta) < 5) return
              node.setAttribute('data-dragging', '')
              node.setPointerCapture(event.pointerId)
              active.moved = true
              suppressClick.current = true
            }
            event.preventDefault()
            active.delta = delta / active.scale
            indicatorLayout.current?.measure()
          }}
          onPointerUp={event => {
            onPointerUp?.(event)
            const active = gesture.current
            try {
              if (event.defaultPrevented || active?.id !== event.pointerId || !active.moved) return
              const candidates = enabledItems(event.currentTarget)
              if (
                active.item.getAttribute('aria-pressed') !== 'true' ||
                !candidates.includes(active.item)
              )
                return
              const delta =
                (horizontal ? event.clientX - active.x : event.clientY - active.y) / active.scale
              const target = nearestSegment(candidates, active.item, delta, horizontal, offsetBox)
              if (target !== active.item && target.dataset.value !== undefined) {
                target.focus({ preventScroll: true })
                state.setItemPressed(target.dataset.value, true)
              }
            } finally {
              finishDrag(event.pointerId)
            }
          }}
          onPointerCancel={event => {
            onPointerCancel?.(event)
            finishDrag(event.pointerId)
          }}
          onPointerLeave={event => {
            onPointerLeave?.(event)
            if (!gesture.current?.moved) finishDrag(event.pointerId)
          }}
          onLostPointerCapture={event => {
            onLostPointerCapture?.(event)
            if (event.target === event.currentTarget) finishDrag(event.pointerId)
          }}
          onClickCapture={event => {
            onClickCapture?.(event)
            if (suppressClick.current && event.detail > 0) {
              suppressClick.current = false
              event.preventDefault()
              event.stopPropagation()
            }
          }}
        >
          {variant === 'segmented' ? (
            <Indicator
              value={current}
              motion={motion}
              part={parts?.indicator}
              horizontal={horizontal}
              gesture={gesture}
              register={registerIndicator}
            />
          ) : null}
          {children}
        </div>
      </DragContext.Provider>
    </Context.Provider>
  )
}
export function ToggleGroupItem({
  value,
  disabled = false,
  controlSize,
  variant = 'outline',
  tone = 'neutral',
  className,
  ...props
}: ToggleGroupItemProps) {
  const group = useOwner()
  const dragToSelect = useContext(DragContext)
  if (typeof value !== 'string') throw new TypeError('ToggleGroupItem requires a string value.')
  const pressed = isItemOpen(group.value, value),
    unavailable = disabled || group.disabled
  return (
    <Button
      {...props}
      type="button"
      role="button"
      value={value}
      tabIndex={0}
      disabled={unavailable}
      pressed={pressed}
      defaultPressed={undefined}
      aria-pressed={undefined}
      onPressedChange={next => group.setItemPressed(value, next)}
      controlSize={controlSize ?? group.controlSize}
      variant={group.variant === 'segmented' ? 'ghost' : variant}
      tone={tone}
      motion={group.motion === 'off' ? 'off' : props.motion}
      data-slot={joinIds('toggle-group-item', props['data-slot'])}
      data-value={value}
      data-selected={pressed ? '' : undefined}
      data-disabled={unavailable ? '' : undefined}
      className={cn(
        'relative z-10',
        group.variant === 'segmented' &&
          'bg-transparent hover:bg-transparent active:bg-transparent disabled:bg-transparent aria-busy:bg-transparent [background-image:none] shadow-none active:shadow-none inset-shadow-none aria-pressed:inset-ring-0 [border-color:transparent]',
        dragToSelect && [
          'aria-pressed:enabled:cursor-grab',
          group.orientation === 'horizontal'
            ? 'aria-pressed:enabled:[touch-action:pan-y_pinch-zoom]'
            : 'aria-pressed:enabled:[touch-action:pan-x_pinch-zoom]'
        ],
        className
      )}
    />
  )
}
function Indicator({
  value,
  motion,
  part,
  horizontal,
  gesture,
  register
}: {
  value: Selection
  motion: 'inherit' | 'off'
  part?: PartStyle
  horizontal: boolean
  gesture: RefObject<Gesture | null>
  register: (layout: LayoutWatch | null) => void
}) {
  const node = useRef<HTMLSpanElement>(null),
    measured = useRef(false),
    { ref: indicatorRef } = useTransitionHost('indicator', node, motion === 'off')
  useLayoutEffect(() => {
    const mark = node.current,
      root = mark?.closest<HTMLDivElement>('[data-slot~="toggle-group"]')
    if (!root || !mark) return
    const view = root.ownerDocument.defaultView!
    const items = () => groupItems(root)
    const layout = watchLayout(root, () => {
      const selected = items().find(
        item => item.getAttribute('aria-pressed') === 'true' && item.getClientRects().length > 0
      )
      if (!selected)
        return () => {
          measured.current = true
          if (!mark.hidden) mark.hidden = true
          mark.removeAttribute('data-rad-indicator-target')
        }
      const active = gesture.current
      const source = offsetBox(selected)
      const box =
        active?.moved && active.item === selected
          ? dragSegmentBox(enabledItems(root).map(offsetBox), source, active.delta, horizontal)
          : source
      const target = [box.left, box.top, box.width, box.height]
      return () => {
        measured.current = true
        if (mark.hidden) mark.hidden = false
        const serialized = JSON.stringify(target)
        if (mark.getAttribute('data-rad-indicator-target') === serialized) return
        for (const [index, axis] of ['x', 'y', 'width', 'height'].entries())
          mark.style.setProperty(`--_rad-indicator-target-${axis}`, `${target[index]}px`)
        mark.setAttribute('data-rad-indicator-target', serialized)
      }
    })
    const observe = () => layout.observe(items())
    const changes = new view.MutationObserver(records => {
      if (records.some(record => record.target !== mark && !mark.contains(record.target))) {
        observe()
        layout.request()
      }
    })
    changes.observe(root, {
      subtree: true,
      childList: true,
      characterData: true,
      attributes: true,
      attributeFilter: ['aria-pressed', 'class', 'style', 'hidden', 'dir']
    })
    for (let parent = root.parentElement; parent; parent = parent.parentElement)
      changes.observe(parent, { attributes: true, attributeFilter: ['dir', 'class', 'style'] })
    observe()
    // Mounting waits for the first pass; a new selection moves the indicator in its own frame.
    if (measured.current) layout.measure()
    register(layout)
    view.addEventListener('resize', layout.request)
    root.ownerDocument.fonts?.addEventListener('loadingdone', layout.request)
    return () => {
      register(null)
      changes.disconnect()
      layout.disconnect()
      view.removeEventListener('resize', layout.request)
      root.ownerDocument.fonts?.removeEventListener('loadingdone', layout.request)
    }
  }, [value, horizontal, gesture, register])
  return (
    <span
      ref={indicatorRef}
      aria-hidden="true"
      data-rad-indicator=""
      hidden={value === null}
      className="pointer-events-none absolute top-0 left-0 z-0 [translate:var(--_rad-indicator-x,var(--_rad-indicator-target-x,0px))_var(--_rad-indicator-y,var(--_rad-indicator-target-y,0px))] [width:var(--_rad-indicator-width,var(--_rad-indicator-target-width,0px))] [height:var(--_rad-indicator-height,var(--_rad-indicator-target-height,0px))]"
    >
      <span
        data-slot="toggle-group-indicator"
        className={cn(
          'box-border block size-full rounded-[var(--rad-toggle-group-indicator-radius,var(--_rad-segment-radius,0.25rem))] [corner-shape:var(--rad-control-corner-shape,round)] bg-[var(--rad-toggle-group-indicator-color,var(--rad-control-selected-background,var(--rad-color-surface,white)))] [border:var(--rad-control-border-width,1px)_solid_var(--rad-control-selected-border-color,transparent)] [box-shadow:var(--rad-toggle-group-indicator-shadow,var(--rad-control-selected-shadow,var(--rad-surface-shadow,0_1px_3px_#0002)))] forced-colors:bg-[Canvas] forced-colors:[outline:1px_solid_Highlight]',
          part?.className
        )}
        style={part?.style}
      />
    </span>
  )
}
