'use client'

import { useLayoutEffect, useRef, useState, type RefObject } from 'react'
import { positionSelect, writePlacement } from '../internal/select.js'
import { syncPopupLocale, watchPlacement, watchPopupAncestors } from '../internal/popupLocale.js'

/** Local top-layer popup: preserve theme/modal ancestry and place before its first paint. */
export function useComboboxPopup(
  nodeRef: RefObject<HTMLDivElement | null>,
  input: HTMLInputElement | null,
  open: boolean,
  dismiss: () => void,
  sideOffset: number,
  collisionPadding: number,
  { lang, dir }: { lang?: string; dir?: string }
) {
  const latest = useRef({ dismiss, open, lang, dir })
  const reposition = useRef<() => void>(() => {})
  const [generation, setGeneration] = useState(0)
  useLayoutEffect(() => {
    latest.current = { dismiss, open, lang, dir }
  })
  // A manual popup stays in the top layer after an ancestor dialog or popover closes.
  useLayoutEffect(() => {
    const node = nodeRef.current
    if (!node || !input) return
    const reconcile = () => {
      if (!latest.current.open) return
      const visible = input.checkVisibility()
      if (!visible && node.matches(':popover-open')) {
        latest.current.dismiss()
        node.hidePopover()
        setGeneration(value => value + 1)
      } else if (visible && !node.matches(':popover-open')) setGeneration(value => value + 1)
    }
    return watchPopupAncestors(input, reconcile)
  }, [nodeRef, input])
  useLayoutEffect(() => {
    const node = nodeRef.current
    if (!node || !input) return
    if (!open || !input.checkVisibility()) {
      if (node.matches(':popover-open')) node.hidePopover()
      return
    }
    const doc = input.ownerDocument
    const win = doc.defaultView!
    // A multiple Combobox anchors to the field well around its chips, not to the editor alone.
    const anchorNode = input.closest<HTMLElement>('[data-slot~="multi-select-control"]') ?? input
    const seedWidth = () => {
      const available =
        (win.visualViewport?.width ?? win.innerWidth) - 2 * Math.max(0, collisionPadding)
      node.style.setProperty(
        '--_rad-combobox-width',
        `${Math.min(anchorNode.getBoundingClientRect().width, Math.max(0, available))}px`
      )
    }
    seedWidth()
    syncPopupLocale(input, node, latest.current)
    node.showPopover()
    const place = () => {
      if (!node.isConnected || !node.matches(':popover-open')) return
      const rtl = syncPopupLocale(input, node, latest.current)
      seedWidth()
      const viewport = win.visualViewport
      const css = win.getComputedStyle(node)
      const anchor = anchorNode.getBoundingClientRect()
      const padding = Math.max(0, collisionPadding)
      const list = node.querySelector<HTMLElement>('[data-slot~="combobox-listbox"]')
      const status = node.querySelector<HTMLElement>('[data-slot~="combobox-status"]')
      const naturalHeight =
        (list?.scrollHeight ?? node.scrollHeight) +
        (status?.offsetHeight ?? 0) +
        parseFloat(css.paddingTop) +
        parseFloat(css.paddingBottom) +
        parseFloat(css.borderTopWidth) +
        parseFloat(css.borderBottomWidth)
      const above = anchor.top - (viewport?.offsetTop ?? 0) - padding - sideOffset
      const below =
        (viewport?.offsetTop ?? 0) +
        (viewport?.height ?? win.innerHeight) -
        anchor.bottom -
        padding -
        sideOffset
      const next = positionSelect({
        trigger: anchor,
        width: node.getBoundingClientRect().width,
        height: Math.min(naturalHeight, Math.max(0, above, below)),
        selectedOffset: 0,
        viewport: {
          top: viewport?.offsetTop ?? 0,
          left: viewport?.offsetLeft ?? 0,
          width: viewport?.width ?? win.innerWidth,
          height: viewport?.height ?? win.innerHeight
        },
        padding: Math.max(0, collisionPadding),
        offset: sideOffset,
        aligned: false,
        rtl
      })
      writePlacement(node, '--_rad-combobox', next)
    }
    reposition.current = place
    place()
    const outside = (event: PointerEvent | FocusEvent) => {
      const target = event.target
      if (
        target instanceof win.Node &&
        !node.contains(target) &&
        !input.parentElement?.contains(target)
      )
        latest.current.dismiss()
    }
    const unwatch = watchPlacement(node, anchorNode, input, place)
    doc.addEventListener('pointerdown', outside, true)
    doc.addEventListener('focusin', outside)
    return () => {
      reposition.current = () => {}
      unwatch()
      doc.removeEventListener('pointerdown', outside, true)
      doc.removeEventListener('focusin', outside)
      if (node.matches(':popover-open')) node.hidePopover()
    }
  }, [nodeRef, input, open, sideOffset, collisionPadding, generation])
  // Selected tags can move an unchanged-size input without a resize event.
  useLayoutEffect(() => {
    reposition.current()
  })
}
