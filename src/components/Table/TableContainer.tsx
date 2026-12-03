'use client'

import type { ComponentProps, KeyboardEvent } from 'react'
import { cn } from 'cn'
import { requireAccessibleName, type AccessibleName } from '../../internal/accessibleName.js'
import { composeAction } from '../../internal/events.js'
import { joinIds } from '../../internal/ids.js'
import type { ThemeStyle } from '../../themes/defineTheme.js'
import { focusRingClass } from '../shared/focusStyles.js'
import { scrollbarClass } from '../shared/scrollbarStyles.js'

export type TableContainerProps = Omit<
  ComponentProps<'section'>,
  'aria-label' | 'aria-labelledby' | 'role' | 'style' | 'tabIndex'
> &
  AccessibleName & {
    style?: ThemeStyle
    'data-slot'?: string
  }

function scrollWithArrowKey(event: KeyboardEvent<HTMLElement>) {
  const { currentTarget, target, key, altKey, ctrlKey, metaKey, shiftKey } = event
  if (target !== currentTarget || altKey || ctrlKey || metaKey || shiftKey) return
  if (key !== 'ArrowLeft' && key !== 'ArrowRight') return

  const previous = currentTarget.scrollLeft
  currentTarget.scrollBy({ left: key === 'ArrowLeft' ? -40 : 40, behavior: 'instant' })
  if (currentTarget.scrollLeft !== previous) event.preventDefault()
}

/** A named scroll region for tables that can overflow horizontally. */
export function TableContainer({ className, onKeyDown, ...props }: TableContainerProps) {
  requireAccessibleName('TableContainer', props)
  const nativeProps = { ...props, role: undefined, tabIndex: 0 }
  return (
    // oxlint-disable-next-line jsx-a11y/no-static-element-interactions -- The named region is a focusable native scroll viewport.
    <section
      {...nativeProps}
      data-slot={joinIds('table-container', props['data-slot'])}
      onKeyDown={composeAction(onKeyDown, scrollWithArrowKey)}
      className={cn(
        'min-w-0 max-w-full overflow-auto rounded-[var(--rad-table-radius,var(--rad-surface-radius,0.75rem))] [corner-shape:var(--rad-surface-corner-shape,round)] border-[length:var(--rad-table-border-width,var(--rad-surface-border-width,1px))] [border-style:var(--rad-surface-border-style,solid)] border-[var(--rad-table-border-color,var(--rad-color-border))] [box-shadow:var(--rad-table-shadow,var(--rad-surface-shadow,none))] forced-colors:border-[CanvasText]',
        focusRingClass,
        scrollbarClass,
        'rad-scroll-edge [--_rad-scroll-edge-fade:var(--rad-table-edge-fade,2rem)]',
        className
      )}
    />
  )
}
