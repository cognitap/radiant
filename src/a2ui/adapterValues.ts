import {
  isComponentNode,
  isWritable,
  ResolvedBinding,
  type ComponentNode,
  type NodeAction
} from '@a2ui/web_core/resolution'
import { isPlainRecord } from '../catalog/coerce.js'
import { isSeriesNumber, type SeriesNumber } from '../internal/series.js'

/**
 * Returns the current value of an adapter prop: the surface state behind a binding,
 * or the literal value the agent sent. Bindings inside a list or object are read too.
 */
export function readA2uiValue(value: unknown): unknown {
  if (value instanceof ResolvedBinding) return value.value
  if (Array.isArray(value)) {
    const read = value.map(readA2uiValue)
    return read.some((item, index) => item !== value[index]) ? read : value
  }
  if (!isPlainRecord(value) || isComponentNode(value)) return value
  const entries = Object.entries(value)
  const read = entries.map(([key, item]) => [key, readA2uiValue(item)] as const)
  return read.some(([, item], index) => item !== entries[index]![1])
    ? Object.fromEntries(read)
    : value
}

/**
 * Writes `next` to the surface state behind a two-way binding. Returns false, and writes
 * nothing, when the prop is a literal or a read-only binding.
 */
export function writeA2uiBinding(value: unknown, next: unknown): boolean {
  if (!(value instanceof ResolvedBinding) || !isWritable(value)) return false
  value.set(next)
  return true
}

/**
 * Runs an action prop, as Radiant's Button does: an event action reaches the surface's
 * `onAction`. Returns false when the prop holds no action.
 */
export async function runA2uiAction(value: unknown): Promise<boolean> {
  if (typeof value !== 'function') return false
  await (value as NodeAction)()
  return true
}

/** True when a slot prop holds a child to pass to the adapter context's `renderNode`. */
export function isA2uiChildNode(value: unknown): value is ComponentNode {
  return isComponentNode(value)
}

/** Trimmed text of a string prop; anything else reads as empty. */
export function readText(value: unknown): string {
  const raw = readA2uiValue(value)
  return typeof raw === 'string' ? raw.trim() : ''
}

/** Like `readText`, but finite numbers count as text too. */
export function readTextOrNumber(value: unknown): string {
  const raw = readA2uiValue(value)
  if (typeof raw === 'string') return raw.trim()
  return typeof raw === 'number' && Number.isFinite(raw) ? String(raw) : ''
}

export function readList(value: unknown): unknown[] {
  const raw = readA2uiValue(value)
  return Array.isArray(raw) ? raw : []
}

export function readSeries(value: unknown): SeriesNumber | undefined {
  return isSeriesNumber(value) ? value : undefined
}

export function readChildNodes(value: unknown): ComponentNode[] {
  return Array.isArray(value) ? value.filter(isA2uiChildNode) : []
}
