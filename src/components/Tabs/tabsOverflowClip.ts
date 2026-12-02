import { composedParent } from '../../internal/composedParent.js'

// The scrolling box extends beyond its track to leave paint room for focus rings and motion.
// Cut only an overflowing inline edge. Keep the strips above and below the track in the clip.
const room = 'var(--_rad-tabs-list-room)'
const left = `calc(var(--_rad-tabs-cut-left) * ${room})`
const right = `calc(100% - var(--_rad-tabs-cut-right) * ${room})`
const bottom = `calc(100% - ${room})`

type Radius = readonly [x: number, y: number]

function usedRadius(doc: Document, css: string, width: number, height: number): Radius {
  if (/^[\d.]+px$/.test(css)) return [parseFloat(css), parseFloat(css)]
  if (/^[\d.]+%$/.test(css))
    return [(width * parseFloat(css)) / 100, (height * parseFloat(css)) / 100]
  // transform-origin resolves the same pair of length-percentages to pixels, including calc/min.
  const probe = doc.createElement('span')
  probe.style.cssText = `all:initial;position:fixed;visibility:hidden;pointer-events:none;contain:strict;width:${width}px;height:${height}px`
  const pair = `${css} ${css}`
  probe.style.transformOrigin = doc.defaultView!.CSS.supports('transform-origin', pair) ? pair : css
  doc.documentElement.append(probe)
  const [x, y] = doc.defaultView!.getComputedStyle(probe).transformOrigin.split(' ').map(parseFloat)
  probe.remove()
  return [x!, y!]
}

function cornerPoints(shape: string, [rx, ry]: Radius, rightSide: boolean, bottomSide: boolean) {
  // Browsers without corner-shape paint round borders.
  const value = /^superellipse\((.+)\)$/.exec(shape)?.[1]?.toLowerCase()
  const k = value === 'infinity' ? Infinity : value === '-infinity' ? -Infinity : Number(value ?? 1)
  const cut = `var(--_rad-tabs-cut-${rightSide ? 'right' : 'left'})`
  const x = rightSide ? right : left
  const y = bottomSide ? bottom : room
  const point = (u: number, v: number) =>
    `calc(${x} ${rightSide ? '-' : '+'} ${+(u * rx).toFixed(3)}px * ${cut}) calc(${y} ${bottomSide ? '-' : '+'} ${+(v * ry).toFixed(3)}px * ${cut})`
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
  let width = track.offsetWidth
  let height = track.offsetHeight
  let previous: string | undefined
  const sync = () => {
    if (!list.hasAttribute('data-overflowing')) return
    const style = view.getComputedStyle(track)
    const corners = ['top-left', 'top-right', 'bottom-right', 'bottom-left']
    const shapes = corners.map(corner => style.getPropertyValue(`corner-${corner}-shape`).trim())
    const radii = corners.map(corner => style.getPropertyValue(`border-${corner}-radius`))
    const borders = [
      style.borderTopWidth,
      style.borderRightWidth,
      style.borderBottomWidth,
      style.borderLeftWidth
    ].map(parseFloat)
    const key = [width, height, ...shapes, ...radii, ...borders].join()
    if (previous === key) return
    previous = key
    const [tl, tr, br, bl] = radii.map(radius =>
      usedRadius(list.ownerDocument, radius, width, height)
    ) as [Radius, Radius, Radius, Radius]
    // CSS scales every radius by the same factor if adjacent corners overlap on any side.
    const fit = (side: number, sum: number) => (sum ? side / sum : 1)
    const scale = Math.min(
      1,
      fit(width, tl[0] + tr[0]),
      fit(width, bl[0] + br[0]),
      fit(height, tl[1] + bl[1]),
      fit(height, tr[1] + br[1])
    )
    const inner = ([x, y]: Radius, side: number, block: number): Radius => [
      Math.max(0, x * scale - borders[side]!),
      Math.max(0, y * scale - borders[block]!)
    ]
    list.style.setProperty(
      '--_rad-tabs-clip',
      `polygon(${[
        cornerPoints(shapes[0]!, inner(tl, 3, 0), false, false),
        `${left} ${room},${left} 0,${right} 0,${right} ${room}`,
        cornerPoints(shapes[1]!, inner(tr, 1, 0), true, false),
        cornerPoints(shapes[2]!, inner(br, 1, 2), true, true),
        `${right} ${bottom},${right} 100%,${left} 100%,${left} ${bottom}`,
        cornerPoints(shapes[3]!, inner(bl, 3, 2), false, true)
      ].join(',')})`
    )
  }
  const size = view.ResizeObserver
    ? new view.ResizeObserver(([entry]) => {
        const box = entry?.borderBoxSize[0]
        if (!box) return
        const vertical = !view.getComputedStyle(track).writingMode.startsWith('horizontal')
        width = vertical ? box.blockSize : box.inlineSize
        height = vertical ? box.inlineSize : box.blockSize
        sync()
      })
    : undefined
  size?.observe(track, { box: 'border-box' })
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
