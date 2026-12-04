import { RouterProvider } from '@tanstack/react-router'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { AppProviders } from './app/providers/AppProviders'
import { router } from './app/router/router'
import { UpdateBanner } from './features/app-update/ui/UpdateBanner'
import { NativeBridge } from './native/NativeBridge'
import { applyTheme } from './shared/theme/applyTheme'
import { useThemeStore } from './shared/theme/useThemeStore'

import './app/styles/global.css'

/* The stored theme, before the first paint (the persist middleware rehydrates synchronously). */
applyTheme(useThemeStore.getState().theme)

const root = document.getElementById('root')
if (!root) throw new Error('index.html is missing the #root element')

createRoot(root).render(
  <StrictMode>
    <AppProviders>
      <NativeBridge />
      <RouterProvider router={router} />
      <UpdateBanner />
    </AppProviders>
  </StrictMode>,
)
