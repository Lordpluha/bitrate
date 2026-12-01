import type { Settings } from '@/entities/settings/api/settingsQuery'
import { useUpdateSettings } from '@/entities/settings/api/useUpdateSettings'
import { Toggle } from '@/shared/ui/Toggle'
import { SettingRow } from './SettingRow'

/** The account settings that are on/off switches. */
export type SwitchSetting = {
  [K in keyof Settings]-?: Settings[K] extends boolean ? K : never
}[keyof Settings]

export type ToggleSettingProps = {
  name: SwitchSetting
  settings: Settings
  label: string
  description: string
}

/** An account setting as a switch; it saves as soon as it flips and reverts if saving fails. */
export const ToggleSetting = ({ name, settings, label, description }: ToggleSettingProps) => {
  const update = useUpdateSettings()

  return (
    <SettingRow
      control={
        <Toggle
          checked={settings[name]}
          describedBy={`${name}-description`}
          labelledBy={`${name}-label`}
          onChange={(checked) => update.mutate({ [name]: checked })}
        />
      }
      description={description}
      id={name}
      label={label}
    />
  )
}
