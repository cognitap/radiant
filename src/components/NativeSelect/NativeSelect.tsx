'use client'

import { useId, useRef, type ComponentProps } from 'react'
import { cn } from 'cn'
import { controlBorderClass, controlMetrics } from '../shared/controlStyles.js'
import { useFieldControl } from '../Field/Field.js'
import { StandardIcon } from '../IconProvider/IconProvider.js'
import { joinIds } from '../../internal/ids.js'
import { useNativeOwner, type ValueOwner } from '../../react/useNativeOwner.js'
import { useComposedRefs } from '../../react/useComposedRefs.js'
import type { ControlSize } from '../../presentation.js'
import type { ThemeStyle } from '../../themes/defineTheme.js'
import { focusRingClass } from '../shared/focusStyles.js'
import { NativeSelectListboxPaint } from './NativeSelectListboxPaint.js'

const listboxClass = [
  'h-auto min-h-[var(--rad-native-select-height,var(--_rad-control-height))] [--_rad-native-select-listbox-padding:0.25rem] p-[var(--_rad-native-select-listbox-padding)]',
  '[--_rad-native-select-row-radius:max(0px,calc(var(--_rad-native-select-radius)_-_var(--_rad-native-select-listbox-padding)_-_var(--_rad-native-select-border-width)))]',
  '[--_rad-native-select-row-fill:var(--rad-control-selected-background,color-mix(in_oklab,var(--rad-color-accent)_20%,var(--rad-color-surface)))]',
  '[--_rad-native-select-row-ink:var(--rad-control-selected-foreground,var(--rad-color-foreground))]',
  // Keep the inline curve even when a native row is too short for the full block radius.
  '[&_option]:[border-radius:var(--_rad-native-select-row-radius)_/_min(var(--_rad-native-select-row-radius),50%)] [&_option]:[corner-shape:var(--rad-native-select-corner-shape,var(--rad-control-corner-shape,round))]',
  '[&_option]:px-[max(0px,calc(var(--rad-native-select-padding,var(--_rad-control-padding))_-_var(--_rad-native-select-listbox-padding)))] [&_option]:py-1.5',
  'not-forced-colors:[&_option]:border-y not-forced-colors:[&_option]:border-transparent not-forced-colors:[&_option]:bg-clip-padding',
  'enabled:[&_option:checked:enabled]:font-medium enabled:[&_option:checked:enabled]:[color:var(--_rad-native-select-row-ink)]',
  // The image paints over the platform's inactive selection fill in native listboxes.
  'not-forced-colors:enabled:[&_option:checked:enabled]:[background-image:linear-gradient(var(--_rad-native-select-row-fill),var(--_rad-native-select-row-fill))]',
  // Chromium forces the focused selection text color even when an image covers its native fill.
  'not-forced-colors:focus:enabled:[&_option:checked:enabled]:[-webkit-text-fill-color:var(--_rad-native-select-row-ink)]',
  'forced-colors:[&_option:checked]:bg-[Highlight] forced-colors:[&_option:checked]:text-[HighlightText]'
]

const dropdownClass = [
  'peer shrink-0 h-[var(--rad-native-select-height,var(--_rad-control-height))]',
  'ps-[var(--rad-native-select-padding,var(--_rad-control-padding))] pe-[calc(var(--rad-native-select-padding,var(--_rad-control-padding))_+_var(--_rad-control-padding)_+_var(--_rad-control-font-size))]'
]

// The caret follows the select's actual inline width, including when the caller sets a width.
const caretClass =
  'pointer-events-none relative -ms-[calc(var(--_rad-control-padding)_+_var(--_rad-control-font-size))] me-[var(--_rad-control-padding)] flex size-[1em] shrink-0 items-center justify-center text-[length:var(--_rad-control-font-size)] [color:var(--rad-native-select-color,var(--rad-color-foreground,oklch(0.21_0.006_286)))] peer-disabled:opacity-[var(--rad-state-disabled-opacity,0.5)] forced-colors:text-[CanvasText] forced-colors:peer-disabled:text-[GrayText]'

export type NativeSelectProps = Omit<
  ComponentProps<'select'>,
  'value' | 'defaultValue' | 'style' | 'role'
> &
  ValueOwner<Exclude<ComponentProps<'select'>['value'], undefined>> & {
    controlSize?: ControlSize
    style?: ThemeStyle
    'data-slot'?: string
  }

/** The browser owns its picker, option navigation, selection and native forms. */
export function NativeSelect({
  className,
  controlSize = 'medium',
  id,
  disabled,
  required,
  'aria-describedby': describedBy,
  'aria-invalid': invalid,
  'aria-required': ariaRequired,
  ref,
  ...props
}: NativeSelectProps) {
  const paintId = useId()
  const selectRef = useRef<HTMLSelectElement>(null)
  const hostRef = useComposedRefs(selectRef, ref)
  useNativeOwner('NativeSelect', props.value, props.defaultValue)
  if (props.value === null)
    throw new TypeError('NativeSelect value cannot be null. Use an empty string or array.')
  const control = useFieldControl({
    id,
    disabled,
    required,
    'aria-describedby': describedBy,
    'aria-invalid': invalid,
    'aria-required': ariaRequired
  })
  const listbox = props.multiple || (props.size ?? 0) > 1
  const native = { ...props, role: undefined }
  const metrics = controlMetrics({ controlSize })
  const select = (
    <select
      {...native}
      {...control}
      ref={hostRef}
      data-slot={joinIds('native-select', props['data-slot'])}
      data-control-size={controlSize}
      className={cn(
        controlBorderClass,
        metrics,
        'box-border block w-full min-w-0 appearance-none text-start',
        listbox ? listboxClass : dropdownClass,
        'font-[family-name:var(--rad-native-select-font-family,var(--rad-typography-roles-ui-body-family,system-ui,sans-serif))] text-[length:var(--rad-native-select-font-size,var(--_rad-control-font-size))] font-[number:var(--rad-native-select-font-weight,var(--rad-typography-roles-ui-body-weight,400))] leading-[var(--rad-typography-roles-ui-body-line-height,1.5)] tracking-[var(--rad-typography-roles-ui-body-letter-spacing,-0.011em)]',
        '[color:var(--rad-native-select-color,var(--rad-color-foreground,oklch(0.21_0.006_286)))] bg-[var(--rad-native-select-background,var(--rad-control-field-background,var(--rad-color-surface,white)))]',
        '[--_rad-native-select-border-width:var(--rad-native-select-border-width,var(--rad-control-border-width,1px))] border-[length:var(--_rad-native-select-border-width)] [border-style:var(--rad-native-select-border-style,var(--rad-control-border-style,solid))] [border-color:var(--rad-native-select-border-color,var(--rad-control-field-border-color,var(--_rad-control-border)))]',
        '[--_rad-native-select-radius:var(--rad-native-select-radius,min(var(--rad-control-radius,0.5rem),calc(var(--rad-native-select-height,var(--_rad-control-height))/2)))] rounded-[var(--_rad-native-select-radius)]',
        '[corner-shape:var(--rad-native-select-corner-shape,var(--rad-control-corner-shape,round))]',
        '[--_rad-native-select-shadow:var(--rad-native-select-shadow,var(--rad-control-field-shadow,none))] shadow-(--_rad-native-select-shadow) [backdrop-filter:var(--rad-control-field-backdrop-filter,none)]',
        focusRingClass,
        'focus-visible:[--_rad-focus-color:var(--rad-native-select-focus-color)] focus-visible:[--_rad-focus-width:var(--rad-native-select-focus-width)] focus-visible:[--_rad-focus-offset:var(--rad-native-select-focus-offset)] focus-visible:[--_rad-focus-style:var(--rad-native-select-focus-style)]',
        'data-invalid:[--_rad-invalid-border:var(--rad-native-select-invalid-border,var(--rad-color-invalid,oklch(0.56_0.19_25)))] data-invalid:[border-color:var(--_rad-invalid-border)] disabled:cursor-not-allowed disabled:bg-[var(--rad-native-select-disabled-background,var(--rad-color-disabled-background))]',
        'forced-colors:border-[CanvasText] forced-colors:bg-[Canvas] forced-colors:text-[CanvasText] forced-colors:disabled:text-[GrayText]',
        className
      )}
    />
  )
  if (listbox)
    return (
      <span
        className="relative block min-w-0"
        data-native-select-listbox={paintId}
      >
        {select}
        <NativeSelectListboxPaint control={selectRef} />
      </span>
    )

  return (
    <span
      className="flex min-w-0 items-center"
      dir={props.dir}
      style={{ direction: props.style?.direction }}
    >
      {select}
      <span
        aria-hidden="true"
        className={cn(metrics, caretClass)}
        data-slot="native-select-caret"
      >
        <StandardIcon
          name="chevronDown"
          fallback={
            // Font Awesome Free 6.7.2 by Fonticons, Inc. (https://fontawesome.com).
            // CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/). Viewport shifted for centering.
            <svg
              viewBox="0 32 512 512"
              className="size-3/4"
              fill="currentColor"
            >
              <path d="M233.4 406.6c12.5 12.5 32.8 12.5 45.3 0l192-192c12.5-12.5 12.5-32.8 0-45.3s-32.8-12.5-45.3 0L256 338.7 86.6 169.4c-12.5-12.5-32.8-12.5-45.3 0s-12.5 32.8 0 45.3l192 192z" />
            </svg>
          }
        />
      </span>
    </span>
  )
}
