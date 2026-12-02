import { act, useRef, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { expect, onTestFinished, test } from 'vitest'
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
  Stage,
  StageBody,
  StageExpand,
  StageHeader,
  StageTitle
} from '../../src/index.js'
import { MotionProvider, useSpringDrag } from '../../src/motion/react.js'
import { mount } from './familyHarness.js'

async function mountInFrame(content: ReactNode) {
  const iframe = document.body.appendChild(document.createElement('iframe'))
  onTestFinished(() => iframe.remove())
  const doc = iframe.contentDocument!
  for (const sheet of document.querySelectorAll('style, link[rel="stylesheet"]'))
    doc.head.append(sheet.cloneNode(true))
  await mount(createPortal(<MotionProvider>{content}</MotionProvider>, doc.body))
  return doc
}

function DragHandle() {
  const ref = useRef<HTMLButtonElement>(null)
  useSpringDrag(ref, 0, { min: 0, max: 100, snapPoints: [0, 50, 100] })
  return (
    <button ref={ref}>
      <span>Move</span>
    </button>
  )
}

test('drags a portaled handle with iframe pointer and keyboard events', async () => {
  const doc = await mountInFrame(<DragHandle />)
  const win = doc.defaultView!
  const node = doc.querySelector('button')!
  const label = node.querySelector('span')!
  const pointer = (type: string, clientX: number) =>
    label.dispatchEvent(
      new win.PointerEvent(type, {
        bubbles: true,
        isPrimary: true,
        pointerId: 7,
        button: 0,
        clientX
      })
    )
  pointer('pointerdown', 5)
  pointer('pointermove', 55)
  expect(parseFloat(node.style.translate)).toBe(50)
  pointer('pointerup', 55)
  label.dispatchEvent(
    new win.KeyboardEvent('keydown', { bubbles: true, cancelable: true, key: 'End' })
  )
  await expect.poll(() => parseFloat(node.style.translate)).toBeCloseTo(100, 1)
})

test('measures a portaled disclosure and restores its child accessibility on reopen', async () => {
  const doc = await mountInFrame(
    <Collapsible defaultOpen>
      <CollapsibleTrigger>Details</CollapsibleTrigger>
      <CollapsibleContent>
        <div style={{ height: 72 }}>Panel</div>
      </CollapsibleContent>
    </Collapsible>
  )
  const details = doc.querySelector('details')!
  const content = details.querySelector<HTMLElement>(':scope > :not(summary)')!
  const height = () => parseFloat(details.style.getPropertyValue('--_rad-spring-details-height'))
  await expect.poll(height).toBeCloseTo(content.getBoundingClientRect().height, 0)
  expect(height()).toBeGreaterThanOrEqual(72)
  const toggle = () => act(async () => details.querySelector('summary')!.click())
  await toggle()
  await expect.poll(() => content.inert).toBe(true)
  expect(content.getAttribute('aria-hidden')).toBe('true')
  await toggle()
  await expect.poll(() => content.inert).toBe(false)
  expect(content.hasAttribute('aria-hidden')).toBe(false)
})

test('keeps focus on a Stage control when its portaled dialog expands and collapses', async () => {
  const doc = await mountInFrame(
    <Stage expandTo="dialog">
      <StageHeader>
        <StageTitle>Map</StageTitle>
        <StageExpand
          expandLabel="Expand"
          collapseLabel="Collapse"
        />
      </StageHeader>
      <StageBody>
        <input aria-label="Note" />
      </StageBody>
    </Stage>
  )
  const input = doc.querySelector('input')!
  const toggle = doc.querySelector<HTMLButtonElement>('[data-slot~="stage-expand"]')!
  const dialog = doc.querySelector('dialog')!
  input.focus()
  expect(doc.activeElement).toBe(input)
  await act(async () => toggle.click())
  expect(dialog.open).toBe(true)
  expect(doc.activeElement).toBe(input)
  await expect.poll(() => Number(dialog.style.scale)).toBeGreaterThan(0.99)
  await act(async () => toggle.click())
  expect(dialog.open).toBe(false)
  expect(doc.activeElement).toBe(input)
  const copy = doc.querySelector<HTMLElement>('[data-rad-motion-exit]')!
  expect(copy.inert).toBe(true)
  expect(copy.querySelector('input')!.disabled).toBe(true)
  expect(input.disabled).toBe(false)
})
