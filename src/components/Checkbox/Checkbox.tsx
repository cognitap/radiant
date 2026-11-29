'use client'

import { useCallback, useLayoutEffect, useRef, type ComponentProps, type ReactNode } from 'react'
import { cva } from 'class-variance-authority'
import { cn } from 'cn'
import { joinIds } from '../../internal/ids.js'
import { useComposedRefs } from '../../react/useComposedRefs.js'
import { useNativeOwner, type CheckedOwner } from '../../react/useNativeOwner.js'
import { controlBorderClass, controlMetrics, indicatorPressClass } from '../shared/controlStyles.js'
import type { ThemeStyle } from '../../themes/defineTheme.js'
import type { ControlSize, ControlParts } from '../../presentation.js'
import { useFieldControl } from '../Field/Field.js'
import { StandardIcon, useHasIcon } from '../IconProvider/IconProvider.js'
import { focusRingClass } from '../shared/focusStyles.js'

const checkboxVariants = cva([
  controlBorderClass,
  'peer col-start-1 row-start-1 m-0 box-border appearance-none',
  'size-[var(--rad-checkbox-size,var(--_rad-control-indicator-size))]',
  'rounded-[var(--rad-checkbox-radius,min(var(--rad-control-radius,0.5rem),calc(var(--rad-checkbox-size,var(--_rad-control-indicator-size))*0.25)))]',
  '[corner-shape:var(--rad-checkbox-corner-shape,var(--rad-control-corner-shape,round))]',
  '[border-width:var(--rad-checkbox-border-width,var(--rad-control-border-width,1px))]',
  '[border-style:var(--rad-checkbox-border-style,var(--rad-control-border-style,solid))]',
  '[border-color:var(--rad-checkbox-border-color,var(--_rad-control-border))]',
  'bg-[var(--rad-checkbox-background,var(--rad-color-surface,oklch(1_0_0)))]',
  'checked:not-indeterminate:bg-[var(--rad-checkbox-checked-background,var(--_rad-checkbox-icon-fill,var(--rad-checkbox-background,var(--rad-color-surface,oklch(1_0_0)))))]',
  'checked:not-indeterminate:[border-color:var(--rad-checkbox-checked-border,var(--_rad-checkbox-icon-edge,var(--rad-checkbox-border-color,var(--_rad-control-border))))]',
  '[box-shadow:var(--rad-control-indicator-shadow,none)]',
  'checked:[box-shadow:var(--rad-control-indicator-checked-shadow,none)] indeterminate:[box-shadow:var(--rad-control-indicator-checked-shadow,none)]',
  'data-invalid:[--_rad-invalid-border:var(--rad-checkbox-invalid-border,var(--rad-color-invalid,oklch(0.56_0.19_25)))] data-invalid:[border-color:var(--_rad-invalid-border)]',
  'in-[[data-slot~=checkbox-group][data-invalid]]:[--_rad-invalid-border:var(--rad-checkbox-invalid-border,var(--rad-color-invalid,oklch(0.56_0.19_25)))] in-[[data-slot~=checkbox-group][data-invalid]]:[border-color:var(--_rad-invalid-border)]',
  focusRingClass,
  'focus-visible:[--_rad-focus-color:var(--rad-checkbox-focus-color)] focus-visible:[--_rad-focus-width:var(--rad-checkbox-focus-width)] focus-visible:[--_rad-focus-offset:var(--rad-checkbox-focus-offset)] focus-visible:[--_rad-focus-style:var(--rad-checkbox-focus-style)]',
  'disabled:cursor-not-allowed',
  'disabled:[border-color:var(--rad-checkbox-disabled-border,var(--rad-color-disabled-border,oklch(0.88_0.005_286)))]',
  'disabled:checked:bg-[var(--rad-checkbox-disabled-background,var(--rad-color-disabled-background,oklch(0.96_0.005_286)))]',
  'disabled:indeterminate:bg-[var(--rad-checkbox-disabled-background,var(--rad-color-disabled-background,oklch(0.96_0.005_286)))]',
  'forced-colors:border-[CanvasText]',
  'forced-colors:disabled:border-[GrayText] forced-colors:disabled:bg-[Canvas]'
])

const markClass =
  'pointer-events-none absolute [color:var(--rad-checkbox-mark,var(--rad-color-accent-foreground,oklch(0.985_0_0)))] peer-disabled:[color:var(--rad-checkbox-mark,var(--rad-color-muted-foreground,oklch(0.45_0.01_286)))] forced-colors:text-[HighlightText] forced-colors:peer-disabled:text-[GrayText]'

const iconMarkClass = 'inset-0 size-full scale-65'
const squareMarkClass =
  '[--_rad-checkbox-square:0.6] [corner-shape:var(--rad-checkbox-corner-shape,var(--rad-control-corner-shape,round))] [color:var(--rad-checkbox-mark,var(--rad-color-accent,oklch(0.21_0.006_286)))] forced-colors:text-[Highlight] forced-colors:[forced-color-adjust:none]'

const checkMarkClass = 'opacity-0 peer-checked:opacity-100 peer-indeterminate:opacity-0'
const indeterminateMarkClass = 'opacity-0 peer-indeterminate:opacity-100'

const rowClass =
  'inline-flex min-h-6 min-w-0 max-w-full cursor-pointer items-center gap-[var(--rad-checkbox-gap,var(--rad-spacing-label-gap,0.5rem))] select-none has-disabled:cursor-not-allowed'

const labelClass =
  'min-w-0 break-words font-[family-name:var(--rad-typography-roles-ui-label-family,system-ui,sans-serif)] tracking-[var(--rad-typography-roles-ui-label-letter-spacing,-0.011em)] font-normal [color:var(--rad-checkbox-label-color,var(--rad-color-foreground,oklch(0.21_0.006_286)))] text-[length:var(--rad-checkbox-label-size,var(--_rad-control-font-size))] leading-[var(--rad-typography-roles-ui-label-line-height,1.4)]'

export type CheckboxProps = Omit<
  ComponentProps<'input'>,
  'type' | 'checked' | 'defaultChecked' | 'readOnly' | 'style'
> &
  CheckedOwner & {
    /** Convenience label; omit it when Field supplies the single control's label. */
    label?: ReactNode
    /** Native mixed presentation, independent of checked and the submitted value. */
    indeterminate?: boolean
    /** Shared visual metrics, matching Input and RadioGroup. */
    controlSize?: ControlSize
    /** Input styles. Parts style the wrapper, label and decorative indicators. */
    style?: ThemeStyle
    /** Additional composed identities; the checkbox token is always retained. */
    'data-slot'?: string
    parts?: ControlParts
  }

function hasContent(value: ReactNode) {
  return value != null && value !== false && value !== ''
}

export function Checkbox({
  className,
  controlSize = 'medium',
  parts,
  label,
  indeterminate = false,
  id,
  disabled,
  required,
  checked,
  defaultChecked,
  ref,
  'aria-describedby': ariaDescribedBy,
  'aria-invalid': ariaInvalid,
  'aria-required': ariaRequired,
  'data-slot': slot,
  ...props
}: CheckboxProps) {
  useNativeOwner('Checkbox', checked, defaultChecked)
  const labelled = hasContent(label)
  const control = useFieldControl({
    id,
    disabled,
    required,
    'aria-invalid': ariaInvalid,
    'aria-required': ariaRequired,
    'aria-describedby': ariaDescribedBy
  })
  const controlNode = (
    <CheckboxControl
      {...props}
      {...control}
      ref={ref}
      className={className}
      controlSize={controlSize}
      parts={parts}
      insideLabel={labelled}
      indeterminate={indeterminate}
      checked={checked}
      defaultChecked={defaultChecked}
      data-slot={slot}
    />
  )

  if (!labelled) return controlNode

  return (
    <label
      dir={props.dir}
      className={cn(rowClass, parts?.wrapper?.className)}
      style={parts?.wrapper?.style}
      data-slot="checkbox-wrapper"
    >
      {controlNode}
      <span
        className={cn(labelClass, controlMetrics({ controlSize }), parts?.label?.className)}
        style={parts?.label?.style}
        data-slot="checkbox-label"
      >
        {label}
      </span>
    </label>
  )
}

type CheckboxControlProps = Omit<ComponentProps<'input'>, 'type' | 'style'> & {
  controlSize?: ControlSize
  indeterminate?: boolean
  insideLabel?: boolean
  parts?: ControlParts
  style?: ThemeStyle
  'data-slot'?: string
}

/** Shared checkbox face. Tree uses it inside a decorative wrapper while owning selection and focus. */
export function CheckboxControl({
  className,
  controlSize = 'medium',
  parts,
  insideLabel = false,
  indeterminate = false,
  checked,
  ref,
  'data-slot': slot,
  ...props
}: CheckboxControlProps) {
  const controlled = checked !== undefined
  const nodeRef = useRef<HTMLInputElement>(null)
  const initialise = useCallback(
    (node: HTMLInputElement | null) => {
      nodeRef.current = node
      if (node) {
        node.indeterminate = indeterminate
        if (controlled) node.defaultChecked = node.checked
      }
    },
    [indeterminate, controlled]
  )
  const hostRef = useComposedRefs(initialise, ref)
  const hasCheck = useHasIcon('check')
  const hasIndeterminate = useHasIcon('indeterminate')
  useLayoutEffect(() => {
    if (nodeRef.current) {
      nodeRef.current.indeterminate = indeterminate
      if (controlled) nodeRef.current.defaultChecked = !!checked
    }
  })
  return (
    <span
      dir={!insideLabel ? props.dir : undefined}
      className={cn(
        'relative inline-grid w-fit shrink-0',
        indicatorPressClass,
        'motion-safe:in-[[data-physis-scope]]:has-[>input:active:enabled]:scale-none',
        !insideLabel && parts?.wrapper?.className
      )}
      style={!insideLabel ? parts?.wrapper?.style : undefined}
      data-slot={!insideLabel ? 'checkbox-wrapper' : undefined}
    >
      <input
        {...props}
        checked={checked}
        ref={hostRef}
        className={cn(
          checkboxVariants(),
          controlMetrics({ controlSize }),
          hasCheck &&
            '[--_rad-checkbox-icon-fill:var(--rad-color-accent,oklch(0.21_0.006_286))] [--_rad-checkbox-icon-edge:var(--rad-checkbox-checked-background,var(--_rad-checkbox-icon-fill))] forced-colors:checked:not-indeterminate:bg-[Highlight]',
          hasIndeterminate &&
            'indeterminate:bg-[var(--rad-checkbox-checked-background,var(--rad-color-accent,oklch(0.21_0.006_286)))] indeterminate:[border-color:var(--rad-checkbox-checked-border,var(--rad-checkbox-checked-background,var(--rad-color-accent,oklch(0.21_0.006_286))))] forced-colors:indeterminate:bg-[Highlight]',
          className
        )}
        data-control-size={controlSize}
        data-slot={joinIds('checkbox', slot)}
        type="checkbox"
      />
      {hasCheck ? (
        <span
          aria-hidden="true"
          className={cn(markClass, iconMarkClass, checkMarkClass, parts?.indicator?.className)}
          style={parts?.indicator?.style}
          data-slot="checkbox-indicator"
        >
          <StandardIcon
            name="check"
            className="block size-full"
            fallback={null}
          />
        </span>
      ) : (
        <span
          aria-hidden="true"
          className={cn(
            markClass,
            checkMarkClass,
            squareMarkClass,
            'inset-0 size-full scale-[var(--_rad-checkbox-square)] rounded-[var(--rad-checkbox-radius,min(var(--rad-control-radius,0.5rem),25%))] bg-current',
            parts?.indicator?.className
          )}
          style={parts?.indicator?.style}
          data-slot="checkbox-indicator"
        />
      )}
      {hasIndeterminate ? (
        <span
          aria-hidden="true"
          className={cn(
            markClass,
            iconMarkClass,
            indeterminateMarkClass,
            parts?.indicator?.className
          )}
          style={parts?.indicator?.style}
          data-slot="checkbox-indicator"
        >
          <StandardIcon
            name="indeterminate"
            className="block size-full"
            fallback={null}
          />
        </span>
      ) : (
        <span
          aria-hidden="true"
          className={cn(
            markClass,
            indeterminateMarkClass,
            squareMarkClass,
            'inset-[calc((1_-_var(--_rad-checkbox-square))*50%)] box-border border-solid border-current',
            '[--_rad-checkbox-ring:var(--rad-checkbox-border-width,var(--rad-control-border-width,1px))] border-[length:var(--_rad-checkbox-ring)]',
            '[--_rad-checkbox-ring-radius:calc(var(--rad-checkbox-radius)_*_var(--_rad-checkbox-square))]',
            'rounded-[var(--_rad-checkbox-ring-radius,min(25%,calc(var(--rad-control-radius,0.5rem)_*_var(--_rad-checkbox-square))))]',
            parts?.indicator?.className
          )}
          style={parts?.indicator?.style}
          data-slot="checkbox-indicator"
        />
      )}
    </span>
  )
}
