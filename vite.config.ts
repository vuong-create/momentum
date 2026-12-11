import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { randomUUID } from 'node:crypto'

const buildId = randomUUID()

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const linkedSyncPreview = process.env.VERCEL === '1' && process.env.VERCEL_ENV === 'preview' &&
    process.env.VERCEL_GIT_COMMIT_REF === 'agent/mobile-sync-lab'
  return {
    build: {
      rollupOptions: {
        input: {
          app: 'index.html',
          ...(process.env.VERCEL_ENV !== 'production' && (linkedSyncPreview ||
            loadEnv(mode, process.cwd(), 'VITE_').VITE_MOMENTUM_SYNC_LAB === 'true') && { syncLab: 'sync-lab.html' }),
        },
      },
    },
    define: {
      'import.meta.env.VITE_MOMENTUM_BUILD_ID': JSON.stringify(buildId),
      'import.meta.env.VITE_MOMENTUM_LINKED_SYNC_LAB': JSON.stringify(linkedSyncPreview),
    },
    plugins: [react(), {
      name: 'momentum-build-version',
      apply: 'build',
      generateBundle() {
        this.emitFile({ type: 'asset', fileName: 'version.json', source: JSON.stringify({ buildId }) })
      },
    }],
  }
})
