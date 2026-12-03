/** Reads layout and returns the writes that apply what it read. */
export type LayoutRead = () => (() => void) | void

export type LayoutWatch = {
  /** Reads when the anchor or any of `targets` changes size, and in the next frame. */
  observe(targets: Iterable<Element>): void
  /** Reads again in the next frame. */
  request(): void
  /** Reads and writes at once, for input that must answer before the next frame. */
  measure(): void
  disconnect(): void
}

type Pass = {
  observer: ResizeObserver
  reads: Map<Element, Set<LayoutRead>>
  requested: Set<Element>
}

// A ResizeObserver reports after the browser lays out a frame and before it paints, so its reads
// never force layout. One observer per window lets every read in a frame run before any write.
const passes = new WeakMap<Window, Pass>()

function run(reads: Iterable<LayoutRead>) {
  const writes = Array.from(new Set(reads), read => read())
  for (const write of writes) write?.()
}

function passFor(view: Window & typeof globalThis) {
  let pass = passes.get(view)
  if (!pass) {
    const reads = new Map<Element, Set<LayoutRead>>()
    pass = {
      reads,
      requested: new Set(),
      observer: new view.ResizeObserver(entries =>
        run(entries.flatMap(entry => [...(reads.get(entry.target) ?? [])]))
      )
    }
    passes.set(view, pass)
  }
  return pass
}

/** Runs `read` after layout, before paint, whenever `anchor` or another observed target needs it. */
export function watchLayout(anchor: Element, read: LayoutRead): LayoutWatch {
  const view = anchor.ownerDocument.defaultView!
  const { observer, reads, requested } = passFor(view)
  const targets = new Set<Element>()
  // A new observation reports in the next frame, even when another watch already observes it.
  const renew = (target: Element) => {
    observer.unobserve(target)
    observer.observe(target)
  }
  const add = (target: Element) => {
    const readers = reads.get(target) ?? new Set()
    reads.set(target, readers.add(read))
    targets.add(target)
    renew(target)
  }
  const remove = (target: Element) => {
    const readers = reads.get(target)
    readers?.delete(read)
    if (!readers?.size) {
      reads.delete(target)
      requested.delete(target)
      observer.unobserve(target)
    }
    targets.delete(target)
  }
  add(anchor)
  return {
    observe(next) {
      const wanted = new Set([anchor, ...next])
      for (const target of targets) if (!wanted.has(target)) remove(target)
      for (const target of wanted) if (!targets.has(target)) add(target)
    },
    request() {
      if (!targets.has(anchor)) return
      // Renewing an observation while the observer delivers would raise a loop error, so wait for
      // the next frame's callbacks, which still run before its layout.
      if (!requested.size)
        view.requestAnimationFrame(() => {
          for (const target of requested) renew(target)
          requested.clear()
        })
      requested.add(anchor)
    },
    measure() {
      run([read])
    },
    disconnect() {
      for (const target of targets) remove(target)
    }
  }
}
