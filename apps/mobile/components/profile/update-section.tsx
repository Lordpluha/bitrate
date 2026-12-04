import { StyleSheet, View } from 'react-native'

import { ThemedText } from '@/components/themed-text'
import { Button } from '@/components/ui/button'
import { UpdateAction } from '@/components/updates/update-action'
import { spacing } from '@/constants/theme'
import { useI18n } from '@/hooks/use-i18n'
import { useUpdateText } from '@/hooks/use-update-text'
import { canUpdate } from '@/lib/updates/installer'
import { useUpdateStore } from '@/lib/updates/update-store'

/** Profile's manual update check; absent where the app cannot update itself. */
export function UpdateSection() {
  const { t } = useI18n()
  const text = useUpdateText()
  const { offer, status, check } = useUpdateStore()
  if (!canUpdate) return null

  return (
    <View style={styles.section}>
      {offer ? <ThemedText variant="bodyStrong">{t('updates.title', { version: offer.version })}</ThemedText> : null}
      {text ? (
        <ThemedText accessibilityLiveRegion="polite" tone="textSecondary" variant="caption">
          {text}
        </ThemedText>
      ) : null}
      {offer ? (
        <UpdateAction />
      ) : (
        <Button
          label={t('updates.check')}
          loading={status === 'checking'}
          onPress={() => void check('manual')}
          variant="secondary"
        />
      )}
    </View>
  )
}

const styles = StyleSheet.create({ section: { gap: spacing['2'] } })
