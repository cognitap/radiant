import type { Meta, StoryObj } from '@storybook/react-vite'
import {
  FeaturedStudies,
  type FeaturedStudiesProps
} from '../../../.storybook/examples/CarouselExamples.js'

const meta = {
  title: 'Components/Carousel',
  component: FeaturedStudies,
  args: { dir: 'ltr' },
  argTypes: {
    dir: { control: 'inline-radio', options: ['ltr', 'rtl'] }
  }
} satisfies Meta<FeaturedStudiesProps>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
