import { page } from 'vitest/browser'

/** Reads the page's pixels: screenshots go through the compositor, so they include masks. */
export async function capture(element: HTMLElement) {
  const shot = (await page.screenshot({ element, base64: true, save: false })) as unknown
  const base64 = typeof shot === 'string' ? shot : (shot as { base64: string }).base64
  const image = await createImageBitmap(
    await (await fetch(`data:image/png;base64,${base64}`)).blob()
  )
  const canvas = new OffscreenCanvas(image.width, image.height)
  const context = canvas.getContext('2d')!
  context.drawImage(image, 0, 0)
  const origin = element.getBoundingClientRect()
  const scale = image.width / origin.width
  return (x: number, y: number) => {
    const [r = 0, g = 0, b = 0] = context.getImageData(
      Math.floor((x - origin.left) * scale),
      Math.floor((y - origin.top) * scale),
      1,
      1
    ).data
    return { r, g, b, ink: 1 - Math.min(r, g, b) / 255 }
  }
}
