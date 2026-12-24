import {
  Catalog,
  createFunctionImplementation,
  type FunctionApi,
  type FunctionImplementation
} from '@a2ui/web_core/catalog'
import type { DataContext } from '@a2ui/web_core/resolution'

type JsonSchema = { readonly [keyword: string]: unknown }

export type ExecuteA2uiFunction = (
  args: Record<string, unknown>,
  context: DataContext,
  locale: string
) => unknown

export type A2uiFunction = {
  readonly schema: JsonSchema
  readonly execute: ExecuteA2uiFunction
  /** Runs only from the user's own act, such as a Button press, never while a surface renders. */
  readonly requiresUserActivation?: boolean
}

/** A2UI functions by the name surfaces call them. */
export type A2uiFunctions = Readonly<Record<string, A2uiFunction>>

function supportedLocale(locale: string | undefined): string {
  try {
    return locale && Intl.NumberFormat.supportedLocalesOf(locale).length > 0 ? locale : 'en-US'
  } catch {
    return 'en-US'
  }
}

const parsed = new WeakMap<A2uiFunctions, ReadonlyMap<string, FunctionApi>>()

function apisOf(functions: A2uiFunctions): ReadonlyMap<string, FunctionApi> {
  let apis = parsed.get(functions)
  if (!apis) {
    apis = Catalog.fromJson(
      {
        catalogId: 'radiant-functions',
        protocolVersion: '1.0',
        components: {},
        functions: a2uiFunctionSchemas(functions).functions
      },
      '1.0'
    ).functions
    parsed.set(functions, apis)
  }
  return apis
}

/** `functions` as `@a2ui/web_core` runs them, formatting in `locale` (default `en-US`). */
export function createA2uiFunctions(
  functions: A2uiFunctions,
  locale?: string
): FunctionImplementation[] {
  const apis = apisOf(functions)
  const resolved = supportedLocale(locale)
  return Object.entries(functions).map(([name, { execute, requiresUserActivation }]) =>
    createFunctionImplementation(
      { ...apis.get(name)!, ...(requiresUserActivation && { requiresUserActivation }) } as never,
      (args, context) => execute(args as Record<string, unknown>, context, resolved)
    )
  )
}

/** The `functions` map and `$defs.anyFunction` union for the published catalog document. */
export function a2uiFunctionSchemas(functions: A2uiFunctions): {
  readonly functions: Record<string, JsonSchema>
  readonly anyFunction: JsonSchema
} {
  return {
    functions: Object.fromEntries(
      Object.entries(functions).map(([name, { schema }]) => [name, structuredClone(schema)])
    ),
    anyFunction: { oneOf: Object.keys(functions).map(name => ({ $ref: `#/functions/${name}` })) }
  }
}
