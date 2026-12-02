import { computeAccessibleName, isInaccessible } from 'dom-accessibility-api'
import { composedParent } from '../../internal/composedParent.js'

const nameOptions = { computedStyleSupportsPseudoElements: true }

// Only used for a reflected ID reference or shadow content the DOM name
// implementation cannot follow. A closed custom-element root is opaque.
function hasNamingContent(node: Node, includeHidden: boolean): boolean {
  if (node.nodeType === 3) return Boolean(node.textContent?.trim())
  let children: ArrayLike<Node> = node.childNodes
  if (node.nodeType === 1) {
    const element = node as Element
    if (!includeHidden && isInaccessible(element)) return false
    if (computeAccessibleName(element, { ...nameOptions, hidden: includeHidden }).trim())
      return true
    if (element.shadowRoot) children = element.shadowRoot.childNodes
    else if (element.localName.includes('-')) return true
    else if (element.localName === 'slot') {
      const assigned = (element as HTMLSlotElement).assignedNodes({ flatten: true })
      if (assigned.length) children = assigned
    }
  }
  return Array.from(children).some(child => hasNamingContent(child, includeHidden))
}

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

  if (computeAccessibleName(button, nameOptions).trim()) return 'checked'

  // The DOM name algorithm cannot inspect all shadow content, reflected label
  // references or whitespace-separated ID lists understood by native controls.
  const labels = button.ariaLabelledByElements ?? []
  if (
    (!references || /[^\S ]/.test(references)) &&
    labels.some(label => hasNamingContent(label, isInaccessible(label)))
  )
    return 'checked'
  for (const source of [button, ...labels, ...(button.labels ?? [])]) {
    const includeHidden = source !== button && isInaccessible(source)
    for (const element of [source, ...source.querySelectorAll('*')]) {
      if (
        (element.shadowRoot || element.localName.includes('-')) &&
        hasNamingContent(element, includeHidden)
      )
        return 'checked'
    }
  }
  throw new TypeError(
    'An icon-only Button requires an accessible name. Supply aria-label or aria-labelledby.'
  )
}

export function watchHiddenIconButton(button: HTMLButtonElement, recheck: () => void) {
  // A disclosure can expose a stable React child without rendering it again.
  const view = button.ownerDocument.defaultView!
  const observer = new view.MutationObserver(recheck)
  const controller = new view.AbortController()
  for (let node: Element | null = button; node; node = composedParent(node)) {
    observer.observe(node, { attributes: true })
    if (node.hasAttribute('popover'))
      node.addEventListener('toggle', recheck, { signal: controller.signal })
  }
  return () => {
    observer.disconnect()
    controller.abort()
  }
}
