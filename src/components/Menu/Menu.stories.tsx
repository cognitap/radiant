import { useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import {
  Button,
  Menu,
  MenuCheckboxItem,
  MenuContent,
  MenuItem,
  MenuPortal,
  MenuRadioGroup,
  MenuRadioItem,
  MenuSeparator,
  MenuSub,
  MenuSubContent,
  MenuSubTrigger,
  MenuTrigger
} from '../../index.js'

function FileActions({ dir = 'ltr' }: { dir?: 'ltr' | 'rtl' }) {
  const [message, setMessage] = useState('')

  return (
    <div
      className="grid justify-items-start gap-2"
      dir={dir}
    >
      <span>Project brief</span>
      <Menu>
        <MenuTrigger
          variant="outline"
          tone="neutral"
        >
          File actions
        </MenuTrigger>
        <MenuPortal>
          <MenuContent style={{ '--rad-menu-width': 'min(12rem, 55vw)' }}>
            <MenuItem onSelect={() => setMessage('Copy created.')}>Duplicate</MenuItem>
            <MenuCheckboxItem>Pin file</MenuCheckboxItem>
            <MenuSub>
              <MenuSubTrigger>Move to</MenuSubTrigger>
              <MenuSubContent>
                <MenuItem onSelect={() => setMessage('Moved to Design.')}>Design</MenuItem>
                <MenuItem onSelect={() => setMessage('Moved to Drafts.')}>Drafts</MenuItem>
              </MenuSubContent>
            </MenuSub>
            <MenuSeparator />
            <MenuItem disabled>Archive</MenuItem>
          </MenuContent>
        </MenuPortal>
      </Menu>
      <output>{message}</output>
    </div>
  )
}

const meta = {
  title: 'Components/Menu',
  component: FileActions,
  args: { dir: 'ltr' },
  argTypes: { dir: { control: 'inline-radio', options: ['ltr', 'rtl'] } }
} satisfies Meta<typeof FileActions>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

function SortMenu() {
  const [open, setOpen] = useState(false)
  const [sort, setSort] = useState('Newest first')

  return (
    <div className="flex flex-wrap gap-2">
      <Menu
        open={open}
        onOpenChange={setOpen}
      >
        <MenuTrigger
          variant="outline"
          tone="neutral"
        >
          Sort by
        </MenuTrigger>
        <MenuContent>
          <MenuItem onSelect={() => setSort('Newest first')}>Newest first</MenuItem>
          <MenuItem onSelect={() => setSort('Oldest first')}>Oldest first</MenuItem>
        </MenuContent>
      </Menu>
      <Button
        variant="ghost"
        tone="neutral"
        onClick={() => setOpen(true)}
      >
        Open sort menu
      </Button>
      <output className="basis-full">{sort}</output>
    </div>
  )
}

export const Controlled: Story = {
  parameters: { controls: { disable: true } },
  render: () => <SortMenu />
}

export const ViewOptions: Story = {
  parameters: { controls: { disable: true } },
  render: () => (
    <Menu>
      <MenuTrigger
        variant="outline"
        tone="neutral"
      >
        View options
      </MenuTrigger>
      <MenuContent>
        <MenuCheckboxItem defaultChecked>Show grid</MenuCheckboxItem>
        <MenuSeparator />
        <MenuRadioGroup
          aria-label="Layout"
          defaultValue="list"
        >
          <MenuRadioItem value="list">List</MenuRadioItem>
          <MenuRadioItem value="grid">Grid</MenuRadioItem>
        </MenuRadioGroup>
      </MenuContent>
    </Menu>
  )
}
