import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiClient } from '@/shared/api/apiClient'
import { unwrap } from '@/shared/api/unwrap'
import { followingUsersQuery } from './followingUsersQuery'

/** Follow or unfollow another listener; their plays then appear in (or leave) Activity. */
export const useUserFollow = (userId: string) => {
  const queryClient = useQueryClient()
  const { data: following } = useQuery(followingUsersQuery)
  const isFollowing = following?.some(({ id }) => id === userId) ?? false

  const { mutate, isPending } = useMutation({
    mutationFn: async (follow: boolean) => {
      const params = { params: { path: { id: userId } } }
      unwrap(
        follow
          ? await apiClient.POST('/api/v1/users/{id}/follow', params)
          : await apiClient.DELETE('/api/v1/users/{id}/follow', params),
      )
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['social'] }),
  })

  return { isFollowing, toggle: () => mutate(!isFollowing), isPending }
}
