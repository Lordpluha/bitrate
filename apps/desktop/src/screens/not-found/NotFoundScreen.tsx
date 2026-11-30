import { useNavigate } from '@tanstack/react-router'
import { SearchX } from 'lucide-react'
import { ROUTES } from '@/shared/config/routes'
import { useT } from '@/shared/i18n/useT'
import { StateMessage } from '@/shared/ui/StateMessage'

/** An address no screen answers to. */
export const NotFoundScreen = () => {
  const t = useT()
  const navigate = useNavigate()

  return (
    <div className="flex h-full items-center justify-center p-6">
      <StateMessage
        action={{ label: t('common.goHome'), onClick: () => void navigate({ href: ROUTES.home }) }}
        description={t('common.states.notFoundDescription')}
        icon={SearchX}
        title={t('common.states.notFoundTitle')}
      />
    </div>
  )
}
