import type { CSSProperties, ReactNode } from 'react'
import type { ThemeStyle } from '../../src/themes/defineTheme.js'
import { expect, test } from 'vitest'
import { commands, page, userEvent } from 'vitest/browser'
import {
  DataTable,
  Matrix,
  MatrixCell,
  MatrixRow,
  ScrollArea,
  Stepper,
  TableContainer
} from '../../src/index.js'
import { mount } from './familyHarness.js'

// Blue content scrolls on a white page, so a pixel's ink is how opaque the fade leaves it.
async function capture(element: HTMLElement) {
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
    return { r, g, b, ink: Math.round((1 - Math.min(r, g, b) / 255) * 20) / 20 }
  }
}

function Painted({ children, dir }: { children: ReactNode; dir?: 'ltr' | 'rtl' }) {
  return (
    <div
      dir={dir}
      data-painted=""
      style={{ background: 'rgb(255 255 255)', padding: 8, width: 'max-content' }}
    >
      {children}
    </div>
  )
}

const blue = { background: 'rgb(0 0 255)' }
const plainTable = {
  width: 200,
  '--rad-table-border-width': '0px',
  '--rad-table-radius': '0px',
  '--rad-table-shadow': 'none'
} satisfies ThemeStyle

type End = 'left' | 'right' | 'top' | 'bottom'
type Fades = Partial<Record<'inline-start' | 'inline-end' | 'block-start' | 'block-end', number>>

// Waits until each named end of the scroller has faded by the given amount, then takes one
// screenshot and reads the ink at an inset from a physical end of its padding box.
async function settle(scroller: HTMLElement, fades: Fades = {}) {
  const amount = (side: string) =>
    Number(getComputedStyle(scroller).getPropertyValue(`--_rad-scroll-fade-${side}`))
  for (const [side, value] of Object.entries(fades))
    await expect.poll(() => amount(side)).toBeCloseTo(value, 2)
  const pixel = await capture(scroller.closest<HTMLElement>('[data-painted]')!)
  const box = scroller.getBoundingClientRect()
  const left = box.left + scroller.clientLeft
  const top = box.top + scroller.clientTop
  return (end: End, inset: number) => {
    const x = { left: left + inset, right: left + scroller.clientWidth - inset }
    const y = { top: top + inset, bottom: top + scroller.clientHeight - inset }
    return pixel(
      end === 'left' || end === 'right' ? x[end] : left + scroller.clientWidth / 2,
      end === 'top' || end === 'bottom' ? y[end] : top + scroller.clientHeight / 2
    ).ink
  }
}

for (const [dir, outer] of [['ltr'], ['rtl'], ['ltr', 'rtl']] as const) {
  test(`${outer ? `${dir} inside ${outer}` : dir}: a scroller fades each end that hides content, by how far it has scrolled`, async () => {
    const { host } = await mount(
      <div dir={outer}>
        <Painted dir={dir}>
          <TableContainer
            aria-label="Wide"
            style={plainTable}
          >
            <div style={{ ...blue, width: 600, height: 40 }} />
          </TableContainer>
        </Painted>
      </div>
    )
    const scroller = host.querySelector<HTMLElement>('[data-slot~=table-container]')!
    const [start, end] = dir === 'ltr' ? (['left', 'right'] as const) : (['right', 'left'] as const)
    const sign = dir === 'ltr' ? 1 : -1

    // At rest only the far end fades, over the 2rem fade.
    let ink = await settle(scroller, { 'inline-start': 0, 'inline-end': 1 })
    expect(ink(end, 1)).toBeLessThan(0.1)
    expect(ink(end, 16)).toBeGreaterThan(0.35)
    expect(ink(end, 16)).toBeLessThan(0.65)
    expect(ink(end, 40)).toBe(1)
    expect(ink(start, 1)).toBe(1)

    // Half the fade's length in, the near end has faded half way.
    scroller.scrollLeft = sign * 16
    ink = await settle(scroller, { 'inline-start': 0.5, 'inline-end': 1 })
    expect(ink(start, 1)).toBeGreaterThan(0.35)
    expect(ink(start, 1)).toBeLessThan(0.7)

    scroller.scrollLeft = sign * 200
    ink = await settle(scroller, { 'inline-start': 1, 'inline-end': 1 })
    expect(ink(start, 1)).toBeLessThan(0.1)
    expect(ink(end, 1)).toBeLessThan(0.1)

    // At the far end only the near end fades.
    scroller.scrollLeft = sign * scroller.scrollWidth
    ink = await settle(scroller, { 'inline-start': 1, 'inline-end': 0 })
    expect(ink(end, 1)).toBe(1)
    expect(ink(start, 1)).toBeLessThan(0.1)
    expect(ink(start, 40)).toBe(1)
  })
}

for (const dir of ['ltr', 'rtl'] as const) {
  test(`${dir}: a vertical ScrollArea fades its top and foot and leaves its bar opaque`, async () => {
    const { host } = await mount(
      <Painted dir={dir}>
        <ScrollArea
          aria-label="Tall"
          visibility="always"
          style={
            {
              width: 200,
              height: 100,
              '--rad-scroll-area-track-color': 'rgb(255 0 0)',
              '--rad-scroll-area-thumb-color': 'rgb(255 0 0)'
            } satisfies ThemeStyle
          }
        >
          <div style={{ ...blue, height: 400 }} />
        </ScrollArea>
      </Painted>
    )
    const scroller = host.querySelector<HTMLElement>('[data-slot~=scroll-area]')!
    await expect.poll(() => scroller.hasAttribute('data-enhanced')).toBe(true)
    let ink = await settle(scroller, { 'block-start': 0, 'block-end': 1 })
    expect(ink('bottom', 1)).toBeLessThan(0.1)
    expect(ink('top', 1)).toBe(1)

    scroller.scrollTop = 150
    ink = await settle(scroller, { 'block-start': 1, 'block-end': 1 })
    expect(ink('top', 1)).toBeLessThan(0.1)
    expect(ink('bottom', 1)).toBeLessThan(0.1)
    // The bar's lane at the inline end keeps its full red, top to foot.
    const box = scroller.getBoundingClientRect()
    const lane = dir === 'ltr' ? box.right - 12 : box.left + 12
    const pixel = await capture(host.querySelector<HTMLElement>('[data-painted]')!)
    for (const y of [box.top + 2, box.bottom - 2])
      expect(pixel(lane, y)).toMatchObject({ r: 255, g: 0, b: 0 })

    scroller.scrollTop = scroller.scrollHeight
    ink = await settle(scroller, { 'block-start': 1, 'block-end': 0 })
    expect(ink('bottom', 1)).toBe(1)
    expect(ink('top', 1)).toBeLessThan(0.1)
  })
}

test('a scroller inside a one-axis ScrollArea fades to its own edge, and a two-axis ScrollArea keeps the plain cut', async () => {
  const box = { width: 220, height: 100 }
  const { host, render } = await mount(
    <Painted>
      <ScrollArea
        aria-label="Tall"
        style={box}
      >
        <TableContainer
          aria-label="Wide"
          style={plainTable}
        >
          <div style={{ ...blue, width: 600, height: 40 }} />
        </TableContainer>
        <div style={{ height: 400 }} />
      </ScrollArea>
    </Painted>
  )
  const area = () => host.querySelector<HTMLElement>('[data-slot~=scroll-area]')!
  const inner = () => host.querySelector<HTMLElement>('[data-slot~=table-container]')!
  // The outer area keeps its bar lane clear, but that room is its own: the inner table still
  // fades right up to its end.
  await expect.poll(() => area().hasAttribute('data-enhanced')).toBe(true)
  expect(getComputedStyle(area()).getPropertyValue('--_rad-scroll-edge-room-inline-end')).toBe(
    '24px'
  )
  expect((await settle(inner(), { 'inline-end': 1 }))('right', 1)).toBeLessThan(0.1)

  await render(
    <Painted>
      <ScrollArea
        aria-label="Wide"
        orientation="horizontal"
        style={box}
      >
        <div style={{ width: 600 }}>
          <TableContainer
            aria-label="Tall"
            style={{ ...plainTable, height: 60 }}
          >
            <div style={{ ...blue, height: 300 }} />
          </TableContainer>
        </div>
      </ScrollArea>
    </Painted>
  )
  await expect.poll(() => area().hasAttribute('data-enhanced')).toBe(true)
  expect(getComputedStyle(area()).getPropertyValue('--_rad-scroll-edge-room-block-end')).toBe(
    '24px'
  )
  expect((await settle(inner(), { 'block-end': 1 }))('bottom', 1)).toBeLessThan(0.1)

  // With both axes content runs under the bars, so the area doesn't fade.
  await render(
    <Painted>
      <ScrollArea
        aria-label="Both"
        orientation="both"
        style={box}
      >
        <div style={{ ...blue, width: 600, height: 400 }} />
      </ScrollArea>
    </Painted>
  )
  await expect.poll(() => area().hasAttribute('data-enhanced')).toBe(true)
  expect(getComputedStyle(area()).maskImage).toBe('none')
  expect(getComputedStyle(area()).animationName).toBe('none')
})

test("a DataTable's sticky header stays clear of the fade, which starts at its foot", async () => {
  const solid = { ...blue, color: 'rgb(0 0 255)' }
  const { host } = await mount(
    <Painted>
      <DataTable
        caption="Rows"
        stickyHeader
        columns={[
          { id: 'id', header: 'Row', rowHeader: true, cell: (row: { id: string }) => row.id }
        ]}
        rows={Array.from({ length: 40 }, (_, index) => ({ id: String(index) }))}
        getRowId={row => row.id}
        parts={{ header: { style: solid }, row: { style: solid } }}
        style={
          {
            ...plainTable,
            height: 160,
            '--rad-table-border-color': 'rgb(0 0 255)'
          } satisfies ThemeStyle
        }
      />
    </Painted>
  )
  const scroller = host.querySelector<HTMLElement>('[data-slot~=data-table]')!
  const head = host.querySelector('thead')!.offsetHeight
  expect(head).toBeGreaterThan(0)
  await expect
    .poll(() => getComputedStyle(scroller).getPropertyValue('--_rad-scroll-edge-room-block-start'))
    .toBe(`${head}px`)

  scroller.scrollTop = 200
  const ink = await settle(scroller, { 'block-start': 1 })
  expect(ink('top', 2)).toBe(1)
  expect(ink('top', head - 2)).toBe(1)
  expect(ink('top', head + 2)).toBeLessThan(0.15)
})

test('content that fits, a zero fade and forced colors keep the plain cut', async () => {
  const wide = (style: ThemeStyle) => (
    <Painted>
      <TableContainer
        aria-label="Wide"
        style={style}
      >
        <div style={{ ...blue, width: 600, height: 40 }} />
      </TableContainer>
    </Painted>
  )
  // A scroller that fits takes no mask, even inside one that scrolls, so its text renders as before.
  const { host, render } = await mount(
    <Painted>
      <ScrollArea
        aria-label="Tall"
        style={{ width: 220, height: 100 }}
      >
        <TableContainer
          aria-label="Narrow"
          style={plainTable}
        >
          <div style={{ ...blue, width: 180, height: 40 }} />
        </TableContainer>
        <div style={{ height: 400 }} />
      </ScrollArea>
    </Painted>
  )
  let scroller = host.querySelector<HTMLElement>('[data-slot~=table-container]')!
  const outer = host.querySelector<HTMLElement>('[data-slot~=scroll-area]')!
  await expect.poll(() => getComputedStyle(outer).maskImage).toMatch(/^linear-gradient\(/)
  expect(getComputedStyle(scroller).maskImage).toBe('none')
  expect((await settle(scroller, { 'inline-start': 0, 'inline-end': 0 }))('left', 1)).toBe(1)

  await render(wide({ ...plainTable, '--rad-table-edge-fade': '0' }))
  scroller = host.querySelector<HTMLElement>('[data-slot~=table-container]')!
  expect(getComputedStyle(scroller).getPropertyValue('--_rad-scroll-edge-fade')).toBe('0px')
  scroller.scrollLeft = 200
  await expect.poll(() => scroller.scrollLeft).toBe(200)
  const ink = await settle(scroller)
  expect([ink('left', 1), ink('right', 1)]).toEqual([1, 1])

  await render(wide(plainTable))
  expect((await settle(scroller, { 'inline-end': 1 }))('right', 1)).toBeLessThan(0.1)
  await commands.emulatePreferences({ forcedColors: 'active', reducedMotion: 'no-preference' })
  expect(getComputedStyle(scroller).maskImage).toBe('none')
  expect(getComputedStyle(scroller).animationName).toBe('none')
})

test('a frame and a shadow outside the faded area stay opaque, and keyboard focus drops the fade', async () => {
  const { host } = await mount(
    <Painted>
      <div style={{ padding: 8 }}>
        <TableContainer
          aria-label="Wide"
          style={
            {
              width: 200,
              '--rad-table-radius': '0px',
              '--rad-table-border-width': '4px',
              '--rad-table-border-color': 'rgb(255 0 0)',
              '--rad-table-shadow': '0 0 0 4px rgb(0 255 0)'
            } satisfies ThemeStyle
          }
        >
          <div style={{ ...blue, width: 600, height: 40 }} />
        </TableContainer>
      </div>
    </Painted>
  )
  const scroller = host.querySelector<HTMLElement>('[data-slot~=table-container]')!
  expect((await settle(scroller, { 'inline-end': 1 }))('right', 1)).toBeLessThan(0.1)
  const box = scroller.getBoundingClientRect()
  const pixel = await capture(host.querySelector<HTMLElement>('[data-painted]')!)
  const middle = box.top + box.height / 2
  expect(pixel(box.right - 2, middle)).toMatchObject({ r: 255, g: 0, b: 0 })
  expect(pixel(box.right + 2, middle)).toMatchObject({ r: 0, g: 255, b: 0 })

  // Safari clips a masked box at its border, so keyboard focus drops the fade to keep the ring.
  await userEvent.tab()
  expect(document.activeElement).toBe(scroller)
  expect(getComputedStyle(scroller).maskImage).toBe('none')
  scroller.blur()
  expect(getComputedStyle(scroller).maskImage).toMatch(/^linear-gradient\(/)
})

test('Stepper, Matrix and ScrollArea take their own fade sizes', async () => {
  const sized = {
    '--rad-stepper-edge-fade': '10px',
    '--rad-matrix-edge-fade': '11px',
    '--rad-scroll-area-edge-fade': '12px'
  } as CSSProperties
  const { host, render } = await mount(
    <div style={{ width: 160 }}>
      <Stepper
        aria-label="Steps"
        steps={['one', 'two', 'three', 'four', 'five'].map(value => ({ value, label: value }))}
      />
      <Matrix
        aria-label="Seats"
        columns={8}
      >
        <MatrixRow>
          {[1, 2, 3, 4, 5, 6, 7, 8].map(column => (
            <MatrixCell
              key={column}
              value={String(column)}
            >
              {column}
            </MatrixCell>
          ))}
        </MatrixRow>
      </Matrix>
      <ScrollArea
        aria-label="Wide"
        orientation="horizontal"
      >
        <div style={{ width: 600, height: 20 }} />
      </ScrollArea>
    </div>
  )
  const scrollers = [
    host.querySelector<HTMLElement>('[data-slot~=stepper-list]')!,
    host.querySelector<HTMLElement>('[data-slot~=matrix]')!,
    host.querySelector<HTMLElement>('[data-slot~=scroll-area]')!
  ]
  const fades = () =>
    scrollers.map(node => getComputedStyle(node).getPropertyValue('--_rad-scroll-edge-fade'))
  for (const node of scrollers) {
    expect(node.scrollWidth).toBeGreaterThan(node.clientWidth)
    await expect.poll(() => getComputedStyle(node).maskImage).toMatch(/^linear-gradient\(/)
    await expect
      .poll(() => getComputedStyle(node).getPropertyValue('--_rad-scroll-fade-inline-end'))
      .toBe('1')
  }
  expect(fades()).toEqual(['32px', '32px', '32px'])

  await render(
    <div style={{ ...sized, width: 160 }}>
      <Stepper
        aria-label="Steps"
        steps={['one', 'two', 'three', 'four', 'five'].map(value => ({ value, label: value }))}
      />
      <Matrix
        aria-label="Seats"
        columns={8}
      >
        <MatrixRow>
          {[1, 2, 3, 4, 5, 6, 7, 8].map(column => (
            <MatrixCell
              key={column}
              value={String(column)}
            >
              {column}
            </MatrixCell>
          ))}
        </MatrixRow>
      </Matrix>
      <ScrollArea
        aria-label="Wide"
        orientation="horizontal"
      >
        <div style={{ width: 600, height: 20 }} />
      </ScrollArea>
    </div>
  )
  expect(fades()).toEqual(['10px', '11px', '12px'])
})
