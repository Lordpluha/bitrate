// The promotion plan of a release that is already out: it starts today and covers the next four weeks,
// with no countdown and no follower message.

/** The one state of the release promotion page for music that is already out. */
export function releasePromotionStateOut(ui, frames, kit) {
  const { Btn, KV, St, Tile } = ui
  const { grid } = frames
  const { shell, next, head, planIntro, step, state, actions, usage, promise } = kit
  const suggested = (m, title, desc) => step(m, title, desc, state.Suggested(), ...actions(m))
  const steps = (m) =>
    Tile('After release', 'trending-up', [
      suggested(
        m,
        'T+96 · Dec 31 — Bring back the opening line of Afterglow',
        'Post · Instagram, TikTok',
      ),
      suggested(m, 'T+103 · Jan 07 — Ask listeners where they play it', 'Post · Telegram'),
      suggested(
        m,
        'T+110 · Jan 14 — Ask two friends to add it to a playlist',
        'Action · Off-platform',
      ),
      suggested(
        m,
        'T+120 · Jan 24 — Share Afterglow with people who missed it',
        'Post · Instagram, YouTube Shorts',
      ),
    ])
  const summary = () =>
    Tile(
      'Plan summary',
      'list-checks',
      [
        KV('Release date', 'Sep 26, 2026'),
        KV('Steps', '4 · 0 approved · 0 rejected'),
        KV('Awaiting you', St('Brand', '4 suggested', 'sparkles')),
        Btn('Regenerate suggested steps', 'Secondary', 'refresh-cw', { width: 'fill_container' }),
      ],
      { hue: true },
    )
  return [
    'Started after the release',
    shell,
    (m) => [
      ...head(
        m,
        next(
          'Approve 4 suggested steps',
          'The music is out, so the plan covers the next four weeks.',
          'Review steps',
        ),
      ),
      grid(m, [
        [8, [planIntro(), steps(m)]],
        [4, [summary(), usage(), promise()]],
      ]),
    ],
  ]
}
