import { act, createRef, StrictMode, useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { useForm as useTanStackForm } from '@tanstack/react-form'
import { expect, test, vi } from 'vitest'
import { userEvent } from 'vitest/browser'
import {
  Cascader,
  ColorInput,
  Dropzone,
  ListBox,
  TreeSelect,
  DateField,
  DatePicker,
  DateRangePicker,
  TimeInput,
  Form,
  FormField,
  FormError,
  Input,
  Button,
  MultiSelect,
  NumberField,
  TagsInput,
  useForm,
  type FormErrors,
  type FormProps
} from '../../src/index.js'
import type { DistributiveOmit } from '../../src/internal/types.js'
import { mount, click } from './familyHarness.js'
function Sample(props: DistributiveOmit<FormProps, 'aria-label'>) {
  return (
    <Form
      aria-label="Test form"
      {...props}
    >
      {({ pending }) => (
        <>
          <FormField
            name="email"
            label="Email"
            required
          >
            <Input
              name="email"
              type="email"
              defaultValue=""
            />
          </FormField>
          <FormField
            name="slug"
            label="Address"
            required
          >
            <Input
              name="slug"
              defaultValue=""
            />
          </FormField>
          <FormError />
          <Button
            type="submit"
            name="intent"
            value="save"
            pending={pending}
          >
            Save
          </Button>
          <Button type="reset">Reset</Button>
        </>
      )}
    </Form>
  )
}
const input = (host: ParentNode, name: string) =>
  host.querySelector<HTMLInputElement>(`input[name="${name}"]`)!
const button = (host: ParentNode, type = 'submit') =>
  host.querySelector<HTMLButtonElement>(`button[type="${type}"]`)!
async function fill(host: ParentNode, email = 'owner@example.com', slug = 'atlas') {
  await act(async () => {
    await userEvent.fill(input(host, 'email'), email)
    await userEvent.fill(input(host, 'slug'), slug)
  })
}
test('SSR hydration preserves native form, Field relationships, refs and theme overrides', async () => {
  const ref = createRef<HTMLFormElement>()
  const { host } = await mount(
    <StrictMode>
      <Sample
        ref={ref}
        onSubmitValues={() => {}}
        style={{ '--rad-form-gap': '25px' }}
        className="outline"
      />
    </StrictMode>,
    true
  )
  expect(ref.current?.tagName).toBe('FORM')
  expect(ref.current?.classList.contains('outline')).toBe(true)
  expect(getComputedStyle(ref.current!).gap).toBe('25px')
  expect(host.querySelector('label')?.htmlFor).toBe(input(host, 'email').id)
})
test('native constraints report through Field and focus first invalid in DOM order', async () => {
  const submit = vi.fn()
  const { host } = await mount(<Sample onSubmitValues={submit} />)
  await click(button(host))
  await vi.waitFor(() => expect(document.activeElement).toBe(input(host, 'email')))
  const error = input(host, 'email').getAttribute('aria-describedby')!
  expect(document.getElementById(error)?.textContent).toBe(input(host, 'email').validationMessage)
  expect(input(host, 'slug').getAttribute('aria-invalid')).toBe('true')
  expect(submit).not.toHaveBeenCalled()
})
test('custom validation, native values, repeated entries and submitter data share one submit boundary', async () => {
  const submit = vi.fn()
  const { host } = await mount(
    <Sample
      validate={data =>
        String(data.get('slug')).includes(' ')
          ? { fields: { slug: 'Use a single address.' } }
          : undefined
      }
      onSubmitValues={submit}
    />
  )
  await fill(host, 'owner@example.com', 'bad address')
  await click(button(host))
  await vi.waitFor(() => expect(document.activeElement).toBe(input(host, 'slug')))
  expect(host.textContent).toContain('Use a single address.')
  await act(async () => userEvent.fill(input(host, 'slug'), 'atlas'))
  await click(button(host))
  await vi.waitFor(() => expect(submit).toHaveBeenCalledTimes(1))
  expect(submit.mock.calls[0][0].get('intent')).toBe('save')
  expect(submit.mock.calls[0][0].get('slug')).toBe('atlas')
})
test('server field and form errors compose Field and Alert, then clear for the edited field', async () => {
  const { host } = await mount(
    <Sample
      onSubmitValues={() => ({
        fields: { email: 'Already invited.' },
        form: 'Invitation not sent.'
      })}
    />
  )
  await fill(host)
  await click(button(host))
  await vi.waitFor(() =>
    expect(host.querySelector('[data-slot~="form-error"]')?.textContent).toBe(
      'Invitation not sent.'
    )
  )
  await vi.waitFor(() => expect(document.activeElement).toBe(input(host, 'email')))
  expect(host.querySelector('[data-slot~="form-error"]')?.getAttribute('role')).toBe('alert')
  await act(async () => userEvent.fill(input(host, 'email'), 'another@example.com'))
  expect(host.textContent).not.toContain('Already invited.')
  expect(host.querySelector('[data-slot~="form-error"]')).toBeNull()
})
test('pending blocks duplicate submissions and reset aborts stale server errors', async () => {
  let resolve!: (value: { form: string }) => void
  let signal!: AbortSignal
  const submit = vi.fn((_data, context) => {
    signal = context.signal
    return new Promise<{ form: string }>(done => {
      resolve = done
    })
  })
  const { host } = await mount(<Sample onSubmitValues={submit} />)
  await fill(host)
  await click(button(host))
  expect(host.querySelector('form')?.getAttribute('aria-busy')).toBe('true')
  await act(async () => host.querySelector('form')!.requestSubmit(button(host)))
  expect(submit).toHaveBeenCalledTimes(1)
  await click(button(host, 'reset'))
  expect(signal.aborted).toBe(true)
  await act(async () => resolve({ form: 'Stale failure.' }))
  expect(host.textContent).not.toContain('Stale failure.')
  expect(input(host, 'email').value).toBe('')
  expect(host.querySelector('form')?.hasAttribute('data-pending')).toBe(false)
})
test('edits during an in-flight submission discard stale field errors without duplicating the request', async () => {
  let resolve!: (value: { fields: { email: string } }) => void
  const submit = vi.fn(
    () =>
      new Promise<{ fields: { email: string } }>(done => {
        resolve = done
      })
  )
  const { host } = await mount(<Sample onSubmitValues={submit} />)
  await fill(host)
  await click(button(host))
  await act(async () => userEvent.fill(input(host, 'email'), 'new@example.com'))
  await act(async () => resolve({ fields: { email: 'Old address failed.' } }))
  expect(host.textContent).not.toContain('Old address failed.')
  expect(host.querySelector('form')?.hasAttribute('data-pending')).toBe(false)
})
test('rejected submissions show safe form error and focus its actual Alert host', async () => {
  const { host } = await mount(
    <Sample
      onSubmitValues={() => Promise.reject(new Error('private server information'))}
      submitErrorText="Connection failed. Retry."
    />
  )
  await fill(host)
  await click(button(host))
  await vi.waitFor(() =>
    expect(document.activeElement).toBe(host.querySelector('[data-slot~="form-error"]'))
  )
  expect(host.textContent).toContain('Connection failed. Retry.')
  expect(host.textContent).not.toContain('private server information')
})
test('consumer submit/reset cancellation wins and controlled errors may refuse requests', async () => {
  const submit = vi.fn(),
    change = vi.fn()
  const { host, render } = await mount(
    <Sample
      onSubmit={event => event.preventDefault()}
      onSubmitValues={submit}
    />
  )
  await fill(host)
  await click(button(host))
  expect(submit).not.toHaveBeenCalled()
  await render(
    <Sample
      key="controlled"
      errors={{ fields: { email: 'Externally owned.' } }}
      onErrorsChange={change}
      onReset={event => event.preventDefault()}
      onSubmitValues={submit}
    />
  )
  await click(button(host, 'reset'))
  expect(input(host, 'email').value).toBe('')
  expect(change).not.toHaveBeenCalled()
})
test('TanStack controls values through the same wrapper and reset restores its owner', async () => {
  function ProfileForm() {
    const [saved, setSaved] = useState('')
    const profile = useTanStackForm({
      defaultValues: { email: 'researcher@example.com' },
      onSubmit: ({ value }) => setSaved(value.email)
    })
    return (
      <Form
        aria-label="Profile"
        onSubmitValues={() => profile.handleSubmit()}
        onReset={() => profile.reset()}
      >
        <profile.Field name="email">
          {field => (
            <FormField
              name={field.name}
              label="Email"
              required
            >
              <Input
                name={field.name}
                type="email"
                value={field.state.value}
                onChange={event => field.handleChange(event.currentTarget.value)}
              />
            </FormField>
          )}
        </profile.Field>
        <Button type="submit">Save</Button>
        <Button type="reset">Reset</Button>
        <output>{saved}</output>
      </Form>
    )
  }
  const { host } = await mount(<ProfileForm />)
  await act(async () => userEvent.fill(input(host, 'email'), 'changed@example.com'))
  await click(button(host))
  await vi.waitFor(() =>
    expect(host.querySelector('output')?.textContent).toContain('changed@example.com')
  )
  await click(button(host, 'reset'))
  expect(input(host, 'email').value).toBe('researcher@example.com')
})
test('hooks return null outside a form and unmount aborts its own request', async () => {
  let state: ReturnType<typeof useForm> = null
  function Probe() {
    const current = useForm()
    useEffect(() => {
      state = current
    }, [current])
    return null
  }
  const outside = await mount(<Probe />)
  expect(state).toBeNull()
  let signal!: AbortSignal
  await outside.render(
    <Sample
      onSubmitValues={(_data, context) => {
        signal = context.signal
        return new Promise(() => {})
      }}
    />
  )
  await fill(outside.host)
  await click(button(outside.host))
  await outside.render(null)
  expect(signal.aborted).toBe(true)
})

test('native validation and server errors support field names that match object prototype properties', async () => {
  const submit = vi.fn(() => ({
    fields: Object.fromEntries([
      ['constructor', 'Already used.'],
      ['__proto__', 'Reserved.']
    ])
  }))
  const { host } = await mount(
    <Form
      aria-label="Dynamic fields"
      onSubmitValues={submit}
    >
      <FormField
        name="constructor"
        label="Constructor"
        required
      >
        <Input name="constructor" />
      </FormField>
      <FormField
        name="__proto__"
        label="Prototype"
        required
      >
        <Input name="__proto__" />
      </FormField>
      <FormField
        name="toString"
        label="Description"
      >
        <Input name="toString" />
      </FormField>
      <FormError />
      <Button type="submit">Save</Button>
    </Form>
  )
  await click(button(host))
  await vi.waitFor(() =>
    expect(input(host, 'constructor').getAttribute('aria-invalid')).toBe('true')
  )
  expect(submit).not.toHaveBeenCalled()
  expect(input(host, 'toString').hasAttribute('aria-invalid')).toBe(false)
  await act(async () => {
    await userEvent.fill(input(host, 'constructor'), 'Example')
    await userEvent.fill(input(host, '__proto__'), 'Value')
  })
  await click(button(host))
  await vi.waitFor(() => expect(host.textContent).toContain('Already used.'))
  expect(host.textContent).toContain('Reserved.')
  expect(submit).toHaveBeenCalledTimes(1)
})
test('compound controls report native validation on their own FormField', async () => {
  const submit = vi.fn()
  const { host } = await mount(
    <Form
      aria-label="Compound fields"
      onSubmitValues={submit}
    >
      <FormField
        name="seats"
        label="Seats"
        required
      >
        <NumberField name="seats" />
      </FormField>
      <FormField
        name="limit"
        label="Limit"
      >
        <NumberField
          name="limit"
          defaultValue={50}
          max={10}
        />
      </FormField>
      <FormField
        name="labels"
        label="Labels"
        required
      >
        <TagsInput name="labels" />
      </FormField>
      <FormField
        name="projects"
        label="Projects"
        required
      >
        <MultiSelect
          name="projects"
          items={[{ value: 'a', label: 'Alpha' }]}
        />
      </FormField>
      <FormError />
      <Button type="submit">Save</Button>
    </Form>
  )
  await click(button(host))
  const fieldError = (name: string) =>
    host.querySelector(
      `[data-slot~="form-field"]:has([name="${name}"], [data-form-name="${name}"]) [data-slot="field-error"]`
    )?.textContent
  await vi.waitFor(() => {
    for (const name of ['seats', 'limit', 'labels', 'projects'])
      expect(fieldError(name), name).toBeTruthy()
  })
  expect(fieldError('limit')).toBe('Enter a valid number within the allowed range.')
  expect(host.querySelector('[data-slot~="form-error"]')).toBeNull()
  expect(submit).not.toHaveBeenCalled()
  expect(new FormData(host.querySelector('form')!).getAll('limit')).toEqual(['50'])
})
test('the render callback receives focusInvalid with the errors and pending state', async () => {
  const { host } = await mount(
    <Form
      aria-label="Draft"
      defaultErrors={{ fields: { question: 'Write a question.' } }}
    >
      {({ errors, pending, focusInvalid }) => (
        <>
          <FormField
            name="title"
            label="Title"
          >
            <Input name="title" />
          </FormField>
          <FormField
            name="question"
            label="Question"
          >
            <Input name="question" />
          </FormField>
          <output>{`${Object.keys(errors.fields ?? {}).join()} ${pending}`}</output>
          <Button onClick={focusInvalid}>Review</Button>
        </>
      )}
    </Form>
  )
  expect(host.querySelector('output')!.textContent).toBe('question false')
  await click(host.querySelector<HTMLButtonElement>('button')!)
  expect(document.activeElement).toBe(input(host, 'question'))
})

test('date, time and color edits clear only their named errors and submit one canonical value', async () => {
  const submitted = vi.fn()
  const { host } = await mount(
    <Form
      aria-label="Schedule"
      onSubmitValues={data => {
        submitted([...data])
      }}
    >
      <FormField
        name="due"
        label="Due"
        required
      >
        <DateField
          locale="en-US"
          name="due"
        />
      </FormField>
      <FormField
        name="meeting"
        label="Meeting"
        required
      >
        <DatePicker
          locale="en-US"
          name="meeting"
        />
      </FormField>
      <FormField
        name="time"
        label="Time"
        required
      >
        <TimeInput
          name="time"
          locale="en-GB"
          hourCycle="h23"
        />
      </FormField>
      <FormField
        name="color"
        label="Color"
      >
        <ColorInput
          name="color"
          defaultValue="invalid"
        />
      </FormField>
      <FormError />
      <Button type="submit">Save</Button>
    </Form>
  )
  const form = host.querySelector('form')!
  const editor = (name: string, segment = '') =>
    form.querySelector<HTMLInputElement>(
      `input[data-form-name="${name}"]${segment ? `[data-segment="${segment}"]` : ''}`
    )!
  const fieldError = (name: string) =>
    editor(name).closest('[data-slot~="form-field"]')!.querySelector('[data-slot="field-error"]')
  const fill = (name: string, segment: string, text: string) =>
    act(async () => userEvent.fill(editor(name, segment), text))
  await click(form.querySelector('button[type=submit]')!)
  await expect.poll(() => document.activeElement).toBe(editor('due'))
  for (const name of ['due', 'meeting', 'time', 'color'])
    expect(fieldError(name)?.textContent).toBe(editor(name).validationMessage)
  expect(form.querySelector('[data-slot~="form-error"]')).toBeNull()
  expect(submitted).not.toHaveBeenCalled()
  for (const name of ['due', 'meeting']) {
    await fill(name, 'day', '12')
    expect(fieldError(name)).toBeNull()
    await fill(name, 'month', '03')
    await fill(name, 'year', '2027')
  }
  expect(fieldError('time')).not.toBeNull()
  await fill('time', 'minute', '30')
  expect(fieldError('time')).toBeNull()
  await fill('time', 'hour', '09')
  expect(fieldError('color')).not.toBeNull()
  await fill('color', '', '#123456')
  expect(fieldError('color')).toBeNull()
  await click(form.querySelector('button[type=submit]')!)
  expect(submitted).toHaveBeenCalledExactlyOnceWith([
    ['due', '2027-03-12'],
    ['meeting', '2027-03-12'],
    ['time', '09:30'],
    ['color', '#123456']
  ])
})

test.each(['from', 'to'] as const)(
  'a date range attributes an incomplete %s endpoint to its own FormField',
  async name => {
    const errors = vi.fn()
    const { host } = await mount(
      <Form
        aria-label="Dates"
        onErrorsChange={errors}
      >
        <FormField
          name={name}
          label="Trip"
        >
          <DateRangePicker
            locale="en-US"
            required
            startLabel="Departure"
            endLabel="Arrival"
            startName="from"
            endName="to"
            defaultValue={
              name === 'from'
                ? { start: null, end: '2027-03-13' }
                : { start: '2027-03-12', end: null }
            }
          />
        </FormField>
        <Button type="submit">Save</Button>
      </Form>
    )
    const form = host.querySelector('form')!
    const segments = form.querySelectorAll<HTMLInputElement>(`input[data-form-name="${name}"]`)
    await click(form.querySelector('button[type=submit]')!)
    await expect.poll(() => document.activeElement).toBe(segments[0])
    expect(errors.mock.lastCall?.[0].fields).toEqual({ [name]: segments[0]!.validationMessage })
    expect(form.querySelector('[data-slot="field-error"]')?.textContent).toBe(
      segments[0]!.validationMessage
    )
    await act(async () => userEvent.fill(segments[1]!, '12'))
    expect(form.querySelector('[data-slot="field-error"]')).toBeNull()
    expect(new FormData(form).getAll(name)).toEqual([''])
  }
)

test('keyboard steps, calendar selections and swatches clear their own validation messages', async () => {
  const events: string[] = []
  const { host } = await mount(
    <Form
      aria-label="Schedule"
      onInput={event => {
        if (event.target instanceof HTMLInputElement && event.target.type === 'hidden')
          events.push(event.target.name)
      }}
    >
      <FormField
        name="time"
        label="Time"
        required
      >
        <TimeInput
          name="time"
          locale="en-GB"
        />
      </FormField>
      <FormField
        name="date"
        label="Date"
        required
      >
        <DatePicker
          name="date"
          today="2027-03-12"
        />
      </FormField>
      <FormField
        name="accent"
        label="Accent"
        required
      >
        <ColorInput
          name="accent"
          swatches={[{ color: '#123456', label: 'Slate' }]}
        />
      </FormField>
      <Button type="submit">Save</Button>
    </Form>
  )
  const form = host.querySelector('form')!
  const errors = () => form.querySelectorAll('[data-slot="field-error"]')
  await click(form.querySelector('button[type=submit]')!)
  expect(errors()).toHaveLength(3)
  await act(async () => {
    form.querySelector<HTMLInputElement>('[data-form-name="time"]')!.focus()
    await userEvent.keyboard('{ArrowUp}')
  })
  expect(errors()).toHaveLength(2)
  await click(form.querySelector('[data-slot~="date-picker-trigger"]')!)
  await act(async () => {
    await userEvent.keyboard('{Enter}')
  })
  expect(errors()).toHaveLength(1)
  await click(form.querySelector('[data-slot~="color-input-trigger"]')!)
  await click(form.querySelector('[data-slot~="color-picker-swatch"]')!)
  expect(errors()).toHaveLength(0)
  expect(events).toEqual(['time', 'date', 'accent'])
})

test.each([false, true])(
  'a range preset clears both endpoint errors in DOM focus order (controlled errors: %s)',
  async controlled => {
    function Trip() {
      const [errors, setErrors] = useState<FormErrors>({})
      const fields = (
        <>
          <FormField
            name="earlier"
            label="Earlier"
            error="Review this field"
          >
            <Input name="earlier" />
          </FormField>
          <DateRangePicker
            locale="en-US"
            required
            startLabel="Departure"
            endLabel="Arrival"
            startName="from"
            endName="to"
            presets={[{ label: 'Weekend', start: '2027-03-12', end: '2027-03-13' }]}
          />
          <Button type="submit">Save</Button>
        </>
      )
      return controlled ? (
        <Form
          aria-label="Trip"
          errors={errors}
          onErrorsChange={setErrors}
        >
          {fields}
        </Form>
      ) : (
        <Form aria-label="Trip">{fields}</Form>
      )
    }
    const { host } = await mount(<Trip />)
    const form = host.querySelector('form')!
    const range = form.querySelector('[data-slot="date-range-picker"]')!
    await click(form.querySelector('button[type=submit]')!)
    await expect.poll(() => document.activeElement).toBe(form.elements.namedItem('earlier'))
    expect(range.querySelectorAll('[data-slot="field-error"]')).toHaveLength(2)
    for (const name of ['from', 'to']) {
      const segment = form.querySelector<HTMLInputElement>(`[data-form-name="${name}"]`)!
      expect(segment).toHaveAccessibleDescription(segment.validationMessage)
    }
    await click(
      Array.from(range.querySelectorAll('button')).find(node => node.textContent === 'Weekend')!
    )
    expect(range.querySelectorAll('[data-slot="field-error"]')).toHaveLength(0)
    expect(new FormData(form).getAll('from')).toEqual(['2027-03-12'])
    expect(new FormData(form).getAll('to')).toEqual(['2027-03-13'])
  }
)

test('declined time steps and programmatic values leave server errors in place', async () => {
  const change = vi.fn()
  const input = vi.fn()
  const view = (value: string | null) => (
    <Form
      aria-label="Schedule"
      defaultErrors={{ fields: { time: 'Review the time' } }}
      onInput={input}
    >
      <FormField
        name="time"
        label="Time"
      >
        <TimeInput
          name="time"
          locale="en-GB"
          value={value}
          onValueChange={change}
        />
      </FormField>
    </Form>
  )
  const { host, render } = await mount(view(null))
  await act(async () => {
    host.querySelector<HTMLInputElement>('[data-form-name="time"]')!.focus()
    await userEvent.keyboard('{ArrowUp}')
  })
  expect(change).toHaveBeenCalledOnce()
  await render(view('15:00'))
  expect(input).not.toHaveBeenCalled()
  expect(host.querySelector('[data-slot="field-error"]')).toHaveTextContent('Review the time')
})

test('an explicit end-date error is announced and focused only on the end editor', async () => {
  const { host } = await mount(
    <Form aria-label="Trip">
      {({ focusInvalid }) => (
        <>
          <FormField
            name="to"
            label="Trip dates"
            error="Review arrival"
          >
            <DateRangePicker
              startLabel="Departure"
              endLabel="Arrival"
              startName="from"
              endName="to"
            />
          </FormField>
          <Button onClick={focusInvalid}>Review</Button>
        </>
      )}
    </Form>
  )
  const start = host.querySelector<HTMLInputElement>('[data-form-name="from"]')!
  const end = host.querySelector<HTMLInputElement>('[data-form-name="to"]')!
  expect(start).not.toHaveAttribute('aria-invalid', 'true')
  expect(start).not.toHaveAccessibleDescription('Review arrival')
  expect(end).toHaveAccessibleDescription('Review arrival')
  await click(
    Array.from(host.querySelectorAll('button')).find(node => node.textContent === 'Review')!
  )
  expect(end).toHaveFocus()
})

test('a range endpoint respects feedback suppressed by its owning FormField', async () => {
  const { host } = await mount(
    <Form
      aria-label="Trip"
      defaultErrors={{ fields: { to: 'Review arrival' } }}
    >
      <FormField
        name="to"
        label="Trip dates"
        error={false}
      >
        <DateRangePicker
          startLabel="Departure"
          endLabel="Arrival"
          startName="from"
          endName="to"
        />
      </FormField>
    </Form>,
    true
  )
  expect(host.querySelector('[data-slot="field-error"]')).toBeNull()
  expect(host.querySelector('[data-form-name="to"]')).not.toHaveAttribute('aria-invalid', 'true')
})

test('composite edits clear their field error and bubble once with the committed form data', async () => {
  const items = [{ value: 'blue', label: 'Blue' }]
  const changes: [string, string[]][] = []
  const filesChanged = vi.fn()
  const { host } = await mount(
    <Form
      aria-label="Preferences"
      defaultErrors={{
        fields: { list: 'List error', tree: 'Tree error', path: 'Path error', file: 'File error' }
      }}
      onChange={event => {
        const name = event.target.getAttribute('name')!
        changes.push([
          name,
          new FormData(event.currentTarget)
            .getAll(name)
            .map(value => (typeof value === 'string' ? value : value.name))
        ])
      }}
    >
      {({ errors }) => (
        <>
          <ListBox
            type="multiple"
            items={items}
            name="list"
            aria-label="List"
          />
          <TreeSelect
            items={items}
            name="tree"
            aria-label="Tree"
          />
          <Cascader
            items={items}
            name="path"
            aria-label="Path"
          />
          <Dropzone
            name="file"
            accept=".txt"
            onFilesChange={filesChanged}
          />
          <output id="remaining-errors">{Object.keys(errors.fields ?? {}).join(' ')}</output>
        </>
      )}
    </Form>
  )
  const listOption = host.querySelector<HTMLElement>('[role=listbox] [role=option]')!
  const errors = host.querySelector('#remaining-errors')!
  await click(listOption)
  expect(errors.textContent).toBe('tree path file')
  await click(listOption)
  await click(host.querySelector<HTMLElement>('[data-slot~="tree-select-trigger"]')!)
  await click(host.querySelector<HTMLElement>('[role=treeitem][data-value=blue]')!)
  expect(errors.textContent).toBe('path file')
  await click(host.querySelector<HTMLElement>('[data-slot~="cascader-trigger"]')!)
  await click(host.querySelector<HTMLElement>('[data-slot~="cascader-content"] [data-value=blue]')!)
  expect(errors.textContent).toBe('file')
  const drop = async (...names: string[]) => {
    const transfer = new DataTransfer()
    for (const name of names) transfer.items.add(new File(['file'], name))
    await act(async () => {
      host
        .querySelector('[data-slot="dropzone"]')!
        .dispatchEvent(new DragEvent('drop', { bubbles: true, dataTransfer: transfer }))
    })
  }
  await drop('invalid.csv')
  expect(errors.textContent).toBe('file')
  await drop('a.txt', 'invalid.csv')
  expect(errors.textContent).toBe('')
  await drop('invalid.csv')
  expect(filesChanged).toHaveBeenCalledTimes(3)
  expect(changes).toEqual([
    ['list', ['blue']],
    ['list', []],
    ['tree', ['blue']],
    ['path', ['blue']],
    ['file', ['a.txt']],
    ['file', ['']]
  ])
})

test('declined and programmatic ListBox changes are silent and an accepted edit invalidates a pending submit', async () => {
  const change = vi.fn()
  const items = [
    { value: 'one', label: 'One' },
    { value: 'two', label: 'Two' }
  ]
  let finish!: (errors: FormErrors) => void
  const waiting = new Promise<FormErrors>(resolve => {
    finish = resolve
  })
  function Choice({ accept, initial }: { accept: boolean; initial: string }) {
    const [value, setValue] = useState(initial)
    return (
      <Form
        aria-label="Choices"
        onChange={change}
        onSubmitValues={() => waiting}
      >
        {({ errors }) => (
          <>
            <ListBox
              items={items}
              name="choice"
              aria-label="Choice"
              value={accept ? value : initial}
              onValueChange={next => {
                if (accept && next) setValue(next)
              }}
            />
            <output>{errors.form}</output>
          </>
        )}
      </Form>
    )
  }
  const { host, render } = await mount(
    <Choice
      initial="one"
      accept={false}
    />
  )
  const options = host.querySelectorAll<HTMLElement>('[role=option]')
  await click(options[1]!)
  await render(
    <Choice
      initial="two"
      accept={false}
    />
  )
  await click(options[1]!)
  expect(change).not.toHaveBeenCalled()
  await render(
    <Choice
      initial="two"
      accept
    />
  )
  const form = host.querySelector('form')!
  await act(async () => form.requestSubmit())
  await click(options[1]!)
  await act(async () => finish({ form: 'Stale choice' }))
  expect(change).toHaveBeenCalledTimes(1)
  expect(form).not.toHaveAttribute('data-pending')
  expect(host.querySelector('output')).toBeEmptyDOMElement()
})

test('a controlled owner can sort accepted selections before the form receives the change', async () => {
  const submitted: FormDataEntryValue[][] = []
  function SortedChoices() {
    const [values, setValues] = useState(['b'])
    return (
      <Form
        aria-label="Choices"
        defaultErrors={{ fields: { keys: 'Choose both' } }}
        onChange={event => submitted.push(new FormData(event.currentTarget).getAll('keys'))}
      >
        {({ errors }) => (
          <>
            <ListBox
              type="multiple"
              aria-label="Keys"
              name="keys"
              items={[
                { value: 'a', label: 'A' },
                { value: 'b', label: 'B' }
              ]}
              value={values}
              onValueChange={next => setValues([...next].sort())}
            />
            <output>{errors.fields?.keys}</output>
          </>
        )}
      </Form>
    )
  }
  const { host } = await mount(<SortedChoices />)
  await click(host.querySelector<HTMLElement>('[role=option]')!)
  expect(submitted).toEqual([['a', 'b']])
  expect(host.querySelector('output')).toBeEmptyDOMElement()
})

test('edits follow the live form owner across siblings and reassigned descendants', async () => {
  let finish!: (errors: FormErrors) => void
  const answer = new Promise<FormErrors>(resolve => {
    finish = resolve
  })
  const observe = vi.fn()
  const { host } = await mount(
    <>
      <Form
        id="first-owner"
        aria-label="First"
        onInput={observe}
        defaultErrors={{ fields: { field: 'First error' } }}
        onSubmitValues={() => answer}
      >
        {({ errors }) => (
          <>
            <input
              name="field"
              form="second-owner"
              data-location="nested"
            />
            <output>{errors.fields?.field || errors.form}</output>
          </>
        )}
      </Form>
      <Form
        id="second-owner"
        aria-label="Second"
        defaultErrors={{ fields: { field: 'Second error' } }}
      >
        {({ errors }) => <output>{errors.fields?.field}</output>}
      </Form>
      <input
        type="hidden"
        form="first-owner"
        name="ownerDocument"
      />
      <input
        name="field"
        form="first-owner"
        data-location="sibling"
      />
    </>
  )
  const [first, second] = host.querySelectorAll('form')
  const [nested, sibling] = host.querySelectorAll<HTMLInputElement>('[data-location]')
  const type = (input: HTMLInputElement, value: string) =>
    act(async () => {
      input.value = value
      input.dispatchEvent(new Event('input', { bubbles: true }))
    })
  await type(nested!, 'other')
  expect(observe).toHaveBeenCalledTimes(1)
  expect(first!.querySelector('output')).toHaveTextContent('First error')
  expect(second!.querySelector('output')).toBeEmptyDOMElement()
  await type(sibling!, 'before')
  expect(first!.querySelector('output')).toBeEmptyDOMElement()
  await act(async () => first!.requestSubmit())
  expect(new FormData(first!).get('field')).toBe('before')
  await type(sibling!, 'after')
  await act(async () => finish({ form: 'Stale response' }))
  expect(first!.querySelector('output')).toBeEmptyDOMElement()
})

test('an unrelated edit and a blur that commits an earlier external input preserve a current response', async () => {
  let finish!: (errors: FormErrors) => void
  const result = new Promise<FormErrors>(resolve => {
    finish = resolve
  })
  const { host } = await mount(
    <>
      <Form
        aria-label="One"
        id="current-owner"
        onSubmitValues={() => result}
      >
        {({ errors }) => <output>{errors.form}</output>}
      </Form>
      <input
        name="city"
        form="current-owner"
      />
      <input name="city" />
    </>
  )
  const [external, other] = host.querySelectorAll('input')
  const form = host.querySelector('form')!
  await act(async () => {
    external!.value = 'Paris'
    external!.dispatchEvent(new Event('input', { bubbles: true }))
  })
  await act(async () => form.requestSubmit())
  await act(async () => {
    external!.dispatchEvent(new Event('change', { bubbles: true }))
    other!.dispatchEvent(new Event('input', { bubbles: true }))
    finish({ form: 'Current response' })
  })
  expect(form.querySelector('output')).toHaveTextContent('Current response')
})

test('a shadow-root form observes committed edits from a sibling compound control', async () => {
  const view = await mount(null)
  const shadow = view.host.attachShadow({ mode: 'open' })
  await view.render(
    createPortal(
      <>
        <Form
          id="shadow-time"
          aria-label="Schedule"
          defaultErrors={{ fields: { time: 'Review the time' } }}
        >
          {({ errors }) => <output>{errors.fields?.time}</output>}
        </Form>
        <TimeInput
          name="time"
          form="shadow-time"
          aria-label="Time"
          locale="en-GB"
          defaultValue="10:30"
        />
      </>,
      shadow
    )
  )
  const hour = shadow.querySelector<HTMLInputElement>('[data-form-name=time]')!
  await act(async () => {
    hour.focus()
    await userEvent.keyboard('{ArrowUp}')
  })
  expect(shadow.querySelector('output')).toBeEmptyDOMElement()
  expect(new FormData(shadow.querySelector('form')!).get('time')).toBe('11:30')
})

test('reset starts a new edit even if the next external change revisits an earlier value', async () => {
  let finish!: (errors: FormErrors) => void
  const result = new Promise<FormErrors>(resolve => {
    finish = resolve
  })
  const { host } = await mount(
    <>
      <Form
        aria-label="Owner"
        id="reset-owner"
        onSubmitValues={() => result}
      >
        {({ errors }) => <output>{errors.form}</output>}
      </Form>
      <input
        form="reset-owner"
        name="city"
        defaultValue="Rome"
      />
    </>
  )
  const form = host.querySelector('form')!
  const input = host.querySelector('input')!
  await act(async () => {
    input.value = 'Paris'
    input.dispatchEvent(new Event('input', { bubbles: true }))
    form.reset()
  })
  expect(input.value).toBe('Rome')
  await act(async () => form.requestSubmit())
  await act(async () => {
    input.value = 'Paris'
    input.dispatchEvent(new Event('change', { bubbles: true }))
    finish({ form: 'Stale response' })
  })
  expect(form.querySelector('output')).toBeEmptyDOMElement()
})

test('reassigning a focused field before submission preserves the new owner’s response on blur', async () => {
  let finish!: (errors: FormErrors) => void
  const result = new Promise<FormErrors>(resolve => {
    finish = resolve
  })
  const { host } = await mount(
    <>
      <Form
        id="previous-owner"
        aria-label="Previous"
      />
      <Form
        id="next-owner"
        aria-label="Next"
        onSubmitValues={() => result}
      >
        {({ errors }) => <output>{errors.form}</output>}
      </Form>
      <input
        type="hidden"
        name="ownerDocument"
        form="next-owner"
      />
      <input
        type="hidden"
        name="elements"
        form="next-owner"
      />
      <input
        form="previous-owner"
        name="city"
      />
    </>
  )
  const input = host.querySelector<HTMLInputElement>('input[name=city]')!
  const form = host.querySelector<HTMLFormElement>('#next-owner')!
  await act(async () => {
    await userEvent.fill(input, 'Paris')
  })
  input.setAttribute('form', form.id)
  await act(async () => form.requestSubmit())
  expect(new FormData(form).get('city')).toBe('Paris')
  await act(async () => {
    input.blur()
    finish({ form: 'Current response' })
  })
  expect(form.querySelector('output')).toHaveTextContent('Current response')
})

test('returning an external controlled picker to a previously submitted choice clears its error', async () => {
  function Preferences() {
    const [value, setValue] = useState<string | null>('a')
    return (
      <>
        <Form
          id="preference-owner"
          aria-label="Preferences"
          onSubmitValues={() => ({ fields: { key: 'Choose again' } })}
        >
          {({ errors }) => <output>{errors.fields?.key}</output>}
        </Form>
        <ListBox
          name="key"
          form="preference-owner"
          aria-label="Preference"
          items={[
            { value: 'a', label: 'A' },
            { value: 'b', label: 'B' }
          ]}
          value={value}
          onValueChange={setValue}
        />
        <button
          type="button"
          onClick={() => setValue('b')}
        >
          Load B
        </button>
      </>
    )
  }
  const { host } = await mount(<Preferences />)
  const form = host.querySelector('form')!
  await act(async () => form.requestSubmit())
  expect(form.querySelector('output')).toHaveTextContent('Choose again')
  await click(host.querySelector('button')!)
  expect(new FormData(form).get('key')).toBe('b')
  await click(host.querySelector<HTMLElement>('[role=option]')!)
  expect(new FormData(form).get('key')).toBe('a')
  expect(form.querySelector('output')).toBeEmptyDOMElement()
})
