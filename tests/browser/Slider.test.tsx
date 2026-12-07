import { act, createRef, StrictMode, useState, type ReactNode } from 'react'
import { createRoot, hydrateRoot, type Root } from 'react-dom/client'
import { renderToString } from 'react-dom/server'
import { afterEach, expect, test, vi } from 'vitest'
import { commands, userEvent } from 'vitest/browser'
import { Field, Input, Slider, ThemeScope, defineTheme } from '../../src/index.js'
import '../../.storybook/styles.css'

vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
const mounted: { host: HTMLDivElement; root: Root }[] = []
async function mount(tree: ReactNode, hydrate = false) {
  const host = document.createElement('div')
  document.body.append(host)
  if (hydrate) host.innerHTML = renderToString(tree)
  const errors: unknown[] = []
  let root!: Root
  await act(async () => {
    root = hydrate
      ? hydrateRoot(host, tree, { onRecoverableError: e => errors.push(e) })
      : createRoot(host)
    if (!hydrate) root.render(tree)
  })
  mounted.push({ host, root })
  expect(errors).toEqual([])
  return { host, render: (next: ReactNode) => act(async () => root.render(next)) }
}
afterEach(async () => {
  for (const { host, root } of mounted.splice(0)) {
    await act(async () => root.unmount())
    host.remove()
  }
  await commands.emulatePreferences({ forcedColors: 'none', reducedMotion: 'no-preference' })
})

test('hydrated native range keeps Field labels, decimal stepping, bounds, focus and form payloads', async () => {
  const ref = createRef<HTMLInputElement>(),
    change = vi.fn(),
    blur = vi.fn()
  const { host } = await mount(
    <StrictMode>
      <form>
        <Field
          label="Playback speed"
          description="Half to double speed."
        >
          <Slider
            ref={ref}
            name="speed"
            min={0.5}
            max={2}
            step={0.25}
            defaultValue={1}
            onChange={change}
            onBlur={blur}
          />
        </Field>
        <button type="reset">Reset</button>
      </form>
    </StrictMode>,
    true
  )
  const input = ref.current!,
    form = host.querySelector('form')!
  expect(input.type).toBe('range')
  expect(getComputedStyle(input).getPropertyValue('--_rad-slider-track-size').trim()).toBe(
    '0.25rem'
  )
  expect(input.labels?.[0].textContent).toBe('Playback speed')
  await act(async () => {
    await userEvent.click(input.labels![0])
    await userEvent.keyboard('{ArrowRight}')
  })
  expect(document.activeElement).toBe(input)
  expect(input.valueAsNumber).toBe(1.25)
  expect(new FormData(form).get('speed')).toBe('1.25')
  await act(async () => {
    await userEvent.keyboard('{Home}{ArrowLeft}')
  })
  expect(input.valueAsNumber).toBe(0.5)
  await act(async () => {
    await userEvent.keyboard('{End}{ArrowRight}')
  })
  expect(input.valueAsNumber).toBe(2)
  const count = change.mock.calls.length
  await act(async () => form.reset())
  expect(input.valueAsNumber).toBe(1)
  expect(change).toHaveBeenCalledTimes(count)
  await act(async () => {
    await userEvent.click(host.querySelector('button')!)
  })
  expect(blur).toHaveBeenCalledOnce()
})

for (const direction of ['ltr', 'rtl'] as const) {
  test(`${direction}: arrows follow inline direction and vertical Up increases toward the top`, async () => {
    const { host } = await mount(
      <div dir={direction}>
        <Field label="Volume">
          <Slider
            defaultValue={40}
            step={5}
          />
        </Field>
        <Field label="Gain">
          <Slider
            defaultValue={40}
            step={5}
            orientation="vertical"
          />
        </Field>
      </div>
    )
    const [horizontal, vertical] = host.querySelectorAll('input')
    await act(async () => {
      horizontal.focus()
      await userEvent.keyboard(direction === 'ltr' ? '{ArrowRight}' : '{ArrowLeft}')
    })
    expect(horizontal.valueAsNumber).toBe(45)
    await act(async () => {
      vertical.focus()
      await userEvent.keyboard('{ArrowUp}')
    })
    expect(vertical.valueAsNumber).toBe(45)
    expect(getComputedStyle(vertical).writingMode).toBe('vertical-lr')
    expect(vertical.getAttribute('aria-orientation')).toBe('vertical')
  })
  for (const touch of [false, true]) {
    test(`${direction}: real ${touch ? 'touch' : 'mouse'} drag adjusts a native range and emits change`, async () => {
      const change = vi.fn()
      const { host } = await mount(
        <div
          dir={direction}
          style={{ width: 300 }}
        >
          <Field
            label="Volume"
            controlId="drag-volume"
          >
            <Slider
              defaultValue={40}
              step={5}
              onChange={change}
            />
          </Field>
        </div>
      )
      await act(async () => {
        await commands.dragSlider('#drag-volume', 0.85, touch)
      })
      expect(host.querySelector('input')!.valueAsNumber).toBeGreaterThanOrEqual(80)
      expect(change).toHaveBeenCalled()
    })
  }
}

test('real vertical drag moves the native thumb upward without a pointer engine', async () => {
  const { host } = await mount(
    <Field
      label="Gain"
      controlId="drag-gain"
    >
      <Slider
        defaultValue={40}
        orientation="vertical"
      />
    </Field>
  )
  await act(async () => {
    await commands.dragSlider('#drag-gain', 0.9)
  })
  expect(host.querySelector('input')!.valueAsNumber).toBeGreaterThanOrEqual(85)
})

test.each([
  { controlled: false, touch: false, step: 10 as const },
  { controlled: true, touch: false, step: 10 as const },
  { controlled: true, touch: true, step: 10 as const },
  { controlled: true, touch: false, step: 'any' as const },
  { controlled: false, touch: false, step: undefined }
])(
  'smooth drag keeps native input and settles with step $step (controlled: $controlled, touch: $touch)',
  async ({ controlled, touch, step }) => {
    const changes = vi.fn<(value: number) => void>()
    function Example() {
      const [value, setValue] = useState(40)
      return (
        <form style={{ width: 300 }}>
          <Slider
            id="smooth-slider"
            name="volume"
            aria-label="Volume"
            min={0}
            max={100}
            step={step}
            snapOnRelease
            {...(controlled ? { value } : { defaultValue: 40 })}
            onValueChange={next => {
              changes(next)
              if (controlled) setValue(next)
            }}
          />
        </form>
      )
    }

    const { host } = await mount(<Example />, true)
    const input = host.querySelector('input')!
    await act(async () => {
      await commands.dragSlider('#smooth-slider', 0.76, touch)
    })
    const values = changes.mock.calls.flat()
    expect(values.some(value => value % 10 !== 0)).toBe(true)
    expect(values.at(-1)).toBe(input.valueAsNumber)
    expect(input.step).toBe(String(step ?? 'any'))
    if (!step || step === 'any') {
      expect(input.valueAsNumber).toBeGreaterThan(75)
      expect(input.valueAsNumber).toBeLessThan(80)
    } else {
      expect(input.valueAsNumber).toBe(80)
      expect(new FormData(host.querySelector('form')!).get('volume')).toBe('80')
      await act(async () => {
        input.focus()
        await userEvent.keyboard('{ArrowRight}')
      })
      expect(input.valueAsNumber).toBe(90)
    }
  }
)

test('smooth controlled drag keeps the native step base when min is omitted', async () => {
  function Example() {
    const [value, setValue] = useState(42)
    return (
      <Slider
        id="offset-slider"
        aria-label="Offset"
        value={value}
        onValueChange={setValue}
        style={{ width: '300px' }}
        step={5}
        snapOnRelease
      />
    )
  }
  const { host } = await mount(<Example />)
  await act(async () => {
    await commands.dragSlider('#offset-slider', 0.76)
  })
  expect(host.querySelector('input')!.valueAsNumber).toBe(77)
})

test('controlled refusal, owner updates and owner reset keep one value without synthetic changes', async () => {
  const change = vi.fn()
  function Example({ accept }: { accept: boolean }) {
    const [value, setValue] = useState(40)
    return (
      <form onReset={() => setValue(40)}>
        <Field label="Volume">
          <Slider
            value={value}
            step={5}
            aria-valuetext={`${value} percent`}
            onChange={e => {
              change(e.target.valueAsNumber)
              if (accept) setValue(e.target.valueAsNumber)
            }}
          />
        </Field>
        <button
          type="button"
          onClick={() => setValue(75)}
        >
          Set
        </button>
      </form>
    )
  }
  const view = await mount(<Example accept={false} />)
  const input = view.host.querySelector('input')!
  await act(async () => {
    input.focus()
    await userEvent.keyboard('{ArrowRight}')
  })
  expect(change).toHaveBeenLastCalledWith(45)
  expect(input.valueAsNumber).toBe(40)
  await view.render(<Example accept />)
  await act(async () => {
    input.focus()
    await userEvent.keyboard('{ArrowRight}')
  })
  expect(input.valueAsNumber).toBe(45)
  expect(input.getAttribute('aria-valuetext')).toBe('45 percent')
  await act(async () => {
    await userEvent.click(view.host.querySelector('button')!)
  })
  expect(input.valueAsNumber).toBe(75)
  expect(change).toHaveBeenCalledTimes(2)
  await act(async () => view.host.querySelector('form')!.reset())
  expect(input.valueAsNumber).toBe(40)
  expect(change).toHaveBeenCalledTimes(2)
})

test('Field protects ID and descriptions, inherits disabled state and omits disabled form entries', async () => {
  const { host } = await mount(
    <form>
      <p id="range-extra">External help</p>
      <Field
        layout="group"
        label="Audio"
        disabled
      >
        <Field
          controlId="range-owned"
          label="Volume"
          description="Local help"
          error="Choose a lower value."
        >
          <Slider
            id="ignored"
            disabled={false}
            aria-describedby="range-extra"
            defaultValue={40}
            name="volume"
          />
        </Field>
      </Field>
      <button>Next</button>
    </form>
  )
  const input = host.querySelector('input')!
  expect(input.id).toBe('range-owned')
  expect(input.disabled).toBe(true)
  expect(input.getAttribute('aria-invalid')).toBe('true')
  expect(input.hasAttribute('data-invalid')).toBe(true)
  const descriptions = input
    .getAttribute('aria-describedby')!
    .split(' ')
    .map(id => document.getElementById(id)?.textContent)
  expect(descriptions).toEqual(['Local help', 'Choose a lower value.', 'External help'])
  expect(new FormData(host.querySelector('form')!).has('volume')).toBe(false)
  await act(async () => {
    input.focus()
    await userEvent.tab()
  })
  expect(document.activeElement).not.toBe(input)
})

test('external form association and cancelled reset remain native', async () => {
  const { host } = await mount(
    <>
      <form
        id="range-form"
        onReset={e => e.preventDefault()}
      />
      <Field label="Volume">
        <Slider
          name="volume"
          form="range-form"
          defaultValue={40}
        />
      </Field>
    </>
  )
  const input = host.querySelector('input')!,
    form = host.querySelector('form')!
  await act(async () => {
    input.focus()
    await userEvent.keyboard('{End}')
  })
  expect(new FormData(form).get('volume')).toBe('100')
  await act(async () => form.reset())
  expect(input.valueAsNumber).toBe(100)
})

for (const controlSize of ['small', 'medium', 'large'] as const) {
  test(`${controlSize}: shared hit-area height fits narrow layouts and caller styles/ref reach the input`, async () => {
    const ref = createRef<HTMLInputElement>()
    const { host } = await mount(
      <div style={{ width: 180 }}>
        <Field label="Volume">
          <Slider
            ref={ref}
            controlSize={controlSize}
            defaultValue={40}
          />
        </Field>
        <Input
          aria-label="Title"
          controlSize={controlSize}
        />
      </div>
    )
    const [slider, input] = host.querySelectorAll('input')
    expect(ref.current).toBe(slider)
    expect(slider.getBoundingClientRect().width).toBe(180)
    expect(slider.getBoundingClientRect().height).toBe(input.getBoundingClientRect().height)
  })
}

test('independent slider overrides, caller classes and forced-colors native fallback preserve operation', async () => {
  const theme = defineTheme({
    id: 'slider-only',
    name: 'Slider',
    tokens: { control: { radius: '20px', cornerShape: 'superellipse(1.5)' } },
    components: {
      input: { height: '90px' },
      slider: {
        height: '44px',
        thumbSize: '28px',
        trackSize: '8px',
        cornerShape: 'superellipse(1.2)'
      }
    }
  })
  const view = await mount(
    <ThemeScope theme={theme}>
      <Field label="Volume">
        <Slider
          defaultValue={40}
          className="w-64"
          style={{ '--rad-slider-thumb-radius': '999px' }}
        />
      </Field>
    </ThemeScope>
  )
  const input = view.host.querySelector('input')!
  expect(input.getBoundingClientRect().height).toBe(44)
  expect(input.getBoundingClientRect().width).toBe(256)
  expect(getComputedStyle(input).borderTopLeftRadius).toBe('20px')
  expect(getComputedStyle(input).getPropertyValue('corner-shape')).toBe('superellipse(1.5)')
  expect(getComputedStyle(input).getPropertyValue('--_rad-slider-corner-shape').trim()).toBe(
    'superellipse(1.2)'
  )
  expect(getComputedStyle(input).getPropertyValue('--rad-slider-thumb-size').trim()).toBe('28px')
  expect(input.style.getPropertyValue('--rad-slider-thumb-radius')).toBe('999px')
  await commands.emulatePreferences({ forcedColors: 'active', reducedMotion: 'reduce' })
  await expect.poll(() => getComputedStyle(input).appearance).toBe('auto')
  await act(async () => {
    input.focus()
    await userEvent.keyboard('{End}')
  })
  expect(input.valueAsNumber).toBe(100)
  expect(getComputedStyle(input).outlineStyle).not.toBe('none')
})

test('native bounds sanitize defaults, keyboard cancellation works, and spoofed roles/state cannot replace native semantics', async () => {
  const { host } = await mount(
    <Field label="Volume">
      <Slider
        {...JSON.parse(
          '{"type":"text","role":"spinbutton","required":true,"readOnly":true,"aria-valuenow":999,"data-slot":"other","data-orientation":"other"}'
        )}
        defaultValue={999}
        min={0}
        max={10}
        step={2}
        onKeyDown={e => e.preventDefault()}
      />
    </Field>
  )
  const input = host.querySelector('input')!
  expect(input.type).toBe('range')
  expect(input.valueAsNumber).toBe(10)
  expect(input.getAttribute('role')).toBeNull()
  expect(input.getAttribute('aria-valuenow')).toBeNull()
  expect(input.hasAttribute('required')).toBe(false)
  expect(input.readOnly).toBe(false)
  expect(input.dataset.slot).toBe('slider other')
  expect(input.dataset.orientation).toBe('horizontal')
  await act(async () => {
    input.focus()
    await userEvent.keyboard('{Home}')
  })
  expect(input.valueAsNumber).toBe(10)
})

test('a form submits and resets controlled and native slider defaults together', async () => {
  function Preferences() {
    const [volume, setVolume] = useState(50)
    return (
      <form onReset={() => setVolume(50)}>
        <Slider
          aria-label="Volume"
          name="volume"
          value={volume}
          onValueChange={setVolume}
        />
        <Slider
          aria-label="Chime"
          name="chime"
          defaultValue={30}
        />
      </form>
    )
  }
  const { host } = await mount(<Preferences />)
  const [volume, chime] = host.querySelectorAll('input')
  const form = host.querySelector('form')!
  await act(async () => {
    volume.focus()
    await userEvent.keyboard('{End}')
    chime.focus()
    await userEvent.keyboard('{Home}')
  })
  expect(Object.fromEntries(new FormData(form))).toEqual({ volume: '100', chime: '0' })
  await act(async () => form.reset())
  expect(volume.valueAsNumber).toBe(50)
  expect(chime.valueAsNumber).toBe(30)
})

test.each(['ltr', 'rtl'] as const)(
  '%s: onValueChange gets the numeric value beside onChange, and a controlled refusal keeps the owner value',
  async dir => {
    const native = vi.fn(),
      values = vi.fn()
    function Example({ accept }: { accept: boolean }) {
      const [value, setValue] = useState(40)
      return (
        <Field label="Volume">
          <Slider
            dir={dir}
            value={value}
            step={5}
            onChange={() => native()}
            onValueChange={next => {
              values(next)
              if (accept) setValue(next)
            }}
          />
        </Field>
      )
    }
    const view = await mount(<Example accept={false} />)
    const input = view.host.querySelector('input')!
    await act(async () => {
      input.focus()
      await userEvent.keyboard(dir === 'rtl' ? '{ArrowLeft}' : '{ArrowRight}')
    })
    expect(values).toHaveBeenLastCalledWith(45)
    expect(native).toHaveBeenCalledOnce()
    expect(input.valueAsNumber).toBe(40)
    await view.render(<Example accept />)
    await act(async () => {
      await userEvent.keyboard(dir === 'rtl' ? '{ArrowLeft}' : '{ArrowRight}')
    })
    expect(values).toHaveBeenLastCalledWith(45)
    expect(input.valueAsNumber).toBe(45)
  }
)

test('RTL continuous steps preserve submission and allow the caller to cancel keys', async () => {
  const values = vi.fn()
  const { host } = await mount(
    <form dir="rtl">
      <Slider
        aria-label="Gain"
        name="gain"
        min={-3}
        max={7}
        step="any"
        defaultValue={3.5}
        onValueChange={values}
        onKeyDown={event => {
          if (event.key === 'ArrowRight') event.preventDefault()
        }}
      />
    </form>
  )
  const input = host.querySelector('input')!
  await act(async () => {
    input.focus()
    await userEvent.keyboard('{ArrowLeft}{ArrowRight}')
  })
  expect(values).toHaveBeenCalledExactlyOnceWith(3.6)
  expect(new FormData(host.querySelector('form')!).get('gain')).toBe('3.6')
  await act(async () => userEvent.keyboard('{End}{ArrowLeft}'))
  expect(values).toHaveBeenCalledTimes(2)
  expect(input.valueAsNumber).toBe(7)
})

test('uncontrolled onValueChange reports each keyboard step as a number', async () => {
  const values = vi.fn()
  const { host } = await mount(
    <Field label="Volume">
      <Slider
        defaultValue={40}
        step={5}
        onValueChange={values}
      />
    </Field>
  )
  await act(async () => {
    host.querySelector('input')!.focus()
    await userEvent.keyboard('{ArrowRight}{End}')
  })
  expect(values.mock.calls).toEqual([[45], [100]])
})

test('thumb width, height and border style are themeable and fall back to thumb size and the surface border style', async () => {
  const thumb = (input: HTMLInputElement) => {
    const style = getComputedStyle(input)
    const read = (name: string) => style.getPropertyValue(name).trim()
    return {
      width: read('--_rad-slider-thumb-width'),
      height: read('--_rad-slider-thumb-height'),
      borderStyle: read('--_rad-slider-thumb-border-style')
    }
  }
  const themed = defineTheme({
    id: 'slider-thumb-shape',
    name: 'Slider thumb shape',
    components: {
      slider: {
        thumbSize: '20px',
        thumbWidth: '12px',
        thumbHeight: '30px',
        thumbBorderWidth: '2px',
        thumbBorderStyle: 'dashed'
      }
    }
  })
  const view = await mount(
    <>
      <ThemeScope theme={themed}>
        <Field label="Shaped">
          <Slider defaultValue={40} />
        </Field>
      </ThemeScope>
      <ThemeScope
        theme={defineTheme({
          id: 'slider-thumb-size-only',
          name: 'Slider thumb size',
          components: { slider: { thumbSize: '24px', thumbBorderWidth: '2px' } }
        })}
      >
        <Field label="Square">
          <Slider
            defaultValue={40}
            style={{ '--rad-control-border-style': 'dotted' }}
          />
        </Field>
      </ThemeScope>
    </>
  )
  const [shaped, square] = view.host.querySelectorAll('input')
  expect(thumb(shaped).width).toBe('12px')
  expect(thumb(shaped).height).toBe('30px')
  expect(thumb(shaped).borderStyle).toBe('dashed')
  expect(thumb(square).width).toBe('24px')
  expect(thumb(square).height).toBe('24px')
  expect(thumb(square).borderStyle).toBe('dotted')
})

const years = [1838, 1840, 1844, 1853, 1855, 1856, 1859, 1860, 1862, 1867, 1896, 1904]
function expectStopReports(values: number[], onChangeValues: number[], last: number) {
  expect(values.every(value => years.includes(value))).toBe(true)
  expect(values.some((value, index) => value === values[index - 1])).toBe(false)
  expect(values.at(-1)).toBe(last)
  expect(onChangeValues).toEqual(values)
}

test.each([
  { dir: 'ltr', orientation: 'horizontal', next: 'ArrowRight', previous: 'ArrowLeft' },
  { dir: 'rtl', orientation: 'horizontal', next: 'ArrowLeft', previous: 'ArrowRight' },
  { dir: 'ltr', orientation: 'vertical', next: 'ArrowRight', previous: 'ArrowLeft' }
] as const)(
  'stops: $dir $orientation keys move to adjacent stops, Page keys about a tenth of the track and Home or End to the ends',
  async ({ dir, orientation, next, previous }) => {
    const values = vi.fn<(value: number) => void>(),
      native = vi.fn<(value: number) => void>()
    const { host } = await mount(
      <form dir={dir}>
        <Slider
          aria-label="Year"
          name="year"
          orientation={orientation}
          stops={years}
          defaultValue={1838}
          onChange={event => native(event.currentTarget.valueAsNumber)}
          onValueChange={values}
        />
      </form>
    )
    const input = host.querySelector('input')!
    await act(async () => {
      input.focus()
      await userEvent.keyboard(
        `{${next}}{ArrowUp}{${previous}}{ArrowDown}{ArrowDown}{End}{${next}}{PageDown}{PageDown}{Home}{PageUp}`
      )
    })
    expect(values.mock.calls.flat()).toEqual([1840, 1844, 1840, 1838, 1904, 1896, 1867, 1838, 1844])
    expect(native.mock.calls.flat()).toEqual(values.mock.calls.flat())
    expect(new FormData(host.querySelector('form')!).get('year')).toBe('1844')
  }
)

test.each([
  { dir: 'ltr', touch: false, controlled: false, orientation: 'horizontal' },
  { dir: 'rtl', touch: false, controlled: true, orientation: 'horizontal' },
  { dir: 'ltr', touch: true, controlled: true, orientation: 'horizontal' },
  { dir: 'ltr', touch: false, controlled: false, orientation: 'vertical' }
] as const)(
  'stops: a real $orientation $dir drag (touch: $touch, controlled: $controlled) snaps live to the nearest stop by value',
  async ({ dir, touch, controlled, orientation }) => {
    const values = vi.fn<(value: number) => void>(),
      native = vi.fn<(value: number) => void>()
    function Example() {
      const [year, setYear] = useState(1838)
      return (
        <form
          dir={dir}
          style={{ width: 300 }}
        >
          <Slider
            id="year-slider"
            aria-label="Year"
            name="year"
            orientation={orientation}
            stops={years}
            {...(controlled ? { value: year } : { defaultValue: 1838 })}
            onChange={event => native(event.currentTarget.valueAsNumber)}
            onValueChange={next => {
              values(next)
              setYear(next)
            }}
          />
        </form>
      )
    }
    const { host } = await mount(<Example />)
    const input = host.querySelector('input')!
    expect(input.valueAsNumber).toBe(1838)
    await act(async () => {
      await commands.dragSlider('#year-slider', 0.85, touch, !touch)
    })
    // 85% of 1838 to 1904 is 1894.1, nearest 1896. Evenly spaced stops would give 1867.
    expect(input.valueAsNumber).toBe(1896)
    expect(new FormData(host.querySelector('form')!).get('year')).toBe('1896')
    expectStopReports(values.mock.calls.flat(), native.mock.calls.flat(), 1896)
  }
)

test.each([
  { controlled: false, touch: false },
  { controlled: true, touch: false },
  { controlled: true, touch: true }
])(
  'stops with snapOnRelease drag freely and settle on the nearest stop (controlled: $controlled, touch: $touch)',
  async ({ controlled, touch }) => {
    const values = vi.fn<(value: number) => void>()
    function Example() {
      const [year, setYear] = useState(1838)
      return (
        <form style={{ width: 300 }}>
          <Slider
            id="free-year"
            aria-label="Year"
            name="year"
            stops={years}
            snapOnRelease
            {...(controlled ? { value: year } : { defaultValue: 1838 })}
            onValueChange={next => {
              values(next)
              setYear(next)
            }}
          />
        </form>
      )
    }
    const { host } = await mount(<Example />, true)
    const input = host.querySelector('input')!
    await act(async () => {
      await commands.dragSlider('#free-year', 0.85, touch)
    })
    const reported = values.mock.calls.flat()
    expect(reported.some(value => !years.includes(value))).toBe(true)
    expect(reported.at(-1)).toBe(1896)
    expect(input.valueAsNumber).toBe(1896)
    expect(input.step).toBe('any')
    expect(new FormData(host.querySelector('form')!).get('year')).toBe('1896')
    await act(async () => {
      input.focus()
      await userEvent.keyboard('{ArrowRight}')
    })
    expect(input.valueAsNumber).toBe(1904)
  }
)

test('stops: a controlled owner can refuse a stop, and accepted keys and drags report stops only', async () => {
  const values = vi.fn<(value: number) => void>()
  function Example({ accept }: { accept: boolean }) {
    const [year, setYear] = useState(1867)
    return (
      <div style={{ width: 300 }}>
        <Slider
          id="owned-year"
          aria-label="Year"
          stops={years}
          value={year}
          aria-valuetext={`Year ${year}`}
          onValueChange={next => {
            values(next)
            if (accept) setYear(next)
          }}
        />
      </div>
    )
  }
  const view = await mount(<Example accept={false} />)
  const input = view.host.querySelector('input')!
  await act(async () => {
    input.focus()
    await userEvent.keyboard('{ArrowRight}')
  })
  expect(values).toHaveBeenLastCalledWith(1896)
  expect(input.valueAsNumber).toBe(1867)
  await view.render(<Example accept />)
  await act(async () => {
    await userEvent.keyboard('{ArrowRight}')
  })
  expect(input.valueAsNumber).toBe(1896)
  expect(input.getAttribute('aria-valuetext')).toBe('Year 1896')
  await act(async () => {
    await commands.dragSlider('#owned-year', 0.2, false, true)
  })
  // 20% of the track is 1851.2, nearest 1853.
  expect(input.valueAsNumber).toBe(1853)
  expect(values.mock.calls.flat().every(value => years.includes(value))).toBe(true)
})

test('stops: bounds default to the outer stops, defaults start on the nearest stop and form reset restores it', async () => {
  const values = vi.fn<(value: number) => void>()
  const { host } = await mount(
    <form style={{ width: 300 }}>
      <Slider
        id="reset-year"
        aria-label="Year"
        name="year"
        stops={[1904, 1867, 1838, 1867, 1896]}
        defaultValue={1850}
        onValueChange={values}
      />
      <Slider
        aria-label="Era"
        name="era"
        stops={years}
      />
    </form>
  )
  const year = host.querySelector('input')!
  const form = host.querySelector('form')!
  expect([year.min, year.max, year.step]).toEqual(['1838', '1904', 'any'])
  expect(Object.fromEntries(new FormData(form))).toEqual({ year: '1838', era: '1867' })
  await act(async () => {
    year.focus()
    await userEvent.keyboard('{ArrowRight}{ArrowRight}')
  })
  expect(year.valueAsNumber).toBe(1896)
  expect(values.mock.calls.flat()).toEqual([1867, 1896])
  await act(async () => form.reset())
  expect(year.valueAsNumber).toBe(1838)
  await act(async () => {
    await commands.dragSlider('#reset-year', 0.85, false, true)
  })
  // The drag starts from the reset value, so its first report is a different stop.
  const dragged = [1838, ...values.mock.calls.flat().slice(2)]
  expect(dragged.some((value, index) => value === dragged[index - 1])).toBe(false)
  expect(dragged.at(-1)).toBe(1896)
  for (const stops of [years, []])
    expect(() =>
      renderToString(
        <Slider
          aria-label="Year"
          min={1840}
          stops={stops}
        />
      )
    ).toThrow(RangeError)
})

test.each([false, true])(
  'stops: a small change without a pointer, as an assistive technology makes, moves one stop that way (controlled: %s)',
  async controlled => {
    const values = vi.fn<(value: number) => void>()
    function Example() {
      const [year, setYear] = useState(1867)
      return (
        <div style={{ width: 300 }}>
          <Slider
            aria-label="Year"
            stops={years}
            {...(controlled ? { value: year } : { defaultValue: 1867 })}
            onValueChange={next => {
              values(next)
              setYear(next)
            }}
          />
        </div>
      )
    }
    const { host } = await mount(<Example />)
    const input = host.querySelector('input')!
    const setValue = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!
    const nudge = (value: number) =>
      act(async () => {
        setValue.call(input, String(value))
        input.dispatchEvent(new Event('input', { bubbles: true }))
      })
    await nudge(1868)
    expect(input.valueAsNumber).toBe(1896)
    await nudge(1895)
    expect(input.valueAsNumber).toBe(1867)
    await nudge(1866.5)
    expect(input.valueAsNumber).toBe(1862)
    expect(values.mock.calls.flat()).toEqual([1896, 1867, 1862])
  }
)
