import {
  Button,
  cn,
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@bitrate/ui-react'
import type { LucideIcon } from 'lucide-react'

/** A button under the message: retry, go home, start something. */
export type StateAction = {
  label: string
  onClick: () => void
}

export type StateMessageProps = {
  icon: LucideIcon
  title: string
  description?: string
  action?: StateAction
  className?: string
}

/** The design system's empty / error / not-found block: icon, title, text and one action. */
export const StateMessage = ({
  icon: Icon,
  title,
  description,
  action,
  className,
}: StateMessageProps) => (
  <Empty className={cn('min-h-80', className)}>
    <EmptyHeader>
      <EmptyMedia variant="icon">
        <Icon aria-hidden="true" />
      </EmptyMedia>
      <EmptyTitle>{title}</EmptyTitle>
      {description && <EmptyDescription>{description}</EmptyDescription>}
    </EmptyHeader>
    {action && (
      <EmptyContent>
        <Button onClick={action.onClick} size="sm" variant="outline">
          {action.label}
        </Button>
      </EmptyContent>
    )}
  </Empty>
)
