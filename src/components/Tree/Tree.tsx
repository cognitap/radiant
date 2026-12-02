'use client'
/* oxlint-disable jsx-a11y/prefer-tag-over-role -- Tree groups are owned by tree items. */

import {
  Fragment,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ComponentProps,
  type ReactElement,
  type KeyboardEvent
} from 'react'
import { cn } from 'cn'
import { requireAccessibleName, type AccessibleName } from '../../internal/accessibleName.js'
import { composeAction } from '../../internal/events.js'
import { joinIds } from '../../internal/ids.js'
import { nextSelection, sameSelection, type Selection } from '../../internal/selection.js'
import { matchSelectText } from '../../internal/select.js'
import { useComposedRefs } from '../../react/useComposedRefs.js'
import { useControllableState } from '../../react/useControllableState.js'
import { useLocaleMatcher } from '../../react/useLocale.js'
import type { StateOwner, ValueOwner } from '../../react/useNativeOwner.js'
import type { ThemeStyle } from '../../themes/defineTheme.js'
import {
  branchChecks,
  buildTree,
  selectableLeaves,
  visibleTree,
  type TreeItem,
  type TreeNode
} from './treeModel.js'
import { useTreeLoading } from './useTreeLoading.js'
import { CheckboxControl } from '../Checkbox/Checkbox.js'
import { FontAwesomeChevronDown, StandardIcon } from '../IconProvider/IconProvider.js'
import { focusRingClass } from '../shared/focusStyles.js'
import { scrollbarClass } from '../shared/scrollbarStyles.js'

export type { TreeItem } from './treeModel.js'

export type TreeVirtual = {
  /** Scroll viewport height in pixels. */
  height: number
  /** Fixed row height in pixels. Labels use one line. */
  rowHeight: number
}

type TreeSelection<Value> = ValueOwner<Value> & { onValueChange?: (value: Value) => void }

export type TreeProps = AccessibleName &
  Omit<
    ComponentProps<'div'>,
    | 'children'
    | 'dangerouslySetInnerHTML'
    | 'role'
    | 'tabIndex'
    | 'style'
    | 'contentEditable'
    | 'defaultValue'
  > &
  StateOwner<'expanded', string[]> & {
    items: readonly TreeItem[]
    onExpandedChange?: (expanded: string[]) => void
    loadingText?: string
    /** Displayed on an expanded branch whose load failed. Enter retries the load. */
    errorText?: string
    virtual?: TreeVirtual
    style?: ThemeStyle
    'data-slot'?: string
  } & (
    | ({ type?: 'single'; checkboxes?: never } & TreeSelection<string | null>)
    | ({ type: 'multiple'; checkboxes?: boolean } & TreeSelection<string[]>)
  )

const rowClass = [
  'relative box-border flex min-h-8 select-none items-center gap-1.5 rounded-[var(--_rad-tree-row-radius)] [corner-shape:var(--rad-control-corner-shape,round)] py-1 pe-2',
  'data-disabled:[&>:not([data-tree-guide])]:opacity-[var(--rad-state-disabled-opacity,0.5)] data-disabled:before:opacity-[var(--rad-state-disabled-opacity,0.5)] not-data-disabled:cursor-pointer',
  'not-data-disabled:not-data-tree-joined:hover:bg-[var(--_rad-tree-selection)] data-selected:[color:var(--rad-control-selected-foreground,var(--rad-color-foreground))]',
  // Keep the CSS highlight until the shared surface has been positioned.
  'data-selected:before:pointer-events-none data-selected:before:absolute data-selected:before:inset-0 data-selected:before:-z-10 data-selected:before:rounded-[var(--_rad-tree-row-radius)] data-selected:before:[corner-shape:inherit] data-selected:before:bg-[var(--_rad-tree-selection)]',
  'group-data-[tree-selection-ready]/tree:data-tree-joined:before:hidden',
  'group-focus-visible/tree:data-active:outline-2 group-focus-visible/tree:data-active:outline-solid group-focus-visible/tree:data-active:outline-offset-[-2px] group-focus-visible/tree:data-active:rad-focus-edge group-focus-visible/tree:forced-colors:data-active:outline-[Highlight] forced-colors:data-selected:underline'
].join(' ')

const virtualInset = 8

function adjacentSelections(
  rows: TreeNode[],
  checked: ReadonlyMap<string, boolean | 'mixed'> | null,
  selected: ReadonlySet<string>
) {
  const ranges: { first: number; last: number }[] = []
  const byValue = new Map<string, number>()
  let first = -1
  for (let index = 0; index <= rows.length; index++) {
    const node = rows[index]
    if (
      node &&
      !node.disabled &&
      (checked ? checked.get(node.value) === true : selected.has(node.value))
    ) {
      if (first < 0) first = index
      continue
    }
    if (first >= 0 && index - first > 1) {
      ranges.push({ first, last: index - 1 })
      for (let member = first; member < index; member++) byValue.set(rows[member]!.value, first)
    }
    first = -1
  }
  return { ranges, byValue }
}

function TreeGuides({ node }: { node: TreeNode }) {
  if (!node.parent) return null
  const guides = []
  for (let current: TreeNode | null = node; current?.parent; current = current.parent) {
    const direct = current === node
    const continues = current.position < current.size
    if (!direct && !continues) continue
    guides.push(
      <span
        key={current.value}
        aria-hidden="true"
        data-tree-guide=""
        className={cn(
          'pointer-events-none absolute top-0 border-s border-[var(--rad-color-border)]',
          continues ? 'bottom-0' : 'bottom-1/2',
          direct &&
            'after:absolute after:start-0 after:w-[max(0px,calc(var(--rad-tree-indent,0.875rem)-0.25rem))] after:border-b after:border-inherit',
          direct && (continues ? 'after:top-1/2' : 'after:bottom-0')
        )}
        style={{
          insetInlineStart: `calc(0.9375rem + ${current.level - 2} * var(--rad-tree-indent, 0.875rem))`
        }}
      />
    )
  }
  return guides
}

export function treeValues(value: Selection, multiple: boolean, name: string) {
  if (
    multiple
      ? !Array.isArray(value) ||
        new Set(value).size !== value.length ||
        value.some(item => typeof item !== 'string' || !item)
      : value !== null && (typeof value !== 'string' || !value)
  )
    throw new TypeError(`Tree ${name} must match its mode and contain unique, nonempty values.`)
}

export function useTreeCollection(items: readonly TreeItem[]) {
  const { loads, load } = useTreeLoading(items)
  const model = useMemo(() => buildTree(items, loads), [items, loads])
  return { model, load }
}

export function Tree(props: TreeProps) {
  const collection = useTreeCollection(props.items)
  return (
    <TreeRoot
      {...props}
      collection={collection}
    />
  )
}

/** TreeSelect shares the loaded registry so a committed item's path remains available when closed. */
export function TreeRoot(
  props: TreeProps & {
    collection: ReturnType<typeof useTreeCollection>
    onSelectionCommit?: () => void
    revealOnFocus?: boolean
  }
) {
  const {
    items: _items,
    collection: { model, load },
    onSelectionCommit,
    revealOnFocus,
    type = 'single',
    checkboxes = false,
    value,
    defaultValue,
    onValueChange: _onValueChange,
    expanded,
    defaultExpanded,
    onExpandedChange,
    loadingText = 'Loading…',
    errorText = 'Could not load. Press Enter to retry.',
    virtual,
    ref,
    className,
    onScroll,
    onKeyDown,
    onClick,
    onFocus,
    onBlur,
    ...host
  } = props
  requireAccessibleName('Tree', host)
  const [initialType] = useState(type)
  if (type !== initialType)
    throw new TypeError('Tree cannot change its selection type after mount.')
  if (checkboxes && type !== 'multiple')
    throw new TypeError('Tree checkboxes require multiple selection.')
  if (
    virtual &&
    (![virtual.height, virtual.rowHeight].every(Number.isFinite) ||
      virtual.height <= 0 ||
      virtual.rowHeight <= 0)
  )
    throw new RangeError('Tree virtual height and rowHeight must be positive finite numbers.')

  const selection = useControllableState<Selection>({
    name: 'Tree value',
    value,
    defaultValue,
    initialValue: type === 'multiple' ? [] : null,
    equal: sameSelection,
    onChange: next => {
      if (props.type === 'multiple') {
        if (Array.isArray(next)) props.onValueChange?.(next)
      } else if (!Array.isArray(next)) props.onValueChange?.(next)
    }
  })
  const expansion = useControllableState<string[]>({
    name: 'Tree expanded',
    value: expanded,
    defaultValue: defaultExpanded,
    initialValue: [],
    onChange: onExpandedChange,
    equal: sameSelection
  })
  treeValues(selection.value, type === 'multiple', 'selection')
  treeValues(expansion.value, true, 'expansion')

  const openItems = useMemo(() => new Set(expansion.value), [expansion.value])
  const rows = useMemo(() => visibleTree(model.roots, openItems), [model, openItems])
  const byRow = useMemo(() => new Map(rows.map((node, index) => [node.value, index])), [rows])
  const enabled = useMemo(() => rows.filter(node => !node.disabled), [rows])
  const selected = useMemo(() => {
    const current = selection.value
    return new Set(Array.isArray(current) ? current : current === null ? [] : [current])
  }, [selection.value])
  const checked = useMemo(
    () => (checkboxes ? branchChecks(model.roots, selected) : null),
    [checkboxes, model, selected]
  )
  const joined = useMemo(
    () => adjacentSelections(rows, checked, selected),
    [rows, checked, selected]
  )
  const [focused, setFocused] = useState<string | null>(null)
  let cursor = focused === null ? undefined : model.byValue.get(focused)
  while (cursor && (cursor.disabled || !byRow.has(cursor.value)))
    cursor = cursor.parent ?? undefined
  const active = cursor ?? enabled.find(node => selected.has(node.value)) ?? enabled[0]
  const activeIndex = active ? byRow.get(active.value)! : -1
  if (focused !== null && active?.value !== focused) setFocused(active?.value ?? null)
  const root = useRef<HTMLDivElement>(null)
  const hostRef = useComposedRefs(ref, root)
  const id = useId()
  const matcher = useLocaleMatcher()
  const search = useRef({ text: '', time: 0 })
  const [scrollTop, setScrollTop] = useState(0)
  const rowHeight = virtual?.rowHeight ?? 0
  const height = virtual?.height ?? 0
  const [measuredHeight, setMeasuredHeight] = useState<number | null>(null)

  useLayoutEffect(() => {
    const element = root.current
    if (!element || !rowHeight) return
    const update = () => setMeasuredHeight(element.clientHeight)
    const observer = new element.ownerDocument.defaultView!.ResizeObserver(update)
    observer.observe(element)
    update()
    return () => observer.disconnect()
  }, [rowHeight])

  useLayoutEffect(() => {
    const element = root.current
    if (!element || rowHeight || !joined.ranges.length) return
    const document = element.ownerDocument
    const faces = element.querySelectorAll<HTMLElement>(':scope > [data-slot="tree-selection"]')
    const update = () => {
      for (const face of faces) {
        const first = document.getElementById(face.dataset.first!)
        const last = document.getElementById(face.dataset.last!)
        if (!first || !last) return
        face.style.top = `${first.offsetTop}px`
        face.style.height = `${last.offsetTop + last.offsetHeight - first.offsetTop}px`
      }
      element.setAttribute('data-tree-selection-ready', '')
    }
    const observer = new document.defaultView!.ResizeObserver(update)
    observer.observe(element)
    for (const row of element.querySelectorAll('[role="treeitem"]')) observer.observe(row)
    update()
    return () => {
      observer.disconnect()
      element.removeAttribute('data-tree-selection-ready')
    }
  }, [joined, rowHeight])

  useEffect(() => {
    for (const node of rows) {
      if (
        !node.disabled &&
        openItems.has(node.value) &&
        (!node.load || node.load.status === 'loading')
      )
        load(node)
    }
  }, [rows, openItems, load])
  useEffect(() => {
    search.current = { text: '', time: 0 }
  }, [matcher])
  const reveal = useCallback(
    (index: number) => {
      const element = root.current
      if (!element || index < 0) return
      if (!rowHeight) {
        const row = element.querySelector('[data-active] > [data-slot="tree-row"]')
        row?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
        return
      }
      const visibleHeight = element.clientHeight
      const buffer = Math.min(virtualInset, Math.max(0, (visibleHeight - rowHeight) / 2))
      const rowTop = index * rowHeight + virtualInset
      const start = rowTop - buffer
      const end = rowTop + rowHeight + buffer
      if (start < element.scrollTop || rowHeight > visibleHeight) element.scrollTop = start
      else if (end > element.scrollTop + visibleHeight) element.scrollTop = end - visibleHeight
      setScrollTop(element.scrollTop)
    },
    [rowHeight]
  )
  useEffect(() => {
    const element = root.current
    if (element && element.ownerDocument.activeElement === element) reveal(activeIndex)
  }, [activeIndex, reveal, measuredHeight])

  function toggle(node: TreeNode) {
    if (node.branch) {
      expansion.request(values =>
        values.includes(node.value)
          ? values.filter(value => value !== node.value)
          : [...values, node.value]
      )
    }
  }

  function select(node: TreeNode) {
    if (checked) {
      const leaves = selectableLeaves(node)
      if (!leaves.length) return
      selection.request(values => {
        const next = new Set(Array.isArray(values) ? values : [])
        const complete = leaves.every(value => next.has(value))
        for (const value of leaves) {
          if (complete) next.delete(value)
          else next.add(value)
        }
        return [...next]
      })
    } else {
      selection.request(current =>
        nextSelection(current, node.value, type === 'single' || !selected.has(node.value))
      )
    }
    onSelectionCommit?.()
  }

  function activate(node: TreeNode, source: 'enter' | 'click') {
    if (node.load?.status === 'error' && expansion.read().includes(node.value)) load(node)
    else if (source === 'enter' && node.branch) toggle(node)
    else select(node)
  }

  function navigate(event: KeyboardEvent<HTMLDivElement>) {
    if (
      !active ||
      event.target !== event.currentTarget ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey ||
      event.nativeEvent.isComposing
    )
      return
    const view = event.currentTarget.ownerDocument.defaultView!
    const rtl = view.getComputedStyle(event.currentTarget).direction === 'rtl'
    const index = enabled.indexOf(active)
    let destination: TreeNode | undefined
    switch (event.key) {
      case 'ArrowDown':
        destination = enabled[index + 1]
        break
      case 'ArrowUp':
        destination = enabled[index - 1]
        break
      case 'Home':
        destination = enabled[0]
        break
      case 'End':
        destination = enabled.at(-1)
        break
      case rtl ? 'ArrowLeft' : 'ArrowRight':
        if (openItems.has(active.value))
          destination = active.children.find(child => !child.disabled)
        else toggle(active)
        break
      case rtl ? 'ArrowRight' : 'ArrowLeft':
        if (active.branch && openItems.has(active.value)) toggle(active)
        else destination = active.parent ?? undefined
        break
      case 'Enter':
        activate(active, 'enter')
        break
      case ' ':
        select(active)
        break
      default: {
        if (!matcher.isSingleKey(event.key)) return
        const now = view.performance.now()
        search.current.text =
          (now - search.current.time > 700 ? '' : search.current.text) + event.key
        search.current.time = now
        const match = matchSelectText(enabled, search.current.text, active.value, matcher)
        destination = match === undefined ? undefined : model.byValue.get(match)
      }
    }
    event.preventDefault()
    if (destination) setFocused(destination.value)
  }

  // Keep the active descendant mounted while the viewport is scrolled independently of focus.
  const start = virtual ? Math.max(0, Math.floor((scrollTop - virtualInset) / rowHeight) - 3) : 0
  const end = virtual
    ? Math.min(
        rows.length,
        Math.ceil(Math.max(0, scrollTop + (measuredHeight ?? height) - virtualInset) / rowHeight) +
          3
      )
    : rows.length
  const windowed = rows.slice(start, end)
  if (virtual && active && activeIndex < start) windowed.unshift(active)
  if (virtual && active && activeIndex >= end) windowed.push(active)

  function itemId(node: TreeNode) {
    const suffix = Array.from(node.value, character => character.codePointAt(0)!.toString(36))
    return `${id}-${suffix.join('-')}`
  }

  const surfaces = joined.ranges.flatMap(({ first, last }) => {
    const from = virtual ? Math.max(first, start) : first
    const to = virtual ? Math.min(last, end - 1) : last
    if (from > to) return []
    const surfaceId = itemId(rows[first]!) + '-selection'
    return (
      <span
        key={surfaceId}
        id={surfaceId}
        aria-hidden="true"
        data-slot="tree-selection"
        data-first={virtual ? undefined : itemId(rows[first]!)}
        data-last={virtual ? undefined : itemId(rows[last]!)}
        className={cn(
          'pointer-events-none absolute inset-x-0 rounded-[var(--_rad-tree-row-radius)] [corner-shape:var(--rad-control-corner-shape,round)] bg-[var(--_rad-tree-selection)]',
          virtual && 'inset-x-2',
          from > first && 'rounded-t-none',
          to < last && 'rounded-b-none'
        )}
        style={
          virtual
            ? { top: virtualInset + from * rowHeight, height: (to - from + 1) * rowHeight }
            : undefined
        }
      />
    )
  })

  function isSelected(node: TreeNode | undefined) {
    if (!node) return false
    return checked ? checked.get(node.value) === true : selected.has(node.value)
  }

  function renderRow(node: TreeNode): ReactElement {
    const index = byRow.get(node.value)!
    const rowId = itemId(node)
    const groupId = rowId + '-children'
    const open = openItems.has(node.value)
    const hasGroup = !virtual && open && node.children.length > 0
    const check = checked?.get(node.value)
    const chosen = isSelected(node)
    const groupStart = joined.byValue.get(node.value)
    const shared = groupStart === undefined ? undefined : itemId(rows[groupStart]!) + '-selection'
    const status =
      open && node.load?.status === 'loading'
        ? loadingText
        : open && node.load?.status === 'error'
          ? errorText
          : undefined
    return (
      <Fragment key={node.value}>
        {/* oxlint-disable-next-line jsx-a11y/no-noninteractive-element-to-interactive-role -- Tree owns focus via aria-activedescendant. */}
        <div
          role="treeitem"
          id={rowId}
          aria-labelledby={joinIds(rowId + '-label', status ? rowId + '-status' : undefined)}
          aria-owns={hasGroup ? groupId : undefined}
          aria-level={node.level}
          aria-posinset={node.position}
          aria-setsize={node.size}
          aria-expanded={node.branch ? open : undefined}
          aria-busy={open && node.load?.status === 'loading' ? true : undefined}
          aria-disabled={node.disabled || undefined}
          aria-selected={checked || node.disabled ? undefined : chosen}
          aria-checked={check}
          data-slot="tree-item"
          data-value={node.value}
          data-tree-selection={shared}
          data-active={node === active ? '' : undefined}
          className={cn(
            'isolate hover:z-10 group-focus-visible/tree:data-active:z-10',
            virtual ? 'absolute inset-x-2' : 'relative'
          )}
          style={virtual ? { top: virtualInset + index * rowHeight, height: rowHeight } : undefined}
        >
          <div
            data-slot="tree-row"
            data-active={node === active ? '' : undefined}
            data-disabled={node.disabled ? '' : undefined}
            data-selected={chosen ? '' : undefined}
            data-tree-joined={shared ? '' : undefined}
            className={cn(
              rowClass,
              shared &&
                joined.byValue.get(rows[index - 1]?.value ?? '') === groupStart &&
                'data-selected:before:rounded-t-none',
              shared &&
                joined.byValue.get(rows[index + 1]?.value ?? '') === groupStart &&
                'data-selected:before:rounded-b-none',
              virtual && 'h-full min-h-0 overflow-hidden py-0'
            )}
            style={{
              paddingInlineStart: `calc(0.5rem + ${node.level - 1} * var(--rad-tree-indent, 0.875rem))`
            }}
          >
            <TreeGuides node={node} />
            <span
              aria-hidden="true"
              data-slot={node.branch ? 'tree-disclosure' : undefined}
              className="grid min-h-6 w-3.5 shrink-0 place-items-center"
            >
              {node.branch && (
                <StandardIcon
                  name={open ? 'chevronDown' : 'chevronRight'}
                  className={cn('size-3', !open && 'rtl:rotate-180')}
                  fallback={
                    <FontAwesomeChevronDown
                      className={cn('size-3', !open && '-rotate-90 rtl:rotate-90')}
                    />
                  }
                />
              )}
            </span>
            {check !== undefined ? (
              <span
                aria-hidden="true"
                data-slot="tree-checkbox"
                className="inline-grid shrink-0"
              >
                <span
                  inert
                  className="pointer-events-none contents"
                >
                  <CheckboxControl
                    controlSize="small"
                    tabIndex={-1}
                    checked={check === true}
                    indeterminate={check === 'mixed'}
                    readOnly
                  />
                </span>
              </span>
            ) : checkboxes ? (
              <span
                aria-hidden="true"
                className="size-[var(--rad-checkbox-size,var(--rad-control-small-indicator-size,1rem))] shrink-0"
              />
            ) : null}
            {node.item.icon && (
              <span
                aria-hidden="true"
                className="shrink-0"
              >
                {node.item.icon}
              </span>
            )}
            <span
              id={rowId + '-label'}
              className={cn('min-w-0', virtual && 'truncate')}
            >
              {node.item.label}
            </span>
            <output
              id={rowId + '-status'}
              className="ms-auto min-w-0 truncate text-xs [color:var(--rad-color-muted-foreground)]"
            >
              {status}
            </output>
          </div>
        </div>
        {hasGroup && (
          <div
            role="group"
            id={groupId}
          >
            {node.children.map(renderRow)}
          </div>
        )}
      </Fragment>
    )
  }

  return (
    <div
      {...host}
      ref={hostRef}
      role="tree"
      tabIndex={0}
      contentEditable={undefined}
      dangerouslySetInnerHTML={undefined}
      aria-multiselectable={type === 'multiple' || undefined}
      aria-activedescendant={active ? itemId(active) : undefined}
      data-slot={joinIds('tree', host['data-slot'])}
      data-tree-selection-ready={virtual ? '' : undefined}
      className={cn(
        'group/tree relative min-w-0 [--_rad-tree-row-radius:min(var(--rad-control-radius,0.5rem),0.5rem)] [--_rad-tree-selection:var(--rad-control-selected-background,var(--rad-color-neutral))] [color:var(--rad-color-foreground)] font-[family-name:var(--rad-typography-roles-ui-body-family,system-ui,sans-serif)] text-sm',
        active ? 'focus-visible:outline-none' : focusRingClass,
        !virtual && 'rounded-[var(--_rad-tree-row-radius)]',
        virtual && scrollbarClass,
        virtual && 'w-72 max-w-full overflow-y-auto overscroll-contain',
        className
      )}
      style={{ ...(virtual && { height }), ...host.style }}
      onScroll={event => {
        onScroll?.(event)
        if (virtual) setScrollTop(event.currentTarget.scrollTop)
      }}
      onFocus={event => {
        onFocus?.(event)
        if (
          event.target === event.currentTarget &&
          (revealOnFocus || event.currentTarget.matches(':focus-visible'))
        )
          reveal(activeIndex)
      }}
      onBlur={event => {
        onBlur?.(event)
        search.current = { text: '', time: 0 }
      }}
      onKeyDown={event => composeAction(onKeyDown, navigate)(event)}
      onClick={composeAction(onClick, event => {
        const target = event.target as Element
        const row = target.closest('[data-slot="tree-row"]')
        const item = row?.closest<HTMLElement>('[data-slot~="tree-item"]')
        if (!item || item.closest('[role="tree"]') !== event.currentTarget) return
        const node = model.byValue.get(item.dataset.value ?? '')
        if (!node || node.disabled) return
        event.currentTarget.focus({ preventScroll: true })
        setFocused(node.value)
        if (target.closest('[data-slot~="tree-disclosure"]')) toggle(node)
        else activate(node, 'click')
      })}
    >
      {virtual ? (
        <div
          role="none"
          className="relative"
          style={{ height: rows.length * rowHeight + 2 * virtualInset }}
        >
          {surfaces}
          {windowed.map(renderRow)}
        </div>
      ) : (
        <>
          {surfaces}
          {model.roots.map(renderRow)}
        </>
      )}
    </div>
  )
}
