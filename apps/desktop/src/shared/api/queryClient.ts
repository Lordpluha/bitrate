import { createQueryClient } from './createQueryClient'

/**
 * The one query client, a module singleton: the router's guards read the same cache the
 * screens fill.
 */
export const queryClient = createQueryClient()
