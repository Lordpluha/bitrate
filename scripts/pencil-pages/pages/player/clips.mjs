// Web-player page spec: the clip viewer (ADR-0084, specs/track-clips.md).
import { viewerDesktop, viewerMobile } from './clip-viewer-parts.mjs'
import { clipViewerStates } from './clip-viewer-states.mjs'

export const clipViewerPages = {
  'clip-viewer': {
    title: 'Clip viewer',
    route: '/main · clip viewer over the current page',
    context:
      'Opened from Now Playing, the track menu, album and artist clips. Pauses the audio player; the clip plays with its own sound. Uploaded clips play in <bitrate-video> (480p/720p, ABR); YouTube clips load behind a click-to-load facade from youtube-nocookie.com and then show YouTube’s own controls, which Bitrate does not draw over.',
    desktop: () => viewerDesktop('Clip viewer'),
    mobile: () => viewerMobile('Clip viewer'),
    states: clipViewerStates(),
  },
}
