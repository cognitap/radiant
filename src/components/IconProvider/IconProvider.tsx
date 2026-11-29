'use client'

import { createContext, useContext, useMemo, type ReactNode } from 'react'
import { cn } from 'cn'
import { ICON_NAMES, type IconName, type IconSet } from './iconNames.js'

const IconContext = createContext<IconSet>({})

export type IconProviderProps = {
  /** Replaces Radiant's built-in icons below this provider. Omitted or undefined names inherit from an outer provider, then the built-in icon. */
  icons: IconSet
  children?: ReactNode
}

export function IconProvider({ icons, children }: IconProviderProps) {
  const parent = useContext(IconContext)
  for (const name of Object.keys(icons))
    if (!(ICON_NAMES as readonly string[]).includes(name))
      throw new TypeError(`IconProvider has no icon named "${name}".`)
  const resolved = ICON_NAMES.map(name => icons[name] ?? parent[name])
  // Keyed on each resolved icon, so an inline `icons` object does not re-render every consumer.
  const value = useMemo(
    () =>
      Object.fromEntries(
        ICON_NAMES.flatMap((name, index) => (resolved[index] ? [[name, resolved[index]]] : []))
      ) as IconSet,
    // oxlint-disable-next-line react-hooks/exhaustive-deps -- ICON_NAMES is fixed, so the list keeps its length.
    resolved
  )
  return <IconContext value={value}>{children}</IconContext>
}

/** Whether a provider supplies `name`. */
export function useHasIcon(name: IconName): boolean {
  return useContext(IconContext)[name] !== undefined
}

/** Draws the app's icon for `name` in a one-em square, or `fallback` when no provider supplies one. */
export function StandardIcon({
  name,
  className,
  fallback
}: {
  name: IconName
  className?: string
  fallback: ReactNode
}) {
  const Supplied = useContext(IconContext)[name]
  if (!Supplied) return fallback
  return (
    <Supplied
      aria-hidden
      className={cn('inline-block size-[1em] shrink-0', className)}
    />
  )
}

/** Shared fallback for controls that use the Font Awesome chevron. */
export function FontAwesomeChevronDown({ className }: { className: string }) {
  return (
    // Font Awesome Free 6.7.2 by Fonticons, Inc. (https://fontawesome.com).
    // CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/). Viewport shifted for centering.
    <svg
      viewBox="0 32 512 512"
      className={className}
      fill="currentColor"
    >
      <path d="M233.4 406.6c12.5 12.5 32.8 12.5 45.3 0l192-192c12.5-12.5 12.5-32.8 0-45.3s-32.8-12.5-45.3 0L256 338.7 86.6 169.4c-12.5-12.5-32.8-12.5-45.3 0s-12.5 32.8 0 45.3l192 192z" />
    </svg>
  )
}

/** Directional Font Awesome chevrons with centered artwork. */
export function FontAwesomeChevronHorizontal({
  direction,
  className
}: {
  direction: 'left' | 'right'
  className: string
}) {
  const left = direction === 'left'
  return (
    // Font Awesome Free 6.7.2 by Fonticons, Inc. (https://fontawesome.com).
    // CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/). Viewports shifted for centering.
    <svg
      aria-hidden="true"
      viewBox={left ? '-32 0 320 512' : '32 0 320 512'}
      className={className}
      fill="currentColor"
    >
      <path
        d={
          left
            ? 'M9.4 233.4c-12.5 12.5-12.5 32.8 0 45.3l192 192c12.5 12.5 32.8 12.5 45.3 0s12.5-32.8 0-45.3L77.3 256 246.6 86.6c12.5-12.5 12.5-32.8 0-45.3s-32.8-12.5-45.3 0l-192 192z'
            : 'M310.6 233.4c12.5 12.5 12.5 32.8 0 45.3l-192 192c-12.5 12.5-32.8 12.5-45.3 0s-12.5-32.8 0-45.3L242.7 256 73.4 86.6c-12.5-12.5-12.5-32.8 0-45.3s32.8-12.5 45.3 0l192 192z'
        }
      />
    </svg>
  )
}

/** Shared fallback for controls that use the Font Awesome check. */
export function FontAwesomeCheck({ className }: { className: string }) {
  return (
    // Font Awesome Free 6.7.2 by Fonticons, Inc. (https://fontawesome.com).
    // CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/).
    <svg
      viewBox="0 32 448 448"
      className={className}
      fill="currentColor"
    >
      <path d="M438.6 105.4c12.5 12.5 12.5 32.8 0 45.3l-256 256c-12.5 12.5-32.8 12.5-45.3 0l-128-128c-12.5-12.5-12.5-32.8 0-45.3s32.8-12.5 45.3 0L160 338.7 393.4 105.4c12.5-12.5 32.8-12.5 45.3 0z" />
    </svg>
  )
}
