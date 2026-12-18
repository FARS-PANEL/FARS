import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'
import svgr from 'vite-plugin-svgr'
import path from 'path'
import { VitePWA } from 'vite-plugin-pwa'

const adTemplate = path.resolve(import.meta.dirname, '../ad.html')

const shellJavaScript = new Set<string>()

const localeHash = createHash('sha256')
for (const lang of ['en', 'fa', 'ru', 'zh']) {
  localeHash.update(readFileSync(path.resolve(import.meta.dirname, `public/statics/locales/${lang}.json`)))
}
const localeRevision = localeHash.digest('hex').slice(0, 12)

export default defineConfig({
  define: { __LOCALE_REVISION__: JSON.stringify(localeRevision) },
  base: process.env.BASE_URL,
  clearScreen: false,
  server: {
    host: true,
    watch: {
      ignored: ['**/build/**'],
    },
  },
  build: {
    outDir: 'build',
    assetsDir: 'statics',
    emptyOutDir: false,
    // Let the bundler preserve lazy import boundaries; manual vendor groups
    // pulled chart and dialog dependencies into the initial app shell.
  },
  resolve: {
    dedupe: ['react', 'react-dom'],
    tsconfigPaths: true,
    alias: [
      {
        find: '@',
        replacement: path.resolve(import.meta.dirname, 'src'),
      },
    ],
  },
  optimizeDeps: {
    holdUntilCrawlEnd: false,
    entries: ['index.html'],
    include: [
      'react',
      'react-dom',
      'react/jsx-runtime',
      'react/jsx-dev-runtime',
      '@tanstack/react-query',
      'dayjs',
      'lodash.debounce',
      'react-use-websocket',
    ],
    exclude: ['monaco-editor', '@monaco-editor/react', 'ace-builds', 'react-ace', 'lucide-react'],
  },
  plugins: [
    {
      name: 'advertising-template',
      configureServer(server) {
        server.middlewares.use('/statics/Ad.ntml', (_request, response) => {
          response.setHeader('Content-Type', 'text/plain; charset=utf-8')
          response.end(readFileSync(adTemplate))
        })
      },
      generateBundle() {
        this.emitFile({ type: 'asset', fileName: 'statics/Ad.ntml', source: readFileSync(adTemplate) })
      },
    },
    tailwindcss(),
    react(),
    svgr(),
    {
      name: 'collect-shell-precache',
      generateBundle(_, bundle) {
        shellJavaScript.clear()
        const visit = (fileName: string) => {
          const chunk = bundle[fileName]
          if (chunk?.type !== 'chunk' || shellJavaScript.has(fileName)) return
          shellJavaScript.add(fileName)
          chunk.imports.forEach(visit)
        }
        // Follow static imports only; route, dialog and editor chunks stay deferred.
        Object.values(bundle).forEach(chunk => {
          if (chunk.type === 'chunk' && chunk.isEntry) visit(chunk.fileName)
        })
      },
    },
    VitePWA({
      registerType: 'prompt',
      manifest: false,
      injectRegister: false,
      workbox: {
        globPatterns: ['**/*.{js,css,ico,png,svg,woff2}'],
        globIgnores: ['statics/editor.api*.js', 'statics/ts.worker*.js'],
        // Cache shell assets without downloading every lazy chunk on install.
        manifestTransforms: [
          async entries => ({
            manifest: entries.filter(entry => !entry.url.endsWith('.js') || shellJavaScript.has(entry.url)),
            warnings: [],
          }),
        ],
        runtimeCaching: [
          {
            urlPattern: ({ request, url, sameOrigin }) => sameOrigin && request.destination === 'script' && /\/statics\/[^/]+\.js$/.test(url.pathname),
            handler: 'CacheFirst',
            options: {
              cacheName: 'fars-panel-lazy-javascript',
              cacheableResponse: { statuses: [200] },
              expiration: { maxEntries: 128, maxAgeSeconds: 30 * 24 * 60 * 60 },
            },
          },
        ],
        cleanupOutdatedCaches: false,
        skipWaiting: false,
        clientsClaim: false,
      },
    }),
  ],
})
