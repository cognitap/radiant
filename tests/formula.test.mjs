import assert from 'node:assert/strict'
import { test } from 'node:test'
import { checkA2uiFormula } from '../dist/library/a2ui/index.js'

const dataModel = {
  grams: 18,
  ratio: 16,
  elapsed: 40,
  method: ['v60'],
  picked: ['filter', 'kettle'],
  beans: [{ origin: 'Kenya', grams: 9 }, { grams: 5 }],
  note: '',
  formulas: {
    water: 'grams * ratio',
    left: 'water - along(elapsed, 0, 0, 80, water)',
    chicken: 'egg + 1',
    egg: 'chicken - 1',
    slot: 'grams + i * 10'
  }
}
const value = (formula, template) => {
  const result = checkA2uiFormula(formula, dataModel, template)
  assert.ok(result.ok, `${formula}: ${result.message}`)
  return result.value
}
const refused = formula => {
  const result = checkA2uiFormula(formula, dataModel)
  assert.equal(result.ok, false, `${formula} should be refused`)
  return result
}

test('a formula calculates with the usual precedence and without binary noise', () => {
  for (const [formula, expected] of [
    ['grams * ratio + 2', 290],
    ['2 ^ 3 ^ 2', 512],
    ['-2 ^ 2', -4],
    ['2 ^ -1', 0.5],
    ['0.1 + 0.2', 0.3],
    ['-7 % 3', 2],
    ['1.5e3 + .5', 1500.5],
    ['round(2.345, 2)', 2.35],
    ['round(1234, -2)', 1200],
    ['max(picked) == 3', false],
    ['sum(1, 2, each(3, i))', 6],
    ['grams > 10 and not grams > 20 ? 1 : 0', 1],
    ['ratio == 16 or missing(1)', undefined]
  ]) {
    if (expected === undefined) assert.match(refused(formula).message, /no function "missing"/)
    else assert.equal(value(formula), expected, formula)
  }
})

test('a formula joins text with numbers in the locale and a dash for no number', () => {
  assert.equal(value("'Pour ' + grams * ratio + ' g'"), 'Pour 288 g')
  assert.equal(value("'' + 9999 + ', ' + 28800"), '9999, 28,800')
  assert.equal(value("'' + grams / 0"), '–')
  assert.equal(value("'' + note * 2"), '–')
  assert.equal(value("'' + 6.02e23"), '6.02 × 10²³')
  assert.equal(value("'' + 1.6e-19"), '1.6 × 10⁻¹⁹')
  assert.equal(value(String.raw`'it\'s ' + "ready"`), "it's ready")
  assert.equal(value('clock(75)'), '1:15')
})

test('a formula reads lists, objects and the lists choice controls write', () => {
  assert.equal(value("method == 'v60'"), true)
  assert.equal(value("picked == 'filter'"), false)
  assert.equal(value("has(picked, 'kettle') ? count(picked) : 0"), 2)
  assert.equal(value('beans[1].grams + beans[0].grams'), 14)
  assert.equal(value('beans[7].grams'), undefined)
  assert.equal(value('beans.constructor'), undefined)
})

test('named formulas build on each other and see the item they are used for', () => {
  assert.equal(value('water / 2'), 144)
  assert.equal(value('left'), 144)
  assert.deepEqual(value('each(3, slot)'), [18, 28, 38])
  assert.match(refused('chicken').message, /"chicken" depends on itself/)
})

test('along moves between points and at holds each value from its start', () => {
  assert.equal(value('along(elapsed, 0, 0, 30, 60, 60, 240)'), 120)
  assert.equal(value('along(-5, 0, 10, 30, 60)'), 10)
  assert.equal(value('along(99, 0, 10, 30, 60)'), 60)
  assert.equal(value("at(elapsed, 0, 'Bloom', 40, 'Pour', 90, 'Wait')"), 'Pour')
  assert.match(refused('along(elapsed, 0)').message, /pairs/)
})

test('a list template adds the item, its fields and its position', () => {
  assert.equal(value('grams * 2 + i', { item: { grams: 9 }, index: 1 }), 19)
  assert.equal(value('water', { item: { grams: 9 }, index: 0 }), 144)
})

test('a refused formula says what is wrong', () => {
  assert.deepEqual(refused('sugar * 2'), {
    ok: false,
    message: 'The data model has no "sugar".',
    unknownName: 'sugar'
  })
  assert.match(refused('toString').message, /no "toString"/)
  assert.match(refused('grams *').message, /stops too early/)
  assert.match(refused('(grams').message, /"\)" is missing/)
  assert.match(refused('grams = 3').message, /Cannot read "= 3"/)
  assert.match(refused('if(grams, 1, 2)').message, /test \? a : b/)
  assert.match(refused('0 < grams < 20').message, /two values at a time/)
  assert.match(refused('i * 10').message, /only inside each/)
  assert.match(refused('each(500, each(500, i))').message, /too many steps/)
  assert.match(refused(`${'1+'.repeat(600)}1`).message, /longer than 1000/)
})
