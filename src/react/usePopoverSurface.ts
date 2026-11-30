'use client'

import { useLayoutEffect, useRef, useState, type RefObject } from 'react'
import {
  anchorElement,
  positionPopover,
  readAnchor,
  sameBox,
  type PopoverAlign,
  type PopoverAnchor,
  type PopoverAnchorRect,
  type PopoverSide
} from '../internal/popover.js'
import { observeAnchorLocale, syncPopupLocale } from '../internal/popupLocale.js'

const SVG = 'http://www.w3.org/2000/svg'
const frameAttributes = ['transform', 'viewBox', 'x', 'y', 'width', 'height']
const shapeAttributes = ['cx', 'cy', 'r', 'rx', 'ry', 'd', 'points', 'x1', 'y1', 'x2', 'y2']
// Each document owns its layers; imports never inspect a browser global.
const layers = new WeakMap<Document, HTMLElement[]>()

export function usePopoverSurface<Node extends HTMLElement>(
  nodeRef: RefObject<Node | null>,
  trigger: HTMLElement | null,
  open: boolean,
  close: (restore: boolean) => void,
  restoreFocus: RefObject<boolean>,
  options: {
    anchorPoint?: { x: number; y: number }
    anchor?: PopoverAnchor | null
    initialFocusRef?: RefObject<HTMLElement | null>
    returnFocusRef?: RefObject<HTMLElement | SVGElement | null>
    onFocusOutside?: () => void
    side: PopoverSide
    align: PopoverAlign
    sideOffset: number
    collisionPadding: number
    lang?: string
    dir?: string
  }
) {
  const latest = useRef({ ...options, open, close })
  const reposition = useRef((_ifMoved?: boolean) => {})
  // undefined until an open session records where focus was before it.
  const previousFocus = useRef<Element | null | undefined>(undefined)
  const ancestorClosing = useRef(false)
  const [generation, setGeneration] = useState(0)
  useLayoutEffect(() => {
    latest.current = { ...options, open, close }
  })
  const { side, align, sideOffset, collisionPadding, anchorPoint, anchor } = options
  const element = anchorElement(anchor)
  const rect =
    anchor && !element && typeof anchor === 'object' ? (anchor as PopoverAnchorRect) : undefined
  // Without a trigger, the anchor element or the popup's own parent supplies context.
  const anchored = anchor != null

  useLayoutEffect(() => {
    const node = nodeRef.current
    const host = node && (trigger ?? element ?? (anchored ? node.parentElement : null))
    if (!node || !host) return
    const ancestors: HTMLElement[] = []
    for (let parent = host.parentElement; parent; parent = parent.parentElement) {
      if (parent.matches('dialog, [popover]')) ancestors.push(parent)
    }
    const reconcile = () => {
      if (!latest.current.open) return
      const visible = host.checkVisibility()
      if (!visible && node.matches(':popover-open')) {
        ancestorClosing.current = true
        latest.current.close(false)
        node.hidePopover()
        setGeneration(value => value + 1)
      } else if (visible && !node.matches(':popover-open')) setGeneration(value => value + 1)
    }
    const observer = new node.ownerDocument.defaultView!.MutationObserver(reconcile)
    for (const ancestor of ancestors) {
      observer.observe(ancestor, { attributes: true, attributeFilter: ['open', 'data-state'] })
      ancestor.addEventListener('toggle', reconcile)
    }
    return () => {
      observer.disconnect()
      for (const ancestor of ancestors) ancestor.removeEventListener('toggle', reconcile)
    }
  }, [nodeRef, trigger, element, anchored])

  useLayoutEffect(() => {
    const node = nodeRef.current
    const host = node && (trigger ?? element ?? (anchored ? node.parentElement : null))
    if (!node || !host || !open || generation < 0) return
    // WebKit can report a newly mounted anchor as hidden until layout.
    if (!host.checkVisibility() && (!host.getClientRects().length || !host.checkVisibility()))
      return
    const doc = node.ownerDocument
    const win = doc.defaultView!
    const shouldRestore = () => restoreFocus.current
    if (previousFocus.current === undefined) previousFocus.current = doc.activeElement
    const focusable = (target: Element | null) =>
      target &&
      'focus' in target &&
      (target as HTMLElement).tabIndex >= 0 &&
      !target.matches(':disabled')
        ? (target as HTMLElement)
        : null
    // Trigger first, then a focusable anchor, then whatever held focus before opening.
    const focusTarget = () => {
      const previous = previousFocus.current
      return (
        latest.current.returnFocusRef?.current ??
        trigger ??
        focusable(element) ??
        (previous && 'focus' in previous && !node.contains(previous)
          ? (previous as HTMLElement)
          : null)
      )
    }
    const anchorRect = () => {
      const { anchorPoint, anchor } = latest.current
      if (anchorPoint) return { x: anchorPoint.x, y: anchorPoint.y, width: 0, height: 0 }
      return anchor ? readAnchor(anchor) : readAnchor(host)
    }
    let placed: ReturnType<typeof anchorRect> = null
    const place = (ifMoved = false) => {
      if (!node.isConnected || !node.matches(':popover-open')) return
      const box = anchorRect()
      // A non-finite rect keeps the last placement, or stays hidden until one is valid.
      if (!box) {
        if (!placed) node.style.visibility = 'hidden'
        return
      }
      if (ifMoved && sameBox(box, placed)) return
      if (!placed) node.style.removeProperty('visibility')
      placed = box
      const rtl = syncPopupLocale(host, node, latest.current)
      const { side, align, sideOffset, collisionPadding } = latest.current
      const viewport = win.visualViewport
      const view = {
        top: viewport?.offsetTop ?? 0,
        left: viewport?.offsetLeft ?? 0,
        width: viewport?.width ?? win.innerWidth,
        height: viewport?.height ?? win.innerHeight
      }
      node.style.setProperty(
        '--_rad-popover-max-width',
        `${Math.max(0, view.width - 2 * collisionPadding)}px`
      )
      const css = win.getComputedStyle(node)
      const next = positionPopover({
        anchor: {
          top: box.y,
          bottom: box.y + box.height,
          left: box.x,
          right: box.x + box.width,
          width: box.width,
          height: box.height
        },
        width: node.offsetWidth,
        // scrollHeight includes clipped content. Temporarily lifting the height limit
        // can clamp scrollTop before the original limit is restored.
        height:
          node.scrollHeight + parseFloat(css.borderTopWidth) + parseFloat(css.borderBottomWidth),
        viewport: view,
        side,
        align,
        offset: sideOffset,
        padding: collisionPadding,
        rtl
      })
      for (const key of ['left', 'top', 'maxWidth', 'maxHeight'] as const) {
        const property = key === 'maxWidth' ? 'max-width' : key === 'maxHeight' ? 'max-height' : key
        node.style.setProperty(`--_rad-popover-${property}`, `${next[key]}px`)
      }
      node.dataset.side = next.side
      node.dataset.align = next.align
    }
    // A manual native popover keeps controlled owners authoritative and avoids auto-stack reopen loops.
    // The source preserves the browser's logical Tab order without assigning content semantics.
    syncPopupLocale(host, node, latest.current)
    const source = trigger ?? (element instanceof win.HTMLElement ? element : undefined)
    node.showPopover(source ? { source } : undefined)
    ancestorClosing.current = false
    reposition.current = place
    place()
    const target = latest.current.initialFocusRef?.current
    if (target && node.contains(target)) target.focus({ preventScroll: true })
    const stack = layers.get(doc) ?? []
    layers.set(doc, stack)
    const descendant = stack.findIndex(layer => node.contains(layer))
    if (descendant < 0) stack.push(node)
    else stack.splice(descendant, 0, node)
    let frame = 0
    const schedule = () => {
      if (!frame)
        frame = win.requestAnimationFrame(() => {
          frame = 0
          place()
        })
    }
    const inside = (target: EventTarget | null) =>
      target instanceof win.Node &&
      (node.contains(target) || !!trigger?.contains(target) || !!element?.contains(target))
    let pointerDismissed = false
    const pointerEnd = () => {
      pointerDismissed = false
    }
    const outside = (event: PointerEvent | FocusEvent) => {
      if (
        event.type === 'focusin' &&
        (event.target === doc.body || event.target === doc.documentElement)
      )
        return
      if (event.type === 'focusin' && pointerDismissed) return
      if (event.type === 'pointerdown') pointerDismissed = !inside(event.target)
      if (!inside(event.target)) {
        if (event.type === 'focusin' && latest.current.onFocusOutside)
          latest.current.onFocusOutside()
        else latest.current.close(false)
      }
    }
    const escape = (event: KeyboardEvent) => {
      if (
        event.key !== 'Escape' ||
        event.defaultPrevented ||
        stack.filter(layer => layer.matches(':popover-open')).at(-1) !== node
      )
        return
      const modal = Array.from(doc.querySelectorAll('dialog:modal')).at(-1)
      if (modal && !modal.contains(node)) return
      const nested =
        event.target instanceof win.Element ? event.target.closest('[popover]:popover-open') : null
      if (
        nested &&
        nested !== node &&
        node.contains(nested) &&
        nested.getAttribute('popover') !== 'manual'
      )
        return
      event.preventDefault()
      event.stopPropagation()
      latest.current.close(true)
    }
    const toggle = () => {
      if (ancestorClosing.current || node.matches(':popover-open') || !latest.current.open) return
      latest.current.close(true)
      // Native hide is an observation; a controlled owner may refuse the request.
      setGeneration(value => value + 1)
    }
    const observer = new win.ResizeObserver(schedule)
    const mutations = new win.MutationObserver(schedule)
    observer.observe(node)
    mutations.observe(node, { childList: true, subtree: true, characterData: true })
    observeAnchorLocale(mutations, host)
    const locale = ['class', 'style', 'dir', 'lang']
    // Pan and zoom rewrite an ancestor group or nested drawing; shapes move by their own attributes.
    for (
      let parent = element?.parentElement;
      parent?.namespaceURI === SVG;
      parent = parent.parentElement
    )
      mutations.observe(parent, {
        attributes: true,
        attributeFilter: [...locale, ...frameAttributes]
      })
    for (const target of new Set([trigger, element])) {
      if (!target) continue
      observer.observe(target)
      // Inline anchors do not report text-size changes through ResizeObserver.
      mutations.observe(target, {
        childList: true,
        subtree: true,
        characterData: true,
        attributes: true,
        attributeFilter:
          target.namespaceURI === SVG ? [...locale, ...frameAttributes, ...shapeAttributes] : locale
      })
    }

    node.addEventListener('toggle', toggle)
    doc.addEventListener('pointerdown', outside, true)
    doc.addEventListener('pointerup', pointerEnd, true)
    doc.addEventListener('pointercancel', pointerEnd, true)
    doc.addEventListener('focusin', outside)
    doc.addEventListener('keydown', escape)
    doc.addEventListener('scroll', schedule, true)
    win.addEventListener('resize', schedule)
    win.visualViewport?.addEventListener('resize', schedule)
    win.visualViewport?.addEventListener('scroll', schedule)
    return () => {
      observer.disconnect()
      mutations.disconnect()
      win.cancelAnimationFrame(frame)
      node.removeEventListener('toggle', toggle)
      doc.removeEventListener('pointerdown', outside, true)
      doc.removeEventListener('pointerup', pointerEnd, true)
      doc.removeEventListener('pointercancel', pointerEnd, true)
      doc.removeEventListener('focusin', outside)
      doc.removeEventListener('keydown', escape)
      doc.removeEventListener('scroll', schedule, true)
      win.removeEventListener('resize', schedule)
      win.visualViewport?.removeEventListener('resize', schedule)
      win.visualViewport?.removeEventListener('scroll', schedule)
      stack.splice(stack.indexOf(node), 1)
      if (!stack.length) layers.delete(doc)
      const returnTarget = focusTarget()
      if (shouldRestore() && node.contains(doc.activeElement) && returnTarget?.isConnected)
        returnTarget.focus({ preventScroll: true })
      if (node.matches(':popover-open')) node.hidePopover()
      node.style.removeProperty('visibility')
      reposition.current = () => {}
    }
  }, [nodeRef, trigger, element, anchored, open, generation, restoreFocus])
  useLayoutEffect(() => {
    if (!open) previousFocus.current = undefined
  }, [open])
  // Getters and elements can move without a prop change, so each render rechecks their box.
  useLayoutEffect(() => {
    if (anchor && !rect) reposition.current(true)
  })
  useLayoutEffect(
    () => reposition.current(),
    [
      side,
      align,
      sideOffset,
      collisionPadding,
      anchorPoint?.x,
      anchorPoint?.y,
      rect?.x,
      rect?.y,
      rect?.width,
      rect?.height,
      options.lang,
      options.dir
    ]
  )
}
