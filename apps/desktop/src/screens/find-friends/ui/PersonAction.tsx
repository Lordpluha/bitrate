import { Button } from '@bitrate/ui-react'
import { Check, UserPlus } from 'lucide-react'
import { useFriendActions } from '@/entities/social/api/useFriendActions'
import { useT } from '@/shared/i18n/useT'
import type { Relation } from '../model/relationTo'

export type PersonActionProps = {
  userId: string
  relation: Relation
}

/** Add friend, or what already is: a friend, a sent request, or the listener themself. */
export const PersonAction = ({ userId, relation }: PersonActionProps) => {
  const t = useT()
  const { send } = useFriendActions()

  if (relation === 'none') {
    return (
      <Button
        disabled={send.isPending && send.variables === userId}
        onClick={() => send.mutate(userId)}
        size="sm"
        variant="primary"
      >
        <UserPlus aria-hidden="true" className="size-4" />
        {t('social.findPeople.add')}
      </Button>
    )
  }

  const labels = {
    self: t('social.findPeople.you'),
    friend: t('social.findPeople.friend'),
    requested: t('social.findPeople.requested'),
  }

  return (
    <span className="inline-flex items-center gap-1.5 text-muted-foreground text-xs">
      {relation !== 'self' && <Check aria-hidden="true" className="size-3.5" />}
      {labels[relation]}
    </span>
  )
}
