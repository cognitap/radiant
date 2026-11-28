'use client'

import { useLayoutEffect, useState, type RefObject } from 'react'
import type { ThemeStyle } from '../../themes/defineTheme.js'

type Row = {
  index: number
  text: string
  optionIndex?: number
  optionSelector?: string
  disabled: boolean
  group: boolean
  style: ThemeStyle
}

function readPaint(select: HTMLSelectElement) {
  const view = select.ownerDocument.defaultView!
  if (
    !view.ResizeObserver ||
    !view.MutationObserver ||
    !view.CSS?.escape ||
    !view.CSS.supports('selector(:has(> select))')
  )
    return
  const id = select.parentElement?.dataset.nativeSelectListbox
  if (!id) return
  const scope = `[data-native-select-listbox=${view.CSS.escape(id)}]`
  const box = select.getBoundingClientRect()
  const first = select.options[0]
  // Some listbox renderers expose hit rectangles but have no CSS option boxes to style.
  if (
    !first ||
    first.offsetWidth ||
    !first.getBoundingClientRect().width ||
    !box.width ||
    !box.height ||
    !select.offsetWidth
  )
    return

  const style = view.getComputedStyle(select)
  const scaleX = select.offsetWidth / box.width
  const scaleY = select.offsetHeight / box.height
  const rows: Row[] = []
  const leftBorder = parseFloat(style.borderLeftWidth)
  const topBorder = parseFloat(style.borderTopWidth)
  const childSelector = (node: Element) =>
    `:nth-child(${Array.prototype.indexOf.call(node.parentElement!.children, node) + 1})`
  let index = 0
  for (const item of select.querySelectorAll<HTMLOptionElement | HTMLOptGroupElement>(
    'option, optgroup'
  )) {
    const rowIndex = index++
    const rect = item.getBoundingClientRect()
    const group = item instanceof view.HTMLOptGroupElement
    const firstOption = group && item.querySelector('option')
    const height = firstOption ? firstOption.getBoundingClientRect().top - rect.top : rect.height
    if (!rect.width || height <= 0 || rect.top >= box.bottom || rect.top + height <= box.top)
      continue
    const optionSelector = group
      ? undefined
      : item.parentElement === select
        ? childSelector(item)
        : childSelector(item.parentElement!) + ' > ' + childSelector(item)
    rows.push({
      index: rowIndex,
      text: item.label,
      optionIndex: group ? undefined : item.index,
      optionSelector,
      disabled: item.matches(':disabled'),
      group,
      style: {
        left: (rect.left - box.left) * scaleX - leftBorder,
        top: (rect.top - box.top) * scaleY - topBorder,
        width: rect.width * scaleX,
        height: height * scaleY
      }
    })
  }
  if (!rows.length) return

  const paint: ThemeStyle = {
    left: select.offsetLeft,
    top: select.offsetTop,
    width: select.offsetWidth,
    height: select.offsetHeight,
    color: style.color,
    backgroundColor: style.backgroundColor,
    borderStyle: style.borderStyle,
    borderWidth: style.borderWidth,
    borderColor: style.borderColor,
    borderRadius: style.borderRadius,
    boxShadow: style.boxShadow,
    outlineWidth: style.outlineWidth,
    outlineStyle: style.outlineStyle as ThemeStyle['outlineStyle'],
    outlineColor: style.outlineColor,
    outlineOffset: style.outlineOffset,
    direction: style.direction === 'rtl' ? 'rtl' : 'ltr',
    fontFamily: style.fontFamily,
    fontSize: style.fontSize,
    fontWeight: style.fontWeight,
    letterSpacing: style.letterSpacing,
    textAlign: style.textAlign as ThemeStyle['textAlign'],
    '--_rad-focus-ink': style.getPropertyValue('--_rad-focus-ink'),
    '--_rad-native-select-row-fill': style.getPropertyValue('--_rad-native-select-row-fill'),
    '--_rad-native-select-row-ink': style.getPropertyValue('--_rad-native-select-row-ink'),
    '--_rad-native-select-row-radius': style.getPropertyValue('--_rad-native-select-row-radius'),
    '--_rad-native-select-row-padding':
      style.getPropertyValue('--rad-native-select-padding') ||
      style.getPropertyValue('--_rad-control-padding'),
    '--_rad-native-select-paint-corner': style.getPropertyValue('corner-shape') || 'round'
  }
  return {
    scope,
    paint,
    rows,
    scrollbar:
      select.scrollHeight > select.clientHeight + 1
        ? {
            height: select.clientHeight ** 2 / select.scrollHeight,
            top: (select.scrollTop * select.clientHeight) / select.scrollHeight
          }
        : undefined
  }
}

export function NativeSelectListboxPaint({
  control
}: {
  control: RefObject<HTMLSelectElement | null>
}) {
  const [frame, setFrame] = useState<ReturnType<typeof readPaint>>()
  useLayoutEffect(() => {
    const select = control.current
    const view = select?.ownerDocument.defaultView
    if (
      !select ||
      !view?.ResizeObserver ||
      !view.MutationObserver ||
      select.options[0]?.offsetWidth
    )
      return

    const update = () => {
      const next = readPaint(select)
      setFrame(previous => (JSON.stringify(previous) === JSON.stringify(next) ? previous : next))
    }
    const events = ['scroll', 'focus', 'blur', 'pointerenter'] as const
    for (const event of events) select.addEventListener(event, update)
    const resize = new view.ResizeObserver(update)
    resize.observe(select)
    const mutation = new view.MutationObserver(update)
    mutation.observe(select, {
      subtree: true,
      childList: true,
      characterData: true,
      attributes: true
    })
    for (let ancestor = select.parentElement; ancestor; ancestor = ancestor.parentElement)
      mutation.observe(ancestor, {
        attributes: true,
        attributeFilter: ['class', 'style', 'dir', 'disabled', 'data-rad-theme', 'data-rad-mode']
      })
    const scheme = view.matchMedia('(prefers-color-scheme: dark)')
    scheme.addEventListener('change', update)
    return () => {
      for (const event of events) select.removeEventListener(event, update)
      resize.disconnect()
      mutation.disconnect()
      scheme.removeEventListener('change', update)
    }
  }, [control])

  if (!frame) return null
  // :checked comes from the actual select, including scripted changes and form reset.
  // Keep the native paint visible when the page's CSP blocks this stylesheet.
  const rules = [
    `${frame.scope} > select { opacity: 0 !important; }`,
    `${frame.scope} > [data-slot="native-select-listbox-paint"] { display: block; }`,
    ...frame.rows.flatMap(row => {
      if (!row.optionSelector) return []
      const selected = `${frame.scope}:has(> select > ${row.optionSelector}:checked) [data-native-select-row="${row.index}"]`
      return [
        `${selected} { color: var(--_rad-native-select-row-ink); font-weight: 500; }`,
        `${selected} > [data-slot="native-select-selection"] { visibility: visible; }`
      ]
    })
  ]

  return (
    <>
      <span
        aria-hidden="true"
        data-slot="native-select-listbox-paint"
        className="pointer-events-none absolute hidden box-border [corner-shape:var(--_rad-native-select-paint-corner)]"
        style={frame.paint}
      >
        <span className="absolute inset-0 overflow-hidden rounded-[inherit] [corner-shape:inherit]">
          {frame.rows.map(row => (
            <span
              key={row.index}
              data-native-select-row={row.index}
              data-disabled={row.disabled ? '' : undefined}
              className="absolute flex min-w-0 items-center [corner-shape:inherit] px-[var(--_rad-native-select-row-padding)] data-disabled:opacity-[var(--rad-state-disabled-opacity,0.5)]"
              style={row.style}
            >
              {!row.group && (
                <span
                  data-slot="native-select-selection"
                  data-native-select-option={row.optionIndex}
                  className="invisible absolute inset-x-0 inset-y-px [border-radius:var(--_rad-native-select-row-radius)_/_min(var(--_rad-native-select-row-radius),50%)] [corner-shape:inherit] bg-[var(--_rad-native-select-row-fill)]"
                />
              )}
              <span className={row.group ? 'relative truncate font-semibold' : 'relative truncate'}>
                {row.text}
              </span>
            </span>
          ))}
          {frame.scrollbar && (
            <span
              className="absolute end-0.5 w-1 rounded-full bg-current opacity-25"
              style={frame.scrollbar}
            />
          )}
        </span>
      </span>
      <style>{`@media not (forced-colors: active) { ${rules.join(' ')} }`}</style>
    </>
  )
}
