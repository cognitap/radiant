import { createRef, StrictMode } from 'react'
import { expect, test, vi } from 'vitest'
import { commands, userEvent } from 'vitest/browser'
import {
  NavLink,
  NavLinkGroup,
  NavLinkGroupTrigger,
  NavLinkGroupContent,
  ThemeScope,
  defineTheme
} from '../../src/index.js'
import { mount, click, key, pause } from './familyHarness.js'

test('active navigation hydrates as labelled native anchors with actual refs and protected identities', async () => {
  const ref = createRef<HTMLAnchorElement>(),
    clicked = vi.fn(),
    tree = (active: boolean) => (
      <StrictMode>
        <NavLink
          href="#nav-destination"
          ref={ref}
          active={active}
          onClick={clicked}
          description="People enrolled"
          icon={
            <svg>
              <title>Decorative icon</title>
            </svg>
          }
          data-slot="custom"
          render={props => (
            <a
              {...props}
              data-adapter="yes"
            >
              {props.children}
            </a>
          )}
        >
          Participants
        </NavLink>
        <div
          id="nav-destination"
          tabIndex={-1}
        >
          Destination
        </div>
      </StrictMode>
    ),
    original = location.href
  try {
    const { host, render } = await mount(tree(true), true),
      link = host.querySelector('a')!
    expect(ref.current).toBe(link)
    expect(link.dataset.slot).toBe('link nav-link custom')
    expect(link.getAttribute('aria-current')).toBe('page')
    expect(link.getAttribute('data-selected')).toBe('')
    expect(link).toHaveAccessibleName('Participants People enrolled')
    link.focus()
    await key('{Enter}')
    expect(location.hash).toBe('#nav-destination')
    expect(clicked).toHaveBeenCalledOnce()
    await render(tree(false))
    expect(link.hasAttribute('aria-current')).toBe(false)
    expect(link.hasAttribute('data-selected')).toBe(false)
    expect(host.querySelector('a')).toBe(link)
  } finally {
    history.replaceState(null, '', original)
  }
})
test('native group keyboard disclosure excludes closed links from Tab and preserves the controlled owner', async () => {
  const ref = createRef<HTMLDetailsElement>(),
    request = vi.fn(),
    tree = (open?: boolean) => (
      <>
        <button>Before</button>
        <NavLinkGroup
          ref={ref}
          {...(open === undefined ? {} : { open, onOpenChange: request })}
        >
          <NavLinkGroupTrigger>Projects</NavLinkGroupTrigger>
          <NavLinkGroupContent>
            <NavLink href="#project">Project</NavLink>
          </NavLinkGroupContent>
        </NavLinkGroup>
        <button>After</button>
      </>
    ),
    { host, render } = await mount(tree(), true),
    summary = host.querySelector('summary')!,
    buttons = host.querySelectorAll('button')
  expect(ref.current).toBe(host.querySelector('details'))
  expect(getComputedStyle(ref.current!).borderWidth).toBe('0px')
  await click(buttons[0]!)
  await key('{Tab}')
  expect(document.activeElement).toBe(summary)
  await key('{Tab}')
  expect(document.activeElement).toBe(buttons[1])
  summary.focus()
  await key('{Enter}')
  await pause(30)
  expect(ref.current?.open).toBe(true)
  await key('{Tab}')
  expect(document.activeElement).toBe(host.querySelector('a'))
  await render(<div>{tree(false)}</div>)
  const controlledSummary = host.querySelector('summary')!
  expect(ref.current?.open).toBe(false)
  expect(request).not.toHaveBeenCalled()
  controlledSummary.focus()
  await key(' ')
  await pause(30)
  expect(request).toHaveBeenCalledExactlyOnceWith(true)
  expect(ref.current?.open).toBe(false)
})
test('theme, host and part styles preserve active hover contrast, narrow wrapping, RTL and shared control sizes', async () => {
  const theme = defineTheme({
    id: 'nav-test',
    name: 'Navigation test',
    components: {
      navLink: {
        gap: '11px',
        activeBackground: 'rgb(20, 30, 40)',
        activeColor: 'rgb(250, 250, 250)',
        indicatorColor: 'rgb(70, 110, 190)',
        indent: '19px'
      }
    }
  })
  for (const [controlSize, height] of [
    ['small', 32],
    ['medium', 40],
    ['large', 48]
  ] as const) {
    const { host } = await mount(
        <ThemeScope theme={theme}>
          <div
            dir="rtl"
            style={{ width: '220px' }}
          >
            <NavLink
              href="#x"
              active
              controlSize={controlSize}
              icon={<svg />}
            >
              Overview
            </NavLink>
            <NavLinkGroup defaultOpen>
              <NavLinkGroupTrigger controlSize={controlSize}>Projects</NavLinkGroupTrigger>
              <NavLinkGroupContent>
                <NavLink
                  href="#long"
                  parts={{ label: { style: { fontWeight: 700 } } }}
                >
                  LongUnbrokenDestinationNameThatMustWrap
                </NavLink>
              </NavLinkGroupContent>
            </NavLinkGroup>
          </div>
        </ThemeScope>
      ),
      link = host.querySelector('a')!,
      summary = host.querySelector('summary')!,
      content = host.querySelector<HTMLElement>('[data-slot~="nav-link-group-content"]')!
    expect(link.getBoundingClientRect().height).toBe(height)
    expect(summary.getBoundingClientRect().height).toBe(height)
    expect(getComputedStyle(link).gap).toBe('11px')
    const linkStyle = getComputedStyle(link)
    expect(linkStyle.borderWidth).toBe('1px')
    expect(linkStyle.borderColor).toBe('rgb(70, 110, 190)')
    const summaryStyle = getComputedStyle(summary)
    expect(summaryStyle.borderBottomLeftRadius).toBe(summaryStyle.borderTopLeftRadius)
    expect(summaryStyle.borderBottomRightRadius).toBe(summaryStyle.borderTopRightRadius)
    expect(getComputedStyle(content).paddingRight).toBe('19px')
    expect(host.querySelector('details')!.scrollWidth).toBeLessThanOrEqual(220)
    await userEvent.hover(link)
    expect(getComputedStyle(link).color).toBe('rgb(250, 250, 250)')
    expect(getComputedStyle(link).backgroundColor).toBe('rgb(20, 30, 40)')
    expect(
      getComputedStyle(
        host.querySelectorAll('a')[1]!.querySelector('span[data-slot="nav-link-label"]')!
      ).fontWeight
    ).toBe('700')
  }
})
test('forced colors retain an active cue and native keyboard focus with reduced disclosure motion', async () => {
  await commands.emulatePreferences({ forcedColors: 'active', reducedMotion: 'reduce' })
  const { host } = await mount(
      <>
        <button>Before</button>
        <NavLink
          href="#x"
          active
        >
          Overview
        </NavLink>
        <NavLinkGroup>
          <NavLinkGroupTrigger>Projects</NavLinkGroupTrigger>
          <NavLinkGroupContent>
            <NavLink href="#p">Project</NavLink>
          </NavLinkGroupContent>
        </NavLinkGroup>
      </>
    ),
    link = host.querySelector('a')!,
    summary = host.querySelector('summary')!
  await click(host.querySelector('button')!)
  await key('{Tab}')
  expect(document.activeElement).toBe(link)
  expect(getComputedStyle(link).outlineWidth).toBe('2px')
  expect(getComputedStyle(link).color).not.toBe(getComputedStyle(link).backgroundColor)
  await key('{Tab}')
  expect(document.activeElement).toBe(summary)
  await key('{Enter}')
  await pause(30)
  expect(host.querySelector('details')?.open).toBe(true)
  expect(getComputedStyle(summary.querySelector('svg')!).transitionProperty).toBe('none')
})
