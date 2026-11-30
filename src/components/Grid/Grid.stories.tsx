/* oxlint-disable jsx-a11y/prefer-tag-over-role -- Grid and Card render divs with list semantics supplied by the caller. */
import type { Meta, StoryObj } from '@storybook/react-vite'
import { Card } from '../Card/Card.js'
import { Grid } from './Grid.js'

const courses = ['Algebra', 'Biology', 'Chemistry', 'Drawing', 'Economics', 'French']
const courseCardStyle = {
  borderRadius:
    'var(--rad-card-radius, max(var(--rad-surface-radius), min(var(--rad-control-radius), calc(var(--rad-control-medium-height) / 2))))'
}

const meta = {
  title: 'Components/Grid',
  component: Grid,
  args: { maxColumns: 3, gap: 'normal' },
  argTypes: {
    maxColumns: { control: 'inline-radio', options: [1, 2, 3] },
    gap: { control: 'inline-radio', options: ['tight', 'normal', 'airy'] }
  },
  parameters: { controls: { include: ['maxColumns', 'gap'] } }
} satisfies Meta<typeof Grid>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  render: ({ maxColumns, gap }) => (
    <Grid
      role="list"
      maxColumns={maxColumns}
      gap={gap}
      style={{ width: 'min(45rem, calc(100vw - 2rem))', maxWidth: '100%' }}
    >
      {courses.map(course => (
        <Card
          key={course}
          role="listitem"
          padding="tight"
          style={courseCardStyle}
        >
          {course}
        </Card>
      ))}
    </Grid>
  )
}
