'use client'

import { useEffect, useEffectEvent, type RefObject } from 'react'

type FormControl = HTMLInputElement | HTMLSelectElement | HTMLFieldSetElement

/** Observe the current owner, including forms mounted after their controls. */
export function useFormReset<T extends FormControl>(
  source: RefObject<T | null> | T | null,
  onReset: (control: T) => void
) {
  const resetControl = useEffectEvent(onReset)
  useEffect(() => {
    const current = () => source && ('current' in source ? source.current : source)
    const input = current()
    const view = input?.ownerDocument.defaultView
    if (!input || !view) return
    const root = input.getRootNode()
    let active = true
    const reset = (event: Event) => {
      const control = current()
      const owner = control?.form
      if (!control || !owner || event.target !== owner) return
      view.setTimeout(() => {
        if (
          active &&
          !event.defaultPrevented &&
          control.isConnected &&
          control === current() &&
          control.form === owner
        )
          resetControl(control)
      }, 0)
    }
    root.addEventListener('reset', reset, true)
    return () => {
      active = false
      root.removeEventListener('reset', reset, true)
    }
  }, [source])
}
