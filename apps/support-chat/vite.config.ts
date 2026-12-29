import { mfecp } from '@lordpluha/mfecp-vite'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import manifest from './package.json' with { type: 'json' }
import { scopeStyles } from './scripts/scope-styles'

const PORT = 3011

export default defineConfig({
  server: { port: PORT, strictPort: true },
  preview: { port: PORT, strictPort: true },
  resolve: { dedupe: ['react', 'react-dom'] },
  css: { postcss: { plugins: [scopeStyles()] } },
  plugins: [
    react(),
    tailwindcss(),
    mfecp({
      name: 'support-chat',
      version: manifest.version,
      exposes: { SupportChat: './src/mfecp/SupportChat.expose.ts' },
      // The contract passes the host's `fetch`, and MFECP describes plain data only. Hosts take the
      // types from @bitrate/support-core/client instead.
      types: false,
    }),
  ],
})
