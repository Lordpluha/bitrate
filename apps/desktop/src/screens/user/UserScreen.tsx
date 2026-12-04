import { useQuery } from '@tanstack/react-query'
import { getRouteApi, useNavigate } from '@tanstack/react-router'
import { useEffect } from 'react'
import { useSessionUser } from '@/entities/session/model/useSessionUser'
import { userByUsernameQuery } from '@/entities/social/api/userByUsernameQuery'
import { NotFoundScreen } from '@/screens/not-found/NotFoundScreen'
import { ROUTES } from '@/shared/config/routes'
import { useT } from '@/shared/i18n/useT'
import { FailureState } from '@/shared/ui/FailureState'
import { QueryBoundary } from '@/shared/ui/QueryBoundary'
import { CollectionSkeleton } from '@/shared/ui/content/CollectionSkeleton'
import { UserContent } from './ui/UserContent'

const route = getRouteApi('/main/user/$username')

/** `User`: another listener's public profile; your own username opens your Profile. */
export const UserScreen = () => {
  const t = useT()
  const { username } = route.useParams()
  const me = useSessionUser()
  const navigate = useNavigate()
  const isMe = me?.username === username
  const user = useQuery({ ...userByUsernameQuery(username), enabled: !isMe })

  useEffect(() => {
    if (isMe) void navigate({ href: ROUTES.profile, replace: true })
  }, [isMe, navigate])

  if (isMe) return null

  return (
    <QueryBoundary
      error={(retry) => (
        <FailureState
          description={t('social.profile.errorDescription')}
          onRetry={retry}
          title={t('social.profile.errorTitle')}
        />
      )}
      loading={<CollectionSkeleton />}
      notFound={<NotFoundScreen />}
      query={user}
    >
      {(data) => <UserContent key={data.id} user={data} />}
    </QueryBoundary>
  )
}
