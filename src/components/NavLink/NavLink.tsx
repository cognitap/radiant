'use client'

import type { ReactNode } from 'react'
import {
  ComposedLink,
  type ComposedLinkProps,
  type ComposedLinkRenderProps
} from '../shared/composedLink.js'
import {
  Collapsible,
  CollapsibleTrigger,
  CollapsibleContent,
  type CollapsibleProps,
  type CollapsibleTriggerProps,
  type CollapsibleContentProps
} from '../Collapsible/Collapsible.js'
import { cn } from 'cn'
import { controlMetrics } from '../shared/controlStyles.js'
import { joinIds } from '../../internal/ids.js'
import type { ControlSize, PartStyle } from '../../presentation.js'
import { focusRingClass } from '../shared/focusStyles.js'

type LabelParts = { icon?: PartStyle; label?: PartStyle; description?: PartStyle }
type ContentProps = {
  children: ReactNode
  icon?: ReactNode
  description?: ReactNode
  parts?: LabelParts
}
type ItemProps = ContentProps & { controlSize?: ControlSize }
export type NavLinkRenderProps = ComposedLinkRenderProps
export type NavLinkProps = Omit<
  ComposedLinkProps,
  'children' | 'aria-current' | 'variant' | 'tone'
> &
  ItemProps & { active?: boolean }
export type NavLinkGroupProps = CollapsibleProps
export type NavLinkGroupTriggerProps = Omit<
  CollapsibleTriggerProps,
  'children' | 'role' | 'aria-current' | 'aria-expanded' | 'aria-controls'
> &
  ItemProps
export type NavLinkGroupContentProps = CollapsibleContentProps

const itemClass = [
  'box-border flex w-full min-w-0 items-center text-start no-underline hover:no-underline min-h-[var(--_rad-control-height)]',
  'gap-[var(--rad-nav-link-gap,0.5rem)] px-[var(--rad-nav-link-padding-inline,var(--_rad-control-padding))] py-[var(--rad-nav-link-padding-block,0.375rem)] rounded-[var(--rad-nav-link-radius,var(--rad-control-radius,0.5rem))] [corner-shape:var(--rad-control-corner-shape,round)]',
  'font-[family-name:var(--rad-nav-link-font-family,var(--rad-typography-roles-ui-label-family,system-ui,sans-serif))] text-[length:var(--rad-nav-link-font-size,var(--_rad-control-font-size))] font-[number:var(--rad-nav-link-font-weight,var(--rad-typography-roles-ui-label-weight,550))] leading-[var(--rad-typography-roles-ui-label-line-height,1.4)]',
  '[color:var(--rad-nav-link-color,var(--rad-color-foreground))] hover:[color:var(--rad-nav-link-color,var(--rad-color-foreground))] hover:bg-[var(--rad-nav-link-hover-background,color-mix(in_oklch,var(--rad-color-foreground)_6%,transparent))]',
  'forced-colors:bg-[Canvas] forced-colors:text-[CanvasText] forced-colors:hover:bg-[ButtonFace] forced-colors:hover:text-[CanvasText]',
  focusRingClass,
  'focus-visible:[--_rad-focus-color:var(--rad-nav-link-focus-color)] focus-visible:[--_rad-focus-width:var(--rad-nav-link-focus-width)] focus-visible:[--_rad-focus-offset:var(--rad-nav-link-focus-offset)] focus-visible:[--_rad-focus-style:var(--rad-nav-link-focus-style)]'
]
function Content({ children, icon, description, parts }: ContentProps) {
  const hasIcon = icon !== undefined && icon !== null && icon !== false
  const hasDescription = description !== undefined && description !== null && description !== false
  return (
    <>
      {hasIcon && (
        <span
          aria-hidden="true"
          data-slot="nav-link-icon"
          className={cn(
            'flex shrink-0 items-center [&_svg]:size-[var(--_rad-control-indicator-size)]',
            parts?.icon?.className
          )}
          style={parts?.icon?.style}
        >
          {icon}
        </span>
      )}
      <span
        data-slot="nav-link-body"
        className={cn(
          'min-w-0 flex-1',
          // Keep the link named while its hidden label wrapper leaves the flex layout.
          hasIcon &&
            !hasDescription &&
            'in-[[data-slot~=sidebar][data-collapsed]_[data-slot~=nav-link]]:has-[>[data-slot=nav-link-label]>[data-slot~=sidebar-item-label]:only-child]:sr-only'
        )}
      >
        <span
          data-slot="nav-link-label"
          className={cn('block [overflow-wrap:anywhere]', parts?.label?.className)}
          style={parts?.label?.style}
        >
          {children}
        </span>
        {hasDescription && (
          <span
            data-slot="nav-link-description"
            className={cn(
              'block [overflow-wrap:anywhere] font-[family-name:var(--rad-typography-roles-ui-supporting-family,system-ui,sans-serif)] text-[length:var(--rad-nav-link-description-size,var(--rad-typography-roles-ui-supporting-size,0.8125rem))] font-normal leading-[var(--rad-typography-roles-ui-supporting-line-height,1.5)] [color:var(--rad-nav-link-description-color,var(--rad-color-muted-foreground))] forced-colors:[color:inherit]',
              parts?.description?.className
            )}
            style={parts?.description?.style}
          >
            {description}
          </span>
        )}
      </span>
    </>
  )
}
/** A real Link; the consumer's router owns which destination is current. */
export function NavLink({
  active = false,
  controlSize = 'medium',
  icon,
  description,
  parts,
  children,
  className,
  ...props
}: NavLinkProps) {
  if (typeof active !== 'boolean') throw new TypeError('NavLink active must be boolean.')
  return (
    <ComposedLink
      {...props}
      identity="nav-link"
      variant="subtle"
      tone="neutral"
      controlSize={controlSize}
      aria-current={active ? 'page' : undefined}
      data-selected={active ? '' : undefined}
      className={cn(
        controlMetrics({ controlSize }),
        itemClass,
        'in-[[data-slot~=sidebar][data-collapsed]]:justify-center',
        'border-[1px] border-solid border-transparent py-[max(0px,calc(var(--rad-nav-link-padding-block,0.375rem)-1px))] data-selected:[border-color:var(--rad-nav-link-indicator-color,transparent)] data-selected:bg-[var(--rad-nav-link-active-background,var(--rad-control-selected-background,var(--rad-color-neutral)))] data-selected:[color:var(--rad-nav-link-active-color,var(--rad-control-selected-foreground,var(--rad-color-foreground)))] data-selected:[box-shadow:var(--rad-control-selected-shadow,none)] data-selected:font-[number:var(--rad-typography-heading-weight,600)]',
        'data-selected:[&_[data-slot=nav-link-description]]:[color:inherit] data-selected:hover:bg-[var(--rad-nav-link-active-background,var(--rad-control-selected-background,var(--rad-color-neutral)))] data-selected:hover:[color:var(--rad-nav-link-active-color,var(--rad-control-selected-foreground,var(--rad-color-foreground)))]',
        'forced-colors:data-selected:border-[Highlight] forced-colors:data-selected:bg-[Highlight] forced-colors:data-selected:text-[HighlightText] forced-colors:data-selected:hover:bg-[Highlight] forced-colors:data-selected:hover:text-[HighlightText]',
        className
      )}
    >
      <Content {...{ icon, description, parts, children }} />
    </ComposedLink>
  )
}
/** Disclosure headers stay summaries; destination anchors belong in Content. */
export function NavLinkGroup({ className, 'data-slot': slot, ...props }: NavLinkGroupProps) {
  return (
    <Collapsible
      {...props}
      data-slot={joinIds('nav-link-group', slot)}
      className={cn(
        'rounded-none [border-width:0px] bg-transparent [box-shadow:none] [backdrop-filter:none] [&::details-content]:overflow-clip [&::details-content]:[overflow-clip-margin:0.375rem]',
        className
      )}
    />
  )
}
export function NavLinkGroupTrigger({
  controlSize = 'medium',
  icon,
  description,
  parts,
  children,
  className,
  'data-slot': slot,
  ...props
}: NavLinkGroupTriggerProps) {
  const native = {
    ...props,
    role: undefined,
    'aria-current': undefined,
    'aria-expanded': undefined,
    'aria-controls': undefined
  }
  return (
    <CollapsibleTrigger
      {...native}
      data-slot={joinIds('nav-link-group-trigger', slot)}
      data-control-size={controlSize}
      className={cn(controlMetrics({ controlSize }), itemClass, className)}
    >
      <Content {...{ icon, description, parts, children }} />
    </CollapsibleTrigger>
  )
}
export function NavLinkGroupContent({
  className,
  'data-slot': slot,
  ...props
}: NavLinkGroupContentProps) {
  return (
    <CollapsibleContent
      {...props}
      data-slot={joinIds('nav-link-group-content', slot)}
      className={cn('pt-2 pb-2 pe-2 ps-[var(--rad-nav-link-indent,1rem)]', className)}
    />
  )
}
