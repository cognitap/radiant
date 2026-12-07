import { createSpring } from './runtime.js'
import { resolveMotion, type MotionProfile, type SpringParameters } from './config.js'
import type { MotionHostBinding } from './host.js'

const axes = ['x', 'y', 'width', 'height'] as const
const userScroll = ['wheel', 'touchstart'] as const
const edges = ([x, y, width, height]: number[]) => [x, y, x + width, y + height]
const box = ([left, top, right, bottom]: number[]) => [left, top, right - left, bottom - top]
// Scaling damping by the square root of the stiffness factor keeps the damping ratio.
function pull({ stiffness, damping, mass }: SpringParameters, factor: number): SpringParameters {
  return {
    stiffness: Math.min(10000, stiffness * factor),
    damping: Math.min(10000, damping * Math.sqrt(factor)),
    mass
  }
}
/**
 * Follow an engine-free host's local rectangle; geometry and selection belong to that host. With
 * `data-rad-indicator-stretch` the springs hold edges, and the edges ahead pull harder than the
 * edges behind, so the indicator stretches on its way and gathers itself when it arrives.
 *
 * A host that scrolls its list to the selection sets `data-rad-indicator-scroll-left` beside the
 * new target. The list then scrolls on a spring like the indicator's, started in the same frame,
 * so the indicator moves on screen only as far as the scroll does not carry it.
 */
export function bindIndicatorMotion(node: HTMLElement, initial: MotionProfile): MotionHostBinding {
  const view = node.ownerDocument.defaultView!,
    query = view.matchMedia('(prefers-reduced-motion: reduce)')
  let profile = initial,
    visible = false,
    stretch = node.hasAttribute('data-rad-indicator-stretch')
  const read = (): number[] | null => {
    const raw = node.getAttribute('data-rad-indicator-target')
    if (!raw || node.hidden) return null
    const value: unknown = JSON.parse(raw)
    return Array.isArray(value) &&
      value.length === 4 &&
      value.every(item => typeof item === 'number' && Number.isFinite(item))
      ? value
      : null
  }
  const start = read() ?? [0, 0, 0, 0],
    previous = axes.map(axis => node.style.getPropertyValue(`--_rad-indicator-${axis}`)),
    owned = [...previous]
  const springs = (stretch ? edges(start) : start).map(value =>
    createSpring(value, { ...resolveMotion(profile, 'follow', query.matches), reducedValue: value })
  )
  const write = (axis: number) => {
    const value = springs[axis].get() - (stretch && axis > 1 ? springs[axis - 2].get() : 0)
    owned[axis] = `${axis > 1 ? Math.max(0, value) : value}px`
    node.style.setProperty(`--_rad-indicator-${axes[axis]}`, owned[axis])
  }
  const offs = springs.map((spring, index) =>
    spring.subscribe(() => {
      write(index)
      if (stretch && index < 2) write(index + 2)
    })
  )
  // The list follows the host's scroll target until anything else scrolls it.
  const list = node.parentElement!,
    scroll = createSpring(list.scrollLeft)
  let steering = false,
    listening = false,
    wrote = list.scrollLeft
  const release = () => {
    steering = false
    scroll.stop()
  }
  const offScroll = scroll.subscribe(left => {
    if (!steering) return
    if (Math.abs(list.scrollLeft - wrote) > 1) return release()
    list.scrollLeft = left
    wrote = list.scrollLeft
  })
  const steer = () => {
    const raw = node.getAttribute('data-rad-indicator-scroll-left'),
      left = raw === null ? NaN : Number(raw)
    if (!Number.isFinite(left)) return
    const resolved = resolveMotion(profile, 'follow', query.matches),
      moving = steering && Math.abs(list.scrollLeft - wrote) <= 1
    steering = false
    if (!resolved.enabled) {
      list.scrollLeft = left
      return
    }
    if (!listening) {
      listening = true
      for (const type of userScroll) list.addEventListener(type, release, { passive: true })
    }
    // Keeping a moving scroll's momentum keeps it in step with the indicator it travels with.
    if (!moving) scroll.jump(list.scrollLeft)
    scroll.configure({ parameters: resolved.parameters })
    wrote = list.scrollLeft
    steering = true
    scroll.to(left)
  }
  const sync = () => {
    const target = read()
    if (!target) {
      springs.forEach(spring => spring.stop())
      visible = false
      return
    }
    if (stretch !== node.hasAttribute('data-rad-indicator-stretch')) {
      const current = springs.map(spring => spring.get())
      stretch = !stretch
      const converted = stretch ? edges(current) : box(current)
      springs.forEach((spring, index) => spring.jump(converted[index]))
    }
    const resolved = resolveMotion(profile, 'follow', query.matches),
      goal = stretch ? edges(target) : target
    // Per axis: +1 toward the end edge, -1 toward the start edge, 0 when the centre stays.
    const travel = [0, 1].map(axis =>
      Math.sign(goal[axis] + goal[axis + 2] - springs[axis].get() - springs[axis + 2].get())
    )
    springs.forEach((spring, index) => {
      const ahead = travel[index % 2] * (index < 2 ? -1 : 1)
      spring.configure({
        ...resolved,
        parameters:
          stretch && ahead ? pull(resolved.parameters, ahead > 0 ? 1.6 : 0.6) : resolved.parameters,
        reducedValue: goal[index]
      })
      if (!visible || !resolved.enabled) spring.jump(goal[index])
      // A velocity applies new parameters at once, so an edge that changes role keeps its momentum.
      else if (stretch) spring.to(goal[index], spring.getVelocity())
      else spring.to(goal[index])
    })
    axes.forEach((_, axis) => write(axis))
    visible = true
  }
  const observer = new view.MutationObserver(records => {
    sync()
    if (records.some(record => record.attributeName === 'data-rad-indicator-scroll-left')) steer()
  })
  observer.observe(node, {
    attributes: true,
    attributeFilter: [
      'data-rad-indicator-target',
      'data-rad-indicator-stretch',
      'data-rad-indicator-scroll-left',
      'hidden'
    ]
  })
  query.addEventListener('change', sync)
  sync()
  return {
    update(next) {
      profile = next
      sync()
    },
    destroy() {
      observer.disconnect()
      query.removeEventListener('change', sync)
      offs.forEach(off => off())
      springs.forEach(spring => spring.destroy())
      offScroll()
      scroll.destroy()
      if (listening) for (const type of userScroll) list.removeEventListener(type, release)
      axes.forEach((axis, index) => {
        const name = `--_rad-indicator-${axis}`
        if (node.style.getPropertyValue(name) === owned[index]) {
          if (previous[index]) node.style.setProperty(name, previous[index])
          else node.style.removeProperty(name)
        }
      })
    }
  }
}
