import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createElement as h } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { Timer } from '@cognitap/radiant'
const props = {
  label: 'Steep the tea',
  duration: 240,
  startLabel: 'Start',
  pauseLabel: 'Pause',
  seekLabel: 'Elapsed time'
}
test('Timer renders a named group with a toggle, scrubber and time on the server', () => {
  const html = renderToStaticMarkup(h(Timer, { ...props, defaultValue: 75 }))
  assert.match(html, /^<div role="group" aria-labelledby="([^"]+)" data-slot="timer"/)
  assert.match(html, /data-state="paused"/)
  assert.match(html, /<button[^>]*aria-label="Start"[^>]*data-slot="[^"]*timer-toggle/)
  assert.match(html, /<input[^>]*max="240"[^>]*aria-label="Elapsed time"/)
  assert.match(html, /<bdi>1:15<\/bdi> \/ <bdi>4:00<\/bdi>/)
  assert.match(renderToStaticMarkup(h(Timer, { ...props, value: 999 })), /data-state="complete"/)
  for (const duration of [0, -1, NaN, Infinity])
    assert.throws(() => renderToStaticMarkup(h(Timer, { ...props, duration })), /Timer duration/)
  assert.throws(() => renderToStaticMarkup(h(Timer, { ...props, seekLabel: ' ' })), TypeError)
})
