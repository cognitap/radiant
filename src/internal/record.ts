/** Store a caller-defined key as an ordinary enumerable data property, including __proto__. */
export function setOwnEntry<T>(record: Record<string, T>, key: string, value: NoInfer<T>): void {
  Object.defineProperty(record, key, {
    value,
    enumerable: true,
    writable: true,
    configurable: true
  })
}
