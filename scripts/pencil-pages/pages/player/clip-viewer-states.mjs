import { R, Skeleton, state } from '../../ui.mjs'
import { clipList, titleBlock, viewerDesktop, viewerMobile } from './clip-viewer-parts.mjs'

import { yt, facade, ytInfo, unavailable } from './clip-viewer-state-parts.mjs'
import { clipViewerProblemStates } from './clip-viewer-states-problems.mjs'

/** The viewer states, in the order the page file draws them. */
export const clipViewerStates = () => [
  state(
    'YouTube · before loading',
    () =>
      viewerDesktop('YouTube facade', {
        surface: facade(false),
        info: ytInfo(false),
        list: clipList(320, yt),
      }),
    () =>
      viewerMobile('YouTube facade', {
        surface: facade(true),
        info: ytInfo(true),
        list: clipList('fill_container', yt),
      }),
  ),
  state(
    'Loading',
    () => viewerDesktop('Loading', { surface: R('Clip/Player Loading'), list: Skeleton('list') }),
    () =>
      viewerMobile('Loading', {
        surface: R('Clip/Player Loading Mobile'),
        list: Skeleton('list', true),
      }),
  ),
  state(
    'Ended · resume track',
    () => viewerDesktop('Ended', { surface: R('Clip/Ended'), info: [titleBlock(false)] }),
    () => viewerMobile('Ended', { surface: R('Clip/Ended Mobile'), info: [titleBlock(true)] }),
  ),
  state(
    'Unavailable',
    () =>
      viewerDesktop('Unavailable', {
        surface: unavailable(
          false,
          'This clip is unavailable',
          'It was removed from YouTube or taken down.',
        ),
      }),
    () =>
      viewerMobile('Unavailable', {
        surface: unavailable(
          true,
          'This clip is unavailable',
          'It was removed from YouTube or taken down.',
        ),
      }),
  ),
  ...clipViewerProblemStates(),
]
