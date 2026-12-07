import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createElement as h } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { SelectionIndicator, ThemeScope, defineTheme } from '@cognitap/radiant'
test('SelectionIndicator renders one hidden decorative span until a browser measures the selection', () => {
  const html = renderToStaticMarkup(
    h(SelectionIndicator, {
      id: 'tile',
      stretch: true,
      'data-slot': 'letter-tile',
      'data-physis-face': 'tile',
      ...JSON.parse('{"role":"img","tabIndex":0,"aria-label":"Wrong","children":"Wrong"}')
    })
  )
  assert.match(html, /^<span [^>]*><\/span>$/)
  assert.match(html, /id="tile"/)
  assert.match(html, /aria-hidden="true"/)
  assert.match(html, /hidden=""/)
  assert.match(html, /data-slot="selection-indicator letter-tile"/)
  assert.match(html, /data-physis-face="tile"/)
  assert.match(html, /data-rad-indicator-stretch=""/)
  assert.doesNotMatch(html, /role=|tabindex=|aria-label=|Wrong/)
  assert.doesNotMatch(renderToStaticMarkup(h(SelectionIndicator)), /data-rad-indicator-stretch/)
  const theme = defineTheme({
    id: 'selection-proof',
    name: 'Selection proof',
    components: { selectionIndicator: { color: 'navy', outsetInline: '-2px', outsetBlock: '4px' } }
  })
  const themed = renderToStaticMarkup(h(ThemeScope, { theme }, h(SelectionIndicator)))
  assert.match(themed, /--rad-selection-indicator-color:navy/)
  assert.match(themed, /--rad-selection-indicator-outset-inline:-2px/)
  assert.match(themed, /--rad-selection-indicator-outset-block:4px/)
})
