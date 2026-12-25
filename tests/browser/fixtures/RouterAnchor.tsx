import type { LinkRenderProps } from '../../../src/index.js'

// A consumer router owns interception. Link supplies resolved native props;
// the adapter calls the consumer once and leaves browser-owned activations alone.
export function RouterAnchor({
  navigate,
  onClick,
  href,
  target,
  download,
  children,
  ...props
}: LinkRenderProps & {
  navigate: (href: string) => void
}) {
  return (
    <a
      {...props}
      href={href}
      target={target}
      download={download}
      onClick={event => {
        onClick?.(event)
        if (
          event.defaultPrevented ||
          event.button !== 0 ||
          event.metaKey ||
          event.ctrlKey ||
          event.shiftKey ||
          event.altKey ||
          (target && target !== '_self') ||
          (download !== undefined && download !== false) ||
          !href ||
          new URL(href, event.currentTarget.ownerDocument.baseURI).origin !== location.origin
        )
          return
        event.preventDefault()
        navigate(href)
      }}
    >
      {children}
    </a>
  )
}
