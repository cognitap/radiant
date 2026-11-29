import { controlBorderClass } from '../shared/controlStyles.js'
import { childFocusRingClass, focusRingClass } from '../shared/focusStyles.js'

export const comboboxInputClass = [
  controlBorderClass,
  'box-border w-full min-w-0 text-start pe-12',
  'h-[var(--rad-combobox-height,var(--_rad-control-height))] px-[var(--rad-combobox-padding,var(--_rad-control-padding))]',
  'font-[family-name:var(--rad-combobox-font-family,var(--rad-typography-roles-ui-body-family,system-ui,sans-serif))] text-[length:var(--rad-combobox-font-size,var(--_rad-control-font-size))] font-[number:var(--rad-combobox-font-weight,var(--rad-typography-roles-ui-body-weight,400))] leading-[var(--rad-typography-roles-ui-body-line-height,1.5)] tracking-[var(--rad-typography-roles-ui-body-letter-spacing,-0.011em)]',
  '[color:var(--rad-combobox-color,var(--rad-color-foreground,oklch(0.21_0.006_286)))] bg-[var(--rad-combobox-background,var(--rad-control-field-background,var(--rad-color-surface,white)))]',
  '[border-width:var(--rad-combobox-border-width,var(--rad-control-border-width,1px))] [border-style:var(--rad-combobox-border-style,var(--rad-control-border-style,solid))] [border-color:var(--rad-combobox-border-color,var(--rad-control-field-border-color,var(--_rad-control-border)))]',
  'rounded-[var(--rad-combobox-radius,var(--rad-control-radius,0.5rem))] [corner-shape:var(--rad-combobox-corner-shape,var(--rad-control-corner-shape,round))] [box-shadow:var(--rad-combobox-shadow,var(--rad-control-field-shadow,none))] [backdrop-filter:var(--rad-control-field-backdrop-filter,none)]',
  focusRingClass,
  'focus-visible:[--_rad-focus-color:var(--rad-combobox-focus-color)] focus-visible:[--_rad-focus-width:var(--rad-combobox-focus-width)] focus-visible:[--_rad-focus-offset:var(--rad-combobox-focus-offset)] focus-visible:[--_rad-focus-style:var(--rad-combobox-focus-style)]',
  'data-invalid:[--_rad-invalid-border:var(--rad-color-invalid)] data-invalid:[border-color:var(--_rad-invalid-border)] placeholder:[color:var(--rad-combobox-placeholder,var(--rad-color-placeholder))] disabled:cursor-not-allowed disabled:bg-[var(--rad-color-disabled-background)]',
  'forced-colors:border-[CanvasText] forced-colors:bg-[Canvas] forced-colors:text-[CanvasText] forced-colors:disabled:text-[GrayText]'
].join(' ')

export const comboboxContentClass = [
  'fixed right-auto bottom-auto m-0 box-border min-w-0 flex-col overflow-visible open:flex',
  'left-[var(--_rad-combobox-left,0px)] top-[var(--_rad-combobox-top,0px)] w-[var(--_rad-combobox-width,auto)] max-h-[var(--_rad-combobox-max-height,calc(100dvh-1rem))]',
  '[--_rad-combobox-content-radius:var(--rad-combobox-content-radius,min(var(--rad-combobox-radius,var(--rad-control-radius,0.5rem)),calc(var(--rad-combobox-height,var(--_rad-control-height))/2)))] rounded-[var(--_rad-combobox-content-radius)]',
  '[--_rad-item-corner-shape:var(--rad-combobox-corner-shape,var(--rad-control-corner-shape,round))] [corner-shape:var(--_rad-item-corner-shape)]',
  '[--_rad-combobox-content-padding:var(--rad-combobox-content-padding,0.75rem)] [--_rad-item-radius:calc(var(--_rad-combobox-content-radius)-min(var(--_rad-combobox-content-padding),var(--_rad-combobox-content-radius)/2))]',
  '[border-width:var(--rad-combobox-border-width,var(--rad-surface-border-width,1px))] [border-style:var(--rad-combobox-border-style,var(--rad-surface-border-style,solid))] [border-color:var(--rad-combobox-border-color,var(--rad-color-border))]',
  'bg-[var(--rad-combobox-content-background,var(--rad-surface-overlay-background,var(--rad-color-surface,white)))] [color:var(--rad-combobox-color,var(--rad-color-foreground))] [box-shadow:var(--rad-combobox-content-shadow,var(--rad-surface-overlay-shadow,0_24px_64px_-16px_rgb(0_0_0/0.3)))]',
  '[backdrop-filter:var(--rad-combobox-content-backdrop-filter,var(--rad-surface-backdrop-filter,none))]',
  'font-[family-name:var(--rad-combobox-font-family,var(--rad-typography-roles-ui-body-family,system-ui,sans-serif))] text-[length:var(--rad-combobox-font-size,var(--_rad-control-font-size))] leading-[var(--rad-typography-roles-ui-body-line-height,1.5)] font-[number:var(--rad-combobox-font-weight,var(--rad-typography-roles-ui-body-weight,400))]',
  'outline-none forced-colors:border-[CanvasText] forced-colors:bg-[Canvas] forced-colors:text-[CanvasText]'
].join(' ')

export const comboboxItemClass = [
  'relative flex min-w-0 cursor-default select-none items-center gap-2 break-words rounded-[var(--rad-combobox-item-radius,var(--_rad-item-radius,var(--rad-control-radius,0.5rem)))] [corner-shape:var(--_rad-item-corner-shape,var(--rad-control-corner-shape,round))]',
  'min-h-[var(--_rad-control-height,2.5rem)] px-[var(--_rad-control-padding,1rem)] py-2 outline-none',
  // The chosen option shows the selected role; the highlighted row (keyboard or pointer) shows the item role over it.
  'data-selected:not-data-highlighted:[background:var(--rad-control-selected-background,transparent)] data-selected:not-data-highlighted:[color:var(--rad-control-selected-foreground,currentColor)] data-selected:not-data-highlighted:[box-shadow:inset_0_0_0_var(--rad-control-border-width,1px)_var(--rad-control-selected-border-color,transparent),var(--rad-control-selected-shadow,0_0_#0000)]',
  'data-highlighted:[background:var(--rad-combobox-item-background,var(--rad-control-item-highlight-background,var(--rad-color-accent)))] data-highlighted:[color:var(--rad-combobox-item-color,var(--rad-control-item-highlight-foreground,var(--rad-color-accent-foreground)))]',
  'data-disabled:opacity-[var(--rad-state-disabled-opacity,0.5)] data-disabled:cursor-not-allowed',
  'forced-colors:data-highlighted:bg-[Highlight] forced-colors:data-highlighted:text-[HighlightText] forced-colors:data-disabled:text-[GrayText] forced-colors:data-disabled:opacity-100'
].join(' ')

/** An input adornment keeps Button semantics without inheriting action presentation. */
export const comboboxActionClass = [
  'inline-flex shrink-0 items-center justify-center border-0 bg-transparent p-0 [font:inherit]',
  '[color:var(--rad-combobox-color,var(--rad-color-foreground))] shadow-none cursor-pointer',
  focusRingClass,
  'focus-visible:[--_rad-focus-color:var(--rad-combobox-focus-color)] focus-visible:[--_rad-focus-width:var(--rad-combobox-focus-width)] focus-visible:[--_rad-focus-offset:var(--rad-combobox-focus-offset)] focus-visible:[--_rad-focus-style:var(--rad-combobox-focus-style)]',
  'disabled:cursor-not-allowed forced-colors:text-[CanvasText] forced-colors:disabled:text-[GrayText]'
].join(' ')

/** Chips and the editor share one field well, so the input inside it draws no box of its own. */
export const comboboxWellClass = [
  controlBorderClass,
  'relative box-border flex min-h-[var(--rad-combobox-height,var(--_rad-control-height))] w-full min-w-0 flex-wrap items-center gap-[var(--rad-multi-select-gap,0.5rem)] p-[0.25rem] has-[[data-slot~=combobox-trigger]]:pe-10 cursor-text',
  'bg-[var(--rad-combobox-background,var(--rad-control-field-background,var(--rad-color-surface,white)))] [color:var(--rad-combobox-color,var(--rad-color-foreground,oklch(0.21_0.006_286)))]',
  '[border-width:var(--rad-combobox-border-width,var(--rad-control-border-width,1px))] [border-style:var(--rad-combobox-border-style,var(--rad-control-border-style,solid))] [border-color:var(--rad-combobox-border-color,var(--rad-control-field-border-color,var(--_rad-control-border)))]',
  'rounded-[var(--rad-combobox-radius,min(var(--rad-control-radius,0.5rem),calc(var(--rad-combobox-height,var(--_rad-control-height))/2)))] [corner-shape:var(--rad-combobox-corner-shape,var(--rad-control-corner-shape,round))] [box-shadow:var(--rad-combobox-shadow,var(--rad-control-field-shadow,none))] [backdrop-filter:var(--rad-control-field-backdrop-filter,none)]',
  childFocusRingClass,
  'has-[>input:focus-visible]:[--_rad-focus-color:var(--rad-combobox-focus-color)] has-[>input:focus-visible]:[--_rad-focus-width:var(--rad-combobox-focus-width)] has-[>input:focus-visible]:[--_rad-focus-offset:var(--rad-combobox-focus-offset)] has-[>input:focus-visible]:[--_rad-focus-style:var(--rad-combobox-focus-style)]',
  'has-[>input[data-invalid]]:[--_rad-invalid-border:var(--rad-color-invalid,oklch(0.56_0.19_25))] has-[>input[data-invalid]]:[border-color:var(--_rad-invalid-border)]',
  'has-[>input:disabled]:cursor-not-allowed has-[>input:disabled]:bg-[var(--rad-color-disabled-background,oklch(0.96_0.005_286))]',
  'forced-colors:border-[CanvasText] forced-colors:bg-[Canvas] forced-colors:text-[CanvasText]'
].join(' ')

export const comboboxWellInputClass = [
  'box-border w-auto min-w-[8ch] flex-1 h-[calc(var(--rad-combobox-height,var(--_rad-control-height))-2*var(--rad-combobox-border-width,var(--rad-control-border-width,1px))-0.5rem)]',
  'ps-[calc(var(--rad-combobox-padding,var(--_rad-control-padding))-0.25rem)] pe-0 [[data-slot~=multi-select-tags]:not(:empty)~&]:ps-0 m-0 rounded-none [border-width:0] [box-shadow:none] [backdrop-filter:none] bg-transparent outline-none',
  'font-[family-name:var(--rad-combobox-font-family,var(--rad-typography-roles-ui-body-family,system-ui,sans-serif))] text-[length:var(--rad-combobox-font-size,var(--_rad-control-font-size))] font-[number:var(--rad-combobox-font-weight,var(--rad-typography-roles-ui-body-weight,400))] leading-[var(--rad-typography-roles-ui-body-line-height,1.5)] tracking-[var(--rad-typography-roles-ui-body-letter-spacing,-0.011em)]',
  '[color:inherit] placeholder:[color:var(--rad-combobox-placeholder,var(--rad-color-placeholder))] disabled:cursor-not-allowed forced-colors:disabled:text-[GrayText]'
].join(' ')

// Keep the editor focusable without reserving a row beside the selected tags.
export const comboboxWellIdleInputClass =
  '[[data-slot~=multi-select-control]:not(:focus-within):has(>[data-slot~=multi-select-tags]:not(:empty))>&]:sr-only'
