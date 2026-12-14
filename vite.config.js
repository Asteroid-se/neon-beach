import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';
import { CITY_NAME, CITY_SHORT_NAME } from './src/content.js';

const THEME = '#1a0b2e';

export default defineConfig({
  build: {
    target: 'es2020',
    chunkSizeWarningLimit: 900,
  },
  plugins: [
    VitePWA({
      // Service worker'ı kendimiz yazıyoruz (src/sw.js): önbellek + push bildirimleri
      strategies: 'injectManifest',
      srcDir: 'src',
      filename: 'sw.js',
      registerType: 'autoUpdate',
      injectRegister: false,
      injectManifest: {
        globPatterns: ['**/*.{js,css,html,woff2,png,svg,webp}'],
        globIgnores: ['splash/**'],
        maximumFileSizeToCacheInBytes: 3 * 1024 * 1024,
      },
      devOptions: { enabled: false },
      manifest: {
        id: '/',
        name: CITY_NAME,
        short_name: CITY_SHORT_NAME,
        description: 'Arkadaş grubunun neon sahil şehri',
        lang: 'tr',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        orientation: 'any',
        background_color: THEME,
        theme_color: THEME,
        icons: [
          { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: '/icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
});
