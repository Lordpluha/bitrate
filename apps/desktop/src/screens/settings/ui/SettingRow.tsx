import type { ReactNode } from 'react'

export type SettingRowProps = {
  /** Unique within the screen; names the label and description for the control. */
  id: string
  label: string
  description?: string
  /** The switch, menu or badge on the right; it reads `${id}-label` and `${id}-description`. */
  control: ReactNode
}

/** One setting: its name and explanation on the left, its control on the right. */
export const SettingRow = ({ id, label, description, control }: SettingRowProps) => (
  <div className="flex items-center justify-between gap-6 border-border border-b py-3 last:border-b-0">
    <div className="flex min-w-0 flex-col gap-0.5">
      <span className="font-semibold text-foreground text-sm" id={`${id}-label`}>
        {label}
      </span>
      {description && (
        <span className="text-muted-foreground text-xs" id={`${id}-description`}>
          {description}
        </span>
      )}
    </div>
    {control}
  </div>
)
