import type { ComponentProps } from 'react'
import { cn } from 'cn'
import { joinIds } from '../../internal/ids.js'
import type { CatalogAlignment, CatalogJustify } from '../../catalog/types.js'
import type { Orientation, Spacing } from '../../presentation.js'
import type { ThemeStyle } from '../../themes/defineTheme.js'
import { pickLayoutClass, spacingGapClasses } from '../shared/layoutStyles.js'

/** Cross-axis alignment of children. */
export type StackAlign = CatalogAlignment
/** Main-axis distribution of children; `stretch` makes children share the line equally. */
export type StackJustify = CatalogJustify

export type StackProps = Omit<ComponentProps<'div'>, 'style'> & {
  /** Main axis: `vertical` (the default) stacks children top to bottom. */
  orientation?: Orientation
  /** Space between children from the theme spacing scale. */
  gap?: Spacing
  align?: StackAlign
  justify?: StackJustify
  /** Lets children wrap onto more lines when space runs out. */
  wrap?: boolean
  style?: ThemeStyle
  'data-slot'?: string
}

const orientations: Record<Orientation, string> = {
  horizontal: 'flex-row',
  vertical: 'flex-col'
}
const alignments: Record<StackAlign, string> = {
  start: 'items-start',
  center: 'items-center',
  end: 'items-end',
  stretch: 'items-stretch'
}
const justifications: Record<StackJustify, string> = {
  start: 'justify-start',
  center: 'justify-center',
  end: 'justify-end',
  between: 'justify-between',
  around: 'justify-around',
  evenly: 'justify-evenly',
  stretch: 'justify-start [:where(&>*)]:flex-1'
}

/** One-dimensional flex layout spaced by the theme spacing scale. */
export function Stack({
  orientation = 'vertical',
  gap = 'normal',
  align = 'stretch',
  justify = 'start',
  wrap = false,
  className,
  ...props
}: StackProps) {
  return (
    <div
      {...props}
      data-slot={joinIds('stack', props['data-slot'])}
      className={cn(
        'flex min-w-0',
        pickLayoutClass('Stack', orientations, 'orientation', orientation),
        pickLayoutClass('Stack', spacingGapClasses, 'gap', gap),
        pickLayoutClass('Stack', alignments, 'align', align),
        pickLayoutClass('Stack', justifications, 'justify', justify),
        wrap ? 'flex-wrap' : 'flex-nowrap',
        className
      )}
    />
  )
}
