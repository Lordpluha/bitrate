// Clip dialogs of a recording (ADR-0084, specs/track-clips.md): the clips list with its statuses, adding a
// clip from a YouTube link or an uploaded file, removing one, and proposing clip changes once the release
// is live (adding, replacing or reordering goes to review; removing is immediate).
import { POSTER_ART } from '../../../artist-ws/lib-clips.mjs'

const CLIPS = [
  [
    'OFFICIAL VIDEO',
    'Night Signal',
    'Uploaded · 3:51 · 480p, 720p',
    'stage.png',
    'clapperboard',
    ['Ready', 'Ready'],
  ],
  [
    'LYRIC VIDEO',
    'Night Signal (Lyrics)',
    'YouTube · 3:44',
    'luma-vale.png',
    'youtube',
    ['Ready', 'Linked'],
  ],
  [
    'LIVE',
    'Night Signal — Live at Volta',
    'Uploaded · 5:12',
    'night-signal.png',
    'clapperboard',
    ['Processing', 'Processing 62%'],
  ],
]
const FAILED = [
  'LIVE',
  'Night Signal — Live at Volta',
  'Uploaded · 5:12',
  'night-signal.png',
  'clapperboard',
  ['Error', 'Processing failed'],
]
const EXTRA = [
  [
    'BEHIND THE SCENES',
    'Making Night Signal',
    'YouTube · 8:02',
    'stage.png',
    'youtube',
    ['Ready', 'Linked'],
  ],
  [
    'VISUALIZER',
    'Night Signal (Visualizer)',
    'Uploaded · 3:42 · 480p, 720p',
    'luma-vale.png',
    'clapperboard',
    ['Ready', 'Ready'],
  ],
]

/** Clip dialog builders bound to the screen helpers `ui` and the release kit `k`. */
export function clipDialogs(ui, k) {
  const { W, P, Col, inline, Btn, Field, Tabs, Alert } = ui
  /* on a phone the row keeps poster and text; the status joins the meta line and a tap opens the actions */
  const row =
    (editable, m) =>
    ([kind, title, meta, art, icon, [tone, status]]) =>
      W(
        'Clip/Row',
        { name: `Clip / ${title}`, width: 'fill_container' },
        {
          grip: editable && !m ? {} : { enabled: false },
          poster: { fill: { type: 'image', url: `${POSTER_ART}${art}`, mode: 'cover' } },
          kind: { content: kind },
          title: { content: title },
          sourceIcon: { icon },
          meta: { content: m ? `${meta} · ${status}` : meta },
          status: m
            ? { enabled: false }
            : inline('Status', [
                W(`Status/${tone}`, { name: `Status / ${status}` }, { label: { content: status } }),
              ]),
          trail:
            editable && !m
              ? inline('Trail', [
                  tone === 'Error'
                    ? Btn('Try again', 'Compact Outline', 'refresh-cw')
                    : Btn('Edit', 'Compact Ghost'),
                  Btn('Remove', 'Compact Danger'),
                ])
              : { enabled: false },
        },
      )
  const list = (m, rows, editable = true) =>
    Col({ name: 'Clips', gap: 0, width: 'fill_container' }, rows.map(row(editable, m)))
  const intro = P(
    'Muted',
    'Clips of Night Signal, in the order listeners see them. The first one opens from Watch clip.',
  )
  const close = (add = true) => [
    Btn('Close', 'Ghost'),
    Btn('Add clip', 'Primary', 'plus', add ? {} : { opacity: 0.5 }),
  ]
  const kindFields = (title) => [
    Field('Kind', 'Lyric video', 'Select'),
    Field('Title (optional)', title),
  ]
  const dropzone = (title, active = false) =>
    W(
      active ? 'Dropzone/Active' : 'Dropzone',
      { name: 'Drop zone', width: 'fill_container' },
      {
        title: { content: title },
        hint: {
          content:
            'MP4, MOV or WebM, up to 4 GB and 15 minutes. Bitrate encodes it to 480p and 720p; it stays private until the release is published.',
        },
        action: inline('Action', [Btn('Choose file', 'Compact Outline', 'folder-open')]),
      },
    )
  const addFooter = (label, busy) => [
    Btn('Cancel', 'Ghost'),
    Btn(label, 'Primary', busy ? 'loader-circle' : null),
  ]
  return {
    list: (m, o = {}) =>
      k.modal(
        m,
        'Clips',
        [intro, list(m, o.failed ? [...CLIPS.slice(0, 2), FAILED] : CLIPS)],
        close(),
        680,
      ),
    full: (m) =>
      k.modal(
        m,
        'Clips',
        [
          intro,
          list(m, [...CLIPS.slice(0, 2), ...EXTRA, CLIPS[2]]),
          Alert(
            'Info',
            'Five of five clips',
            'A recording can have up to 5 clips. Remove one to add another.',
          ),
        ],
        close(false),
        680,
      ),
    youtube: (m, o = {}) =>
      k.modal(
        m,
        'Add clip',
        [
          Tabs(['YouTube link', 'Upload file'], 0),
          Field(
            'YouTube link',
            o.error ? 'https://youtu.be/private-video' : 'https://youtu.be/8Kq1vN2xYbE',
            o.error ? 'Input Error' : 'Input',
            o.error
              ? 'This video is private, removed or can’t be embedded. Check its YouTube settings.'
              : undefined,
          ),
          ...(o.error
            ? []
            : [W('Clip/Link Preview', { name: 'Checked link', width: 'fill_container' })]),
          ...kindFields('Night Signal (Lyrics)'),
          P('Caption', 'Listeners load it from YouTube when they press play.'),
        ],
        addFooter('Add clip'),
      ),
    upload: (m, o = {}) =>
      k.modal(
        m,
        'Add clip',
        [
          Tabs(['YouTube link', 'Upload file'], 1),
          o.progress
            ? W(
                'Upload/Progress',
                { name: 'Upload progress', width: 'fill_container' },
                {
                  file: { content: 'night-signal-live.mov · 1.2 of 3.4 GB' },
                  percent: { content: '35%' },
                },
              )
            : dropzone(
                o.active ? 'Drop a video file here' : 'No file chosen, or drop a video here',
                o.active,
              ),
          ...(o.error
            ? [
                W(
                  'Field/Error',
                  { name: 'Error' },
                  { text: { content: 'Clips can be up to 15 minutes. This one is 18:20.' } },
                ),
              ]
            : []),
          ...(o.progress
            ? [
                P(
                  'Caption',
                  'You can close this dialog; the upload resumes if the connection drops.',
                ),
              ]
            : []),
          ...kindFields('Night Signal — Live at Volta'),
        ],
        addFooter(o.progress ? 'Uploading…' : 'Upload clip', o.progress),
      ),
    remove: (m, live = false) =>
      k.modal(
        m,
        'Remove clip',
        [
          P(
            'Muted',
            live
              ? 'Remove “Night Signal (Lyrics)”? Listeners stop seeing it right away; no review is needed.'
              : 'Remove “Night Signal (Lyrics)” from this recording? An uploaded file is deleted. This cannot be undone.',
          ),
        ],
        [Btn('Keep clip', 'Ghost'), Btn('Remove clip', 'Danger')],
        440,
      ),
    propose: (m) =>
      k.modal(
        m,
        'Clips',
        [
          Alert(
            'Info',
            'Changes go to review',
            'Adding, replacing or reordering clips is reviewed by Bitrate; listeners keep the current clips until it is approved. Removing a clip takes effect right away.',
          ),
          list(m, CLIPS.slice(0, 2)),
        ],
        [
          Btn('Cancel', 'Ghost'),
          Btn('Add clip', 'Outline', 'plus'),
          Btn('Send for review', 'Primary'),
        ],
        680,
      ),
  }
}
