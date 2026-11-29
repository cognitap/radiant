import { useState } from 'react'
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Field,
  Select,
  type SelectOption
} from '../../src/index.js'
import { MotionProvider } from '../../src/motion/react.js'

export const workspaceOptions: readonly SelectOption[] = [
  { value: 'personal', label: 'Personal', textValue: 'Personal' },
  { value: 'studio', label: 'Studio', textValue: 'Studio' },
  { value: 'archive', label: 'Archive · unavailable', textValue: 'Archive', disabled: true },
  { value: 'team', label: 'Team', textValue: 'Team' }
]

export function SelectSettingsExample() {
  const [saved, setSaved] = useState('No changes saved')
  return (
    <MotionProvider>
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle level={2}>Your workspace</CardTitle>
          <CardDescription>Choose where new ideas land.</CardDescription>
        </CardHeader>
        <CardContent>
          <form
            className="grid gap-5"
            onSubmit={event => {
              event.preventDefault()
              setSaved(`Saved to ${new FormData(event.currentTarget).get('workspace')}`)
            }}
          >
            <Field
              label="Default workspace"
              description="You can move an idea later."
              required
            >
              <Select
                items={workspaceOptions}
                name="workspace"
                defaultValue="studio"
              />
            </Field>
            <Field
              label="Weekly digest"
              description="Your inbox, at your pace."
            >
              <Select
                items={[
                  { value: 'daily', label: 'Every day' },
                  { value: 'weekly', label: 'Once a week' },
                  { value: 'never', label: 'No email' }
                ]}
                name="digest"
                defaultValue="weekly"
              />
            </Field>
            <div className="flex flex-wrap gap-2">
              <Button type="submit">Save preferences</Button>
              <Button
                type="reset"
                variant="ghost"
              >
                Reset
              </Button>
            </div>
            <output className="text-sm">{saved}</output>
          </form>
        </CardContent>
      </Card>
    </MotionProvider>
  )
}
