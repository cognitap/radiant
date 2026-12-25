import type { BrowserCommandContext } from 'vitest/node'
import type {} from '@vitest/browser-playwright'

/** Drive the browser-owned range thumb with real mouse/touch input, through each fraction in turn. */
export async function dragSlider(
  context: BrowserCommandContext,
  selector: string,
  fraction: number | number[],
  touch = false,
  wobble = false
) {
  const frame = await context.frame()
  const input = frame.locator(selector)
  await input.scrollIntoViewIfNeeded()
  const box = await input.boundingBox()
  if (!box) throw new Error('Slider is not visible')
  const state = await input.evaluate(node => {
    const range = node as HTMLInputElement
    const min = Number(range.min || 0),
      max = Number(range.max || 100)
    return {
      progress: (range.valueAsNumber - min) / (max - min),
      vertical: range.dataset.orientation === 'vertical',
      rtl: getComputedStyle(range).direction === 'rtl'
    }
  })
  const point = (progress: number) => ({
    x: state.vertical
      ? box.x + box.width / 2
      : box.x + 1 + (box.width - 2) * (state.rtl ? 1 - progress : progress),
    y: state.vertical ? box.y + 1 + (box.height - 2) * (1 - progress) : box.y + box.height / 2
  })
  const start = point(state.progress),
    path = [fraction].flat().map(point)
  if (touch) {
    const cdp = await context.page.context().newCDPSession(context.page)
    try {
      await cdp.send('Input.dispatchTouchEvent', {
        type: 'touchStart',
        touchPoints: [{ ...start, id: 1 }]
      })
      let from = start
      for (const end of path) {
        for (let i = 1; i <= 6; i++) {
          await cdp.send('Input.dispatchTouchEvent', {
            type: 'touchMove',
            touchPoints: [
              {
                x: from.x + ((end.x - from.x) * i) / 6,
                y: from.y + ((end.y - from.y) * i) / 6,
                id: 1
              }
            ]
          })
        }
        from = end
      }
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    } finally {
      await cdp.detach()
    }
  } else {
    await context.page.mouse.move(start.x, start.y)
    await context.page.mouse.down()
    try {
      for (const end of path) await context.page.mouse.move(end.x, end.y, { steps: 6 })
      // Cross the track without moving along it, so the browser reports the same position again.
      const end = path.at(-1)!
      if (wobble)
        await context.page.mouse.move(
          end.x + (state.vertical ? 3 : 0),
          end.y + (state.vertical ? 0 : 3)
        )
    } finally {
      await context.page.mouse.up()
    }
  }
  return input.inputValue()
}

declare module 'vitest/browser' {
  interface BrowserCommands {
    dragSlider(
      selector: string,
      fraction: number | number[],
      touch?: boolean,
      wobble?: boolean
    ): Promise<string>
  }
}
