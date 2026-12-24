// Font Awesome Free 6.7.2 by Fonticons, Inc. (https://fontawesome.com).
// CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/). Square viewports center the artwork.
export const PlayIcon = () => (
  <svg
    viewBox="-64 0 512 512"
    aria-hidden="true"
    focusable="false"
    fill="currentColor"
  >
    <path d="M73 39c-14.8-9.1-33.4-9.4-48.5-.9S0 62.6 0 80L0 432c0 17.4 9.4 33.4 24.5 41.9s33.7 8.1 48.5-.9L361 297c14.3-8.7 23-24.2 23-41s-8.7-32.2-23-41L73 39z" />
  </svg>
)

export const PauseIcon = () => (
  <svg
    viewBox="-96 0 512 512"
    aria-hidden="true"
    focusable="false"
    fill="currentColor"
  >
    <path d="M48 64C21.5 64 0 85.5 0 112L0 400c0 26.5 21.5 48 48 48l32 0c26.5 0 48-21.5 48-48l0-288c0-26.5-21.5-48-48-48L48 64zm192 0c-26.5 0-48 21.5-48 48l0 288c0 26.5 21.5 48 48 48l32 0c26.5 0 48-21.5 48-48l0-288c0-26.5-21.5-48-48-48l-32 0z" />
  </svg>
)

/** The bar of an `AudioPlayer` or a `Timer`. */
export const playbackFrameClass = [
  'box-border',
  'p-[var(--rad-audio-player-padding,0.375rem)]',
  'rounded-[var(--rad-audio-player-radius,max(var(--rad-surface-radius,0.75rem),min(var(--rad-control-radius,0.5rem),calc(var(--_rad-control-height)/2))))] [corner-shape:var(--rad-surface-corner-shape,round)]',
  '[border-style:solid] [border-width:var(--rad-audio-player-border-width,1px)] [border-color:var(--rad-audio-player-border-color,var(--rad-color-border,oklch(0.885_0.005_286)))]',
  'bg-[var(--rad-audio-player-background,var(--rad-color-surface,oklch(1_0_0)))]',
  'forced-colors:border-[CanvasText]'
].join(' ')

export const playbackTimeClass = [
  'shrink-0 whitespace-nowrap tabular-nums',
  // The play and pause marks fill roughly 10 px of the square button.
  'me-[max(0px,calc(var(--_rad-control-height)/2_-_0.3125rem))]',
  'text-[length:var(--rad-audio-player-time-size,var(--rad-typography-roles-ui-supporting-size,0.8125rem))]',
  '[color:var(--rad-audio-player-time-color,var(--rad-color-muted-foreground,oklch(0.45_0.01_286)))]',
  'forced-colors:text-[CanvasText]'
].join(' ')
