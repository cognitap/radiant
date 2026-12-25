import { Children, type ReactNode } from 'react'

/** Text of plain string children, for naming a handle before the item renders. */
export function plainText(children: ReactNode): string {
  return Children.toArray(children)
    .filter(child => typeof child === 'string' || typeof child === 'number')
    .join('')
    .trim()
}
