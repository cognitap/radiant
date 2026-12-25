import { act, Activity } from 'react'
import { cdp, commands } from 'vitest/browser'
import { expect, test, vi } from 'vitest'
import { Field, RangeSlider, ThemeScope } from '../../src/index.js'
import { sharp } from '../../src/examples/index.js'
import { click, key, mount } from './familyHarness.js'

test('keeps two named native values ordered through hydration, key navigation, form reset and equal thumbs', async () => {
  const onValueChange = vi.fn()
  const { host } = await mount(
    <form>
      <Field
        label="Budget"
        description="Price in dollars"
      >
        <RangeSlider
          name="price"
          min={0}
          max={10}
          step={0.1}
          defaultValue={[2.3, 8.4]}
          lowerLabel="Minimum"
          upperLabel="Maximum"
          onValueChange={onValueChange}
        />
      </Field>
      <button type="reset">Reset</button>
    </form>,
    true
  )
  const sliders = host.querySelectorAll<HTMLInputElement>('input[type=range]')
  const [lower, upper] = sliders
  const values = () => new FormData(host.querySelector('form')!).getAll('price')
  expect(host.querySelector('fieldset[data-slot~=range-slider]')).toHaveAccessibleName('Budget')
  expect(lower).toHaveAccessibleName('Minimum')
  expect(upper).toHaveAccessibleName('Maximum')
  expect(values()).toEqual(['2.3', '8.4'])
  lower.focus()
  await key('{ArrowRight}')
  expect(values()).toEqual(['2.4', '8.4'])
  await key('{End}')
  expect(values()).toEqual(['8.4', '8.4'])
  expect(lower).toHaveAttribute('aria-valuemax', '8.4')
  await key('{Tab}{Home}{ArrowRight}')
  expect(upper).toHaveFocus()
  expect(values()).toEqual(['8.4', '8.5'])
  const calls = onValueChange.mock.calls.length
  await click(host.querySelector('button')!)
  await expect.poll(values).toEqual(['2.3', '8.4'])
  expect(onValueChange).toHaveBeenCalledTimes(calls)
})

test('native mouse and touch drags target the selected thumbs and RTL arrows move in writing direction', async () => {
  const { host } = await mount(
    <RangeSlider
      dir="rtl"
      aria-label="Price"
      lowerLabel="Minimum"
      upperLabel="Maximum"
      defaultValue={[25, 75]}
      style={{ width: 320 }}
    />
  )
  const [lower, upper] = host.querySelectorAll<HTMLInputElement>('input[type=range]')
  lower.focus()
  await key('{ArrowLeft}')
  expect(lower.valueAsNumber).toBe(26)
  await act(async () => commands.dragSlider('[data-slot~="range-slider-lower"]', 0.4))
  expect(lower.valueAsNumber).toBeGreaterThan(30)
  expect(upper.valueAsNumber).toBe(75)
  await act(async () => commands.dragSlider('[data-slot~="range-slider-upper"]', 0.9, true))
  expect(upper.valueAsNumber).toBeGreaterThan(82)
})

const lowerThumb = '[data-slot~="range-slider-lower"]'
const upperThumb = '[data-slot~="range-slider-upper"]'

for (const touch of [false, true])
  test.for([
    { from: 100, to: 0.5, range: [50, 100] },
    { from: 0, to: 0.5, range: [0, 50] },
    { from: 50, to: 0.2, range: [20, 50] },
    { from: 50, to: 0.8, range: [50, 80] }
  ])(
    `a ${touch ? 'touch' : 'mouse'} drag to $to pulls apart thumbs that meet at $from`,
    async ({ from, to, range }) => {
      const change = vi.fn()
      const { host } = await mount(
        <form>
          <RangeSlider
            aria-label="Price"
            lowerLabel="Minimum"
            upperLabel="Maximum"
            name="price"
            defaultValue={[from, from]}
            onValueChange={change}
            style={{ width: 320 }}
          />
        </form>
      )
      const [lower, upper] = host.querySelectorAll<HTMLInputElement>('input[type=range]')
      await act(async () => commands.dragSlider(upperThumb, to, touch))
      const values = new FormData(host.querySelector('form')!).getAll('price').map(Number)
      // The thumb width leaves the pointer a few steps off the fraction.
      expect(Math.abs(values[0]! - range[0]!)).toBeLessThanOrEqual(3)
      expect(Math.abs(values[1]! - range[1]!)).toBeLessThanOrEqual(3)
      expect(values).toContain(from)
      expect(change).toHaveBeenLastCalledWith(values)
      // As with any thumb, a mouse press takes focus and a touch leaves it.
      if (touch) return expect(document.body).toHaveFocus()
      const moved = to * 100 < from ? lower : upper
      expect(moved).toHaveFocus()
      const before = moved.valueAsNumber
      await key('{ArrowRight}')
      expect(moved.valueAsNumber).toBe(before + 1)
    }
  )

test('thumbs that meet follow one drag back to and past the meeting point, also from the lower thumb and in RTL', async () => {
  const { host } = await mount(
    <RangeSlider
      dir="rtl"
      aria-label="Price"
      lowerLabel="Minimum"
      upperLabel="Maximum"
      defaultValue={[50, 50]}
      style={{ width: 320 }}
    />
  )
  const [lower, upper] = host.querySelectorAll<HTMLInputElement>('input[type=range]')
  const values = () => [lower.valueAsNumber, upper.valueAsNumber]
  await act(async () => commands.dragSlider(upperThumb, [0.2, 0.5]))
  expect(values()).toEqual([50, 50])
  await act(async () => commands.dragSlider(upperThumb, [0.2, 0.8]))
  expect(lower.valueAsNumber).toBe(50)
  expect(upper.valueAsNumber).toBeGreaterThan(75)
  await key('{Home}')
  expect(values()).toEqual([50, 50])
  // Keyboard focus lifts the lower thumb above the upper one.
  await act(async () => lower.focus())
  expect(lower.matches(':focus-visible')).toBe(true)
  await act(async () => commands.dragSlider(lowerThumb, 0.8))
  expect(lower.valueAsNumber).toBe(50)
  expect(upper.valueAsNumber).toBeGreaterThan(75)
  expect(upper).toHaveFocus()
})

test('the value Firefox reports once more on mouseup keeps the parted thumbs apart', async () => {
  const { host } = await mount(
    <RangeSlider
      aria-label="Price"
      lowerLabel="Minimum"
      upperLabel="Maximum"
      defaultValue={[50, 50]}
      style={{ width: 320 }}
    />
  )
  const [lower, upper] = host.querySelectorAll<HTMLInputElement>('input[type=range]')
  const report = () => {
    upper.stepDown(20)
    upper.dispatchEvent(new Event('input', { bubbles: true }))
  }
  upper.addEventListener('mouseup', report, { once: true })
  await act(async () => commands.dragSlider(upperThumb, 0.2))
  expect(lower.valueAsNumber).toBeLessThan(25)
  expect(upper.valueAsNumber).toBe(50)
})

test('thumbs that meet still answer after the slider is hidden during a press', async () => {
  const slider = (mode: 'visible' | 'hidden') => (
    <Activity mode={mode}>
      <RangeSlider
        aria-label="Budget"
        lowerLabel="Minimum"
        upperLabel="Maximum"
        defaultValue={[50, 50]}
      />
    </Activity>
  )
  const { host, render } = await mount(slider('visible'))
  const values = () =>
    [...host.querySelectorAll<HTMLInputElement>('input[type=range]')].map(
      input => input.valueAsNumber
    )
  const { x, y } = await commands.contextTouchPoint(upperThumb)
  const mouse = { button: 'left', clickCount: 1, x, y } as const
  await act(async () => {
    await cdp().send('Input.dispatchMouseEvent', { ...mouse, type: 'mousePressed', buttons: 1 })
  })
  await render(slider('hidden'))
  await act(async () => {
    await cdp().send('Input.dispatchMouseEvent', { ...mouse, type: 'mouseReleased', buttons: 0 })
  })
  await render(slider('visible'))
  await act(async () => host.querySelector<HTMLInputElement>(lowerThumb)!.focus())
  await key('{ArrowLeft}')
  expect(values()).toEqual([49, 50])
})
test('a controlled owner hears each request from thumbs that meet and can decline it', async () => {
  const change = vi.fn()
  const { host } = await mount(
    <RangeSlider
      aria-label="Price"
      lowerLabel="Minimum"
      upperLabel="Maximum"
      value={[50, 50]}
      onValueChange={change}
      style={{ width: 320 }}
    />
  )
  const [lower, upper] = host.querySelectorAll<HTMLInputElement>('input[type=range]')
  await act(async () => commands.dragSlider(upperThumb, 0.2))
  expect(change.mock.lastCall![0][0]).toBeLessThan(25)
  expect(change.mock.lastCall![0][1]).toBe(50)
  expect([lower.valueAsNumber, upper.valueAsNumber]).toEqual([50, 50])
})

test('a controlled owner can decline requests and disabled values stay out of form data', async () => {
  const change = vi.fn()
  const tree = (disabled: boolean) => (
    <form>
      <RangeSlider
        aria-label="Price"
        lowerLabel="Minimum"
        upperLabel="Maximum"
        name="price"
        value={[20, 60]}
        onValueChange={change}
        disabled={disabled}
      />
    </form>
  )
  const { host, render } = await mount(tree(false))
  host.querySelector('input')!.focus()
  await key('{ArrowRight}')
  expect(change).toHaveBeenCalledWith([21, 60])
  expect(new FormData(host.querySelector('form')!).getAll('price')).toEqual(['20', '60'])
  await render(tree(true))
  expect(new FormData(host.querySelector('form')!).getAll('price')).toEqual([])
})

test('Sharp 3D paints one themed track while both slider inputs own pointer and keyboard actions', async () => {
  const { host } = await mount(
    <ThemeScope theme={sharp}>
      <RangeSlider
        aria-label="Price"
        lowerLabel="Minimum"
        upperLabel="Maximum"
        defaultValue={[25, 75]}
      />
    </ThemeScope>
  )
  const track = host.querySelector('[data-slot=range-slider-track]')!
  const fill = track.querySelector<HTMLElement>('[data-slot=range-slider-range]')!
  expect(getComputedStyle(track).boxShadow).not.toBe('none')
  expect(parseFloat(getComputedStyle(track).borderBlockStartWidth)).toBeGreaterThan(0)
  expect(fill.style.insetInlineStart).toBe('25%')
  expect(fill.style.insetInlineEnd).toBe('25%')
  const thumbs = [...host.querySelectorAll<HTMLInputElement>('input[type=range]')]
  for (const thumb of thumbs) {
    const style = getComputedStyle(thumb)
    expect(style.getPropertyValue('--_rad-slider-track-border').trim()).toBe('0px')
    expect(style.getPropertyValue('--_rad-slider-thumb-motion').trim()).toBe('1')
    expect(thumb.className).not.toMatch(/slider-runnable-track\]:\[box-shadow:/)
  }
  thumbs[0].focus()
  await key('{ArrowRight}')
  expect(getComputedStyle(thumbs[0]).outlineStyle).toBe('none')
  expect(fill.style.insetInlineStart).toBe('26%')
})
