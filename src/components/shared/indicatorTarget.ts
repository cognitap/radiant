const axes = ['x', 'y', 'width', 'height'] as const

/** Hands an indicator its `[x, y, width, height]` target, which `motion/indicator.ts` follows. */
export function writeIndicatorTarget(mark: HTMLElement, target: number[] | null) {
  if (!target) {
    mark.removeAttribute('data-rad-indicator-target')
    return
  }
  const serialized = JSON.stringify(target)
  if (mark.getAttribute('data-rad-indicator-target') === serialized) return
  for (const [index, axis] of axes.entries())
    mark.style.setProperty(`--_rad-indicator-target-${axis}`, `${target[index]}px`)
  mark.setAttribute('data-rad-indicator-target', serialized)
}
