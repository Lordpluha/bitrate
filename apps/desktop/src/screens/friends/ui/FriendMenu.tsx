import { Button, Popover, PopoverContent, PopoverTrigger } from '@bitrate/ui-react'
import { MoreHorizontal, User, UserMinus } from 'lucide-react'
import { useState } from 'react'
import { useFriendActions } from '@/entities/social/api/useFriendActions'
import type { PublicUser } from '@/shared/api/schemas/common'
import { ROUTES } from '@/shared/config/routes'
import { useT } from '@/shared/i18n/useT'
import { MenuItem } from '@/shared/ui/MenuItem'

export type FriendMenuProps = {
  user: PublicUser
}

/**
 * The design's friend menu: View profile and Remove friend. Removing asks first, inside the
 * same popover — it ends the friendship for both people.
 */
export const FriendMenu = ({ user }: FriendMenuProps) => {
  const t = useT()
  const { remove } = useFriendActions()
  const [open, setOpen] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const close = () => {
    setOpen(false)
    setConfirming(false)
  }

  return (
    <Popover onOpenChange={(next) => (next ? setOpen(true) : close())} open={open}>
      <PopoverTrigger
        aria-label={t('social.friends.menu', { name: user.username })}
        className="inline-flex size-8 items-center justify-center rounded-full text-muted-foreground hover:bg-surface-hover hover:text-foreground"
      >
        <MoreHorizontal aria-hidden="true" className="size-4" />
      </PopoverTrigger>
      <PopoverContent align="end" className={confirming ? 'w-80 p-4' : 'w-56 p-2'}>
        {confirming ? (
          <div className="flex flex-col gap-3">
            <p className="font-display font-semibold text-foreground">
              {t('social.friends.removeTitle', { name: user.username })}
            </p>
            <p className="text-muted-foreground text-sm">
              {t('social.friends.removeDescription', { name: user.username })}
            </p>
            <div className="flex justify-end gap-2">
              <Button onClick={close} size="sm" variant="outline">
                {t('common.cancel')}
              </Button>
              <Button
                disabled={remove.isPending}
                onClick={() => remove.mutate(user.id, { onSuccess: close })}
                size="sm"
                variant="destructive"
              >
                {t('social.friends.remove')}
              </Button>
            </div>
          </div>
        ) : (
          <>
            <MenuItem href={ROUTES.user(user.username)} icon={User} onSelect={close}>
              {t('social.friends.viewProfile')}
            </MenuItem>
            <MenuItem destructive icon={UserMinus} onSelect={() => setConfirming(true)}>
              {t('social.friends.remove')}
            </MenuItem>
          </>
        )}
      </PopoverContent>
    </Popover>
  )
}
