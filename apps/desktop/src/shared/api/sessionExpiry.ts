type Listener = () => void

const listeners = new Set<Listener>()

/**
 * Tells the app the session is gone (a 401 that a refresh could not fix). The API layer cannot
 * navigate; the app shell subscribes and sends the user to the login screen.
 */
export const notifySessionExpired = () => {
  for (const listener of listeners) listener()
}

/** Subscribes to session expiry; returns the unsubscribe function. */
export const onSessionExpired = (listener: Listener) => {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}
