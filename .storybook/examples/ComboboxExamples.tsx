import { useEffect, useState } from 'react'
import { Combobox, Field, type ComboboxOption, type ComboboxProps } from '../../src/index.js'

export const cityOptions: ComboboxOption[] = [
  { value: 'amsterdam', label: 'Amsterdam' },
  { value: 'berlin', label: 'Berlin' },
  { value: 'budapest', label: 'Budapest' },
  { value: 'copenhagen', label: 'Copenhagen' },
  { value: 'lisbon', label: 'Lisbon', disabled: true },
  { value: 'london', label: 'London' },
  { value: 'oslo', label: 'Oslo' },
  { value: 'paris', label: 'Paris' },
  { value: 'rome', label: 'Rome' },
  { value: 'stockholm', label: 'Stockholm' },
  { value: 'vienna', label: 'Vienna' }
]

/** The application owns request timing, cancellation, response ordering and the selected label. */
export type ComboboxExampleOptions = Pick<
  ComboboxProps,
  'controlSize' | 'disabled' | 'readOnly' | 'required'
>

export function ComboboxAsyncExample(options: ComboboxExampleOptions) {
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState<ComboboxOption | undefined>(cityOptions[2])
  const [result, setResult] = useState<{
    query: string
    items: ComboboxOption[]
    loading: boolean
    error?: string
  }>({ query: '', items: [], loading: true })
  useEffect(() => {
    // The delayed lookup stands in for fetch; cleanup prevents stale results from winning.
    let current = true

    const timer = setTimeout(() => {
      if (!current) return
      if (query.toLowerCase() === 'error')
        setResult({
          query,
          items: [],
          loading: false,
          error: 'Cities could not be loaded. Change your search to try again.'
        })
      else
        setResult({
          query,
          items: cityOptions.filter(item =>
            String(item.label).toLowerCase().includes(query.toLowerCase())
          ),
          loading: false
        })
    }, 650)
    return () => {
      current = false
      clearTimeout(timer)
    }
  }, [query])
  return (
    <div style={{ width: 'min(24rem,100%)' }}>
      <Field
        label="City"
        description="Search for a city, or type “error” to see a failed request."
      >
        <Combobox
          {...options}
          items={result.items}
          filter={null}
          query={query}
          onQueryChange={setQuery}
          value={selected?.value ?? null}
          selectedItem={selected}
          onValueChange={next =>
            setSelected(next === null ? undefined : result.items.find(item => item.value === next))
          }
          loading={result.loading || result.query !== query}
          errorText={result.query === query ? result.error : undefined}
        />
      </Field>
    </div>
  )
}
