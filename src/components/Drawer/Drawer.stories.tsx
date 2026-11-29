import { useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { MotionProvider } from '../../motion/react.js'
import {
  Button,
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerTitle,
  DrawerTrigger,
  Field,
  Input
} from '../../index.js'

const meta = {
  title: 'Components/Drawer',
  component: Drawer,
  decorators: [
    Story => (
      <MotionProvider>
        <Story />
      </MotionProvider>
    )
  ]
} satisfies Meta<typeof Drawer>

export default meta
type Story = StoryObj

function ProjectSettings({ inset }: { inset?: boolean }) {
  const [name, setName] = useState('Atlas')

  return (
    <div className="grid justify-items-start gap-3">
      <output>Project: {name}</output>
      <Drawer>
        <DrawerTrigger
          variant="outline"
          tone="neutral"
        >
          Project settings
        </DrawerTrigger>
        <DrawerContent inset={inset}>
          <div className="flex items-center justify-between gap-2">
            <DrawerTitle>Project settings</DrawerTitle>
            <DrawerClose
              aria-label="Close settings"
              variant="ghost"
              tone="neutral"
              controlSize="small"
            />
          </div>
          <form
            className="grid gap-3"
            method="dialog"
            onSubmit={event => setName(String(new FormData(event.currentTarget).get('name')))}
          >
            <Field label="Project name">
              <Input
                name="name"
                defaultValue={name}
                required
              />
            </Field>
            <Button
              style={{ justifySelf: 'start' }}
              type="submit"
            >
              Save
            </Button>
          </form>
        </DrawerContent>
      </Drawer>
    </div>
  )
}

export const Default: Story = { render: () => <ProjectSettings /> }

export const Inset: Story = { render: () => <ProjectSettings inset /> }

function OrderSummary({ inset }: { inset?: boolean }) {
  return (
    <Drawer>
      <DrawerTrigger
        variant="outline"
        tone="neutral"
      >
        Order summary
      </DrawerTrigger>
      <DrawerContent
        side="bottom"
        inset={inset}
        style={{ '--rad-drawer-size': '16rem' }}
      >
        <DrawerTitle>Order summary</DrawerTitle>
        <p className="m-0">Two notebooks · €16</p>
        <DrawerClose style={{ justifySelf: 'end' }}>Done</DrawerClose>
      </DrawerContent>
    </Drawer>
  )
}

export const Bottom: Story = { render: () => <OrderSummary /> }

export const InsetBottom: Story = { render: () => <OrderSummary inset /> }
