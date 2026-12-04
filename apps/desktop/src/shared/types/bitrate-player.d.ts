import type { BitratePlayerElement } from '@bitrate/player/contract'
import type { DetailedHTMLProps, HTMLAttributes } from 'react'

type TagProps<TElement extends HTMLElement> = DetailedHTMLProps<
  HTMLAttributes<TElement>,
  TElement
> & {
  chrome?: 'bar' | 'mini' | 'expanded' | 'floating' | 'none'
  'media-session'?: boolean
  size?: 'sm' | 'md' | 'lg'
  variant?: 'full' | 'stacked' | 'thin'
  controls?: string
}

/**
 * `<bitrate-player>` and its parts in JSX. Attributes only: array, object and callback
 * properties are set on the element instance after `defineBitratePlayer()` resolves.
 */
declare module 'react' {
  namespace JSX {
    interface IntrinsicElements {
      'bitrate-player': TagProps<BitratePlayerElement>
      'bitrate-player-cover': TagProps<HTMLElement>
      'bitrate-player-meta': TagProps<HTMLElement>
      'bitrate-player-transport': TagProps<HTMLElement>
      'bitrate-player-seek': TagProps<HTMLElement>
      'bitrate-player-volume': TagProps<HTMLElement>
      'bitrate-player-actions': TagProps<HTMLElement>
      'bitrate-player-quality': TagProps<HTMLElement>
      'bitrate-player-error': TagProps<HTMLElement>
    }
  }
}
