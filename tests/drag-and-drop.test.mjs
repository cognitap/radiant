import assert from 'node:assert/strict'
import test from 'node:test'
import {
  arrangeContainers,
  containerOf,
  hasRoom,
  moveToContainer,
  relocate,
  sameLayout
} from '../dist/library/internal/dragAndDrop.js'

test('placement keeps first places, drops unknowns and seats unplaced items first', () => {
  assert.deepEqual(
    arrangeContainers({ b: ['y', 'gone', 'x'], a: ['x'], c: ['z'] }, ['a', 'b'], ['x', 'y', 'w']),
    { a: ['x', 'w'], b: ['y'] }
  )
  assert.deepEqual(arrangeContainers(undefined, ['a', 'b'], ['x']), { a: ['x'], b: [] })
  assert.deepEqual(arrangeContainers({ a: 'x' }, ['a'], ['x']), { a: ['x'] })
})

test('moves clamp to the target, and room counts the item already there', () => {
  const layout = { a: ['x', 'y'], b: ['z'] }
  assert.deepEqual(moveToContainer(layout, 'x', 'b', 0), { a: ['y'], b: ['x', 'z'] })
  assert.deepEqual(moveToContainer(layout, 'x', 'b', Infinity), { a: ['y'], b: ['z', 'x'] })
  assert.deepEqual(moveToContainer(layout, 'y', 'a', -3), { a: ['y', 'x'], b: ['z'] })
  assert.equal(moveToContainer(layout, 'x', 'missing', 0), layout)
  assert.equal(containerOf(layout, 'z'), 'b')
  assert.equal(containerOf(layout, 'q'), undefined)
  assert.equal(hasRoom(layout, 'b', 'x', 1), false)
  assert.equal(hasRoom(layout, 'b', 'z', 1), true)
  assert.equal(hasRoom(layout, 'b', 'x', undefined), true)
  assert.equal(sameLayout(layout, { a: ['x', 'y'], b: ['z'] }), true)
  assert.equal(sameLayout(layout, { a: ['y', 'x'], b: ['z'] }), false)
  assert.equal(sameLayout(layout, { a: ['x', 'y'] }), false)
})

function drop(raw, containers, items, item, to, index) {
  const layout = arrangeContainers(raw, containers, items)
  return relocate(raw, moveToContainer(layout, item, to, index), item, to)
}

test('a reported move keeps unknown containers and items that have not rendered', () => {
  const raw = { todo: ['later', 'x'], done: ['y', 'gone'], archive: ['z'] }
  assert.deepEqual(drop(raw, ['todo', 'done'], ['x', 'y'], 'x', 'done', 0), {
    todo: ['later'],
    done: ['x', 'y', 'gone'],
    archive: ['z']
  })
  assert.deepEqual(drop(undefined, ['a', 'b'], ['x'], 'x', 'b', 0), { a: [], b: ['x'] })
})

test('container identifiers round-trip as own data properties', () => {
  const raw = { ['__proto__']: ['x'], constructor: [], archived: ['z'] }
  const containers = ['__proto__', 'constructor']
  const layout = arrangeContainers(raw, containers, ['x'])
  assert.equal(containerOf(layout, 'x'), '__proto__')
  assert.equal(moveToContainer(layout, 'x', 'toString', 0), layout)
  assert.equal(hasRoom(layout, 'toString', 'x', 1), true)
  assert.equal(sameLayout({ ['__proto__']: [] }, { other: [] }), false)
  const moved = drop(raw, containers, ['x'], 'x', 'constructor', 0)
  assert.deepEqual(JSON.parse(JSON.stringify(moved)), {
    ['__proto__']: [],
    constructor: ['x'],
    archived: ['z']
  })
})

test('drops use stored neighboring items before, between and after visible items', () => {
  const saved = ['leading', 'a', 'middle', 'b', 'trailing']
  const positions = [
    ['leading', 'x', 'a', 'middle', 'b', 'trailing'],
    ['leading', 'a', 'middle', 'x', 'b', 'trailing'],
    ['leading', 'a', 'middle', 'b', 'x', 'trailing']
  ]
  for (const [index, expected] of positions.entries()) {
    for (const sameContainer of [false, true]) {
      const source = sameContainer ? ['left'] : ['left', 'x']
      const destination = [...saved]
      if (sameContainer) destination.splice(index === 0 ? 4 : 0, 0, 'x')
      const raw = { source, destination, archive: ['unloaded'] }
      const original = structuredClone(raw)
      const moved = drop(raw, ['source', 'destination'], ['a', 'b', 'x'], 'x', 'destination', index)
      assert.deepEqual(moved, { source: ['left'], destination: expected, archive: ['unloaded'] })
      assert.deepEqual(raw, original)
    }
  }
})

test('drops preserve saved duplicates and place previously unlisted neighbors in source order', () => {
  const raw = { first: ['a', 'gap', 'a', 'tail'], second: ['x', 'x', 'other'], archive: ['later'] }
  const moved = drop(raw, ['first', 'second'], ['a', 'u', 'v', 'x'], 'x', 'first', 2)
  assert.deepEqual(moved, {
    first: ['a', 'gap', 'a', 'tail', 'u', 'x'],
    second: ['other'],
    archive: ['later']
  })
  assert.deepEqual(arrangeContainers(moved, ['first', 'second'], ['a', 'u', 'v', 'x']), {
    first: ['a', 'u', 'x', 'v'],
    second: []
  })
  assert.deepEqual(
    drop({ first: ['x'], second: ['hidden'] }, ['first', 'second'], ['x'], 'x', 'second', 0),
    { first: [], second: ['x', 'hidden'] }
  )
})

test('a drop beside a stored neighbor leaves fallback items in their unloaded container', () => {
  const raw = { first: ['a'], second: ['x'], archive: ['u'] }
  const items = ['a', 'x', 'u']
  for (const [index, visible] of [
    [0, ['x', 'a']],
    [1, ['a', 'x']]
  ]) {
    const moved = drop(raw, ['first', 'second'], items, 'x', 'first', index)
    assert.deepEqual(moved, { first: visible, second: [], archive: ['u'] })
    assert.deepEqual(arrangeContainers(moved, ['first', 'second'], items).first, [...visible, 'u'])
    assert.deepEqual(arrangeContainers(moved, ['first', 'second', 'archive'], items).archive, ['u'])
  }
})

test('dropping after a fallback records the preceding key and retains its saved container entry', () => {
  const raw = { first: ['a'], second: ['x'], archive: ['u'] }
  const items = ['a', 'x', 'u']
  const moved = drop(raw, ['first', 'second'], items, 'x', 'first', 2)
  assert.deepEqual(moved, { first: ['a', 'u', 'x'], second: [], archive: ['u'] })
  assert.deepEqual(arrangeContainers(moved, ['first', 'second'], items).first, ['a', 'u', 'x'])
  // When both containers render, their declaration order determines which displays a shared key.
  assert.deepEqual(arrangeContainers(moved, ['first', 'second', 'archive'], items).archive, [])
})
