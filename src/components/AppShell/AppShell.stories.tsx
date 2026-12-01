import type { Meta, StoryObj } from '@storybook/react-vite'
import { AppShellWorkspace } from '../../../.storybook/examples/AppShellExamples.js'
import { MotionProvider } from '../../motion/react.js'

const controls = ['Narrow preview', 'Direction', 'Start collapsed']
const meta = {
  title: 'Components/AppShell',
  component: AppShellWorkspace,
  args: { narrow: false, dir: 'ltr', defaultCollapsed: false },
  argTypes: {
    narrow: { name: 'Narrow preview', control: 'boolean' },
    dir: { name: 'Direction', control: 'inline-radio', options: ['ltr', 'rtl'] },
    defaultCollapsed: { name: 'Start collapsed', control: 'boolean' }
  },
  parameters: {
    layout: 'fullscreen',
    controls: { include: controls },
    docs: { controls: { include: controls } }
  },
  render: args => (
    <div style={{ boxSizing: 'border-box', width: '100%', maxWidth: '60rem', padding: '1rem' }}>
      <MotionProvider>
        <AppShellWorkspace
          key={String(args.defaultCollapsed)}
          {...args}
        />
      </MotionProvider>
    </div>
  )
} satisfies Meta<typeof AppShellWorkspace>

export default meta
export const Default: StoryObj<typeof meta> = {}
