/** What one live stream sends: a snapshot when it opens, then a frame per published message. */
export interface ChannelStream {
  /** The Redis channel the stream follows. */
  channel: string
  /** The first frame, read after subscribing so nothing published meanwhile is lost. */
  open: () => Promise<string>
  /** The frame for one published message; `undefined` sends nothing. */
  frame: (message: unknown) => Promise<string | undefined>
  /**
   * Drops a message while another one still waits for its turn. For streams whose frame is a
   * full snapshot, where a burst of changes needs only one rebuild.
   */
  coalesce?: boolean
}
