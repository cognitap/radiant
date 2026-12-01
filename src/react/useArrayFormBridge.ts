'use client'

import { useLayoutEffect, useRef, type RefObject } from 'react'
import { sameSelection } from '../internal/selection.js'

import { useFormReset } from './useFormReset.js'

type Options = {
  values: string[]
  controlled: boolean
  pending: RefObject<string[] | null>
  validity: string
  reset(): void
}
/** A nameless JSON carrier emits array changes; named hidden controls submit each original string. */
export function useArrayFormBridge({ pending: pendingRef, ...options }: Options) {
  const ref = useRef<HTMLInputElement>(null)
  useLayoutEffect(() => {
    const node = ref.current
    if (!node) return
    const value = JSON.stringify(options.values)
    const user = pendingRef.current !== null && sameSelection(pendingRef.current, options.values)
    if (user) {
      Object.getOwnPropertyDescriptor(
        node.ownerDocument.defaultView!.HTMLInputElement.prototype,
        'value'
      )!.set!.call(node, value)
    } else node.value = value
    if (options.controlled) node.defaultValue = value
    node.setCustomValidity(options.validity)
    if (user) {
      pendingRef.current = null
      const EventType = node.ownerDocument.defaultView!.Event
      node.dispatchEvent(new EventType('input', { bubbles: true }))
      node.dispatchEvent(new EventType('change', { bubbles: true }))
    }
  })
  useFormReset(ref, () => {
    pendingRef.current = null
    options.reset()
  })
  return ref
}
