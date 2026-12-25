import { radiantA2uiExtensionRegistry, radiantA2uiRegistry } from '../dist/library/a2ui/index.js'
import { radiantCatalog } from '../dist/library/catalog/index.js'
import {
  A2UI_GENERATED_COMPONENT_NAMES,
  findA2uiDescriptionViolations,
  generateA2uiCatalogs
} from '../dist/library/a2ui/catalogGenerator.js'
import { writeGenerated } from './write-generated.ts'

// Each registry entry must carry the description generated for its own A2UI projection.
const generated = generateA2uiCatalogs(radiantCatalog)
const drifted = [
  ...Object.values(radiantA2uiRegistry.entries).map(entry => [entry, generated.basic] as const),
  ...Object.values(radiantA2uiExtensionRegistry.entries).map(
    entry => [entry, generated.extension] as const
  )
]
  .filter(([entry, document]) => {
    const source = document.components[entry.name] ?? generated.basic.components[entry.name]
    return entry.description !== source?.description
  })
  .map(([entry]) => entry.name)
if (drifted.length) {
  throw new Error(
    `A2UI registry descriptions must come from the generated catalog (basicDescription): ${drifted.join(', ')}.`
  )
}

const known = new Set([...Object.keys(radiantCatalog.entries), ...A2UI_GENERATED_COMPONENT_NAMES])

async function writeCatalog(registry: typeof radiantA2uiRegistry, file: string) {
  const destination = new URL(`../src/a2ui/${file}`, import.meta.url)
  const document = registry.toCatalogJson()
  const violations = findA2uiDescriptionViolations(
    document.components,
    new Set(Object.keys(document.components)),
    known
  )
  if (violations.length) {
    throw new Error(
      `A2UI ${file} descriptions do not fit the registry:\n- ${violations.join('\n- ')}`
    )
  }
  await writeGenerated(
    destination,
    `${JSON.stringify(document, null, 2)}\n`,
    { printWidth: 100, tabWidth: 2 },
    `A2UI ${file} is stale. Run pnpm catalog:generate.`
  )
}

await writeCatalog(radiantA2uiRegistry, 'catalog.json')
await writeCatalog(radiantA2uiExtensionRegistry, 'extension-catalog.json')
