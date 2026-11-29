import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, waitFor, within } from 'storybook/test'
import { Button, defaultTheme, Field, Input, ThemeScope } from '../index.js'
import { themes } from '../examples/index.js'

const meta = {
  title: 'System/Theming',
  parameters: { layout: 'padded' }
} satisfies Meta

export default meta
type Story = StoryObj<typeof meta>

function ScopeField({ label }: { label: string }) {
  return (
    <Field label={label}>
      <Input defaultValue="Sample text" />
    </Field>
  )
}

const scopePanel = 'rounded-xl border border-[color:var(--rad-color-border)] p-4'

export const NestedScopes: Story = {
  render: () => (
    <ThemeScope
      className="grid w-full max-w-sm gap-4"
      style={{ '--rad-input-radius': '1.5rem' }}
    >
      <ScopeField label="Outer scope" />
      <ThemeScope
        mode="dark"
        className={scopePanel}
      >
        <ScopeField label="Dark mode only" />
      </ThemeScope>
      <ThemeScope
        theme={defaultTheme}
        className={scopePanel}
      >
        <ScopeField label="Default theme reset" />
      </ThemeScope>
    </ThemeScope>
  )
}

const actions = [
  { variant: 'solid', tone: 'accent', background: 'accent', foreground: 'accent-foreground' },
  { variant: 'soft', tone: 'neutral', background: 'neutral', foreground: 'neutral-foreground' },
  { variant: 'solid', tone: 'danger', background: 'danger', foreground: 'danger-foreground' },
  { variant: 'outline', tone: 'neutral', background: 'surface', foreground: 'neutral-foreground' },
  { variant: 'ghost', tone: 'neutral', background: null, foreground: 'neutral-foreground' }
] as const

export const Comparison: Story = {
  play: async ({ canvasElement }) => {
    const document = canvasElement.ownerDocument
    const view = document.defaultView!

    function normalize(property: 'color' | 'background', value: string) {
      const probe = document.createElement('span')
      probe.hidden = true
      probe.style[property] = value
      document.body.append(probe)
      try {
        const styles = view.getComputedStyle(probe)
        return {
          color: styles.color,
          backgroundColor: styles.backgroundColor,
          backgroundImage: styles.backgroundImage
        }
      } finally {
        probe.remove()
      }
    }

    for (const theme of themes) {
      const panel = within(canvasElement).getByTestId(`theme-${theme.id}`)
      await waitFor(async () => {
        const styles = view.getComputedStyle(panel)
        const canvas = styles.getPropertyValue('--rad-surface-canvas').trim()
        await expect(view.CSS.supports('background', canvas)).toBe(true)
        const expected = normalize('background', canvas)
        await expect(styles.backgroundColor).toBe(expected.backgroundColor)
        await expect(styles.backgroundImage).toBe(expected.backgroundImage)
      })
      for (const { variant, tone, background, foreground } of actions) {
        const button = within(panel).getByRole('button', {
          name: new RegExp(`^${variant} ${tone}$`)
        })
        await waitFor(async () => {
          const styles = view.getComputedStyle(button)
          const fill = background
            ? styles.getPropertyValue(`--rad-color-${background}`).trim()
            : 'transparent'
          const ink = styles.getPropertyValue(`--rad-color-${foreground}`).trim()
          await expect(view.CSS.supports('color', fill)).toBe(true)
          await expect(view.CSS.supports('color', ink)).toBe(true)
          await expect(styles.color).toBe(normalize('color', ink).color)
          if (!button.matches(':hover, :active')) {
            await expect(styles.backgroundColor).toBe(normalize('color', fill).color)
          }
          if (theme.id === 'sharp-3d' && variant !== 'ghost') {
            const border = normalize('color', styles.getPropertyValue('--rad-color-border')).color
            await expect(styles.borderTopColor).toBe(border)
            await expect(styles.boxShadow).toContain('4px 4px 0px')
          }
          const bounds = panel.getBoundingClientRect()
          const box = button.getBoundingClientRect()
          await expect(box.left).toBeGreaterThanOrEqual(bounds.left - 0.5)
          await expect(box.right).toBeLessThanOrEqual(bounds.right + 0.5)
        })
      }
    }
  },
  render: () => (
    <div className="mx-auto grid max-w-5xl gap-4">
      {themes.map(theme => (
        <ThemeScope
          key={theme.id}
          theme={theme}
          data-testid={`theme-${theme.id}`}
          className={`${scopePanel} grid gap-3`}
        >
          <h3 className="m-0 font-semibold">{theme.name}</h3>
          <div className="flex flex-wrap gap-2">
            {actions.map(({ variant, tone }) => (
              <Button
                key={`${variant}-${tone}`}
                variant={variant}
                tone={tone}
                controlSize="small"
                className="max-w-full"
              >
                {variant} {tone}
              </Button>
            ))}
          </div>
        </ThemeScope>
      ))}
    </div>
  )
}
