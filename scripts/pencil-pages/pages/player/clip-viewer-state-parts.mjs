import { R, L } from '../../ui.mjs'
import { CLIPS, titleBlock, pausedBar } from './clip-viewer-parts.mjs'

export const yt = [
  ['Clip/List Row', 'OFFICIAL VIDEO', 'Afterglow', 'Bitrate', 'clapperboard'],
  ['Clip/List Row Active', 'NOW WATCHING', 'Afterglow (Lyrics)', 'YouTube', 'youtube'],
  CLIPS[2],
]
export const facade = (mobile) =>
  R(
    mobile ? 'Clip/YouTube Facade Mobile' : 'Clip/YouTube Facade',
    {},
    { title: { content: 'Afterglow (Lyrics)' } },
  )
/* a message state takes the video's place, at the video's height */
export const stage = (mobile, node) =>
  L(
    {
      name: 'State Stage',
      width: mobile ? 'fill_container' : 960,
      height: mobile ? 201 : 540,
      layout: 'vertical',
    },
    [node],
  )
export const ytInfo = (mobile) => [
  titleBlock(mobile, 'LYRIC VIDEO', 'Afterglow (Lyrics)'),
  pausedBar(mobile),
]
export const unavailable = (mobile, title, desc) =>
  R(
    mobile ? 'Clip/Unavailable Mobile' : 'Clip/Unavailable',
    {},
    { title: { content: title }, desc: { content: desc } },
  )
