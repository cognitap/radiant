import { expect, test } from 'vitest'
import { uncoveredItemAxes, unseeded } from './catalogMatrix.js'

test('every catalog component and item prop has a seed to vary', () => {
  expect(unseeded(), 'Add a seed in tests/visual/catalogMatrix.ts').toEqual([])
  expect(uncoveredItemAxes(), 'Give the seed a literal array for these props').toEqual([])
})
