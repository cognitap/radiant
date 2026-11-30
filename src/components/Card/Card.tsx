import { headings as headingTag, type HeadingLevel } from '../../internal/headings.js'
import type { ComponentProps } from 'react'
import { cva } from 'class-variance-authority'
import { cn } from 'cn'
import { joinIds } from '../../internal/ids.js'
import type { ThemeStyle } from '../../themes/defineTheme.js'
import type { Spacing } from '../../presentation.js'
import {
  ComposedLink,
  type ComposedLinkProps,
  type ComposedLinkRenderProps
} from '../shared/composedLink.js'

const colorMotionClass =
  'transition-colors duration-[var(--rad-motion-color-duration,150ms)] motion-reduce:transition-none'

const cardVariants = cva(
  [
    colorMotionClass,
    'font-[family-name:var(--rad-typography-roles-ui-body-family,system-ui,sans-serif)] tracking-[var(--rad-typography-roles-ui-body-letter-spacing,-0.011em)] text-[length:var(--rad-typography-roles-ui-body-size,0.875rem)] font-[number:var(--rad-typography-roles-ui-body-weight,400)] leading-[var(--rad-typography-roles-ui-body-line-height,1.5)]',
    'box-border grid w-full min-w-0 gap-[var(--rad-card-gap,var(--rad-surface-gap,1rem))] text-start antialiased',
    'rounded-[var(--rad-card-radius,var(--rad-surface-radius,0.75rem))]',
    '[corner-shape:var(--rad-card-corner-shape,var(--rad-surface-corner-shape,round))]',
    '[border-width:var(--rad-card-border-width,var(--rad-surface-border-width,1px))]',
    '[border-style:var(--rad-card-border-style,var(--rad-surface-border-style,solid))]',
    '[border-color:var(--rad-card-border-color,var(--rad-color-border,oklch(0.885_0.005_286)))]',
    'bg-[var(--rad-card-background,var(--rad-color-surface,oklch(1_0_0)))]',
    '[color:var(--rad-card-color,var(--rad-color-foreground,oklch(0.21_0.006_286)))]',
    '[box-shadow:var(--rad-card-shadow,var(--rad-surface-shadow,0_1px_2px_0_rgb(0_0_0/0.06)))]',
    '[backdrop-filter:var(--rad-surface-backdrop-filter,none)]',
    'forced-colors:border-[CanvasText] forced-colors:bg-[Canvas] forced-colors:text-[CanvasText] forced-colors:shadow-none'
  ],
  {
    variants: {
      padding: {
        tight:
          'p-[var(--rad-card-padding-tight,calc(var(--rad-card-padding,var(--rad-surface-padding,1.5rem))*2/3))]',
        normal: 'p-[var(--rad-card-padding,var(--rad-surface-padding,1.5rem))]',
        airy: 'p-[var(--rad-card-padding-airy,calc(var(--rad-card-padding,var(--rad-surface-padding,1.5rem))*4/3))]'
      }
    },
    defaultVariants: { padding: 'normal' }
  }
)

const cardHeaderVariants = cva([
  'grid min-w-0 gap-[var(--rad-card-header-gap,var(--rad-spacing-header-gap,0.375rem))]'
])

const cardTitleVariants = cva([
  colorMotionClass,
  'm-0 min-w-0 break-words',
  'font-[family-name:var(--rad-typography-roles-ui-title-family,system-ui,sans-serif)] tracking-[var(--rad-typography-roles-ui-title-letter-spacing,-0.015em)]',
  'text-[length:var(--rad-card-title-size,var(--rad-typography-roles-ui-title-size,1.125rem))] leading-[var(--rad-typography-roles-ui-title-line-height,1.3)]',
  'font-[number:var(--rad-card-title-weight,var(--rad-typography-roles-ui-title-weight,600))]',
  'forced-colors:text-[CanvasText]'
])

const cardDescriptionVariants = cva([
  colorMotionClass,
  'm-0 min-w-0 break-words',
  '[color:var(--rad-card-description-color,var(--rad-color-muted-foreground,oklch(0.45_0.01_286)))]',
  'font-[family-name:var(--rad-typography-roles-ui-supporting-family,system-ui,sans-serif)] font-[number:var(--rad-typography-roles-ui-supporting-weight,400)] tracking-[var(--rad-typography-roles-ui-supporting-letter-spacing,0em)]',
  'text-[length:var(--rad-card-description-size,var(--rad-typography-roles-ui-supporting-size,0.8125rem))] leading-[var(--rad-typography-roles-ui-supporting-line-height,1.5)]',
  'forced-colors:text-[CanvasText]'
])

const cardContentVariants = cva(['min-w-0 break-words'])

const cardFooterVariants = cva([
  'flex min-w-0 flex-wrap items-center gap-[var(--rad-card-footer-gap,var(--rad-spacing-footer-gap,0.5rem))]'
])

export type CardHeadingLevel = HeadingLevel

type CardPartProps<Host extends 'div' | 'h2' | 'p'> = Omit<ComponentProps<Host>, 'style'> & {
  style?: ThemeStyle
  'data-slot'?: string
}

/** Passive div host. Compose native actions, form state and dedicated motion wrappers explicitly. */
export type CardProps = CardPartProps<'div'> & {
  /** Step of the card padding scale; `normal` keeps `--rad-card-padding`. */
  padding?: Spacing
}

export type CardLinkRenderProps = ComposedLinkRenderProps
export type CardLinkProps = Omit<ComposedLinkProps, 'variant' | 'tone' | 'controlSize'> &
  Pick<CardProps, 'padding'>

export type CardHeaderProps = CardPartProps<'div'>

export type CardTitleProps = CardPartProps<'h2'> & {
  /** Semantic heading host; choose a level that fits the surrounding page outline. */
  level?: CardHeadingLevel
}

export type CardDescriptionProps = CardPartProps<'p'>

export type CardContentProps = CardPartProps<'div'>

export type CardFooterProps = CardPartProps<'div'>

export function Card({ padding, className, ...props }: CardProps) {
  return (
    <div
      {...props}
      className={cn(cardVariants({ padding }), className)}
      data-slot={joinIds('card', props['data-slot'])}
    />
  )
}

/** A single link that paints the card surface and takes its layout parts as children. */
export function CardLink({ padding, className, draggable = false, ...props }: CardLinkProps) {
  return (
    <ComposedLink
      {...props}
      identity="card card-link"
      variant="subtle"
      tone="neutral"
      draggable={draggable}
      className={cn(
        cardVariants({ padding }),
        'no-underline hover:no-underline hover:[color:var(--rad-card-color,var(--rad-color-foreground,oklch(0.21_0.006_286)))]',
        'hover:bg-[color-mix(in_oklch,var(--rad-card-background,var(--rad-color-surface,white)),currentColor_5%)] active:bg-[color-mix(in_oklch,var(--rad-card-background,var(--rad-color-surface,white)),currentColor_8%)]',
        'forced-colors:hover:border-[Highlight] forced-colors:active:border-[Highlight]',
        className
      )}
    />
  )
}

export function CardHeader({ className, ...props }: CardHeaderProps) {
  return (
    <div
      {...props}
      className={cn(cardHeaderVariants(), className)}
      data-slot={joinIds('card-header', props['data-slot'])}
    />
  )
}

export function CardTitle({ level = 2, className, children, ...props }: CardTitleProps) {
  const Tag = headingTag[level]
  return (
    <Tag
      {...props}
      className={cn(cardTitleVariants(), className)}
      data-slot={joinIds('card-title', props['data-slot'])}
    >
      {children}
    </Tag>
  )
}

export function CardDescription({ className, ...props }: CardDescriptionProps) {
  return (
    <p
      {...props}
      className={cn(cardDescriptionVariants(), className)}
      data-slot={joinIds('card-description', props['data-slot'])}
    />
  )
}

export function CardContent({ className, ...props }: CardContentProps) {
  return (
    <div
      {...props}
      className={cn(cardContentVariants(), className)}
      data-slot={joinIds('card-content', props['data-slot'])}
    />
  )
}

export function CardFooter({ className, ...props }: CardFooterProps) {
  return (
    <div
      {...props}
      className={cn(cardFooterVariants(), className)}
      data-slot={joinIds('card-footer', props['data-slot'])}
    />
  )
}
