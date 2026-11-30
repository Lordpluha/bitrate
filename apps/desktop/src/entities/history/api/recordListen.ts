import { apiClient } from '@/shared/api/apiClient'
import { unwrap } from '@/shared/api/unwrap'

/** Adds a track to Recents. The player calls it once a play passes the listen threshold. */
export const recordListen = async (trackId: string) => {
  unwrap(
    await apiClient.POST('/api/v1/history/tracks/{trackId}', {
      params: { path: { trackId } },
    }),
  )
}
