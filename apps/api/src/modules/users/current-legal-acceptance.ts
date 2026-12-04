import { LEGAL_VERSION } from '@common/legal'

/**
 * The write that records acceptance of the current legal documents: on the account, which decides
 * whether to ask again, and in the log that outlives it. Spread it into a user create or update.
 */
export const currentLegalAcceptance = (acceptedAt = new Date()) => ({
  legalVersion: LEGAL_VERSION,
  legalAcceptedAt: acceptedAt,
  legalAcceptances: { create: { version: LEGAL_VERSION, acceptedAt } },
})
