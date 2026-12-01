'use client'

import { useLayoutEffect, useRef, type RefObject } from 'react'
import { sameSelection, type Selection } from '../internal/selection.js'

function acceptedSelection(requested: Selection, committed: Selection) {
  if (!Array.isArray(requested) || !Array.isArray(committed)) return requested === committed
  const requestedKeys = new Set(requested)
  const committedKeys = new Set(committed)
  return (
    requestedKeys.size === committedKeys.size &&
    [...requestedKeys].every(key => committedKeys.has(key))
  )
}

/** Emit one native change after the form bridge reflects an accepted picker action. */
export function useSelectFormEdit<T extends Selection>(
  carrier: RefObject<HTMLSelectElement | null>,
  owner: { value: T; request(next: NoInfer<T>): void },
  submitted: Selection
) {
  const pending = useRef<T | undefined>(undefined)
  const previous = useRef(submitted)
  const emitted = useRef<Event | null>(null)
  useLayoutEffect(() => {
    const changed = !sameSelection(previous.current, submitted)
    previous.current = submitted
    const node = carrier.current
    if (!node || pending.current === undefined || !acceptedSelection(pending.current, owner.value))
      return
    pending.current = undefined
    if (!changed) return
    const event = new node.ownerDocument.defaultView!.Event('change', { bubbles: true })
    emitted.current = event
    try {
      node.dispatchEvent(event)
    } finally {
      emitted.current = null
    }
  })
  function choose(next: T) {
    pending.current = next
    owner.request(next)
    queueMicrotask(() => {
      pending.current = undefined
    })
  }
  return { choose, emitted }
}
