import { useEffect, useRef, useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { Button } from '../Button/Button.js'
import {
  EmptyState,
  EmptyStateActions,
  EmptyStateDescription,
  EmptyStateIcon,
  EmptyStateTitle,
  type EmptyStateProps
} from './EmptyState.js'

// Font Awesome Free 6.7.2 by Fonticons, Inc. (https://fontawesome.com).
// CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/).
const folderOpenIcon = (
  <svg
    viewBox="0 0 576 512"
    fill="currentColor"
  >
    <path d="M88.7 223.8L0 375.8 0 96C0 60.7 28.7 32 64 32l117.5 0c17 0 33.3 6.7 45.3 18.7l26.5 26.5c12 12 28.3 18.7 45.3 18.7L416 96c35.3 0 64 28.7 64 64l0 32-336 0c-22.8 0-43.8 12.1-55.3 31.8zm27.6 16.1C122.1 230 132.6 224 144 224l400 0c11.5 0 22 6.1 27.7 16.1s5.7 22.2-.1 32.1l-112 192C453.9 474 443.4 480 432 480L32 480c-11.5 0-22-6.1-27.7-16.1s-5.7-22.2 .1-32.1l112-192z" />
  </svg>
)

const searchIcon = (
  <svg
    viewBox="0 0 512 512"
    fill="currentColor"
  >
    <path d="M416 208c0 45.9-14.9 88.3-40 122.7L502.6 457.4c12.5 12.5 12.5 32.8 0 45.3s-32.8 12.5-45.3 0L330.7 376c-34.4 25.2-76.8 40-122.7 40C93.1 416 0 322.9 0 208S93.1 0 208 0S416 93.1 416 208zM208 352a144 144 0 1 0 0-288 144 144 0 1 0 0 288z" />
  </svg>
)

const errorIcon = (
  <svg
    viewBox="0 0 512 512"
    fill="currentColor"
  >
    <path d="M256 512A256 256 0 1 0 256 0a256 256 0 1 0 0 512zm0-384c13.3 0 24 10.7 24 24l0 112c0 13.3-10.7 24-24 24s-24-10.7-24-24l0-112c0-13.3 10.7-24 24-24zM224 352a32 32 0 1 1 64 0 32 32 0 1 1 -64 0z" />
  </svg>
)

const meta = {
  title: 'Components/EmptyState',
  component: EmptyState,
  args: { tone: 'neutral' },
  parameters: { layout: 'padded', controls: { include: ['tone'] } },
  decorators: [
    Story => (
      <div style={{ width: '100%', maxWidth: '28rem', marginInline: 'auto' }}>
        <Story />
      </div>
    )
  ]
} satisfies Meta<typeof EmptyState>

export default meta
type Story = StoryObj<typeof meta>

function FirstProject({ tone }: Pick<EmptyStateProps, 'tone'>) {
  const [created, setCreated] = useState(false)
  const project = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    if (created) project.current?.focus()
  }, [created])

  return created ? (
    <h2
      ref={project}
      tabIndex={-1}
    >
      Reader study
    </h2>
  ) : (
    <EmptyState tone={tone}>
      <EmptyStateIcon>{folderOpenIcon}</EmptyStateIcon>
      <EmptyStateTitle>No projects yet</EmptyStateTitle>
      <EmptyStateDescription>Keep participants and reports together.</EmptyStateDescription>
      <EmptyStateActions>
        <Button onClick={() => setCreated(true)}>Create project</Button>
      </EmptyStateActions>
    </EmptyState>
  )
}

export const Default: Story = { render: args => <FirstProject tone={args.tone} /> }

export const NoResults: Story = {
  render: args => (
    <EmptyState
      tone={args.tone}
      variant="no-results"
    >
      <EmptyStateIcon>{searchIcon}</EmptyStateIcon>
      <EmptyStateTitle>No matching projects</EmptyStateTitle>
      <EmptyStateDescription>Try a different project name.</EmptyStateDescription>
    </EmptyState>
  )
}

export const Error: Story = {
  args: { tone: 'danger' },
  render: args => (
    <EmptyState
      tone={args.tone}
      variant="error"
    >
      <EmptyStateIcon>{errorIcon}</EmptyStateIcon>
      <EmptyStateTitle>Projects unavailable</EmptyStateTitle>
      <EmptyStateDescription>Try again in a moment.</EmptyStateDescription>
    </EmptyState>
  )
}
