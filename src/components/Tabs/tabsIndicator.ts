const axes = ['x', 'y', 'width', 'height'] as const

function center(rect: DOMRect, horizontal: boolean) {
  return horizontal ? rect.left + rect.width / 2 : rect.top + rect.height / 2
}

export function nearestTab(
  tabs: HTMLButtonElement[],
  source: HTMLButtonElement,
  delta: number,
  horizontal: boolean
) {
  const target = center(source.getBoundingClientRect(), horizontal) + delta
  let nearest = source
  let distance = Math.abs(delta)
  for (const tab of tabs) {
    const next = Math.abs(center(tab.getBoundingClientRect(), horizontal) - target)
    if (next < distance) {
      nearest = tab
      distance = next
    }
  }
  return nearest
}

function dragRect(tabs: HTMLButtonElement[], source: DOMRect, delta: number, horizontal: boolean) {
  const target = center(source, horizontal) + delta
  let before: DOMRect | undefined
  let after: DOMRect | undefined
  let beforeCenter = -Infinity
  let afterCenter = Infinity
  for (const tab of tabs) {
    const rect = tab.getBoundingClientRect()
    const position = center(rect, horizontal)
    if (position <= target && position > beforeCenter) {
      before = rect
      beforeCenter = position
    } else if (position > target && position < afterCenter) {
      after = rect
      afterCenter = position
    }
  }
  if (!before || !after) return before ?? after ?? source

  const progress = (target - beforeCenter) / (afterCenter - beforeCenter)
  const mix = (from: number, to: number) => from + (to - from) * progress
  return {
    left: mix(before.left, after.left),
    top: mix(before.top, after.top),
    width: mix(before.width, after.width),
    height: mix(before.height, after.height)
  }
}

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
  const tab = drag ? dragRect(drag.tabs, source, drag.delta, horizontal) : source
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
