import { cva } from 'class-variance-authority'

// Small indicators and tracks use a stronger boundary.
export const controlBorderClass =
  '[--_rad-control-border:color-mix(in_oklch,var(--rad-color-border,oklch(0.885_0.005_286))_55%,var(--rad-color-foreground,oklch(0.21_0.006_286)))]'
// Fields use the same resting border color as neutral outline buttons.
export const fieldBorderClass =
  '[--_rad-control-border:var(--rad-color-border,oklch(0.885_0.005_286))]'
// Scales the box and its mark together, so it sits on the wrapper; label presses activate the input.
export const indicatorPressClass =
  'motion-safe:transition-[scale] motion-safe:duration-[var(--rad-motion-press-duration,80ms)] motion-safe:ease-[var(--rad-motion-press-ease,cubic-bezier(0.3,0,0,1))] motion-safe:has-[>input:active:enabled]:scale-[var(--rad-motion-press-scale,0.97)]'
export const controlMetrics = cva('', {
  variants: {
    controlSize: {
      small:
        '[--_rad-control-height:var(--rad-control-small-height,2rem)] [--_rad-control-padding:var(--rad-control-small-padding-inline,0.75rem)] [--_rad-control-font-size:var(--rad-control-small-font-size,0.8125rem)] [--_rad-control-indicator-size:var(--rad-control-small-indicator-size,1rem)]',
      medium:
        '[--_rad-control-height:var(--rad-control-medium-height,2.5rem)] [--_rad-control-padding:var(--rad-control-medium-padding-inline,1rem)] [--_rad-control-font-size:var(--rad-control-medium-font-size,0.875rem)] [--_rad-control-indicator-size:var(--rad-control-medium-indicator-size,1.125rem)]',
      large:
        '[--_rad-control-height:var(--rad-control-large-height,3rem)] [--_rad-control-padding:var(--rad-control-large-padding-inline,1.375rem)] [--_rad-control-font-size:var(--rad-control-large-font-size,0.9375rem)] [--_rad-control-indicator-size:var(--rad-control-large-indicator-size,1.25rem)]'
    }
  },
  defaultVariants: { controlSize: 'medium' }
})
/** Group headings inside menus, listboxes and command lists speak in the label role. */
export const itemGroupLabelClass =
  'm-0 py-2 [color:var(--rad-color-muted-foreground)] font-[family-name:var(--rad-typography-roles-ui-label-family,system-ui,sans-serif)] text-[length:var(--rad-typography-roles-ui-label-size,0.8125rem)] font-[number:var(--rad-typography-roles-ui-label-weight,600)] leading-[var(--rad-typography-roles-ui-label-line-height,1.4)] tracking-[var(--rad-typography-roles-ui-label-letter-spacing,-0.011em)]'
