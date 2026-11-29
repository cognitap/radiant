import { useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import {
  Button,
  Menubar,
  MenubarCheckboxItem,
  MenubarContent,
  MenubarItem,
  MenubarMenu,
  MenubarPortal,
  MenubarTrigger
} from '../../index.js'

function DocumentCommands({ dir = 'ltr' }: { dir?: 'ltr' | 'rtl' }) {
  const [saved, setSaved] = useState(false)
  const [showCount, setShowCount] = useState(true)
  const [message, setMessage] = useState('')

  return (
    <div
      className="grid justify-items-start gap-2"
      dir={dir}
    >
      <Menubar aria-label="Document commands">
        <MenubarMenu value="file">
          <MenubarTrigger>File</MenubarTrigger>
          <MenubarPortal>
            <MenubarContent>
              <MenubarItem
                onSelect={() => {
                  setSaved(true)
                  setMessage('Draft saved.')
                }}
              >
                Save
              </MenubarItem>
            </MenubarContent>
          </MenubarPortal>
        </MenubarMenu>
        <MenubarMenu value="edit">
          <MenubarTrigger>Edit</MenubarTrigger>
          <MenubarPortal>
            <MenubarContent>
              <MenubarItem
                disabled={!saved}
                onSelect={() => {
                  setSaved(false)
                  setMessage('Save undone.')
                }}
              >
                Undo save
              </MenubarItem>
            </MenubarContent>
          </MenubarPortal>
        </MenubarMenu>
        <MenubarMenu value="view">
          <MenubarTrigger>View</MenubarTrigger>
          <MenubarPortal>
            <MenubarContent>
              <MenubarCheckboxItem
                checked={showCount}
                onCheckedChange={setShowCount}
              >
                Word count
              </MenubarCheckboxItem>
            </MenubarContent>
          </MenubarPortal>
        </MenubarMenu>
      </Menubar>
      <p className="m-0">Review the draft before Friday.</p>
      {showCount && <small>5 words</small>}
      <output>{message}</output>
    </div>
  )
}

const meta = {
  title: 'Components/Menubar',
  component: DocumentCommands,
  args: { dir: 'ltr' },
  argTypes: { dir: { control: 'inline-radio', options: ['ltr', 'rtl'] } },
  parameters: { controls: { include: ['dir'] } }
} satisfies Meta<typeof DocumentCommands>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

function ControlledBar() {
  const [openMenu, setOpenMenu] = useState<string | null>(null)
  const [zoom, setZoom] = useState(100)

  return (
    <div className="grid justify-items-start gap-2">
      <Menubar
        aria-label="Viewer commands"
        value={openMenu}
        onValueChange={setOpenMenu}
      >
        <MenubarMenu value="view">
          <MenubarTrigger>View</MenubarTrigger>
          <MenubarContent>
            <MenubarItem onSelect={() => setZoom(100)}>Fit page</MenubarItem>
          </MenubarContent>
        </MenubarMenu>
        <MenubarMenu value="zoom">
          <MenubarTrigger>Zoom</MenubarTrigger>
          <MenubarContent>
            <MenubarItem onSelect={() => setZoom(current => current + 25)}>Zoom in</MenubarItem>
          </MenubarContent>
        </MenubarMenu>
      </Menubar>
      <Button
        variant="outline"
        tone="neutral"
        onClick={() => setOpenMenu('zoom')}
      >
        Open Zoom menu
      </Button>
      <output>{zoom}%</output>
    </div>
  )
}

export const Controlled: Story = {
  parameters: { controls: { disable: true } },
  render: () => <ControlledBar />
}
