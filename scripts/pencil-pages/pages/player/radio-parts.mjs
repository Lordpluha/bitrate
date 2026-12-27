// Shared pieces of the radio / autoplay states: play sources, status pills and skeleton rows.
import { Col, R } from '../../ui.mjs'

export const RADIO = [
  'radio',
  'Radio · based on Afterglow',
  'Similar tracks keep coming as you listen',
]
export const AUTO = [
  'infinity',
  'Autoplay · similar to what you played',
  'Turn it off in Settings → Playback',
]
export const source = ([icon, title, meta]) =>
  R('Queue/Source', {}, { icon: { icon }, title: { content: title }, meta: { content: meta } })
export const pill = (kind, label) => R(`Status/${kind}`, {}, { label: { content: label } })
export const skeleton = (mobile, n = 4) =>
  Col(
    { name: 'Skeleton Rows', gap: mobile ? 16 : 4, width: 'fill_container' },
    Array.from({ length: n }, () =>
      R(mobile ? 'Skeleton/Track Row Mobile' : 'Skeleton/Track Row', { width: 'fill_container' }),
    ),
  )
