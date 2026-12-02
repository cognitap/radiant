import { computeAccessibleName, isInaccessible } from 'dom-accessibility-api'
import { composedParent } from '../../internal/composedParent.js'

export function checkIconButtonName(button: HTMLButtonElement): 'checked' | 'hidden' {
  if (!button.isConnected || !button.ownerDocument.defaultView) return 'checked'
  const references = button.getAttribute('aria-labelledby')
  if (!references?.trim() && button.getAttribute('aria-label')?.trim()) return 'checked'

  for (
    let node: Element | null = button, child: Element | null = null;
    node;
    child = node, node = composedParent(node)
  ) {
    if (node.hasAttribute('inert') || node.getAttribute('aria-hidden') === 'true') return 'hidden'
    if (node.localName === 'details' && !node.hasAttribute('open')) {
      const summary = node.querySelector(':scope > summary')
      if (summary !== child) return 'hidden'
    }
  }
  if (isInaccessible(button) || button.checkVisibility?.({ checkVisibilityCSS: true }) === false)
    return 'hidden'

  if (computeAccessibleName(button, { computedStyleSupportsPseudoElements: true }).trim())
    return 'checked'

  // The DOM name algorithm cannot inspect all shadow content, reflected label
  // references or whitespace-separated ID lists understood by native controls.
  const labels = button.ariaLabelledByElements ?? []
  if (labels.length && (!references || /[^\S ]/.test(references))) return 'checked'
  for (const source of [button, ...labels, ...(button.labels ?? [])]) {
    const elements = [source, ...source.querySelectorAll('*')]
    if (
      elements.some(
        element =>
          (element.shadowRoot || element.localName.includes('-')) &&
          !element.closest('[aria-hidden="true"]')
      )
    )
      return 'checked'
  }
  throw new TypeError(
    'An icon-only Button requires an accessible name. Supply aria-label or aria-labelledby.'
  )
}

export function watchHiddenIconButton(button: HTMLButtonElement, recheck: () => void) {
  // A disclosure can expose a stable React child without rendering it again.
  const observer = new MutationObserver(recheck)
  for (let node: Element | null = button; node; node = composedParent(node))
    observer.observe(node, { attributes: true })
  return () => observer.disconnect()
}
