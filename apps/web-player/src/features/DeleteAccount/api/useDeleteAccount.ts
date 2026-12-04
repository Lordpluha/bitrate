'use client'

import { clientFetchClient } from '@shared/api/client'
import { ensureOkResponse } from '@shared/api/errors'
import { ROUTES } from '@shared/routes'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useRouter } from 'next/navigation'

/** The longest password the API accepts; anything longer can only be a username. */
const MAX_PASSWORD_LENGTH = 32

/**
 * Deletes the signed-in account and leaves the app. The same answer is sent as the password and as
 * the username: the API knows which of the two this account has to confirm with.
 */
export const useDeleteAccount = () => {
  const queryClient = useQueryClient()
  const router = useRouter()

  return useMutation({
    meta: { suppressErrorToast: true },
    mutationFn: async (confirmation: string) => {
      const { response } = await clientFetchClient.POST(
        '/api/v1/auth/account/delete',
        {
          body: {
            username: confirmation,
            ...(confirmation.length <= MAX_PASSWORD_LENGTH
              ? { password: confirmation }
              : {}),
          },
        },
      )
      ensureOkResponse(response, 'Failed to delete the account')
    },
    onSuccess: () => {
      queryClient.clear()
      router.replace(ROUTES.landing)
      router.refresh()
    },
  })
}
