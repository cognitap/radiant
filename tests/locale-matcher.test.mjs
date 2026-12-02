import assert from 'node:assert/strict'
import test from 'node:test'
import { createLocaleMatcher } from '../dist/library/internal/localeMatcher.js'

test('localized option matches respect whole graphemes, expansions, accents and case', () => {
  for (const [locale, text, query, expected] of [
    ['en', 'Office-ﬃ', 'ffi', true],
    ['en', 'A-ﬃ!', 'ffi', true],
    ['en', 'A-ﬃ!', 'fi', false],
    ['en', 'Cafe\u0301!', 'fé', true],
    ['en', 'Cafe\u0301!', 'fe', false],
    ['en', 'ab\u00adcd!', 'abcd', true],
    ['en', 'A👩‍🔬B', '👩', false],
    ['tr', 'İzmir', 'iz', true],
    ['tr', 'Iğdır', 'iğ', false],
    ['da', 'Blå!', 'aa', true],
    ['en-u-kn', 'Rack-0002', '-2', true]
  ]) {
    assert.equal(
      createLocaleMatcher(locale).match(query, 'substring')(text),
      expected,
      locale + ' ' + text + ' / ' + query
    )
  }
})

test('repeated searches agree with exhaustive collation over grapheme boundaries', () => {
  const texts = [
    'São-Paulo!',
    'Cafe\u0301 / Φ',
    'Aa/Å æ-œ',
    'A-ﬃ!\u00adZ',
    'Dzsungel–Llan',
    '東京 서울',
    '👩‍🔬/👩',
    'Iğdır/İzmir'
  ]
  const queries = [
    'zz',
    'zza',
    'Zz',
    'Ω',
    'ΩΩ',
    'a',
    'å',
    'ae',
    'A-',
    'ffi!',
    '👩',
    '/',
    'pa',
    'o!',
    'fé',
    'i',
    'ı',
    '東',
    '서울',
    'll',
    'дз',
    'aa',
    ''
  ]
  for (const locale of ['en', 'de', 'da', 'tr', 'hu', 'cy', 'ja', 'en-u-kn']) {
    const matcher = createLocaleMatcher(locale)
    const collator = new Intl.Collator(locale, {
      usage: 'search',
      sensitivity: 'accent',
      ignorePunctuation: false
    })
    const segmenter = new Intl.Segmenter(locale)
    for (const text of texts) {
      const item = {}
      const offsets = [
        0,
        ...Array.from(segmenter.segment(text), ({ index, segment }) => index + segment.length)
      ]
      for (const query of queries) {
        for (const mode of ['prefix', 'substring']) {
          const expected =
            !query ||
            offsets.some(
              (start, i) =>
                (mode === 'substring' || start === 0) &&
                offsets
                  .slice(i + 1)
                  .some(end => collator.compare(text.slice(start, end), query) === 0)
            )
          assert.equal(
            matcher.match(query, mode)(text, item),
            expected,
            [locale, text, query, mode].join(' / ')
          )
        }
      }
    }
  }
})

test('replacing the text on an existing item discards its previous search data', () => {
  const matcher = createLocaleMatcher('tr')
  const item = {}
  const matches = matcher.match('東京', 'substring')
  assert.equal(matches('İzmir / Bursa', item), false)
  assert.equal(matches('東京 / Bursa', item), true)
})

test('a contraction outside its starting grapheme’s collation range remains searchable', () => {
  const match = createLocaleMatcher('da').match
  const item = {}
  assert.equal(match('ååå', 'substring')('x-aab', item), false)
  assert.equal(match('åb', 'substring')('x-aab', item), true)
})

test('punctuated labels use bounded windows and mixed-script labels reuse verified ranges', t => {
  const compare = Object.getOwnPropertyDescriptor(Intl.Collator.prototype, 'compare').get
  let comparisons = 0
  t.mock.getter(Intl.Collator.prototype, 'compare', function () {
    const original = compare.call(this)
    return (a, b) => {
      comparisons++
      return original(a, b)
    }
  })
  const { match } = createLocaleMatcher('en')
  const label = 'Café (floor 2) / '.repeat(6)
  assert.equal(match('zz', 'substring')(label, {}), false)
  assert.ok(comparisons <= label.length)
  const item = {}
  const mixed = 'Αθήνα / Київ / 東京 / القاهرة / 서울 / '.repeat(3)
  assert.equal(match('zz', 'substring')(mixed, item), false)
  comparisons = 0
  assert.equal(match('zzz', 'substring')(mixed, item), false)
  assert.ok(comparisons <= 3 * mixed.length)
})
