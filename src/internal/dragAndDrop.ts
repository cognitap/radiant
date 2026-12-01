import { setOwnEntry } from './record.js'

/** Item values by container value, every container present, in container order. */
export type ContainerLayout = Record<string, string[]>

/**
 * Places known items in known containers. An item listed twice keeps its first place, in
 * container order; unknown items and containers drop; items listed nowhere (such as ones that
 * stream in later) join the end of the first container in source order.
 */
export function arrangeContainers(
  value: Readonly<Record<string, readonly string[] | undefined>> | undefined,
  containers: readonly string[],
  items: readonly string[]
): ContainerLayout {
  const present = new Set(items)
  const seen = new Set<string>()
  const layout: ContainerLayout = {}
  for (const container of containers) {
    const listed = value && Object.hasOwn(value, container) ? value[container] : undefined
    setOwnEntry(layout, container, [])
    if (!Array.isArray(listed)) continue
    for (const item of listed)
      if (present.has(item) && !seen.has(item)) {
        seen.add(item)
        layout[container]!.push(item)
      }
  }
  const first = containers[0]
  if (first !== undefined) layout[first]!.push(...items.filter(item => !seen.has(item)))
  return layout
}

/** The container holding `item`, if any. */
export function containerOf(layout: ContainerLayout, item: string) {
  for (const [container, items] of Object.entries(layout))
    if (items.includes(item)) return container
  return undefined
}

/** The layout with `item` moved to `index` in `to`, clamped to that container. */
export function moveToContainer(
  layout: ContainerLayout,
  item: string,
  to: string,
  index: number
): ContainerLayout {
  const next: ContainerLayout = {}
  for (const [container, items] of Object.entries(layout))
    setOwnEntry(
      next,
      container,
      items.filter(value => value !== item)
    )
  if (!Object.hasOwn(next, to)) return layout
  const target = next[to]!
  const at = Math.max(0, Math.min(target.length, index))
  target.splice(at, 0, item)
  return next
}

/** Whether two layouts hold the same items in the same containers and order. */
export function sameLayout(left: ContainerLayout, right: ContainerLayout) {
  const keys = Object.keys(left)
  if (keys.length !== Object.keys(right).length) return false
  return keys.every(key => {
    if (!Object.hasOwn(right, key)) return false
    const a = left[key]!,
      b = right[key]!
    return a.length === b.length && a.every((item, index) => item === b[index])
  })
}

/** Whether `container` can take `item`: it has room or already holds it. */
export function hasRoom(
  layout: ContainerLayout,
  container: string,
  item: string,
  capacity: number | undefined
) {
  const items = Object.hasOwn(layout, container) ? layout[container]! : []
  return capacity === undefined || items.includes(item) || items.length < capacity
}

/**
 * Apply a visible drop to the saved layout, keeping the relative order of the other stored
 * entries. Unlisted neighbors ahead of the drop become explicit in the destination.
 */
export function relocate(
  raw: Readonly<Record<string, readonly string[] | undefined>> | undefined,
  layout: ContainerLayout,
  item: string,
  to: string
): ContainerLayout {
  const next: ContainerLayout = {}
  for (const key of Object.keys(layout)) setOwnEntry(next, key, [])
  for (const [key, list] of Object.entries(raw ?? {}))
    if (Array.isArray(list))
      setOwnEntry(
        next,
        key,
        list.filter(value => value !== item)
      )

  const destination = next[to]!
  const visible = layout[to]!
  const position = visible.indexOf(item)
  const stored = new Set(destination)
  // Unlisted items render after the saved entries. Record only those needed ahead of the drop.
  for (const key of visible.slice(0, position)) {
    if (!stored.has(key)) destination.push(key)
  }
  const following = visible[position + 1]
  const preceding = visible[position - 1]
  let at = 0
  if (following !== undefined && stored.has(following)) at = destination.indexOf(following)
  else if (preceding !== undefined) at = destination.indexOf(preceding) + 1
  destination.splice(at, 0, item)
  return next
}
