import type { Meta, StoryObj } from '@storybook/react-vite'
import { AspectRatio } from './AspectRatio.js'
import { landscape, mediaStyle } from '../../../.storybook/examples/AspectRatioExamples.js'

const frameStyle = {
  width: 'min(24rem, calc(100vw - 2rem))',
  maxWidth: '100%',
  borderRadius: 'var(--rad-surface-radius)',
  cornerShape: 'var(--rad-surface-corner-shape)'
}

const meta = {
  title: 'Components/AspectRatio',
  component: AspectRatio,
  args: { ratio: 16 / 9 },
  argTypes: {
    ratio: {
      options: [1, 4 / 3, 16 / 9],
      control: { type: 'inline-radio', labels: { 1: '1:1', [4 / 3]: '4:3', [16 / 9]: '16:9' } }
    }
  },
  parameters: {
    controls: { include: ['ratio'] }
  }
} satisfies Meta<typeof AspectRatio>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  render: ({ ratio }) => (
    <AspectRatio
      ratio={ratio}
      style={frameStyle}
    >
      <img
        src={landscape}
        alt="Green mountains beneath a golden sun"
        style={mediaStyle}
      />
    </AspectRatio>
  )
}
