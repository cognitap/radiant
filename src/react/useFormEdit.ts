'use client'

import { useLayoutEffect, useRef } from 'react'

/** Notify the form when a keyboard or picker action changes the committed submission value. */
export function useFormEdit(value: string | null, revision = 0) {
  const carrier = useRef<HTMLInputElement>(null)
  const previous = useRef({ value, revision })
  const pending = useRef(false)
  useLayoutEffect(() => {
    const changed = previous.current.value !== value
    const requested = pending.current || previous.current.revision !== revision
    previous.current = { value, revision }
    if (changed && requested) {
      pending.current = false
      carrier.current?.dispatchEvent(new Event('input', { bubbles: true }))
    }
  })
  function markEdit() {
    pending.current = true
    queueMicrotask(() => {
      pending.current = false
    })
  }
  return { carrier, markEdit }
}
