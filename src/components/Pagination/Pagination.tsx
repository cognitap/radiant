import type { ComponentProps } from 'react'
import { Button, type ButtonProps } from '../Button/Button.js'
import {
  ComposedLink,
  type ComposedLinkProps,
  type ComposedLinkRenderProps
} from '../shared/composedLink.js'
import type { DistributiveOmit } from '../../internal/types.js'
import { cn } from 'cn'
import { joinIds } from '../../internal/ids.js'
import { requireAccessibleName, type AccessibleName } from '../../internal/accessibleName.js'
import type { ThemeStyle } from '../../themes/defineTheme.js'
import type { ControlSize } from '../../presentation.js'
import { actionVariants } from '../shared/actionStyles.js'
type Part<Host extends 'nav' | 'ol' | 'li' | 'span'> = Omit<
  ComponentProps<Host>,
  'style' | 'role'
> & { style?: ThemeStyle; 'data-slot'?: string }
export type PaginationProps = Part<'nav'> & AccessibleName
export type PaginationListProps = Part<'ol'>
export type PaginationItemProps = Part<'li'>
export type PaginationLinkRenderProps = ComposedLinkRenderProps
export type PaginationLinkProps = Omit<ComposedLinkProps, 'aria-current'> & { current?: boolean }
export type PaginationPreviousProps = Omit<PaginationLinkProps, 'current'>
export type PaginationNextProps = PaginationPreviousProps
export type PaginationButtonProps = DistributiveOmit<ButtonProps, 'aria-current' | 'role'> & {
  current?: boolean
}
export type PaginationUnavailableProps = Omit<Part<'span'>, 'aria-disabled' | 'tabIndex'> & {
  controlSize?: ControlSize
}
export type PaginationEllipsisProps = Omit<Part<'span'>, 'aria-hidden' | 'tabIndex'>
const itemClass =
  'min-w-[var(--rad-pagination-item-min-width,2rem)] rounded-[var(--rad-pagination-radius,var(--rad-control-radius,0.5rem))] tabular-nums'
export function Pagination({ className, ...props }: PaginationProps) {
  requireAccessibleName('Pagination', props)
  const nativeProps = { ...props, role: undefined }
  return (
    <nav
      {...nativeProps}
      data-slot={joinIds('pagination', props['data-slot'])}
      className={cn('min-w-0 max-w-full', className)}
    />
  )
}
export function PaginationList({ className, ...props }: PaginationListProps) {
  const nativeProps = { ...props, role: undefined }
  return (
    <ol
      {...nativeProps}
      data-slot={joinIds('pagination-list', props['data-slot'])}
      className={cn(
        'm-0 flex min-w-0 max-w-full list-none flex-wrap items-center gap-[var(--rad-pagination-gap,0.25rem)] p-0',
        className
      )}
    />
  )
}
export function PaginationItem({ className, ...props }: PaginationItemProps) {
  const nativeProps = { ...props, role: undefined }
  return (
    <li
      {...nativeProps}
      data-slot={joinIds('pagination-item', props['data-slot'])}
      className={cn('inline-flex min-w-0', className)}
    />
  )
}
export function PaginationLink({
  current = false,
  variant = current ? 'solid' : 'ghost',
  tone = current ? 'accent' : 'neutral',
  className,
  ...props
}: PaginationLinkProps) {
  return (
    <ComposedLink
      {...props}
      identity="pagination-link"
      variant={variant}
      tone={tone}
      aria-current={current ? 'page' : undefined}
      data-selected={current ? '' : undefined}
      className={cn(itemClass, className)}
    />
  )
}
export function PaginationPrevious({ children = 'Previous', ...props }: PaginationPreviousProps) {
  return (
    <PaginationLink
      {...props}
      rel={props.rel ?? (props.external ? 'prev noopener noreferrer' : 'prev')}
      data-slot={joinIds('pagination-previous', props['data-slot'])}
    >
      {children}
    </PaginationLink>
  )
}
export function PaginationNext({ children = 'Next', ...props }: PaginationNextProps) {
  return (
    <PaginationLink
      {...props}
      rel={props.rel ?? (props.external ? 'next noopener noreferrer' : 'next')}
      data-slot={joinIds('pagination-next', props['data-slot'])}
    >
      {children}
    </PaginationLink>
  )
}
export function PaginationButton({
  current = false,
  variant = current ? 'solid' : 'ghost',
  tone = current ? 'accent' : 'neutral',
  className,
  ...props
}: PaginationButtonProps) {
  return (
    <Button
      {...props}
      variant={variant}
      tone={tone}
      aria-current={current ? 'page' : undefined}
      data-selected={current ? '' : undefined}
      data-slot={joinIds('pagination-button', props['data-slot'])}
      className={cn(itemClass, className)}
    />
  )
}
export function PaginationUnavailable({
  controlSize = 'medium',
  className,
  ...props
}: PaginationUnavailableProps) {
  const nativeProps = { ...props, role: undefined, tabIndex: undefined }
  return (
    <span
      {...nativeProps}
      aria-disabled="true"
      data-slot={joinIds('pagination-unavailable', props['data-slot'])}
      className={cn(
        actionVariants({ variant: 'ghost', tone: 'neutral', controlSize }),
        itemClass,
        'pointer-events-none cursor-default opacity-[var(--rad-button-disabled-opacity,var(--rad-state-disabled-opacity,0.5))] forced-colors:border-[GrayText] forced-colors:text-[GrayText] forced-colors:opacity-100',
        className
      )}
    />
  )
}
export function PaginationEllipsis({
  className,
  children = '…',
  ...props
}: PaginationEllipsisProps) {
  const nativeProps = { ...props, role: undefined, tabIndex: undefined }
  return (
    <span
      {...nativeProps}
      aria-hidden="true"
      data-slot={joinIds('pagination-ellipsis', props['data-slot'])}
      className={cn(
        itemClass,
        'inline-flex items-center justify-center select-none [color:var(--rad-color-muted-foreground)]',
        className
      )}
    >
      {children}
    </span>
  )
}
