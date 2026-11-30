import { useState } from 'react'
import {
  Button,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  type TabsProps
} from '../../src/index.js'
import { MotionProvider } from '../../src/motion/react.js'

type ExampleProps = Pick<
  TabsProps,
  'activationMode' | 'orientation' | 'loop' | 'disabled' | 'controlSize' | 'onValueChange'
> & { dir?: 'ltr' | 'rtl'; disabledActivity?: boolean; value?: string; dragToSelect?: boolean }

export function TabsExample({ disabledActivity, value, dragToSelect, ...props }: ExampleProps) {
  const selection = value === undefined ? { defaultValue: 'overview' } : { value }
  return (
    <Tabs
      {...props}
      {...selection}
      style={{ width: 'min(24rem, 100%)' }}
    >
      <MotionProvider>
        <TabsList
          aria-label="Project sections"
          dragToSelect={dragToSelect}
        >
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger
            value="activity"
            disabled={disabledActivity}
          >
            Activity
          </TabsTrigger>
          <TabsTrigger value="files">Files</TabsTrigger>
        </TabsList>
      </MotionProvider>
      <TabsContent value="overview">Project details</TabsContent>
      <TabsContent value="activity">Recent changes</TabsContent>
      <TabsContent value="files">Project files</TabsContent>
    </Tabs>
  )
}

export function TabsControlledExample() {
  const [section, setSection] = useState('overview')
  return (
    <div style={{ display: 'grid', gap: '1rem', justifyItems: 'start' }}>
      <TabsExample
        value={section}
        onValueChange={setSection}
      />
      <Button
        variant="outline"
        onClick={() => setSection('files')}
      >
        Show files
      </Button>
    </div>
  )
}

const overflowMonths = ['January', 'February', 'March', 'April', 'May', 'June']

export function TabsOverflowExample({
  dir,
  months = overflowMonths
}: {
  dir?: 'ltr' | 'rtl'
  months?: string[]
}) {
  return (
    <Tabs
      defaultValue={months[0]!}
      dir={dir}
      style={{ maxWidth: '22.5rem' }}
    >
      <TabsList aria-label="Monthly reports">
        {months.map(month => (
          <TabsTrigger
            key={month}
            value={month}
          >
            {month}
          </TabsTrigger>
        ))}
      </TabsList>
      {months.map(month => (
        <TabsContent
          key={month}
          value={month}
        >
          {month} report
        </TabsContent>
      ))}
    </Tabs>
  )
}
