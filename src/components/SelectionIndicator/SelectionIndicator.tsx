'use client'

import { useLayoutEffect, useRef, type ComponentProps } from 'react'
import { cn } from 'cn'
import { joinIds } from '../../internal/ids.js'
import { watchLayout } from '../../internal/layoutPass.js'
import { useTransitionHost } from '../../motion/host.js'
import { useComposedRefs } from '../../react/useComposedRefs.js'
import type { ThemeStyle } from '../../themes/defineTheme.js'

export type SelectionIndicatorProps = Omit<
  ComponentProps<'span'>,
  | 'children'
  | 'dangerouslySetInnerHTML'
  | 'style'
  | 'hidden'
  | 'role'
  | 'tabIndex'
  | 'aria-hidden'
  | 'aria-label'
  | 'aria-labelledby'
> & {
  /**
   * Finds the selected element among the parent's descendants. The indicator re-measures on
   * attribute changes, so a match must start or stop through an attribute, not a property.
   */
  selector?: string
  /** Elements whose size changes can move the selected one. */
  itemSelector?: string
  /** Under `MotionProvider`, the edges ahead lead and the edges behind follow. */
  stretch?: boolean
  motion?: 'inherit' | 'off'
  style?: ThemeStyle
  'data-slot'?: string
}

const axes = ['x', 'y', 'width', 'height'] as const
const indicatorClass = [
  'pointer-events-none absolute top-0 left-0 z-[-1]',
  '[translate:calc(var(--_rad-indicator-x,var(--_rad-indicator-target-x,0px))_-_var(--rad-selection-indicator-outset-inline,0px))_calc(var(--_rad-indicator-y,var(--_rad-indicator-target-y,0px))_-_var(--rad-selection-indicator-outset-block,0px))]',
  '[width:calc(var(--_rad-indicator-width,var(--_rad-indicator-target-width,0px))_+_2_*_var(--rad-selection-indicator-outset-inline,0px))]',
  '[height:calc(var(--_rad-indicator-height,var(--_rad-indicator-target-height,0px))_+_2_*_var(--rad-selection-indicator-outset-block,0px))]',
  'rounded-[var(--rad-selection-indicator-radius,var(--rad-control-radius,0.5rem))] [corner-shape:var(--rad-control-corner-shape,round)]',
  'bg-[var(--rad-selection-indicator-color,var(--rad-control-selected-background,color-mix(in_oklab,var(--rad-color-accent,currentColor)_12%,var(--rad-color-surface,white))))]',
  'forced-colors:bg-[Canvas] forced-colors:[outline:1px_solid_Highlight]'
].join(' ')

/** The container's laid-out border box width, unrounded, as transforms leave it. */
function layoutWidth(container: HTMLElement) {
  const style = container.ownerDocument.defaultView!.getComputedStyle(container)
  const width = parseFloat(style.width)
  if (!Number.isFinite(width)) return container.offsetWidth
  if (style.boxSizing === 'border-box') return width
  const sides = ['paddingLeft', 'paddingRight', 'borderLeftWidth', 'borderRightWidth'] as const
  return sides.reduce((total, side) => total + (parseFloat(style[side]) || 0), width)
}

/**
 * The element's box in layout pixels from the origin of the container's scrolled content. Screen
 * rects keep the fractions that offsets round away; dividing by the container's scale undoes a
 * scaled ancestor.
 */
function boxWithin(element: HTMLElement, container: HTMLElement) {
  const outer = container.getBoundingClientRect(),
    inner = element.getBoundingClientRect(),
    width = layoutWidth(container),
    scale = width > 0 && outer.width > 0 ? outer.width / width : 1
  return [
    (inner.left - outer.left) / scale - container.clientLeft + container.scrollLeft,
    (inner.top - outer.top) / scale - container.clientTop + container.scrollTop,
    inner.width / scale,
    inner.height / scale
  ]
}

/** A decorative tile behind its positioned parent's selected descendant. */
export function SelectionIndicator({
  selector = '[aria-pressed="true"], [aria-selected="true"], [aria-current]:not([aria-current="false"])',
  itemSelector = '[aria-pressed], [aria-selected], [aria-current]',
  stretch = false,
  motion = 'inherit',
  ref,
  className,
  ...props
}: SelectionIndicatorProps) {
  const {
    role: _role,
    tabIndex: _tabIndex,
    'aria-label': _label,
    'aria-labelledby': _labelledBy,
    children: _children,
    dangerouslySetInnerHTML: _html,
    ...attributes
  }: ComponentProps<'span'> = props
  const node = useRef<HTMLSpanElement>(null),
    { ref: hostRef } = useTransitionHost('indicator', useComposedRefs(node, ref), motion === 'off')
  useLayoutEffect(() => {
    const mark = node.current,
      container = mark?.parentElement
    if (!mark || !container) return
    const view = container.ownerDocument.defaultView!
    const matches = (query: string) =>
      Array.from(container.querySelectorAll<HTMLElement>(query)).filter(item => item !== mark)
    const layout = watchLayout(container, () => {
      const selected = matches(selector).find(item => item.getClientRects().length > 0)
      const target = selected ? boxWithin(selected, container) : null
      return () => {
        if (mark.hidden !== !target) mark.hidden = !target
        if (!target) return mark.removeAttribute('data-rad-indicator-target')
        const serialized = JSON.stringify(target)
        if (mark.getAttribute('data-rad-indicator-target') === serialized) return
        for (const [index, axis] of axes.entries())
          mark.style.setProperty(`--_rad-indicator-target-${axis}`, `${target[index]}px`)
        mark.setAttribute('data-rad-indicator-target', serialized)
      }
    })
    const observe = () => layout.observe([...matches(itemSelector), ...matches(selector)])
    const changes = new view.MutationObserver(records => {
      if (records.some(record => record.target !== mark)) {
        observe()
        layout.request()
      }
    })
    changes.observe(container, {
      subtree: true,
      childList: true,
      characterData: true,
      attributes: true
    })
    observe()
    view.addEventListener('resize', layout.request)
    container.ownerDocument.fonts?.addEventListener('loadingdone', layout.request)
    return () => {
      changes.disconnect()
      layout.disconnect()
      view.removeEventListener('resize', layout.request)
      container.ownerDocument.fonts?.removeEventListener('loadingdone', layout.request)
    }
  }, [selector, itemSelector])
  return (
    <span
      {...attributes}
      ref={hostRef}
      aria-hidden="true"
      hidden
      data-slot={joinIds('selection-indicator', props['data-slot'])}
      data-rad-indicator-stretch={stretch ? '' : undefined}
      className={cn(indicatorClass, className)}
    />
  )
}
