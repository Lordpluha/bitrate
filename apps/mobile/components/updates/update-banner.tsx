import { useSegments } from 'expo-router'
import * as WebBrowser from 'expo-web-browser'
import { StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { ThemedText } from '@/components/themed-text'
import { Button } from '@/components/ui/button'
import { ISLAND_CLEARANCE } from '@/components/ui/screen'
import { TextLink } from '@/components/ui/text-link'
import { Tile } from '@/components/ui/tile'
import { spacing } from '@/constants/theme'
import { useI18n } from '@/hooks/use-i18n'
import { useUpdateChecks } from '@/hooks/use-update-checks'
import { useUpdateText } from '@/hooks/use-update-text'
import { useUpdateStore } from '@/lib/updates/update-store'

import { UpdateAction } from './update-action'
import { UpdateProgress } from './update-progress'

/**
 * A card over every screen, login included, while a newer version is on offer. "Later" hides it
 * until the next version; Profile can bring it back. Now Playing keeps its controls free.
 */
export function UpdateBanner() {
  const { t } = useI18n()
  const text = useUpdateText()
  const insets = useSafeAreaInsets()
  const [root] = useSegments()
  const { status, offer, dismissed, dismiss } = useUpdateStore()
  useUpdateChecks()

  if (!offer || dismissed || status === 'checking' || status === 'check-failed') return null
  if (root === 'now-playing') return null
  /* On the sign-in screens the form fills the bottom, so the card covers the heading instead. */
  const place =
    root === '(auth)' ? { top: insets.top + spacing['2'] } : { bottom: insets.bottom + ISLAND_CLEARANCE }
  const working = status === 'downloading' || status === 'installing'

  return (
    <View pointerEvents="box-none" style={[styles.slot, place]}>
      <Tile>
        <ThemedText accessibilityRole="header" variant="heading">
          {t('updates.title', { version: offer.version })}
        </ThemedText>
        <ThemedText accessibilityLiveRegion="polite" tone="textSecondary" variant="caption">
          {text}
        </ThemedText>
        {status === 'downloading' ? <UpdateProgress /> : null}
        {working ? null : (
          <View style={styles.actions}>
            <UpdateAction />
            <Button label={t('updates.later')} onPress={dismiss} variant="ghost" />
            <View style={styles.link}>
              <TextLink
                label={t('updates.whatsNew')}
                onPress={() => void WebBrowser.openBrowserAsync(offer.notes)}
              />
            </View>
          </View>
        )}
      </Tile>
    </View>
  )
}

const styles = StyleSheet.create({
  slot: { position: 'absolute', left: spacing['4'], right: spacing['4'] },
  actions: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center' },
  link: { marginLeft: 'auto' },
})
