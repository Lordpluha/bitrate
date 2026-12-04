import { useNavigate } from '@tanstack/react-router'
import type { AnchorHTMLAttributes, MouseEvent, Ref } from 'react'

export type AppLinkProps = Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> & {
  /** An in-app address from `ROUTES`. */
  href: string
  replace?: boolean
  ref?: Ref<HTMLAnchorElement>
}

/** A click the browser should keep: a modified click, a middle click, or one already handled. */
const isPlainClick = (event: MouseEvent<HTMLAnchorElement>) =>
  !event.defaultPrevented &&
  event.button === 0 &&
  !event.metaKey &&
  !event.ctrlKey &&
  !event.shiftKey &&
  !event.altKey

/**
 * A link to a screen. It is a real anchor (keyboard, focus and accessibility behave), and a
 * plain click navigates inside the window without reloading, so playback never stops.
 */
export const AppLink = ({ href, replace, onClick, ref, ...anchorProps }: AppLinkProps) => {
  const navigate = useNavigate()

  const handleClick = (event: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(event)
    if (!isPlainClick(event)) return
    event.preventDefault()
    void navigate({ href, replace })
  }

  return <a {...anchorProps} href={href} onClick={handleClick} ref={ref} />
}
