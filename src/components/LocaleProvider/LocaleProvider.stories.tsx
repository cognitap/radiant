import type { Meta, StoryObj } from '@storybook/react-vite'
import { getLocaleAttributes } from '../../internal/locale.js'
import { Field } from '../Field/Field.js'
import { NumberField } from '../NumberField/NumberField.js'
import { NumberFormatter } from '../NumberFormatter/NumberFormatter.js'
import { LocaleProvider } from './LocaleProvider.js'

const amountLabels: Record<string, { label: string; increment: string; decrement: string }> = {
  'en-GB': { label: 'Amount', increment: 'Increase amount', decrement: 'Decrease amount' },
  'fr-FR': { label: 'Montant', increment: 'Augmenter le montant', decrement: 'Réduire le montant' },
  'ar-EG': { label: 'المبلغ', increment: 'زيادة المبلغ', decrement: 'تقليل المبلغ' }
}

function AmountField({ locale }: { locale: string }) {
  const { label, increment, decrement } = amountLabels[locale] ?? amountLabels['en-GB']
  return (
    <Field label={label}>
      <NumberField
        defaultValue={1234.5}
        incrementLabel={increment}
        decrementLabel={decrement}
      />
    </Field>
  )
}

const meta = {
  component: LocaleProvider,
  args: { locale: 'en-GB' },
  argTypes: { locale: { control: 'select', options: Object.keys(amountLabels) } },
  parameters: { controls: { include: ['locale'] } },
  render: args => (
    <LocaleProvider {...args}>
      <AmountField locale={args.locale ?? 'en-GB'} />
    </LocaleProvider>
  )
} satisfies Meta<typeof LocaleProvider>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

export const CompareRegionalAmounts: Story = {
  name: 'Nested locales',
  parameters: { controls: { disable: true } },
  render: () => (
    <LocaleProvider locale="ar-EG">
      <div className="grid gap-4">
        <AmountField locale="ar-EG" />
        <LocaleProvider locale="fr-FR">
          <AmountField locale="fr-FR" />
        </LocaleProvider>
      </div>
    </LocaleProvider>
  )
}

export const PublishAPriceList: Story = {
  name: 'Document scope',
  parameters: { controls: { disable: true } },
  render: () => {
    const locale = 'de-DE'
    return (
      <p {...getLocaleAttributes(locale)}>
        <LocaleProvider
          locale={locale}
          scope="document"
        >
          Preis{' '}
          <NumberFormatter
            value={1234.5}
            options={{ style: 'currency', currency: 'EUR' }}
          />
        </LocaleProvider>
      </p>
    )
  }
}
