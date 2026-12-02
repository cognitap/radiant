import type { BrowserCommandContext } from 'vitest/node'
import type {} from '@vitest/browser-playwright'
export async function contextTouchPoint(context: BrowserCommandContext, selector: string) {
  const frame = await context.frame()
  const element = frame.locator(selector)
  await element.scrollIntoViewIfNeeded()
  const box = await element.boundingBox()
  if (!box) throw new Error('Context target not visible')
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 }
}
declare module 'vitest/browser' {
  interface BrowserCommands {
    contextTouchPoint(selector: string): Promise<{ x: number; y: number }>
  }
}
