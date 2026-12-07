import { createRef } from 'react'
import { SelectionIndicator, type SelectionIndicatorProps } from '@cognitap/radiant'
export const tile = (
  <SelectionIndicator
    ref={createRef<HTMLSpanElement>()}
    id="letter-tile"
    className="shadow-sm"
    selector="[data-chosen]"
    itemSelector="[data-letter]"
    stretch
    motion="off"
    data-physis-face="tile"
    style={{
      '--rad-selection-indicator-color': 'gold',
      '--rad-selection-indicator-outset-inline': '-2px'
    }}
  />
)
export const plain = <SelectionIndicator />
// @ts-expect-error The indicator is decorative and never holds content.
const children: SelectionIndicatorProps = { children: 'Chosen' }
// @ts-expect-error The indicator is hidden from assistive technology.
const name: SelectionIndicatorProps = { 'aria-label': 'Chosen' }
// @ts-expect-error The indicator shows and hides itself.
const hidden: SelectionIndicatorProps = { hidden: true }
// @ts-expect-error Motion is inherited or off.
const motion: SelectionIndicatorProps = { motion: 'on' }
void [children, name, hidden, motion]
