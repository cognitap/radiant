import { dragSegmentBox } from '../shared/dragSelection.js'

const axes = ['x', 'y', 'width', 'height'] as const

export function positionTabIndicator(
  list: HTMLDivElement,
  mark: HTMLSpanElement,
  selected: HTMLButtonElement | undefined,
  horizontal: boolean,
  drag?: { delta: number; tabs: HTMLButtonElement[] }
) {
  mark.hidden = !selected
  list.toggleAttribute('data-selection-indicator', !!selected)
  if (!selected) {
    mark.removeAttribute('data-rad-indicator-target')
    return
  }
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
  const target = [
    tab.left - track.left - list.clientLeft + list.scrollLeft,
    tab.top - track.top - list.clientTop + list.scrollTop,
    tab.width,
    tab.height
  ]
  const serialized = JSON.stringify(target)
  if (mark.getAttribute('data-rad-indicator-target') === serialized) return
  for (const [index, axis] of axes.entries())
    mark.style.setProperty(`--_rad-indicator-target-${axis}`, `${target[index]}px`)
  mark.setAttribute('data-rad-indicator-target', serialized)
}
