import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  base: './',
  define: {
    __BUILD_DATE__: JSON.stringify(new Date().toISOString()),
    __COMMIT__: JSON.stringify((process.env.GITHUB_SHA || 'local').slice(0, 7)),
  },
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: false, // o registro é feito em src/sw.js (trata recusa e busca versão nova ao voltar ao app)
      includeAssets: ['icon.svg', 'simbolo.svg', 'por-sublu.svg', 'favicon-32.png', 'apple-touch-icon.png', 'push-sw.js', 'badge-96.png'],
      manifest: {
        name: 'Pós-Crédito',
        short_name: 'Pós-Crédito',
        description: 'Onde assistir, cena pós-créditos e dublagem. Tudo num lugar. 100% gratuito, estamos em fase de testes.',
        lang: 'pt-BR',
        theme_color: '#0b0c10',
        background_color: '#0b0c10',
        display: 'standalone',
        start_url: './',
        scope: './',
        // Ícones do app instalado: ao trocar o desenho, troque também o nome do arquivo (-v2, -v3...).
        // O Chrome do Android só oferece o ícone novo a quem já instalou quando o endereço do ícone muda.
        icons: [
          { src: 'icon-192-v2.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512-v2.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-maskable-512-v2.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // A versão nova assume na hora. Com injectRegister: false o plugin não liga isto sozinho: sem as duas linhas,
        // a versão antiga ficava valendo até a pessoa fechar todas as abas (e as páginas /cena/ abriam em branco para ela).
        skipWaiting: true,
        clientsClaim: true,
        navigateFallback: 'index.html',
        // /i/<código> é o link de indicação com prévia: vai sempre ao servidor (functions/i/[id].js), nunca ao app guardado.
        // /l/<código> é o link de lista compartilhada com prévia: vai sempre ao servidor (functions/l/[token].js), nunca ao app guardado.
        // Sem o /l/ nesta lista, quem já tem o app instalado recebe o app guardado no lugar da prévia e a tela fica preta (29/12/2026).
        // /.well-known/ (assetlinks.json do app da Play) também vai sempre ao servidor, para abrir como texto e não como o app.
        // Páginas de texto da busca, sitemap e robots: também sempre do servidor, e fora do que o app baixa para usar sem internet.
        navigateFallbackDenylist: [/^\/i\//, /^\/l\//, /^\/\.well-known\//, /^\/(organizar-series|alternativa-tv-time|cena-pos-creditos)(\.html)?\/?$/, /^\/(sitemap\.xml|robots\.txt)$/, /^\/cena\//],
        globIgnores: ['cena/**', 'organizar-series.html', 'alternativa-tv-time.html', 'cena-pos-creditos.html', 'paginas.css'],
        importScripts: ['push-sw.js'],
        runtimeCaching: [
          {
            urlPattern: ({ url }) => url.hostname === 'api.themoviedb.org',
            handler: 'NetworkFirst',
            options: {
              cacheName: 'tmdb-api',
              networkTimeoutSeconds: 6,
              expiration: { maxEntries: 800, maxAgeSeconds: 60 * 60 * 24 * 30 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
          {
            urlPattern: ({ url }) => url.hostname === 'image.tmdb.org',
            handler: 'CacheFirst',
            options: {
              cacheName: 'tmdb-img',
              expiration: { maxEntries: 1500, maxAgeSeconds: 60 * 60 * 24 * 90 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
        ],
      },
    }),
  ],
})
