/**
 * Puts the current scene in the address. Keeping `history.state` marks the entry as the router's own:
 * without it, Next.js takes the write for a navigation and cancels the one still loading.
 */
export const writeSceneHash = (sceneId: string) =>
  history.replaceState(history.state, '', `#${sceneId}`)
