/** The public website; legal documents live there and open in the system browser. */
const SITE_URL = (import.meta.env.VITE_SITE_URL ?? 'http://bitrate.localhost').replace(/\/$/, '')

/** The documents sign-up asks the listener to accept. */
export type LegalDocument = 'terms' | 'community' | 'privacy'

/** The website address of a legal document. */
export const legalUrl = (document: LegalDocument) => `${SITE_URL}/legal/${document}`
