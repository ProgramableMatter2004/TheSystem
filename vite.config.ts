/// <reference types="vitest/config" />
import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import { readFileSync } from 'node:fs'

const pkg = JSON.parse(readFileSync('./package.json', 'utf8'))

/**
 * Writes dist/sw.js with a list of every file in the build,
 * so the service worker can save the whole app for offline use.
 */
function serviceWorker(): Plugin {
  return {
    name: 'the-system-service-worker',
    apply: 'build',
    generateBundle(_options, bundle) {
      // Skip old-format .woff fonts: iPhones use the smaller .woff2 copies.
      const built = Object.keys(bundle).filter((f) => !f.endsWith('.woff') && !f.endsWith('.map'))
      const files = ['./', './index.html', ...built.map((f) => `./${f}`)]
      const publicFiles = ['manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png', 'icon.svg']
      const precache = [...new Set([...files, ...publicFiles.map((f) => `./${f}`)])]
      const version = `${pkg.version}-${Date.now().toString(36)}`
      const source = readFileSync('./pwa/sw.js', 'utf8')
        .replace('__VERSION__', version)
        .replace('__PRECACHE__', JSON.stringify(precache, null, 2))
      this.emitFile({ type: 'asset', fileName: 'sw.js', source })
    },
  }
}

export default defineConfig({
  // './' = relative paths. Works on GitHub Pages (any repo name) and inside a future App Store wrapper.
  base: './',
  plugins: [react(), serviceWorker()],
  define: { __APP_VERSION__: JSON.stringify(pkg.version) },
  test: { include: ['src/**/*.test.ts'] },
})
