import { cn } from '@bitrate/ui-react'
import { CircleAlert, CircleCheck } from 'lucide-react'

export type FormAlertProps = {
  title: string
  description?: string
  tone?: 'error' | 'success'
}

/** The design's `Alert`: what went wrong (or right) with a form, above its fields. */
export const FormAlert = ({ title, description, tone = 'error' }: FormAlertProps) => {
  const Icon = tone === 'error' ? CircleAlert : CircleCheck

  return (
    <div
      className="flex gap-3 rounded-lg border border-border bg-card p-4"
      role={tone === 'error' ? 'alert' : 'status'}
    >
      <Icon
        aria-hidden="true"
        className={cn(
          'mt-0.5 size-4 shrink-0',
          tone === 'error' ? 'text-foreground' : 'text-success',
        )}
      />
      <div className="flex flex-col gap-0.5">
        <p className="font-medium text-base text-foreground">{title}</p>
        {description && <p className="text-muted-foreground text-sm">{description}</p>}
      </div>
    </div>
  )
}
