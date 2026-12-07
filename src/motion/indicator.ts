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
 * new target. The list then scrolls on a spring like the indicator's, and while it does the
 * indicator springs by its travel on screen, so it moves only as far as the scroll leaves it.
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
  // The inline springs hold positions less `shift`, the list scroll they measure from. It follows
  // the list only while the engine scrolls it, so the indicator springs on screen meanwhile.
  let shift = 0,
    goals = springs.map(spring => spring.get())
  const carries = (index: number) => index === 0 || (stretch && index === 2)
  const at = (index: number) => springs[index].get() + (carries(index) ? shift : 0)
  const write = (axis: number) => {
    const value = at(axis) - (stretch && axis > 1 ? at(axis - 2) : 0)
    owned[axis] = `${axis > 1 ? Math.max(0, value) : value}px`
    node.style.setProperty(`--_rad-indicator-${axes[axis]}`, owned[axis])
  }
  const rebase = (next: number) => {
    const delta = shift - next
    shift = next
    springs.forEach((spring, index) => {
      if (!delta || !carries(index)) return
      const velocity = spring.getVelocity(),
        moving = spring.isAnimating()
      goals[index] += delta
      spring.jump(spring.get() + delta)
      if (moving) spring.to(goals[index], velocity)
    })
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
    landing = 0,
    wrote = list.scrollLeft
  // The list stops short of where it was headed, so the indicator heads for the tab instead.
  const release = () => {
    if (!steering) return
    steering = false
    scroll.stop()
    sync()
  }
  const offScroll = scroll.subscribe(left => {
    if (!steering) return
    if (Math.abs(list.scrollLeft - wrote) > 1) return release()
    list.scrollLeft = left
    wrote = shift = list.scrollLeft
    write(0)
    if (stretch) write(2)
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
    if (!moving) scroll.jump(list.scrollLeft)
    scroll.configure({ parameters: resolved.parameters })
    rebase(list.scrollLeft)
    wrote = list.scrollLeft
    landing = left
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
      goal = (stretch ? edges(target) : target).map((value, index) =>
        carries(index) ? value - (steering ? landing : shift) : value
      )
    goals = goal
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
    if (records.some(record => record.attributeName === 'data-rad-indicator-scroll-left')) steer()
    sync()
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
