'use client'

import { Fragment, useEffect, useId, useRef, type ReactNode } from 'react'
import { ResolvedBinding, type NodeAction } from '@a2ui/web_core/resolution'
import type { ControlSize, Spacing } from '../presentation.js'
import {
  Combobox,
  ComboboxContent,
  ComboboxControl,
  ComboboxInput,
  ComboboxPortal,
  ComboboxTags,
  ComboboxTrigger
} from '../components/Combobox/Combobox.js'
import { Field } from '../components/Field/Field.js'
import { Radio, RadioGroup } from '../components/RadioGroup/RadioGroup.js'
import {
  Select,
  SelectContent,
  SelectIcon,
  SelectPortal,
  SelectTrigger,
  SelectValue
} from '../components/Select/Select.js'
import {
  Stage,
  StageActions,
  StageBody,
  StageDescription,
  StageFooter,
  StageHeader,
  StageTitle
} from '../components/Stage/Stage.js'
import { SortableList, SortableListItem } from '../components/SortableList/SortableList.js'
import { arrangeOrder } from '../internal/sortable.js'
import { setOwnEntry } from '../internal/record.js'
import {
  DragAndDrop,
  DragAndDropContainer,
  DragAndDropItem,
  type DragAndDropMove,
  type DragAndDropValue
} from '../components/DragAndDrop/DragAndDrop.js'
import { arrangeContainers } from '../internal/dragAndDrop.js'
import { Switch } from '../components/Switch/Switch.js'
import { Textarea } from '../components/Textarea/Textarea.js'
import { radiantCatalog } from '../catalog/index.js'
import {
  A2UI_EXTENSION_OVERRIDE_NAMES,
  a2uiExtensionInstructions,
  generateA2uiCatalogs,
  RADIANT_A2UI_EXTENSION_CATALOG_ID,
  type A2uiJsonSchema
} from './catalogGenerator.js'
import {
  createA2uiRegistryEntry,
  createOverridingA2uiRegistry,
  type A2uiAdapterContext
} from './registry.js'
import { isA2uiChildNode, writeA2uiBinding } from './adapterValues.js'
import type { A2uiAccessibilityRule } from './accessibilityRules.js'
import { controlLabelRule } from './accessibilityRules.js'
import {
  flexEntry,
  radiantA2uiRegistry,
  readValidationError,
  resolveControlLabel,
  SR_ONLY_LABEL_PARTS,
  unwrapBoolean,
  unwrapDisplayText,
  unwrapString
} from './entries.js'
import { a2uiExtensionFunctions } from './extensionFunctions.js'
import { feedbackEntries } from './feedbackEntries.js'
import { layoutIntentEntries } from './layoutIntentEntries.js'
import { annotatedTextEntries } from './annotatedTextEntries.js'
import { matrixEntry } from './matrixEntry.js'
import { regionStageEntries } from './regionStageEntries.js'
import { useA2uiLabels, type A2uiDragDropText, type A2uiSortableText } from './surfaceContext.js'
import { relationGraphEntries } from './relationGraphEntries.js'

const extensionCatalog = generateA2uiCatalogs(radiantCatalog).extension

function extensionSchema(name: string): A2uiJsonSchema {
  const schema = extensionCatalog.components[name]
  if (!schema || typeof schema.description !== 'string') {
    throw new TypeError(`A2UI extension catalog generator did not emit "${name}".`)
  }
  return schema
}

type Props = Readonly<Record<string, unknown>>

const CONTROL_SIZES: readonly string[] = ['small', 'medium', 'large']
const readControlSize = (props: Props): ControlSize =>
  typeof props.controlSize === 'string' && CONTROL_SIZES.includes(props.controlSize)
    ? (props.controlSize as ControlSize)
    : 'medium'

type ExtensionOption = {
  readonly value: string
  readonly label: string
  readonly description?: string
  readonly disabled?: boolean
}

/** Options from a literal list or a bound data-model list; malformed or repeated values drop. */
function readOptions(value: unknown): ExtensionOption[] {
  const raw = value instanceof ResolvedBinding ? value.value : value
  if (!Array.isArray(raw)) return []
  const seen = new Set<string>()
  const options: ExtensionOption[] = []
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue
    const record = item as Record<string, unknown>
    const optionValue = unwrapDisplayText(record.value)
    if (!optionValue || seen.has(optionValue)) continue
    seen.add(optionValue)
    const description = unwrapString(record.description)?.trim()
    options.push({
      value: optionValue,
      label: unwrapDisplayText(record.label).trim() || optionValue,
      ...(description ? { description } : {}),
      ...(record.disabled === true ? { disabled: true } : {})
    })
  }
  return options
}

/** Shared Field props: label, helper text, first failing check, required and disabled. */
function fieldProps(props: Props, componentId: string) {
  const label = resolveControlLabel(props, componentId)
  return {
    label: label.text,
    description: unwrapString(props.description)?.trim() || undefined,
    error: readValidationError(props),
    required: unwrapBoolean(props.required) === true,
    disabled: unwrapBoolean(props.disabled) === true,
    parts: label.srOnly ? SR_ONLY_LABEL_PARTS : undefined
  }
}

const labelRule = controlLabelRule({ fixFrom: ['accessibility.label', 'placeholder'] })

function A2uiSelect({
  items,
  current,
  placeholder,
  controlSize,
  onSelect,
  onStale
}: {
  items: readonly ExtensionOption[]
  current: string | undefined
  placeholder?: string
  controlSize: ControlSize
  onSelect: (next: string) => void
  onStale: (value: string) => void
}) {
  const known = items.some(item => item.value === current)
  const stale = Boolean(current) && items.length > 0 && !known
  useEffect(() => {
    if (stale) onStale(current!)
    // Report once per stored value, not on every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stale, current])
  return (
    <Select
      items={items}
      value={known ? current! : null}
      controlSize={controlSize}
      onValueChange={next => onSelect(next ?? '')}
    >
      <SelectTrigger>
        <SelectValue placeholder={placeholder} />
        <SelectIcon />
      </SelectTrigger>
      <SelectPortal>
        <SelectContent />
      </SelectPortal>
    </Select>
  )
}

const selectEntry = createA2uiRegistryEntry({
  name: 'Select',
  accessibility: [labelRule],
  component: [Field, Select],
  schema: extensionSchema('Select'),
  description: extensionSchema('Select').description as string,
  adapter(props, context) {
    const nodeId = context.node.componentId
    return (
      <Field {...fieldProps(props, nodeId)}>
        <A2uiSelect
          items={readOptions(props.items)}
          current={unwrapString(props.value)}
          placeholder={unwrapString(props.placeholder)}
          controlSize={readControlSize(props)}
          onSelect={next => writeA2uiBinding(props.value, next)}
          onStale={value =>
            context.reportDiagnostic?.({
              kind: 'fallback',
              code: 'UNKNOWN_VALUE',
              nodeId,
              component: 'Select',
              prop: 'value',
              received: value,
              used: null,
              reason: 'The bound value is not among the items; nothing is shown as selected.'
            })
          }
        />
      </Field>
    )
  }
})

const SEARCH_DELAY_MS = 250

function A2uiCombobox({
  items,
  selected,
  multiple,
  placeholder,
  controlSize,
  query,
  loading,
  hostFiltered,
  search,
  onQuery,
  onSelect
}: {
  items: readonly ExtensionOption[]
  selected: readonly string[]
  multiple: boolean
  placeholder?: string
  controlSize: ControlSize
  /** The bound query, or undefined when the query is not bound. */
  query: string | undefined
  loading: boolean
  hostFiltered: boolean
  search: (() => void) | undefined
  onQuery: (next: string) => void
  onSelect: (next: readonly string[]) => void
}) {
  const latestSearch = useRef(search)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  useEffect(() => {
    latestSearch.current = search
  })
  useEffect(() => () => clearTimeout(timer.current), [])
  const handleQuery = (next: string) => {
    onQuery(next)
    clearTimeout(timer.current)
    if (latestSearch.current) {
      timer.current = setTimeout(() => latestSearch.current?.(), SEARCH_DELAY_MS)
    }
  }
  // Hosts keep selected items in their results; a missing one shows its value.
  const selectedItems = selected.map(
    v => items.find(item => item.value === v) ?? { value: v, label: v }
  )
  // Host results arrive filtered; a bound query makes the input controlled.
  const queryOwner: object = query === undefined ? {} : { query }
  const shared = {
    items,
    controlSize,
    loading,
    onQueryChange: handleQuery,
    ...(hostFiltered ? { filter: null } : {}),
    ...queryOwner
  }
  const input = <ComboboxInput placeholder={placeholder} />
  const popup = (
    <ComboboxPortal>
      <ComboboxContent />
    </ComboboxPortal>
  )
  if (multiple) {
    return (
      <Combobox
        type="multiple"
        {...shared}
        value={[...selected]}
        selectedItems={selectedItems}
        onValueChange={onSelect}
      >
        <ComboboxControl>
          <ComboboxTags />
          {input}
          <ComboboxTrigger />
        </ComboboxControl>
        {popup}
      </Combobox>
    )
  }
  return (
    <Combobox
      {...shared}
      value={selected[0] ?? null}
      selectedItem={selectedItems[0]}
      onValueChange={next => onSelect(next === null ? [] : [next])}
    >
      <div className="relative w-full min-w-0">
        {input}
        <ComboboxTrigger className="absolute inset-y-0 end-0 w-12" />
      </div>
      {popup}
    </Combobox>
  )
}

const comboboxEntry = createA2uiRegistryEntry({
  name: 'Combobox',
  accessibility: [labelRule],
  component: [Field, Combobox],
  schema: extensionSchema('Combobox'),
  description: extensionSchema('Combobox').description as string,
  adapter(props, context) {
    const raw = props.value instanceof ResolvedBinding ? props.value.value : props.value
    // A single selection bound to a string path keeps writing a string.
    const writesString = typeof raw === 'string'
    const selected = writesString
      ? raw
        ? [raw]
        : []
      : Array.isArray(raw)
        ? raw.filter((v): v is string => typeof v === 'string')
        : []
    const multiple = props.selection === 'multiple'
    const queryBound = props.query instanceof ResolvedBinding
    const search =
      typeof props.search === 'function' ? () => void (props.search as NodeAction)() : undefined
    return (
      <Field {...fieldProps(props, context.node.componentId)}>
        <A2uiCombobox
          items={readOptions(props.items)}
          selected={multiple ? selected : selected.slice(0, 1)}
          multiple={multiple}
          placeholder={unwrapString(props.placeholder)}
          controlSize={readControlSize(props)}
          query={queryBound ? (unwrapString(props.query) ?? '') : undefined}
          loading={unwrapBoolean(props.loading) === true}
          hostFiltered={queryBound || search !== undefined}
          search={search}
          onQuery={next => writeA2uiBinding(props.query, next)}
          onSelect={next =>
            writeA2uiBinding(props.value, writesString && !multiple ? (next[0] ?? '') : [...next])
          }
        />
      </Field>
    )
  }
})

const radioGroupEntry = createA2uiRegistryEntry({
  name: 'RadioGroup',
  accessibility: [labelRule],
  component: [RadioGroup, Radio],
  schema: extensionSchema('RadioGroup'),
  description: extensionSchema('RadioGroup').description as string,
  adapter(props, context) {
    const options = readOptions(props.options)
    const current = unwrapString(props.value)
    return (
      <RadioGroup
        {...fieldProps(props, context.node.componentId)}
        controlSize={readControlSize(props)}
        value={options.some(o => o.value === current) ? current! : null}
        onValueChange={next => writeA2uiBinding(props.value, next)}
      >
        {options.map(option => (
          <Radio
            key={option.value}
            value={option.value}
            label={option.label}
            description={option.description}
            disabled={option.disabled}
          />
        ))}
      </RadioGroup>
    )
  }
})

const switchEntry = createA2uiRegistryEntry({
  name: 'Switch',
  accessibility: [controlLabelRule({ fixFrom: ['accessibility.label'] })],
  component: [Field, Switch],
  schema: extensionSchema('Switch'),
  description: extensionSchema('Switch').description as string,
  adapter(props, context) {
    return (
      <Field {...fieldProps(props, context.node.componentId)}>
        <Switch
          checked={unwrapBoolean(props.checked) ?? false}
          controlSize={readControlSize(props)}
          onChange={event => writeA2uiBinding(props.checked, event.currentTarget.checked)}
        />
      </Field>
    )
  }
})

const textareaEntry = createA2uiRegistryEntry({
  name: 'Textarea',
  accessibility: [labelRule],
  component: [Field, Textarea],
  schema: extensionSchema('Textarea'),
  description: extensionSchema('Textarea').description as string,
  adapter(props, context) {
    const rows = typeof props.rows === 'number' && Number.isFinite(props.rows) ? props.rows : 4
    return (
      <Field {...fieldProps(props, context.node.componentId)}>
        <Textarea
          value={unwrapString(props.value) ?? ''}
          rows={Math.min(20, Math.max(2, Math.round(rows)))}
          placeholder={unwrapString(props.placeholder)}
          controlSize={readControlSize(props)}
          onChange={event => writeA2uiBinding(props.value, event.currentTarget.value)}
        />
      </Field>
    )
  }
})

/** A template's `{item}`, `{position}` (from 1) and `{count}`, or the host's own function. */
function sortableText(label: A2uiSortableText | undefined) {
  if (typeof label === 'function') return label
  if (typeof label !== 'string' || !label.trim()) return undefined
  // One pass, so an item named like a placeholder stays as written.
  return (item: string, index: number, count: number) =>
    label.replace(/\{(item|position|count)\}/g, (_match, key: string) =>
      key === 'item' ? item : String(key === 'position' ? index + 1 : count)
    )
}

/** SortableList with the host's announcements; without them the items show in order. */
function A2uiSortableList({
  items,
  value,
  controlSize,
  onReorder,
  nodeId,
  report
}: {
  items: readonly ExtensionOption[]
  value: readonly string[]
  controlSize: ControlSize
  onReorder: (next: string[]) => void
  nodeId: string
  report: A2uiAdapterContext['reportDiagnostic']
}) {
  const labels = useA2uiLabels()
  const instructionsText = labels.sortableInstructions?.trim()
  const pickUpText = sortableText(labels.sortablePickUp)
  const moveText = sortableText(labels.sortableMove)
  const dropText = sortableText(labels.sortableDrop)
  const cancelText = sortableText(labels.sortableCancel)
  const handle = labels.sortableHandle
  const handleText = typeof handle === 'function' ? handle : sortableText(handle)
  const handleLabel = handleText ? (item: string) => handleText(item, 0, 0) : undefined
  const labelled = Boolean(instructionsText && pickUpText && moveText && dropText && cancelText)
  useEffect(() => {
    if (labelled) return
    report?.({
      kind: 'defaulted',
      nodeId,
      component: 'SortableList',
      prop: 'items',
      received: null,
      used: 'static order',
      reason:
        'A2uiSurface labels lack a sortable instruction or announcement; items are shown without reordering.'
    })
  }, [labelled, nodeId, report])
  // Repeated or unknown values drop, and items missing from the value follow in item order.
  const order = arrangeOrder(
    value,
    items.map(item => item.value)
  )
  const sorted = order.map(item => items.find(option => option.value === item)!)
  if (!instructionsText || !pickUpText || !moveText || !dropText || !cancelText)
    return (
      <ol
        data-slot="a2ui-sortable-list"
        className="m-0 grid min-w-0 gap-[var(--rad-spacing-tight,0.5rem)] ps-[1.5rem]"
      >
        {sorted.map(item => (
          <li
            key={item.value}
            className="min-w-0 break-words"
          >
            {item.label}
          </li>
        ))}
      </ol>
    )
  return (
    <SortableList
      data-slot="a2ui-sortable-list"
      value={order}
      onValueChange={onReorder}
      controlSize={controlSize}
      instructionsText={instructionsText}
      pickUpText={pickUpText}
      moveText={moveText}
      dropText={dropText}
      cancelText={cancelText}
      handleLabel={handleLabel}
    >
      {items.map(item => (
        <SortableListItem
          key={item.value}
          value={item.value}
        >
          {item.label}
        </SortableListItem>
      ))}
    </SortableList>
  )
}

const sortableListEntry = createA2uiRegistryEntry({
  name: 'SortableList',
  accessibility: [controlLabelRule({ fixFrom: ['accessibility.label'] })],
  component: [Field, SortableList, SortableListItem],
  schema: extensionSchema('SortableList'),
  description: extensionSchema('SortableList').description as string,
  adapter(props, context) {
    const raw = props.value instanceof ResolvedBinding ? props.value.value : props.value
    return (
      <Field
        {...fieldProps(props, context.node.componentId)}
        layout="group"
      >
        <A2uiSortableList
          items={readOptions(props.items)}
          value={Array.isArray(raw) ? raw.filter((v): v is string => typeof v === 'string') : []}
          controlSize={readControlSize(props)}
          onReorder={next => writeA2uiBinding(props.value, next)}
          nodeId={context.node.componentId}
          report={context.reportDiagnostic}
        />
      </Field>
    )
  }
})

/** Requires a Stage to have a non-empty `title` that names its widget. */
const stageTitleRule: A2uiAccessibilityRule = {
  id: 'stage-title',
  check(component) {
    const title = component.title
    if (typeof title === 'string' && title.trim()) return
    return {
      prop: 'title',
      message: `Stage "${String(component.id)}" has no title to name its widget.`
    }
  }
}

const STAGE_PADDING: readonly string[] = ['tight', 'normal', 'airy']

/** A Stage named by its title as a group, so its actions and footer belong to that widget. */
function A2uiStage({
  title,
  description,
  padding,
  aspectRatio,
  actions,
  body,
  footer
}: {
  title: string
  description: string | undefined
  padding: Spacing | undefined
  aspectRatio: number | undefined
  actions: ReactNode
  body: ReactNode
  footer: ReactNode
}) {
  const titleId = useId()
  return (
    <Stage
      data-slot="a2ui-stage"
      // A fieldset would add form semantics; the group only names the widget.
      // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role
      role="group"
      aria-labelledby={title ? titleId : undefined}
      padding={padding}
    >
      {title || description || actions ? (
        <StageHeader>
          {title ? <StageTitle id={titleId}>{title}</StageTitle> : null}
          {description ? <StageDescription>{description}</StageDescription> : null}
          {actions ? <StageActions>{actions}</StageActions> : null}
        </StageHeader>
      ) : null}
      <StageBody aspectRatio={aspectRatio}>{body}</StageBody>
      {footer ? <StageFooter>{footer}</StageFooter> : null}
    </Stage>
  )
}

const stageEntry = createA2uiRegistryEntry({
  name: 'Stage',
  accessibility: [stageTitleRule],
  component: [Stage, StageBody],
  schema: extensionSchema('Stage'),
  description: extensionSchema('Stage').description as string,
  adapter(props, context) {
    const ratio = props.aspectRatio
    const render = (value: unknown) => {
      const children = Array.isArray(value) ? value.filter(isA2uiChildNode) : []
      return children.length
        ? children.map(child => <Fragment key={child.id}>{context.renderNode(child)}</Fragment>)
        : null
    }
    return (
      <A2uiStage
        title={unwrapDisplayText(props.title).trim()}
        description={unwrapString(props.description)?.trim() || undefined}
        padding={
          typeof props.padding === 'string' && STAGE_PADDING.includes(props.padding)
            ? (props.padding as Spacing)
            : undefined
        }
        aspectRatio={
          typeof ratio === 'number' && Number.isFinite(ratio) && ratio > 0 ? ratio : undefined
        }
        actions={render(props.actions)}
        body={isA2uiChildNode(props.child) ? context.renderNode(props.child) : null}
        footer={render(props.footer)}
      />
    )
  }
})

/** A template's `{item}`, `{from}`, `{to}`, `{position}` (from 1) and `{count}`, or a function. */
function dragDropText(label: A2uiDragDropText | undefined) {
  if (typeof label === 'function') return label
  if (typeof label !== 'string' || !label.trim()) return undefined
  // One pass, so a name written like a placeholder stays as written.
  return (move: DragAndDropMove) =>
    label.replace(/\{(item|from|to|position|count)\}/g, (_match, key: string) =>
      key === 'position'
        ? String(move.index + 1)
        : key === 'count'
          ? String(move.count)
          : move[key as 'item' | 'from' | 'to']
    )
}

type DragDropContainer = ExtensionOption & { readonly capacity?: number }

/** Containers like options, keeping a whole, non-negative `capacity`. */
function readContainers(value: unknown): DragDropContainer[] {
  const raw = value instanceof ResolvedBinding ? value.value : value
  const capacities = new Map<string, number>()
  if (Array.isArray(raw))
    for (const item of raw) {
      const record = item as Record<string, unknown> | null
      const capacity = record?.capacity
      if (
        typeof capacity === 'number' &&
        Number.isInteger(capacity) &&
        capacity >= 0 &&
        typeof record?.value === 'string' &&
        !capacities.has(record.value)
      )
        capacities.set(record.value, capacity)
    }
  return readOptions(value).map(option =>
    capacities.has(option.value) ? { ...option, capacity: capacities.get(option.value)! } : option
  )
}

/** Item values by container from the bound value; anything else reads as empty. */
function readPlacement(value: unknown): DragAndDropValue {
  const raw = value instanceof ResolvedBinding ? value.value : value
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {}
  const placement: DragAndDropValue = {}
  for (const [key, items] of Object.entries(raw))
    if (Array.isArray(items))
      setOwnEntry(
        placement,
        key,
        items.filter((item): item is string => typeof item === 'string')
      )
  return placement
}

/** DragAndDrop with the host's announcements; without them the containers show their items. */
function A2uiDragAndDrop({
  containers,
  items,
  value,
  controlSize,
  onMove,
  nodeId,
  report
}: {
  containers: readonly DragDropContainer[]
  items: readonly ExtensionOption[]
  value: DragAndDropValue
  controlSize: ControlSize
  onMove: (next: DragAndDropValue) => void
  nodeId: string
  report: A2uiAdapterContext['reportDiagnostic']
}) {
  const labels = useA2uiLabels()
  const instructionsText = labels.dragDropInstructions?.trim()
  const pickUpText = dragDropText(labels.dragDropPickUp)
  const moveText = dragDropText(labels.dragDropMove)
  const dropText = dragDropText(labels.dragDropDrop)
  const cancelText = dragDropText(labels.dragDropCancel)
  const fullText = dragDropText(labels.dragDropFull)
  const handle = labels.dragDropHandle
  const handleText =
    typeof handle === 'function' ? handle : typeof handle === 'string' ? handle.trim() : ''
  const handleLabel = handleText
    ? (item: string) =>
        typeof handleText === 'function'
          ? handleText(item)
          : handleText.replace(/\{item\}/g, () => item)
    : undefined
  const capped = containers.some(container => container.capacity !== undefined)
  const labelled = Boolean(
    instructionsText && pickUpText && moveText && dropText && cancelText && (fullText || !capped)
  )
  useEffect(() => {
    if (labelled) return
    report?.({
      kind: 'defaulted',
      nodeId,
      component: 'DragAndDrop',
      prop: 'items',
      received: null,
      used: 'static containers',
      reason:
        'A2uiSurface labels lack a drag-and-drop instruction or announcement; items are shown without moving.'
    })
  }, [labelled, nodeId, report])
  if (!containers.length) return null
  if (!labelled) {
    const placement = arrangeContainers(
      value,
      containers.map(container => container.value),
      items.map(item => item.value)
    )
    return (
      <div
        data-slot="a2ui-drag-and-drop"
        className="grid min-w-0 gap-[var(--rad-spacing-normal,1rem)]"
      >
        {containers.map(container => (
          <div
            key={container.value}
            data-slot="a2ui-drag-and-drop-container"
            className="grid min-w-0 gap-[var(--rad-spacing-tight,0.5rem)]"
          >
            <div className="min-w-0 break-words font-[number:var(--rad-typography-roles-ui-label-weight,600)]">
              {container.label}
            </div>
            <ul className="m-0 grid min-w-0 gap-[var(--rad-spacing-tight,0.5rem)] ps-[1.5rem]">
              {placement[container.value]!.map(item => (
                <li
                  key={item}
                  className="min-w-0 break-words"
                >
                  {items.find(option => option.value === item)!.label}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    )
  }
  return (
    <DragAndDrop
      data-slot="a2ui-drag-and-drop"
      value={value}
      onValueChange={onMove}
      controlSize={controlSize}
      instructionsText={instructionsText!}
      pickUpText={pickUpText!}
      moveText={moveText!}
      dropText={dropText!}
      cancelText={cancelText!}
      fullText={fullText}
      handleLabel={handleLabel}
    >
      {containers.map(container => (
        <DragAndDropContainer
          key={container.value}
          value={container.value}
          label={container.label}
          capacity={container.capacity}
        />
      ))}
      {items.map(item => (
        <DragAndDropItem
          key={item.value}
          value={item.value}
        >
          {item.label}
        </DragAndDropItem>
      ))}
    </DragAndDrop>
  )
}

const dragAndDropEntry = createA2uiRegistryEntry({
  name: 'DragAndDrop',
  accessibility: [controlLabelRule({ fixFrom: ['accessibility.label'] })],
  component: [Field, DragAndDrop, DragAndDropContainer, DragAndDropItem],
  schema: extensionSchema('DragAndDrop'),
  description: extensionSchema('DragAndDrop').description as string,
  adapter(props, context) {
    return (
      <Field
        {...fieldProps(props, context.node.componentId)}
        layout="group"
      >
        <A2uiDragAndDrop
          containers={readContainers(props.containers)}
          items={readOptions(props.items)}
          value={readPlacement(props.value)}
          controlSize={readControlSize(props)}
          onMove={next => writeA2uiBinding(props.value, next)}
          nodeId={context.node.componentId}
          report={context.reportDiagnostic}
        />
      </Field>
    )
  }
})

const extensionEntries = [
  flexEntry('Row', 'horizontal', extensionSchema('Row')),
  selectEntry,
  comboboxEntry,
  radioGroupEntry,
  switchEntry,
  textareaEntry,
  sortableListEntry,
  dragAndDropEntry,
  stageEntry,
  ...feedbackEntries,
  ...layoutIntentEntries,
  ...annotatedTextEntries,
  matrixEntry,
  ...regionStageEntries,
  ...relationGraphEntries
]

/**
 * Radiant's A2UI extension registry: the basic catalog, with a Row that can wrap, plus Radiant
 * form controls, feedback and data display.
 * Surfaces may name either catalog. Generated catalog JSON (`src/a2ui/extension-catalog.json`).
 */
export const radiantA2uiExtensionRegistry = createOverridingA2uiRegistry(
  {
    catalogId: RADIANT_A2UI_EXTENSION_CATALOG_ID,
    title: 'Radiant A2UI 1.0 Extension Catalog',
    description:
      'The A2UI basic catalog plus Radiant form controls, feedback and data display, generated from @cognitap/radiant/catalog.',
    instructions: [
      radiantA2uiRegistry.instructions,
      a2uiExtensionInstructions(
        Object.fromEntries(extensionEntries.map(entry => [entry.name, entry.schema]))
      )
    ]
      .filter(Boolean)
      .join('\n'),
    extends: radiantA2uiRegistry,
    entries: extensionEntries
  },
  A2UI_EXTENSION_OVERRIDE_NAMES,
  a2uiExtensionFunctions
)
