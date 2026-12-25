'use client'

import { createContext, useContext } from 'react'

/** Host-supplied text for controls the agent cannot describe. */
export type A2uiSurfaceLabels = {
  /** Text of the close button inside each Modal; without it, Escape and backdrop clicks dismiss. */
  readonly modalClose?: string
  /**
   * Name of the surface's own toast viewport. Inside a host `ToastProvider`, toasts use the
   * host's viewport instead; with neither, Toast components render nothing. Toasts outside an
   * open Modal stay inert while it is open.
   */
  readonly notifications?: string
  /** Text of the close button inside each Toast; Escape and the timeout (5 s unless set) also dismiss. */
  readonly toastClose?: string
  /** Text of each Reveal's previous-step button. */
  readonly revealPrevious?: string
  /** Text of each Reveal's next-step button. */
  readonly revealNext?: string
  /**
   * Reveal position text, such as `Step {index} of {count}` with `{index}` counting from 1, or a
   * function of the zero-based index and count; keep a function's identity stable. Without it or
   * either button label, a Reveal shows every step in order and reports a `defaulted` diagnostic.
   */
  readonly revealPosition?: string | ((index: number, count: number) => string)
  /** Name of each Reveal's playback toggle while paused. */
  readonly revealPlay?: string
  /**
   * Name of each Reveal's playback toggle while playing. Without it or `revealPlay`, a
   * `playback` Reveal offers no playback and reports a `defaulted` diagnostic.
   */
  readonly revealPause?: string
  /**
   * Name and placeholder of a filterable ChoicePicker's filter input, such as `Filter {label}`
   * with the picker's label, or a function of that label; keep a function's identity stable.
   * Without it, filterable pickers show every option and report a `defaulted` diagnostic.
   */
  readonly filter?: string | ((label: string) => string)
  /** Describes each SortableList handle: how to pick up, move, drop and cancel by keyboard. */
  readonly sortableInstructions?: string
  /**
   * SortableList announcements, such as `{item}, position {position} of {count}` with
   * `{position}` counting from 1, or functions of the item text, zero-based index and count.
   * Without all five sortable labels, a SortableList shows its items in order without
   * reordering and reports a `defaulted` diagnostic.
   */
  readonly sortablePickUp?: A2uiSortableText
  readonly sortableMove?: A2uiSortableText
  readonly sortableDrop?: A2uiSortableText
  readonly sortableCancel?: A2uiSortableText
  /** Optional name for each SortableList handle, such as `Move {item}`; the item text by default. */
  readonly sortableHandle?: string | ((item: string) => string)
  /** Describes each DragAndDrop handle: how to pick up, move, drop and cancel by keyboard. */
  readonly dragDropInstructions?: string
  /**
   * DragAndDrop announcements, such as `Moved {item} from {from} to {to}` with container names and
   * `{position}` (from 1) and `{count}` in `{to}`, or functions of the move. Without the first
   * five, or without `dragDropFull` when a container sets `capacity`, a DragAndDrop shows its
   * containers without moving and reports a `defaulted` diagnostic.
   */
  readonly dragDropPickUp?: A2uiDragDropText
  readonly dragDropMove?: A2uiDragDropText
  readonly dragDropDrop?: A2uiDragDropText
  readonly dragDropCancel?: A2uiDragDropText
  /** Why a full container refuses an item, such as `{to} is full`. */
  readonly dragDropFull?: A2uiDragDropText
  /** Optional name for each DragAndDrop handle, such as `Move {item}`; the item text by default. */
  readonly dragDropHandle?: string | ((item: string) => string)
  /** Name of each AudioPlayer's toggle while paused. */
  readonly audioPlay?: string
  /** Name of each AudioPlayer's toggle while playing. */
  readonly audioPause?: string
  /**
   * Name of each AudioPlayer's scrubber. Without it or either toggle name, AudioPlayers keep the
   * browser's native controls and report a `defaulted` diagnostic.
   */
  readonly audioSeek?: string
  /** Shown and announced when an AudioPlayer's media fails; without it the failure has no text. */
  readonly audioError?: string
  /** Name of each Timer's toggle while stopped. */
  readonly timerStart?: string
  /** Name of each Timer's toggle while running. */
  readonly timerPause?: string
  /**
   * Name of each Timer's scrubber, such as `Elapsed time`. Without it or either toggle name, a
   * Timer shows its label and length without counting and reports a `defaulted` diagnostic.
   */
  readonly timerSeek?: string
  /**
   * Names of each RegionStage's zoom in, zoom out and reset buttons. Without all three, a
   * RegionStage shows no buttons, still pans and zooms by pointer, wheel and keys, and reports
   * a `defaulted` diagnostic.
   */
  readonly zoomIn?: string
  readonly zoomOut?: string
  readonly zoomReset?: string
  /**
   * What a RelationGraph node announces for an edge to another node, such as `to {node}` with
   * that node's label, or a function of that label and the edge label; an edge label follows a
   * template after `: `. Keep a function's identity stable. Without it or `relationIncoming`,
   * connections use arrow symbols and the graph reports a `defaulted` diagnostic.
   */
  readonly relationOutgoing?: string | ((node: string, label?: string) => string)
  /** What a RelationGraph node announces for an edge from another node, such as `from {node}`. */
  readonly relationIncoming?: string | ((node: string, label?: string) => string)
  /** Visible summary when a generated graph exceeds the diagram limits. */
  readonly relationGraphSummary?: (nodes: number, edges: number) => string
}

/** A DragAndDrop announcement template or function; keep a function's identity stable. */
export type A2uiDragDropText =
  | string
  | ((move: { item: string; from: string; to: string; index: number; count: number }) => string)

/** A SortableList announcement template or function; keep a function's identity stable. */
export type A2uiSortableText = string | ((item: string, index: number, count: number) => string)

export const EMPTY_LABELS: A2uiSurfaceLabels = {}

export const A2uiLabelsContext = createContext<A2uiSurfaceLabels>(EMPTY_LABELS)

export const useA2uiLabels = () => useContext(A2uiLabelsContext)

/** Identifies the Button a Modal renders in its `trigger` slot and the id it must carry. */
export type A2uiModalTrigger = {
  /** Instance id of the trigger node; Buttons deeper in the slot stay plain. */
  readonly nodeId: string
  readonly id: string
}

export const A2uiModalTriggerContext = createContext<A2uiModalTrigger | null>(null)

/** Whether Toast nodes have a named viewport: a host ToastProvider's or the surface's own. */
export type A2uiToastHost = { readonly available: boolean }

export const A2uiToastHostContext = createContext<A2uiToastHost>({ available: false })
