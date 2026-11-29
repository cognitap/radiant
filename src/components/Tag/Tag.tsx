'use client'

import { inlineActionClass } from '../shared/actionStyles.js'
import type { MouseEvent, ReactNode } from 'react'
import { Badge, type BadgeProps } from '../Badge/Badge.js'
import { Button } from '../Button/Button.js'
import { cn } from 'cn'
import { joinIds } from '../../internal/ids.js'
import { requireAccessibleName } from '../../internal/accessibleName.js'
import type { PartStyle } from '../../presentation.js'

export type TagProps = Omit<BadgeProps, 'decorative' | 'children'> & {
  children: ReactNode
  /** Name the actual removal Button, including when the content is rich. */
  removeLabel: string
  onRemove(event: MouseEvent<HTMLButtonElement>): void
  disabled?: boolean
  pending?: boolean
  parts?: { remove?: PartStyle }
}
/** Removable content uses the real Badge span and a real, named Button. */
export function Tag({
  removeLabel,
  onRemove,
  disabled = false,
  pending = false,
  parts,
  className,
  children,
  ...props
}: TagProps) {
  requireAccessibleName('Tag removal', { 'aria-label': removeLabel })
  return (
    <Badge
      {...props}
      decorative={false}
      data-slot={joinIds('tag', props['data-slot'])}
      className={cn(
        'gap-[var(--rad-tag-gap,0.25rem)] pe-[var(--rad-badge-padding-block,0.125rem)]',
        className
      )}
    >
      <span className="min-w-0 break-words">{children}</span>
      <Button
        type="button"
        variant="ghost"
        tone={props.tone ?? 'neutral'}
        controlSize="small"
        motion="off"
        iconOnly
        aria-label={removeLabel}
        disabled={disabled}
        pending={pending}
        data-slot="tag-remove"
        className={cn(
          inlineActionClass,
          'size-6 min-h-0 shrink-0 p-0 [&_svg]:size-3',
          '[--rad-button-radius:max(0px,calc(var(--rad-badge-radius,var(--rad-control-radius,0.5rem))_-_var(--rad-badge-padding-block,0.125rem)_-_var(--rad-badge-border-width,var(--rad-control-border-width,1px))))]',
          '[--rad-button-corner-shape:var(--rad-control-corner-shape,round)] [--rad-button-hover-layer:4%] [--rad-button-press-layer:8%]',
          parts?.remove?.className
        )}
        style={parts?.remove?.style}
        onClick={onRemove}
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
        >
          <path d="m4 4 8 8m0-8-8 8" />
        </svg>
      </Button>
    </Badge>
  )
}
