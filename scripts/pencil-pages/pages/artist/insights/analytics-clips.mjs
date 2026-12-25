// The clip tiles of analytics (ADR-0084): clip views and YouTube opens, and the most watched clips. A view
// of an uploaded clip counts after 30 s or half its length; YouTube clips count opens only, since views
// inside the YouTube player are not visible to Bitrate. Neither changes plays or listeners.
import { dashboardTile } from '../workspace/dashboard-tile.mjs'

const TOP_CLIPS = [
  ['Night Signal · Official video', '812 views'],
  ['Night Signal (Lyrics) · YouTube', '214 opens'],
  ['Afterglow — Live at Volta · Live', '102 views'],
]

/** Clip tile builders bound to the screen helpers `ui`. */
export function clipTiles(ui) {
  const { W, P, KV } = ui
  const tile = dashboardTile(ui)
  const hued = (icon, label, value, caption) =>
    W(
      'Stat/Hue',
      { name: `Stat / ${label}`, width: 'fill_container' },
      {
        icon: { icon },
        label: { content: label },
        value: { content: value },
        caption: { content: caption },
      },
    )
  const clipViews = (c) =>
    tile(
      'Clip views',
      'clapperboard',
      [
        hued('eye', 'Views', '1,128', 'Uploaded clips watched for 30 s or half their length.'),
        hued('youtube', 'YouTube opens', '342', 'Views inside YouTube are counted by YouTube.'),
      ],
      c,
    )
  const topClips = (c) =>
    tile(
      'Top clips',
      'list-video',
      [
        P('Muted', 'Clip views never change plays or listeners.'),
        ...TOP_CLIPS.map(([name, value]) => KV(name, value)),
      ],
      c,
    )
  return { clipViews, topClips }
}
