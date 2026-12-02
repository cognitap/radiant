export function composedParent(element: Element): Element | null {
  const root = element.getRootNode()
  return element.assignedSlot ?? element.parentElement ?? (root as ShadowRoot).host ?? null
}
