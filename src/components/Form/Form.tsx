'use client'

import {
  createContext,
  useContext,
  useCallback,
  useEffect,
  useEffectEvent,
  useRef,
  useState
} from 'react'
import type { ComponentProps, ReactNode, SyntheticEvent } from 'react'
import { Field, hasFieldContent, type FieldProps } from '../Field/Field.js'
import { Alert, type AlertProps } from '../Alert/Alert.js'
import { cn } from 'cn'
import { joinIds } from '../../internal/ids.js'
import { useControllableState } from '../../react/useControllableState.js'
import type { StateOwner } from '../../react/useNativeOwner.js'
import { useComposedRefs } from '../../react/useComposedRefs.js'
import type { DistributiveOmit } from '../../internal/types.js'
import type { AccessibleName } from '../../internal/accessibleName.js'
import { requireAccessibleName } from '../../internal/accessibleName.js'
import type { ThemeStyle } from '../../themes/defineTheme.js'

export type FormErrors = { fields?: Record<string, string | undefined>; form?: string }
export type FormSubmitContext = {
  form: HTMLFormElement
  submitter: HTMLElement | null
  signal: AbortSignal
}
export type FormState = {
  errors: FormErrors
  pending: boolean
  focusInvalid: () => void
}
export type FormProps = Omit<ComponentProps<'form'>, 'children' | 'style' | 'noValidate'> &
  StateOwner<'errors', FormErrors> &
  AccessibleName & {
    children?: ReactNode | ((state: FormState) => ReactNode)
    style?: ThemeStyle
    'data-slot'?: string
    onErrorsChange?: (errors: FormErrors) => void
    validate?: (data: FormData) => FormErrors | void
    onSubmitValues?: (
      data: FormData,
      context: FormSubmitContext
    ) => FormErrors | void | Promise<FormErrors | void>
    submitErrorText?: string
  }
const emptyErrors: FormErrors = {}
const FormContext = createContext<FormState | null>(null)
export function useForm(): FormState | null {
  return useContext(FormContext)
}
function useRequiredForm() {
  const state = useForm()
  if (!state) throw new Error('Form parts must be inside Form.')
  return state
}
function namedError(errors: FormErrors, name: string) {
  const fields = errors.fields
  return fields && Object.hasOwn(fields, name) ? fields[name] : undefined
}
function hasErrors(errors: FormErrors) {
  return Boolean(errors.form || Object.values(errors.fields ?? {}).some(Boolean))
}
/** A validating control without a name (a compound family's visible input or JSON carrier) names its field with `data-form-name`. */
function fieldName(target: EventTarget | null) {
  const control = target as Partial<HTMLInputElement> | null
  if (typeof control?.name !== 'string') return ''
  return control.name || control.getAttribute?.('data-form-name') || ''
}
function equalErrors(left: FormErrors, right: FormErrors) {
  const entries = (errors: FormErrors) =>
    Object.entries(errors.fields ?? {})
      .filter(([, value]) => value)
      .sort(([a], [b]) => a.localeCompare(b))
  return (
    (left.form || '') === (right.form || '') &&
    JSON.stringify(entries(left)) === JSON.stringify(entries(right))
  )
}
type NativeControl = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement

function editValue(control: NativeControl) {
  if ('checked' in control) {
    if (control.type === 'checkbox' || control.type === 'radio') return control.checked
    if (control.type === 'file') return control.files
  } else if ('selectedOptions' in control && control.multiple)
    return JSON.stringify(Array.from(control.selectedOptions, option => option.value))
  return control.value
}
// Named controls can shadow native form properties, including ownerDocument and elements.
function formDocument(form: HTMLFormElement): Document {
  return Reflect.get(Node.prototype, 'ownerDocument', form)!
}
function controls(form: HTMLFormElement) {
  const elements: HTMLFormControlsCollection = Reflect.get(
    HTMLFormElement.prototype,
    'elements',
    form
  )
  return Array.from(elements).filter((element): element is NativeControl =>
    /^(INPUT|SELECT|TEXTAREA)$/.test(element.tagName)
  )
}
/** Native values stay in the browser or the application's form library. */
export function Form({
  children,
  errors: errorsProp,
  defaultErrors,
  onErrorsChange,
  validate,
  onSubmitValues,
  submitErrorText = 'Unable to save. Try again.',
  ref,
  className,
  onSubmit,
  onReset,
  onInput,
  onChange,
  ...props
}: FormProps) {
  requireAccessibleName('Form', props)
  const localRef = useRef<HTMLFormElement>(null)
  const composedRef = useComposedRefs(localRef, ref)
  const { value: errors, request: setErrors } = useControllableState({
    name: 'Form errors',
    value: errorsProp,
    defaultValue: defaultErrors,
    initialValue: emptyErrors,
    onChange: onErrorsChange,
    equal: equalErrors
  })
  const [pending, setPending] = useState(false)
  const operation = useRef<AbortController | null>(null)
  const revision = useRef(0)
  useEffect(() => () => operation.current?.abort(), [])
  const focusInvalid = useCallback(
    (next: FormErrors = errors) => {
      const form = localRef.current
      if (!form) return
      const target = controls(form).find(
        control =>
          !control.disabled &&
          control.type !== 'hidden' &&
          Boolean(
            namedError(next, fieldName(control)) ||
            (control.willValidate && !control.validity.valid) ||
            control.getAttribute('aria-invalid') === 'true'
          )
      )
      if (target) {
        const field = target.closest('[data-slot~="field"]')
        const replacement = field?.querySelector<HTMLElement>(
          'input:not([type="hidden"]):not([disabled]),textarea:not([disabled]),select:not([hidden]):not([disabled]),button[aria-haspopup]:not([disabled])'
        )
        ;(target.getClientRects().length ? target : replacement)?.focus()
      } else if (next.form) form.querySelector<HTMLElement>('[data-slot~="form-error"]')?.focus()
    },
    [errors]
  )
  const state: FormState = { errors, pending, focusInvalid: () => focusInvalid() }
  // Multiple endpoints can commit within one React event, before a controlled errors prop updates.
  const editedErrors = useRef<{ source: FormErrors; next: FormErrors } | null>(null)
  function edited(name: string) {
    revision.current++
    const old = editedErrors.current?.source === errors ? editedErrors.current.next : errors
    if (!old.form && !namedError(old, name)) return
    const fields = { ...old.fields }
    delete fields[name]
    const update = { source: errors, next: { fields } }
    editedErrors.current = update
    setErrors(update.next)
    queueMicrotask(() => {
      if (editedErrors.current === update) editedErrors.current = null
    })
  }

  function localEdit(event: SyntheticEvent<HTMLFormElement>) {
    const path = event.nativeEvent.composedPath()
    const target = (path[0] ?? event.target) as HTMLElement
    const form = event.currentTarget
    const inside = path.length ? path.includes(form) : target.closest?.('form') === form
    if (inside && (!('form' in target) || target.form === form)) edited(fieldName(target))
  }
  const observedValues = useRef(new WeakMap<Element, string | boolean | FileList | null>())
  const externalEdit = useEffectEvent(edited)
  useEffect(() => {
    const form = localRef.current
    if (!form) return
    const view = formDocument(form).defaultView
    if (!view) return
    const root = view.Node.prototype.getRootNode.call(form)
    const observe = (event: Event) => {
      const path = event.composedPath()
      const target = path[0]
      if (
        !(
          target instanceof view.HTMLInputElement ||
          target instanceof view.HTMLSelectElement ||
          target instanceof view.HTMLTextAreaElement
        ) ||
        target.form !== form ||
        path.includes(form)
      )
        return
      // An input can commit with a later change on blur, even after a new submit.
      const value = editValue(target)
      if (event.type === 'input') observedValues.current.set(target, value)
      else {
        const previous = observedValues.current.get(target)
        observedValues.current.delete(target)
        if (previous === value) return
      }
      externalEdit(fieldName(target))
    }
    root.addEventListener('input', observe, true)
    root.addEventListener('change', observe, true)
    return () => {
      root.removeEventListener('input', observe, true)
      root.removeEventListener('change', observe, true)
    }
  }, [])

  return (
    <FormContext.Provider value={state}>
      <form
        {...props}
        ref={composedRef}
        noValidate
        aria-busy={pending || props['aria-busy'] || undefined}
        data-slot={joinIds('form', props['data-slot'])}
        data-pending={pending ? '' : undefined}
        data-invalid={hasErrors(errors) ? '' : undefined}
        className={cn(
          'grid min-w-0 gap-[var(--rad-form-gap,var(--rad-spacing-group-gap,1rem))]',
          className
        )}
        onInput={event => {
          onInput?.(event)
          localEdit(event)
        }}
        onChange={event => {
          onChange?.(event)
          localEdit(event)
        }}
        onReset={event => {
          onReset?.(event)
          if (event.defaultPrevented) return
          observedValues.current = new WeakMap()
          operation.current?.abort()
          operation.current = null
          revision.current++
          setPending(false)
          setErrors(emptyErrors)
        }}
        onSubmit={event => {
          if (operation.current) {
            event.preventDefault()
            return
          }
          onSubmit?.(event)
          if (event.defaultPrevented) return
          const form = event.currentTarget
          const submitter = (event.nativeEvent as SubmitEvent).submitter
          const data = new FormData(form, submitter)
          const fields = controls(form)
          const nativeErrors: Record<string, string> = Object.create(null)
          let unnamedError: string | undefined
          if (!(submitter as HTMLButtonElement | null)?.formNoValidate) {
            for (const control of fields) {
              if (control.willValidate && !control.validity.valid) {
                const name = fieldName(control)
                if (name) nativeErrors[name] ??= control.validationMessage
                else unnamedError ??= control.validationMessage
              }
            }
          }
          const custom = validate?.(data) ?? emptyErrors
          const next = {
            form: custom.form || unnamedError,
            fields: { ...custom.fields, ...nativeErrors }
          }
          setErrors(next)
          if (hasErrors(next)) {
            event.preventDefault()
            formDocument(form).defaultView?.requestAnimationFrame(() => focusInvalid(next))
            return
          }
          if (!onSubmitValues) return
          event.preventDefault()
          // A focused field can change owners after typing and commit its submitted value on blur.
          const focusedEditor = fields.find(
            field =>
              field.matches(':focus') &&
              /^(text|textarea|search|email|url|tel|password|number|date|datetime-local|time|month|week)$/.test(
                field.type
              )
          )
          if (focusedEditor) observedValues.current.set(focusedEditor, editValue(focusedEditor))
          const controller = new AbortController()
          operation.current = controller
          const submittedRevision = revision.current
          setPending(true)
          void Promise.resolve()
            .then(() => onSubmitValues(data, { form, submitter, signal: controller.signal }))
            .catch(() => ({ form: submitErrorText }))
            .then(result => {
              if (controller.signal.aborted || submittedRevision !== revision.current) return
              const next = result ?? emptyErrors
              setErrors(next)
              if (hasErrors(next))
                formDocument(form).defaultView?.requestAnimationFrame(() => focusInvalid(next))
            })
            .finally(() => {
              if (operation.current !== controller) return
              operation.current = null
              if (!controller.signal.aborted) setPending(false)
            })
        }}
      >
        {typeof children === 'function' ? <FormChildren render={children} /> : children}
      </form>
    </FormContext.Provider>
  )
}
function FormChildren({ render }: { render: (state: FormState) => ReactNode }) {
  return render(useRequiredForm())
}
const FormFieldOwner = createContext<{ name: string; hasError: boolean } | null>(null)

/** Internal binding for compound controls that render their own named fields. */
export function useFormFieldError(name?: string) {
  const form = useForm()
  const outer = useContext(FormFieldOwner)
  const ownsField = outer !== null && outer.name === name
  return {
    error: !ownsField && form && name ? namedError(form.errors, name) : undefined,
    shownByParent: ownsField && outer.hasError
  }
}

export type FormFieldProps = DistributiveOmit<FieldProps, 'name'> & { name: string }
/** Name matches the real input's name; Field retains label and error relationships. */
export function FormField({ name, error, ...props }: FormFieldProps) {
  const { errors } = useRequiredForm()
  const feedback = error ?? namedError(errors, name)
  return (
    <FormFieldOwner.Provider value={{ name, hasError: hasFieldContent(feedback) }}>
      <Field
        {...props}
        error={feedback}
        data-slot={joinIds('form-field', props['data-slot'])}
      />
    </FormFieldOwner.Provider>
  )
}
export type FormErrorProps = Omit<AlertProps, 'children' | 'tabIndex'>
export function FormError(props: FormErrorProps) {
  const { errors } = useRequiredForm()
  return errors.form ? (
    <Alert
      {...props}
      tone={props.tone ?? 'danger'}
      announce={props.announce ?? 'assertive'}
      tabIndex={-1}
      data-slot={joinIds('form-error', props['data-slot'])}
    >
      {errors.form}
    </Alert>
  ) : null
}
