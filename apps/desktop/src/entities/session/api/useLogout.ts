import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { clearPlaySessions } from '@/entities/player/api/playSessions'
import { getPlayerElement } from '@/entities/player/model/playerElement'
import { apiClient } from '@/shared/api/apiClient'
import { ROUTES } from '@/shared/config/routes'

/**
 * Signs out: the API clears the cookies, playback stops, and every cached answer — another
 * listener's library must never show through — is dropped before the login screen opens.
 */
export const useLogout = () => {
  const queryClient = useQueryClient()
  const navigate = useNavigate()

  return useMutation({
    mutationFn: async () => {
      await apiClient.POST('/api/v1/auth/logout')
    },
    onSettled: () => {
      getPlayerElement()?.pause()
      clearPlaySessions()
      queryClient.clear()
      void navigate({ href: ROUTES.login, replace: true })
    },
  })
}
