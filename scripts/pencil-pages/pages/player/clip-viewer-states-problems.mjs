// Clip viewer problem and overlay states (ADR-0084): errors, quality menu, report, offline, not found.
import { Button, Select } from '../../kit.mjs'
import { Tx, Panel, Menu, EmptyState, ErrorState, OfflineState, state } from '../../ui.mjs'
import { titleBlock, pausedBar, viewerDesktop, viewerMobile } from './clip-viewer-parts.mjs'

import { stage, unavailable } from './clip-viewer-state-parts.mjs'

/** Error, overlay and edge states of the viewer. */
export const clipViewerProblemStates = () => [
  state(
    'Playback error',
    () =>
      viewerDesktop('Playback error', {
        surface: unavailable(
          false,
          'Couldn’t play this clip',
          'Check your connection and try again.',
        ),
        info: [
          titleBlock(false),
          Button('Try again', 'default', { icon: 'rotate-ccw' }),
          pausedBar(false),
        ],
      }),
    () =>
      viewerMobile('Playback error', {
        surface: unavailable(
          true,
          'Couldn’t play this clip',
          'Check your connection and try again.',
        ),
        info: [
          titleBlock(true),
          Button('Try again', 'large-default', { icon: 'rotate-ccw', width: 'fill_container' }),
        ],
      }),
  ),
  state(
    'Quality menu',
    () =>
      viewerDesktop('Quality', {
        info: [titleBlock(false), Menu([['Auto · 720p'], ['720p'], ['480p']]), pausedBar(false)],
      }),
    () =>
      viewerMobile('Quality', {
        info: [titleBlock(true), Menu([['Auto · 720p'], ['720p'], ['480p']])],
        list: null,
      }),
  ),
  state(
    'Report clip',
    () =>
      viewerDesktop('Report', {
        info: [
          titleBlock(false),
          Panel(
            [
              Tx('H3', 'Report clip'),
              Select('Reason', 'Copyright or rights issue', 'fill_container'),
              Button('Send report', 'default'),
            ],
            { width: 480 },
          ),
        ],
      }),
    () =>
      viewerMobile('Report', {
        info: [
          Tx('H3', 'Report clip'),
          Select('Reason', 'Copyright or rights issue'),
          Button('Send report', 'large-default', { width: 'fill_container' }),
        ],
        list: null,
      }),
  ),
  state(
    'Single clip',
    () => viewerDesktop('Single clip', { list: null }),
    () => viewerMobile('Single clip', { list: null }),
  ),
  state(
    'Offline',
    () =>
      viewerDesktop('Offline', {
        surface: stage(
          false,
          OfflineState(
            'You’re offline',
            'Clips need a connection. Your downloads still play.',
            'Try again',
          ),
        ),
        info: [],
        list: null,
      }),
    () =>
      viewerMobile('Offline', {
        surface: stage(
          true,
          OfflineState('You’re offline', 'Clips need a connection.', 'Try again'),
        ),
        info: [],
        list: null,
      }),
  ),
  state(
    'Not found',
    () =>
      viewerDesktop('Not found', {
        surface: stage(
          false,
          EmptyState(
            'Clip not found',
            'The link may be broken or the clip was removed.',
            'Back to the track',
            'video-off',
          ),
        ),
        info: [],
        list: null,
      }),
    () =>
      viewerMobile('Not found', {
        surface: stage(
          true,
          ErrorState(
            'Clip not found',
            'The link may be broken or the clip was removed.',
            'Back to the track',
            'video-off',
            null,
          ),
        ),
        info: [],
        list: null,
      }),
  ),
]
