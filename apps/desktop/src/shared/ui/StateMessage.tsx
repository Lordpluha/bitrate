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
  /** A way out beside the action ("Back to home"); the action then becomes the primary button. */
  secondaryAction?: StateAction
  /** `danger` draws the design's red error icon. */
  tone?: 'neutral' | 'danger'
  className?: string
}

/** The design system's empty / error / not-found block: icon, title, text and its actions. */
export const StateMessage = ({
  icon: Icon,
  title,
  description,
  action,
  secondaryAction,
  tone = 'neutral',
  className,
}: StateMessageProps) => (
  <Empty className={cn('min-h-80', className)}>
    <EmptyHeader>
      <EmptyMedia
        className={cn(
          tone === 'danger' && 'size-16 rounded-full bg-error-surface text-destructive',
        )}
        variant="icon"
      >
        <Icon aria-hidden="true" />
      </EmptyMedia>
      <EmptyTitle>{title}</EmptyTitle>
      {description && <EmptyDescription>{description}</EmptyDescription>}
    </EmptyHeader>
    {(action || secondaryAction) && (
      <EmptyContent className="flex-row justify-center">
        {action && (
          <Button
            onClick={action.onClick}
            size="sm"
            variant={secondaryAction ? 'default' : 'outline'}
          >
            {action.label}
          </Button>
        )}
        {secondaryAction && (
          <Button onClick={secondaryAction.onClick} size="sm" variant="outline">
            {secondaryAction.label}
          </Button>
        )}
      </EmptyContent>
    )}
  </Empty>
)
