import { dragSegmentBox } from '../shared/dragSelection.js'
import { writeIndicatorTarget } from '../shared/indicatorTarget.js'

/** The selected tab's box in the list's scrolled content, or null when no tab is selected. */
export function readTabIndicator(
  list: HTMLDivElement,
  selected: HTMLButtonElement | undefined,
  horizontal: boolean,
  drag?: { delta: number; tabs: HTMLButtonElement[] }
) {
  if (!selected) return null
  const track = list.getBoundingClientRect()
  const source = selected.getBoundingClientRect()
  const tab = drag
    ? dragSegmentBox(
        drag.tabs.map(item => item.getBoundingClientRect()),
        source,
        drag.delta,
        horizontal
      )
    : source
  return [
    tab.left - track.left - list.clientLeft + list.scrollLeft,
    tab.top - track.top - list.clientTop + list.scrollTop,
    tab.width,
    tab.height
  ]
}

export function writeTabIndicator(
  list: HTMLDivElement,
  mark: HTMLSpanElement,
  target: number[] | null
) {
  if (mark.hidden !== !target) mark.hidden = !target
  list.toggleAttribute('data-selection-indicator', !!target)
  writeIndicatorTarget(mark, target)
}
