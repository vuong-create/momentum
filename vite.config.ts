import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { randomUUID } from 'node:crypto'

const buildId = randomUUID()

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  // Preview identity is branch-scoped; production must never inherit a test label.
  const isTest = process.env.VERCEL_ENV !== 'production' &&
    (mode === 'momentum-test' || process.env.VERCEL_GIT_COMMIT_REF === 'momentum-test')
  return {
  build: isTest ? { rollupOptions: { input: { app: 'index.html', designLab: 'design-lab.html' } } } : {},
  define: {
    'import.meta.env.VITE_MOMENTUM_BUILD_ID': JSON.stringify(buildId),
    'import.meta.env.VITE_MOMENTUM_TEST': JSON.stringify(isTest),
  },
  plugins: [react(), {
    name: 'momentum-test-identity',
    transformIndexHtml(html) {
      if (!isTest) return html
      return html.replace('<title>Momentum</title>', '<title>Momentum Test</title>')
        .replace('content="Momentum"', 'content="Momentum Test"')
        .replace('/manifest.webmanifest', '/manifest-test.webmanifest')
    },
  }, {
    name: 'momentum-build-version',
    apply: 'build',
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'version.json', source: JSON.stringify({ buildId }) })
    },
  }],
  }
})
