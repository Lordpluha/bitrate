/** Shared by every platform variant of `SocialSignIn`. */
export type SocialSignInProps = {
  /**
   * Whether the screen's own consent box is ticked (registration). Leave it out where the screen
   * has none (login): the buttons then bring their own.
   */
  accepted?: boolean
  /** Called when a provider is used before the screen's box is ticked, to show its error. */
  onConsentMissing?: () => void
}
