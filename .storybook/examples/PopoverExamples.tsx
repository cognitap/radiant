/* oxlint-disable jsx-a11y/prefer-tag-over-role -- Popover content takes its caller-chosen dialog role. */
import { useRef, useState } from 'react'
import {
  Button,
  Checkbox,
  Field,
  Input,
  Popover,
  PopoverClose,
  PopoverContent,
  PopoverPortal,
  PopoverTrigger,
  type PopoverContentProps
} from '../../src/index.js'

export function PopoverExample({
  dir,
  ...content
}: Pick<PopoverContentProps, 'side' | 'align'> & { dir?: 'ltr' | 'rtl' }) {
  return (
    <div dir={dir}>
      <Popover>
        <PopoverTrigger
          variant="outline"
          tone="neutral"
        >
          Delivery details
        </PopoverTrigger>
        <PopoverPortal>
          <PopoverContent {...content}>
            <p style={{ margin: 0 }}>Standard delivery takes three to five business days.</p>
            <PopoverClose
              variant="ghost"
              tone="neutral"
              controlSize="small"
              style={{ justifySelf: 'end' }}
            >
              Got it
            </PopoverClose>
          </PopoverContent>
        </PopoverPortal>
      </Popover>
    </div>
  )
}

export function DeliveryTimePopover() {
  const [open, setOpen] = useState(false)
  const [time, setTime] = useState('09:00')
  const input = useRef<HTMLInputElement>(null)
  return (
    <div className="grid gap-3">
      <output className="m-0">Daily report delivery: {time}.</output>
      <Popover
        open={open}
        onOpenChange={setOpen}
      >
        <PopoverTrigger variant="outline">Change delivery time</PopoverTrigger>
        <PopoverPortal>
          <PopoverContent
            role="dialog"
            aria-label="Report delivery time"
            initialFocusRef={input}
          >
            <form
              className="grid gap-3"
              onSubmit={event => {
                event.preventDefault()
                setTime(String(new FormData(event.currentTarget).get('time')))
                setOpen(false)
              }}
            >
              <Field label="Delivery time">
                <Input
                  ref={input}
                  name="time"
                  type="time"
                  defaultValue={time}
                  required
                />
              </Field>
              <div className="flex flex-wrap justify-end gap-2">
                <PopoverClose
                  variant="ghost"
                  tone="neutral"
                >
                  Cancel
                </PopoverClose>
                <Button type="submit">Save time</Button>
              </div>
            </form>
          </PopoverContent>
        </PopoverPortal>
      </Popover>
    </div>
  )
}

export function PinnablePopover() {
  const [open, setOpen] = useState(false)
  const [pinned, setPinned] = useState(false)
  return (
    <Popover
      open={open}
      onOpenChange={next => {
        if (next || !pinned) setOpen(next)
      }}
    >
      <PopoverTrigger
        variant="outline"
        tone="neutral"
      >
        Price breakdown
      </PopoverTrigger>
      <PopoverPortal>
        <PopoverContent
          role="dialog"
          aria-label="Price breakdown"
        >
          <p className="m-0">Delivery costs $4.50.</p>
          <Checkbox
            label="Keep open"
            checked={pinned}
            onChange={event => setPinned(event.currentTarget.checked)}
          />
          <Button
            variant="ghost"
            tone="neutral"
            onClick={() => {
              setPinned(false)
              setOpen(false)
            }}
          >
            Done
          </Button>
        </PopoverContent>
      </PopoverPortal>
    </Popover>
  )
}
