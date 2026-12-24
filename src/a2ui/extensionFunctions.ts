import { A2uiExpressionError } from '@a2ui/web_core/errors'
import { computed, getValue } from '@a2ui/web_core/reactivity'
import type { DataContext } from '@a2ui/web_core/resolution'
import {
  evaluateFormula,
  FORMULA_SYNTAX,
  FormulaError,
  formulaSource,
  readFormula
} from './formula.js'
import type { A2uiFunctions } from './functions.js'

const schema = (
  name: string,
  description: string,
  returnType: string,
  properties: Readonly<Record<string, unknown>>,
  rules?: Readonly<Record<string, unknown>>
) => ({
  type: 'object',
  description,
  returnType,
  ...rules,
  properties: {
    '@call': { const: name },
    args: {
      type: 'object',
      properties,
      required: Object.keys(properties),
      unevaluatedProperties: false
    }
  },
  required: ['@call', 'args']
})

function calculate(formula: string, context: DataContext, locale: string) {
  // The engine reports an error thrown here; one thrown later, inside `computed`, would escape it.
  try {
    readFormula(formula)
  } catch (error) {
    throw new A2uiExpressionError((error as Error).message, 'calculate')
  }
  const { dataModel, surface } = context
  const inTemplate = context.path !== '/' && context.path !== ''
  const read = (path: string) => getValue(dataModel.getSignal(path))
  const index = inTemplate ? context.index : undefined
  return computed(() => {
    try {
      const item = inTemplate ? read(context.path) : undefined
      return evaluateFormula(
        formula,
        formulaSource(key => read(`/${key}`), { item, index, locale })
      )
    } catch (error) {
      if (!(error instanceof FormulaError)) throw error
      void surface?.dispatchError({
        code: 'EXPRESSION_ERROR',
        message: error.message,
        expression: 'calculate'
      })
      return undefined
    }
  })
}

/** Functions Radiant adds to the A2UI basic catalog's. */
export const a2uiExtensionFunctions: A2uiFunctions = {
  calculate: {
    schema: schema(
      'calculate',
      'Works out a formula from the data model, again whenever a value it names changes.',
      'any',
      { formula: { type: 'string', description: FORMULA_SYNTAX } }
    ),
    execute: ({ formula }, context, locale) => calculate(String(formula), context, locale)
  },
  setValue: {
    schema: schema(
      'setValue',
      'Writes a value into the data model when the user presses the Button whose `action` calls it; no event reaches the host.',
      'void',
      {
        path: {
          type: 'string',
          description:
            'Where to write, as a JSON Pointer such as `/count`. In a list template, `count` writes to the item.'
        },
        value: {
          $ref: 'common_types.json#/$defs/DynamicValue',
          description: 'The new value: a literal, a binding or a `calculate` call.'
        }
      },
      // Runs only from the user's own act, never while a surface renders.
      { allowedCallers: 'rendererOnly', requiresUserActivation: true }
    ),
    execute({ path, value }, context) {
      context.set(String(path), value)
    }
  }
}
