import { composedParent } from './composedParent.js'

export function observeAnchorLocale(observer: MutationObserver, anchor: Element) {
  for (let element: Element | null = anchor; element; element = composedParent(element))
    observer.observe(element, { attributeFilter: ['lang', 'dir', 'class', 'style'] })
}

export function syncPopupLocale(
  anchor: Element,
  popup: HTMLElement,
  { lang, dir }: { lang?: string; dir?: string }
) {
  for (
    let element: Element | null = anchor;
    lang === undefined && element;
    element = composedParent(element)
  )
    lang = element.getAttribute('lang') ?? undefined
  const direction = anchor.ownerDocument.defaultView!.getComputedStyle(anchor).direction
  dir ??= direction
  if (lang === undefined) popup.removeAttribute('lang')
  else if (popup.getAttribute('lang') !== lang) popup.setAttribute('lang', lang)
  if (popup.getAttribute('dir') !== dir) popup.setAttribute('dir', dir)
  return direction === 'rtl'
}

/** Runs `reconcile` whenever a dialog or popover around the host opens or closes. */
export function watchPopupAncestors(host: Element, reconcile: () => void) {
  const ancestors: HTMLElement[] = []
  for (let parent = host.parentElement; parent; parent = parent.parentElement) {
    if (parent.matches('dialog, [popover]')) ancestors.push(parent)
  }
  const view = host.ownerDocument.defaultView!
  const observer = new view.MutationObserver(reconcile)
  for (const ancestor of ancestors) {
    observer.observe(ancestor, { attributes: true, attributeFilter: ['open', 'data-state'] })
    ancestor.addEventListener('toggle', reconcile)
  }
  return () => {
    observer.disconnect()
    for (const ancestor of ancestors) ancestor.removeEventListener('toggle', reconcile)
  }
}

/**
 * Calls `place` in the next frame when the popup, its anchor or the locale around `host` changes.
 * Scrolling and viewport changes do the same, or go straight to `onMove`.
 */
export function watchPlacement(
  popup: HTMLElement,
  anchor: Element,
  host: Element,
  place: () => void,
  onMove?: (event: Event) => void
) {
  const doc = popup.ownerDocument
  const win = doc.defaultView!
  let frame = 0
  const schedule = () => {
    if (!frame)
      frame = win.requestAnimationFrame(() => {
        frame = 0
        place()
      })
  }
  const move = onMove ?? schedule
  const observer = new win.ResizeObserver(schedule)
  const mutations = new win.MutationObserver(schedule)
  observer.observe(anchor)
  observer.observe(popup)
  mutations.observe(popup, { childList: true, subtree: true, characterData: true })
  observeAnchorLocale(mutations, host)
  doc.addEventListener('scroll', move, true)
  win.addEventListener('resize', move)
  win.visualViewport?.addEventListener('resize', move)
  win.visualViewport?.addEventListener('scroll', move)
  return () => {
    observer.disconnect()
    mutations.disconnect()
    win.cancelAnimationFrame(frame)
    doc.removeEventListener('scroll', move, true)
    win.removeEventListener('resize', move)
    win.visualViewport?.removeEventListener('resize', move)
    win.visualViewport?.removeEventListener('scroll', move)
  }
}
