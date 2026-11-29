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
            <NavigationMenuLink href="#overview">Overview</NavigationMenuLink>
          </NavigationMenuItem>
        </NavigationMenuList>
        <MotionProvider>
          <NavigationMenuViewport>
            <NavigationMenuContent value="learn">
              <div style={{ display: 'grid', gap: '.5rem' }}>
                <NavigationMenuLink href="#getting-started">Getting started</NavigationMenuLink>
                <NavigationMenuLink href="#foundations">Foundations</NavigationMenuLink>
              </div>
            </NavigationMenuContent>
            <NavigationMenuContent value="project">
              <NavigationMenuLink href="#release-notes">Release notes</NavigationMenuLink>
            </NavigationMenuContent>
          </NavigationMenuViewport>
        </MotionProvider>
      </NavigationMenu>
    </div>
  )
}
