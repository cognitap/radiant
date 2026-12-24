import { supportedLocale } from '../internal/locale.js'
import { formatClock } from '../components/shared/clockTime.js'

/** What an agent needs to know to write a formula; the `calculate` function's description. */
export const FORMULA_SYNTAX =
  "A formula names the data model's top-level keys directly, as in `grams * ratio`; reach inside a value with `.key` or `[0]`. " +
  "It has numbers, 'text', lists such as [10, 40], + - * / % ^, brackets, == != < <= > >=, and, or, not, `test ? a : b` and pi. `+` joins when either side is text. " +
  'Functions: min, max, sum and count (also of a list), has(list, item), abs, sqrt, floor, ceil, round(x, digits), exp, ln, log10, ' +
  'sin, cos, tan, asin, acos, atan2(y, x) in radians, clock(75) for 1:15, ' +
  "along(x, x0, y0, x1, y1, ...) moving smoothly between points, at(x, 0, 'first', 45, 'second', ...) holding each value from its start on, " +
  'and each(8, 20 + i * 10) for a list of 8 results, with i counting from 0. ' +
  "In a list template, names reach the item's own fields first and i is its position. " +
  'A `formulas` object in the data model names results to reuse, such as `{"water": "grams * ratio"}`; formulas can use each other.'

const MAX_LENGTH = 4000
const MAX_EACH = 500
const MAX_STEPS = 100_000
const MAX_TEXT = 10_000
const MAX_DEPTH = 40
// The data model refuses these keys, and throws on being asked for one.
const UNSAFE_NAMES = new Set(['__proto__', 'constructor', 'prototype'])

/** Its message is a whole sentence for the agent that wrote the formula. */
export class FormulaError extends Error {
  override name = 'FormulaError'
}

/** Where a formula finds what it names. */
export type FormulaSource = {
  /** The formula `name` stands for, if any. */
  readonly formula: (name: string) => unknown
  readonly value: (name: string) => unknown
  /** Position in a list template, which `i` holds outside `each`. */
  readonly index?: number
  readonly locale?: string
}

/** How much a formula has done, in steps of about the cost of reading one value. */
type Work = { steps: number }

type Env = FormulaSource & {
  /** Named formulas being worked out, innermost last. */
  readonly open: readonly string[]
  readonly spent: Work
  /** Named formulas already worked out, by position and name. */
  readonly results: Map<string, unknown>
}
type Run = (env: Env) => unknown
type Compiled = { readonly run: Run; readonly names: ReadonlySet<string> }

const isRecord = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === 'object' && !Array.isArray(value)

/** Counts work, so no formula can hold up the page or the server that checks it. */
function spend(env: Env, steps = 1) {
  env.spent.steps += steps
  if (env.spent.steps > MAX_STEPS) throw new FormulaError('The formula takes too many steps.')
}

/** `value` without the noise of binary fractions, such as 0.30000000000000004. */
const clean = (value: number) =>
  Number.isInteger(value) || !Number.isFinite(value) ? value : Number(value.toPrecision(14))

/** A choice control writes a list, so a list of one counts as its item. */
const number = (value: unknown): number => {
  if (typeof value === 'number') return value
  if (typeof value === 'boolean') return value ? 1 : 0
  if (Array.isArray(value))
    return value.length === 1 && !Array.isArray(value[0]) ? number(value[0]) : NaN
  return typeof value === 'string' && value.trim() ? Number(value) : NaN
}
const cleanNumber = (value: unknown) => clean(number(value))
const truthy = (value: unknown) => (Array.isArray(value) ? value.length > 0 : Boolean(value))

function numbers(values: readonly unknown[], env: Env, into: number[] = []): number[] {
  spend(env, values.length)
  for (const value of values)
    if (Array.isArray(value)) numbers(value, env, into)
    else into.push(number(value))
  return into
}

function same(a: unknown, b: unknown, env: Env): boolean {
  spend(env)
  if (Array.isArray(a) !== Array.isArray(b)) {
    const [list, item] = (Array.isArray(a) ? [a, b] : [b, a]) as [unknown[], unknown]
    return list.length === 1 && same(list[0], item, env)
  }
  if (Array.isArray(a) && Array.isArray(b))
    return a.length === b.length && a.every((item, index) => same(item, b[index], env))
  if (typeof a === 'string' || typeof b === 'string') return String(a ?? '') === String(b ?? '')
  return typeof a === 'number' && typeof b === 'number' ? clean(a) === clean(b) : a === b
}

const formatters = new Map<string, Intl.NumberFormat>()
function plainNumber(value: number, locale: string) {
  let formatter = formatters.get(locale)
  if (!formatter) {
    formatter = new Intl.NumberFormat(supportedLocale(Intl.NumberFormat, locale), {
      maximumFractionDigits: 10,
      // Groups from 10,000 on; the ES2022 typings know only booleans.
      useGrouping: 'min2' as unknown as boolean
    })
    formatters.set(locale, formatter)
  }
  return formatter.format(value)
}

const SUPERSCRIPTS = '⁰¹²³⁴⁵⁶⁷⁸⁹'
const superscript = (value: string) =>
  value.replace(/[+-]|\d/g, sign => (sign === '-' ? '⁻' : sign === '+' ? '' : SUPERSCRIPTS[+sign]!))

/** Text as a formula joins it: numbers in the locale's digits, a dash for no number. */
function text(value: unknown, env: Env): string {
  const { locale = 'en-US' } = env
  if (typeof value === 'string') {
    spend(env, 1 + (value.length >> 4))
    return value
  }
  spend(env)
  if (value === null || value === undefined) return ''
  if (Array.isArray(value)) return value.map(item => text(item, env)).join(', ')
  if (typeof value !== 'number') return typeof value === 'object' ? '' : String(value)
  if (!Number.isFinite(value)) return '–'
  const size = Math.abs(value)
  if (size !== 0 && (size >= 1e15 || size < 1e-6)) {
    const [digits, power] = value.toExponential(3).split('e') as [string, string]
    return `${plainNumber(Number(digits), locale)} × 10${superscript(power)}`
  }
  return plainNumber(value === 0 ? 0 : value, locale)
}

/** Halves round away from zero, on both sides of the decimal point. */
function round(value: number, digits: number) {
  if (!Number.isFinite(value) || !Number.isFinite(digits)) return NaN
  const unit = 10 ** Math.floor(Math.abs(digits))
  const size = Math.abs(value)
  const scaled = clean(digits < 0 ? size / unit : size * unit)
  if (scaled >= Number.MAX_SAFE_INTEGER) return value
  const result = digits < 0 ? Math.round(scaled) * unit : Math.round(scaled) / unit
  return value < 0 ? -result : result
}

/** Straight lines between the points of `pairs`, held level before the first and after the last. */
function along(x: number, pairs: readonly number[]) {
  if (Number.isNaN(x)) return NaN
  if (x <= pairs[0]!) return pairs[1]!
  for (let next = 2; next < pairs.length; next += 2) {
    const [x0, y0, x1, y1] = pairs.slice(next - 2, next + 2) as [number, number, number, number]
    if (x <= x1) return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0)
  }
  return pairs.at(-1)!
}

function held(x: number, steps: readonly unknown[]) {
  let value = steps[1]
  for (let start = 0; start < steps.length; start += 2)
    if (x >= number(steps[start])) value = steps[start + 1]
  return value
}

function join(a: unknown, b: unknown, env: Env) {
  const joined = text(a, env) + text(b, env)
  if (joined.length > MAX_TEXT) throw new FormulaError('The formula makes too long a text.')
  return joined
}

type Definition = {
  readonly min: number
  readonly max?: number
  /** `x` and then pairs, so an odd number of arguments. */
  readonly pairs?: boolean
  readonly run: (args: readonly unknown[], env: Env) => unknown
}

const extreme = (values: readonly number[], pick: (a: number, b: number) => number) =>
  values.length ? values.reduce((a, b) => pick(a, b)) : NaN

const maths = (run: (...values: number[]) => number, count = 1): Definition => ({
  min: count,
  max: count,
  run: args => run(...args.map(number))
})

const FUNCTIONS: Readonly<Record<string, Definition>> = {
  min: { min: 1, run: (args, env) => extreme(numbers(args, env), Math.min) },
  max: { min: 1, run: (args, env) => extreme(numbers(args, env), Math.max) },
  sum: { min: 1, run: (args, env) => numbers(args, env).reduce((a, b) => a + b, 0) },
  count: { min: 1, max: 1, run: ([list]) => (Array.isArray(list) ? list.length : 0) },
  has: {
    min: 2,
    max: 2,
    run([from, item], env) {
      const list = Array.isArray(from) ? from : [from]
      spend(env, list.length)
      return list.some(each => same(each, item, env))
    }
  },
  abs: maths(Math.abs),
  sqrt: maths(Math.sqrt),
  floor: maths(value => Math.floor(clean(value))),
  ceil: maths(value => Math.ceil(clean(value))),
  round: {
    min: 1,
    max: 2,
    run: ([value, digits = 0]) => round(number(value), number(digits))
  },
  exp: maths(Math.exp),
  ln: maths(Math.log),
  log10: maths(Math.log10),
  sin: maths(Math.sin),
  cos: maths(Math.cos),
  tan: maths(Math.tan),
  asin: maths(Math.asin),
  acos: maths(Math.acos),
  atan2: maths(Math.atan2, 2),
  clock: {
    min: 1,
    max: 1,
    run: ([value], { locale = 'en-US' }) => {
      const seconds = cleanNumber(value)
      return Number.isFinite(seconds) ? formatClock(seconds, locale, false) : '–'
    }
  },
  along: { min: 3, pairs: true, run: ([x, ...pairs]) => along(number(x), pairs.map(number)) },
  at: { min: 3, pairs: true, run: ([x, ...steps]) => held(number(x), steps) }
}

const CONSTANTS: Readonly<Record<string, unknown>> = { pi: Math.PI, true: true, false: false }
const WORDS: Readonly<Record<string, string>> = { and: '&&', or: '||', not: 'not' }

type Binary = (a: unknown, b: unknown, env: Env) => unknown
const LEVELS: readonly Readonly<Record<string, Binary>>[] = [
  { '==': same, '!=': (a, b, env) => !same(a, b, env) },
  {
    '<': (a, b) => cleanNumber(a) < cleanNumber(b),
    '>': (a, b) => cleanNumber(a) > cleanNumber(b),
    '<=': (a, b) => cleanNumber(a) <= cleanNumber(b),
    '>=': (a, b) => cleanNumber(a) >= cleanNumber(b)
  },
  {
    '+': (a, b, env) =>
      typeof a === 'string' || typeof b === 'string' ? join(a, b, env) : number(a) + number(b),
    '-': (a, b) => number(a) - number(b)
  },
  {
    '*': (a, b) => number(a) * number(b),
    '/': (a, b) => number(a) / number(b),
    // The remainder of a clock or a cycle, so never negative for a positive divisor.
    '%': (a, b) => {
      const [value, by] = [number(a), number(b)]
      const rest = value - by * Math.floor(clean(value / by))
      return by > 0 ? Math.max(0, rest) : rest
    }
  }
]

type Token = { readonly kind: 'number' | 'text' | 'name' | 'sign'; readonly text: string }

const TOKEN =
  /\s*(?:(\d+(?:\.\d+)?(?:[eE][+-]?\d+)?|\.\d+)|'((?:[^'\\]|\\.)*)'|"((?:[^"\\]|\\.)*)"|([\p{L}_][\p{L}\p{N}_]*)|(<=|>=|==|!=|&&|\|\||[-+*/%^()[\]<>?:,.!]))/uy

function tokenize(source: string): Token[] {
  const tokens: Token[] = []
  TOKEN.lastIndex = 0
  while (source.slice(TOKEN.lastIndex).trim()) {
    const start = TOKEN.lastIndex
    const match = TOKEN.exec(source)
    if (!match) throw new FormulaError(`Cannot read "${source.slice(start).trim()}".`)
    const [, digits, single, double, name, sign] = match
    if (digits !== undefined) tokens.push({ kind: 'number', text: digits })
    else if (single !== undefined || double !== undefined)
      tokens.push({ kind: 'text', text: (single ?? double)!.replace(/\\(['"\\])/g, '$1') })
    else if (name !== undefined) {
      const before = tokens.at(-1)
      const isKey = before?.kind === 'sign' && before.text === '.'
      tokens.push(
        Object.hasOwn(WORDS, name) && !isKey
          ? { kind: 'sign', text: WORDS[name]! }
          : { kind: 'name', text: name }
      )
    } else tokens.push({ kind: 'sign', text: sign! })
  }
  return tokens
}

function lookUp(name: string, env: Env): unknown {
  if (name === 'i') {
    if (env.index !== undefined) return env.index
    const shared = env.value(name)
    if (shared === undefined) throw new FormulaError('i counts only inside each(n, ...).')
    return shared
  }
  const source = env.formula(name)
  if (source === undefined) return env.value(name)
  const key = `${env.index ?? ''} ${name}`
  if (env.results.has(key)) return env.results.get(key)
  const result = compile(source).run({ ...env, open: opened(env.open, name) })
  env.results.set(key, result)
  return result
}

/** The named formulas being worked out, with `name` added. */
function opened(open: readonly string[], name: string) {
  if (open.includes(name)) throw new FormulaError(`The formula "${name}" depends on itself.`)
  if (open.length >= MAX_DEPTH) throw new FormulaError('Too many formulas build on each other.')
  return [...open, name]
}

function pick(from: unknown, key: unknown): unknown {
  if (Array.isArray(from)) return from[number(key)]
  return isRecord(from) && Object.hasOwn(from, String(key)) ? from[String(key)] : undefined
}

class Parser {
  readonly names = new Set<string>()
  private readonly tokens: readonly Token[]
  private at = 0
  private depth = 0

  constructor(source: string) {
    this.tokens = tokenize(source)
  }

  parse(): Run {
    const run = this.choice()
    const rest = this.tokens[this.at]
    if (rest) throw new FormulaError(`Did not expect "${rest.text}" there.`)
    return run
  }

  private take(sign: string): boolean {
    const token = this.tokens[this.at]
    if (token?.kind !== 'sign' || token.text !== sign) return false
    this.at++
    return true
  }

  private expect(sign: string) {
    if (!this.take(sign)) throw new FormulaError(`A "${sign}" is missing.`)
  }

  private deeper(read: () => Run): Run {
    if (++this.depth > MAX_DEPTH)
      throw new FormulaError('The formula is nested too deeply; name its parts in formulas.')
    const run = read()
    this.depth--
    return run
  }

  private choice(): Run {
    return this.deeper(() => {
      const test = this.either()
      if (!this.take('?')) return test
      const yes = this.choice()
      this.expect(':')
      const no = this.choice()
      return env => (truthy(test(env)) ? yes(env) : no(env))
    })
  }

  private either(): Run {
    let left = this.both()
    while (this.take('||')) {
      const [a, b] = [left, this.both()]
      left = env => truthy(a(env)) || truthy(b(env))
    }
    return left
  }

  private both(): Run {
    let left = this.negated()
    while (this.take('&&')) {
      const [a, b] = [left, this.negated()]
      left = env => truthy(a(env)) && truthy(b(env))
    }
    return left
  }

  /** `not` covers a whole comparison, while `!` covers only the value after it. */
  private negated(): Run {
    if (!this.take('not')) return this.binary(0)
    const value = this.deeper(() => this.negated())
    return env => {
      spend(env)
      return !truthy(value(env))
    }
  }

  private binary(level: number): Run {
    const signs = LEVELS[level]
    if (!signs) return this.unary()
    let left = this.binary(level + 1)
    for (let count = 0; ; count++) {
      const token = this.tokens[this.at]
      if (token?.kind !== 'sign' || !Object.hasOwn(signs, token.text)) return left
      if (count && Object.hasOwn(signs, '<'))
        throw new FormulaError('Compare two values at a time, as in 0 < x and x < 5.')
      this.at++
      const [a, b, run] = [left, this.binary(level + 1), signs[token.text]!]
      left = env => run(a(env), b(env), env)
    }
  }

  private unary(): Run {
    if (this.take('-')) {
      const value = this.deeper(() => this.unary())
      return env => {
        spend(env)
        return -number(value(env))
      }
    }
    if (this.take('!')) {
      const value = this.deeper(() => this.unary())
      return env => {
        spend(env)
        return !truthy(value(env))
      }
    }
    const base = this.inside()
    if (!this.take('^')) return base
    const power = this.deeper(() => this.unary())
    return env => number(base(env)) ** number(power(env))
  }

  /** A value and any `.key` or `[0]` after it. */
  private inside(): Run {
    let from = this.primary()
    for (;;) {
      const outer = from
      if (this.take('[')) {
        const key = this.choice()
        this.expect(']')
        from = env => pick(outer(env), key(env))
      } else if (this.take('.')) {
        const token = this.tokens[this.at++]
        if (token?.kind !== 'name') throw new FormulaError('A name is missing after ".".')
        from = env => pick(outer(env), token.text)
      } else return from
    }
  }

  /** Every value a formula reads costs a step, so whatever joins values needs none of its own. */
  private primary(): Run {
    const value = this.value()
    return env => {
      spend(env)
      return value(env)
    }
  }

  private value(): Run {
    if (this.take('(')) {
      const inner = this.choice()
      this.expect(')')
      return inner
    }
    if (this.take('[')) {
      const items = this.list(']')
      return env => {
        spend(env, items.length)
        return items.map(item => item(env))
      }
    }
    const token = this.tokens[this.at++]
    if (!token) throw new FormulaError('The formula stops too early.')
    if (token.kind === 'sign') throw new FormulaError(`Did not expect "${token.text}" there.`)
    if (token.kind === 'text') return () => token.text
    if (token.kind === 'number') {
      const value = Number(token.text)
      return () => value
    }
    if (this.take('(')) return this.call(token.text)
    if (Object.hasOwn(CONSTANTS, token.text)) return () => CONSTANTS[token.text]
    if (UNSAFE_NAMES.has(token.text)) throw new FormulaError(`"${token.text}" cannot name a value.`)
    this.names.add(token.text)
    return env => lookUp(token.text, env)
  }

  /** Values up to the closing sign, whose opening one is already read. */
  private list(close: string): Run[] {
    const items: Run[] = []
    if (this.take(close)) return items
    do items.push(this.choice())
    while (this.take(','))
    this.expect(close)
    return items
  }

  private call(name: string): Run {
    const args = this.list(')')
    if (name === 'each') {
      const [count, body] = args
      if (!count || !body || args.length > 2)
        throw new FormulaError('each takes a count and a formula, as in each(8, 20 + i * 10).')
      return env => {
        const length = Math.min(MAX_EACH, Math.max(0, Math.floor(number(count(env))) || 0))
        return Array.from({ length }, (_, index) => {
          spend(env)
          return body({ ...env, index })
        })
      }
    }
    const found = Object.hasOwn(FUNCTIONS, name) ? FUNCTIONS[name] : undefined
    if (!found)
      throw new FormulaError(
        `There is no function "${name}"; the functions are ${[...Object.keys(FUNCTIONS), 'each'].join(', ')}, and a choice is written test ? a : b.`
      )
    const { min, max = Infinity, pairs, run } = found
    if (args.length < min || args.length > max || (pairs && args.length % 2 === 0))
      throw new FormulaError(
        pairs
          ? `${name} takes x and then pairs, each a start and its value.`
          : `${name} takes ${min === max ? min : max === Infinity ? `${min} or more` : `${min} to ${max}`} ${max === 1 ? 'value' : 'values'}.`
      )
    return env => {
      spend(env, args.length)
      return run(
        args.map(arg => arg(env)),
        env
      )
    }
  }
}

const compiled = new Map<string, Compiled>()

/** A formula ready to run, kept since surfaces run the same few again on every change. */
function compile(formula: unknown): Compiled {
  const source = String(formula)
  let found = compiled.get(source)
  if (!found) {
    if (source.length > MAX_LENGTH)
      throw new FormulaError(`The formula is longer than ${MAX_LENGTH} characters.`)
    const parser = new Parser(source)
    found = { run: parser.parse(), names: parser.names }
    if (compiled.size >= 2000) compiled.clear()
    compiled.set(source, found)
  }
  return found
}

/** A result ready to use: no binary noise, and new lists and objects, so a change in one shows. */
function tidy(value: unknown, env: Env): unknown {
  if (Array.isArray(value)) {
    spend(env, value.length)
    return value.map(item => tidy(item, env))
  }
  if (isRecord(value)) return { ...value }
  return typeof value === 'number' ? clean(value) : value
}

/** Runs `work`, whose any failure is one of the formula's: too deep for the stack, or odd data. */
function guarded<T>(work: () => T): T {
  try {
    return work()
  } catch (error) {
    if (error instanceof FormulaError) throw error
    throw new FormulaError('The formula cannot be worked out; make it simpler.')
  }
}

/** Works out `formula`; throws a `FormulaError` when it cannot be read or run. */
export function evaluateFormula(
  formula: string,
  source: FormulaSource,
  spent: Work = { steps: 0 }
): unknown {
  return guarded(() => {
    const env: Env = { ...source, open: [], spent, results: new Map() }
    return tidy(compile(formula).run(env), env)
  })
}

/** Reads a formula without running it, so a mistake shows before any value changes. */
export function readFormula(formula: string): void {
  guarded(() => compile(formula))
}

/** Where a formula on a surface looks: the list item's fields, named formulas, then the data model. */
export function formulaSource(
  read: (key: string) => unknown,
  { item, index, locale }: { item?: unknown; index?: number; locale?: string } = {}
): FormulaSource {
  const inItem = (name: string) => isRecord(item) && Object.hasOwn(item, name)
  return {
    formula: name => (inItem(name) ? undefined : pick(read('formulas'), name)),
    value: name => (inItem(name) ? pick(item, name) : read(name)),
    ...(index !== undefined && { index }),
    ...(locale !== undefined && { locale })
  }
}

export type A2uiFormulaCheck = {
  /** The work done, at most 100,000. A surface repeats that of all its formulas on every change. */
  readonly steps: number
} & (
  | { readonly ok: true; readonly value: unknown }
  | {
      readonly ok: false
      /** A sentence for the agent that wrote the formula. */
      readonly message: string
      /** Set when the only fault is a name neither the data model nor its `formulas` holds. */
      readonly unknownName?: string
    }
)

/**
 * Checks a formula for `calculate` against the data model a surface starts with, and works out
 * its first value. It needs no DOM, so a server can refuse a formula before storing the surface.
 * Pass a list item and its index for a formula inside a list template.
 */
export function checkA2uiFormula(
  formula: string,
  dataModel: Readonly<Record<string, unknown>>,
  template: { readonly item?: unknown; readonly index?: number } = {}
): A2uiFormulaCheck {
  const read = (key: string) => (Object.hasOwn(dataModel, key) ? dataModel[key] : undefined)
  const source = formulaSource(read, template)
  const known = (name: string) =>
    name === 'i' || source.value(name) !== undefined || Object.hasOwn(dataModel, name)
  const spent: Work = { steps: 0 }
  const settled = new Set<string>()
  const unknownName = (from: unknown, open: readonly string[]): string | undefined => {
    for (const name of compile(from).names) {
      const named = source.formula(name)
      if (named === undefined) {
        if (!known(name)) return name
        continue
      }
      const inside = opened(open, name)
      if (settled.has(name)) continue
      const missing = unknownName(named, inside)
      if (missing !== undefined) return missing
      settled.add(name)
    }
    return undefined
  }
  try {
    const missing = guarded(() => unknownName(formula, []))
    if (missing !== undefined)
      return {
        ok: false,
        steps: 0,
        message: `The data model has no "${missing}".`,
        unknownName: missing
      }
    const value = evaluateFormula(formula, source, spent)
    return { ok: true, value, steps: Math.min(spent.steps, MAX_STEPS) }
  } catch (error) {
    if (!(error instanceof FormulaError)) throw error
    return { ok: false, message: error.message, steps: Math.min(spent.steps, MAX_STEPS) }
  }
}
