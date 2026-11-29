import type { Meta, StoryObj } from '@storybook/react-vite'
import { Field } from '../Field/Field.js'
import { LocaleProvider } from '../LocaleProvider/LocaleProvider.js'
import { DateField } from './DateField.js'

const meta = {
  title: 'Components/DateField',
  component: DateField,
  render: args => (
    <Field label="Invoice date">
      <DateField {...args} />
    </Field>
  )
} satisfies Meta<typeof DateField>
export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

export const LocalizedInvoiceDate: Story = {
  name: 'Day-first date',
  args: { defaultValue: '2028-02-29' },
  render: args => (
    <LocaleProvider locale="fr-FR">
      <Field label="Date de facturation">
        <DateField {...args} />
      </Field>
    </LocaleProvider>
  )
}

export const HungarianDate: Story = {
  args: { defaultValue: '2028-01-31' },
  render: args => (
    <LocaleProvider locale="hu-HU">
      <Field label="Számla dátuma">
        <DateField {...args} />
      </Field>
    </LocaleProvider>
  )
}
