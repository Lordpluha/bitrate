import { StyleSheet, View } from 'react-native'

import { radius } from '@/constants/theme'
import { useI18n } from '@/hooks/use-i18n'
import { useTheme } from '@/hooks/use-theme'
import { useUpdateStore } from '@/lib/updates/update-store'

/** How much of the update has downloaded. */
export function UpdateProgress() {
  const { colors } = useTheme()
  const { t } = useI18n()
  const percent = useUpdateStore((state) => state.progress) ?? 0

  return (
    <View
      accessibilityLabel={t('updates.downloading')}
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: percent }}
      accessible
      style={[styles.track, { backgroundColor: colors.progressTrack }]}
    >
      <View style={[styles.fill, { width: `${percent}%`, backgroundColor: colors.primary }]} />
    </View>
  )
}

const styles = StyleSheet.create({
  track: { height: 6, borderRadius: radius.full, overflow: 'hidden' },
  fill: { height: '100%' },
})
