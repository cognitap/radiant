import { composedParent } from '../../internal/composedParent.js'

// The scrolling box extends beyond its track to leave paint room for focus rings and motion.
// Cut only an overflowing inline edge. Keep the strips above and below the track in the clip.
const room = 'var(--_rad-tabs-list-room)'
const left = 'var(--_rad-tabs-mask-left)'
const right = 'calc(100% - var(--_rad-tabs-mask-right))'
const bottom = `calc(100% - ${room})`

function cornerPoints(shape: string, rightSide: boolean, bottomSide: boolean) {
  // Browsers without corner-shape paint round borders.
  const value = /^superellipse\((.+)\)$/.exec(shape)?.[1]?.toLowerCase()
  const k = value === 'infinity' ? Infinity : value === '-infinity' ? -Infinity : Number(value ?? 1)
  const radius = `var(--_rad-tabs-mask-${rightSide ? 'right' : 'left'}-radius)`
  const x = rightSide ? right : left
  const y = bottomSide ? bottom : room
  const point = (u: number, v: number) =>
    `calc(${x} ${rightSide ? '-' : '+'} ${+u.toFixed(5)} * ${radius}) calc(${y} ${bottomSide ? '-' : '+'} ${+v.toFixed(5)} * ${radius})`
  // Ordered from the side towards the block edge. The endpoints must be exact for square corners.
  const points = [point(0, 1)]
  if (!Number.isFinite(k)) points.push(point(k < 0 ? 1 : 0, k < 0 ? 1 : 0))
  else if (k !== 0) {
    const power = 2 ** (1 - Math.abs(k))
    for (let i = 1; i < 32; i++) {
      const t = (i / 32) * (Math.PI / 2)
      const u = Math.cos(t) ** power
      const v = Math.sin(t) ** power
      points.push(k > 0 ? point(1 - u, 1 - v) : point(v, u))
    }
  }
  points.push(point(1, 0))
  return (rightSide !== bottomSide ? points.reverse() : points).join(',')
}

export function observeOverflowClip(list: HTMLElement) {
  const track = list.parentElement
  const view = list.ownerDocument.defaultView
  if (!track || !view) return () => {}
  // CSS scales overlapping, equal border radii down to half the track's shorter side.
  const capRadius = (width: number, height: number) =>
    list.style.setProperty('--_rad-tabs-radius-cap', `${Math.min(width, height) / 2}px`)
  capRadius(track.offsetWidth, track.offsetHeight)
  const size = view.ResizeObserver
    ? new view.ResizeObserver(([entry]) => {
        const box = entry?.borderBoxSize[0]
        if (box) capRadius(box.inlineSize, box.blockSize)
      })
    : undefined
  size?.observe(track, { box: 'border-box' })
  let previous: string | undefined
  const sync = () => {
    if (!list.hasAttribute('data-overflowing')) return
    const style = view.getComputedStyle(track)
    const shapes = ['top-left', 'top-right', 'bottom-right', 'bottom-left'].map(corner =>
      style.getPropertyValue(`corner-${corner}-shape`).trim()
    )
    const key = shapes.join()
    if (previous === key) return
    previous = key
    list.style.setProperty(
      '--_rad-tabs-clip',
      `polygon(${[
        cornerPoints(shapes[0]!, false, false),
        `${left} ${room},${left} 0,${right} 0,${right} ${room}`,
        cornerPoints(shapes[1]!, true, false),
        cornerPoints(shapes[2]!, true, true),
        `${right} ${bottom},${right} 100%,${left} 100%,${left} ${bottom}`,
        cornerPoints(shapes[3]!, false, true)
      ].join(',')})`
    )
  }
  // Watch only the owners of the inherited theme and the overflow state, never their subtrees.
  const changes = new view.MutationObserver(sync)
  changes.observe(list, { attributeFilter: ['data-overflowing'] })
  for (let ancestor: Element | null = track; ancestor; ancestor = composedParent(ancestor))
    changes.observe(ancestor, { attributes: true })
  const scheme = view.matchMedia('(prefers-color-scheme: dark)')
  scheme.addEventListener('change', sync)
  view.addEventListener('resize', sync)
  track.addEventListener('pointerenter', sync)
  sync()
  return () => {
    changes.disconnect()
    size?.disconnect()
    scheme.removeEventListener('change', sync)
    view.removeEventListener('resize', sync)
    track.removeEventListener('pointerenter', sync)
  }
}
