import { computeAccessibleName, isInaccessible } from 'dom-accessibility-api'
import { composedParent } from '../../internal/composedParent.js'

const nameOptions = { computedStyleSupportsPseudoElements: true }

// The name library traverses light DOM. At shadow and slot boundaries inspect
// the rendered children instead, leaving genuinely opaque custom elements alone.
function needsProjection(element: Element): boolean {
  return [element, ...element.querySelectorAll('*')].some(
    child => child.shadowRoot || child.localName === 'slot' || child.localName.includes('-')
  )
}

function hasGeneratedText(content: string): boolean {
  // Read top-level CSS strings. Quoted URLs and image-function arguments are
  // not spoken text. An explicit alternative after a slash replaces the image.
  const tokens = content.match(/"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|[\w-]+\(|[()/]|[\w-]+/g) ?? []
  let depth = 0
  let named = false
  for (const token of tokens) {
    if (token.endsWith('(')) {
      if (!depth && ['counter(', 'counters(', 'attr('].includes(token)) named = true
      depth++
    } else if (token === ')') depth--
    else if (!depth && token === '/') named = false
    else if (!depth && (token.startsWith('"') || token.startsWith("'")))
      named ||= Boolean(token.slice(1, -1).trim())
    else if (!depth && (token === 'open-quote' || token === 'close-quote')) named = true
  }
  return named
}

function hasNamingContent(node: Node, includeHidden: boolean): boolean {
  if (node.nodeType === 3) return Boolean(node.textContent?.trim())
  if (node.nodeType !== 1) return false
  const element = node as Element
  if (
    ['script', 'style', 'template'].includes(element.localName) ||
    (!includeHidden && isInaccessible(element))
  )
    return false

  if (
    !needsProjection(element) &&
    computeAccessibleName(element, { ...nameOptions, hidden: includeHidden }).trim()
  )
    return true
  if (element.getAttribute('aria-label')?.trim() || element.getAttribute('title')?.trim())
    return true
  const view = element.ownerDocument.defaultView!
  for (const pseudo of ['::before', '::after']) {
    const content = view.getComputedStyle(element, pseudo).content
    if (hasGeneratedText(content)) return true
  }

  let children: ArrayLike<Node> = element.childNodes
  if (element.shadowRoot) children = element.shadowRoot.childNodes
  else if (element.localName.includes('-')) return true
  else if (element.localName === 'slot') {
    const assigned = (element as HTMLSlotElement).assignedNodes({ flatten: true })
    if (assigned.length) children = assigned
  }
  return Array.from(children).some(child => hasNamingContent(child, includeHidden))
}

export function checkIconButtonName(button: HTMLButtonElement): 'checked' | 'hidden' {
  if (!button.isConnected || !button.ownerDocument.defaultView) return 'checked'
  const references = button.getAttribute('aria-labelledby')
  if (button.getAttribute('aria-label')?.trim()) return 'checked'

  for (
    let node: Element | null = button, child: Element | null = null;
    node;
    child = node, node = composedParent(node)
  ) {
    if (node.hasAttribute('inert') || node.getAttribute('aria-hidden') === 'true') return 'hidden'
    if (node.hasAttribute('popover') && !node.matches(':popover-open')) return 'hidden'
    if (node.localName === 'details' && !node.hasAttribute('open')) {
      const summary = node.querySelector(':scope > summary')
      if (summary !== child) return 'hidden'
    }
  }
  if (isInaccessible(button)) return 'hidden'

  const labels = button.ariaLabelledByElements ?? []
  const sources = labels.length ? labels : [button, ...(button.labels ?? [])]
  if (
    sources.some(needsProjection) ||
    (labels.length && (!references || /[^\S ]/.test(references)))
  ) {
    if (
      sources.some(source => hasNamingContent(source, source !== button && isInaccessible(source)))
    )
      return 'checked'
    if (
      labels.length &&
      [button, ...(button.labels ?? [])].some(source =>
        hasNamingContent(source, source !== button && isInaccessible(source))
      )
    )
      return 'checked'
  } else if (computeAccessibleName(button, nameOptions).trim()) return 'checked'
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
