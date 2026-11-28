import { act, createRef, StrictMode, type ReactNode } from 'react'
import { createRoot, hydrateRoot, type Root } from 'react-dom/client'
import { renderToString } from 'react-dom/server'
import { afterEach, expect, test, vi } from 'vitest'
import { commands, userEvent } from 'vitest/browser'
import {
  NativeSelect,
  Field,
  Button,
  IconProvider,
  ThemeScope,
  defineTheme
} from '../../src/index.js'
import '../../.storybook/styles.css'
vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
const mounted: { root: Root; host: HTMLDivElement }[] = []
async function mount(tree: ReactNode, hydrate = false) {
  const host = document.createElement('div')
  document.body.append(host)
  if (hydrate) host.innerHTML = renderToString(tree)
  let root!: Root
  const errors: unknown[] = []
  await act(async () => {
    root = hydrate
      ? hydrateRoot(host, tree, { onRecoverableError: error => errors.push(error) })
      : createRoot(host)
    if (!hydrate) root.render(tree)
  })
  mounted.push({ root, host })
  expect(errors).toEqual([])
  return { host, render: (tree: ReactNode) => act(async () => root.render(tree)) }
}
afterEach(async () => {
  for (const { root, host } of mounted.splice(0)) {
    await act(async () => root.unmount())
    host.remove()
  }
})
const keys = (text: string) =>
  act(async () => {
    await userEvent.keyboard(text)
  })
const click = (node: Element) =>
  act(async () => {
    await userEvent.click(node)
  })

const choose = (node: HTMLSelectElement, values: string | string[]) =>
  act(async () => {
    await userEvent.selectOptions(node, values)
  })
test('native select hydrates with its exact ref, options and Field label/help relationships', async () => {
  const ref = createRef<HTMLSelectElement>()
  const { host } = await mount(
    <StrictMode>
      <Field
        label="Study"
        controlId="native-study"
        description="Choose a study"
      >
        <NativeSelect
          ref={ref}
          defaultValue="reader"
          style={{ color: 'red' }}
          className="rounded-none"
        >
          <optgroup label="Open">
            <option value="reader">Reader study</option>
            <option value="component">Component kit</option>
          </optgroup>
        </NativeSelect>
      </Field>
    </StrictMode>,
    true
  )
  expect(ref.current?.tagName).toBe('SELECT')
  expect(ref.current?.value).toBe('reader')
  expect(ref.current?.style.color).toBe('red')
  expect(getComputedStyle(ref.current!).borderRadius).toBe('0px')
  expect(host.querySelector('label')?.htmlFor).toBe(ref.current?.id)
  expect(ref.current?.getAttribute('aria-describedby')).toBe(
    host.querySelector('[data-slot="field-description"]')?.id
  )
  expect(host.querySelectorAll('select')).toHaveLength(1)
  expect(host.querySelectorAll('button,input,[popover]')).toHaveLength(0)
})
test('required placeholders, selection, native form values and reset stay browser-owned', async () => {
  const submitted: FormData[] = []
  const { host } = await mount(
    <form
      onSubmit={event => {
        event.preventDefault()
        submitted.push(new FormData(event.currentTarget))
      }}
    >
      <Field
        label="Phase"
        required
      >
        <NativeSelect
          name="phase"
          defaultValue=""
        >
          <option
            value=""
            disabled
          >
            Choose a phase
          </option>
          <option value="draft">Draft</option>
          <option value="analysis">Analysis</option>
        </NativeSelect>
      </Field>
      <Button type="submit">Save</Button>
      <Button type="reset">Restore</Button>
    </form>
  )
  const select = host.querySelector('select')!,
    buttons = host.querySelectorAll('button')
  expect(select.required).toBe(true)
  expect(select.checkValidity()).toBe(false)
  expect(new FormData(host.querySelector('form')!).get('phase')).toBe(null)
  await click(buttons[0]!)
  expect(submitted).toHaveLength(0)
  expect(document.activeElement).toBe(select)
  await choose(select, 'analysis')
  expect(select.checkValidity()).toBe(true)
  await click(buttons[0]!)
  expect(submitted[0]?.get('phase')).toBe('analysis')
  await click(buttons[1]!)
  expect(select.value).toBe('')
  expect(select.checkValidity()).toBe(false)
})
test('native multiple controls submit repeated values and reset their original options', async () => {
  const { host } = await mount(
    <form>
      <Field label="Cohorts">
        <NativeSelect
          multiple
          size={4}
          name="cohort"
          defaultValue={['reader']}
        >
          <option value="reader">Readers</option>
          <option value="component">Designers</option>
          <option value="release">Reviewers</option>
        </NativeSelect>
      </Field>
      <Button type="reset">Restore</Button>
    </form>
  )
  const select = host.querySelector('select')!,
    data = () => new FormData(host.querySelector('form')!).getAll('cohort')
  expect(select.multiple).toBe(true)
  expect(select.size).toBe(4)
  expect(host.querySelector('[data-slot="native-select-caret"]')).toBeNull()
  expect(getComputedStyle(select.options[0]!).backgroundImage).toContain('linear-gradient')
  expect(data()).toEqual(['reader'])
  await choose(select, ['component', 'release'])
  expect(data()).toEqual(['component', 'release'])
  await click(host.querySelector('button')!)
  expect(data()).toEqual(['reader'])
  expect(getComputedStyle(select).height).not.toBe('40px')
})
test('focusing a selected option keeps the text color that pairs with its tinted row', async () => {
  const theme = defineTheme({
    id: 'native-choice-contrast',
    name: 'Native choice contrast',
    modes: {
      dark: {
        tokens: { color: { foreground: '#f2f5ff', surface: '#0e182b', accent: '#78aaff' } }
      }
    }
  })
  const { host } = await mount(
    <ThemeScope
      theme={theme}
      mode="dark"
    >
      <NativeSelect
        aria-label="Study phases"
        multiple
        defaultValue={['draft']}
      >
        <option value="draft">Draft</option>
        <option value="analysis">Analysis</option>
      </NativeSelect>
    </ThemeScope>
  )
  const select = host.querySelector('select')!
  const optionStyle = () => getComputedStyle(select.selectedOptions[0]!)
  expect(optionStyle().webkitTextFillColor).toBe('rgb(242, 245, 255)')
  await keys('{Tab}')
  expect(document.activeElement).toBe(select)
  await choose(select, 'analysis')
  expect(select.value).toBe('analysis')
  expect(optionStyle().backgroundImage).toContain('linear-gradient')
  expect(optionStyle().webkitTextFillColor).toBe('rgb(242, 245, 255)')

  await commands.emulatePreferences({ forcedColors: 'active' })
  try {
    expect(optionStyle().backgroundImage).toBe('none')
    expect(optionStyle().webkitTextFillColor).toBe(optionStyle().color)
  } finally {
    await commands.emulatePreferences({ forcedColors: 'none' })
  }
})
test('disabled options, optgroups and Fields retain native successful-control rules', async () => {
  const tree = (disabled = false) => (
    <form>
      <Field
        label="Cohorts"
        disabled={disabled}
        required
        error="Review cohorts"
      >
        <NativeSelect
          multiple
          name="cohort"
          defaultValue={['reader', 'blocked', 'archived']}
        >
          <option value="reader">Readers</option>
          <option
            value="blocked"
            disabled
          >
            Full cohort
          </option>
          <optgroup
            label="Archived"
            disabled
          >
            <option value="archived">Archived cohort</option>
          </optgroup>
        </NativeSelect>
      </Field>
    </form>
  )
  const { host, render } = await mount(tree())
  const select = host.querySelector('select')!
  expect(select.options[1]?.matches(':disabled')).toBe(true)
  expect(select.options[2]?.matches(':disabled')).toBe(true)
  expect(select.getAttribute('aria-invalid')).toBe('true')
  expect(new FormData(host.querySelector('form')!).getAll('cohort')).toEqual(['reader'])
  await render(tree(true))
  expect(select.disabled).toBe(true)
  expect(select.checkValidity()).toBe(true)
  expect(new FormData(host.querySelector('form')!).getAll('cohort')).toEqual([])
})
test('controlled consumers may refuse changes and prop synchronization emits no callback', async () => {
  const change = vi.fn(),
    tree = (value: string) => (
      <NativeSelect
        aria-label="Study"
        value={value}
        onChange={change}
      >
        <option value="reader">Readers</option>
        <option value="component">Designers</option>
      </NativeSelect>
    )
  const { host, render } = await mount(tree('reader'))
  const select = host.querySelector('select')!
  await choose(select, 'component')
  expect(change).toHaveBeenCalledOnce()
  expect(select.value).toBe('reader')
  await render(tree('component'))
  expect(select.value).toBe('component')
  expect(change).toHaveBeenCalledOnce()
})
test('Tab visits the single actual select without an additional trigger or focus owner', async () => {
  const { host } = await mount(
    <>
      <Button>Before</Button>
      <Field label="Study">
        <NativeSelect defaultValue="reader">
          <option value="reader">Readers</option>
          <option value="component">Designers</option>
        </NativeSelect>
      </Field>
      <Button>After</Button>
    </>
  )
  const buttons = host.querySelectorAll('button')
  await click(buttons[0]!)
  await keys('{Tab}')
  expect(document.activeElement).toBe(host.querySelector('select'))
  await keys('{Tab}')
  expect(document.activeElement).toBe(buttons[1])
  await keys('{Shift>}{Tab}{/Shift}')
  expect(document.activeElement).toBe(host.querySelector('select'))
  expect(host.querySelectorAll('[tabindex]')).toHaveLength(0)
})
test('the decorative caret centers inside the inline end of a custom-width picker', async () => {
  const { host } = await mount(
    <IconProvider
      icons={{
        chevronDown: props => (
          <svg
            {...props}
            data-provided-caret
          />
        )
      }}
    >
      {(['ltr', 'rtl'] as const).map(dir => (
        <NativeSelect
          key={dir}
          dir={dir}
          aria-label={dir}
          className="w-40"
        >
          <option value="draft">Draft</option>
        </NativeSelect>
      ))}
    </IconProvider>
  )

  for (const picker of host.querySelectorAll('select')) {
    const caret = picker.nextElementSibling as HTMLElement
    const controlBox = picker.getBoundingClientRect()
    const iconBox = caret.getBoundingClientRect()
    const inset =
      picker.dir === 'rtl' ? iconBox.left - controlBox.left : controlBox.right - iconBox.right
    expect(controlBox.width).toBe(160)
    expect(inset).toBe(16)
    expect(
      Math.abs(controlBox.top + controlBox.bottom - (iconBox.top + iconBox.bottom))
    ).toBeLessThan(1)
    expect(getComputedStyle(caret).pointerEvents).toBe('none')
    expect(caret.getAttribute('aria-hidden')).toBe('true')
    expect(caret.querySelector('[data-provided-caret]')).not.toBeNull()
  }
})
test('shared control sizes and native direction remain independent of Select overrides', async () => {
  for (const [controlSize, height] of [
    ['small', 32],
    ['medium', 40],
    ['large', 48]
  ] as const) {
    const { host } = await mount(
      <ThemeScope
        theme={defineTheme({
          id: 'native',
          name: 'Native',
          components: {
            select: { radius: '30px' },
            nativeSelect: { radius: '5px', shadow: '0 2px 0 red' }
          }
        })}
        mode="dark"
      >
        <Field label="Study">
          <NativeSelect
            controlSize={controlSize}
            dir="rtl"
            className="px-0 shadow-none"
            defaultValue="reader"
          >
            <option value="reader">Readers</option>
          </NativeSelect>
        </Field>
      </ThemeScope>
    )
    const select = host.querySelector('select')!,
      style = getComputedStyle(select)
    expect(Math.abs(select.getBoundingClientRect().height - height)).toBeLessThan(0.5)
    expect(style.borderRadius).toBe('5px')
    expect(style.paddingInlineStart).toBe('0px')
    expect(style.boxShadow).not.toContain('rgb(255, 0, 0)')
    expect(style.direction).toBe('rtl')
    expect(style.colorScheme).toBe('dark')
  }
})
test('the native dropdown and its listbox use the same one-line corner radius', async () => {
  const theme = defineTheme({
    id: 'native-select-squircle',
    name: 'NativeSelect squircle',
    tokens: { control: { radius: '9999px', cornerShape: 'superellipse(1.5)' } }
  })
  const { host } = await mount(
    <ThemeScope theme={theme}>
      {(['small', 'medium', 'large'] as const).map(controlSize => (
        <div key={controlSize}>
          <NativeSelect
            aria-label={`${controlSize} phase`}
            controlSize={controlSize}
          >
            <option>Draft</option>
          </NativeSelect>
          <NativeSelect
            aria-label={`${controlSize} phases`}
            controlSize={controlSize}
            multiple
            size={4}
          >
            <option>Draft</option>
            <option>Analysis</option>
          </NativeSelect>
        </div>
      ))}
    </ThemeScope>
  )
  const dropdowns = host.querySelectorAll('select:not([multiple])')
  host.querySelectorAll<HTMLSelectElement>('select[multiple]').forEach((listbox, index) => {
    const dropdown = dropdowns[index]
    const height = dropdown.getBoundingClientRect().height
    const dropdownStyle = getComputedStyle(dropdown)
    const listboxStyle = getComputedStyle(listbox)
    expect(listbox.getBoundingClientRect().height).toBeGreaterThan(height)
    expect(listboxStyle.borderTopLeftRadius).toBe(`${height / 2}px`)
    expect(listboxStyle.borderRadius).toBe(dropdownStyle.borderRadius)
    expect(listboxStyle.getPropertyValue('corner-shape')).toBe(
      dropdownStyle.getPropertyValue('corner-shape')
    )
    const rowStyle = getComputedStyle(listbox.options[0])
    const inset = parseFloat(listboxStyle.paddingLeft) + parseFloat(listboxStyle.borderLeftWidth)
    expect(parseFloat(rowStyle.borderTopLeftRadius)).toBe(height / 2 - inset)
    expect(rowStyle.getPropertyValue('corner-shape')).toBe(
      listboxStyle.getPropertyValue('corner-shape')
    )
  })
})
test('an invalid NativeSelect focuses with its error color and restores its focus color when cleared', async () => {
  const theme = defineTheme({
    id: 'native-select-errors',
    name: 'NativeSelect errors',
    components: { nativeSelect: { invalidBorder: '#bb251f', focusColor: '#1450ad' } }
  })
  const tree = (error?: string) => (
    <ThemeScope theme={theme}>
      <Field
        label="Study phase"
        error={error}
      >
        <NativeSelect defaultValue="draft">
          <option value="draft">Draft</option>
        </NativeSelect>
      </Field>
    </ThemeScope>
  )
  const { host, render } = await mount(tree('Choose a phase'))
  const select = host.querySelector('select')!
  const reference = document.createElement('span')
  host.append(reference)

  await keys('{Tab}')
  expect(select.matches(':focus-visible')).toBe(true)
  const style = getComputedStyle(select)
  expect(style.borderTopColor).toBe('rgb(187, 37, 31)')
  reference.style.color = 'color-mix(in oklab, #bb251f 50%, transparent)'
  expect(style.outlineColor).toBe(getComputedStyle(reference).color)

  await render(tree())
  expect(select.matches(':focus-visible')).toBe(true)
  expect(style.borderTopColor).toBe('rgb(20, 80, 173)')
  reference.style.color = 'color-mix(in oklab, #1450ad 50%, transparent)'
  expect(style.outlineColor).toBe(getComputedStyle(reference).color)
})
test('forced colors preserve the native boundary, options and visible keyboard focus', async () => {
  await commands.emulatePreferences({ forcedColors: 'active', reducedMotion: 'reduce' })
  try {
    const { host } = await mount(
      <>
        <Button>Before</Button>
        <Field label="Study">
          <NativeSelect defaultValue="reader">
            <option value="reader">Readers</option>
            <option
              value="component"
              disabled
            >
              Full study
            </option>
          </NativeSelect>
        </Field>
      </>
    )
    await click(host.querySelector('button')!)
    await keys('{Tab}')
    const select = host.querySelector('select')!,
      style = getComputedStyle(select)
    expect(document.activeElement).toBe(select)
    expect(style.borderTopColor).not.toBe(style.backgroundColor)
    expect(style.outlineWidth).toBe('2px')
    expect(select.options[1]?.disabled).toBe(true)
  } finally {
    await commands.emulatePreferences({ forcedColors: 'none', reducedMotion: 'no-preference' })
  }
})
