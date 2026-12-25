import { availableParallelism } from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { storybookTest } from '@storybook/addon-vitest/vitest-plugin'
import { playwright } from '@vitest/browser-playwright'
import { defineConfig } from 'vitest/config'
import tailwindcss from '@tailwindcss/vite'
import { observeLinkDownload, observeLinkPopup } from './tests/browser/navigationCommands.js'
import { contextTouchPoint } from './tests/browser/contextCommands.js'
import { touchButton, dragHandle } from './tests/browser/touchCommands.js'
import { dragSlider } from './tests/browser/sliderCommands.js'
import { scrollViewport } from './tests/browser/scrollCommands.js'
import { dragSwitch } from './tests/browser/switchCommands.js'
import { resizeTextarea } from './tests/browser/textareaCommands.js'
import { emulatePreferences } from './tests/browser/mediaCommands.js'
import { startLayoutTrace, stopLayoutTrace } from './tests/browser/layoutCommands.js'
import { themes } from './src/examples/index.js'

export default defineConfig({
  test: {
    maxWorkers: availableParallelism(),
    attachmentsDir: 'output/browser/attachments',
    reporters: [
      'default',
      [
        'junit',
        { outputFile: 'output/browser/junit.xml', classnameTemplate: '{displayName}:{filename}' }
      ]
    ],
    projects: [
      ...themes.flatMap(theme =>
        (['light', 'dark'] as const).map(mode => ({
          plugins: [
            storybookTest({
              configDir: fileURLToPath(new URL('./.storybook', import.meta.url)),
              initialGlobals: { theme: theme.id, mode }
            })
          ],
          test: {
            name: `storybook-${theme.id}-${mode}`,
            testTimeout: 15000,
            isolate: false,
            browser: {
              enabled: true,
              provider: playwright(),
              headless: true,
              screenshotFailures: true,
              instances: [{ browser: 'chromium' as const, viewport: { width: 1280, height: 900 } }]
            }
          }
        }))
      ),
      {
        plugins: [tailwindcss()],
        optimizeDeps: {
          include: [
            '@tanstack/react-form',
            'cn',
            'dom-accessibility-api',
            'react-dom',
            '@a2ui/web_core',
            '@a2ui/web_core/errors',
            '@a2ui/web_core/expressions',
            'lucide-react'
          ]
        },
        oxc: { jsx: { runtime: 'automatic' } },
        test: {
          name: 'browser-platform',
          include: ['tests/browser/**/*.test.tsx'],
          browser: {
            commands: {
              observeLinkDownload,
              observeLinkPopup,
              emulatePreferences,
              contextTouchPoint,
              touchButton,
              dragHandle,
              resizeTextarea,
              dragSwitch,
              dragSlider,
              scrollViewport,
              startLayoutTrace,
              stopLayoutTrace
            },
            enabled: true,
            provider: playwright(),
            headless: true,
            screenshotFailures: true,
            instances: [{ browser: 'chromium', viewport: { width: 1280, height: 900 } }]
          }
        }
      },
      {
        plugins: [tailwindcss()],
        optimizeDeps: {
          include: [
            'cn',
            'dom-accessibility-api',
            'react-dom',
            '@a2ui/web_core',
            '@a2ui/web_core/errors',
            'lucide-react'
          ]
        },
        oxc: { jsx: { runtime: 'automatic' } },
        test: {
          name: 'visual',
          include: ['tests/visual/**/*.test.tsx'],
          browser: {
            commands: { emulatePreferences },
            enabled: true,
            provider: playwright({
              contextOptions: { locale: 'en-US', timezoneId: 'UTC' }
            }),
            headless: true,
            // Light and dark at 360px and 720px sit side by side; each is its own screenshot.
            instances: [{ browser: 'chromium', viewport: { width: 2200, height: 1600 } }],
            expect: {
              toMatchScreenshot: {
                // The parts share one folder, so moving a case between them keeps its baseline.
                resolveScreenshotPath: ({ arg, browserName, ext, platform, root }) =>
                  path.join(
                    root,
                    'tests/visual/__screenshots__/catalogMatrix.test.tsx',
                    `${arg}-${browserName}-${platform}${ext}`
                  ),
                // Both sides render on the same pinned Chromium and runner image, so any
                // colour shift past anti-aliasing tolerance, on even a few pixels, fails.
                comparatorOptions: { threshold: 0.08, allowedMismatchedPixels: 4 }
              }
            }
          }
        }
      }
    ]
  }
})
