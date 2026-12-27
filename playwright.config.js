// Testes do app com dados simulados (sem internet de verdade): rodam antes de cada publicação.
// Rodar no computador: npm test (Android) e npm run test:iphone (motor do Safari)
import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  testDir: './tests/e2e',
  timeout: 45_000,
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 2 : 3,
  reporter: process.env.CI ? 'github' : 'list',
  // colorScheme: os testes antigos foram escritos para o tema escuro; os do tema claro pedem o claro (tests/e2e/tema-claro.spec.js)
  use: { baseURL: 'http://localhost:4174', trace: 'off', serviceWorkers: 'block', colorScheme: 'dark' },
  projects: [
    // celular Android (Chrome): todos os testes. É o que roda antes de publicar (npm test).
    { name: 'android', use: { ...devices['Pixel 7'] }, testIgnore: /iphone\.spec\.js/ },
    // iPhone (motor do Safari, WebKit): os caminhos principais, em npm run test:iphone.
    // Não é um iPhone de verdade: é o mesmo motor do Safari num computador, com a tela e o toque do iPhone 13.
    { name: 'iphone', use: { ...devices['iPhone 13'] }, testMatch: /iphone\.spec\.js/ },
  ],
  webServer: {
    command: 'npm run build:test && npx vite preview --outDir dist-test --port 4174 --strictPort',
    url: 'http://localhost:4174',
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
})
