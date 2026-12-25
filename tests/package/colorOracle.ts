// @ts-nocheck
export const fixtures = [
  '#7C3AED',
  '#FF0000',
  '#0000FF',
  '#FFFF00',
  '#00FF00',
  '#00FFFF',
  '#7F6A75',
  '#F5E6FF',
  '#17111F',
  '#808080',
  '#000000',
  '#FFFFFF'
]
// Independent WCAG relative luminance of final sRGB bytes; never OKLCH L or rounded thresholds.
export function ratio(a, b) {
  const Y = hex =>
    [1, 3, 5]
      .map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
      .map(c => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
      .reduce((sum, c, i) => sum + c * [0.2126, 0.7152, 0.0722][i], 0)
  return (Math.max(Y(a), Y(b)) + 0.05) / (Math.min(Y(a), Y(b)) + 0.05)
}
