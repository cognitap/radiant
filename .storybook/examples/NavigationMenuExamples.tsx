import { useId } from 'react'
import {
  NavigationMenu,
  NavigationMenuList,
  NavigationMenuItem,
  NavigationMenuTrigger,
  NavigationMenuLink,
  NavigationMenuViewport,
  NavigationMenuContent,
  type NavigationMenuProps
} from '../../src/index.js'
import { MotionProvider } from '../../src/motion/react.js'

type SiteSectionsProps = Pick<
  NavigationMenuProps,
  'controlSize' | 'dir' | 'openDelay' | 'closeDelay'
>

export function SiteSections(props: SiteSectionsProps) {
  const id = useId()
  return (
    <div style={{ width: 'min(28rem, calc(100vw - 2rem))', maxWidth: '100%', minHeight: '13rem' }}>
      <NavigationMenu
        {...props}
        aria-label="Example site"
      >
        <NavigationMenuList>
          <NavigationMenuItem>
            <NavigationMenuTrigger value="learn">Learn</NavigationMenuTrigger>
          </NavigationMenuItem>
          <NavigationMenuItem>
            <NavigationMenuTrigger value="project">Project</NavigationMenuTrigger>
          </NavigationMenuItem>
          <NavigationMenuItem>
            <NavigationMenuLink href={`#${id}-overview`}>Overview</NavigationMenuLink>
          </NavigationMenuItem>
        </NavigationMenuList>
        <MotionProvider>
          <NavigationMenuViewport>
            <NavigationMenuContent value="learn">
              <div style={{ display: 'grid', gap: '.5rem' }}>
                <NavigationMenuLink href={`#${id}-start`}>Getting started</NavigationMenuLink>
                <NavigationMenuLink href={`#${id}-foundations`}>Foundations</NavigationMenuLink>
              </div>
            </NavigationMenuContent>
            <NavigationMenuContent value="project">
              <NavigationMenuLink href={`#${id}-releases`}>Release notes</NavigationMenuLink>
            </NavigationMenuContent>
          </NavigationMenuViewport>
        </MotionProvider>
      </NavigationMenu>
      <div style={{ marginTop: '1rem', display: 'grid', gap: '.5rem' }}>
        <p
          id={`${id}-overview`}
          tabIndex={-1}
        >
          Project overview
        </p>
        <p
          id={`${id}-start`}
          tabIndex={-1}
        >
          Installation
        </p>
        <p
          id={`${id}-foundations`}
          tabIndex={-1}
        >
          Design foundations
        </p>
        <p
          id={`${id}-releases`}
          tabIndex={-1}
        >
          Latest release
        </p>
      </div>
    </div>
  )
}
