import { useId } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { Button } from '../Button/Button.js'
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardLink,
  CardTitle,
  type CardHeadingLevel,
  type CardProps
} from './Card.js'

type CardStoryArgs = Pick<CardProps, 'padding'> & {
  showHeader: boolean
  title: string
  description: string
  headingLevel: CardHeadingLevel
  showContent: boolean
  content: string
  showFooter: boolean
  actionLabel: string
}

const storySize = { width: 'min(24rem, calc(100vw - 2rem))', maxWidth: '100%' }
// Storybook filters controls by their display names when those are set.
const controls = [
  'Padding',
  'Show header',
  'Title',
  'Description',
  'Heading level',
  'Show body',
  'Body text',
  'Show footer',
  'Action label'
]

const meta = {
  title: 'Components/Card',
  component: Card,
  args: {
    padding: 'normal',
    showHeader: true,
    title: 'Kiln schedule',
    description: 'Ceramics studio',
    headingLevel: 2,
    showContent: true,
    content: 'The glaze fires overnight. Unload the shelves after 9 a.m.',
    showFooter: true,
    actionLabel: 'Pin note'
  },
  argTypes: {
    padding: { name: 'Padding', control: 'inline-radio', options: ['tight', 'normal', 'airy'] },
    showHeader: { name: 'Show header', control: 'boolean', table: { category: 'Header' } },
    title: { name: 'Title', control: 'text', table: { category: 'Header' } },
    description: { name: 'Description', control: 'text', table: { category: 'Header' } },
    headingLevel: {
      name: 'Heading level',
      control: 'select',
      options: [1, 2, 3, 4, 5, 6],
      table: { category: 'Header' }
    },
    showContent: { name: 'Show body', control: 'boolean', table: { category: 'Body' } },
    content: { name: 'Body text', control: 'text', table: { category: 'Body' } },
    showFooter: { name: 'Show footer', control: 'boolean', table: { category: 'Footer' } },
    actionLabel: { name: 'Action label', control: 'text', table: { category: 'Footer' } }
  },
  parameters: { controls: { include: controls }, docs: { controls: { include: controls } } }
} satisfies Meta<CardStoryArgs>

export default meta
type Story = StoryObj<CardStoryArgs>

export const Default: Story = {
  render: ({
    padding,
    showHeader,
    title,
    description,
    headingLevel,
    showContent,
    content,
    showFooter,
    actionLabel
  }) => (
    <Card
      padding={padding}
      style={storySize}
    >
      {showHeader && (
        <CardHeader>
          <CardTitle level={headingLevel}>{title}</CardTitle>
          {description && <CardDescription>{description}</CardDescription>}
        </CardHeader>
      )}
      {showContent && <CardContent>{content}</CardContent>}
      {showFooter && (
        <CardFooter>
          <Button
            variant="outline"
            tone="neutral"
            defaultPressed={false}
          >
            {actionLabel.trim() || 'Pin note'}
          </Button>
        </CardFooter>
      )}
    </Card>
  )
}

export const LinkCard: Story = {
  parameters: { controls: { disable: true } },
  render: function LinkCardStory() {
    const id = useId()
    const titleId = `${id}-title`
    const destinationId = `${id}-project`
    return (
      <div style={{ ...storySize, display: 'grid', gap: '1rem' }}>
        <CardLink
          href={`#${destinationId}`}
          aria-labelledby={titleId}
        >
          <CardHeader>
            <CardTitle id={titleId}>Calmer inbox</CardTitle>
            <CardDescription>Studio project</CardDescription>
          </CardHeader>
          <CardContent>72% complete</CardContent>
        </CardLink>
        <p
          id={destinationId}
          tabIndex={-1}
          className="target:[outline:var(--rad-focus-width)_var(--rad-focus-style)_var(--rad-color-focus)] target:[outline-offset:var(--rad-focus-offset)]"
          style={{ margin: 0 }}
        >
          Project opened.
        </p>
      </div>
    )
  }
}
