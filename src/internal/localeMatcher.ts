import { supportedLocale } from './locale.js'

const asciiWords = /^[A-Za-z0-9 ]*$/

// These NFC letters and printable ASCII each occupy one grapheme and one base letter or
// symbol in English search collation. Ligatures, sharp s and ignorable marks stay on the general path.
const simpleLatin = /^[\x20-\x7eÀ-ÅÇ-ÏÑ-ÖÙ-Ýà-åç-ïñ-öù-ýÿ]*$/u

type PreparedLabel = {
  text: string
  folded?: string
  latin?: string | null
  offsets?: number[]
  bounds?: Uint8Array
}

export function createLocaleMatcher(locale: string) {
  const collator = new Intl.Collator(supportedLocale(Intl.Collator, locale), {
    localeMatcher: 'lookup',
    usage: 'search',
    sensitivity: 'accent',
    ignorePunctuation: false
  })
  const segmenter = new Intl.Segmenter(supportedLocale(Intl.Segmenter, locale), {
    localeMatcher: 'lookup'
  })
  const matches = (left: string, right: string) => collator.compare(left, right) === 0

  const { locale: matchingLocale, numeric, ignorePunctuation } = collator.resolvedOptions()
  const simpleEnglish = matchingLocale.split('-')[0] === 'en' && !numeric && !ignorePunctuation
  const labels = new WeakMap<object, PreparedLabel>()

  function latinText(text: string) {
    const normalized = text.normalize('NFC')
    return simpleLatin.test(normalized) ? normalized : null
  }

  // Certify a collation bound against every span beginning at this grapheme. A
  // contraction can move a span outside the usual [first, first + U+FFFF] range.
  function outsideRange(
    text: string,
    offsets: number[],
    start: number,
    query: string,
    bounds: Uint8Array
  ) {
    const first = text.slice(offsets[start], offsets[start + 1])
    const below = collator.compare(query, first) < 0
    const bound = below ? first : first + '\uffff'
    if (!below && collator.compare(query, bound) <= 0) return false

    const flag = below ? 1 : 2
    if (bounds[start] & flag) return true
    for (let end = start + 1; end < offsets.length; end++) {
      const order = collator.compare(text.slice(offsets[start], offsets[end]), bound)
      if (below ? order < 0 : order > 0) return false
    }
    bounds[start] |= flag
    return true
  }

  function match(query: string, mode: 'prefix' | 'substring') {
    if (!query) return () => true
    const foldedQuery = asciiWords.test(query) ? query.toLocaleLowerCase(matchingLocale) : undefined
    const latinQuery = simpleEnglish ? latinText(query) : null
    return (text: string, item?: object) => {
      let label = item && labels.get(item)
      if (!label || label.text !== text) {
        label = { text }
        if (item) labels.set(item, label)
      }
      if (foldedQuery !== undefined && asciiWords.test(text)) {
        const folded = (label.folded ??= text.toLocaleLowerCase(matchingLocale))
        return mode === 'prefix' ? folded.startsWith(foldedQuery) : folded.includes(foldedQuery)
      }
      if (latinQuery !== null) {
        if (label.latin === undefined) label.latin = latinText(text)
        if (label.latin !== null) {
          const last = label.latin.length - latinQuery.length
          const end = mode === 'prefix' ? Math.min(last, 0) : last
          for (let start = 0; start <= end; start++) {
            if (matches(label.latin.slice(start, start + latinQuery.length), latinQuery))
              return true
          }
          return false
        }
      }

      const offsets = (label.offsets ??= [
        0,
        ...Array.from(segmenter.segment(text), ({ index, segment }) => index + segment.length)
      ])
      const starts = mode === 'prefix' ? Math.min(1, offsets.length - 1) : offsets.length - 1
      const bounds = item ? (label.bounds ??= new Uint8Array(offsets.length - 1)) : undefined
      for (let start = 0; start < starts; start++) {
        if (bounds && outsideRange(text, offsets, start, query, bounds)) continue
        for (let end = start + 1; end < offsets.length; end++) {
          if (matches(text.slice(offsets[start], offsets[end]), query)) return true
        }
      }
      return false
    }
  }

  return {
    match,
    typeaheadQuery(text: string) {
      const keys = Array.from(segmenter.segment(text), ({ segment }) => segment)
      const first = keys[0] ?? ''
      return keys.every(key => matches(key, first)) ? first : text
    },
    isSingleKey(text: string) {
      const first = segmenter.segment(text).containing(0)
      return first?.segment === text
    }
  }
}
