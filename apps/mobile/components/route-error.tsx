import type { ErrorBoundaryProps } from 'expo-router'
import { StyleSheet, View } from 'react-native'

import { Screen } from '@/components/ui/screen'
import { StateMessage } from '@/components/ui/state-message'
import { useI18n } from '@/hooks/use-i18n'

/**
 * Shown instead of a route that threw while rendering. A layout exports it as `ErrorBoundary`;
 * without one, a release build closes the whole app.
 */
export function RouteError({ retry }: ErrorBoundaryProps) {
  const { t } = useI18n()

  return (
    <Screen scroll={false}>
      <View style={styles.center}>
        <StateMessage
          action={{ label: t('common.tryAgain'), onPress: () => void retry() }}
          icon="alert-triangle"
          title={t('common.error.title')}
          tone="error"
        />
      </View>
    </Screen>
  )
}

const styles = StyleSheet.create({ center: { flex: 1, justifyContent: 'center' } })
