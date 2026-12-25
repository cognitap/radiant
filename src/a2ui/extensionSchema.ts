import { radiantCatalog } from '../catalog/index.js'
import { generateA2uiCatalogs, type A2uiJsonSchema } from './catalogGenerator.js'

const { components } = generateA2uiCatalogs(radiantCatalog).extension

/** The generated schema of one of Radiant's extension components. */
export function extensionSchema(name: string): A2uiJsonSchema & { readonly description: string } {
  const schema = components[name]
  if (!schema || typeof schema.description !== 'string') {
    throw new TypeError(`A2UI extension catalog generator did not emit "${name}".`)
  }
  return schema as A2uiJsonSchema & { readonly description: string }
}
