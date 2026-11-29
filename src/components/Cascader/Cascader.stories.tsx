import type { Meta, StoryObj } from '@storybook/react-vite'
import { Field } from '../Field/Field.js'
import { LocaleProvider } from '../LocaleProvider/LocaleProvider.js'
import type { TreeItem } from '../Tree/treeModel.js'
import { Cascader } from './Cascader.js'

const destinations: readonly TreeItem[] = [
  {
    value: 'canada',
    label: 'Canada',
    children: [
      {
        value: 'british-columbia',
        label: 'British Columbia',
        children: [
          { value: 'vancouver', label: 'Vancouver' },
          { value: 'victoria', label: 'Victoria' }
        ]
      },
      {
        value: 'ontario',
        label: 'Ontario',
        children: [{ value: 'toronto', label: 'Toronto' }]
      }
    ]
  },
  {
    value: 'japan',
    label: 'Japan',
    children: [
      {
        value: 'kansai',
        label: 'Kansai',
        children: [{ value: 'kyoto', label: 'Kyoto' }]
      }
    ]
  }
]

const archive: readonly TreeItem[] = [
  {
    value: 'archive',
    label: 'Archive',
    loadChildren: signal =>
      new Promise(resolve => {
        const timer = setTimeout(
          () =>
            resolve([
              { value: '2025', label: '2025' },
              { value: '2026', label: '2026' }
            ]),
          400
        )
        signal.addEventListener('abort', () => clearTimeout(timer), { once: true })
      })
  }
]

const fieldStyle = { width: 'min(20rem, calc(100vw - 2rem))', maxWidth: '100%' }
const meta = {
  title: 'Components/Cascader',
  component: Cascader,
  args: {
    'aria-label': 'Delivery city',
    placeholder: 'Choose a city',
    items: destinations,
    columnLabels: ['Country', 'Region', 'City'],
    controlSize: 'medium'
  },
  argTypes: {
    controlSize: { control: 'inline-radio', options: ['small', 'medium', 'large'] }
  },
  render: ({ 'aria-label': label, ...args }) => (
    <Field
      label={label}
      style={fieldStyle}
    >
      <Cascader {...args} />
    </Field>
  )
} satisfies Meta<typeof Cascader>
export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

export const FindAnArchivedDocument: Story = {
  name: 'Load a column',
  args: {
    'aria-label': 'Archive year',
    placeholder: 'Choose a year',
    items: archive,
    columnLabels: ['Collection', 'Year'],
    loadingText: 'Loading years…'
  }
}

export const ChooseADestinationInHebrew: Story = {
  name: 'Right to left',
  render: () => (
    <LocaleProvider locale="he-IL">
      <Field
        label="יעד למשלוח"
        style={fieldStyle}
      >
        <Cascader
          placeholder="בחירת עיר"
          items={[
            {
              value: 'israel',
              label: 'ישראל',
              children: [
                { value: 'haifa', label: 'חיפה' },
                { value: 'jerusalem', label: 'ירושלים' }
              ]
            }
          ]}
        />
      </Field>
    </LocaleProvider>
  )
}
