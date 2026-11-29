import type { Meta, StoryObj } from '@storybook/react-vite'
import { useRef, useState } from 'react'
import { Button, Tag, type TagProps } from '../../index.js'

type TagOptions = Pick<TagProps, 'tone' | 'disabled' | 'pending'> & { dir?: 'ltr' | 'rtl' }
const initialTags = ['Design', 'Research']

function RemoveTags({ dir, ...options }: TagOptions) {
  const [tags, setTags] = useState(initialTags)
  const [status, setStatus] = useState('')
  const restore = useRef<HTMLButtonElement>(null)

  return (
    <div dir={dir}>
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.5rem' }}>
        {tags.map(tag => (
          <Tag
            key={tag}
            {...options}
            removeLabel={`Remove ${tag}`}
            onRemove={() => {
              restore.current?.focus()
              setTags(current => current.filter(value => value !== tag))
              setStatus(`Removed ${tag}.`)
            }}
          >
            {tag}
          </Tag>
        ))}
        <Button
          ref={restore}
          variant="ghost"
          controlSize="small"
          onClick={() => {
            setTags(initialTags)
            setStatus('Tags restored.')
          }}
        >
          Restore tags
        </Button>
      </div>
      <output>{status}</output>
    </div>
  )
}

const meta = {
  title: 'Components/Tag',
  args: { tone: 'neutral', disabled: false, pending: false, dir: 'ltr' },
  argTypes: {
    tone: { control: 'inline-radio', options: ['accent', 'neutral', 'warning', 'danger'] },
    dir: { control: 'inline-radio', options: ['ltr', 'rtl'] }
  },
  render: args => <RemoveTags {...args} />
} satisfies Meta<TagOptions>

export default meta
type Story = StoryObj<typeof meta>
export const Default: Story = {}
