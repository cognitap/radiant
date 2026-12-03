'use client'

import {
  createContext,
  useLayoutEffect,
  useRef,
  type KeyboardEvent,
  type FocusEvent,
  type RefObject
} from 'react'
import { watchLayout, type LayoutRead, type LayoutWatch } from '../internal/layoutPass.js'

/** A surrounding composite may own all of its nested groups' tab stops. */
export const CompositeFocusContext = createContext<string | null>(null)

type Options<Node extends HTMLElement> = {
  host: RefObject<Node | null>
  selector: string
  scope: string
  preferred?: string | null
  orientation: 'horizontal' | 'vertical'
  loop: boolean
  active?: boolean
  deferTo?: string
  includeAriaDisabled?: boolean
}

/** Native hosts and DOM order stay authoritative, including dynamic disabled items. */
export function useRovingFocus<Node extends HTMLElement>({
  host,
  selector,
  scope,
  preferred,
  orientation,
  loop,
  active = true,
  deferTo,
  includeAriaDisabled = false
}: Options<Node>) {
  const latest = useRef({
    selector,
    scope,
    preferred,
    orientation,
    loop,
    active,
    deferTo,
    includeAriaDisabled
  })
  const appliedTo = useRef<Node | null>(null)
  const settleRef = useRef<(node: Node, measure?: boolean) => ReturnType<LayoutRead>>(() => {})
  const binding = useRef<{ node: Node; layout: LayoutWatch; cleanup: () => void } | null>(null)
  const ownsFocus = (node: Node) => {
    const { active, deferTo } = latest.current
    if (!active) return false
    const parent = deferTo ? node.parentElement?.closest(deferTo) : null
    const surface = node.closest('[popover], dialog')
    // React context crosses portals; native focus ownership stops at a new surface.
    return !parent || !!(surface && parent.contains(surface))
  }
  const items = (node: Node) => {
    const { selector, scope } = latest.current
    return Array.from(node.querySelectorAll<HTMLElement>(selector)).filter(item => {
      const surface = item.closest('[popover], dialog')
      return item.closest(scope) === node && (!surface || !node.contains(surface))
    })
  }
  const enabled = (node: Node, measure = true) => {
    const { includeAriaDisabled } = latest.current
    const view = node.ownerDocument.defaultView!
    return items(node).filter(
      item =>
        !item.matches(':disabled') &&
        (includeAriaDisabled || item.getAttribute('aria-disabled') !== 'true') &&
        !item.closest('[inert], [hidden]') &&
        (!measure ||
          (item.getClientRects().length > 0 &&
            !['hidden', 'collapse'].includes(view.getComputedStyle(item).visibility)))
    )
  }
  const entry = (node: Node, preferFocus: boolean, measure = true) => {
    const { preferred } = latest.current
    const available = enabled(node, measure)
    const focused = node.ownerDocument.activeElement
    const surface = focused?.closest('[popover], dialog')
    const nestedEntry =
      preferFocus &&
      surface &&
      node.contains(surface) &&
      available.find(item => item.tabIndex === 0)
    return (
      (preferFocus && available.find(item => item === focused)) ||
      nestedEntry ||
      available.find(item => item.dataset.value === preferred) ||
      available[0]
    )
  }
  const setTabStop = (node: Node, stop: HTMLElement | undefined) => {
    for (const item of items(node)) {
      const index = item === stop ? 0 : -1
      if (item.tabIndex !== index) item.tabIndex = index
    }
  }
  const sync = (node: Node, preferFocus = true) => setTabStop(node, entry(node, preferFocus))
  useLayoutEffect(() => {
    latest.current = {
      selector,
      scope,
      preferred,
      orientation,
      loop,
      active,
      deferTo,
      includeAriaDisabled
    }
    settleRef.current = (node: Node, measure = true) => {
      if (!ownsFocus(node))
        return () => {
          if (appliedTo.current !== node) return
          for (const item of items(node)) if (item.tabIndex !== 0) item.tabIndex = 0
          appliedTo.current = null
        }
      const stop = entry(node, true, measure)
      return () => {
        setTabStop(node, stop)
        appliedTo.current = node
      }
    }
  })
  useLayoutEffect(() => {
    binding.current?.layout.measure()
  }, [host, selector, scope, preferred, active, deferTo, includeAriaDisabled])
  useLayoutEffect(() => {
    const node = host.current
    if (!node || binding.current?.node === node) {
      if (!node && binding.current) {
        binding.current.cleanup()
        binding.current = null
      }
      return
    }
    binding.current?.cleanup()
    binding.current = null
    const view = node.ownerDocument.defaultView!
    const layout = watchLayout(node, () => settleRef.current(node))
    // Attributes alone pick the first tab stop, so mounting forces no layout. The first layout pass
    // refines it, and a subtree the browser never lays out, such as an offscreen
    // content-visibility section, keeps it.
    settleRef.current(node, false)?.()
    const observer = new view.MutationObserver(records => {
      const selector = latest.current.selector
      if (
        records.some(
          record =>
            record.type === 'childList' ||
            record.target === node ||
            (record.target instanceof view.Element &&
              (record.target.matches(selector) || record.target.querySelector(selector)))
        )
      )
        layout.request()
    })
    observer.observe(node, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: [
        'disabled',
        'aria-disabled',
        'hidden',
        'inert',
        'class',
        'style',
        'tabindex',
        'data-value'
      ]
    })
    // Native fieldsets can disable descendants without changing a button attribute.
    for (let ancestor = node.parentElement; ancestor; ancestor = ancestor.parentElement)
      observer.observe(ancestor, {
        attributes: true,
        attributeFilter: ['disabled', 'hidden', 'inert', 'class', 'style']
      })
    binding.current = {
      node,
      layout,
      cleanup: () => {
        observer.disconnect()
        layout.disconnect()
      }
    }
  })
  useLayoutEffect(
    () => () => {
      binding.current?.cleanup()
      binding.current = null
    },
    []
  )
  return {
    items: (node: Node) => enabled(node),
    onFocus(event: FocusEvent<Node>) {
      if (
        ownsFocus(event.currentTarget) &&
        enabled(event.currentTarget).some(
          item => item === event.currentTarget.ownerDocument.activeElement
        )
      )
        sync(event.currentTarget)
    },
    onBlur(event: FocusEvent<Node>) {
      if (ownsFocus(event.currentTarget) && !event.currentTarget.contains(event.relatedTarget))
        sync(event.currentTarget, false)
    },
    onKeyDown(event: KeyboardEvent<Node>) {
      if (
        !ownsFocus(event.currentTarget) ||
        event.defaultPrevented ||
        event.altKey ||
        event.ctrlKey ||
        event.metaKey ||
        event.nativeEvent.isComposing
      )
        return
      const { selector, orientation, loop } = latest.current
      const node = event.currentTarget,
        available = enabled(node),
        current = (event.target as Element).closest(selector),
        index = available.findIndex(item => item === current)
      if (index < 0) return
      const rtl = node.ownerDocument.defaultView!.getComputedStyle(node).direction === 'rtl'
      let next: number
      if (event.key === 'Home') next = 0
      else if (event.key === 'End') next = available.length - 1
      else {
        const forward = orientation === 'vertical' ? 'ArrowDown' : rtl ? 'ArrowLeft' : 'ArrowRight',
          backward = orientation === 'vertical' ? 'ArrowUp' : rtl ? 'ArrowRight' : 'ArrowLeft'
        if (event.key !== forward && event.key !== backward) return
        next = index + (event.key === forward ? 1 : -1)
        next = loop
          ? (next + available.length) % available.length
          : Math.max(0, Math.min(available.length - 1, next))
      }
      event.preventDefault()
      available[next]?.focus()
    }
  }
}
