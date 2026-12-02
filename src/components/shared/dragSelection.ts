// Geometry for picking a segment by dragging the selected one along a row or column.
export type SegmentBox = { left: number; top: number; width: number; height: number }

const rect = (element: Element): SegmentBox => element.getBoundingClientRect()

function center(box: SegmentBox, horizontal: boolean) {
  return horizontal ? box.left + box.width / 2 : box.top + box.height / 2
}

/** The segment whose centre is nearest the dragged source's centre moved by `delta`. */
export function nearestSegment<T extends Element>(
  segments: T[],
  source: T,
  delta: number,
  horizontal: boolean,
  measure: (segment: T) => SegmentBox = rect
) {
  const target = center(measure(source), horizontal) + delta
  let nearest = source
  let distance = Math.abs(delta)
  for (const segment of segments) {
    const next = Math.abs(center(measure(segment), horizontal) - target)
    if (next < distance) {
      nearest = segment
      distance = next
    }
  }
  return nearest
}

/** A box between the two segments around the dragged centre, mixed by how far it has travelled. */
export function dragSegmentBox(
  boxes: SegmentBox[],
  source: SegmentBox,
  delta: number,
  horizontal: boolean
): SegmentBox {
  const target = center(source, horizontal) + delta
  let before: SegmentBox | undefined
  let after: SegmentBox | undefined
  let beforeCenter = -Infinity
  let afterCenter = Infinity
  for (const box of boxes) {
    const position = center(box, horizontal)
    if (position <= target && position > beforeCenter) {
      before = box
      beforeCenter = position
    } else if (position > target && position < afterCenter) {
      after = box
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
